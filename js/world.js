// La lavandería: escenario, obstáculos y su dibujo interpolado.
import {THREE,LOW} from './geo.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries,mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {solids,rows,discs,pend,irons,balls,posts,checks,FINISH,WATER,W,TAU,rnd,clamp,lerp,sstep,soapX,pendA,ironAt,ironU,ballAt,windAt} from './map.js';
import * as X from './tex.js';
import {fuzz,paint,veil} from './sock.js';
const smooth=g=>{g.deleteAttribute('uv');g.deleteAttribute('normal');return mergeVertices(g,1e-3)};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const scene=new THREE.Scene();
export const TOUCH=LOW;
const FOG='#fbe9c0';scene.fog=new THREE.Fog(FOG,34,235);scene.background=new THREE.Color('#f6dc98');

/* ── luz ── */
const hemi=new THREE.HemisphereLight('#fff8e8','#d3c2dc',.55),muros=[],ventanas=[];let cielo;export let boveda; // en el móvil la bóveda va con la cámara: así no obliga a dibujar hasta el fondo
export function light(R){
  R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  // entorno con ventanales para los reflejos
  const e=new THREE.Scene();const g=new THREE.SphereGeometry(50,32,24),c=[];for(let i=0;i<g.attributes.position.count;i++){const y=g.attributes.position.getY(i)/50;const k=new THREE.Color().set(y<0?'#9fb0ee':'#ffe9bd').lerp(new THREE.Color(y<0?'#5570e0':'#fffaf0'),Math.abs(y));c.push(k.r*.95,k.g*.95,k.b*.95)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));e.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  for(let i=0;i<8;i++){const m=new THREE.Mesh(new THREE.CircleGeometry(9,24),new THREE.MeshBasicMaterial({color:new THREE.Color(5,5.4,6),side:THREE.DoubleSide}));const a=i/8*TAU+.3;m.position.set(Math.cos(a)*38,20,Math.sin(a)*38);m.lookAt(0,0,0);e.add(m)}
  const top=new THREE.Mesh(new THREE.PlaneGeometry(34,34),new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,3,2.6),side:THREE.DoubleSide}));top.position.y=44;top.rotation.x=Math.PI/2;e.add(top);
  const P=new THREE.PMREMGenerator(R);scene.environment=P.fromScene(e,.02).texture;scene.environmentIntensity=.44;P.dispose();
  scene.add(hemi);
}
const SM=TOUCH?1024:2048,SR=26;
export const sun=new THREE.DirectionalLight('#ffedc8',3.2);sun.castShadow=true;sun.shadow.mapSize.set(SM,SM);Object.assign(sun.shadow.camera,{left:-SR,right:SR,top:SR,bottom:-SR,near:1,far:95});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.045;sun.shadow.radius=3;scene.add(sun,sun.target);
const SD=V(.42,1,.5).normalize(),sr=V().crossVectors(V(0,1,0),SD).normalize(),su=V().crossVectors(SD,sr);
export function aimSun(x,y,z){ // ancla la sombra a la rejilla de téxeles: sin parpadeo al avanzar
  const q=V(x,y,z),t=2*SR/SM,a=Math.round(q.dot(sr)/t)*t,b=Math.round(q.dot(su)/t)*t,c=q.dot(SD);q.set(0,0,0).addScaledVector(sr,a).addScaledVector(su,b).addScaledVector(SD,c);sun.target.position.copy(q);sun.position.copy(q).addScaledVector(SD,50);sun.target.updateMatrixWorld()}

/* ── materiales y piezas ── */
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.6,...o});
const M={white:std('#fffaf0',{roughness:.32}),tom:std('#e8402a',{roughness:.32}),blue:std('#2447e0',{roughness:.32}),sun:std('#ffc21a',{roughness:.36}),pink:std('#f58ab0',{roughness:.35}),mint:std('#5fc9b8',{roughness:.35}),cream:std('#fff0cc',{roughness:.4}),
  chrome:std('#dfe6f5',{metalness:1,roughness:.16}),steel:std('#b9c3dc',{metalness:.9,roughness:.32}),dark:std('#1b2354',{roughness:.45}),rubber:std('#2a2c46',{roughness:.8}),rope:std('#fff1d0',{roughness:.95}),wood:std('#ffffff',{map:X.woodT,roughness:.68}),
  led:new THREE.MeshBasicMaterial({color:'#7df7ff'})};
for(const k of['white','tom','blue','sun','pink','mint','cream','chrome','steel','wood'])veil(M[k]);
// todo cuelga de un grupo: la sala, el recorrido o cada una de las rondas
export const room=new THREE.Group(),course=new THREE.Group();scene.add(room,course);let root=course;export const setRoot=r=>root=r;
const mesh=(g,m,x=0,y=0,z=0,p=root,sh=true)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=sh;p.add(o);return o};
const grp=(x=0,y=0,z=0,p=root)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
const cyl=(a,b,h,n=24,open=false)=>new THREE.CylinderGeometry(a,b,h,n,1,open),rbox=(w,h,d,r=.2,s=4)=>new RoundedBoxGeometry(w,h,d,LOW?Math.min(s,r>.8?3:r>.24?2:1):s,Math.min(r,w/2-.001,h/2-.001,d/2-.001));
// orienta el perfil para que las caras miren siempre hacia fuera
const lathe=(p,n=48)=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}if(p[0][0]!==0||p[p.length-1][0]!==0){s=0;const q=[[0,p[0][1]],...p,[0,p[p.length-1][1]]];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];s+=a[0]*b[1]-b[0]*a[1]}}return new THREE.LatheGeometry((s<0?[...p].reverse():p).map(q=>new THREE.Vector2(...q)),n)};
const tube=(p,r,n=40,k=10,closed=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>V(...q)),closed),n,r,k,closed);
// UV planar que envuelve las franjas por los cantos; uv1 a escala real para el relieve
function wrapUV(g,hw,len,vs=8,ds=3.4,v0=0){const p=g.attributes.position,n=g.attributes.normal,a=[],b=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),nz=Math.abs(n.getZ(i));
    const over=nz>.75?(z>0?-1:1)*(y):0,side=nx>.75?y:0;a.push(.5+x/hw*.5,(-z+over*.9+v0)/vs);b.push((x+side)/ds,(-z+over)/ds)}
  g.setAttribute('uv',new THREE.Float32BufferAttribute(a,2));g.setAttribute('uv1',new THREE.Float32BufferAttribute(b,2));return g}
