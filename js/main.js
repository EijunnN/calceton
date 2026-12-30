import {THREE} from './geo.js';
import {N,FINISH,WATER,W,TAU,$,rnd,clamp,lerp,sstep,zones,irons,rows,groundAt,moveWorld,seeded} from './map.js';
import {G,on,actors,me,who,seat,keep,resetRound,stepActor,brain,bodies,judge,through,climbTo,INTRO,PRE} from './sim.js';
import {net,ONLINE,send,leave,seatSaved,connect,hook,advance} from './net.js';
import {LEVELS,SOLO,CUTS,ITEMS,CLASE,DUREZA,program} from './levels.js';
import {where} from './aro.js';
import {arena,icons,goldPin} from './arenas.js';
import {scene,light,sun,niebla,boveda,aimSun,drawWorld,kickSponge,flagOn,flagsOff,shield,TOUCH} from './world.js';
import {Sock,COLS,PATS,veilR,ojoP} from './sock.js';
import {blobT} from './tex.js';
import {HUECOS,CONJUNTOS,TEMAS,atuendo,limpia} from './ropa.js';
import {icono,revelar} from './probador.js';
import {audio,setMute,duck,sfx,music,analyse} from './audio.js';
const CALM=matchMedia('(prefers-reduced-motion:reduce)').matches,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=new THREE.Color();
let save={c:Math.floor(rnd(8)),p:Math.floor(rnd(4)),f:1,best:0,mute:false,m:0,wins:0};try{Object.assign(save,JSON.parse(localStorage.getItem('calceton')||'{}'));if(save.map!==2){save.best=0;save.map=2}}catch{}
save.c=clamp(save.c|0,0,COLS.length-1);save.p=clamp(save.p|0,0,PATS.length-1);save.f=clamp(save.f|0,0,2);save.m=clamp(save.m|0,0,Object.keys(LEVELS).length);save.w=limpia(save.w||[1,0,0,0]);save.wins|=0;setMute(!!save.mute);
const store=()=>{try{localStorage.setItem('calceton',JSON.stringify(save))}catch{}};
// vapor y polvo: discos suaves que miran a la cámara
const SN=110,sg=new THREE.InstancedBufferGeometry();{const q=new THREE.PlaneGeometry(1,1);sg.index=q.index;sg.setAttribute('position',q.attributes.position);sg.setAttribute('uv',q.attributes.uv);sg.instanceCount=SN}
const sP=new THREE.InstancedBufferAttribute(new Float32Array(SN*4),4),sA=new THREE.InstancedBufferAttribute(new Float32Array(SN*4),4);sg.setAttribute('p',sP);sg.setAttribute('c',sA);
const fog=new THREE.Mesh(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 p,c;varying vec2 u;varying vec4 k;void main(){u=uv-.5;k=c;vec4 m=viewMatrix*vec4(p.xyz,1.);m.xy+=position.xy*p.w;m.z+=p.w*.25;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec2 u;varying vec4 k;void main(){float r=length(u)*2.;float a=smoothstep(1.,.25,r);vec3 q=k.rgb*(.9+.16*smoothstep(-.4,.5,u.y));gl_FragColor=vec4(q,a*k.a);\n#include <colorspace_fragment>\n}'}));fog.frustumCulled=false;fog.renderOrder=7;scene.add(fog);
const ss=Array.from({length:SN},()=>({l:0}));let si=0;
function smoke(x,y,d,n,v,up,r,col,life,al=.6){C.set(col);for(let i=0;i<n;i++){const a=rnd(TAU),s=rnd(v*.4,v);ss[si]={l:1,k:1/rnd(life*.7,life*1.2),x,y,d,vx:Math.cos(a)*s,vd:Math.sin(a)*s,vy:rnd(up*.4,up),r:rnd(r*.6,r),a:al};sA.setXYZW(si,C.r,C.g,C.b,0);si=(si+1)%SN}}
let state='menu',paused=false,auto=false;

/* ── render ── */
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
// calidad: si no se llega a 60 baja sola y se recuerda. nit: nitidez, cuando falta gráfica; alc: [fotogramas por sombra, alcance de la vista, metros con detalle], cuando falta procesador
const DPR=devicePixelRatio,NIT=(TOUCH?[1.5,1.3,1.15,1,.85]:[2,1.6,1.3,1.05,.85]).filter((r,i,l)=>i===l.length-1||l[i+1]<DPR),ALC=TOUCH?[[2,.85,22],[2,.68,16],[3,.54,12],[3,.42,9]]:[[1,1,48],[2,1,48]];
let nit=0,alc=0;try{const[n,a,d]=JSON.parse(localStorage.getItem('calceton-calidad'))||[],v=Date.now()-d>2592e5?1:0;nit=clamp((n|0)-v,0,NIT.length-1);alc=clamp((a|0)-v,0,ALC.length-1)}catch{}
let ratio=Math.min(DPR,NIT[nit]),nf=0;R.setPixelRatio(ratio);light(R);
const cam=new THREE.PerspectiveCamera(56,1,.15,700);
let baseFov=56;function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;baseFov=cam.aspect<1?68:cam.aspect>1.9?51:54;cam.updateProjectionMatrix()}addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,350));resize();
const pairs=actors.map(a=>new Sock(scene,a.me?1:a.i%3,a.me)),socks=[...pairs];
// tu asiento cambia en cada sala, pero el calcetín más detallado es siempre el tuyo
function sit(i,list){seat(i,list);pairs.forEach((s,k)=>socks[k]=s);if(i>0){socks[i]=pairs[0];socks[0]=pairs[i]}socks.forEach((s,k)=>{s.wk=1;if(s.pin)s.pin.visible=false;dots[k].className=k===i?'me':''});names()}
const lookOf=a=>{if(who){const w=who[a.i];return[w.c,w.p,w.w?limpia(w.w):atuendo(a.i).w]}if(a.me)return[save.c,save.p,save.w];const t=atuendo(a.i);return[t.c??(save.c+1+(a.i*3+Math.floor(a.i/7))%7)%8,t.p??(a.i*7+Math.floor(a.i/4))%4,t.w]};
const dress=()=>actors.forEach((a,i)=>{const[c,p,w]=lookOf(a);socks[i].look(c,p,a.me,w)});dress();

// sombra de contacto por corredor
const D=new THREE.Object3D(),blobs=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:blobT,color:'#3a1f4a',transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),N);blobs.frustumCulled=false;blobs.renderOrder=3;scene.add(blobs);
// flecha del jugador
const mark=new THREE.Mesh(new THREE.ConeGeometry(.19,.34,28).rotateX(Math.PI),new THREE.MeshStandardMaterial({color:'#ffcf2e',emissive:'#ffb400',emissiveIntensity:.75,roughness:.3}));scene.add(mark);{const o=new THREE.Mesh(new THREE.ConeGeometry(.265,.47,28).rotateX(Math.PI).translate(0,.015,0),new THREE.MeshBasicMaterial({color:'#14206b',side:THREE.BackSide}));mark.add(o)}

