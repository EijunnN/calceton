// El dibujo de cada ronda. Cada escenario se construye la primera vez que hace falta.
import {THREE} from './geo.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {W,WATER,TAU,rnd,clamp,lerp,sstep} from './map.js';
import {ropeA,hangerD,race} from './sim.js';
import {LEVELS,CD,secU} from './levels.js';
import {torreB,aroB} from './arenas2.js';
import {rampaB,tablaB,arribaB,parkourB} from './arenas3.js';
import * as X from './tex.js';
import {paint,veil,fuzz} from './sock.js';
import {scene,setRoot,bake,platform,ambience,drawRace,mesh,grp,std,M,cyl,rbox,lathe,tube,V,AO,TM,dynamic,washer,pin,pinM,pole,clothM,bdS,cap,lab,labM,wrapUV} from './world.js';
const D=new THREE.Object3D(),C=new THREE.Color(),flat=g=>g.index?g.toNonIndexed():g,join=l=>mergeGeometries(l.map(flat));
const back2=u=>1+2.7*(u-1)**3+1.7*(u-1)**2,damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-dt*k));
const glow=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});

/* ── iconos de prendas: mismo dibujo en baldosas, pantalla y marcador ── */
const INK='#14206b',shape=(g,c,f)=>{g.beginPath();f();g.closePath();g.fillStyle=c;g.fill();g.stroke()};
const ICON=[
 ['#ffd9cf',g=>{shape(g,'#e8402a',()=>{g.moveTo(92,56);g.quadraticCurveTo(128,88,164,56);g.lineTo(224,92);g.lineTo(200,138);g.lineTo(176,126);g.lineTo(176,206);g.lineTo(80,206);g.lineTo(80,126);g.lineTo(56,138);g.lineTo(32,92)});g.fillStyle='#fffdf4';g.fillRect(86,146,84,17);g.fillRect(86,174,84,17)}],
 ['#cfe0ff',g=>{shape(g,'#2447e0',()=>{g.moveTo(54,164);g.bezierCurveTo(54,40,202,40,202,164)});shape(g,'#fffdf4',()=>{g.roundRect(42,156,172,42,20)});shape(g,'#ffc21a',()=>{g.arc(128,58,23,0,TAU)});g.lineWidth=7;for(const x of[84,128,172]){g.beginPath();g.moveTo(x,166);g.lineTo(x,188);g.stroke()}}],
 ['#d3f3ea',g=>{shape(g,'#23a58f',()=>{g.moveTo(84,196);g.lineTo(84,154);g.bezierCurveTo(40,128,30,102,52,94);g.bezierCurveTo(68,90,78,108,90,116);g.lineTo(90,80);g.bezierCurveTo(90,30,190,30,190,88);g.bezierCurveTo(190,130,176,140,176,154);g.lineTo(176,196)});shape(g,'#fffdf4',()=>{g.roundRect(74,180,112,36,14)})}],
 ['#fff0b8',g=>{shape(g,'#f3a712',()=>{g.moveTo(36,82);g.lineTo(220,82);g.lineTo(214,138);g.quadraticCurveTo(166,142,154,190);g.lineTo(102,190);g.quadraticCurveTo(90,142,42,138)});shape(g,'#fffdf4',()=>{g.roundRect(32,66,192,32,10)});g.fillStyle='#fffdf4';for(const[x,y]of[[78,120],[128,130],[178,120],[128,164]]){g.beginPath();g.arc(x,y,9,0,TAU);g.fill()}}],
 ['#e3d8ff',g=>{shape(g,'#7a55d6',()=>{g.moveTo(76,46);g.lineTo(180,46);g.lineTo(198,214);g.lineTo(146,214);g.lineTo(128,112);g.lineTo(110,214);g.lineTo(58,214)});shape(g,'#ffc21a',()=>{g.rect(74,44,108,24)})}],
 ['#ffd6e5',g=>{shape(g,'#ea5c93',()=>{g.moveTo(146,112);g.lineTo(196,206);g.lineTo(152,222);g.lineTo(108,120)});shape(g,'#ea5c93',()=>{g.moveTo(52,72);g.quadraticCurveTo(128,130,204,72);g.lineTo(206,112);g.quadraticCurveTo(128,170,50,112)});g.lineWidth=8;g.strokeStyle='#fffdf4';for(const[x,y]of[[158,164],[170,186]]){g.beginPath();g.moveTo(x-24,y+10);g.lineTo(x+20,y-8);g.stroke()}}]];