const blobM=new THREE.MeshBasicMaterial({map:X.blobT,color:'#3a1f4a',transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const AO=(x,y,d,w,h=w,sl=0)=>{const o=mesh(new THREE.PlaneGeometry(w,h),blobM,x,y+.02,-d,root,false);o.rotation.x=-Math.PI/2+sl;o.renderOrder=1;return o};

/* ── plataformas ── */
const towelM=(c,s)=>{const m=fuzz(std('#fff',{map:X.towel(c,s),normalMap:X.terryN,normalScale:new THREE.Vector2(.75,.75),roughness:1,envMapIntensity:.55}),.2),old=m.onBeforeCompile;
  m.onBeforeCompile=q=>{old(q);q.uniforms.pile={value:X.terryT};q.fragmentShader='uniform sampler2D pile;\n'+q.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat pl=texture2D(pile,vNormalMapUv).r;diffuseColor.rgb*=.72+.13*pl;')};m.customProgramCacheKey=()=>'towel';return m};
const tm=new Map(),TM=(c,s)=>{const k=c+s;if(!tm.has(k))tm.set(k,towelM(c,s));return tm.get(k)};
export const marks=[];const sponges=[];const dynamic=new Set();
const rulerM=std('#fff',{map:X.rulerT,roughness:.45});
export function platform(s){
  if(s.k!=='b'||s.soap)return;const L=Math.hypot(s.hd*2,s.sl*s.hd*2),rx=Math.atan(s.sl),yc=s.y+s.sl*s.hd;
  if(s.sponge){const g=grp(s.x,s.y-s.th,-s.d);sponges.push(g);dynamic.add(g);const m=fuzz(std('#fff',{map:X.spongeC,normalMap:X.spongeN,roughness:1}),.25);const uv=(g,k)=>{const p=g.attributes.position,n=g.attributes.normal,a=[];for(let i=0;i<p.count;i++){const f=Math.abs(n.getY(i))>.6;a.push((p.getX(i)+(Math.abs(n.getX(i))>.6?p.getZ(i):0))/k,(f?p.getZ(i):p.getY(i))/k)}g.setAttribute('uv',new THREE.Float32BufferAttribute(a,2));return g};
    mesh(uv(rbox(s.hw*2,s.th*.72,s.hd*2,.3),4),m,0,s.th*.64,0,g);mesh(uv(rbox(s.hw*2-.06,s.th*.34,s.hd*2-.06,.12),1.4),std('#1f9d72',{normalMap:X.terryN.clone(),roughness:1}),0,s.th*.15,0,g).material.normalMap.channel=0;return}
  if(s.hw<2&&!s.tw){const g=rbox(s.hw*2,s.th,L,.07,2),p=g.attributes.position,a=[];for(let i=0;i<p.count;i++)a.push(.5+p.getX(i)/s.hw*.5,.5-p.getZ(i)/L);g.setAttribute('uv',new THREE.Float32BufferAttribute(a,2));mesh(g,rulerM,s.x,yc-s.th/2,-s.d);
    for(const d of[s.d-s.hd+.6,s.d+s.hd-.6])for(const q of[-1,1])mesh(cyl(.13,.13,.08,14),M.steel,s.x+q*(s.hw-.45),s.y+.01,-d,root,false);
    // apoyos: carretes bajo los cortes del viento, barras finas entre los raíles del atajo
    if(s.high)for(const d of[52.25,58.75,65.25,71.75,78.25,84.75]){if(d<s.d-s.hd||d>s.d+s.hd)continue;mesh(cyl(.2,.24,11,16),M.chrome,s.x,-1.4,-d);mesh(cyl(.42,.42,.3,18),M.tom,s.x,3.95,-d);marks.push([s.x,d,.8,.8])}
    else for(const d of[s.d-s.hd+1.5,s.d+s.hd-1.5])if(d>184&&d<199)spool(s.x,d,10.75,.7);return}
  // pila de toallas dobladas
  const lay=[[0,s.th*.94,0,TM(s.c,s.s)],[.3,1.15,s.th*.94+.02,TM(s.s,s.c)],[.12,1.2,s.th*.94+1.12,TM(s.c,s.s)]];
  if(s.one)lay.length=1;lay.forEach(([k,h,o,m],i)=>{const g=wrapUV(rbox(s.hw*2-k*2,h,L-k*1.4+(s.sl?.3:0),i?.5:.42,5),s.hw,L,8,3.4,s.d+i*3);const q=mesh(g,m,s.x,yc-o-h/2,-s.d);q.rotation.x=rx});
  for(const sx of[-1,1])for(let d=s.d-s.hd+2.6;d<s.d+s.hd-1;d+=11){const h=s.y+s.sl*(d-s.d+s.hd)-4-WATER;if(h>-1&&!s.bare)spool(s.x+sx*(s.hw-2.4),d,Math.max(h+2.5,1.6))}
}
for(const s of solids)platform(s);
// carretes de hilo
function spool(x,d,h,lid=1){const y=WATER-1.5,c=['#e8402a','#ffc21a','#f58ab0','#2fae9a'][Math.abs(Math.round(d*.31+x))%4],k='sp'+c;if(!tm.has(k)){const t=X.threadN.clone();t.repeat.set(1,14);tm.set(k,std(c,{normalMap:t,normalScale:new THREE.Vector2(1.2,1.2),roughness:.55}))}
  mesh(lathe([[1.02,0],[1.2,.4],[1.24,h/2],[1.2,h-.4],[1.02,h]],28),tm.get(k),x,y,-d);mesh(lathe([[0,0],[1.75,0],[1.85,.1],[1.85,.32],[1.72,.45],[1.1,.55],[0,.55]].map(([a,b])=>[a*lid,b]),32),M.wood,x,y+h-.6,-d);marks.push([x,d,2.1,1])}

/* ── jabones en raíl ── */

{const g=rbox(5,1.02,4.4,.46,6);{const p=g.attributes.position,a=[];for(let i=0;i<p.count;i++)a.push(.5+p.getX(i)/4.3,.5-p.getZ(i)/3.5);g.setAttribute('uv',new THREE.Float32BufferAttribute(a,2))}
 const col=['#ff9fc4','#93ead6','#ffeebd','#ffbe6b','#b9acff'].map(c=>std(c,{roughness:.24,normalMap:X.soapN,normalScale:new THREE.Vector2(1.5,1.5)}));
 rows.forEach((r,i)=>{for(const z of[-1.1,1.1]){const b=mesh(cyl(.16,.16,31,14),M.chrome,0,-1.62,-r.d+z);b.rotation.z=Math.PI/2}
  for(const q of[-1,1]){mesh(rbox(.9,1,3.6,.25),M.white,q*15.4,-1.62,-r.d);mesh(cyl(.42,.55,6,18),M.chrome,q*15.4,-5,-r.d);marks.push([q*15.4,r.d,1,1])}
  r.s.forEach(s=>{const o=s.m=grp(s.x,0,-s.d);dynamic.add(o);mesh(g,col[i],0,-.51,0,o);mesh(rbox(5.4,.22,4.8,.1,2),M.white,0,-1.1,0,o);for(const q of[-1.8,1.8])mesh(rbox(.8,.5,3.2,.15,2),M.steel,q,-1.42,0,o,false);
   for(let k=0;k<9;k++){const a=rnd(TAU),b=mesh(new THREE.SphereGeometry(rnd(.1,.26),10,8),bubM(),Math.cos(a)*2.45,-.98,Math.sin(a)*2.15,o,false);b.scale.y=.7}})})}
function bubM(){return M.suds||(M.suds=std('#ffffff',{roughness:.35}))}

/* ── botones ── */
for(const s of discs){const r=s.r,g=s.m=grp(s.x,0,-s.d);dynamic.add(g);const c=std(s.c,{roughness:.2});
  mesh(lathe([[0,-.13],[r*.52,-.13],[r*.6,-.06],[r-.75,0],[r-.35,.03],[r-.12,-.04],[r,-.25],[r-.05,-.6],[r-.6,-.95],[0,-1]],72),c,0,0,0,g);
  const groove=mesh(new THREE.TorusGeometry(r*.6,.05,8,72),std(new THREE.Color(s.c).multiplyScalar(.55),{roughness:.4}),0,-.045,0,g,false);groove.rotation.x=Math.PI/2;
  for(let i=0;i<4;i++){const a=i*TAU/4+TAU/8,x=Math.cos(a)*1.5,z=Math.sin(a)*1.5,q=mesh(new THREE.CircleGeometry(.55,28),M.rubber,x,-.118,z,g,false);q.rotation.x=-Math.PI/2;const t=mesh(new THREE.TorusGeometry(.56,.075,8,28),c,x,-.11,z,g,false);t.rotation.x=Math.PI/2}
  for(const k of[-.7,.7])for(const a of[TAU/8,-TAU/8]){const n=[Math.cos(a+TAU/4)*k*.17,-Math.sin(a+TAU/4)*k*.17],p=q=>[Math.cos(a)*q+n[0],0,-Math.sin(a)*q+n[1]];const A=p(-1.5),Bb=p(1.5);A[1]=Bb[1]=-.16;const m1=p(-1.1),m2=p(1.1);m1[1]=m2[1]=a>0?-.02:.03;mesh(tube([A,m1,m2,Bb],.115,16,8),M.rope,0,0,0,g,false)}
  mesh(lathe([[.7,0],[.7,3.5],[1.3,4.2],[1.5,4.6]],28),M.wood,s.x,-5.6,-s.d);mesh(lathe([[2.4,0],[2.3,.4],[.8,.9],[.7,1.2]],32),M.wood,s.x,WATER-.2,-s.d);marks.push([s.x,s.d,r*.62,.8]);
  if(s.bar){const h=s.h=grp(s.x,0,-s.d);dynamic.add(h);mesh(lathe([[.66,0],[.7,.12],[.5,.3],[.42,1.2],[.5,1.35],[.3,1.5],[0,1.52]],28),M.sun,0,-.1,0,h);
    // percha de madera
    const sh=new THREE.Shape();sh.moveTo(-5.35,-.2);sh.quadraticCurveTo(-5.5,.02,-5.2,.14);sh.quadraticCurveTo(-2,.32,-.7,.46);sh.quadraticCurveTo(0,.58,.7,.46);sh.quadraticCurveTo(2,.32,5.2,.14);sh.quadraticCurveTo(5.5,.02,5.35,-.2);sh.quadraticCurveTo(5,-.34,4.6,-.26);sh.quadraticCurveTo(0,-.05,-4.6,-.26);sh.quadraticCurveTo(-5,-.34,-5.35,-.2);
    const eg=new THREE.ExtrudeGeometry(sh,{depth:.26,bevelSize:.09,bevelThickness:.1,bevelSegments:4,curveSegments:14}).translate(0,.58,-.13);{const u=eg.attributes.uv,p=eg.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getY(i)*.5,p.getX(i)*.16)}mesh(toCreasedNormals(eg,.7),M.wood,0,0,0,h);
    for(const q of[-1,1])mesh(cyl(.42,.42,.5,20),M.tom,q*4.9,.56,0,h).rotation.z=Math.PI/2;
    mesh(tube([[0,1.35,0],[0,1.95,0],[.06,2.15,0],[.5,2.4,0],[.62,2.85,0],[.25,3.25,0],[-.25,3.15,0],[-.42,2.85,0]],.085,44,10),M.chrome,0,0,0,h)}
}

/* ── pinzas de madera con muelle ── */
const pinProf=(()=>{const s=new THREE.Shape();s.moveTo(.02,0);s.lineTo(.115,.02);s.quadraticCurveTo(.165,.1,.165,.3);s.lineTo(.16,.62);s.quadraticCurveTo(.16,.8,.125,.97);s.quadraticCurveTo(.11,1,.075,.995);s.quadraticCurveTo(.07,.8,.02,.66);s.quadraticCurveTo(.055,.61,.02,.56);s.lineTo(.02,.27);s.quadraticCurveTo(.075,.215,.02,.16);s.lineTo(.02,0);return s})();
const pinHalf=(()=>{const g=new THREE.ExtrudeGeometry(pinProf,{depth:.18,bevelSize:.012,bevelThickness:.014,bevelSegments:3,curveSegments:22}).translate(0,0,-.09);const u=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<u.count;i++)u.setXY(i,(p.getX(i)+p.getZ(i))*1.7,p.getY(i)*.9);return g})();
const pinLow=new THREE.ExtrudeGeometry(pinProf,{depth:.18,bevelEnabled:false,curveSegments:2}).translate(0,0,-.09);
const pinSpring=mergeGeometries([...Array.from({length:9},(_,i)=>new THREE.TorusGeometry(.05,.0155,8,24).translate(0,.612,(i-4)*.0285)),...[-1,1].map(q=>tube([[0,.662,q*.114],[q*.075,.63,q*.122],[q*.15,.545,q*.118],[q*.182,.515,q*.085],[q*.184,.51,0],[q*.183,.506,-q*.05]],.0145,34,8))].map(g=>g.index?g.toNonIndexed():g));
const pinM=Object.fromEntries(Object.entries({sun:std('#ffc21a',{map:X.paintT,roughness:.5}),blue:std('#2f52ea',{map:X.paintT,roughness:.5}),red:std('#ea4a34',{map:X.paintT,roughness:.5}),wood:std('#fff',{map:X.woodT,roughness:.68})}).map(([k,m])=>[k,veil(m,'o')])),pinC=veil(M.chrome.clone(),'o');
function pin(x,y,d,h,m=M.wood,w=1){const g=grp(x,y,-d);g.scale.set(h*w,h,h*w);mesh(pinHalf,m,0,0,0,g);const b=mesh(pinHalf,m,0,0,0,g);b.rotation.y=Math.PI;mesh(pinSpring,pinC,0,0,0,g);return g}
const poleG=new Map();function pole(x,y,d,h,r=.42,m){m=m||(M.pole||(M.pole=veil(std('#fff',{map:X.poleT,roughness:.35}))));const g=cyl(r,r,h,24,true),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,u.getY(i)*h/3.2);mesh(g,m,x,y+h/2,-d);mesh(lathe([[0,.55],[r*.7,.5],[r*1.25,.3],[r*1.3,0],[r*1.1,-.12],[r*.9,-.12]],28),M.sun,x,y+h,-d)}
posts.forEach((p,i)=>{if(p.hub)return;const g=pin(p.x,p.y-.05,p.d,2.35,[pinM.sun,pinM.blue,pinM.wood][i%3],1.25);dynamic.add(g);AO(p.x,p.y,p.d,2.2,2.2,p.d>200?Math.atan(.25):0)});

/* ── botes colgantes ── */
let bdS,lab,labM,cap;{const s=new THREE.Shape();s.moveTo(-.95,-1);s.lineTo(.95,-1);s.quadraticCurveTo(1.08,-1,1.08,-.85);s.lineTo(1.05,.25);s.quadraticCurveTo(1,.75,.45,.95);s.lineTo(-.45,.95);s.quadraticCurveTo(-1,.75,-1.05,.25);s.lineTo(-1.08,-.85);s.quadraticCurveTo(-1.08,-1,-.95,-1);
 const h=new THREE.Path();h.absellipse(.62,.32,.2,.33,0,TAU,true,.35);s.holes.push(h);
 const bd=new THREE.ExtrudeGeometry(s,{depth:.55,bevelSize:.2,bevelThickness:.26,bevelSegments:6,curveSegments:14}).translate(0,0,-.275);bdS=toCreasedNormals(bd,.7);lab=new THREE.PlaneGeometry(1.35,1.2);labM=std('#fff',{map:X.labelT,roughness:.4});
 cap=mergeGeometries([lathe([[0,.55],[.4,.55],[.46,.48],[.46,0],[.5,0],[.5,-.12],[0,-.12]],28),...Array.from({length:18},(_,i)=>rbox(.05,.42,.05,.02,1).translate(.47,.24,0).rotateY(i/18*TAU))].map(g=>g.index?g.toNonIndexed():g));
 pend.forEach((p,i)=>{for(const q of[-1,1]){pole(q*9.4,WATER-1,p.d,16.4,.42);marks.push([q*9.4,p.d,1.6,.8]);mesh(cyl(1.1,1.4,2.2,24),M.white,q*9.4,-5.2,-p.d)}
  const b=mesh(cyl(.24,.24,20.5,16),M.wood,0,9.1,-p.d);b.rotation.z=Math.PI/2;for(const q of[-1,1])mesh(new THREE.SphereGeometry(.42,18,14),M.tom,q*10.3,9.1,-p.d);
  const g=p.m=grp(0,9.1,-p.d);dynamic.add(g);const col=mesh(cyl(.36,.36,.5,20),M.steel,0,0,0,g);col.rotation.z=Math.PI/2;
    const gh=p.gh={value:1},cl=m=>{const c=m.clone();return veil(c,'g',gh)},bm=cl(M.tom),cm=cl(M.white),lm=cl(labM),rm=cl(M.rope),hm=cl(M.chrome);mesh(new THREE.TorusGeometry(.2,.06,8,20),hm,0,-6,0,g);for(const q of[-.09,.09])mesh(cyl(.055,.055,6.1,8),rm,q,-3.05,0,g);mesh(bdS,bm,0,-7.65,0,g);mesh(cap,cm,0,-6.62,0,g);const l=mesh(lab,lm,-.18,-7.95,.545,g,false);l.scale.set(.95,.8,1);const l2=mesh(lab,lm,.18,-7.95,-.545,g,false);l2.rotation.y=Math.PI;l2.scale.set(.95,.8,1);
  p.sh=AO(0,0,p.d,3.4,3)})}

/* ── planchas ── */
{const sh=k=>{const s=new THREE.Shape();s.moveTo(-1.62*k,-2.05*k);s.lineTo(1.62*k,-2.05*k);s.quadraticCurveTo(1.92*k,-2*k,1.92*k,-1.6*k);s.bezierCurveTo(1.9*k,.4*k,1.1*k,1.8*k,0,2.6*k);s.bezierCurveTo(-1.1*k,1.8*k,-1.9*k,.4*k,-1.92*k,-1.6*k);s.quadraticCurveTo(-1.92*k,-2*k,-1.62*k,-2.05*k);return s};
 const ex=(k,d,b,t)=>new THREE.ExtrudeGeometry(sh(k),{depth:d,bevelSize:b,bevelThickness:t,bevelSegments:7,curveSegments:22}).rotateX(-Math.PI/2);
 const sole=ex(.98,.16,.05,.05).translate(0,.05,0),skirt=ex(.93,.12,.03,.03).translate(0,.28,0),shell=toCreasedNormals(ex(.72,.25,.42,.95).translate(0,.95,0).scale(1,.72,1),.8);
 const hd=tube([[0,1.35,1.55],[0,2.1,1.62],[0,2.62,1.25],[0,2.7,.2],[0,2.6,-.75],[0,2.05,-1.15],[0,1.3,-1.05]],.29,56,14);
 irons.forEach((i,n)=>{const g=i.m=grp(i.x,4,-i.d);dynamic.add(g);const gh=i.gh={value:1},cl=m=>{const c=m.clone();return veil(c,'g',gh)},col=cl(M.tom),wh=cl(M.white),ch=cl(M.chrome);
  mesh(mergeGeometries([sole,cyl(.2,.2,15,18).toNonIndexed().translate(0,10,.2),cyl(.42,.42,.35,20).toNonIndexed().translate(0,3.05,.2)].map(g=>g.index?g.toNonIndexed():g)),ch,0,0,0,g);mesh(skirt,wh,0,0,0,g);mesh(shell,col,0,0,0,g);mesh(hd,wh,0,0,0,g);
  mesh(cyl(.42,.46,.18,28),wh,0,1.52,-.35,g,false);const kb=mesh(rbox(.1,.12,.42,.04,2),col,0,1.64,-.5,g,false);
  const w=i.sh=mesh(new THREE.ShapeGeometry(sh(.98),20),new THREE.MeshBasicMaterial({color:'#a3200c',transparent:true,opacity:.2,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),i.x,4.025,-i.d,root,false);w.rotation.x=-Math.PI/2;w.renderOrder=2;{const o=sh(1.06);o.holes.push(sh(.97));const l=i.ol=mesh(new THREE.ShapeGeometry(o,24),new THREE.MeshBasicMaterial({color:'#fffaf0',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),i.x,4.03,-i.d,root,false);l.rotation.x=-Math.PI/2;l.renderOrder=3;g.traverse(q=>{q.castShadow=false})}i.ao=AO(i.x,4.01,i.d,5.6,6.6)});
 // puente que las sostiene
 for(const d of[149,157.5,166]){const b=mesh(rbox(23,1.1,1.5,.25),M.cream,0,17.2,-d-.0);for(const q of[-1,1]){mesh(cyl(.55,.7,24,22),M.white,q*10.6,5.5,-d);mesh(cyl(.8,.8,.5,22),M.tom,q*10.6,16.4,-d);marks.push([q*10.6,d,1.2,1])}for(const x of[-4.6,0,4.6])mesh(cyl(.55,.7,1.3,22),M.steel,x,16.4,-d-.2,root,false)}}

/* ── ovillos ── */
{const L=[new THREE.SphereGeometry(1.06,24,18).toNonIndexed()];for(let i=0;i<34;i++){const e=new THREE.Euler(rnd(TAU),rnd(TAU),rnd(TAU)),o=rnd(-.55,.55),r=Math.sqrt(1.12*1.12-o*o);const t=new THREE.TorusGeometry(r,.085,TOUCH?4:6,TOUCH?26:44).translate(0,0,o).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(e)).toNonIndexed();const u=t.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,u.getX(k)*14,u.getY(k));L.push(t)}
 const g=mergeGeometries(L),ms=['#e8402a','#e8402a','#e8402a'].map(c=>veil(fuzz(std(c,{roughness:1,normalMap:X.yarnN,normalScale:new THREE.Vector2(1.3,1.3)}),.6),'o'));balls.forEach(b=>{b.m=mesh(g,ms[b.i%3]);dynamic.add(b.m);b.ao=AO(0,0,0,3,3)});
 // cesto del que salen
 const wk=std('#d99a55',{normalMap:X.yarnN.clone(),roughness:.8});wk.normalMap.repeat.set(30,8);wk.side=THREE.DoubleSide}

/* ── ventiladores y viento ── */
const fans=[];{const bl=new THREE.Shape();bl.moveTo(0,.2);bl.bezierCurveTo(.75,.5,.95,1.5,.35,1.85);bl.bezierCurveTo(-.2,2,-.45,1,0,.2);const bg=new THREE.ExtrudeGeometry(bl,{depth:.05,bevelSize:.03,bevelThickness:.03,bevelSegments:2}).rotateY(.45);
 const cage=mergeGeometries([[2.15,.12],[1.6,.03],[1.05,.03],[.5,.03]].flatMap(([r,t])=>[-1,1].map(z=>new THREE.TorusGeometry(r,t,8,44).translate(0,0,z*(.55-r*.12)))).concat(Array.from({length:16},(_,i)=>cyl(.022,.022,1.7,5).translate(0,1.3,.38).rotateZ(i/16*TAU))).map(g=>g.index?g.toNonIndexed():g));
 for(const q of[-1,1])for(const d of[185,197]){const g=grp(q*11.5,6.2,-d);g.rotation.y=-q*Math.PI/2;mesh(cyl(.3,.42,10,20),M.white,0,-6.6,-.5,g);mesh(lathe([[1.7,0],[1.75,.25],[1.3,.6],[.45,.9]],32),M.tom,0,-11.8,-.5,g);mesh(cage,M.chrome,0,0,0,g);mesh(rbox(1.1,1.1,1.3,.4),M.tom,0,0,-.75,g);
  const r=grp(0,0,0,g);dynamic.add(r);for(let i=0;i<4;i++)mesh(bg,M.blue,0,0,0,r).rotation.z=i*TAU/4;mesh(new THREE.SphereGeometry(.36,18,14),M.sun,0,0,.1,r);fans.push({r,q,v:1});marks.push([q*11.5,d,1.9,1])}}
const streakG=new THREE.SphereGeometry(1,8,6).scale(1.9,.035,.035),streaks=Array.from({length:34},()=>{const m=mesh(streakG,new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthWrite:false}),0,0,0,root,false);dynamic.add(m);return{m,x:rnd(-10,10),y:rnd(4.5,7.4),d:rnd(181,201),v:rnd(13,19)}});

