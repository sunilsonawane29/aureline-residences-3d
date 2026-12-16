const $=s=>document.querySelector(s);
const canvas=$('#world'), flash=$('#flash');
const sections=[...document.querySelectorAll('main section')];
const links=[...document.querySelectorAll('.chapters a')];
const labels=['THE ARRIVAL','THE FAÇADE','THE CUTAWAY','LIVING & DINING','THE PRIMARY SUITE','THE OVERVIEW'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let stage=null;
let scroll=0, active=0;
function update(){
  const y=scrollY;
  let i=0;
  while(i<5 && y>=sections[i+1].offsetTop) i++;
  const t=i===5?0:Math.min(1,(y-sections[i].offsetTop)/(sections[i+1].offsetTop-sections[i].offsetTop));
  scroll=i+t;
  if(i!==active){links[active].removeAttribute('aria-current');links[i].setAttribute('aria-current','step');active=i;}
  $('#chapter-number').textContent=String(i+1).padStart(2,'0');
  $('#chapter-label').textContent=labels[i];
  $('#progress').style.width=(scroll/5*100)+'%';
  document.body.dataset.chapter=String(i+1);
}
addEventListener('scroll',update,{passive:true});
addEventListener('resize',update);
update();
init().catch(e=>{console.error(e);$('#unsupported').hidden=false; document.body.dataset.render='unavailable';});
async function init(){
const T=await import('three');
const v=(x,y,z)=>new T.Vector3(x,y,z);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.41;
const camera=new T.PerspectiveCamera(45,1,.045,320);
let seed=29104;
const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
const lerp=(a,b,t)=>a+(b-a)*t;
const span=(x,a,b)=>T.MathUtils.clamp((x-a)/(b-a),0,1);
const smooth=(t)=>t*t*(3-2*t);
const boxGeo=new T.BoxGeometry(1,1,1);
const cylGeo=new T.CylinderGeometry(.5,.5,1,16);
const ballGeo=new T.SphereGeometry(.5,12,8);
const leafGeo=new T.IcosahedronGeometry(.5,1);
function grain(rgb,wood=false){
  const cn=document.createElement('canvas');cn.width=cn.height=128;
  const ctx=cn.getContext('2d');const img=ctx.createImageData(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const i=(y*128+x)*4,n=(rand()-.5)*13+(wood?6*Math.sin(x*.94+2*Math.sin(y*.07))+2*Math.sin(x*3):0);
    for(let k=0;k<3;k++)img.data[i+k]=Math.min(255,Math.max(0,rgb[k]+n));
    img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);const tx=new T.CanvasTexture(cn);tx.colorSpace=T.SRGBColorSpace; return tx;
}
const mat=(color,r=.8,m=0)=>new T.MeshStandardMaterial({color,roughness:r,metalness:m});
const glow=(color,intensity=.95)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.48});
const stone=mat(0x978879,.77), edge=mat(0x998779,.67,.38), frame=mat(0x342a2a,.53,.42), copper=mat(0xb17a4f,.52,.43), glass=mat(0x3a495c,.29,.64), pane=mat(0x334052,.48,.4);
const night=[glow(0xbe7b40,.85),glow(0xe5b47d,1.05),glow(0x778198,.24),glow(0xa4683e,.42)];
const gold=glow(0xffbd64,2.9), rim=glow(0xffb966,1.35), road=mat(0x29252c,.96), sidewalk=mat(0x5b5353), cityM=[mat(0x343244),mat(0x302c3b),mat(0x423b49),mat(0x39323a)];
const meadow=mat(0x343b31), dirt=mat(0x704c38), foliage=[mat(0x55684b),mat(0x6d8051),mat(0x3f563e)];
const oak=mat(0xffffff);oak.map=grain([177,126,83],true);
const oakLight=mat(0xffffff);oakLight.map=grain([211,166,118],true);
const linen=mat(0xffffff);linen.map=grain([219,200,172]);
const clean=mat(0xeee3d3), plaster=mat(0xc8b6a3), terracotta=mat(0xa35c46), green=mat(0x677971), dark=mat(0x39282b), rug=mat(0xe1bc96), tile=mat(0xa9a49e), brass=mat(0xad7950,.39,.51), teal=mat(0x465d63), white=mat(0xf5ece1), lamps=glow(0xffcf8d,1.5);
function geo(parent,g,m,x,y,z,a,b,c,shadow=true){
  const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(a,b,c);
  mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
const b=(p,m,x,y,z,w,h,d,shadow=true)=>geo(p,boxGeo,m,x,y,z,w,h,d,shadow);
const c=(p,m,x,y,z,w,h,d=w,shadow=true)=>geo(p,cylGeo,m,x,y,z,w,h,d,shadow);
const o=(p,m,x,y,z,w,h,d,shadow=true)=>geo(p,ballGeo,m,x,y,z,w,h,d,shadow);
const group=(p,x=0,y=0,z=0,angle=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);g.rotation.y=angle;return g;};
function combine(root){
 root.updateMatrixWorld(true);
 const inv=root.matrixWorld.clone().invert();const buckets=new Map();
 root.traverse(obj=>{if(!obj.isMesh)return;const key=obj.geometry.id+':'+obj.material.id+':'+obj.castShadow;
 if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(obj);});
 for(const batch of buckets.values()){if(batch.length<3)continue;const src=batch[0];
 const dst=new T.InstancedMesh(src.geometry,src.material,batch.length);dst.castShadow=src.castShadow;dst.receiveShadow=true;
 batch.forEach((m,i)=>{dst.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));m.removeFromParent();});
 dst.instanceMatrix.needsUpdate=true;dst.computeBoundingSphere();root.add(dst);
 }
}
const exterior=new T.Scene(), apartment=new T.Scene();
function light(scene,sky,ground,strength,keyColor,keyPower,keyPos,range){
 scene.add(new T.HemisphereLight(sky,ground,strength));
 const key=new T.DirectionalLight(keyColor,keyPower);key.position.copy(keyPos);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-range,right:range,top:range,bottom:-range,near:.2,far:140});key.shadow.mapSize.set(1536,1536);key.shadow.normalBias=.065;key.shadow.bias=-.0002;
 scene.add(key);
}
exterior.background=new T.Color(0x171422);exterior.fog=new T.FogExp2(0x1c1928,.010);
apartment.background=new T.Color(0x22202a);apartment.fog=new T.Fog(0x22202a,35,110);
light(exterior,0xabb9ff,0xdf8f72,1.04,0xffcca0,2.15,v(26,47,30),41);
light(apartment,0xffe5c2,0xb47b5e,2.1,0xffd7a7,2.65,v(11,18,8),17);
const towers=group(exterior);
b(towers,road,0,-.31,0,260,.45,260,false);
b(towers,sidewalk,0,-.04,0,25,.35,20);
b(towers,frame,0,.38,0,17,.63,12.4);
b(towers,copper,0,.73,0,16.8,.14,12.4);
const W=10.3,D=7.0,F=2.45,O=1.16,N=13;
const floorY=k=>O+k*F;
b(towers,frame,0,floorY(N)/2,0,W-.4,floorY(N),D-.38);
for(let k=0;k<N;k++){
 const y=floorY(k), pick=k===8;
 const shift=k>10?.36:0, wid=W-shift*2;
 b(towers,stone,0,y,0,wid+.42,.19,D+.25);
 b(towers,edge,0,y+.17,D/2+.23,wid+.21,.11,.16);
 b(towers,edge,wid/2+.15,y+.17,0,.15,.1,D+.2);
 for(let n=0;n<8;n++){
 const x=(n-3.5)*1.24;
 const lit=pick&&n>=4&&n<=6?gold:rand()<.63?night[Math.floor(rand()*4)]:glass;
 b(towers,lit,x,y+1.04,D/2+.012,1.1,1.63,.065,false);
 b(towers,pane,x,y+.29,D/2+.055,1.10,.23,.08);
 if((n%2===1)||n===0)b(towers,stone,x-.62,y+1.12,D/2+.105,.13,2.16,.29);
 if(rand()>.57||pick){b(towers,frame,x+.23,y+1.04,D/2+.083,.029,1.66,.03,false);}
 }
 for(let n=0;n<5;n++){
 const z=(n-2)*1.28;const lit=rand()<.48?night[Math.floor(rand()*4)]:glass;
 b(towers,lit,wid/2+.075,y+1.06,z,.062,1.67,1.08,false);
 b(towers,stone,wid/2+.07,y+1.11,z+.63,.16,2.12,.10);
 }
 if(k%3!==0||pick){
 const q=k%2===0?2.25:-2.36, width=4.92;
 b(towers,stone,q,y+.03,4.17,width,.19,1.58);
 b(towers,copper,q,y+.78,4.96,width,.05,.052);
 for(let l=0;l<11;l++)b(towers,edge,q-width/2+l*width/10,y+.47,4.95,.043,.65,.05);
 if(pick){b(towers,rim,q,y+.18,4.96,width,.036,.029,false);b(towers,rim,q,y+1.94,3.6,3.77,.042,.026,false);}
 }
}
for(const x of [-W/2-.09,W/2+.09])for(const z of [-D/2,D/2+.15])b(towers,stone,x,16.5,z,.26,32.5,.3);
b(towers,stone,0,floorY(N),0,10,.25,7.35);
b(towers,frame,-1.6,floorY(N)+.6,-.87,4.2,1.16,2.72);
for(let j=0;j<14;j++)b(towers,copper,-4.15+j*.61,floorY(N)+.55,3.4,.064,1.10,.07);
b(towers,edge,0,floorY(N)+1.05,3.4,9.05,.08,.08);
b(towers,gold,.2,2,6.18,4.3,.06,.05,false);
b(towers,stone,.2,2.13,5.55,4.8,.15,1.85);
for(let k=0;k<8;k++){b(towers,night[1],-4.6+k*1.3,1.4,5.9,.94,1.4,.11,false);}
for(let j=0;j<34;j++){
 const side=j%2===0?1:-1;
 const x=side*(15+rand()*80),z=-14-rand()*70, w=2.5+rand()*9,d=3+rand()*9,h=2+rand()*16;
 if(z>-27&&Math.abs(x)<22)continue;
 b(towers,cityM[j%4],x,h/2,z,w,h,d,false);
 for(let k=1;k<h-1;k+=1.45)for(let j=0;j<Math.min(6,w);j++){
  if(rand()<.36)b(towers,night[Math.floor(rand()*4)],x-w*.39+j*w/6,k,z+d/2+.015,.4,.36,.05,false);}
}
for(let i=0;i<26;i++)b(towers,edge,-40+i*3.2,.036,11.75,1.55,.022,.062,false);
for(let i=-3;i<=3;i++){b(towers,road,i*4.6,.108,8.8,4.46,.2,1.2);c(towers,copper,i*4.6,1.5,9.4,.08,2.8);b(towers,lamps,i*4.6,2.9,9.36,.48,.07,.19,false);}
function plant(p,x,y,z,s=1){
 c(p,dirt,x,y+.18*s,z,.29*s,.36*s,.29*s);
 c(p,dirt,x,y+.49*s,z,.065*s,.65*s,.065*s);
 for(let j=0;j<5;j++){
 const a=j*2.399;
 geo(p,leafGeo,foliage[j%3],x+Math.cos(a)*.15*s,y+(.68+j*.035)*s,z+Math.sin(a)*.16*s,.43*s,.54*s,.43*s);
 }
}
for(const [x,z,s] of [[-8,4,3.8],[8.8,4,3.0],[-9.2,-4,3.3],[9,-5,3.8],[-12,1,3],[11.5,8,3.3],[15,2,2.5],[-17,-3,3.8]])plant(towers,x,.1,z,s);
const stars=new Float32Array(180*3);
for(let i=0;i<180;i++){stars[i*3]=(rand()-.5)*180;stars[i*3+1]=18+rand()*80;stars[i*3+2]=-80-rand()*45;}
const starGeo=new T.BufferGeometry();starGeo.setAttribute('position',new T.BufferAttribute(stars,3));
exterior.add(new T.Points(starGeo,new T.PointsMaterial({color:0xd5b9bf,size:.16,transparent:true,opacity:.7,fog:false})));
combine(towers);