/* ── partículas ── */
const PN=220,drops=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshStandardMaterial({roughness:.35}),PN),ps=Array.from({length:PN},()=>({l:0}));let pi=0;
const CN=170,conf=new THREE.InstancedMesh(new THREE.PlaneGeometry(.2,.3),new THREE.MeshStandardMaterial({roughness:.6,side:THREE.DoubleSide}),CN),cs=Array.from({length:CN},()=>({l:0}));let ci=0;
for(const [m,n]of[[drops,PN],[conf,CN]]){m.frustumCulled=false;scene.add(m);D.scale.setScalar(0);D.updateMatrix();for(let i=0;i<n;i++){m.setMatrixAt(i,D.matrix);m.setColorAt(i,C.set('#fff'))}}
function puff(x,y,d,n,v,up,r,col,grav=16,life=.7){for(let i=0;i<n;i++){const a=rnd(TAU),s=rnd(v*.4,v);ps[pi]={l:1,k:1/rnd(life*.7,life*1.2),x,y,d,vx:Math.cos(a)*s,vd:Math.sin(a)*s,vy:rnd(up*.4,up),r:rnd(r*.5,r),g:grav,soft:grav<4};drops.setColorAt(pi,C.set(Array.isArray(col)?col[i%col.length]:col));pi=(pi+1)%PN}drops.instanceColor.needsUpdate=true}
function confetti(x,y,d,n){for(let i=0;i<n;i++){const a=rnd(TAU),s=rnd(1,6);cs[ci]={l:rnd(2.2,3.6),x:x+rnd(-1,1),y,d,vx:Math.cos(a)*s,vd:Math.sin(a)*s,vy:rnd(7,14),a:rnd(TAU),b:rnd(TAU),w:rnd(4,11)};conf.setColorAt(ci,C.set(['#e8402a','#2447e0','#fffaf0','#f58ab0','#5fc9b8','#ffd23f'][i%6]));ci=(ci+1)%CN}conf.instanceColor.needsUpdate=true}
const rings=Array.from({length:12},()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.86,1,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,depthWrite:false,opacity:0}));m.position.y=WATER+.06;m.renderOrder=4;scene.add(m);return{m,l:0}});let ri=0;
function particles(dt){
  ps.forEach((p,i)=>{if(p.l<=0&&!p.on)return;p.l-=dt*p.k;p.vy-=p.g*dt;const f=p.soft?Math.exp(-dt*3.4):1;p.vx*=f;p.vd*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;p.d+=p.vd*dt;const u=clamp(p.l,0,1),s=p.r*(p.soft?Math.sin(Math.min(1,(1-u)*2.2+.25)*Math.PI*.5)*Math.min(1,u*1.8):Math.min(1,u*2.5));p.on=p.l>0;D.position.set(p.x,p.y,-p.d);D.rotation.set(0,0,0);D.scale.setScalar(Math.max(0,s));D.updateMatrix();drops.setMatrixAt(i,D.matrix)});drops.visible=ps.some(p=>p.on);drops.instanceMatrix.needsUpdate=true;
  ss.forEach((p,i)=>{if(p.l<=0){sA.setW(i,0);sP.setW(i,0);return}p.l-=dt*p.k;const f=Math.exp(-dt*2.8);p.vx*=f;p.vd*=f;p.vy*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;p.d+=p.vd*dt;const u=clamp(p.l,0,1);sP.setXYZW(i,p.x,p.y,-p.d,p.r*(1+(1-u)*2.4));sA.setW(i,p.a*u*u)});sP.needsUpdate=sA.needsUpdate=true;
  cs.forEach((p,i)=>{if(p.l<=0&&!p.on)return;p.l-=dt;p.vy=Math.max(p.vy-15*dt,-2.4);const f=Math.exp(-dt*1.3);p.vx*=f;p.vd*=f;p.x+=(p.vx+Math.sin(p.a)*.8)*dt;p.y+=p.vy*dt;p.d+=p.vd*dt;p.a+=p.w*dt;p.b+=p.w*.7*dt;const g=groundAt(p.x,p.y+.5,p.d);if(g&&p.y<g.h+.04){p.y=g.h+.04;p.vx=p.vd=0;p.w=0;p.a=Math.PI/2}p.on=p.l>0;D.position.set(p.x,p.y,-p.d);D.rotation.set(p.a,p.w?p.b:0,p.b);D.scale.setScalar(clamp(p.l*2,0,1));D.updateMatrix();conf.setMatrixAt(i,D.matrix)});conf.instanceMatrix.needsUpdate=true;
  for(const r of rings){r.l-=dt;const u=1-r.l/1.1;r.m.visible=r.l>0;if(r.l>0){r.m.scale.setScalar(.5+u*r.s);r.m.material.opacity=.7*(1-u)}}
}
const vol=(x,d)=>clamp(1-Math.hypot(x-me.x,d-me.d)/22,0,1);
Object.assign(on,{sfx,buzz:ms=>{try{if(TOUCH&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(ms)}catch{}},shake:v=>shake=Math.max(shake,v),
  splash(x,d,mine){puff(x,W.wy+.1,d,mine?34:14,4.5,12,.2,['#ffffff','#a9c2ff','#5c82ff'],24,.9);for(let i=0;i<(mine?3:1);i++){const r=rings[ri++%12];r.l=1.1+i*.16;r.s=3+i*1.3;r.m.position.set(x,W.wy+.06,-d)}if(!mine)sfx('splash',vol(x,d)*.35)},
  land(a,v){const s=socks[a.i];s.land(v);if(v<-6&&state!=='menu')smoke(a.x,a.y+.12,a.d,a.me?8:3,3,.7,.55,'#fff4dc',.55,.6)},
  bounce(a){kickSponge();puff(a.x,a.y+.1,a.d,8,3.5,3,.16,['#fff','#ffe98a'],8,.6);if(!a.me)sfx('boing',vol(a.x,a.d)*.3)},
  hit(a){puff(a.x,a.y+.8,a.d,8,4,4,.13,['#ffd23f','#fffaf0','#e8402a'],9,.5);if(!a.me)sfx('hit',vol(a.x,a.d)*.25)},
  spin(a){if(a.me||adv(me)>goalAt()-24)return;sfx('go');shake=Math.max(shake,.45);banner('¡Centrifugado!','Todo gira más rápido',2.6)},
  finish(a){confetti(a.x,a.y+1,W.lv.fin.d+1,a.me?110:14);if(a.me)playerDone(true);else feed(`${a.name} ${G.pts?'llega a la meta':'se salva'}`,a)},
  lose(a){if(a.me)playerDone(false);else feed(`${a.name} fuera`,a)},
  pop(h){const[x,d]=W.lv.id==='aro'?where(h):[h.x,h.d];puff(x,h.y+.1,d,5,2.6,3.4,.12,[POP[h.f],'#ffffff'],9,.45);sfx('pop',Math.max(.05,vol(x,d))*.5)},
  crack(h,a){if(a.me)sfx('crack')},
  grab(a){if(a.hang?.k!=='m')smoke(a.x,a.y+1.6,a.d,3,1.2,.8,.3,'#ffffff',.35,.5)},
  tail(a,b){puff(a.x,a.y+1.9,a.d,9,4,4,.12,['#ffd23f','#fffaf0'],9,.5);if(a.me){sfx('check');count('¡Tuya!','word ok');msgT=.9}else if(b?.me){sfx('hit');shake=Math.max(shake,.3);on.buzz(50);count('¡Te la quitan!','word no');msgT=.9}},
  pipe(a,k){if(k!==undefined){if(a.me)sfx('dive');puff(a.x,a.y+1,a.d-.5,6,2,2,.2,['#fff','#cfe6ff'],3,.6)}else{puff(a.x,a.y+.5,a.d,12,3.5,4,.2,['#fff','#cfe6ff'],3,.8);if(a.me){sfx('boing');socks[a.i].root.visible=true}}},
  gone(a){smoke(a.x,a.y+.8,a.d,5,2,1,.6,'#ffffff',.6,.7)},
  open(s,a){if(s.real){sfx('boing',a.me?1:vol(s.x,s.d)*.4);smoke(s.x,.6,s.d+1.5,5,3,1,.7,'#ffffff',.5,.6)}else{puff(s.x,1.6,s.d-.4,6,3,3,.13,['#ffd23f','#fffaf0'],9,.45);if(a.me)sfx('thump',.7)}},
  flood(){if(me.out)return;sfx('go');shake=Math.max(shake,.4);banner('¡Sube el agua!',W.lv.flood?'Si te caes y ya cubre tu salida, estás fuera':'Trepa antes de que te alcance',3.4)},
  phase(p){if(state!=='race')return;if(p==='show')sfx('check',.6);if(p==='swap')sfx('dive',.8);if(p==='ask')sfx('go',.8);if(p==='drop'){sfx('thump',.9);shake=Math.max(shake,.25)}want()}});
const POP=['#f8648f','#ffb81f','#37c0a6','#5b7cf5'];let msgT=0;
// marcador de la prenda que hay que pisar
const wctx=$('want').getContext('2d');function want(){const l=W.lv,on=l.id==='memo'&&(l.ph==='ask'||l.ph==='drop')&&state==='race'&&!me.out;$('wantb').hidden=!on;if(on){wctx.drawImage(icons[l.want],0,0,112,112);$('wantt').textContent=ITEMS[l.want]}}

/* ── cámara ── */
// en la torre el rumbo gira con el camino; `yaw` es lo que añade quien juega
let yawB=0;const adv=a=>W.lv.prog?a.prog:a.d,goalAt=()=>W.lv.fin.p??W.lv.fin.d;
let yaw=0,yawIdle=9,shake=0,snap=true,introT=0,endCam=0,fovK=0,pitch=0;const cp=V(),cl=V(),v1=V(),v2=V(),cv=V(),pv={x:0,y:0,d:0,f:0};let camY=0;
// muelle amortiguado: arranca y frena sin tirones, y con tope de velocidad
const sp={b:0,y:0,r:0};let camRs=-1;const spring=(k,c,t,st,dt,mx=1e9)=>{if(dt<=0)return c;const w=2/st,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),g=clamp(c-t,-mx*st,mx*st),q=(sp[k]+w*g)*dt;sp[k]=(sp[k]-w*q)*e;return c-g+(g+q)*e};
const eyes=()=>me.out&&spec?spec:me,blink=()=>{const b=$('blink');b.classList.remove('on');void b.offsetWidth;b.classList.add('on')};
function camera(dt,t){
  const port=cam.aspect<1,p=pv,me=eyes();let k=1-Math.exp(-dt*12),kl=k;
  // al reaparecer se corta con un fundido en vez de cruzar el mapa volando
  if(endCam===.01){snap=true;blink()}
  if(me.rs!==camRs){if(state==='race'&&camRs>=0){snap=true;yaw=pitch=0;blink()}camRs=me.rs}
  if(snap){camY=p.y;sp.y=0}
  {const q=W.lv.rumbo&&state!=='menu'&&!endCam?W.lv.rumbo(p):0,e=Math.atan2(Math.sin(q-yawB),Math.cos(q-yawB));if(snap){yawB+=e;sp.b=0}else yawB=spring('b',yawB,yawB+e,.5,dt,1.15)}
  if(state==='menu'){const w=innerWidth,wd=!$('ward').hidden,card=$(wd?'ward':$('lobby').hidden?'card':'lobby').getBoundingClientRect();const sh=port?0:clamp((card.right+w)/2/w-.5,0,.4)*2;const dist=wd?(port?6.4:5):port?6.6:5.6,half=Math.tan(baseFov*Math.PI/360)*dist;const off=sh*half*cam.aspect;
    const a=CALM?0:Math.sin(t*.22)*.1;v1.set(p.x+Math.sin(a)*dist+off,p.y+(port?1.7:1.35),-(p.d+Math.cos(a)*dist));v2.set(p.x+off,p.y+(port?-1.05:.95),-p.d);k=kl=1-Math.exp(-dt*7)}
  else if(state==='intro'&&W.lv.vista){const q=W.lv.vista(clamp(introT/introL,0,1));v1.set(q[0],q[1],-q[2]);v2.set(q[3],q[4],-q[5]);k=kl=1-Math.exp(-dt*7)}
  else if(state==='intro'&&W.lv.id!=='race'){const l=W.lv,u=clamp(introT/introL,0,1),e=u*u*(3-2*u),q=sstep(.8,1,u);
    if(l.c){const a=lerp(-1.25,0,e),r=lerp(27,l.cam.D+2,e);v1.set(l.c[0]-Math.sin(a)*r,l.c[1]+lerp(17,l.cam.H+1.5,e),-(l.c[2]-Math.cos(a)*r));v2.set(l.c[0],l.c[1]+lerp(-1,1.5,e),-l.c[2]);if(l.id==='memo'){v2.z-=lerp(16,3,e);v2.y+=lerp(3,0,e)}}
    else{const d=lerp(l.fin.d-4,6,e),y=l.gy?lerp(l.gy(d+7),l.gy(d-7),.5):0;v1.set(Math.sin(u*TAU)*(l.gy?3.5:7)*(1-u*u),lerp(y+8.5,6,q),-(d-11));v2.set(0,lerp(y+.5,1.4,q),-(d+10))}k=kl=1-Math.exp(-dt*6)}
  else if(state==='intro'){const u=clamp(introT/introL,0,1),e=u*u*(3-2*u),d=lerp(264,8,e),gy=d>222?lerp(8,18,sstep(222,262,d)):d>214?8:d>132?4:0;v1.set(Math.sin(u*TAU*1.05)*8*(1-u*u),lerp(gy+9,6,sstep(.86,1,u)),-(d-10));v2.set(Math.sin(u*TAU*1.05+.4)*2.4*(1-u),lerp(gy-1,1.4,sstep(.86,1,u)),-(d+12));k=1-Math.exp(-dt*6);kl=k}
  else if(endCam>0){endCam+=dt;const a=.3+(CALM?0:Math.sin(endCam*.35)*.35),r=port?7.6:6.6,off=port||$('end').hidden?0:-1.9;v1.set(p.x+Math.sin(a)*r+off,camY+2.1,-(p.d+Math.cos(a)*r));v2.set(p.x+off,camY+(port?($('end').hidden?.9:-1.4):1.15),-p.d);camY=lerp(camY,me.g?p.y:lerp(camY,p.y,.35),1-Math.exp(-dt*5));k=1-Math.exp(-dt*3.2);kl=1-Math.exp(-dt*6)}
  else{const P=port&&W.lv.camP,L=P||W.lv.cam,hg=me.hang?1:0,Dd=(port&&!P?L.D*1.22:L.D)+hg*.9,H=(port&&!P?L.H*1.3:L.H)-hg*.8,cz=L.cd?lerp(W.lv.c[2],p.d,L.cd):p.d;
    // la altura sigue al suelo, no a cada salto
    const g=groundAt(p.x,p.y+.3,p.d),ty=me.g?p.y:p.y>camY?Math.max(camY,p.y-1.1):p.y;camY=spring('y',camY,g&&!me.g&&p.y>g.h&&p.y-g.h<2.4?lerp(g.h,p.y,.25):ty,p.y>camY+1.6||p.y<camY-2?.13:.24,dt);
    const s=Math.sin(yaw+yawB),c=Math.cos(yaw+yawB);v1.set(p.x*L.cx-s*Dd,camY+H-pitch*3,-(cz-c*Dd));v2.set(p.x*(L.cx+1)/2+s*3.4,camY+1.25+pitch*1.5,-(cz+c*3.4));if(p.y<-1.2&&!me.rank&&!W.lv.final&&!W.lv.prog){v1.y=Math.max(camY+H,2.2);}}
  if(W.lv.id==='lav'&&!endCam&&state!=='menu'){const h=Math.hypot(v1.x,v1.y-6.5);if(-v1.z>12&&-v1.z<45&&h>5.6){v1.x*=5.6/h;v1.y=6.5+(v1.y-6.5)*5.6/h}}
  if(snap||cp.distanceTo(v1)>38&&state!=='intro'){cp.copy(v1);cl.copy(v2);camY=p.y;sp.y=0;snap=false}else{cp.lerp(v1,k);cl.lerp(v2,kl)}
  cam.position.copy(cp);if(shake>0){shake=Math.max(0,shake-dt*1.3);if(!CALM){const q=shake*shake*(TOUCH?.3:.45);cam.position.x+=Math.sin(t*71)*q;cam.position.y+=Math.sin(t*83+1)*q}}
  fovK=lerp(fovK,state==='race'&&(me.dive||me.vy>12)?1:0,1-Math.exp(-dt*3.5));const f=baseFov+(CALM?0:fovK*2);if(Math.abs(cam.fov-f)>.01){cam.fov=f;cam.updateProjectionMatrix()}
  cam.lookAt(cl);cam.updateMatrixWorld();if(TOUCH)boveda.position.copy(cam.position);ojoP.value.set(p.x,p.y+1.05,-p.d).applyMatrix4(cam.matrixWorldInverse);ojoP.value.z=state==='race'||state==='count'?-ojoP.value.z:0;{const q=1-Math.exp(-dt*6),n=endCam?4:state==='race'?(cam.aspect<1?6.4:5):1;veilR.value.x=lerp(veilR.value.x,n,q);veilR.value.y=lerp(veilR.value.y,n+1.2,q)}
}
let spec=null;function golds(){const on=W.lv.steal;for(const a of actors){if(on&&a.tail&&!a.out){const s=socks[a.i];s.pin||=goldPin(s.in);s.pin.visible=true;s.pin.rotation.y=vt*2}else if(socks[a.i].pin)socks[a.i].pin.visible=false}}
let thump=irons.map(()=>0),ip={};
function draw(dt,t,alpha=1){
  const back=(1-alpha)/60,solo=state==='menu'&&!$('ward').hidden;
  actors.forEach((a,i)=>{const p=a.me?pv:ip,no=a.out||solo&&!a.me;if(no||a.pipe&&a.d>52.2&&a.d<55.8){socks[i].root.visible=false;D.scale.setScalar(0);D.updateMatrix();blobs.setMatrixAt(i,D.matrix);shield.setMatrixAt(i,D.matrix);if(no)return}else socks[i].root.visible=true;const far=Math.abs(a.x-a.px)+Math.abs(a.y-a.py)+Math.abs(a.d-a.pd)>3?1:alpha;p.x=lerp(a.px,a.x,far)+a.ox;p.y=lerp(a.py,a.y,far)+a.oy;p.d=lerp(a.pd,a.d,far)+a.od;p.f=a.pf+Math.atan2(Math.sin(a.f-a.pf),Math.cos(a.f-a.pf))*far+a.of;
    const step=socks[i].pose(p,a,dt,t);{const o=socks[i],l=Math.hypot(p.x-cp.x,p.d+cp.z),dt0=ALC[alc][2],n=l<dt0;o.lod(l,dt0);o.mouth.visible=n;{const z=a.me?1:clamp(((TOUCH?dt0*.64:48)-l)/(TOUCH?3:6),0,1);o.tag.visible=z>.02;o.tag.scale.setScalar(z)}o.hat.castShadow=n;o.tor.castShadow=TOUCH?l<dt0*.55:n;o.m.castShadow=n||!TOUCH;
      // de espaldas no se dibuja la cara, ni la etiqueta de frente: con 24 calcetines son decenas de piezas menos
      if(TOUCH){const f=-o.root.rotation.y,c=a.stun>0||a.dive||a.hang||l<.1?0:(Math.sin(f)*(cp.x-p.x)+Math.cos(f)*(-cp.z-p.d))/l;o.eyes.visible=c>-.78;if(c<=-.78)o.mouth.visible=false;if(c>.6)o.tag.visible=false}}if(step&&a.me&&state==='race'){sfx('step',.8);smoke(p.x,p.y+.1,p.d-.15,2,.9,.6,.42,'#fff4dc',.42,.55)}
    const g=groundAt(p.x,p.y+.2,p.d),h=g?p.y-g.h:9,vis=g&&h<6&&!(a.stun>0&&0);D.position.set(p.x,g?g.h+.035:0,-p.d-.0);D.rotation.set(g&&g.s.sl?Math.atan(g.s.sl):0,-p.f,0,'YXZ');if(g&&g.s.sl)D.rotation.set(Math.atan(g.s.sl),0,0);const s=vis?(a.me?1:.95)*(1-h*.09):0;D.scale.set(1.35*s,1,1.75*s);D.updateMatrix();blobs.setMatrixAt(i,D.matrix);
    const q=a.inv>0&&a.stun<=0&&!a.rank&&state==='race'?Math.min(1,a.inv*5):0;socks[i].sh=lerp(socks[i].sh||0,q,1-Math.exp(-dt*14));const z=socks[i].sh>.02?socks[i].sh*1.38:0;D.position.set(p.x,p.y+.98,-p.d);D.rotation.set(0,0,0);D.scale.set(z*(1+Math.sin(t*9)*.03),z*(1-Math.sin(t*9)*.03),z);D.updateMatrix();shield.setMatrixAt(i,D.matrix)});shield.visible=actors.some((a,i)=>!a.out&&socks[i].sh>.02);shield.instanceMatrix.needsUpdate=true;blobs.instanceMatrix.needsUpdate=true;
  if(me.out&&spec&&!spec.out){pv.x=lerp(spec.px,spec.x,alpha)+spec.ox;pv.y=lerp(spec.py,spec.y,alpha)+spec.oy;pv.d=lerp(spec.pd,spec.d,alpha)+spec.od}
  camera(dt,t);drawWorld(dt,t,back,cam,pv);golds();plates(alpha);particles(dt);
  mark.visible=(state==='race'&&!me.rank&&!me.out&&!(me.pipe&&me.d<55.8)&&!endCam)||state==='count';mark.position.set(pv.x,pv.y+Math.max(me.tail?3.3:2.62,socks[me.i].alto+.55)+Math.sin(t*4)*.07,-pv.d);mark.rotation.y=t*2;
  const fz=state==='race'||state==='count'?-pv.d-6:cp.z-(state==='intro'?14:-0);aimSun(pv.x*0,state==='intro'?cl.y:pv.y,state==='menu'?-pv.d+2:fz);
  sun.shadow.autoUpdate=ALC[alc][0]<2;if(nf++%ALC[alc][0]===0||snap)sun.shadow.needsUpdate=true;
  R.render(scene,cam);
}