const art=(bg,fn)=>X.canvas(256,256,g=>{g.fillStyle=bg;g.fillRect(0,0,256,256);g.lineWidth=11;g.lineJoin='round';g.strokeStyle=INK;fn(g)});
export const icons=ICON.map(([b,f])=>art(b,f));
const hidden=X.canvas(256,256,g=>{g.fillStyle='#2447e0';g.fillRect(0,0,256,256);g.fillStyle='#ffd23f';g.font='400 178px Chango,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('?',128,142)});
const iconT=icons.map(c=>X.tex(c)),hidT=X.tex(hidden),arrowT=X.tex(X.canvas(256,256,g=>{g.fillStyle='#ffd23f';g.fillRect(0,0,256,256);g.strokeStyle=INK;g.lineWidth=26;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(52,98);g.lineTo(200,98);g.lineTo(158,56);g.moveTo(204,160);g.lineTo(56,160);g.lineTo(98,202);g.stroke()}));
// chapa perforada del tambor
const holeT=(rx,ry,b='#c9d6ee')=>{const c=X.canvas(256,256,g=>{g.fillStyle=b;g.fillRect(0,0,256,256);X.cloudy(g,256,256,14,.05,120);for(const[x,y]of[[64,64],[192,192]]){g.fillStyle='#ffffff';g.beginPath();g.arc(x,y+5,30,0,TAU);g.fill();g.fillStyle='#53648f';g.beginPath();g.arc(x,y,27,0,TAU);g.fill()}});return X.tex(c,{rep:[rx,ry]})};
const RED='#e8402a',redPole=()=>M.redPole||(M.redPole=veil(std('#fff',{roughness:.35,map:X.tex(X.canvas(256,256,g=>{g.fillStyle='#fffaf0';g.fillRect(0,0,256,256);g.fillStyle=RED;for(const o of[-256,0,256]){g.beginPath();g.moveTo(0,o+150);g.lineTo(256,o-106);g.lineTo(256,o+44);g.lineTo(0,o+300);g.fill()}}))})));
export const bar3=(l,r,p,y)=>{const g=cyl(r,r,l,20),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,u.getY(i)*l/2.4);const o=mesh(g,redPole(),0,y,0,p);o.rotation.z=Math.PI/2;for(const q of[-1,1])mesh(new THREE.SphereGeometry(r*1.45,18,14),M.sun,q*l/2,y,0,p);return o};
// torre de toallas dobladas
function pile(s,h=1.5){const n=Math.max(1,Math.round(s.th/h)),q=s.th/n,L=s.hd*2;for(let i=0;i<n;i++){const k=i?.08+(i%3)*.07:0,g=wrapUV(rbox(s.hw*2-k*2,q+.03,L-k*2,Math.min(.45,q*.36),4),s.hw,L,8,3.4,s.d+i*3);mesh(g,i%2?TM(s.s,s.c):TM(s.c,s.s),s.x,s.y-q*i-q/2,-s.d)}}
let metaM;export function goal(d,y,w){for(const q of[-1,1])dynamic.add(pin(q*(w+.6),y-.5,d,9,pinM.sun,1.15));const g=rbox(w*2-1,2.8,.5,.2,4),p=g.attributes.position,n=g.attributes.normal,a=[];for(let i=0;i<p.count;i++)a.push(.5+p.getX(i)/(w*2-1)*Math.sign(n.getZ(i)||1),.5+p.getY(i)/2.8);g.setAttribute('uv',new THREE.Float32BufferAttribute(a,2));metaM||=veil(std('#fff',{map:X.metaT,roughness:.5}));mesh(g,metaM,0,y+6.4,-d);
  const ck=X.tex(X.canvas(64,64,g=>{g.fillStyle='#fffaf0';g.fillRect(0,0,64,64);g.fillStyle=INK;g.fillRect(0,0,32,32);g.fillRect(32,32,32,32)}),{rep:[w,1]}),o=mesh(new THREE.PlaneGeometry(w*2,2),std('#fff',{map:ck,roughness:1}),0,y+.025,-d);o.rotation.x=-Math.PI/2;o.castShadow=false}
export const flagsOf=(lv,g)=>{const out=[];const G=new THREE.PlaneGeometry(1.5,.95,10,1).translate(.75,0,0),p=G.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)*(1-p.getX(i)/1.75));
  lv.checks.forEach((c,k)=>{if(!k)return;for(const q of[-1,1]){const x=q*(lv.fw||8.8);mesh(cyl(.075,.09,3.1,14),M.white,x,c[2]+1.55,-c[1]);mesh(new THREE.SphereGeometry(.16,16,12),M.sun,x,c[2]+3.15,-c[1]);mesh(lathe([[.42,0],[.42,.1],[.16,.26]],24),M.white,x,c[2],-c[1]);const m=veil(std(RED,{side:THREE.DoubleSide,roughness:.8})),f=mesh(G.clone(),m,x,c[2]+2.55,-c[1]);dynamic.add(f);if(q>0)f.rotation.y=Math.PI;out.push({f,m,k,x0:p.array.slice()})}});return out};
export const wave=(l,t)=>{for(const f of l){const p=f.f.geometry.attributes.position,a=f.x0;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(a[i*3]*4.5-t*7+f.k)*.14*a[i*3]);p.needsUpdate=true}};

