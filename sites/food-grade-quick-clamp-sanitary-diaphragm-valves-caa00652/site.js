const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const studio=$('#studio'),web=$('#website'),state=$('#state');let busy=false,artDispose,site,siteId,jobNumber=0,source='';
const embedded=document.getElementById('publicSite');
const publicPreview=embedded ? JSON.parse(embedded.textContent) : null;
let pendingPublish=new Map();
function publishLink(key){
 if(publicPreview)return;
 if(!pendingPublish.has(key)){
   pendingPublish.set(key,(async()=>{
     let status=await post('/publish',{key,start:true});
     while(status.pending){await new Promise(r=>setTimeout(r,2200));status=await post('/publish',{key});}
     if(!status.url)throw Error(status.error||'发布未完成');
     return status.url;
   })());
 }
 const box=web.querySelector('.publishStatus');
 if(box)box.textContent='正在发布公开链接…';
 pendingPublish.get(key).then(url=>{
   if(siteId===key&&web.querySelector('.publishStatus'))web.querySelector('.publishStatus').innerHTML='<a rel="noopener" target="_blank" href="'+esc(url)+'">打开公开站点 ↗</a>';
 }).catch(()=>{
   pendingPublish.delete(key);
   if(siteId===key&&web.querySelector('.publishStatus'))web.querySelector('.publishStatus').innerHTML='<button class="back" data-publish>重试发布公开链接</button>';
 });
}
web.addEventListener('click',e=>{if(e.target.closest('[data-publish]'))publishLink(siteId);});
async function post(url,data){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await r.json();if(!r.ok)throw Error(result.error||'连接失败');return result;}
async function library(){try{const items=await (await fetch('/library')).json();$('#library').innerHTML=items.length?'<p class="label">已生成的站点</p>'+items.map(i=>'<button data-open="'+esc(i.key)+'">'+esc(i.name)+' ↗</button>').join(''):'';}catch{}}
function resetBusy(){busy=false;$('#go').disabled=false;$('#go').textContent='生成独立站 ↗';}
async function build(topic){
 if(busy||!topic.trim())return;busy=true;$('#topic').value=topic;$('#go').disabled=true;$('#go').textContent='生成中…';const started=performance.now(),job=++jobNumber;
 state.textContent='正在识别产品品类…';
 try{let res=await post('/generate',{topic,start:true});
 while(res.pending&&job===jobNumber){const seconds=Math.floor((performance.now()-started)/1000);state.innerHTML=esc(res.stage||('正在为「'+topic+'」生成行业站点'))+' · '+seconds+' 秒　<button class="back" id="cancel">返回选品</button>';$('#cancel').onclick=()=>{jobNumber++;resetBusy();state.textContent='站点准备好后可在这里重新打开。';};if(seconds>160)throw Error('生成时间较长，可重新打开这个品类查看进度。');await new Promise(r=>setTimeout(r,700));if(job!==jobNumber)return;res=await post('/generate',{topic});}
 if(job!==jobNumber)return;if(res.error)throw Error(res.error);site=res.site;siteId=res.key;source=res.source;state.textContent='';const next='s/'+siteId;if(location.hash==='#'+next)await route();else location.hash=next;publishLink(siteId);
 }catch(e){if(job===jobNumber)state.textContent=e.message||'连接失败，可重试。';}finally{if(job===jobNumber)resetBusy();}}