/* ── controles ── */
const K={},stick={id:null,x:0,y:0,ox:0,oy:0},look={id:null,x:0,y:0};let jumpP=false,diveP=false,padPrev=[],padG=false;
const KN={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',KeyF:'g',KeyQ:'g'};
addEventListener('keydown',e=>{const k=KN[e.code],play=state!=='menu'&&$('pause').hidden&&$('end').hidden;if(play&&(k||e.code==='Space'))e.preventDefault();if(!play){if(e.code==='Escape'&&!$('pause').hidden)setPause(false);return}if(k)K[k]=1;if(e.repeat)return;
  if(e.code==='Space'){if(state==='intro'&&!net.live)introT=99;else jumpP=true}if(/^Shift|KeyE$/.test(e.code))diveP=true;if((e.code==='Escape'||e.code==='KeyP')&&state!=='intro')setPause(true)});
addEventListener('keyup',e=>{const k=KN[e.code];if(k)K[k]=0});
const clearInput=()=>{for(const k in K)K[k]=0;stick.id=look.id=null;stick.x=stick.y=0;jumpP=diveP=false;knob()};addEventListener('blur',clearInput);
const cvs=$('c');function knob(){$('knob').style.transform=`translate(${stick.x*40}px,${stick.y*40}px)`;const s=$('stick').style;if(stick.id!==null){s.left=stick.ox-62+'px';s.top=stick.oy-62+'px';s.bottom='auto';$('stick').classList.add('on')}else{s.left=s.top=s.bottom='';$('stick').classList.remove('on')}}
function moveStick(e){let x=(e.clientX-stick.ox)/46,y=(e.clientY-stick.oy)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;if(l>1.7){stick.ox+=(e.clientX-stick.ox)*(1-1.7/l);stick.oy+=(e.clientY-stick.oy)*(1-1.7/l)}}stick.x=x;stick.y=y;knob()}
cvs.addEventListener('pointerdown',e=>{if(state==='intro'&&!net.live){introT=99;return}if(e.pointerType!=='mouse'){showTouch();if(e.clientX<innerWidth*.5&&stick.id===null){stick.id=e.pointerId;stick.ox=clamp(e.clientX,66,innerWidth);stick.oy=clamp(e.clientY,66,innerHeight-66);moveStick(e)}else if(look.id===null)Object.assign(look,{id:e.pointerId,x:e.clientX,y:e.clientY})}else Object.assign(look,{id:e.pointerId,x:e.clientX,y:e.clientY});try{cvs.setPointerCapture(e.pointerId)}catch{}});
cvs.addEventListener('pointermove',e=>{if(e.pointerId===stick.id)moveStick(e);else turn(e)});
// con el dedo la pantalla es más corta: gira más por píxel que con el ratón
function turn(e){if(e.pointerId!==look.id||state!=='race')return;const k=(e.pointerType==='mouse'?1:1.5)*[.6,1,1.5][save.giro??1];yaw+=(e.clientX-look.x)*.0055*k;pitch=clamp(pitch+(e.clientY-look.y)*-.004*k,-.7,.7);look.x=e.clientX;look.y=e.clientY;yawIdle=0}
const up=e=>{if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;knob()}if(e.pointerId===look.id)look.id=null};cvs.addEventListener('pointerup',up);cvs.addEventListener('pointercancel',up);addEventListener('contextmenu',e=>e.preventDefault());cvs.addEventListener('mousedown',e=>{if(e.button===2)K.g=1});addEventListener('mouseup',e=>{if(e.button===2)K.g=0});
{const b=$('grab');b.addEventListener('pointerdown',e=>{e.preventDefault();K.g=1;b.classList.add('dn');try{b.setPointerCapture(e.pointerId)}catch{}});for(const n of['pointerup','pointercancel'])b.addEventListener(n,()=>{K.g=0;b.classList.remove('dn')})}
for(const[id,f]of[['jump',()=>jumpP=true],['dive',()=>diveP=true]]){const b=$(id);let g=null; // sin levantar el dedo del botón también se gira la cámara, pasado un pequeño margen
  b.addEventListener('pointerdown',e=>{e.preventDefault();f();b.classList.add('dn');g={id:e.pointerId,x:e.clientX,y:e.clientY};try{b.setPointerCapture(e.pointerId)}catch{}});
  b.addEventListener('pointermove',e=>{if(e.pointerId===look.id)turn(e);else if(g?.id===e.pointerId&&look.id===null&&Math.hypot(e.clientX-g.x,e.clientY-g.y)>14)Object.assign(look,{id:e.pointerId,x:e.clientX,y:e.clientY})});
  for(const n of['pointerup','pointercancel'])b.addEventListener(n,e=>{b.classList.remove('dn');if(g?.id===e.pointerId)g=null;if(look.id===e.pointerId)look.id=null})}