const BUILD={torre:torreB,aro:aroB,rampa:rampaB,tabla:tablaB,arriba:arribaB,parkour:parkourB,race(){return{draw:drawRace}},
/* ═══ Memoria ═══ */
memo(lv){const base=rbox(3.96,.86,3.96,.34,5),card=new THREE.PlaneGeometry(3.3,3.3),mats=[...iconT,hidT,arrowT].map(m=>std('#fff',{map:m,roughness:.62})),cols=['#fffaf0','#ffe9b0'].map(c=>std(c,{roughness:.42})),good=std('#7fe0a8',{roughness:.4,emissive:'#2fae62',emissiveIntensity:.35}),bad=std('#ff8f7d',{roughness:.4});
  const T=lv.tiles.map((t,i)=>{const g=grp(t.x,0,-t.d);dynamic.add(g);const b=mesh(base,cols[(i+Math.floor(i/5)*0)%2],0,-.44,0,g);mesh(lathe([[0,-.75],[1.3,-.8],[1.1,-1.3],[.34,-1.5],[.34,-9]],24),M.chrome,0,0,0,g);const c=mesh(card,mats[6],0,.012,0,g);c.rotation.x=-Math.PI/2;c.castShadow=false;b.userData.k=c.userData.k=1;return{g,b,c,f:0,s:6,col:b.material}});
  T.forEach(o=>o.g.baked=1);
  // la lavadora gigante que canta la prenda
  const w=grp(0,-14.5,-(CD+25)),B=std('#fff6dc',{roughness:.3});mesh(rbox(23,25,10,1.6,6),B,0,12.5,-5,w);mesh(rbox(21,3.2,.5,.4),M.blue,0,21.6,.1,w);const ring=mesh(lathe([[6.3,0],[7.5,.1],[7.7,.7],[7.2,1.2],[6.4,1]],64),M.chrome,0,11,.1,w);ring.rotation.x=Math.PI/2;
  const scr=mesh(new THREE.CircleGeometry(6.5,56),glow('#16245f'),0,11,.35,w,false),ico=mesh(new THREE.PlaneGeometry(7.6,7.6),glow('#fff',{map:iconT[0],toneMapped:false}),0,11,.5,w,false),disc=mesh(new THREE.CircleGeometry(6.4,56),glow('#fff',{toneMapped:false}),0,11,.42,w,false);
  const fill=mesh(new THREE.PlaneGeometry(19,1.7).translate(9.5,0,0),glow('#ffd23f',{toneMapped:false}),-9.5,21.6,.4,w,false);for(const o of[ico,disc,fill])dynamic.add(o);
  for(const q of[-1,1]){washer(q*24,CD+22,1.05,-q*.35,q+1,q>0?0:1)}
  const face=t=>lv.ph==='show'?t.item:(lv.ph==='drop'||lv.ph==='back')?t.item:lv.ph==='swap'&&lv.swaps.includes(t)?7:6;
  return{cam:V(0,2,-(CD+27)),draw(dt,t){lv.tiles.forEach((q,i)=>{const o=T[i],s=lv.ph==='wait'?6:face(q);if(s!==o.s){o.f=Math.min(1,o.f+dt*6);if(o.f>=1){o.s=s;o.c.material=mats[s]}}else o.f=Math.max(0,o.f-dt*5);const k=1-sstep(0,1,o.f);o.c.scale.set(Math.max(.02,k),1,1);
      let x=q.x,d=q.d,y=q.y;const u=1-lv.pt/(lv.len||1);
      if(lv.ph==='drop'&&q.bad&&u<.14)x+=Math.sin(t*70+i)*.05;
      // al cambiarse, las dos baldosas intercambian su cartel en el aire
      o.c.position.set(0,.012,0);if(lv.ph==='swap'&&lv.swaps.includes(q)){const p=lv.swaps[lv.swaps[0]===q?1:0],e=sstep(.12,.88,u);o.c.position.set((p.x-q.x)*(1-e),.012+Math.sin(e*Math.PI)*(lv.swaps[0]===q?3.4:2.3),-(p.d-q.d)*(1-e));if(o.s!==7){o.s=7;o.f=0;o.c.material=mats[7]}}
      o.b.material=lv.ph==='drop'?(q.bad?bad:good):o.col;o.g.position.set(x,y,-d);o.g.visible=y>-8.5});
    const on=lv.ph==='ask'||lv.ph==='drop';ico.visible=disc.visible=on;if(on){ico.material.map=iconT[lv.want];const c=ICON[lv.want][0];disc.material.color.set(c);const p=lv.ph==='ask'?1+Math.sin(t*7)*.03:1;ico.scale.setScalar(p)}
    fill.scale.x=Math.max(.001,(lv.ph==='show'||lv.ph==='ask')?lv.pt/lv.len:0);fill.material.color.set(lv.ph==='ask'?'#ff6a4d':'#ffd23f')}}},
/* ═══ Pompas ═══ */
hex(lv){const R=2.42/Math.sqrt(3),s=new THREE.Shape();for(let i=0;i<6;i++){const a=i/6*TAU+TAU/12,x=Math.cos(a)*(R-.16),y=Math.sin(a)*(R-.16);i?s.lineTo(x,y):s.moveTo(x,y)}
  const slab=new THREE.ExtrudeGeometry(s,{depth:.2,bevelSize:.14,bevelThickness:.12,bevelSegments:3,curveSegments:1}).rotateX(-Math.PI/2).translate(0,-.34,0);
  const dome=new THREE.SphereGeometry(.98,22,8,0,TAU,0,Math.PI/2).scale(1,.17,1).translate(0,-.06,0),ringG=new THREE.TorusGeometry(.62,.05,6,24).rotateX(Math.PI/2).translate(0,.07,0);
  const g=mergeGeometries([paint(toCreasedNormals(slab,.6),'#ffffff'),paint(dome,'#ffffff')]),L=lv.hexs,n=L.length,mat=veil(new THREE.MeshPhysicalMaterial({color:'#fff',vertexColors:true,roughness:.14,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.5}));
  const im=new THREE.InstancedMesh(g,mat,n),rg=new THREE.InstancedMesh(ringG,std('#fffdf4',{roughness:.3}),n);for(const m of[im,rg]){m.frustumCulled=false;m.castShadow=m===im;m.receiveShadow=true;lv.root.add(m)}
  const pal=['#f8648f','#ffb81f','#37c0a6','#5b7cf5'].map(c=>new THREE.Color(c)),deep=['#c9205a','#e87800','#0f8673','#2440c8'].map(c=>new THREE.Color(c)),wh=new THREE.Color('#fff6e4');
  for(const q of[-1,1]){washer(q*25,CD+20,1.15,-q*.5,q+2,1);washer(q*27,CD-4,1.15,-q*1.2,q+1,0)}
  return{draw(dt,t,b,cam,me){const cx=cam.position.x-me.x,cd=-cam.position.z-me.d,cl=cx*cx+cd*cd||1;for(let i=0;i<n;i++){const h=L[i];let k=1,y=h.y,see=1;
      if(h.y>me.y+1.6){const u=clamp(((h.x-me.x)*cx+(h.d-me.d)*cd)/cl,0,1);see=sstep(3.4,5.4,Math.hypot(h.x-me.x-cx*u,h.d-me.d-cd*u))}h.see=damp(h.see??1,see,9,dt);const hot=h.t>0;h.fl=Math.max(0,(h.fl||0)-dt*4);
      if(h.off){h.g=Math.min(1,(h.g||0)+dt*9);k=h.g<1?1+h.g*.25:0}else{h.g=0;if(hot){k=1-Math.sin(t*46+i)*.025;y-=.1}}
      D.position.set(h.x,y-h.fl*.1,-h.d);D.rotation.set(0,0,0);k*=h.see;D.scale.set(k,h.off?k*(1-h.g):k,k);D.updateMatrix();im.setMatrixAt(i,D.matrix);C.copy(h.thick&&h.hp>1?deep[h.f]:pal[h.f]);if(h.thick&&h.hp===2)C.lerp(pal[h.f],.5);if(!h.thick)C.multiplyScalar(.93+.07*((h.q-h.r+99)%3));if(hot||h.off)C.lerp(wh,.72);im.setColorAt(i,C);
      const v=h.thick&&!h.off?h.see:0;D.scale.setScalar(v*(h.hp>2?1.18:h.hp>1?.85:.5));D.updateMatrix();rg.setMatrixAt(i,D.matrix)}im.instanceMatrix.needsUpdate=im.instanceColor.needsUpdate=rg.instanceMatrix.needsUpdate=true}}},
/* ═══ Percha giratoria ═══ */
bar(lv){const g=grp(0,0,-CD);dynamic.add(g);const T=std('#fff3d8',{roughness:.3}),B=std('#f58ab0',{roughness:.28});
  mesh(lathe([[0,-.02],[5.9,-.02],[6.2,0],[6.6,-.02]],80),T,0,0,0,g);mesh(lathe([[6.6,-.02],[9.1,0],[9.45,-.12],[9.5,-.5],[9.2,-1],[8,-1.2],[0,-1.25]],80),B,0,0,0,g);
  for(const r of[3.1,6.6]){const o=mesh(new THREE.TorusGeometry(r,.07,8,90),r>5?M.sun:M.tom,0,.0,0,g,false);o.rotation.x=Math.PI/2;o.scale.z=.5}
  for(let i=0;i<12;i++){const a=i/12*TAU,o=mesh(new THREE.CircleGeometry(.3,24),M.white,Math.cos(a)*7.9,.012,Math.sin(a)*7.9,g,false);o.rotation.x=-Math.PI/2}
  mesh(lathe([[3.4,0],[3,1],[1.6,1.8],[1.4,6],[2.6,7.4]],48),M.wood,0,-8.6,-CD);
  mesh(lathe([[1.15,0],[1.2,.2],[.85,.5],[.75,1.2],[.95,1.5],[.7,1.7],[.62,3.2],[.85,3.5],[.5,4],[0,4.1]],40),M.blue,0,-.05,-CD);
  const lo=grp(0,.34,-CD),hi=grp(0,2.42,-CD);for(const o of[lo,hi])dynamic.add(o);bar3(19,.27,lo,0);{const r=bar3(9.2,.22,hi,0);hi.children.forEach(o=>o.position.x+=4.7);for(let i=0;i<5;i++){mesh(cyl(.03,.03,.5,6),M.chrome,2.4+i*1.5,-.35,0,hi)}}
  for(const q of[-1,1]){washer(q*24,CD+19,1.1,-q*.5,q+1,q>0?1:0);washer(q*27,CD-6,1.1,-q*1.25,q+2,0)}
  return{draw(dt,t,b){lo.rotation.y=lv.lo-lv.vl*b;hi.rotation.y=lv.hi-lv.vh*b;const k=lv.plate.r/9.5;g.scale.set(k,1,k);hi.position.y=2.42+Math.sin(t*3)*.03}}},
/* ═══ Puertas falsas ═══ */
doors(lv){lv.fw=9;lv.solids.forEach(s=>{if(!s.door)platform(s)});const S=lv.solids.filter(s=>s.door),n=S.length;
  const sh=new THREE.Shape();sh.moveTo(-1.52,0);sh.lineTo(1.52,0);sh.lineTo(1.52,4.3);sh.lineTo(-1.52,4.3);const h=new THREE.Path();h.absarc(0,2.05,1,0,TAU,true);sh.holes.push(h);
  const body=new THREE.ExtrudeGeometry(sh,{depth:.2,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:26}).translate(0,.02,-.1);
  const pt=paint(new THREE.CylinderGeometry(1.02,1.02,.12,30).rotateX(Math.PI/2).translate(0,2.05,0),'#6f86cf'),rg=q=>paint(new THREE.TorusGeometry(1.06,.13,10,36).translate(0,2.05,q*.12),'#ffffff'),knob=q=>paint(new THREE.SphereGeometry(.13,12,10).translate(1.2,2.05,q*.2),'#ffc21a'),pan=q=>paint(rbox(2.4,.5,.1,.05,2).translate(0,3.75,q*.14),'#14206b');
  const geo=mergeGeometries([paint(toCreasedNormals(body,.5),'#ffffff'),pt,rg(1),rg(-1),knob(1),knob(-1),pan(1),pan(-1)].map(flat));
  const im=new THREE.InstancedMesh(geo,veil(std('#fff',{vertexColors:true,roughness:.32})),n),lamp=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,16,12),veil(std('#fff',{roughness:.3})),n);for(const m of[im,lamp]){m.frustumCulled=false;m.castShadow=m.receiveShadow=m===im;lv.root.add(m)}
  const col=['#ff9fbd','#8fd3f5','#ffd257','#a5e3c9','#c5b2ff'].map(c=>new THREE.Color(c));
  for(const r of lv.rows){mesh(rbox(19.9,.7,.8,.2),M.white,0,4.72,-r.d);mesh(rbox(19.9,.16,.84,.05,2),M.tom,0,4.98,-r.d);for(let k=0;k<=6;k++)mesh(rbox(.2,4.5,.62,.07,2),M.white,-9.6+3.2*k,2.25,-r.d)}
  const sw=lv.sw=[];LEVELS.doors.posts.forEach((p,i)=>{const s=lv.sweeps[i],g=grp(s.x,.33,-s.d);dynamic.add(g);bar3(s.r*2,.24,g,0);mesh(lathe([[.62,0],[.66,.12],[.42,.4],[.4,1.1],[.5,1.25],[.3,1.5],[0,1.55]],28),M.blue,s.x,0,-s.d);sw.push(g)});
  goal(lv.fin.d,0,8.4);const fl=flagsOf(lv);for(const q of[-1,1])washer(q*7,226,1.15,-q*.1,q+2,q>0?0:1);
  for(const s of S)s.f=0;
  return{draw(dt,t,b){sw.forEach((g,i)=>g.rotation.y=lv.sweeps[i].a-lv.sweeps[i].w*b);S.forEach((s,i)=>{s.f=s.open?Math.min(1,s.f+dt*3.4):0;const e=s.f*s.f,bo=s.f>.75?Math.sin((s.f-.75)*4*Math.PI)*.12:0;D.position.set(s.x,s.open?-.12*e:0,-s.d-s.bump*Math.sin(s.bump*22)*.12);D.rotation.set(-e*Math.PI/2+bo+(s.bump?Math.sin(s.bump*26)*.06*s.bump:0),0,0);D.scale.setScalar(1);D.updateMatrix();im.setMatrixAt(i,D.matrix);C.copy(col[s.row%5]);if(s.tried)C.lerp(cR,.55);im.setColorAt(i,C);
      D.position.set(s.x,4.72,-s.d+.42);D.rotation.set(0,0,0);D.updateMatrix();lamp.setMatrixAt(i,D.matrix);lamp.setColorAt(i,s.open?cG:s.tried?cR:cN)});im.instanceMatrix.needsUpdate=im.instanceColor.needsUpdate=lamp.instanceColor.needsUpdate=lamp.instanceMatrix.needsUpdate=true;wave(fl,t)}}},