const flat=group(apartment);
const base=group(flat);
b(base,dark,0,-.26,0,12.4,.46,8.55);
b(base,brass,0,-.065,0,12.42,.045,8.57);
b(base,oakLight,0,-.01,0,12.13,.13,8.28);
for(let i=0;i<46;i++)b(base,oak,(i-22.5)*.258,.06,0,.246,.014,8.17,false);
function wall(x,z,w,d,h=1.14){b(base,plaster,x,h/2,z,w,h,d);b(base,clean,x,h+.05,z,w+.04,.10,d+.036);}
wall(0,-4.10,12.25,.17,1.55);wall(-6.05,-.37,.16,7.55,.82);wall(6.05,-.37,.16,7.55,1.11);
wall(0,4.04,12.24,.15,.16);
wall(-1.75,-2.52,.15,3.13,1.35);wall(2.43,-2.53,.15,3.12,1.23);
wall(-4.02,-1.02,3.96,.15,.89);wall(4.96,-1.02,2.2,.15,.9);
wall(-.57,-2.1,2.26,.14,1.03);wall(1.76,-2.1,1.15,.14,.97);
wall(.54,-3.27,.14,1.6,.82);
for(const x of [-5.75,-3.45,-1.15,1.15,3.45,5.75]){
 b(base,brass,x,.50,4.13,.042,.82,.046);
}
b(base,brass,0,.92,4.13,11.78,.035,.049);
for(const x of [-4.45,-.04,4.27]){
 b(base,teal,x,1.41,-4.005,2.48,1.25,.025);
 b(base,brass,x,2.05,-3.98,2.55,.043,.047);
 b(base,brass,x,1.39,-3.97,.045,1.3,.054);
}
for(let i=0;i<8;i++)for(let j=0;j<6;j++){
 const x=-1.58+i*.49,z=-3.99+j*.33;
 b(base,(i+j)%3===0?clean:tile,x,.074,z,.478,.024,.318,false);
}
for(const [x,z] of [[-.57,-3.58],[1.52,-3.58]]){
 b(base,white,x,.22,z,.85,.29,1.12);b(base,tile,x,.377,z,.63,.04,.83);
 b(base,brass,x,.47,z-.36,.10,.17,.045);
 c(base,white,x+.62,.18,z+.66,.35,.22,.47);
 o(base,white,x+.62,.315,z+.68,.48,.23,.54);
 b(base,oak,x-.65,.29,z+.68,.62,.43,.45);b(base,white,x-.65,.53,z+.68,.67,.08,.49);
}
const furnished=group(flat);
function table(x,z,w,d,h,top=oak,parent=furnished){
 b(parent,top,x,h,z,w,.10,d);
 for(const a of [-1,1])for(const q of [-1,1])b(parent,dark,x+a*(w/2-.11),h*.5,z+q*(d/2-.105),.06,h,.06);
}
function chair(x,z,r=0){
 const p=group(furnished,x,0,z,r);
 b(p,green,0,.51,0,.47,.12,.47);
 b(p,oak,0,.77,-.208,.48,.46,.075);
 for(const u of [-1,1])for(const a of [-1,1])b(p,dark,.175*u,.265,.177*a,.045,.46,.047);
}
function soft(p,m,x,y,z,w,h,d){
 const a=geo(p,boxGeo,m,x,y,z,w*.93,h,d*.96);
 o(p,m,x-w*.393,y,z,w*.19,h,d*.96);o(p,m,x+w*.393,y,z,w*.19,h,d*.96);
 return a;
}
b(furnished,rug,-3.14,.088,1.73,4.15,.035,2.87);
for(let i=0;i<12;i++)b(furnished,i%3===0?terracotta:linen,-4.94+i*.33,.109,2.98,.13,.011,.16,false);
const sofa=group(furnished,-3.33,0,.12);
soft(sofa,linen,0,.35,0,3.06,.41,.88);soft(sofa,linen,0,.73,-.33,3.06,.49,.25);
for(const d of [-1,1])soft(sofa,linen,1.41*d,.53,.04,.30,.42,.92);
for(let j=0;j<3;j++)soft(sofa,clean,-.85+j*.85,.59,.12,.81,.17,.64);
for(const [x,m,r] of [[-.95,terracotta,.20],[.9,green,-.24],[.38,rug,.15]])o(sofa,m,x,.775,-.13,.45,.39,.23).rotation.z=r;
c(furnished,oak,-3.19,.422,1.56,1.20,.095,.81);
c(furnished,brass,-3.19,.235,1.56,.35,.36);
b(furnished,teal,-3.33,.488,1.50,.31,.04,.28);
o(furnished,terracotta,-2.89,.54,1.53,.16,.16,.15);
b(furnished,dark,-5.78,.52,1.75,.35,.64,1.98);b(furnished,teal,-5.56,1.02,1.78,.055,.55,1.47);
plant(furnished,-5.3,.06,3.46,1.07);
plant(furnished,-1.18,.06,.25,.8);
const lamp=(x,y,z,s=1)=>{
 c(furnished,brass,x,y+.12*s,z,.18*s,.23*s);
 c(furnished,lamps,x,y+.29*s,z,.31*s,.18*s,.31*s,false);
};
table(.45,1.25,1.23,1.8,.82);
for(const x of [-.48,1.38])for(const z of [.79,1.62])chair(x,z,x<0?-Math.PI/2:Math.PI/2);
for(const x of [.16,.71])for(const z of [.84,1.62])c(furnished,clean,x,.88,z,.19,.021,.19);
o(furnished,green,.45,.98,1.24,.20,.25,.19);
b(furnished,oak,3.98,.52,.02,3.56,1.0,.62);b(furnished,clean,3.98,1.05,.02,3.63,.078,.68);
for(let j=0;j<6;j++)b(furnished,green,2.47+j*.59,.56,.343,.55,.65,.035);
b(furnished,tile,3.08,1.10,.04,.57,.022,.41);b(furnished,dark,4.89,1.095,.028,.68,.025,.46);
for(let j=0;j<4;j++)c(furnished,brass,4.7+(j%2)*.32,1.119,-.10+(j>>1)*.225,.15,.019);
b(furnished,green,4.13,.52,2.05,2.24,.91,.90);b(furnished,clean,4.13,1,2.05,2.31,.08,.95);
for(const x of [3.55,4.22,4.89]){c(furnished,brass,x,.38,2.79,.055,.68);c(furnished,oak,x,.74,2.79,.39,.105);}
function bed(x,z,w,accent){
 b(furnished,rug,x,.095,z+.49,w+1.24,.021,2.55);
 soft(furnished,oak,x,.27,z,w,.31,2.05);
 soft(furnished,white,x,.50,z,w-.055,.29,2.0);
 soft(furnished,linen,x,.78,z-.98,w+.17,.77,.16);
 soft(furnished,accent,x,.668,z+.33,w+.007,.06,1.31);
 soft(furnished,linen,x,.692,z+.77,w+.047,.06,.36);
 o(furnished,white,x-w*.24,.702,z-.64,w*.40,.20,.46);
 o(furnished,white,x+w*.24,.702,z-.64,w*.40,.20,.46);
 for(const oset of [-1,1]){
 const a=x+oset*(w*.5+.35);table(a,z-.63,.48,.48,.46);lamp(a,.51,z-.63,.81);
 }
}
bed(-3.96,-2.84,1.66,terracotta);
bed(4.10,-2.82,1.43,green);
b(furnished,oak,-5.63,.54,-2.42,.62,1.0,1.67);
b(furnished,oak,5.63,.55,-2.30,.62,1.02,1.64);
plant(furnished,5.49,.06,3.65,.92);
const stand=group(apartment);
b(stand,mat(0x313039),0,-.90,0,170,.25,170,false);
b(stand,mat(0x50434a,.9),0,-.545,0,13.10,.11,9.25);
combine(flat);combine(stand);