/* ── banderines y meta ── */
const flags=[];{const g=new THREE.PlaneGeometry(1.5,.95,10,1).translate(.75,0,0),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)*(1-p.getX(i)/1.75));
 checks.forEach((c,k)=>{if(!k)return;for(const q of[-1,1]){const x=q*6.5;mesh(cyl(.075,.09,3.1,14),M.white,x,c[2]+1.55,-c[1],root,false);mesh(new THREE.SphereGeometry(.16,16,12),M.sun,x,c[2]+3.15,-c[1],root,false);mesh(lathe([[.42,0],[.42,.1],[.16,.26]],24),M.white,x,c[2],-c[1]);AO(x,c[2],c[1],1.4);
  const m=std('#e8402a',{side:THREE.DoubleSide,roughness:.8}),f=mesh(g.clone(),veil(m),x,c[2]+2.55,-c[1],root,false);dynamic.add(f);if(q>0)f.rotation.y=Math.PI;flags.push({f,m,k,on:0,x0:g.attributes.position.array.slice()})}})}
{for(const q of[-1,1])dynamic.add(pin(q*9.5,17.5,FINISH,10,pinM.sun,1.15));const g=rbox(18.4,3.2,.5,.2,4),p=g.attributes.position,n=g.attributes.normal,a=[];for(let i=0;i<p.count;i++)a.push(.5+p.getX(i)/18.4*Math.sign(n.getZ(i)||1),.5+p.getY(i)/3.2);g.setAttribute('uv',new THREE.Float32BufferAttribute(a,2));mesh(g,std('#fff',{map:X.metaT,roughness:.5}),0,24.9,-FINISH);
 const ck=X.tex(X.canvas(64,64,g=>{g.fillStyle='#fffaf0';g.fillRect(0,0,64,64);g.fillStyle='#14206b';g.fillRect(0,0,32,32);g.fillRect(32,32,32,32)}),{rep:[11,1]});const o=mesh(new THREE.PlaneGeometry(21,2),std('#fff',{map:ck,roughness:1,normalMap:null}),0,18.025,-FINISH);o.rotation.x=-Math.PI/2;o.castShadow=false;AO(-9.5,18,FINISH,5);AO(9.5,18,FINISH,5);
 // cesto de la colada limpia
 const wk=std('#e3a963',{normalMap:X.yarnN.clone(),normalScale:new THREE.Vector2(2,2),roughness:.8,side:THREE.DoubleSide});wk.normalMap.repeat.set(46,9);const b=mesh(lathe([[4.6,0],[5.4,2.6],[5.7,3],[5.5,3.1],[5.1,2.7],[4.4,.2]],56),wk,0,18,-284.5);b.scale.z=.62;AO(0,18,284.5,13,8.5);
 const heap=[];for(let i=0;i<26;i++){const g=smooth(new THREE.IcosahedronGeometry(rnd(.8,1.35),5)),p=g.attributes.position,f=[rnd(9),rnd(9),rnd(9)];for(let j=0;j<p.count;j++){const v=V().fromBufferAttribute(p,j),k=1+.17*Math.sin(v.x*4+f[0])*Math.sin(v.y*5+f[1])+.12*Math.sin(v.z*6+f[2]+v.x*3);p.setXYZ(j,v.x*k*1.25,v.y*k*.7,v.z*k)}const a=rnd(TAU),r=Math.sqrt(rnd())*3.9;g.translate(Math.cos(a)*r,20.9+(1-r/4)*1.4,Math.sin(a)*r*.6);g.computeVertexNormals();heap.push(paint(g,['#e8402a','#fff6e0','#f58ab0','#5fc9b8','#ffc21a','#2447e0'][i%6]))}
 mesh(mergeGeometries(heap),fuzz(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),.35),0,0,-284.5)}