// pantalla completa (si la pides una vez, vuelve sola al jugar) y pantalla encendida mientras se juega o se espera en la sala
const FS=TOUCH&&document.fullscreenEnabled,wantFs=v=>{try{if(v===undefined)return localStorage.getItem('calceton-completa')==='1';localStorage.setItem('calceton-completa',v?'1':'0')}catch{}};
const goFs=()=>{if(FS&&!document.fullscreenElement)document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{})};
if(FS){$('fs').hidden=false;$('fs').onclick=()=>{const on=!!document.fullscreenElement;wantFs(!on);if(on)document.exitFullscreen();else goFs()};for(const i of['play','make','rgo','again'])$(i).addEventListener('click',()=>{if(wantFs())goFs()})}
let lock=null,asked=false;const awake=async()=>{const on=!document.hidden&&(state!=='menu'||!!net.room);if(!on){lock?.release().catch(()=>{});lock=null;return}if(lock||asked||!navigator.wakeLock)return;asked=true;try{lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}catch{}asked=false};if(TOUCH)setInterval(awake,3000);
let touchOn=false;function showTouch(){if(!touchOn){touchOn=true;$('touch').hidden=false}}if(TOUCH)showTouch();
function pad(){const g=navigator.getGamepads?.()?.[0];if(!g)return[0,0];const b=i=>!!g.buttons[i]?.pressed,e=i=>b(i)&&!padPrev[i];if(e(0))jumpP=true;if(e(2)||e(1))diveP=true;if(e(9))setPause($('pause').hidden);padG=b(5)||b(7)||b(3);padPrev=g.buttons.map(q=>q.pressed);const dz=v=>Math.abs(v)<.18?0:v;if(dz(g.axes[2]||0)){yaw-=g.axes[2]*.04;yawIdle=0}return[dz(g.axes[0]),dz(g.axes[1])]}
function input(dt){
  yawIdle+=dt;// vuelve al frente poco a poco y solo mientras corres; quieto, se queda donde la dejaste
  const run=me.g&&Math.hypot(me.vx,me.vd)>3;sp.r=lerp(sp.r,save.auto!==0&&look.id===null&&yawIdle>2&&run?1:0,1-Math.exp(-dt*2));if(sp.r>.01){yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));yaw-=clamp(yaw*1.4,-.8,.8)*sp.r*dt;pitch-=pitch*1.2*sp.r*dt}
  if(me.out){if(net.live&&jumpP)watch(1);jumpP=diveP=false;return}if(auto||me.rank){brain(me,dt);jumpP=diveP=false;return}if(!$('pause').hidden){me.mx=me.md=0;return}
  const g=pad(),x=clamp((K.r||0)-(K.l||0)+stick.x+g[0],-1,1),y=clamp((K.u||0)-(K.d||0)-stick.y-g[1],-1,1),s=Math.sin(yaw+yawB),c=Math.cos(yaw+yawB);
  me.mx=x*c+y*s;me.md=-x*s+y*c;if(Math.hypot(x,y)<.12)me.mx=me.md=0;if(jumpP)me.jb=.13;if(diveP)me.db=.1;if(K.g||padG)me.gb=.12;jumpP=diveP=false}

