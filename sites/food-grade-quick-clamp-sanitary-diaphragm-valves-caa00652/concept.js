import * as T from './assets/three.module.js';
export function drawConcept(panel, recipe, theme){
 if(!Array.isArray(recipe)||!recipe.length) return null;
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 const scene=new T.Scene(),group=new T.Group();scene.add(group);
 const bg=theme==='atelier'?0xe1cdb6:theme==='systems'?0xbecfc1:0xc4ced2;scene.background=new T.Color(bg);
 const studio=document.createElement('canvas');studio.width=512;studio.height=256;const c=studio.getContext('2d');
 c.fillStyle='#747f86';c.fillRect(0,0,512,256);c.fillStyle='#eef3fa';c.fillRect(20,22,148,92);c.fillRect(320,74,64,123);c.fillStyle='#323d49';c.fillRect(190,114,80,80);c.fillStyle='#d9d1bc';c.fillRect(420,65,65,94);
 const tex=new T.CanvasTexture(studio);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;scene.environment=tex;
 const rad=n=>Number(n||0)*Math.PI/180;
 const num=(v,d=0)=>Number.isFinite(+v)?Math.max(-10,Math.min(10,+v)):d;
 for(const row of recipe.slice(0,18)){
  if(!Array.isArray(row))continue;
  let [type,x,y,z,w,h,d,col,rx,ry,rz,n,dx,dy,dz]=row;
  w=Math.max(.02,num(w,1));h=Math.max(.02,num(h,1));d=Math.max(.02,num(d,1));let geo;
  if(type==='box')geo=new T.BoxGeometry(1,1,1);
  else if(type==='sphere')geo=new T.SphereGeometry(.5,40,28);
  else if(type==='cone'||type==='cylinder')geo=new T.CylinderGeometry(type==='cone'?0:.5,.5,1,56);
  else if(type==='torus')geo=new T.TorusGeometry(.38,.12,24,56);
  else if(type==='tube'){
   const path=new T.Shape();path.absarc(0,0,.5,0,Math.PI*2,false);const hole=new T.Path();hole.absarc(0,0,.37,0,Math.PI*2,true);path.holes.push(hole);
   geo=new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false,curveSegments:28});geo.translate(0,0,-.5);geo.rotateX(-Math.PI/2);
  }else continue;
  const mat=new T.MeshStandardMaterial({color:/^#[0-9a-f]{6}$/i.test(col)?col:'#84929a',metalness:theme==='precision'?.48:.22,roughness:.32});
  for(let i=0;i<Math.max(1,Math.min(30,Math.round(Number(n)||1)));i++){const mesh=new T.Mesh(geo,mat);mesh.position.set(num(x)+i*num(dx),num(y)+i*num(dy),num(z)+i*num(dz));mesh.scale.set(w,h,d);mesh.rotation.set(rad(rx),rad(ry),rad(rz));mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
 }
 if(!group.children.length){renderer.dispose();tex.dispose();return null;}
 const box=new T.Box3().setFromObject(group),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());group.position.sub(center);
 const scale=Math.max(size.x,size.y,size.z,.1);
 const floor=new T.Mesh(new T.PlaneGeometry(100*scale,100*scale),new T.MeshStandardMaterial({color:bg,roughness:.9,metalness:0}));floor.rotation.x=-Math.PI/2;floor.position.y=-size.y/2-scale*.015;floor.receiveShadow=true;scene.add(floor);
 scene.add(new T.HemisphereLight(0xffffff,0x4a5259,1.25));const key=new T.DirectionalLight(0xfff5e4,3);key.position.set(-3*scale,5*scale,3*scale);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-2*scale,right:2*scale,top:2*scale,bottom:-2*scale,near:.01,far:15*scale});key.shadow.normalBias=.007*scale;scene.add(key);
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100*scale);camera.position.set(2.9*scale,1.9*scale,3.0*scale);camera.lookAt(0,0,0);
 panel.prepend(renderer.domElement);panel.querySelector('.fallbackArt')?.remove();
 function paint(){const w=panel.clientWidth,h=panel.clientHeight;if(!w||!h)return;const aspect=w/h;const span=.83*scale*Math.max(1,1/aspect);Object.assign(camera,{left:-span*aspect,right:span*aspect,top:span,bottom:-span});camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.render(scene,camera);}
 const observer=new ResizeObserver(paint);observer.observe(panel);paint();
 return ()=>{observer.disconnect();const geos=new Set(),mats=new Set();scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material)});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());key.shadow.map?.dispose();tex.dispose();renderer.dispose();renderer.forceContextLoss();};
}