/* ── lavadoras ── */
setRoot(room);const nCourse=marks.length;
const drums=[];const glassM=std('#bfe0ff',{transparent:true,opacity:.16,roughness:.03,metalness:.2,depthWrite:false,envMapIntensity:2.2}),inM=std('#6f7fb4',{roughness:.7,side:THREE.DoubleSide}),rubM=std('#8b93b8',{roughness:.7}),bodies=['#f7f1e4','#a9d8cd','#eadfc6','#eebfcb'].map(c=>std(c,{roughness:.3}));
const cloths=(()=>{const cs=['#e8402a','#ffc21a','#f58ab0','#5fc9b8','#fff6e0','#2447e0'],L=[];for(let i=0;i<8;i++){const g=smooth(new THREE.IcosahedronGeometry(1.25,4)),p=g.attributes.position,f=rnd(9);for(let j=0;j<p.count;j++){const v=V().fromBufferAttribute(p,j),k=1+.22*Math.sin(v.x*3+f)*Math.cos(v.y*3.4)+.13*Math.sin(v.z*6+f+v.y*4);p.setXYZ(j,v.x*k*1.2,v.y*k*.85,v.z*k*.8)}const a=i*TAU/8;g.rotateZ(a*2.3).translate(Math.cos(a)*(i%3?2.35:1),Math.sin(a)*(i%3?2.35:1),rnd(-.8,.4));g.computeVertexNormals();L.push(paint(g,'#'+new THREE.Color(cs[i%6]).lerp(new THREE.Color('#e3e4f0'),.38).getHexString()))}return mergeGeometries(L)})(),clothM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});
const sudG=(()=>{const L=[];for(let i=0;i<48;i++){const a=rnd(TAU),r=Math.sqrt(rnd())*3.6,q=rnd(.35,1.05);L.push(paint(new THREE.SphereGeometry(q,10,7).translate(Math.cos(a)*r,Math.sin(a)*r-.4,rnd(-.3,.5)),i%5?'#ffffff':'#d5e6ff'))}return mergeGeometries(L)})();
const towelOut=(()=>{const g=new THREE.PlaneGeometry(4.6,7.4,18,26),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),k=sstep(3.7,-2,y);p.setXYZ(i,x*(1-.16*k)+.2*Math.sin(y*1.1),y,1.5*sstep(3.7,2.2,y)-.5*sstep(1.5,-3.5,y)+(.16+.3*k)*Math.sin(x*3.1+y*.35))}g.computeVertexNormals();return g})();
const rim=[];
// tipo: 0 ropa, 1 espuma, 2 toalla asomando, 3 con secadora encima
function washer(x,d,s,ry,c=0,type=0){const g=grp(x,WATER-.8,-d);rim.push([x,d,s,c%4,type]);g.rotation.y=ry;g.scale.setScalar(s);const B=bodies[c%4];
  mesh(rbox(14,17.4,11,.9,6),B,0,8.7,0,g);mesh(rbox(13.7,.09,.1,.03,1),M.steel,0,14.1,5.5,g,false);mesh(rbox(13.7,.09,.1,.03,1),M.steel,0,2.4,5.5,g,false);
  mesh(rbox(4,1.75,.25,.18),M.white,-4.4,15.55,5.5,g);mesh(rbox(1.8,.34,.3,.12),M.steel,-4.4,15.1,5.62,g,false);
  mesh(rbox(3.6,1.35,.2,.16),M.dark,.8,15.55,5.5,g,false);{const seg=[[0,.29,.36,.07],[.17,.15,.07,.3],[.17,-.15,.07,.3],[0,-.29,.36,.07],[-.17,-.15,.07,.3],[-.17,.15,.07,.3],[0,0,.36,.07]],num=['012345','12','01346','01236','1256','02356','023456','012','0123456','012356'];[0,1+x*x%5|0,2,3+(d*d+90)%7|0].forEach((n,i)=>{const v=i===2?(Math.abs(d)%6|0):n;for(const s of num[v%10])mesh(new THREE.PlaneGeometry(seg[s][2],seg[s][3]),M.led,-.3+i*.62+(i>1?.25:0)+seg[s][0],15.58+seg[s][1],5.615,g,false)})}
  const k=mesh(lathe([[0,.62],[.62,.62],[.74,.5],[.8,0]],32),M.chrome,4.7,15.55,5.5,g,false);k.rotation.x=Math.PI/2;mesh(rbox(.14,.6,.08,.04,1),M.tom,4.7,15.85,6.14,g,false);
  const kp=mesh(cyl(.75,.75,.16,28),M.white,4.9,1.3,5.5,g,false);kp.rotation.x=Math.PI/2;
  const y=8.1;const ring=(r,t,m,z)=>mesh(new THREE.TorusGeometry(r,t,TOUCH?12:18,TOUCH?40:64),m,0,y,z,g,false);ring(4.55,.62,M.chrome,5.65);ring(3.95,.34,rubM,5.75);
  const dr=mesh(lathe([[0,.1],[3.2,.1],[3.75,.3],[3.95,.5]],48),inM,0,y,5.5,g,false);dr.rotation.x=Math.PI/2;for(let i=0;i<24;i++){const a=i/24*TAU,q=mesh(new THREE.CircleGeometry(.13,10),M.steel,Math.cos(a)*3.35,y+Math.sin(a)*3.35,5.63,g,false)}mesh(rbox(.55,1.7,.5,.2),M.chrome,4.75,y,6.1,g,false);
  const r=grp(0,y,6.05,g);r.scale.set(.86,.86,.36);dynamic.add(r);mesh(type===1?sudG:cloths,clothM,0,0,0,r,false);r.rotation.z=rnd(TAU);r.v=type===2?0:rnd(.7,2.2)*(rnd()<.5?-1:1);if(type===1)r.v*=.35;drums.push(r);
  if(type===2)mesh(towelOut,towelM2[c%2],.3,y-4.4,6.1,g,false);
  if(type===3){mesh(rbox(13.4,12.6,10.6,.9,6),bodies[(c+1)%4],0,23.9,0,g);const q=(r,t,m,z)=>mesh(new THREE.TorusGeometry(r,t,16,56),m,0,23,z,g,false);q(3.7,.5,M.steel,5.4);q(3.15,.2,rubM,5.5);mesh(new THREE.CircleGeometry(3.2,40),warmM,0,23,5.42,g,false);for(let i=0;i<5;i++)mesh(rbox(5,.26,.2,.1,1),M.steel,0,21.4+i*.8,5.5,g,false);mesh(rbox(9.4,.9,.2,.2),M.steel,0,28.7,5.35,g,false)}
  const gl=mesh(new THREE.SphereGeometry(5.2,40,14,0,TAU,0,.86).rotateX(Math.PI/2).translate(0,0,-3.4),glassM,0,y,5.75,g,false);gl.renderOrder=5;gl.scale.z=.85;
  marks.push([x,d,10*s,1,14*s,11*s,ry])}
