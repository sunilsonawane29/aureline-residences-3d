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
  while(i<5 && y+1.5>=sections[i+1].offsetTop) i++;
  const t=i===5?0:Math.max(0,Math.min(1,(y-sections[i].offsetTop)/(sections[i+1].offsetTop-sections[i].offsetTop)));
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
const limestone=mat(0xffffff,.84), lightStone=mat(0xffffff,.76), paving=mat(0xffffff,.94);
limestone.map=grain([153,139,120]);lightStone.map=grain([195,179,153]);paving.map=grain([108,104,101]);
const graphite=mat(0x252a30,.58,.38), darkBronze=mat(0x593e33,.64,.31), woodSoffit=mat(0xffffff,.84);
woodSoffit.map=grain([130,82,54],true);
const rail=mat(0x353c43,.42,.55), asphalt=mat(0xffffff,.97), greyLine=mat(0x756f68), porcelain=mat(0xb4a898), planter=mat(0x716a5d,.9);
asphalt.map=grain([59,60,62]);
const plantTones=[mat(0x3f512e),mat(0x546442),mat(0x727950),mat(0x39482c),mat(0x809069)];
const skyMesh=new T.Mesh(new T.SphereGeometry(183,32,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,toneMapped:false,
 vertexShader:'varying vec3 world; void main(){world=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:`
 varying vec3 world;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(world);float az=atan(d.x,-d.z);
 float h=max(0.,d.y);
 vec3 low=mix(vec3(.26,.28,.38),vec3(.60,.40,.34),pow(max(0.,cos(az+.37)),4.));
 vec3 col=mix(low,vec3(.095,.13,.235),smoothstep(-.03,.58,h));
 vec2 uv=vec2(az*4.7,d.y*25.);
 float f=noise(uv)+.45*noise(uv*2.08)+.20*noise(uv*4.45);
 float clouds=smoothstep(.80,1.14,f)*smoothstep(.02,.13,h)*(1.-smoothstep(.36,.64,h));
 col=mix(col,col*.61+vec3(.07,.06,.08),clouds*.6);
 float haze=exp(-abs(d.y)*12.);col=mix(col,low,haze*.28);
 gl_FragColor=vec4(col,1.);
 }`
}));
skyMesh.renderOrder=-2;exterior.add(skyMesh);
exterior.fog.color.set(0x725e66);exterior.fog.density=.0097;
const envCanvas=document.createElement('canvas');envCanvas.width=512;envCanvas.height=256;
const ec=envCanvas.getContext('2d'), grad=ec.createLinearGradient(0,0,0,256);
grad.addColorStop(0,'#334261');grad.addColorStop(.44,'#a88682');grad.addColorStop(.53,'#827477');grad.addColorStop(.61,'#3e424e');grad.addColorStop(1,'#252936');
ec.fillStyle=grad;ec.fillRect(0,0,512,256);ec.fillStyle='#202632';
for(let i=0;i<49;i++){const x=i*11,w=5+rand()*14,h=3+rand()*22;ec.fillRect(x,132-h,w,38+h);}
const envMap=new T.CanvasTexture(envCanvas);envMap.colorSpace=T.SRGBColorSpace;envMap.mapping=T.EquirectangularReflectionMapping;exterior.environment=envMap;exterior.environmentIntensity=.72;
const railGlass=new T.MeshPhysicalMaterial({color:0x7e92a3,roughness:.16,metalness:.27,transparent:true,opacity:.32,depthWrite:false,envMapIntensity:1.2});
const darkGlazing=new T.MeshPhysicalMaterial({color:0x546873,roughness:.22,metalness:.57,envMapIntensity:1.45});
const windowGlass=new T.MeshPhysicalMaterial({color:0xa4b7ca,roughness:.19,metalness:.36,transparent:true,opacity:.18,depthWrite:false,envMapIntensity:1.45});
const strip=glow(0xf3be83,1.8), headLamp=glow(0xf5d6aa,2.1), tail=glow(0xf24b39,.8);
function renderRoomTexture(i){
 const cv=document.createElement('canvas');cv.width=192;cv.height=224;const ctx=cv.getContext('2d'),x=192,y=224;
 const g=ctx.createLinearGradient(0,0,0,y);
 const amb=['#664e40','#816450','#4e443e','#89765e','#34383a','#b59773'];
 g.addColorStop(0,'#363035');g.addColorStop(.39,amb[i%6]);g.addColorStop(1,i%2?'#6d5341':'#5b4940');
 ctx.fillStyle=g;ctx.fillRect(0,0,x,y);
 function shape(cl,pts){ctx.fillStyle=cl;ctx.beginPath();ctx.moveTo(...pts[0]);for(const j of pts.slice(1))ctx.lineTo(...j);ctx.closePath();ctx.fill();}
 shape('#b29674',[[25,28],[156,32],[171,170],[19,171]]);
 shape('#6d5746',[[0,0],[25,28],[19,171],[0,222]]);
 shape('#6f5b4b',[[156,32],[192,0],[192,224],[171,170]]);
 shape('#a47e58',[[19,171],[171,170],[192,224],[0,224]]);
 shape('#61564e',[[0,0],[192,0],[156,32],[25,28]]);
 const l=ctx.createRadialGradient(107,42,0,107,52,104);l.addColorStop(0,i%3?'#ffc77ca8':'#f4daae84');l.addColorStop(1,'#ffbd6400');
 ctx.fillStyle=l;ctx.fillRect(10,28,175,164);ctx.fillStyle='#ffe7ae';ctx.fillRect(88,29,29,3);
 if(i%3===0){ctx.fillStyle='#665046';ctx.fillRect(48,94,108,71);ctx.fillStyle='#bba68c';ctx.fillRect(51,104,101,50);ctx.fillStyle='#d4bba1';ctx.fillRect(56,122,93,31);ctx.fillStyle='#a08772';ctx.fillRect(85,106,23,24);ctx.fillRect(112,105,25,20);}
 else if(i%3===1){ctx.fillStyle='#725d4a';ctx.fillRect(28,109,119,55);ctx.fillStyle='#c9a783';ctx.fillRect(32,124,112,32);ctx.fillStyle='#54483b';ctx.fillRect(76,165,76,7);ctx.fillRect(86,172,4,14);ctx.fillRect(138,172,4,14);}
 else{ctx.fillStyle='#865d43';ctx.fillRect(31,61,33,112);ctx.fillRect(134,76,19,93);ctx.fillStyle='#5c423b';ctx.fillRect(67,121,65,4);ctx.fillRect(69,125,4,42);ctx.fillRect(122,125,4,42);}
 if(i%2===0){ctx.fillStyle='#534339';ctx.fillRect(100,62,36,30);ctx.fillStyle='#b28c64';ctx.fillRect(103,65,30,24);}
 ctx.fillStyle='#675448';ctx.fillRect(161,87,2,80);ctx.fillStyle='#e9cf98';ctx.fillRect(151,82,21,13);
 for(let k=0;k<6;k++){ctx.fillStyle=k%2?'#e4c4a208':'#19191e12';ctx.fillRect(i%2?5+k*3:171+k*3,0,2,y);}
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tx;
}
const rooms=Array.from({length:8},(_,i)=>{
 const m=new T.MeshBasicMaterial({map:renderRoomTexture(i),color:i>4?0xf6c58d:0xb99a7e,fog:true});m.toneMapped=false;return m;
});
const warmFill=new T.PointLight(0xffbd76,82,16,2);warmFill.position.set(.1,2.42,4.8);exterior.add(warmFill);
const streetFill=new T.DirectionalLight(0x8ea7d5,.88);streetFill.position.set(-18,14,-22);exterior.add(streetFill);
const W=11.95,D=7.8,F=2.56,O=3.06,N=13;
const floorY=k=>O+k*F;
b(towers,asphalt,0,-.29,0,260,.45,260,false);
b(towers,paving,0,-.023,-.35,25,.32,20.0);
b(towers,porcelain,0,.126,8.85,24.9,.11,.39);
b(towers,graphite,0,.22,0,16.8,.35,12.8);
b(towers,limestone,0,.45,-.22,16.2,.16,12.5);
const dims=[[-5.09,1.45],[-3.48,1.64],[-1.78,1.56],[0,1.67],[1.79,1.56],[3.49,1.64],[5.10,1.45]];
function glazing(p,x,z,y,w,h,index,fac=0,show=false){
 const g=group(p,x,y,z,fac), mh=h/2;
 b(g,graphite,0,mh,0,w+.11,h+.08,.13);
 if(index>=0){
 b(g,rooms[index],0,mh,.079,w-.07,h-.07,.012,false);
 b(g,windowGlass,0,mh,.102,w-.075,h-.082,.014,false);
 const q=index%2?1:-1,curtain=show?linen:woodSoffit;
 b(g,curtain,q*w*.37,mh,.128,w*.18,h-.10,.017,false);
 for(let l=0;l<5;l++)b(g,darkBronze,q*w*.37+(l-2)*w*.025,mh,.143,.014,h-.10,.019,false);
 }else{
 b(g,darkGlazing,0,mh,.084,w-.07,h-.065,.015,false);
 if(rand()<.44)b(g,darkBronze,w*.36,mh,.103,w*.17,h-.13,.020,false);
 }
 b(g,rail,0,mh,.148,.04,h,.049,false);
 for(const off of [-1,1])b(g,rail,off*w*.496,mh,.132,.049,h+.04,.075);
 b(g,rail,0,.037,.155,w+.036,.066,.07);
 b(g,rail,0,h-.037,.155,w+.036,.058,.073);
 if(w>1.5)b(g,rail,0,.34,.143,w-.04,.022,.044,false);
 return g;
}
function bal(p,x,y,z,w,depth,lit=false){
 const at=group(p,x,y,z);
 b(at,lightStone,0,0,0,w,.17,depth);
 b(at,limestone,0,.091,0,w-.15,.019,depth-.085,false);
 b(at,woodSoffit,0,-.107,0,w-.07,.045,depth-.067,false);
 b(at,darkBronze,0,.01,depth/2+.010,w+.033,.071,.028);
 const hh=.93,front=depth/2-.025;
 b(at,rail,0,hh,front,w+.035,.045,.047);
 b(at,railGlass,0,.497,front,w-.185,.77,.026,false);
 for(let k=0;k<6;k++)b(at,rail,(k/5-.5)*(w-.06),hh*.55,front,.037,hh*.9,.052);
 for(const a of [-1,1]){
  b(at,rail,a*w*.49,hh,0,.038,.045,depth);
  b(at,railGlass,a*w*.49,.495,0,.025,.77,depth-.09,false);
 }
 for(const q of [-.31,.31])c(at,lit?strip:graphite,q*w,-.139,0,.065,.025,.065,false);
 if(lit)b(at,strip,0,-.107,front-.04,w-.23,.016,.023,false);
}
b(towers,graphite,0,3.00,0,15.45,.47,10.62);
b(towers,lightStone,0,3.27,0,15.62,.26,10.82);
b(towers,graphite,0,1.81,-.37,14.85,2.51,9.42);
for(let i=-5;i<=5;i++)glazing(towers,i*1.24,4.50,.55,1.19,2.40,(i+8)%8,0,Math.abs(i)<3);
for(const x of [-7.44,7.44])for(let i=-3;i<=3;i++)glazing(towers,x,i*1.29,.55,1.22,2.35,i%3===0?5:-1,x>0?Math.PI/2:-Math.PI/2);
b(towers,lightStone,0,3.1,5.77,6.55,.23,2.64);
b(towers,woodSoffit,0,2.955,5.79,6.40,.079,2.51);
b(towers,strip,0,2.915,6.987,6.39,.017,.035,false);
for(const x of [-3.01,3.01])b(towers,limestone,x,1.66,6.66,.23,2.64,.25);
for(let i=0;i<7;i++)c(towers,headLamp,(i-3)*.88,2.90,6.09,.072,.038,.072,false);
for(let j=0;j<4;j++)b(towers,paving,0,.30-j*.065,6.03+j*.33,5.82+j*.21,.17,.82+j*.10);
for(const x of [-.9,.9]){b(towers,graphite,x,1.56,4.67,1.80,2.06,.11);b(towers,windowGlass,x,1.56,4.79,1.72,1.98,.024,false);b(towers,copper,x-.10,1.46,4.82,.025,.69,.028);}
function sign(){
 const cv=document.createElement('canvas');cv.width=512;cv.height=64;const ctx=cv.getContext('2d');
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='33px Georgia';ctx.fillStyle='#ffce95';ctx.fillText('A U R E L I N E',256,32);
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Mesh(new T.PlaneGeometry(3.18,.40),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,toneMapped:false}));
 mesh.position.set(0,3.14,7.113);towers.add(mesh);
}
sign();
b(towers,graphite,0,(floorY(N)+3.1)/2,0,W-.48,floorY(N)-3.1,D-.72);
for(let k=0;k<N;k++){
 const y=floorY(k), focus=k===8, crown=k>=11;
 const step=crown?.24:0, w=W-step*2;
 b(towers,lightStone,0,y,0,w+.23,.19,D+.25);
 b(towers,darkBronze,0,y-.09,D/2+.14,w+.18,.055,.07,false);
 for(const [x,lw] of dims){
 const lighted=focus&&x>=1.65&&x<=5.2 ? 6+(x>4?1:0) : rand()<.35?Math.floor(rand()*6):-1;
 glazing(towers,x,D/2,y+.13,lw-.13-(Math.abs(x)>5?step:0),F-.33,lighted,0,focus);
 if(Math.abs(x)===1.79||x===0){
  b(towers,limestone,x+.80,y+1.19,D/2+.16,.19,F-.21,.26);
  b(towers,darkBronze,x+.71,y+1.19,D/2+.306,.037,F-.29,.062);
 }
 }
 for(let n=0;n<5;n++){
 const z=(n-2)*1.52;
 for(const s of [-1,1])glazing(towers,s*w/2,z,y+.13,1.41,F-.33,rand()<.31?Math.floor(rand()*6):-1,s*Math.PI/2);
 }
 for(const side of [-1,1]){
 const deep=(k%3===0&&side<0)||(k%3===1&&side>0);
 const wid=focus&&side>0?5.24:deep?5.36:4.94;
 if(!crown||k===12)bal(towers,side*3.13,y+.09,D/2+.65,wid,deep?1.68:1.42,focus&&side>0);
 }
 if(k%3!==1)for(const x of [-.46,.47]) b(towers,darkBronze,x,y+1.26,D/2+.19,.048,F-.13,.32);
}
for(const x of [-W/2+.01,W/2-.01]){
 b(towers,lightStone,x,(floorY(N)+3.5)/2,D/2+.15,.37,floorY(N)-3.3,.45);
 b(towers,darkBronze,x+.19,(floorY(N)+3.5)/2,D/2+.30,.058,floorY(N)-3.3,.14);
}
b(towers,lightStone,0,floorY(N),0,W,.29,D+.42);
b(towers,limestone,-1.62,floorY(N)+.70,-1.24,4.63,1.13,3.04);
b(towers,graphite,-1.62,floorY(N)+1.32,-1.24,4.81,.15,3.19);
for(const z of [-3.71,3.71]){b(towers,limestone,0,floorY(N)+.47,z,11.76,.65,.19);b(towers,darkBronze,0,floorY(N)+.80,z,11.87,.067,.23);}
for(const x of [-5.86,5.86])b(towers,limestone,x,floorY(N)+.47,0,.17,.65,7.45);
b(towers,darkBronze,3.15,floorY(N)+2.02,1.78,4.58,.12,2.84);
for(const x of [1.04,5.21])for(const z of [.49,3.15])b(towers,graphite,x,floorY(N)+1.09,z,.108,1.92,.105);
for(const x of [1.4,2.02,2.64,3.26,3.88,4.5]) b(towers,darkBronze,x,floorY(N)+2.15,1.79,.105,.1,2.94);
for(let j=0;j<33;j++){
 const sign=j%2===0?1:-1,x=sign*(15.4+rand()*88),z=-13-rand()*71,w=3.3+rand()*8.3,d=3.4+rand()*9,h=3+rand()*18;
 if(z>-29&&Math.abs(x)<22)continue;
 b(towers,cityM[j%4],x,h/2,z,w,h,d,false);
 b(towers,cityM[(j+1)%4],x,h+.26,z,w*.94,.52,d*.95,false);
 for(let k=1;k<h-1;k+=1.38)for(let n=0;n<Math.min(8,w);n++){
  if(rand()<.43)b(towers,night[Math.floor(rand()*4)],x-w*.40+n*w/8,k,z+d/2+.027,.32,.38,.046,false);
 }
}
for(let i=0;i<35;i++)b(towers,greyLine,-55+i*3.3,-.046,12.25,1.55,.024,.058,false);
for(let i=0;i<40;i++){
 const x=-32+i*1.52;b(towers,porcelain,x,.151,8.86,1.28,.068,.34,false);
}
for(let i=0;i<10;i++){
 b(towers,paving,-10.25+i*.73,.166,7.91,.68,.021,.57,false);
 b(towers,paving,3.62+i*.73,.166,7.91,.68,.021,.57,false);
}
for(let j=-3;j<=3;j++){
 const x=j*5.51;c(towers,graphite,x,1.94,9.16,.073,3.6);
 b(towers,darkBronze,x,3.72,9.42,.089,.085,.65);
 b(towers,headLamp,x,3.675,9.72,.22,.037,.27,false);
 b(towers,graphite,x,3.77,9.72,.31,.095,.33);
}
function plant(p,x,y,z,s=1,land=false){
 const at=group(p,x,y,z);
 if(!land)c(at,planter,0,.15*s,0,.36*s,.31*s,.36*s);
 const treeH=land?1.49:1.0;const base=land?0:.24*s;
 c(at,dirt,0,base+treeH*.30*s,0,.055*s,treeH*.66*s,.051*s);
 for(let j=0;j<(land?16:8);j++){
 const a=j*2.399,r=(.10+rand()*.30)*s,wx=(.22+rand()*.30)*s;
 const m=geo(at,leafGeo,plantTones[j%plantTones.length],Math.cos(a)*r,base+treeH*(.50+rand()*.32)*s,Math.sin(a)*r,wx,wx*(.79+rand()*.84),wx);
 m.rotation.set(rand(),rand()*6.28,rand());
 }
}
for(const [x,z,s] of [[-8.9,5.25,3.9],[8.9,5.08,3.7],[-9.1,-4.1,3.5],[9.13,-4.7,3.7],[-11.3,1.2,3.25],[11.4,7.3,3.8],[15.6,1.9,3.1],[-15.7,-3.5,4.4]])plant(towers,x,.15,z,s,true);
for(const x of [-5.6,-4.45,4.42,5.55])plant(towers,x,.31,6.35,.88);
for(let j=0;j<8;j++){
 const x=-8.7+j*2.46,z=7.40;
 if(Math.abs(x)<3.1)continue;b(towers,planter,x,.25,z,1.54,.25,.73);
 for(let m=0;m<6;m++)geo(towers,leafGeo,plantTones[m%5],x+(m-2.5)*.225,.41+rand()*.17,z,.39,.46,.63);
}
const rubber=mat(0x222224,.96),carBodies=[mat(0x4a5864,.25,.59),mat(0x9d9c99,.22,.45),mat(0x75433d,.26,.48)];
function car(x,z,rot,m){
 const p=group(towers,x,.06,z,rot);
 b(p,m,0,.33,0,.99,.31,2.25);
 b(p,m,0,.52,-.16,.83,.23,1.31);
 b(p,darkGlazing,0,.592,-.18,.79,.22,1.23);
 b(p,m,0,.724,-.21,.70,.04,.75);
 for(const a of [-1,1])for(const k of [-1,1]){
 const tire=c(p,rubber,a*.48,.254,k*.68,.39,.13);tire.rotation.z=Math.PI/2;
 const alloy=c(p,edge,a*.55,.254,k*.68,.22,.023);alloy.rotation.z=Math.PI/2;
 }
 for(const a of [-1,1]){
 b(p,headLamp,a*.32,.384,1.13,.20,.055,.035,false);
 b(p,tail,a*.32,.36,-1.132,.22,.058,.038,false);
 }
}
car(-6.6,10.86,Math.PI/2,carBodies[0]);car(8.80,13.64,-Math.PI/2,carBodies[1]);car(6.2,6.8,Math.PI/2,carBodies[2]);
for(let k=0;k<N;k++){
 const y=floorY(k), focus=k===8;
 for(const x of [-5.50,5.51]){
  if(k<11 && (k%3===0 || k%3===1)){
   for(let l=0;l<4;l++)b(towers,woodSoffit,x+(l-1.5)*.11,y+1.23,D/2+.53,.044,F-.29,.22);
  }
 }
 if(k>0&&k<11&&k%2===0){
  const p=k%4===0?-4.85:4.7;
  b(towers,planter,p,y+.36,4.69,1.11,.35,.33);
  for(let j=0;j<5;j++)geo(towers,leafGeo,plantTones[j],p+(j-2)*.19,y+.58+rand()*.09,4.68,.27,.26,.27);
 }
 if(focus){
  b(towers,strip,3.46,y+2.38,D/2+.14,4.53,.036,.028,false);
 }
}
for(let j=0;j<16;j++){
 const x=-42+j*7.2,z=-35-rand()*19,h=8+rand()*15;
 if(Math.abs(x)<12 && j%2===0)continue;
 b(towers,cityM[j%4],x,h/2,z,4.8+rand()*3,h,5.0,false);
 for(let k=1.5;k<h-1;k+=1.64)for(let n=-2;n<=2;n++)
 if(rand()<.38)b(towers,night[(j+k>18)?2:0],x+n*.79,k,z+2.53,.29,.35,.038,false);
}
for(let j=0;j<5;j++){
 const x=12.8+j*2.1;
 b(towers,paving,x,.082,8.88,2.07,.16,.66,false);
 b(towers,greyLine,x,0,10.27,.06,.02,1.9,false);
}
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
 [v(31.5,27.8,56.5),v(0,17.1,0)],
 [v(12.4,27.4,25.7),v(2.0,21.8,3.2)],
 [v(3.15,24.2,5.72),v(3.2,23.95,3.89)]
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
 target.addScaledVector(right,-distance*(scene===exterior?.18:.23));
 camera.fov=44;
 }
 camera.updateProjectionMatrix();camera.position.copy(pos);camera.lookAt(target);
 if(lastScene!==scene){renderer.shadowMap.needsUpdate=true;lastScene=scene;}
 renderer.render(scene,camera);
 document.body.dataset.render='ready';
 document.body.dataset.scene=scene===exterior?'exterior':'apartment'; document.body.dataset.facade='architectural-dusk';
}
render();
}