const front=([
 [v(28,24,43),v(0,14.4,0)],
 [v(13.9,23.6,21.7),v(1.2,19.9,3.3)],
 [v(2.75,22.88,5.80),v(2.15,21.95,3.46)]
]);
const inside=([
 [v(10.9,15.7,16.7),v(0,.32,0)],
 [v(9.8,13,14.4),v(0,.45,.08)],
 [v(-1.05,4.02,6.60),v(-2.36,.75,1.15)],
 [v(-1.40,3.97,-.28),v(-3.93,.55,-2.70)],
 [v(-11.6,15.6,14.2),v(0,.44,0)]
]);
const pos=new T.Vector3(), target=new T.Vector3(), right=new T.Vector3(), up=v(0,1,0);
let mobile=false, cur=scroll, previous=-1, lastScene, dirty=true;
function resize(){const w=innerWidth,h=innerHeight;mobile=w<=730;camera.aspect=w/h;renderer.setSize(w,h,false);camera.updateProjectionMatrix();dirty=true;}
addEventListener('resize',resize,{passive:true});resize();
reduced.addEventListener('change',()=>{dirty=true;});
function between(a,b,t){
 pos.copy(a[0]).lerp(b[0],t);target.copy(a[1]).lerp(b[1],t);
}
function render(){
 requestAnimationFrame(render);
 cur=reduced.matches?(active===0?0:active+.20):Math.abs(cur-scroll)<.001?scroll:lerp(cur,scroll,.16);
 if(previous===cur&&!dirty)return;
 previous=cur;dirty=false;
 let scene, cover=0;
 if(cur<1.82){
 scene=exterior;
 if(cur<1.10)between(front[0],front[1],smooth(span(cur,.29,1.12)));
 else between(front[1],front[2],smooth(span(cur,1.18,1.82)));
 cover=smooth(span(cur,1.73,1.82));
 }else{
 scene=apartment;cover=1-smooth(span(cur,1.82,1.96));
 if(cur<2.34)between(inside[0],inside[1],smooth(span(cur,1.88,2.31)));
 else if(cur<3.20)between(inside[1],inside[2],smooth(span(cur,2.43,3.18)));
 else if(cur<4.20)between(inside[2],inside[3],smooth(span(cur,3.43,4.17)));
 else between(inside[3],inside[4],smooth(span(cur,4.35,5.0)));
 }
 if(reduced.matches)cover=0;
 flash.style.opacity=String(cover*.96);
 const distance=pos.distanceTo(target);
 right.subVectors(target,pos).cross(up).normalize();
 if(mobile){
 const widen=scene===exterior?(cur<1.3?.30:.12):(cur<2.65||cur>4.65?.37:.43);
 pos.addScaledVector(new T.Vector3().subVectors(pos,target),widen);
 target.y-=distance*(scene===exterior?.185:.26);
 camera.fov=51;
 }else{
 target.addScaledVector(right,-distance*(scene===exterior?.22:.23));
 camera.fov=44;
 }
 camera.updateProjectionMatrix();camera.position.copy(pos);camera.lookAt(target);
 if(lastScene!==scene){renderer.shadowMap.needsUpdate=true;lastScene=scene;}
 renderer.render(scene,camera);
 document.body.dataset.render='ready';
 document.body.dataset.scene=scene===exterior?'exterior':'apartment';
}
render();
}