/* ── partida ── */
let cntT=0,cnt=-1,zi=-1,zoneT=0,endT=0,won=false,hudT=0,race=0,cpSeen=0,feedN=0;
const css=a=>{const[c]=lookOf(a),[A,B]=COLS[c];return`linear-gradient(90deg,${A} 60%,${B} 60%)`};
const dots=actors.map(a=>{const i=document.createElement('i');if(a.me)i.className='me';$('bar').append(i);return i});
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`,fmtc=s=>fmt(s)+','+String(Math.floor(s*10%10));
function banner(a,b,s=2){$('zone').children[0].textContent=a;$('zone').children[1].textContent=b;$('zone').classList.add('on');zoneT=s}
function feed(t,a){const e=document.createElement('div'),c=document.createElement('i');c.style.background=css(a);e.append(c,t);$('feed').prepend(e);while($('feed').children.length>3)$('feed').lastChild.remove();setTimeout(()=>e.remove(),2600)}
function count(t,cl=''){const c=$('count');c.className='big '+cl;c.textContent=t;c.dataset.t=t;void c.offsetWidth;if(t)c.classList.add('pop')}
const MODES=[null,'race','doors','memo','bar','tail','lav','hex','torre','aro','rampa','tabla','arriba','parkour'];let show={prog:['race'],r:0,ids:[],solo:false},introL=5.6,seen={};
const ALL=actors.map(a=>a.i),solo=()=>!!MODES[save.m];
function load(id,ids,quota,seed,level=save.f){G.quota=quota;const fresh=arena(id);if(fresh&&id!=='race')R.compile(scene,cam);seed===undefined?resetRound(LEVELS[id],level,ids):seeded(seed,()=>resetRound(LEVELS[id],level,ids));G.quota=quota;dress();flagsOff();golds()}
function toMenu(){if(who)sit(0,null);state='menu';socks[0].wk=0;paused=false;endCam=0;yaw=pitch=0;load('race',ALL,12);me.d=8.6;keep(me);actors.forEach(a=>{if(!a.me)a.d-=5;if(!a.me&&a.d>4.5&&Math.abs(a.x)<2.6)a.d-=1.2;keep(a)});card('card');$('menu').hidden=false;for(const i of['hud','pause','end'])$(i).hidden=true;best();snap=true;duck(false)}
function best(){$('best').textContent=[save.wins?`${save.wins} ${save.wins>1?'coladas ganadas':'colada ganada'}`:'',save.best?`Mejor tiempo en La gran colada: ${fmtc(save.best)}`:''].filter(Boolean).join('. ')}
function start(){audio();G.pts=false;if(who)sit(0,null);const id=MODES[save.m];show=id?{prog:[id],r:0,ids:ALL.slice(0,SOLO[id][0]),solo:true}:{prog:program(),r:0,ids:ALL,solo:false};
  if(id){const k=[...ALL.slice(1)].sort(()=>rnd()-.5).slice(0,SOLO[id][0]-1);show.ids=[0,...k]}round()}
function round(){const id=show.prog[show.r];socks[0].wk=1;const q=show.solo?SOLO[id][1]:Math.max(1,Math.min(CUTS[show.r],show.ids.length-1));load(id,show.ids,q);mount(id,q)}
function mount(id,q){const lv=LEVELS[id];clearInput();
  cpSeen=0;state='intro';introL=id==='race'?5.6:lv.fin?6:4.6;introT=seen[id]&&!net.live?introL-1.6:0;seen[id]=1;cnt=-1;cntT=0;zi=-1;yaw=pitch=0;endT=0;endCam=0;won=false;done=false;paused=false;spec=null;msgT=0;lp=-1;duck(false);snap=true;$('feed').replaceChildren();
  for(const i of['menu','pause','end'])$(i).hidden=true;$('hud').hidden=false;$('hud').classList.add('pre');$('hud').classList.toggle('free',!lv.fin);$('hud').classList.remove('fin');$('zone').classList.remove('on');$('grab').hidden=!(lv.steal||lv.boxes);count('');want();
  banner((show.solo?'':`Ronda ${show.r+1}. `)+lv.name,`${lv.tip}. ${G.pts?(lv.steal?`${q>1?`Hay ${q} pinzas`:'Hay una pinza'} para ${show.ids.length}`:`Ganar suma ${show.ids.length} puntos`):q===1?'Solo gana uno':`Pasan ${q} de ${show.ids.length}`}`,9);document.activeElement?.blur();hud()}
function setPause(p){if(net.live){if(p&&!$('end').hidden)return;$('pause').hidden=!p;$('rst').hidden=true;$('pmsg').textContent='La partida sigue mientras tanto.';$('quit').textContent='Salir de la sala';clearInput();if(p)$('res').focus();return}
  $('rst').hidden=false;$('pmsg').textContent='La colada te espera.';$('quit').textContent='Salir al menú';if(p&&state!=='race'&&state!=='count')return;paused=p;$('pause').hidden=!p;clearInput();duck(p);if(p)$('res').focus()}
let done=false;
function playerDone(ok){if(done)return;done=true;won=ok;endT=ok?3:2.4;const champ=ok&&G.quota===1&&!G.pts;sfx(ok?'win':'lose');if(ok){on.buzz([40,60,40,60,120]);if(W.lv.id==='race'&&!net.live&&(!save.best||me.time<save.best)){save.best=me.time;store()}if(champ&&!show.solo){save.wins++;store()}if(!W.lv.fin)confetti(me.x,me.y+1.5,me.d,110)}
  const lv=W.lv;count(G.pts?(lv.fin?(ok?`¡${me.rank}.º!`:me.out?'¡Al agua!':'¡Tiempo!'):lv.steal?(ok?'¡Con pinza!':'Sin pinza'):ok?'¡El mejor!':'¡Fuera!'):champ?'¡Campeón!':ok?'¡Salvado!':lv.flood&&me.out?'¡Al agua!':'¡Fuera!','word '+(ok?'ok':'no'));$('hud').classList.add('pre');$('zone').classList.remove('on');zoneT=0;want();if(me.out)spec=actors.filter(a=>!a.out).sort((a,b)=>Math.hypot(a.x-me.x,a.d-me.d)-Math.hypot(b.x-me.x,b.d-me.d))[0]||null;else endCam=.01;if(net.live){msgT=2.2;if(me.out)watch(0)}}
// si ya sabes tu suerte, el resto de la ronda se resuelve al instante
function settle(){const h=[on.sfx,on.finish,on.hit,on.bounce,on.land,on.splash,on.lose,on.pop,on.grab,on.pipe,on.tail,on.open,on.phase,on.spin,on.flood],k=['sfx','finish','hit','bounce','land','splash','lose','pop','grab','pipe','tail','open','phase','spin','flood'];for(const n of k)on[n]=()=>{};for(let i=0;i<60*290&&!G.ended;i++)step(1/60);k.forEach((n,i)=>on[n]=h[i])}
function next(){audio();if($('again').dataset.go==='next'){settle();show.ids=through().map(a=>a.i);show.r++;if(!show.ids.includes(0)){toMenu();return}round()}else start()}
function results(){$('count').className='big';$('count').textContent='';$('end').hidden=false;$('hud').hidden=true;$('nextt').textContent='';$('again').hidden=false;$('tomenu').textContent='Cambiar calcetín';const last=show.r>=show.prog.length-1,go=won&&!last,lv=W.lv,R=`Ronda ${show.r+1} de ${show.prog.length}`;
  $('et').textContent=won?(G.quota===1?'¡Campeón de la colada!':lv.fin?(me.rank===1?'¡Primer puesto!':`${me.rank}.º puesto`):'¡Sigues dentro!'):'Sin pareja';
  let t='';if(won)t=go?`${R} superada. Ahora: ${LEVELS[show.prog[show.r+1]].name.toLowerCase()}.`:G.quota===1?(show.solo?'Nadie más quedó en pie.':'Cuatro rondas, 24 calcetines y solo quedas tú.'):lv.id==='race'?`Meta en ${fmtc(me.time)}. ${me.time<=save.best?'Es tu mejor tiempo.':`Tu mejor tiempo es ${fmtc(save.best)}.`}`:lv.fin?`Meta en ${fmtc(me.time)}.`:'Te has salvado.';
  else t=(show.solo?'':`Eliminado en la ronda ${show.r+1}. `)+(lv.fin?(me.out?`El agua te alcanzó a ${Math.max(1,Math.round((goalAt()-(me.adv||0))/(lv.prog?20:1)))} ${lv.prog?'tramos de la cima':'metros de la meta'}.`:G.clock>=G.limit?'Se acabó el tiempo de lavado.':`Los ${G.quota} puestos se llenaron. Te quedaban ${Math.max(1,Math.round((goalAt()-adv(me))/(lv.prog&&!lv.alt?20:1)))} ${lv.prog&&!lv.alt?'tramos':'metros'}.`):lv.steal?'Acabaste sin pinza.':`Aguantaste ${fmt(me.at||G.clock)} y quedaste ${G.alive+1}.º.`);
  $('es').textContent=t;$('again').textContent=go?'Siguiente ronda':show.solo?'Repetir ronda':won?'Otra colada':'Volver a empezar';$('again').dataset.go=go?'next':'';lastL=-1;listing();$('again').focus({preventScroll:true})}
const fin2=()=>net.live&&fin?.end;let lastL=-1;function listing(){if(fin?.tab){if(lastL!=='tab')table();return}$('list').classList.remove('uno','dos');const l=fin?fin.ok.map(i=>actors[i]):through(),q=Math.min(14,Math.max(G.quota,G.ended?l.length:0)),wait=W.lv.survive&&!G.ended;if(l.length===lastL)return;lastL=l.length;$('list').hidden=wait;$('list').style.gridTemplateRows=`repeat(${Math.ceil(q/2)},auto)`;
  $('list').replaceChildren(...Array.from({length:q},(_,i)=>{const a=wait?null:l[i],e=document.createElement('li');if(!a){e.className='wait';e.textContent=`${i+1}`;return e}const c=document.createElement('i'),n=document.createElement('b'),t=document.createElement('span');c.style.background=css(a);n.textContent=a.rank?`${a.rank}  ${a.name}`:a.name;t.textContent=a.rank?fmtc(a.time):'';e.append(c,n,t);if(a.me)e.className='me';return e}))}
// clasificación por puntos: lo que suma cada cual en la ronda y su total
function table(){lastL='tab';const l=fin.tab,one=l.length<=5,L=$('list');L.hidden=false;L.classList.toggle('uno',one);L.classList.toggle('dos',!one);L.style.gridTemplateRows=`repeat(${one?l.length:Math.ceil(l.length/2)},auto)`;
  L.replaceChildren(...l.map(([s,g,t],k)=>{const e=document.createElement('li'),i=document.createElement('i'),n=document.createElement('b'),p=document.createElement('span'),q=document.createElement('strong');i.style.background=css(actors[s]);n.textContent=`${k+1}  ${who[s].name}`;p.textContent='+'+g;q.textContent=t;q.title=pt(t);e.append(i,n,p,q);if(s===me.i)e.className='me';return e}))}
const pt=n=>`${n} ${n===1?'punto':'puntos'}`;
let lp=-1;function hud(){const lv=W.lv,fin=lv.fin;let r=0;const me=eyes();if(fin){r=1;for(const a of actors)if(!a.me&&!a.out&&a.prog>me.prog)r++;r=me.rank||r}else r=G.alive;if(r!==lp){$('pn').textContent=r;lp=r}$('pt').textContent=fin?`de ${G.n}`:'en pie';
  $('qual').textContent=fin?`${G.finished}/${G.quota} ${G.pts?'en la meta':'a salvo'}`:lv.steal?(me.tail?(innerWidth<700?'¡Huye!':'Tienes una pinza: ¡huye!'):innerWidth<700?'¡Roba!':'Sin pinza: ¡roba una!'):G.quota===1?(innerWidth<700?'Gana uno':'Gana el último en pie'):`Pasan ${G.quota}`;$('qual').classList.toggle('bad',!!lv.steal&&!me.tail);
  if(G.last===1&&state==='race'){G.last=2;if(!G.ended&&!eyes().rank)banner('¡Últimos 30 segundos!','Ya solo faltas tú',4)}
  const memo=lv.id==='memo'?({show:'Memoriza',swap:'¡Se cambian!',ask:'¡Corre!',drop:'',back:''})[lv.ph]||'':'',left=Math.max(0,G.limit-G.clock);const wet=lv.flood?Math.max(0,Math.round(me.y-W.wy)):0;$('time').textContent=lv.flood?`Agua ${innerWidth<480?"":"a "}${wet} m`:lv.alt?`${Math.max(0,Math.round(me.y))}/${lv.fin.p} m`:memo||fmt(left);$('time').classList.toggle('low',lv.flood?wet<4&&!me.rank:!memo&&left<(lv.steal?10:20));if(lv.id==='memo'&&lv.ph==='ask')$('wantl').style.transform=`scaleX(${clamp(lv.pt/lv.len,0,1)})`;
  if(fin)actors.forEach((a,i)=>{dots[i].hidden=!!a.out;dots[i].style.transform=`translateX(${clamp(a.rank?1:adv(a)/goalAt(),0,1)*barW}px)`});if(!$('end').hidden&&!fin2())listing()}
let barW=0;const ro=new ResizeObserver(()=>{barW=$('bar').clientWidth});ro.observe($('bar'));
const pu=irons.map(()=>0);
function dust(){const rc=W.lv.id==='race';
  if(rc)irons.forEach((i,k)=>{if(pu[k]<2.1&&pu[k]>1.9&&i.u>=2.1&&state!=='menu'){const v=vol(i.x,i.d);if(v>0){sfx('thump',v*.8);for(let q=0;q<9;q++){const a=q/9*TAU;smoke(i.x+Math.sin(a)*2.1,4.2,i.d+Math.cos(a)*2.5,1,2.6,2,.95,'#ffffff',.95,.75)}if(v>.75)shake=Math.max(shake,.22)}}pu[k]=i.u});
  if(state==='race'&&rc)for(const r of rows)for(const s of r.s)if(s.wear>.05&&rnd()<.1)puff(s.x+rnd(-s.hw,s.hw),.1,s.d+rnd(-s.hd,s.hd),1,1.6,1.8,.2,['#fff'],2,.8)}
function step(dt){
  actors.forEach(keep);moveWorld(dt);dust();
  if(state==='menu'){for(const a of actors){a.mx=a.md=0;if(!a.me&&a.g&&rnd()<.0025)a.jb=.1;stepActor(a,dt);a.vx*=.8;a.vd*=.8}return}
  if(state==='intro'){introT+=dt;for(const a of actors)stepActor(a,dt);if(introT>=introL){state='count';cntT=0;cnt=-1;$('hud').classList.remove('pre');$('zone').classList.remove('on');zoneT=0}return}
  if(state==='count'){cntT+=dt;const n=Math.floor(cntT/.8);if(n!==cnt){cnt=n;if(n<3){count(3-n);sfx('tick')}else{count('¡Ya!');sfx('go');state='race';W.run=1}}for(const a of actors)stepActor(a,dt);jumpP=diveP=false;return}
  G.clock+=dt;input(dt);for(const a of actors)if(!a.me)brain(a,dt);bodies(dt);
  if(judge())playerDone(W.lv.fin?!!me.rank:W.lv.steal?!!me.tail:!me.out);after(dt);if(endT>0&&(endT-=dt)<=0)results()}
// mensajes, banderas y zonas de cada paso: igual en solitario y en línea
function after(dt){const lv=W.lv;if(G.clock>.75&&G.clock<.8&&(!done||spec))count('');if(msgT>0&&(msgT-=dt)<=0&&(!done||net.live)){count('');if(net.live&&$('end').hidden){$('hud').classList.remove('pre');if(me.out&&spec)watch(0)}}
  if(spec?.out)net.live?watch(0):spec=actors.find(a=>!a.out)||null;
  if(me.cp>cpSeen){cpSeen=me.cp;flagOn(cpSeen)}
  if(lv.fin){if(zoneT>0&&zi>=0&&adv(me)>goalAt()-10)zoneT=.001;$('hud').classList.toggle('fin',adv(me)>goalAt()-(lv.prog?8:22));const Z=lv.zones||(lv.id==='race'?zones:[]);
    for(let i=zi+1;i<Z.length;i++)if(adv(me)>Z[i][0]&&adv(me)<Z[i][0]+30&&(!lv.prog||me.g)&&!me.rank&&!me.out){zi=i;if(Z[i][1]!=='¡Sube el agua!'||zoneT<=0)banner(Z[i][1],Z[i][2])}}}
let last=0,acc=0,fr=[],fj=[],lento=0,ini=null,fijo=false,fit=false,held=false,vt=0;
function calidad(n,a){fit=fit||n!==nit;nit=n;alc=a;ratio=Math.min(DPR,NIT[n]);cam.far=niebla(ALC[a][1]);cam.updateProjectionMatrix();try{localStorage.setItem('calceton-calidad',JSON.stringify([nit,alc,Date.now()]))}catch{}}
function frame(ms){requestAnimationFrame(frame);if(held)return;const dt=Math.min(.1,(ms-last)/1000||0);last=ms;if(fit){fit=false;R.setPixelRatio(ratio);resize()}const j=performance.now();tick(dt); // el cambio de nitidez borra el lienzo: se hace justo antes de dibujar
  if(dt>0&&dt<.1&&!document.hidden&&!fijo){fr.push(dt);fj.push(performance.now()-j);if(fr.length>=40){const med=l=>l.sort((a,b)=>a-b)[20],m=med(fr),q=med(fj);fr=[];fj=[]; // la mediana no se asusta por un tirón suelto
    if(m<=1/57){lento=0;return}if(++lento<2)return;lento=0;ini||=[m,nit,alc];
    const n=nit<NIT.length-1,a=alc<ALC.length-1;
    if(a&&(q>8||!n))calidad(nit,alc+1);else if(n&&q<=12)calidad(nit+1,alc);
    else{fijo=true;if(m>ini[0]*.95&&Math.abs(m-1/30)<.0015&&q<9)calidad(ini[1],ini[2])}}}} // sin mejora y clavado en 30: es el ahorro de batería del móvil, no falta de fuerza
cam.far=niebla(ALC[alc][1]);cam.updateProjectionMatrix();
function tick(dt){vt+=paused?0:dt;if(state==='menu'&&!$('ward').hidden){icono(R,scene);giroV=lerp(giroV,giroT,1-Math.exp(-dt*8));me.f=me.pf=giroV}if(net.live){netTick(dt);return}if(!paused){acc+=dt;let n=0;while(acc>=1/60&&n++<6){step(1/60);acc-=1/60}if(n>6)acc=0;if(zoneT>0&&(zoneT-=dt)<=0)$('zone').classList.remove('on')}else if(navigator.getGamepads)pad();music();if((hudT-=dt)<0&&state==='race'){hudT=.1;hud()}draw(paused?0:dt,vt,clamp(acc*60,0,1))}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(net.live)clearInput();else setPause(true)}});

/* ── menú ── */
const enviarLook=()=>{store();if(who)Object.assign(who[me.i],{c:save.c,p:save.p,w:save.w});if(net.room)send({t:'look',c:save.c,p:save.p,w:save.w});dress();if(me.g){me.vy=4.2;me.g=null}};
const opts=(id,arr,key,fn)=>arr.forEach((v,i)=>{const b=document.createElement('button');b.type='button';fn(b,v,i);b.setAttribute('aria-pressed',save[key]===i);b.onclick=()=>{audio();sfx('ui');if(key==='f'&&net.room){setOpt('level',i);return}save[key]=i;store();[...$(id).children].forEach((q,j)=>q.setAttribute('aria-pressed',j===i));if(key!=='f')enviarLook()};$(id).append(b)});
const LV=['Suaves','Normales','Salvajes'],CNM=['Tomate','Cobalto','Naranja','Verde','Rosa','Morado','Crema','Noche','Navideño','Negro y oro','Hielo','Galleta'];
opts('cols',COLS,'c',(b,v,i)=>{b.className='sw';b.style.background=`linear-gradient(135deg,${v[0]} 58%,${v[1]} 58%)`;b.ariaLabel=CNM[i];b.title=CNM[i]});
opts('pats',PATS,'p',(b,v)=>{b.className='op';b.textContent=v});opts('difs',LV,'f',(b,v)=>{b.className='op';b.textContent=v});
$('play').onclick=start;$('again').onclick=()=>net.room?toRoom():next();$('rst').onclick=start;
const PORTADA=['race','torre','tabla','rampa'];
// foto de una ronda; el programa completo es un mosaico de cuatro
const foto=id=>{const e=document.createElement('span');e.className='foto'+(id?'':' cuatro');for(const k of id?[id]:PORTADA){const i=new Image();i.src=`img/${k}.webp`;i.alt='';i.loading='lazy';i.decoding='async';e.append(i)}return e};
const ficha=(id,sub)=>{$('mn').textContent=id?LEVELS[id].name:'Programa completo';$('md').textContent=sub;if($('mfoto').dataset.id!==(id||'')){$('mfoto').dataset.id=id||'';$('mfoto').replaceChildren(foto(id))}};
const clase=id=>`${CLASE[id][0]}, ${DUREZA[CLASE[id][1]]}`;
const elegida=()=>net.room?net.room.opc.mode||'':MODES[save.m]||'';
const elegir=id=>{audio();sfx('ui');if(net.room){setOpt('mode',id||'');return}save.m=MODES.indexOf(id||null);store();modeT()};
const modeT=()=>{const id=MODES[save.m];ficha(id,id?clase(id):'4 rondas con eliminación')},mode=k=>elegir(MODES[(MODES.indexOf(elegida()||null)+k+MODES.length)%MODES.length]);
function mapas(){if(net.room&&!mine())return;audio();sfx('ui');const l=$('mlist');if(!l.children.length)l.append(...MODES.map(id=>{const b=document.createElement('button'),n=document.createElement('b'),t=document.createElement('small');b.type='button';b.dataset.id=id||'';n.textContent=id?LEVELS[id].name:'Programa completo';t.textContent=id?clase(id):'Cuatro rondas al azar';b.append(foto(id),n,t);if(id)b.title=LEVELS[id].tip;b.onclick=()=>{elegir(id);cerrarMapas()};return b}));
  for(const b of l.children)b.setAttribute('aria-pressed',b.dataset.id===elegida());$('maps').hidden=false;const on=l.querySelector('[aria-pressed=true]');on?.scrollIntoView({block:'nearest'});on?.focus({preventScroll:true})}
function cerrarMapas(){$('maps').hidden=true;$('mpick').focus({preventScroll:true})}
$('mpick').onclick=mapas;$('mclose').onclick=cerrarMapas;$('maps').onclick=e=>{if(e.target===$('maps'))cerrarMapas()};addEventListener('keydown',e=>{if(e.code==='Escape'&&!$('maps').hidden)cerrarMapas()});
modeT();$('mp').onclick=()=>mode(-1);$('mx').onclick=()=>mode(1);$('tomenu').onclick=()=>net.room?quitRoom():toMenu();$('quit').onclick=()=>net.live?quitRoom():toMenu();$('res').onclick=()=>setPause(false);$('pau').onclick=()=>setPause(true);
/* ── vestuario ── */
const PEST=['Conjuntos','Calcetín',...HUECOS.map(h=>h[0])];let pest=0,giroV=0,giroT=0,deDonde='card';
PEST.forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>{sfx('ui');pestana(i)};$('wtabs').append(b)});
const ropero=[];
function prenda(n,th,pinta){const b=document.createElement('button'),c=document.createElement('canvas'),t=document.createElement('span');b.type='button';c.width=c.height=128;t.textContent=n;b.append(c,t);revelar($('wbody'),c,th);b.onclick=()=>{audio();sfx('ui');pinta();enviarLook();marcar()};return b}
function pestana(i){pest=i;press('wtabs',i);$('wtabs').children[i].scrollIntoView({block:'nearest',inline:'nearest'});giroT=i===5?2.5:i===0||i===1?0:.25;giroV=Math.atan2(Math.sin(giroV),Math.cos(giroV));$('looks').hidden=i!==1;
  if(!ropero[i]&&i!==1){const s=ropero[i]=document.createElement('div');s.className='ropero';const h=i-2,l=i?HUECOS[h][1]:CONJUNTOS;
    if(i){const b=document.createElement('button');b.type='button';b.className='nada';b.textContent='Nada';b.onclick=()=>{audio();sfx('ui');save.w[h]=0;enviarLook();marcar()};b.dataset.k=0;s.append(b)}
    for(const t of Object.keys(TEMAS)){const e=document.createElement('h3');e.textContent=TEMAS[t];s.append(e);l.forEach((p,k)=>{if(!p||p.t!==t)return;const b=prenda(p.n,i?{h,k}:{c:p.c,p:p.p,w:p.w},()=>{if(i)save.w[h]=save.w[h]===k?0:k;else Object.assign(save,{c:p.c,p:p.p,w:[...p.w]})});b.dataset.k=k;s.append(b)})}
    $('wbody').append(s)}
  ropero.forEach((s,k)=>s&&(s.hidden=k!==i));$('wbody').scrollTop=0;marcar()}
function marcar(){press('cols',save.c);press('pats',save.p);ropero.forEach((s,i)=>s&&s.querySelectorAll('button').forEach(b=>{const k=+b.dataset.k,p=CONJUNTOS[k];b.setAttribute('aria-pressed',i?save.w[i-2]===k:p.c===save.c&&p.p===save.p&&p.w.join()===save.w.join())}))}
function vestuario(){audio();sfx('ui');deDonde=$('lobby').hidden?'card':'lobby';giroV=0;card('ward');pestana(pest);snap=true}
function salirVest(){sfx('ui');me.f=me.pf=0;if(deDonde==='lobby')lobby();else{card('card');snap=true}}
$('ropa').onclick=$('rropa').onclick=vestuario;$('wok').onclick=salirVest;
$('wazar').onclick=()=>{audio();sfx('ui');const q=(n,p)=>rnd()<p?1+Math.floor(rnd(n-1)):0;Object.assign(save,{c:Math.floor(rnd(COLS.length)),p:Math.floor(rnd(PATS.length)),w:HUECOS.map((h,i)=>q(h[1].length,[.95,.7,.6,.45][i]))});enviarLook();marcar()};
$('wnada').onclick=()=>{audio();sfx('ui');save.w=[0,0,0,0];enviarLook();marcar()};
{let id=null,x=0;cvs.addEventListener('pointerdown',e=>{if(state==='menu'&&!$('ward').hidden){id=e.pointerId;x=e.clientX}});cvs.addEventListener('pointermove',e=>{if(e.pointerId===id){giroT-=(e.clientX-x)*.012;x=e.clientX}});for(const n of['pointerup','pointercancel'])cvs.addEventListener(n,()=>id=null)}
const SND=[...document.querySelectorAll('.snd')],sndT=()=>SND.forEach(b=>{b.classList.toggle('off',!!save.mute);b.setAttribute('aria-pressed',!save.mute);b.title=save.mute?'Activar sonido (M)':'Quitar sonido (M)';const t=b.querySelector('span');if(t)t.textContent=save.mute?'Sonido: no':'Sonido: sí'}),sonido=()=>{audio();save.mute=!save.mute;setMute(save.mute);store();sndT()};sndT();SND.forEach(b=>b.onclick=()=>{sonido();b.blur()});
addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName))sonido()});
if(TOUCH)$('keys').textContent='Pulgar izquierdo para moverte. Arrastra a la derecha para girar la cámara.'+(/iPhone|iPod/.test(navigator.userAgent)&&!navigator.standalone?' Para jugar a pantalla completa: Compartir y Añadir a pantalla de inicio.':'');

/* ── en línea ── */
let fin=null,finT=0,netN=24,nick='';try{nick=localStorage.getItem('calceton-nombre')||''}catch{}
const card=id=>{for(const k of['card','lobby','ward'])$(k).hidden=k!==id};
let toastH=0;function toast(t,ms=3500){$('toast').textContent=t;$('toast').hidden=!t;clearTimeout(toastH);if(t&&ms)toastH=setTimeout(()=>$('toast').hidden=true,ms)}
// nombres flotantes: solo sobre personas
const plate=new Map();let tags=[];
function nameTag(t){const c=document.createElement('canvas'),g=c.getContext('2d');g.font='700 40px Rubik,sans-serif';const w=Math.ceil(g.measureText(t).width)+40;c.width=w;c.height=60;g.font='700 40px Rubik,sans-serif';g.fillStyle='#14206b';g.beginPath();g.roundRect(0,0,w,60,20);g.fill();g.fillStyle='#fffdf4';g.textBaseline='middle';g.fillText(t,20,32);
  const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:x,transparent:true,depthWrite:false,toneMapped:false}));s.renderOrder=9;s.asp=w/60;scene.add(s);return s}
function names(){const use=new Set;tags=actors.map((a,i)=>{if(!who||!who[i].pid||a.me)return null;const k=who[i].pid+who[i].name;use.add(k);if(!plate.has(k))plate.set(k,nameTag(who[i].name));return plate.get(k)});for(const[k,s]of plate)if(!use.has(k)){scene.remove(s);s.material.map.dispose();s.material.dispose();plate.delete(k)}}
function plates(al){tags.forEach((s,i)=>{if(!s)return;const a=actors[i],x=lerp(a.px,a.x,al)+a.ox,y=lerp(a.py,a.y,al)+a.oy,d=lerp(a.pd,a.d,al)+a.od,l=Math.hypot(x-cam.position.x,y-cam.position.y,d+cam.position.z);s.visible=!a.out&&a.hu&&l<55&&l>5&&state!=='intro';if(!s.visible)return;s.position.set(x,y+Math.max(a.tail?3.1:2.5,socks[i].alto+.45),-d);const h=clamp(l*.036,.3,1.1);s.scale.set(h*s.asp,h,1);s.material.opacity=clamp((55-l)/12,0,1)})}
// ver a los que siguen en pie
function watch(k){const l=actors.filter(a=>!a.out);if(!l.length){spec=null;return}const p=l.filter(a=>who?.[a.i].pid),o=[...p,...l.filter(a=>!p.includes(a))];spec=k&&spec?o[(o.indexOf(spec)+1)%o.length]:o[0];snap=!!k;if((state==='race'||state==='count')&&(k||msgT<=0))banner(`Viendo a ${spec.name}`,TOUCH?'Toca Saltar para cambiar':'Pulsa Espacio para cambiar',4)}
function netRound(m){fin=null;if(!m.r)netN=m.ids.length;const my=m.roster.findIndex(q=>q.pid===net.id);audio();$('rst').hidden=true;paused=false;show={prog:Array(m.of).fill(m.id),r:m.r,ids:m.ids,solo:m.solo};G.pts=!!m.pts;
  sit(Math.max(0,my),m.roster);G.ghost=true;load(m.id,m.ids,m.quota,m.seed,m.level);G.ghost=true;mount(m.id,m.quota);introL=INTRO/60;cnt=-1;if(me.out){done=true;watch(0)}toast('')}
function netUI(n){dust();
  if(n<INTRO){state='intro';introT=n/60;return}
  if(state==='intro'){$('hud').classList.remove('pre');$('zone').classList.remove('on');zoneT=0;state='count'}
  if(n<PRE){const c=Math.floor((n-INTRO)/48);if(c!==cnt){cnt=c;count(3-c);sfx('tick')}jumpP=diveP=false;return}
  if(state==='count'){state='race';if(n<PRE+40){count('¡Ya!');sfx('go')}else count('');if(me.out)watch(0)}
  after(1/60);if(endT>0&&(endT-=1/60)<=0&&fin)netResults()}
function gather(){input(1/60);const a=me;if(state!=='race'||a.out||a.rank)return[0,0,0];const r=[a.mx,a.md,(a.jb>=(auto?.099:.129)?1:0)|(a.db>=.099?2:0)|(a.gb>=.119?4:0)];return r}
function netTick(dt){const al=advance(dt,gather,netUI);if(zoneT>0&&(zoneT-=dt)<=0)$('zone').classList.remove('on');music();if((hudT-=dt)<0&&state==='race'){hudT=.1;hud()}
  if(fin&&finT>0){finT-=dt;if(!$('end').hidden&&!fin.end)$('nextt').textContent=`Siguiente ronda en ${Math.max(1,Math.ceil(finT))}: ${LEVELS[fin.next.id].name.toLowerCase()}.`}
  draw(dt,vt,al)}
function netFin(m){fin=m;if(m.tab&&m.end&&m.champ===me.i){save.wins++;store()}finT=m.next?.en||0;setPause(false);const ok=m.ok.includes(me.i),was=done;if(!done)playerDone(ok);if(was||m.quick)endT=.4}
function netResults(){const alive=fin.ok.includes(me.i),played=show.ids.includes(me.i),champ=fin.champ===me.i;$('count').className='big';$('count').textContent='';$('end').hidden=false;$('hud').hidden=true;const lv=W.lv,place=fin.pos.indexOf(me.i)+1;
  if(fin.tab){const k=fin.tab.findIndex(q=>q[0]===me.i),[,g,t,p]=fin.tab[k]||[0,0,0,0],R=`Ronda ${show.r+1} de ${show.prog.length}`;
    $('et').textContent=fin.end?(champ?'¡Campeón de la colada!':`Gana ${who[fin.champ]?.name||'la colada'}`):p===1?'¡Ronda ganada!':`${p}.º en la ronda`;
    $('es').textContent=fin.end?(fin.tab.length<2?'Se han ido los demás.':fin.tab[1][2]===fin.tab[0][2]?'Empate a puntos: decide la última ronda.':champ?`Has sumado ${pt(t)}.`:`Has quedado ${k+1}.º con ${pt(t)}.`):`${R}. Sumas ${pt(g)} y vas ${k+1}.º`;
    $('again').hidden=!fin.end;$('again').textContent='Volver a la sala';$('tomenu').textContent='Salir de la sala';$('nextt').textContent='';lastL=-1;listing();(fin.end?$('again'):$('tomenu')).focus({preventScroll:true});return}
  if(fin.end){const c=fin.champ>=0?actors[fin.champ]:null;$('et').textContent=champ?'¡Campeón de la colada!':c?`Gana ${c.name}`:'Fin de la partida';$('es').textContent=champ?`Has podido con ${netN-1} calcetines.`:c?'Así habéis quedado:':'No queda nadie de la sala en juego. Así habéis quedado:'}
  else{$('et').textContent=alive?(lv.fin?`${place}.º puesto`:'¡Sigues dentro!'):played?'Sin pareja':'Clasificados';$('es').textContent=alive?`Ronda ${show.r+1} de ${show.prog.length} superada.`:played?`Has quedado ${place}.º. Puedes seguir viendo la partida.`:`Ronda ${show.r+1} de ${show.prog.length}.`}
  $('again').hidden=!fin.end;$('again').textContent='Volver a la sala';$('tomenu').textContent='Salir de la sala';$('nextt').textContent='';lastL=-1;
  if(fin.end){$('list').hidden=false;$('list').style.gridTemplateRows=`repeat(${Math.ceil(fin.board.length/2)},auto)`;$('list').replaceChildren(...fin.board.map(b=>{const e=document.createElement('li'),i=document.createElement('i'),n=document.createElement('b'),t=document.createElement('span');i.style.background=css(actors[b.slot]);n.textContent=who[b.slot].name;t.textContent=b.place+'.º';e.append(i,n,t);if(b.slot===me.i)e.className='me';return e}))}else listing();
  (fin.end?$('again'):$('tomenu')).focus({preventScroll:true})}
/* sala de espera */
const mine=()=>net.room?.host===net.id;
function toRoom(){net.live=false;G.ghost=false;fin=null;toMenu();lobby()}
function lobby(){card('lobby');$('enter').hidden=!!net.room;$('room').hidden=!net.room;$(net.room?'rmode':'modeat').append($('mode'));$(net.room?'rdif':'difat').append($('difs').parentElement);$('nerr').textContent='';if(net.room)drawRoom(net.room,true);else{$('nick').value=nick;send({t:'lista'})}snap=true}
function backToCard(){$('modeat').append($('mode'));$('difat').append($('difs').parentElement);modeT();press('difs',save.f);card('card');snap=true}
const press=(id,i)=>[...$(id).children].forEach((q,j)=>q.setAttribute('aria-pressed',j===i));
const cams=()=>{press('giro',save.giro??1);$('cauto').setAttribute('aria-pressed',save.auto!==0);$('cauto').textContent='Volver al frente: '+(save.auto!==0?'sí':'no')};[...$('giro').children].forEach((b,i)=>b.onclick=()=>{save.giro=i;store();sfx('ui');cams()});$('cauto').onclick=()=>{save.auto=save.auto===0?1:0;store();sfx('ui');cams()};cams();
// se ve al momento; el servidor lo confirma después
const setOpt=(k,v)=>{const m=net.room;(net.own??={})[k]={v,t:performance.now()};if(k==='pub')m.pub=v;else m.opc[k]=v;send({t:'opc',[k]:v});drawRoom(m)};
let crew='';
function drawRoom(m,force){$('rcode').textContent=m.code;$('lobby').classList.toggle('guest',!mine());
  $('ppl').classList.toggle('few',m.players.length<3);$('ppl').replaceChildren(...m.players.map(p=>{const e=document.createElement('li'),i=document.createElement('i'),n=document.createElement('b'),[A,B]=COLS[p.c];i.style.background=`linear-gradient(90deg,${A} 60%,${B} 60%)`;n.textContent=p.name;e.append(i,n);const bit=(t,c)=>{const s=document.createElement('small');s.textContent=t;if(c)s.className=c;e.append(s)};
    if(p.wins)bit(`${p.wins} ${p.wins>1?'victorias':'victoria'}`,'w');if(!p.on)bit('Volviendo');else if(p.inGame)bit('Jugando');else if(p.id===m.host)bit('Anfitrión');if(p.id===net.id)e.classList.add('me');if(!p.on)e.classList.add('off');
    if(mine()&&p.id!==net.id){const b=document.createElement('button');b.textContent='×';b.ariaLabel=b.title=`Sacar a ${p.name}`;b.onclick=()=>send({t:'echar',id:p.id});e.append(b)}return e}));
  const o=m.opc,on=m.players.filter(p=>p.on).length,id=o.mode;ficha(id,id?clase(id):o.bots||on<2?'4 rondas con eliminación':'4 rondas por puntos');press('difs',o.level);$('rbots').setAttribute('aria-pressed',o.bots);$('rpub').setAttribute('aria-pressed',m.pub);
  const alone=on<2,total=o.bots||alone?Math.max(id?SOLO[id][0]:24,on):on;$('rsum').textContent=`${total} calcetines: ${on} ${on>1?'personas':'persona'}${total>on?` y ${total-on} rivales ${LV[o.level].toLowerCase()}`:''}.`;
  const h=m.players.find(p=>p.id===m.host)?.name;$('rgo').hidden=!mine()||m.playing;$('rwait').textContent=m.playing?'Hay una partida en marcha. Entras en la siguiente.':mine()?'':`Esperando a que ${h} empiece.`;
  // los de la sala posan juntos detrás de ti
  const k=m.players.map(p=>p.id+p.name+p.c+p.p+p.w+p.on).join();if(state==='menu'&&!net.live&&(force||k!==crew)){crew=k;const l=[m.players.find(p=>p.id===net.id),...m.players.filter(p=>p.id!==net.id&&p.on)].filter(Boolean).map(p=>({pid:p.id,name:p.name,c:p.c,p:p.p,w:p.w,hu:true}));const n=l.length;while(l.length<N)l.push({pid:0,name:'',c:0,p:0,w:[0,0,0,0],hu:false});sit(0,l);load('race',ALL.slice(0,n),12);
    actors.forEach(a=>{if(a.out)return;const i=a.i-1;Object.assign(a,i<0?{x:0,d:8.6}:{x:[1.3,-1.3,2.7,-2.7,0][i%5]+(Math.floor(i/5)%2?.6:0),d:(i%5===4?5.4:6.7)-Math.floor(i/5)*2.1},{y:0,f:0});keep(a)});socks[0].wk=0}}
function quitRoom(){leave();G.ghost=false;crew='';toMenu();backToCard()}
const remember=()=>{nick=$('nick').value.trim();try{localStorage.setItem('calceton-nombre',nick)}catch{}},who0=()=>({name:nick,c:save.c,p:save.p,w:save.w});
if(ONLINE){hook();
  Object.assign(net.h,{room(m){if(net.live){if(!m.playing&&!fin)toRoom();return}if(m.playing&&$('lobby').hidden&&state!=='menu')return;if(!$('end').hidden)return;if(!$('ward').hidden&&deDonde==='lobby')drawRoom(m);else if($('lobby').hidden||$('room').hidden)lobby();else drawRoom(m)},
    list(l){$('openw').hidden=!l.length;$('open').replaceChildren(...l.map(r=>{const e=document.createElement('li'),b=document.createElement('button'),n=document.createElement('b'),s=document.createElement('span');b.type='button';n.textContent=`Sala de ${r.host}`;s.textContent=`${r.n} de ${r.max}${r.playing?', jugando':''}`;b.append(n,s);b.onclick=()=>enter(r.code);e.append(b);return e}))},
    error(m){if(m.k==='back'){G.ghost=false;if(state!=='menu'||who)toMenu();toast(m.m)}if(net.room)return toast(m.m);lobby();$('nerr').textContent=m.m},
    out(t){G.ghost=false;crew='';toMenu();lobby();$('nerr').textContent=t},note(t,x){toast(t,5000);if(x&&net.live)toRoom()},
    lost(v){toast(v?'Conexión perdida. Volviendo a la sala…':'',0)},failed(in_){G.ghost=false;crew='';toast(in_?'No se ha podido volver a la sala.':'No hay conexión con el servidor. Prueba otra vez.');if(who||state!=='menu')toMenu();if(in_)lobby()},
    round:netRound,fin:netFin});
  const enter=c=>{remember();audio();$('nerr').textContent='';send({t:'entrar',code:c,...who0()})};
  $('mates').hidden=false;$('mates').onclick=()=>{audio();sfx('ui');lobby()};$('nback').onclick=backToCard;
  $('make').onclick=()=>{remember();audio();sfx('ui');send({t:'crear',...who0()})};$('codef').onsubmit=e=>{e.preventDefault();const c=$('code').value.trim().toUpperCase();if(c.length<4){$('nerr').textContent='El código tiene cuatro letras o números.';return}enter(c)};
  $('share').onclick=async()=>{const u=`${location.origin}${location.pathname}?sala=${net.room.code}`;try{if(TOUCH&&navigator.share){await navigator.share({title:'Calcetón',text:`Entra en mi sala: ${net.room.code}`,url:u});return}await navigator.clipboard.writeText(u);toast('Enlace copiado')}catch(e){if(e?.name!=='AbortError')toast(`Comparte este código: ${net.room.code}`,6000)}};
  $('rbots').onclick=()=>setOpt('bots',!net.room.opc.bots);$('rpub').onclick=()=>setOpt('pub',!net.room.pub);$('rgo').onclick=()=>{audio();sfx('ui');send({t:'empezar'})};$('rout').onclick=quitRoom;
  setInterval(()=>{if(!$('lobby').hidden&&!$('menu').hidden&&!$('enter').hidden&&!document.hidden&&net.open())send({t:'lista'})},4000)}
const joinLink=()=>{if(!ONLINE)return;const c=new URLSearchParams(location.search).get('sala')?.toUpperCase().slice(0,4),k=seatSaved();if(c)history.replaceState(null,'',location.pathname);if(k&&(!c||c===k.code))send({t:'entrar',code:k.code,tok:k.tok,back:1});else if(c){lobby();$('code').value=c;if(nick)send({t:'entrar',code:c,...who0()});else{$('nerr').textContent='';$('nick').focus()}}};

toMenu();joinLink();await document.fonts?.ready;R.compile(scene,cam);draw(1/60,0);$('load').classList.add('out');setTimeout(()=>$('load').remove(),500);requestAnimationFrame(frame);
window.calceton={net,G,W,LEVELS,load,arena,round,results,settle,climbTo,show:()=>show,setMode:v=>{save.m=MODES.indexOf(v);if(save.m<0)save.m=0},actors,get me(){return me},socks,cam,scene,start,step,tick,draw,toMenu,keep,analyse,hold:v=>held=v,calidad,snap:()=>snap=true,setAuto:v=>auto=v,skipIntro:()=>introT=99,state:()=>state,info:()=>({state,clock:G.clock,finished:G.finished,ratio,nit,alc,calls:R.info.render.calls,tris:R.info.render.triangles,tex:R.info.memory.textures})};