const warmM=std('#ffb765',{emissive:'#ff9a3c',emissiveIntensity:.35,roughness:.4}),towelM2=['#8f9ff0','#f5a3bd'].map(c=>fuzz(std(c,{side:THREE.DoubleSide,roughness:1}),.35));
washer(-10,-34,1.25,Math.PI,0);washer(10,-34,1.25,Math.PI,1);washer(-31,-30,1.25,Math.PI-.35,3);washer(31,-30,1.25,Math.PI+.35,2);
[[-38,34],[39,58],[-38,92],[39,118],[-38,150],[40,178],[-39,208],[39,236],[-38,262]].forEach(([x,d],i)=>washer(x,d,1.35+i%3*.16,x<0?1.2:-1.2,i+1,[0,3,1,2,0,1,3,2,0][i]));
// hitos: patito de goma y bote gigante medio hundido
export const duck=grp(-21,WATER+1.5,-126);{const Y=veil(std('#ffd23f',{roughness:.22})),b=new THREE.SphereGeometry(4.4,40,28),p=b.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=sstep(-1,-4.4,z);p.setXYZ(i,x*(1-.45*k),y*.78+k*2.3,z*1.28)}b.computeVertexNormals();mesh(b,Y,0,0,0,duck);mesh(new THREE.SphereGeometry(2.9,36,26),Y,0,5.1,2.6,duck);
 for(const q of[-1,1]){mesh(new THREE.SphereGeometry(2.2,24,18).scale(.35,.75,1.25),Y,q*3.75,.5,-.6,duck).rotation.set(-.3,0,q*-.12);mesh(new THREE.SphereGeometry(.5,18,14),M.dark,q*1.42,5.9,4.95,duck,false);mesh(new THREE.SphereGeometry(.16,10,8),M.white,q*1.38+.12,6.12,5.4,duck,false)}
 mesh(new THREE.SphereGeometry(1.25,24,16).scale(1.15,.34,1.1),M.tom2=std('#ff8f2e',{roughness:.3}),0,4.85,5.6,duck);mesh(new THREE.SphereGeometry(1.1,24,16).scale(1,.26,.9),M.tom2,0,4.45,5.4,duck);duck.rotation.y=.75;dynamic.add(duck);marks.push([-21,126,4.6,1])}
{const g=grp(23,WATER+4.6,-72);g.rotation.set(-.12,-.62,.2);g.scale.setScalar(6.4);const lm=labM.clone();mesh(bdS,std('#7fb0ee',{roughness:.3}),0,0,0,g);mesh(cap,M.white,0,1.03,0,g);const l=mesh(lab,lm,-.18,-.3,.545,g,false);l.scale.set(.95,.8,1);marks.push([23,72,7,1])}
washer(0,330,2.2,0,0);washer(-36,322,1.7,.35,3);washer(36,322,1.7,-.35,1);

/* ── sala alicatada con ojos de buey ── */
{const H=64,mk=(w,rw)=>{const m=std('#f8e0a0',{map:X.tileC.clone(),normalMap:X.tileN.clone(),normalScale:new THREE.Vector2(.28,.28),roughness:.4,envMapIntensity:.9,emissive:'#f0c878',emissiveIntensity:.26});muros.push(m);m.map.repeat.set(w/20,H/20);m.normalMap.repeat.set(w/20,H/20);return m},wall=(w,x,z,ry)=>{const o=mesh(new THREE.PlaneGeometry(w,H),mk(w),x,WATER+H/2-1,z,root,false);o.rotation.y=ry;const tr=grp(x,WATER,z);tr.rotation.y=ry;mesh(rbox(w,1.1,.7,.2,2),M.blue,0,8.6,0,tr,false);const lo=mesh(new THREE.PlaneGeometry(w,8.6),std('#fff6df',{map:X.tileC.clone(),normalMap:X.tileN.clone(),normalScale:new THREE.Vector2(.28,.28),roughness:.3,emissive:'#fff0d8',emissiveIntensity:.22}),0,4.3,.06,tr,false);muros.push(lo.material);lo.material.map.repeat.set(w/20,.43);lo.material.normalMap.repeat.set(w/20,.43);return tr};
 const len=430,cz=-150;const A=wall(len,-60,cz,Math.PI/2),Bw=wall(len,60,cz,-Math.PI/2);wall(130,0,-352,0);wall(130,0,58,Math.PI);
 const port=(t,x,y)=>{const g=grp(x,y,.2,t),r=9;mesh(new THREE.TorusGeometry(r,1,16,64),M.white,0,0,0,g,false);mesh(new THREE.TorusGeometry(r-1,.35,12,64),M.chrome,0,0,.2,g,false);mesh(new THREE.CircleGeometry(r-.6,56),(ventanas[0]||=new THREE.MeshBasicMaterial({map:X.skyT,toneMapped:false,fog:true})),0,0,.05,g,false);mesh(rbox(.45,(r-.8)*2,.4,.1,2),M.white,0,0,.25,g,false);mesh(rbox((r-.8)*2,.45,.4,.1,2),M.white,0,0,.25,g,false)};
 for(let i=0;i<8;i++){port(A,-185+i*52,33);port(Bw,-185+i*52,33)}
 const sg=new THREE.SphereGeometry(330,32,16),c=[];for(let i=0;i<sg.attributes.position.count;i++){const y=sg.attributes.position.getY(i)/330;new THREE.Color(FOG).lerp(new THREE.Color('#f6dc98'),sstep(.08,.5,y)).toArray(c,i*3)}sg.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const sk=mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}),0,0,-150,root,false);sk.renderOrder=-10;cielo=sk.material;boveda=sk;if(LOW){dynamic.add(sk);sk.scale.setScalar(.3);sk.frustumCulled=false}}