$('#build')?.addEventListener('submit',e=>{e.preventDefault();build($('#topic').value.trim());});
studio.addEventListener('click',e=>{const sample=e.target.closest('[data-topic]'),saved=e.target.closest('[data-open]');if(sample){if(busy){jobNumber++;resetBusy();}build(sample.dataset.topic);}if(saved){jobNumber++;resetBusy();source='已生成站点';location.hash='s/'+saved.dataset.open;}});
function anchor(suffix=''){return '#s/'+siteId+suffix;}
function nav(s){return '<header class="siteNav"><a class="wordmark" href="'+anchor()+'"><i class="mark"></i>'+esc(s.brand)+'</a><nav class="navlinks"><a href="'+anchor('/collection')+'">Products</a><a href="'+anchor('/applications')+'">Applications</a><a href="'+anchor('/guide')+'">Buying guide</a><a class="navcta" href="'+anchor('/p/0')+'">Request a quote ↗</a></nav></header>';}
function footer(s){
 const controls=publicPreview?'Public concept preview':('<span class="publishStatus"><button class="back" data-publish>发布公开链接 ↗</button></span>　<a class="back" href="#">返回生成器 ↗</a>');
 return '<footer class="foot"><span>'+esc(s.brand)+'　/　Concept website</span><span>'+controls+'</span></footer>';
}
function compareVariants(s){
 const matrix=s.comparison;
 const row=(label,cells)=>'<tr><th scope="row">'+esc(label)+'</th>'+cells.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>';
 const rows=matrix?matrix.axes.map((a,r)=>row(a,matrix.values.map(c=>c[r]))):[row('Selection notes',s.products.map(p=>p[1]))];
 return '<section class="section"><div class="sectionHead"><h2>Compare configurations</h2></div><div class="compareWrap"><table class="compare"><thead><tr><th>Selection factor</th>'+s.products.map((p,i)=>'<th><a href="'+anchor('/p/'+i)+'">'+esc(p[0])+' ↗</a></th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div></section>';
}
function home(s){
 const fallback='<div class="fallbackArt"><span>PRODUCT SELECTION</span><strong>'+esc(s.category)+'</strong><span>'+s.fields.map(esc).join('　/　')+'</span></div>';
 const figure=s.art?'<img src="./assets/'+esc(s.art)+'.jpg" alt="'+esc(s.category)+' concept illustration">':fallback;
 return nav(s)+'<div class="hero"><div class="heroCopy"><div class="eyebrow">'+esc(s.kicker)+'</div><h1>'+esc(s.headline)+'</h1><p class="sub"><b>'+esc(s.category)+'.</b> '+esc(s.intro)+'</p><div class="actions"><a class="action" href="'+anchor('/p/0')+'">Request a quote　↗</a><a class="textlink" href="'+anchor('/collection')+'">Explore products ↘</a></div></div><div class="visual">'+figure+'<span class="fig">'+esc(s.category)+'　/　Concept study</span></div></div><div class="parameters"><span class="index">Selection criteria</span>'+s.fields.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div><section id="collection" class="section"><div class="sectionHead"><h2>Product range</h2><span class="index">'+esc(s.kicker)+'</span></div><div class="catalog">'+s.products.map((p,i)=>'<a class="card" href="'+anchor('/p/'+i)+'"><span class="index">0'+(i+1)+'　↗</span><strong>'+esc(p[0])+'</strong><small>'+esc(p[1])+'</small></a>').join('')+'</div></section>'+compareVariants(s)+'<section class="section" id="applications"><div class="sectionHead"><h2>Applications</h2></div><div class="appList">'+s.applications.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div></section>'+footer(s);
}
function detail(s,i){const p=s.products[i];return nav(s)+'<article class="detail"><a href="'+anchor('/collection')+'" class="crumb">← Product range</a><div class="eyebrow">'+esc(s.category)+'</div><h1>'+esc(p[0])+'</h1><p class="sub">'+esc(p[1])+'</p><div class="detailsGrid"><aside class="sheet"><span class="over">Selection guide</span><h2>What to specify</h2><dl>'+s.fields.map((f,n)=>'<dt>'+esc(f)+'</dt><dd>'+esc(s.guidance?.[n]||('Include your '+f.toLowerCase()+' requirement.'))+'</dd>').join('')+'</dl><span class="over">Typical applications</span><p>'+s.applications.map(esc).join(' · ')+'</p></aside><div id="rfq"><form id="quote"><h2>Request a quote</h2><label>Selected product<input value="'+esc(p[0])+'" readonly></label><div class="specs">'+s.fields.map((f,n)=>'<label>'+esc(f)+'<input name="f'+n+'" maxlength="72" placeholder="Optional"></label>').join('')+'</div><label>Quantity<input name="quantity" type="number" min="1" step="1" required></label><label>Work email<input name="email" type="email" required maxlength="120"></label><label>Project notes<textarea name="notes" rows="2" maxlength="300"></textarea></label><button class="action">Create demo inquiry　↗</button><small class="notice">Demo form · saved on this Mac only.</small><span id="formError" role="status"></span></form></div></div></article>'+footer(s);}
function sectionPage(s, name) {
 const title={collection:'Product range',applications:'Applications',guide:'Buying guide'}[name];
 const crumb='<a href="'+anchor()+'" class="crumb">← '+esc(s.brand)+'</a>';
 const cards=s.products.map(([product,summary],i)=>'<a class="card" href="'+anchor('/p/'+i)+'"><strong>'+esc(product)+'</strong><small>'+esc(summary)+'</small><span class="index">View product ↗</span></a>').join('');
 let content;
 if(name==='collection'){
   content='<label class="searchBox">Search products<input id="productSearch" type="search" placeholder="Search by name or use"></label><div class="catalog">'+cards+'</div><p id="emptySearch" role="status" hidden>No products match your search.</p>';
 }else if(name==='guide'){
   const guidance=s.guidance||s.fields.map(f=>'Include your '+f.toLowerCase()+' requirement in the inquiry.');
   content='<p class="sub">'+esc(s.task||s.intro)+'</p>'+s.fields.map((f,i)=>'<section class="guideItem"><h2>'+esc(f)+'</h2><p>'+esc(guidance[i])+'</p></section>').join('')+'<a class="action" href="'+anchor('/collection')+'">Choose a product ↗</a>';
 }else{
   content=s.applications.map((app,n)=>'<section class="applicationItem"><h2>'+esc(app)+'</h2><p>'+esc(s.applicationReasons?.[n]||s.task||s.intro)+'</p><a class="textlink" href="'+(s.applicationProducts?anchor('/p/'+s.applicationProducts[n]):anchor('/collection'))+(s.applicationProducts?'?use='+encodeURIComponent(app):'')+'">'+(s.applicationProducts?'View suggested configuration':'Choose a configuration')+' ↗</a></section>').join('');
 }
 return nav(s)+'<article class="detail">'+crumb+'<div class="eyebrow">'+esc(s.category)+'</div><h1>'+title+'</h1>'+content+'</article>'+footer(s);
}

async function route(){
 if(publicPreview){site=publicPreview.site;siteId=publicPreview.key;if(!location.hash.startsWith('#s/'+siteId))history.replaceState(null,'',location.pathname+location.search+'#s/'+siteId);}
 const [routePath, query='']=location.hash.slice(1).split('?');const path=routePath.split('/');if(artDispose){artDispose();artDispose=null;}
 if(path[0]!=='s'||!path[1]){studio.hidden=false;web.hidden=true;document.documentElement.lang='zh-CN';document.title='Industry Studio · 独立站演示';window.scrollTo(0,0);await library();return;}
 const hash=location.hash;if(!site||siteId!==path[1]){const resp=await fetch('/site/'+encodeURIComponent(path[1]));if(!resp.ok){location.hash='';return;}const loaded=await resp.json();if(hash!==location.hash)return;site=loaded;siteId=path[1];}
 const s=site;studio.hidden=true;web.hidden=false;web.className=s.theme;document.documentElement.lang='en';document.title=s.brand+' | '+s.category;
 const i=path[2]==='p'?Number(path[3]):-1;const productRoute=Number.isInteger(i)&&i>=0&&i<s.products.length;
 const sectionRoute=['collection','applications','guide'].includes(path[2]);
 web.innerHTML=productRoute?detail(s,i):sectionRoute?sectionPage(s,path[2]):home(s);
 if(!publicPreview&&pendingPublish.has(siteId))publishLink(siteId);
 if(path[2]==='collection'){
   const input=$('#productSearch');
   input.addEventListener('input',()=>{
     const query=input.value.trim().toLowerCase();
     let count=0;
     web.querySelectorAll('.card').forEach(card=>{card.hidden=!card.textContent.toLowerCase().includes(query);if(!card.hidden)count++;});
     $('#emptySearch').hidden=count!==0;
   });
 }

 if(productRoute){const form=$('#quote');
 if(publicPreview){form.querySelector('button').textContent='Download inquiry draft ↓';form.querySelector('.notice').textContent='Public demo · download a draft to your device. No inquiry is sent.';form.elements.email.required=false;form.elements.email.closest('label').firstChild.textContent='Work email (optional)';}
 const application=new URLSearchParams(query).get('use');if(s.applications.includes(application))form.elements.notes.value='Application: '+application;form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('button');b.disabled=true;const f=new FormData(form);const specs=s.fields.map((field,n)=>[field,f.get('f'+n)]).filter(x=>x[1]).map(x=>x.join(': ')).join(' / ');
 if(publicPreview){
 const draft=[s.brand,s.products[i][0],'Quantity: '+f.get('quantity'),specs,f.get('email'),f.get('notes')].filter(Boolean).join('\n');
 const url=URL.createObjectURL(new Blob([draft],{type:'text/plain;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='inquiry-draft.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);b.disabled=false;$('#formError').textContent='Draft downloaded. No inquiry was sent.';return;}
 try{const result=await post('/inquiry',{site:siteId,product:s.products[i][0],quantity:f.get('quantity'),email:f.get('email'),notes:f.get('notes'),specs});const r=result.record;
 $('#rfq').innerHTML='<h2>Inquiry saved.</h2><div class="receipt"><b>'+esc(result.reference)+'</b>\n'+esc(r.product)+'\nQuantity: '+esc(r.quantity)+'\n'+esc(r.specs)+'\n'+esc(r.email)+'\n'+esc(r.notes)+'</div><p class="notice">Demo inquiry saved on this Mac.</p>';}catch(e){b.disabled=false;$('#formError').textContent=e.message;}});}
 else if(!sectionRoute&&!s.art&&s.scene){const panel=web.querySelector('.visual');try{const {drawConcept}=await import('./concept.js');if(panel.isConnected)artDispose=drawConcept(panel,s.scene,s.theme);}catch{}}
 window.scrollTo({top:0,behavior:'instant'});
}
window.addEventListener('hashchange',route);route();