/* ═══ Robar la pinza ═══ */
tail(lv){lv.solids.forEach(platform);lv.posts.forEach((p,i)=>{dynamic.add(pin(p.x,-.05,p.d,3.1,pinM.blue,1.2));AO(p.x,0,p.d,2.6)});
  // cercado bajo con cuerda y pinzas
  for(let i=0;i<4;i++)for(const q of[-1,1]){const a=i*TAU/4,x=Math.cos(a)*11.4-Math.sin(a)*q*11.4,z=Math.sin(a)*11.4+Math.cos(a)*q*11.4;if(q>0)mesh(lathe([[.3,0],[.34,.2],[.16,.5],[.14,1.3],[.26,1.5],[0,1.75]],20),M.white,x,0,-(CD+z))}
  for(const q of[-1,1]){washer(q*25,CD+21,1.12,-q*.5,q+1,q>0?1:2);washer(q*28,CD-5,1.12,-q*1.25,q+2,0)}return{draw(){}}},
/* ═══ Dentro de la lavadora ═══ */
lav(lv){lv.fw=7;const st=std('#fff',{map:holeT(46,40),metalness:.35,roughness:.42,side:THREE.BackSide,envMapIntensity:.9});
  const sh=mesh(new THREE.CylinderGeometry(34,34,330,72,1,true).rotateX(Math.PI/2),st,0,8,-95,undefined,false);sh.receiveShadow=true;for(let i=0;i<9;i++)mesh(new THREE.TorusGeometry(33.7,.7,10,72),M.steel,0,8,48-i*36,undefined,false);
  for(const a of[.6,2.55,4.7]){const o=mesh(rbox(6,5,318,1.8,5),std('#aebfe2',{metalness:.3,roughness:.4}),Math.cos(a)*32,8+Math.sin(a)*32,-95,undefined,false);o.rotation.z=a+Math.PI/2}
  // puerta redonda al fondo: la luz de la sala
  mesh(new THREE.CircleGeometry(34,72),std('#dce6f8',{roughness:.5}),0,8,-252,undefined,false);{const o=mesh(lathe([[14.5,0],[17,.2],[17.4,1.4],[16,2.6],[14.6,2.2]],72),M.chrome,0,24,-251.5);o.rotation.x=Math.PI/2;mesh(new THREE.CircleGeometry(14.8,64),glow('#fff3c4',{fog:false}),0,24,-250.6,undefined,false)}
  lv.solids.forEach(s=>{if(s.k==='b'&&!s.mov&&!s.wall)pile(s,s.th>3?1.5:s.th)});
  // tambores
  const dm=std('#fff',{map:holeT(1,1,'#dbe6fa'),metalness:.3,roughness:.36,side:THREE.DoubleSide}),yel=std('#ffc21a',{roughness:.45}),dr=lv.drums.map((s,n)=>{const g=grp(0,s.R,-s.d);dynamic.add(g);const as=new Set(),ds=new Set();for(let i=0;i<=60;i++)as.add(+(i/60*TAU).toFixed(4));for(let i=0;i<=10;i++)ds.add(+(s.d-s.hd+i*s.hd/5).toFixed(3));const nm=a=>((a%TAU)+TAU)%TAU;for(const h of s.holes){for(const q of[-1,1]){as.add(+nm(h[0]+q*h[3]).toFixed(4))}ds.add(h[1]);ds.add(h[2])}
    const A=[...as].sort((a,b)=>a-b),E=[...ds].sort((a,b)=>a-b),P=[],U=[],N=[],R=s.R;const pt=(a,d,r)=>[Math.sin(a)*r,-Math.cos(a)*r,-(d-s.d)];
    for(let i=0;i<A.length-1;i++)for(let j=0;j<E.length-1;j++){const a0=A[i],a1=A[i+1],e0=E[j],e1=E[j+1];if(a1-a0<1e-3||e1-e0<1e-3||s.hole(Math.sin((a0+a1)/2+s.a)*R,(e0+e1)/2)&&Math.cos((a0+a1)/2+s.a)>0||s.holes.some(h=>{const m=(a0+a1)/2,f=Math.atan2(Math.sin(m-h[0]),Math.cos(m-h[0]));return Math.abs(f)<h[3]&&(e0+e1)/2>h[1]&&(e0+e1)/2<h[2]}))continue;
      for(const[a,e]of[[a0,e0],[a1,e0],[a1,e1],[a0,e0],[a1,e1],[a0,e1]]){P.push(...pt(a,e,R));N.push(-Math.sin(a),Math.cos(a),0);U.push(a*R/2.1,e/2.1)}}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));mesh(q,dm,0,0,0,g);
    for(const h of s.holes){const L=[];for(let i=0;i<=8;i++)L.push(pt(h[0]-h[3]+h[3]*i/4,h[1],R-.02));for(let i=0;i<=8;i++)L.push(pt(h[0]+h[3]-h[3]*i/4,h[2],R-.02));const c=new THREE.CurvePath();const v=L.map(p=>V(...p));for(let i=0;i<v.length;i++)c.add(new THREE.LineCurve3(v[i],v[(i+1)%v.length]));mesh(new THREE.TubeGeometry(c,72,.11,8,true),yel,0,0,0,g)}
    for(const p of s.pads){const o=mesh(rbox(.62,.95,s.hd*2-.3,.24,4),M.tom,Math.sin(p)*(R-.3),-Math.cos(p)*(R-.3),0,g);o.rotation.z=p}
    for(const e of[-1,1]){mesh(new THREE.TorusGeometry(R+.06,.3,12,72),n?M.blue:M.sun,0,0,e*s.hd,g);for(const x of[-1,1]){const o=mesh(cyl(.8,.8,1.1,24),M.rubber,x*4.2,s.R-Math.sqrt((R+1.1)**2-4.2**2),-s.d+e*(s.hd-1));o.rotation.x=Math.PI/2;mesh(cyl(.35,.5,7,16),M.steel,x*4.2,-5,-s.d+e*(s.hd-1))}}return g});
  // muro y tuberías: se desvanecen cuando el jugador acaba de cruzarlos
  const wg={value:1},wm=m=>veil(m.clone(),'g',wg),wW=wm(M.white),wB=wm(M.blue),wH=wm(std('#101a4a',{roughness:1,envMapIntensity:0}));
  mesh(rbox(16.8,9,2,.35),wW,0,3.5,-54);mesh(rbox(16.9,.7,2.1,.2),wB,0,7.2,-54);const pc=[M.pink,M.sun,M.mint].map(wm);
  lv.pipes.forEach((p,i)=>{const o=mesh(lathe([[1.02,0],[1.5,.05],[1.6,.4],[1.42,.75],[1.2,.8],[1.2,0]],44),pc[i],p.x,1.25,-52.9);o.rotation.x=Math.PI/2;const b=mesh(new THREE.CircleGeometry(1.15,36),wH,p.x,1.25,-52.94,undefined,false);b.rotation.y=0;b.position.z=-52.75;mesh(cyl(.95,.95,8,30),pc[i],p.x,7.2,-54.2);mesh(cyl(1.15,1.15,.6,30),pc[i],p.x,8.3,-54.2);
    const e=mesh(lathe([[.9,0],[1.4,0],[1.45,.5],[1,.7]],36),pc[i],p.x,1.25,-55);e.rotation.x=-Math.PI/2;mesh(new THREE.CircleGeometry(1.05,30),wH,p.x,1.25,-55.62,undefined,false).rotation.y=Math.PI});
  const bubM=new THREE.MeshPhysicalMaterial({color:'#eaf6ff',transparent:true,opacity:.55,roughness:.05,metalness:.1,envMapIntensity:2.4,depthWrite:false}),bn=36,bi=new THREE.InstancedMesh(new THREE.SphereGeometry(1,16,12),bubM,bn);bi.frustumCulled=false;bi.renderOrder=6;lv.root.add(bi);
  // cajas de detergente en sus raíles
  const bx=X.tex(X.canvas(512,340,g=>{g.fillStyle='#ffc21a';g.fillRect(0,0,512,340);g.fillStyle=RED;g.beginPath();for(let i=0;i<32;i++){const a=i/32*TAU,r=i%2?118:158;g.lineTo(256+Math.cos(a)*r*1.35,176+Math.sin(a)*r*.82)}g.fill();g.fillStyle='#fffdf4';g.strokeStyle=INK;g.lineWidth=14;g.lineJoin='round';g.font='400 82px Chango';g.textAlign='center';g.textBaseline='middle';g.strokeText('¡Puf!',256,180);g.fillText('¡Puf!',256,180);g.fillStyle='#2447e0';g.fillRect(0,0,512,34);g.fillRect(0,306,512,34)})),bm=veil(std('#fff',{map:bx,roughness:.55})),bs=lv.boxes.map(b=>{const g=grp(b.x,0,-b.d);dynamic.add(g);mesh(new RoundedBoxGeometry(2.6,1.7,2.6,3,.1),bm,0,.85,0,g);return g});
  const ar=X.tex(X.canvas(128,256,g=>{g.fillStyle='#fffdf4';g.fillRect(0,0,128,256);g.strokeStyle='#2447e0';g.lineWidth=22;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(34,150);g.lineTo(64,112);g.lineTo(94,150);g.stroke()}),{rep:[1,6]});for(const b of lv.boxes){const o=mesh(new THREE.PlaneGeometry(2.1,14.6),std('#fff',{map:ar,roughness:.9}),b.x0,.02,-66.8,undefined,false);o.rotation.x=-Math.PI/2;o.receiveShadow=true}
  // telas para trepar
  const cl=c=>{const h=c.y1-c.y0,g=new THREE.PlaneGeometry(c.w,h+.5,14,26),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,.16+.09*Math.sin(x*4.2+y*.5)+.05*Math.sin(y*1.9+x));u.setXY(i,u.getX(i),u.getY(i)*h/8)}g.computeVertexNormals();const m=c.wet?(M.wetC||(M.wetC=std('#5f8fe8',{roughness:.12,map:X.towel('#8fb4f2','#dce9ff'),normalMap:X.terryN,normalScale:new THREE.Vector2(.5,.5),side:THREE.DoubleSide,envMapIntensity:1.6}))):(M.dryC||(M.dryC=std('#fff',{roughness:1,map:X.towel('#ffd257','#e8402a'),normalMap:X.terryN,side:THREE.DoubleSide})));
    mesh(g,m,c.x,(c.y0+c.y1)/2+.2,-c.d+.02);const t=mesh(cyl(.13,.13,c.w+.5,14),M.wood,c.x,c.y1+.28,-c.d+.22);t.rotation.z=Math.PI/2;for(const q of[-1,1])mesh(rbox(.16,.6,.16,.05,2),pinM.red,c.x+q*1.05,c.y1+.2,-c.d+.32);if(!c.wet)for(let i=0;i<Math.floor(h/1.05);i++){const r=mesh(cyl(.055,.055,c.w-.3,8),M.rope,c.x,c.y0+.8+i*1.05,-c.d+.36);r.rotation.z=Math.PI/2}};lv.cloths.forEach(cl);
  // cuerdas
  for(const q of[-1,1])pole(q*8.6,WATER-1,98,29.4,.42);{const b=mesh(cyl(.26,.26,18.5,16),M.wood,0,22.2,-98);b.rotation.z=Math.PI/2}
  const rp=lv.ropes.map((r,i)=>{const g=grp(r.x,r.y,-r.d);dynamic.add(g);const L=[];for(let k=0;k<3;k++){const p=[];for(let j=0;j<=44;j++){const a=j*.62+k*TAU/3;p.push([Math.cos(a)*.085,-j/44*r.l,Math.sin(a)*.085])}L.push(tube(p,.085,130,6))}mesh(join(L),M.rope,0,0,0,g);mesh(new THREE.TorusGeometry(.34,.11,8,20),M.chrome,0,-.1,0,g);mesh(new THREE.SphereGeometry(.36,18,14).scale(1,.8,1),[M.tom,M.sun,M.pink][i],0,-r.l,0,g);return g});
  // raíles, perchas y topes
  for(const x of[-4.6,0,4.6]){const o=mesh(cyl(.12,.12,45,14),M.chrome,x,22.75,-138);o.rotation.x=Math.PI/2}for(const d of[116.5,137,159.5]){for(const q of[-1,1])pole(q*8.6,WATER-1,d,30.6,.4);const b=mesh(rbox(17.6,.5,.6,.15),M.white,0,23.25,-d)}
  const hs=new THREE.Shape();hs.moveTo(-1.35,-.1);hs.quadraticCurveTo(-1.45,.05,-1.25,.12);hs.quadraticCurveTo(-.3,.34,0,.42);hs.quadraticCurveTo(.3,.34,1.25,.12);hs.quadraticCurveTo(1.45,.05,1.35,-.1);hs.quadraticCurveTo(0,.16,-1.35,-.1);const hg=toCreasedNormals(new THREE.ExtrudeGeometry(hs,{depth:.16,bevelSize:.05,bevelThickness:.06,bevelSegments:3,curveSegments:10}).translate(0,0,-.08),.7),hb=mergeGeometries([cyl(.075,.075,2.5,10).rotateZ(Math.PI/2).translate(0,-.12,0)].map(flat)),hk=tube([[0,.4,0],[0,.9,0],[.12,1.15,0],[.32,1.4,0],[.2,1.78,0],[0,1.9,0],[-.2,1.75,0]],.06,30,8);
  const hn=lv.hangers.length,hi=[[hg,M.sun],[hb,M.tom],[hk,M.chrome]].map(([g,m])=>{const o=new THREE.InstancedMesh(g,m,hn);o.frustumCulled=false;o.castShadow=true;lv.root.add(o);return o});
  for(const b of lv.blocks){mesh(cyl(.34,.45,25,18),M.white,b.x,b.y-14.2,-b.d);const g=grp(b.x,b.y-.7,-b.d);mesh(rbox(2.5,2.3,1.1,.35,5),redPole(),0,0,0,g);mesh(rbox(2.7,.3,1.25,.12),M.white,0,-1.1,0,g)}
  // centrifugado
  const ex=(a0,a1,r0,r1)=>{const s=new THREE.Shape(),k=.022;s.absarc(0,0,r1-.12,a0+k,a1-k,false);s.absarc(0,0,r0+.12,a1-k*2.6,a0+k*2.6,true);return new THREE.ExtrudeGeometry(s,{depth:.8,bevelSize:.1,bevelThickness:.1,bevelSegments:3,curveSegments:12}).translate(0,0,-.9).rotateX(-Math.PI/2)};
  const dg=grp(0,18,-lv.disc.d);dynamic.add(dg);mesh(lathe([[0,0],[2.8,0],[2.95,-.1],[2.95,-.9],[0,-1]],48),M.sun,0,0,0,dg);const sec=Array.from({length:10},(_,i)=>{const m=std(i%2?'#fff3d8':'#5fc9b8',{roughness:.3,emissive:'#e8402a',emissiveIntensity:0}),o=mesh(ex(i/10*TAU,(i+1)/10*TAU,3,9),m,0,0,0,dg);dynamic.add(o);return o});
  mesh(lathe([[2.6,0],[2,1],[1.1,1.6],[1,22],[2.2,23.4]],36),M.wood,0,-6.8,-lv.disc.d);const db=grp(0,18.36,-lv.disc.d);dynamic.add(db);bar3(17.4,.25,db,0);mesh(lathe([[.8,0],[.85,.2],[.55,.5],[.5,1.4],[.7,1.6],[0,1.9]],30),M.blue,0,17.95,-lv.disc.d);
  goal(lv.fin.d,18,7.6);const fl=flagsOf(lv);
  return{draw(dt,t,b,cam,me){const T=W.T-b;{const c=-cam.position.z;wg.value=damp(wg.value,me.d>54&&c<56.5?0:1,me.d>54?16:9,dt)}dr.forEach((g,i)=>g.rotation.z=lv.drums[i].a-lv.drums[i].w*b);
    for(let i=0;i<bn;i++){const u=(t*(.5+(i%5)*.07)+i*.377)%1,p=lv.pipes.find(p=>p.kind===(i%4?2:1));const k=(i%4?1:.6)*Math.min(1,u*6,(1-u)*5)*(.14+(i%7)*.035);D.position.set(p.x+Math.sin(i*7.3+t*1.3)*.8*u,1+(i%3)*.35+u*u*3.2,-52.6+u*3.4);D.rotation.set(0,0,0);D.scale.setScalar(Math.max(0,k));D.updateMatrix();bi.setMatrixAt(i,D.matrix)}bi.instanceMatrix.needsUpdate=true;
    bs.forEach((g,i)=>g.position.set(lv.boxes[i].x,0,-lv.boxes[i].d));rp.forEach((g,i)=>g.rotation.x=ropeA(lv.ropes[i],T));
    lv.hangers.forEach((h,i)=>{const d=hangerD(h,T),k=Math.min(1,(d-h.d0)*1.5,(h.d0+h.len-d)*1.5);D.position.set(h.x,h.y,-d);D.rotation.set(Math.sin(t*2.4+i)*.05,0,0);D.scale.setScalar(Math.max(.001,k));D.updateMatrix();for(const m of hi)m.setMatrixAt(i,D.matrix)});for(const m of hi)m.instanceMatrix.needsUpdate=true;
    dg.rotation.y=lv.disc.a-lv.disc.w*b;db.rotation.y=lv.disc.ba-lv.disc.bar*b;sec.forEach((o,i)=>{const u=secU(i);o.position.y=u<1.9?-7*Math.min(1,u/.5)**2+(u>1.45?7*sstep(1.45,1.9,u):0):0;o.visible=!(u>.5&&u<1.45);const w=u>7.75?1:0;o.material.emissiveIntensity=w*(.45+.45*Math.sin(t*20))});wave(fl,t)}}}
};
const cR=new THREE.Color('#ff4a33'),cG=new THREE.Color('#54e08a'),cN=new THREE.Color('#fff1c4');
// la torre gira sobre sí misma y la vuelta de arriba puede tapar al jugador: lo fijo deja una ventana a su alrededor
function ventana(root){const m=new Map(),anda=o=>{if(dynamic.has(o))return;const a=o.material;if(o.isMesh&&!o.isInstancedMesh&&a.isMeshStandardMaterial&&!a.transparent&&a.userData.velo!=='p'){let c=m.get(a);if(!c){c=a.clone();if(!a.userData.velo){c.onBeforeCompile=a.onBeforeCompile;c.customProgramCacheKey=a.customProgramCacheKey}m.set(a,veil(c,'p'))}o.material=c}o.children.forEach(anda)};anda(root)}
let cur;const made={};
export function arena(id){const lv=LEVELS[id],fresh=!made[id];if(fresh){if(id!=='race'){lv.root=new THREE.Group();scene.add(lv.root);setRoot(lv.root)}const a=made[id]=BUILD[id](lv);lv.draw=a.draw;if(id==='torre')ventana(lv.root);if(id!=='race')bake(lv.root)}
  for(const k in made)if(k!=='race')LEVELS[k].root.visible=k===id;ambience(id);cur=id;return fresh}
race.draw=drawRace;
// pinza dorada que llevan los calcetines
export function goldPin(p){setRoot(scene);const g=pin(0,0,0,1.15,M.gold||(M.gold=std('#ffd21f',{metalness:.35,roughness:.2,emissive:'#ffa800',emissiveIntensity:.7})),1.5);dynamic.add(g);g.removeFromParent();p.add(g);g.position.set(0,1.86,-.05);g.rotation.set(0,0,.12);return g}