/* ── ropa tendida: tela con grosor, se mece en el sombreador ── */
const clothU={t:{value:0}};
{const sh=(p)=>{const s=new THREE.Shape();p.forEach((q,i)=>i?(q.length>2?s.quadraticCurveTo(...q):s.lineTo(...q)):s.moveTo(...q));return s};
 const shapes=[sh([[-.45,0],[0,-.38,.45,0],[1.05,-.05],[1.5,-.3,1.7,-.55],[2.45,-1.55],[1.75,-2.05],[1.25,-1.45],[1.22,-4],[-1.22,-4],[-1.25,-1.45],[-1.75,-2.05],[-2.45,-1.55],[-1.7,-.55],[-1.5,-.3,-1.05,-.05]]),sh([[-1.15,0],[1.15,0],[1.5,-4.9],[.42,-4.95],[0,-1.75],[-.42,-4.95],[-1.5,-4.9]]),sh([[-1.5,0],[1.5,0],[1.5,-4.4],[-1.5,-4.4]]),sh([[-.62,0],[.62,0],[.6,-2.6],[.75,-2.95,1.35,-3.1],[1.9,-3.4,1.7,-3.85],[1.5,-4.1,1,-4],[-.1,-3.75],[-.68,-3.55,-.65,-2.9]])];
 const pal=['#f0a08c','#fdf4e2','#f3b3c6','#a4d9cf','#f7c98d','#9db0f2'],L=[],P=[],Ph=[];
 for(const q of[-1,1])for(let k=0;k<7;k++){const x=q*24,d0=-6+k*44,h=15.5+k*2.1;mesh(cyl(.38,.5,h-WATER+2,20),M.wood,x,(h+WATER)/2,-d0);{const c=mesh(rbox(3.4,.45,.45,.12),M.wood,x,h+.35,-d0);mesh(new THREE.SphereGeometry(.5,20,14),M.tom,x,h+1.1,-d0)}marks.push([x,d0,1.6,.8]);
  mesh(tube([[x,h,-d0],[x,h-1.1,-d0-22],[x,h+2.1,-d0-44]],.07,30,6),M.rope,0,0,0,root,false);
  for(let i=0;i<6;i++){const z=6+i*6.2,u=z/44,y=lerp(lerp(h,h-1.1,u*2>1?1:u*2),h+2.1,Math.max(0,u*2-1))-.25-.9*0,sI=(i*3+k*5+(q+1))%4,g=new THREE.ExtrudeGeometry(shapes[sI],{depth:.07,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:8,steps:1}).scale(1.25,1.25,1.25);
   const gg=paint(g,pal[(i*2+k+(q+1))%6]),n=gg.attributes.position.count,cA=gg.attributes.color,pA=gg.attributes.position,a=new Float32Array(n*2);const alt=new THREE.Color(pal[(i*2+k+q+4)%6]);for(let j=0;j<n;j++){const yy=pA.getY(j);a[j*2]=-yy;a[j*2+1]=k*1.7+i*2.1+q;if(sI===2&&(Math.floor(-yy/.62)%3===1))cA.setXYZ(j,alt.r,alt.g,alt.b)}
   gg.setAttribute('sw',new THREE.BufferAttribute(a,2));gg.rotateY(Math.PI/2+rnd(-.1,.1)).translate(x,y,-(d0+z));L.push(gg);for(const e of[-.8,.8]){for(const f of[0,Math.PI])P.push(paint(pinLow.clone().rotateY(f).scale(1.3,1.3,1.3).rotateZ(Math.PI).translate(0,.75,0).rotateY(Math.PI/2).translate(x,y,-(d0+z)+e),'#f0c070'))}}}
 const m=fuzz(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}),.3),old=m.onBeforeCompile;m.onBeforeCompile=s=>{old(s);s.uniforms.t=clothU.t;s.fragmentShader='varying vec2 fo;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float e=min(1.,fo.y*.55);float q=(cos(fo.x*3.3+fo.y*.35)*.6+cos(fo.x*6.1-fo.y*.8+1.)*.35)*e+cos(fo.y*4.6+fo.x*1.1)*.16*exp(-fo.y*.7);normal=normalize(normal+(viewMatrix*vec4(0.,0.,1.,0.)).xyz*q*.75+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*q*.18);}`);
  s.vertexShader='attribute vec2 sw;uniform float t;varying vec2 fo;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  fo=vec2(position.z+sw.y*2.,sw.x);float k=sw.x*sw.x*.028;transformed.x+=k*(sin(t*1.25+sw.y)+.45*sin(t*2.3+sw.y*1.7+position.z*.9));transformed.x+=.12*sin(position.z*2.6+sw.y*3.+t*.8)*min(1.,sw.x*.5);`)};m.customProgramCacheKey=()=>'cloth';
 const o=mesh(mergeGeometries(L),m,0,0,0,root,false);dynamic.add(o);mesh(mergeGeometries(P),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}),0,0,0,root,false)}

/* ── agua ── */
marks.forEach((m,i)=>m.room=i>=nCourse);
// azar del agua en una textura: cada téxel guarda su valor y el de sus tres vecinos, así una sola lectura da las cuatro esquinas
const azarT=(()=>{const n=256,r=new Uint8Array(n*n),d=new Uint8Array(n*n*4);let s=7;for(let i=0;i<r.length;i++){s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0;r[i]=(s^s>>>13)>>>9&255}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=x+1&255,b=y+1&255,i=(y*n+x)*4;d[i]=r[y*n+x];d[i+1]=r[y*n+a];d[i+2]=r[b*n+x];d[i+3]=r[b*n+a]}const t=new THREE.DataTexture(d,n,n);t.needsUpdate=true;return t})();
let water;const waterU=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{t:{value:0},mask:{value:null},wp:{value:[]},wc:{value:[]},sunD:{value:SD},co:{value:1},inn:{value:0},nig:{value:0}}]);
{const X0=-62,Z0=-62,SX=124,SZ=420,mw=TOUCH?512:768,mh=Math.round(mw*SZ/SX);
 const mask=X.canvas(mw,mh,(g,w,h)=>{const sx=w/SX;g.fillStyle='#000';g.fillRect(0,0,w,h);const at=(x,d)=>[(x-X0)*sx,(d-Z0)*sx];g.globalCompositeOperation='lighter';
  // rojo: espuma cerca de objetos; azul: sombra de las plataformas
  // cada capa se dibuja nítida y se desenfoca una sola vez: desenfocar forma a forma costaba segundos al cargar
  const out=g,soft=(b,draw)=>{const c=X.canvas(w,h,q=>{q.globalCompositeOperation='lighter';draw(q)});out.filter=`blur(${b*sx}px)`;out.drawImage(c,0,0);out.filter='none'};
  soft(1.5,g=>{for(const s of solids){const[x,y]=at(s.x+(s.soap?0:-1.2),s.d+1.4);const hh=clamp(1-(s.y+(s.sl*s.hd)-WATER)/34,.2,1)*.85;g.fillStyle=`rgba(0,0,${255*(s.soap?.35:hh)},1)`;if(s.k==='b'){if(!s.soap)g.fillRect(x-s.hw*sx,y-s.hd*sx,s.hw*2*sx,s.hd*2*sx);else g.fillRect(x-(s.hw+2)*sx,y-s.hd*sx,(s.hw*2+4)*sx,s.hd*2*sx)}else{g.beginPath();g.arc(x,y,s.r*sx,0,TAU);g.fill()}}});
  soft(1.1,g=>{for(const m of marks){const[x,y]=at(m[0],m[1]);g.fillStyle=m.room?`rgba(${230*m[3]},0,0,1)`:`rgba(0,${230*m[3]},0,1)`;if(m.length>4){g.save();g.translate(x,y);g.rotate(m[6]);g.fillRect(-m[4]/2*sx-9,-m[5]/2*sx-9,m[4]*sx+18,m[5]*sx+18);g.restore()}else{g.beginPath();g.arc(x,y,(m[2]+.9)*sx,0,TAU);g.fill()}}
  g.fillStyle='rgba(220,0,0,1)';g.fillRect(0,0,3.2*sx,h);g.fillRect(w-3.2*sx,0,3.2*sx,h);g.fillRect(0,0,w,6*sx);g.fillRect(0,h-9*sx,w,9*sx)})});
 const mt=new THREE.CanvasTexture(mask);mt.flipY=false;mt.colorSpace=THREE.NoColorSpace;waterU.mask.value=mt;{const l=rim.filter(r=>Math.abs(r[0])>34&&r[1]>0&&r[1]<300);waterU.wp.value=l.map(r=>new THREE.Vector4(r[0],-r[1],8.6*r[2],(r[4]===3?30:17)*r[2]+WATER));waterU.wc.value=l.map(r=>new THREE.Color(['#f7f1e4','#a9d8cd','#eadfc6','#eebfcb'][r[3]]));waterU.nW=l.length;waterU.azar={value:azarT}}
 const m=new THREE.ShaderMaterial({uniforms:waterU,fog:true,vertexShader:`varying vec3 w;
#include <fog_pars_vertex>
void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 mvPosition=viewMatrix*p;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,fragmentShader:`precision highp float;uniform sampler2D azar;uniform vec4 wp[${waterU.nW}];uniform vec3 wc[${waterU.nW}];varying vec3 w;uniform float t;uniform sampler2D mask;uniform vec3 sunD;uniform float co,inn,nig;
#include <fog_pars_fragment>
vec4 h4(vec2 i){return texelFetch(azar,ivec2(i)&255,0);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 q=h4(i);return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);}
float hh(vec2 p){return n1(p*.32+vec2(t*.10,t*.07))*1.1+n1(p*.83+vec2(-t*.16,t*.11))*.45+n1(p*2.1+vec2(t*.2,-t*.23))*.15;}
vec2 cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h4(i+g).xz;o=.5+.42*sin(t*.55+6.283*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;vec2 p=w.xz;float e=.12;float h0=hh(p);float fl=smoothstep(170.,18.,D);
 vec3 N=normalize(vec3((h0-hh(p+vec2(e,0)))/e*.2*fl,1.,(h0-hh(p+vec2(0,e)))/e*.2*fl));
 vec3 m=texture2D(mask,vec2((w.x+62.)/124.,(-w.z+62.)/420.)).rgb;m.r=max(m.r,m.g*co)*(1.-inn);m.b*=co;
 float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);
 float near=smoothstep(.04,.5,m.r);
 vec3 deep=vec3(.018,.15,.62),lit=vec3(.045,.36,.88),sh=vec3(.10,.60,.88);
 vec3 c=mix(deep,lit,smoothstep(.45,1.2,h0));c=mix(c,sh,near*.75);
 // cáusticas anchas y suaves, solo donde el agua es clara
 if(fl>.02){vec2 k=cell(p*.17+N.xz*1.1);float line=smoothstep(.16,.0,k.y-k.x);c+=vec3(.05,.17,.20)*line*fl*(.35+.65*near);}
 // reflejo barato: pared alicatada y lavadoras
 vec3 Rr=reflect(-V,N);float sd=sign(Rr.x),tt=(sd*31.-w.x)/(abs(Rr.x)<.001?.001:Rr.x);vec3 hp=w+Rr*max(tt,0.);
 vec3 sky=mix(vec3(.98,.90,.70),vec3(.95,.80,.50),smoothstep(4.,40.,hp.y));sky=mix(vec3(.96,.93,.86),sky,smoothstep(1.,3.,hp.y));
 for(int i=0;i<${waterU.nW};i++){vec4 b=wp[i];float in1=step(0.,b.x*sd)*smoothstep(b.z,b.z-1.2,abs(hp.z-b.y))*smoothstep(b.w,b.w-1.2,hp.y);sky=mix(sky,wc[i]*.92,in1);}
 sky=mix(sky,vec3(.66,.78,.96),inn);c=mix(c,sky,clamp(F*1.15,0.,.62));
 c*=1.-.62*m.b;
 float sp=pow(max(dot(Rr,normalize(sunD*vec3(1.,.75,-1.6))),0.),160.);c+=vec3(.75,.72,.6)*smoothstep(.62,.72,sp*(.45+n1(p*3.6+t*.4)))*(1.-m.b);
 // espuma: burbujitas en el borde, con anillos que respiran
 float fr=n1(p*.9+vec2(t*.12,-t*.09))*.6+n1(p*2.7-vec2(t*.1,0.))*.4;
 float e1=m.r-(.26+.46*fr)+.035*sin(t*.9+p.x*.4+p.y*.3);float aa=fwidth(e1)+.012;
 float fo=smoothstep(0.,aa*1.6,e1);float halo=smoothstep(-.16,.02,e1)*.35;
 // islas de espuma: borde nítido y agujeros redondos
 vec2 wq=p*.22+vec2(n1(p*.5+t*.05),n1(p*.5+9.-t*.04))*1.1;float is=n1(wq*.55+3.)*.62+n1(wq*1.7+vec2(t*.03,0.))*.38;float e2=is-.735;float a2=fwidth(e2)+.004;
 float fi=smoothstep(0.,a2*1.5,e2)*smoothstep(120.,60.,D);if(fi>.004)fi*=smoothstep(.30,.36,cell(p*.95).x+.9*max(0.,e2)*4.);
 c=mix(c,vec3(.45,.80,.98),halo*(1.-m.b*.5));float f2=max(fo,fi);
 vec3 fc=mix(vec3(.80,.87,1.),vec3(1.,.995,.97),smoothstep(0.,.22,max(e1,e2*1.6)));fc*=1.-.4*m.b;c=mix(c,fc,f2);
 c=mix(c,c*vec3(.20,.24,.52)+vec3(.0,.012,.05)+fc*f2*vec3(.02,.05,.12),nig);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`});
 const o=mesh(new THREE.PlaneGeometry(130,430),m,0,WATER,-150,scene,false);o.rotation.x=-Math.PI/2;water=o}

/* ── montones de espuma ── */
const menuda=[],domos=[]; // burbujitas: en el móvil solo se dibujan las cercanas, a lo lejos no llegan a dos píxeles
{const mkG=n=>{const g=new THREE.IcosahedronGeometry(1,n),p=g.attributes.position;g.setAttribute('normal',p.clone());const c=[],A=new THREE.Color('#93a6e6'),B=new THREE.Color('#ffffff'),q=new THREE.Color();for(let i=0;i<p.count;i++)q.copy(A).lerp(B,sstep(-.75,.45,p.getY(i))).toArray(c,i*3);g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));if(!LOW)return g;g.deleteAttribute('uv');const w=mergeVertices(g,1e-3);if(n){const I=w.index.array,q=w.attributes.position,o=[];for(let i=0;i<I.length;i+=3)if(Math.max(q.getY(I[i]),q.getY(I[i+1]),q.getY(I[i+2]))>-.3)o.push(I[i],I[i+1],I[i+2]);w.setIndex(o)}return w},G=mkG(0),GB=mkG(TOUCH?1:2),pos=[];const pile=(x,d,R,n)=>{ // unas pocas cúpulas grandes que se funden y muchas burbujas pequeñas en el borde
   const big=Math.max(2,Math.round(n*.3));for(let i=0;i<big;i++){const a=rnd(TAU),r=Math.sqrt(rnd())*R*.6,s=R*rnd(.26,.44)*(1-.4*r/R);pos.push([x+Math.cos(a)*r,WATER+s*rnd(-.05,.3),-(d+Math.sin(a)*r),s,1])}
   for(let i=big;i<n;i++){const a=rnd(TAU),r=R*rnd(.5,1.05),s=rnd(.09,.27);pos.push([x+Math.cos(a)*r,WATER+s*rnd(.1,.6),-(d+Math.sin(a)*r),s,0])}};
 const k=TOUCH?.55:1;for(const m of marks){if(m.length>4){for(let i=0;i<9;i++){const u=rnd(-.5,.5)*m[4],s=rnd()<.7?m[5]*.5+.6:-m[5]*.5;const c=Math.cos(m[6]),n=Math.sin(m[6]);pile(m[0]+u*c+s*n,m[1]+u*n-s*c,rnd(1.6,3.4),Math.round(26*k))}}else for(let i=0;i<2;i++){const a=rnd(TAU);pile(m[0]+Math.cos(a)*m[2],m[1]+Math.sin(a)*m[2],rnd(.8,1.7),Math.round(12*k))}}
 for(let i=0;i<34;i++){const q=rnd()<.5?-1:1;pile(q*rnd(14,52),rnd(-30,310),rnd(1.4,3.6),Math.round(28*k))}
 const m=fuzz(std('#ffffff',{roughness:.5,vertexColors:true}),.3);const D=new THREE.Object3D(),by=new Map();for(const p of pos){const z=Math.floor(p[2]/60)*2+p[4];by.has(z)||by.set(z,[]);by.get(z).push(p)}
 for(const l of by.values()){const im=new THREE.InstancedMesh(l[0][4]?GB:G,m,l.length);l.forEach((p,i)=>{D.position.set(p[0],p[1],p[2]);D.scale.setScalar(p[3]);D.updateMatrix();im.setMatrixAt(i,D.matrix)});im.computeBoundingSphere();root.add(im);dynamic.add(im);if(LOW)(l[0][4]?domos:menuda).push(im)}domos.G=[GB,G]}

/* ── pompas de jabón ── */
const BN=TOUCH?46:80,bubs=Array.from({length:BN},()=>({x:(rnd()<.5?-1:1)*rnd(3,30),y:rnd(-6,30),d:rnd(-25,300),r:rnd(.18,.85),v:rnd(.5,1.3),p:rnd(TAU)}));
const bubMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:`varying vec3 n,v;varying float f,s;void main(){vec4 p=instanceMatrix*vec4(position,1.);s=instanceMatrix[3].x;p=modelViewMatrix*p;n=normalMatrix*mat3(instanceMatrix)*normal;v=-p.xyz;f=smoothstep(5.,11.,-p.z)*smoothstep(130.,70.,-p.z);gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 n,v;varying float f,s;void main(){vec3 N=normalize(n),V=normalize(v);float r=1.-max(dot(N,V),0.);vec3 i=.62+.38*cos(6.283*(r*1.7+N.y*.35+s*.1)+vec3(0.,2.1,4.2));float h=smoothstep(.965,.985,dot(N,normalize(vec3(-.5,.62,.6))))+.5*smoothstep(.985,.993,dot(N,normalize(vec3(.5,-.5,.7))));gl_FragColor=vec4(mix(i,vec3(1.),.35+h),(pow(r,2.6)*.85+.05+h*.9)*f);
#include <colorspace_fragment>
}`});
const bub=new THREE.InstancedMesh(new THREE.SphereGeometry(1,20,14),bubMat,BN);bub.frustumCulled=false;bub.renderOrder=6;scene.add(bub);dynamic.add(bub);
// pompa que protege a quien acaba de reaparecer
export const shield=new THREE.InstancedMesh(new THREE.SphereGeometry(1,32,22),bubMat,24);shield.frustumCulled=false;shield.renderOrder=6;scene.add(shield);dynamic.add(shield);

/* ── fusión del decorado fijo ── */
// conserva los vértices compartidos: la gráfica calcula cada uno una vez, no una por cara
const joint=(l,mat)=>mergeGeometries(l.map(o=>{const q=o.geometry.clone();if(!q.index)q.setIndex([...Array(q.attributes.position.count).keys()]);return q.applyMatrix4(mat(o))}));
// en móvil, los colores lisos comparten material y viajan en los vértices: muchas menos órdenes de dibujo
const PLAIN=new Map(),LISO=new Map();if(LOW){const v=(r,metalness)=>veil(std('#fff',{vertexColors:true,roughness:r,metalness})),a=v(.36,0),b=v(.85,0),c=v(.22,1);for(const k of['white','tom','blue','sun','pink','mint','cream','dark'])PLAIN.set(M[k],a);for(const k of['rubber','rope'])PLAIN.set(M[k],b);for(const k of['chrome','steel'])PLAIN.set(M[k],c);for(const[m,r]of[[a,.36],[b,.85],[c,.22]])LISO.set(m,v(r,m===c?1:0))}
// lo que no recibe sombra usa su propio material: compartirlo obligaba a recalcularlo varias veces por fotograma
const plain=(o,fijo)=>{let m=PLAIN.get(o.material);if(!m)return;if(fijo&&!o.receiveShadow)m=LISO.get(m);const g=o.geometry=o.geometry.clone(),n=g.attributes.position.count,c=new Float32Array(n*3);for(const k in g.attributes)if(k!=='position'&&k!=='normal')g.deleteAttribute(k);for(let i=0;i<n;i++)o.material.color.toArray(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));o.material=m};
export function bake(root,shine=true){const B=new Map();scene.updateMatrixWorld(true);const walk=o=>{if(dynamic.has(o))return;if(o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position){plain(o,true);const p=o.getWorldPosition(V());const k=[o.material.uuid,o.castShadow,o.renderOrder,Math.floor(p.z/60),Object.keys(o.geometry.attributes).sort()].join();B.has(k)||B.set(k,[]);B.get(k).push(o)}o.children.forEach(walk)};
 if(root===course){irons.forEach(i=>{dynamic.add(i.sh);dynamic.add(i.ao);dynamic.add(i.ol)});balls.forEach(b=>dynamic.add(b.ao));pend.forEach(p=>dynamic.add(p.sh))}walk(root);
 for(const l of B.values()){if(l.length<2)continue;const g=joint(l,o=>{if(o.matrixWorld.determinant()<0)throw 'espejo';return o.matrixWorld});const m=mesh(g,l[0].material,0,0,0,root,l[0].castShadow);m.receiveShadow=l[0].receiveShadow;m.renderOrder=l[0].renderOrder;l.forEach(o=>o.removeFromParent())}
 // dentro de cada pieza móvil también
 const top=root;for(const root of dynamic){if(!root.isGroup||root.baked)continue;{let p=root;while(p&&p!==top)p=p.parent;if(!p)continue}root.baked=1;const B=new Map();const inv=root.matrixWorld.clone().invert();root.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position&&o!==root&&![...dynamic].some(q=>q!==root&&q===o)){let p=o.parent,ok=true;while(p&&p!==root){if(dynamic.has(p))ok=false;p=p.parent}if(!ok)return;plain(o);if(LOW&&o.material.vertexColors)o.receiveShadow=true;const k=o.material.uuid+(LOW?'':o.castShadow)+Object.keys(o.geometry.attributes).sort();B.has(k)||B.set(k,[]);B.get(k).push(o)}});
  for(const l of B.values()){if(l.length<2)continue;const g=joint(l,o=>inv.clone().multiply(o.matrixWorld));const u=mesh(g,l[0].material,0,0,0,root,l.some(o=>o.castShadow));if(LOW&&u.material.vertexColors)u.receiveShadow=true;l.forEach(o=>o.removeFromParent())}}}
bake(room);bake(course);

/* ── animación por fotograma ── */
// translúcido cuando se interpone entre la cámara y el jugador
function ghost(o,front,dt){o.gh.value=lerp(o.gh.value,front?0:1,1-Math.exp(-dt*(front?16:9)))}
const cA=new THREE.Color('#fff3d0'),cB=new THREE.Color('#e02a14'),cC=new THREE.Color('#fffaf0');
const D=new THREE.Object3D();let spV=0,spS=1;export const kickSponge=()=>{spV=-5};
export const flagOn=k=>flags.forEach(f=>{if(f.k<=k)f.on=1});export const flagsOff=()=>flags.forEach(f=>f.on=0);
export function drawWorld(dt,t,back,cam,me){ // back: segundos entre el último paso de física y este fotograma
  drawCommon(dt,t,me);W.lv.draw(dt,t,back*W.k,cam,me)}
export function drawRace(dt,t,back,cam,me){
  const T=W.T-back;
  for(const r of rows)for(const s of r.s){s.m.position.x=soapX(s,T);{const k=s.hw/2.5;s.m.scale.set(k,.55+.45*k,k)}s.m.rotation.z=s.wear>.6?Math.sin(t*48)*.02:Math.cos(T*(.9+s.i*.08)+s.ph)*-.008}
  for(const s of discs){s.m.rotation.y=s.a-s.w*back;if(s.h)s.h.rotation.y=s.ba-s.bar*back}
  for(const p of pend){const a=pendA(p,T);p.m.rotation.z=a;p.sh.position.x=7.6*Math.sin(a);const h=1-7.6*Math.cos(a)/7.6;p.sh.scale.setScalar(1+h*1.6);p.sh.visible=Math.abs(p.sh.position.x)<7.5;const z=-cam.position.z;ghost(p,p.d>z-2.5&&p.d<me.d-.9,dt)}
  for(const i of irons){const h=ironAt(i,T),u=ironU(i,T);i.m.position.y=4+h;i.m.rotation.z=u>1.62&&u<1.95?Math.sin(t*62)*.022:0;{const k=u>1.95&&u<2.7?1:sstep(.5,1.9,u),fl=u>1.62&&u<2.05?.5+.5*Math.sin(t*40):0;i.sh.material.color.copy(cA).lerp(cB,k);i.sh.material.opacity=.16+.6*k;i.ol.material.color.copy(cC).lerp(cB,k).lerp(cC,fl)}i.ao.scale.setScalar(1+h*.1);i.ao.visible=h<4.9;
    // se vuelve translúcida si tapa al jugador
    const z=-cam.position.z;ghost(i,(i.d>z-3&&i.d<me.d-.7&&Math.abs(i.x-lerp(cam.position.x,me.x,.5))<3.3&&h<4.4)||Math.abs(i.d-z)<4.6,dt)}
  for(const b of balls){const q=ballAt(b,T),v=q.on;b.m.visible=b.ao.visible=v;if(v){const f=q.d<222?0:(q.d-222)*.25,s=clamp(Math.min(1,(261-q.d)/1.5,(q.d-219)/1.5),.01,1);b.m.position.set(q.x,8+f+1.2*s,-q.d);b.m.rotation.set((261-q.d)/1.2,b.i,0,'YXZ');b.m.rotation.set((261-q.d)/1.2,0,0);b.m.scale.setScalar(s);b.ao.position.set(q.x,8+f+.04,-q.d);b.ao.rotation.x=-Math.PI/2+(q.d>222?Math.atan(.25):0);b.ao.scale.setScalar(s)}}
  const w=windAt(T);for(const f of fans){f.v=lerp(f.v,w&&w===-f.q?26:1.5,1-Math.exp(-dt*3));f.r.rotation.z+=dt*f.v}
  for(const s of streaks){s.x+=(w||.0001)*s.v*dt;if(Math.abs(s.x)>11){s.x=-Math.sign(s.x)*11;s.y=rnd(4.5,7.4);s.d=rnd(181,201)}s.m.position.set(s.x,s.y,-s.d);s.m.material.opacity=lerp(s.m.material.opacity,w?.75*(1-Math.abs(s.x)/11.5):0,1-Math.exp(-dt*8));s.m.visible=s.m.material.opacity>.01&&Math.abs(me.d-191)<70}
  spV+=((1-spS)*260-spV*11)*Math.min(dt,.033);spS+=spV*Math.min(dt,.033);for(const g of sponges)g.scale.y=clamp(spS,.5,1.25);
  for(const f of flags){const p=f.f.geometry.attributes.position,a=f.x0;f.g=lerp(f.g??0,f.on,1-Math.exp(-dt*16));if(Math.abs(f.f.position.z+me.d*-1*-1)<60||1)for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(a[i*3]*3.6-t*6.5+f.k)*.13*a[i*3]);p.needsUpdate=true;f.m.color.set('#e8402a').lerp(new THREE.Color('#19a974'),f.g)}
}
function drawCommon(dt,t,me){
  for(const r of drums)r.rotation.z+=dt*r.v*(W.spin?6:1);duck.position.y=W.wy+1.5+Math.sin(t*.9)*.35;duck.rotation.set(Math.sin(t*.8)*.05,(duck.position.x>0?-1.9:.75)+Math.sin(t*.23)*.25,Math.sin(t*.65)*.06);
  clothU.t.value=t;waterU.t.value=t;for(const m of menuda){const s=m.boundingSphere;m.visible=Math.abs(s.center.z+me.d)<70}for(const m of domos)m.geometry=domos.G[Math.abs(m.boundingSphere.center.z+me.d)<65?0:1];
  bubs.forEach((b,i)=>{b.y+=b.v*dt;if(b.y>34){b.y=-6;b.d=clamp(me.d+rnd(-10,90),-25,300);b.x=(rnd()<.5?-1:1)*rnd(3,30)}D.position.set(b.x+Math.sin(t*.7+b.p)*.8,b.y,-b.d);D.scale.set(b.r*(1+Math.sin(t*3+b.p)*.03),b.r*(1-Math.sin(t*3+b.p)*.03),b.r);D.updateMatrix();bub.setMatrixAt(i,D.matrix)});bub.instanceMatrix.needsUpdate=true;
  water.position.y=W.wy}
// ambiente: la sala alicatada o el interior del tambor
const fogN=new THREE.Color('#2a2c6c'),nocheC=new THREE.Color('#6a74c8'),fogA=new THREE.Color(FOG),fogB=new THREE.Color('#c6d9f5'),bgA=new THREE.Color('#f6dc98');
export function ambience(id){{const l=id==='torre'||id==='arriba';duck.position.x=l?33:-21;duck.position.z=l?-149:-126}
  const N=id==='tabla';sun.intensity=N?1.25:3.2;sun.color.set(N?'#a9b8ff':'#ffedc8');hemi.intensity=N?.5:.55;hemi.color.set(N?'#8f9cff':'#fff8e8');hemi.groundColor.set(N?'#4a3a9a':'#d3c2dc');scene.environmentIntensity=N?.2:.44;for(const m of muros){m.userData.e??=m.emissiveIntensity;m.userData.c??=m.color.clone();m.emissiveIntensity=N?0:m.userData.e;m.color.copy(m.userData.c);if(N)m.color.multiply(nocheC)}ventanas[0].color.set(N?'#33408f':'#ffffff');cielo.color.set(N?'#262a66':'#ffffff');waterU.nig.value=N?1:0;const inn=id==='lav';room.visible=!inn;course.visible=id==='race';waterU.co.value=id==='race'?1:0;waterU.inn.value=inn?1:0;scene.fog.color.copy(inn?fogB:N?fogN:fogA);scene.background.copy(inn?fogB:N?fogN:bgA);scene.fog.near=inn?30:34;lejos=inn?190:235;niebla()}
// en móviles justos la niebla se acerca y lo que queda detrás no se dibuja
let lejos=235,cerca=1;export function niebla(k=cerca){cerca=k;scene.fog.far=lejos*k;return LOW?lejos*k+3:700}
export {mesh,grp,std,M,cyl,rbox,lathe,tube,V,AO,TM,dynamic,washer,pin,pinM,poleG,pole,spool,smooth,cloths,clothM,bdS,cap,lab,labM,bodies,sudG,SD,wrapUV};
