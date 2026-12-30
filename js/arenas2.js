// El dibujo de la torre de lavadoras y del último aclarado.
import {THREE} from './geo.js';
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {W,WATER,TAU,rnd,clamp,lerp,sstep,balls as RB} from './map.js';
import {CD} from './kit.js';
import * as T1 from './torre.js';
import {R0,LW,R1,CN,FY,where} from './aro.js';
import * as X from './tex.js';
import {paint,veil} from './sock.js';
import {platform,mesh,grp,std,M,cyl,rbox,lathe,tube,AO,dynamic,pin,pole,spool,cloths,sudG,clothM} from './world.js';
import {bar3} from './arenas.js';
import {sfx} from './audio.js';
const D=new THREE.Object3D(),C=new THREE.Color(),damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-dt*k)),INK='#14206b';
const RY=[-Math.PI/2,Math.PI,Math.PI/2,0]; // hacia dónde mira cada pared de la torre

/* ═══ La torre de lavadoras ═══ */
export const jabG=(w,h,l)=>{const g=rbox(w,h,l,Math.min(.4,h*.42),6),p=g.attributes.position,a=[];for(let i=0;i<p.count;i++)a.push(.5+p.getX(i)/w*1.1,.5-p.getZ(i)/l*1.1);g.setAttribute('uv',new THREE.Float32BufferAttribute(a,2));return g};
export function torreB(lv){
  const {at,HW,Y,TOP}=T1,side=(t,q,u,v,y,p)=>{const[x,d]=at(t,q,u,v),g=grp(x,y,-d,p);g.rotation.y=RY[q];return g};
  // los tres cuerpos: lavadoras gigantes, una encima de otra
  const body=['#a9d8cd','#f7f1e4','#eebfcb'].map(c=>std(c,{roughness:.3})),spin=[];
  const cores=lv.solids.filter(s=>s.core);
  cores.forEach((s,i)=>{const w=s.hw*2,h=s.th;mesh(rbox(w,h,w,.5,5),body[i],0,s.y-h/2,-CD);
    const tile=X.tex(X.canvas(128,128,g=>{g.fillStyle='#fffaf0';g.fillRect(0,0,128,128);g.fillStyle=['#ffd7de','#cfe6ff','#ffe9b0'][i];g.fillRect(0,0,64,64);g.fillRect(64,64,64,64)}),{rep:[w/2.6,w/2.6]});
    const o=mesh(new THREE.PlaneGeometry(w-1.1,w-1.1),std('#fff',{map:tile,roughness:.5}),0,s.y+.012,-CD);o.rotation.x=-Math.PI/2;o.castShadow=false});
  const rubM=std('#8b93b8',{roughness:.7}),inM=std('#6f7fb4',{roughness:.7}),glassM=std('#bfe0ff',{transparent:true,opacity:.16,roughness:.03,metalness:.2,depthWrite:false,envMapIntensity:2.2});
  const hole=(t,q,u,y,r,k=0)=>{const g=side(t,q,u,HW-.02,y),R=(a,b,m,z)=>mesh(new THREE.TorusGeometry(r*a,r*b,14,48),m,0,0,z,g,false);R(1,.15,M.chrome,.05);R(.86,.08,rubM,.1);
    mesh(new THREE.CircleGeometry(r*.86,40),inM,0,0,-.02+.06,g,false);const c=grp(0,0,.12,g);c.scale.set(r*.19,r*.19,r*.06);dynamic.add(c);mesh(k?sudG:cloths,clothM,0,0,0,c,false);c.v=(k?.4:1.1)*(q%2?-1:1);spin.push(c);
    const gl=mesh(new THREE.SphereGeometry(r*1.14,28,10,0,TAU,0,.86).rotateX(Math.PI/2).translate(0,0,-r*.74),glassM,0,0,.12,g,false);gl.renderOrder=5;gl.scale.z=.8};
  const panel=(t,q,u,y,w)=>{const g=side(t,q,u,HW-.02,y);mesh(rbox(w,1,.24,.14,3),M.white,0,0,0,g);mesh(rbox(w*.28,.62,.1,.08,2),M.dark,-w*.28,0,.12,g,false);for(let i=0;i<3;i++)mesh(rbox(.34,.34,.12,.08,2),[M.tom,M.sun,M.mint][i],w*(-.02+i*.1),0,.14,g,false);
    const k=mesh(lathe([[0,.4],[.34,.4],[.42,.3],[.46,0]],28),M.chrome,w*.36,0,.1,g,false);k.rotation.x=Math.PI/2;for(let i=0;i<4;i++)mesh(rbox(w*.05,.09,.06,.03,1),M.led,w*(-.36+i*.055),0,.18,g,false)};
  for(const u of[7,16,25])hole(0,0,u,4.9,1.9,u===16?1:0);panel(0,1,8.4,6.6,5);panel(0,1,20.2,6.7,5);for(const u of[8,24])hole(0,2,u,6.9,.62,1);panel(0,2,16,7.1,3.4);
  for(const u of[6.2,15.6])hole(1,0,u,13,1.7,u<9?1:0);panel(1,1,5.6,14.6,4.6);hole(1,1,15.4,14.1,1.15);panel(1,3,11,16.2-.9,.1+2.6);
  hole(2,0,6.2,20.6,1.05);panel(2,1,6,21.4,3);for(const q of[1,3])hole(2,q,q>1?2.6:9.3,18.2,.7,1);
  // cornisas entre cuerpos
  cores.forEach((s,i)=>{if(i<2)for(let q=0;q<4;q++){const g=side(i,q,[16,11][i],HW-.02,s.y-.42);mesh(rbox(s.hw*2+.5,.3,.3,.12,3),[M.blue,M.tom][i],0,0,0,g)}});

  // caminos de toallas, con escuadras a la pared y carretes hasta el agua
  for(const s of lv.solids){if(s.core||s.k!=='b'||s.belt||s.soapy||s.pop||s.lift)continue;platform(s);if(s.t===undefined||s===T1.crown||s.sponge)continue;
    if(s.t===0){const[x,d]=[s.x,s.d];if(!(s.u0>8&&s.q===1&&s.u1<15))spool(x,d,s.y-s.th-WATER+1.7,.8)}
    else{const g=side(s.t,s.q,(s.u0+s.u1)/2,0,s.y-s.th-.05),l=HW+.5-Math.max(s.v0,-1.6);mesh(rbox(.42,.42,l,.12,2),M.steel,0,-.18,-l/2+(Math.min(1.6,-s.v0)),g)}}
  for(const[x,d]of[[-20,CD-29],[-15.6,CD-29],[-20,CD-21],[-15.6,CD-21]])spool(x,d,WATER*-1+.1,.8);

  // cajones del detergente
  const lampM=[],dw=T1.drawers.map((s,i)=>{const w=side(s.t,s.q,s.u,HW-.02,s.y+.78);mesh(rbox(2.9,1.6,.3,.16,3),M.white,0,0,-.02,w);mesh(rbox(2.55,1.28,.1,.06,2),M.dark,0,0,.14,w,false);
    const lm=std('#ffe9b0',{emissive:'#ff3a1e',emissiveIntensity:0,roughness:.3});lampM.push(lm);const b=mesh(new THREE.SphereGeometry(.2,16,12),lm,0,1.02,.12,w,false);dynamic.add(b);
    const g=side(s.t,s.q,s.u,HW,s.y+.72);dynamic.add(g);const col=[M.blue,M.tom,M.sun][i%3];mesh(rbox(2.4,1.12,.32,.14,4),col,0,0,.02,g);mesh(rbox(2.2,.16,3.4,.05,2),M.white,0,-.42,-1.8,g);for(const q of[-1,1])mesh(rbox(.14,.8,3.4,.05,2),M.white,q*1.05,-.12,-1.8,g);mesh(rbox(1.2,.2,.26,.1,3),M.white,0,.12,.26,g);
    mesh(new THREE.SphereGeometry(1,20,10,0,TAU,0,Math.PI/2).scale(.95,.36,1.45),std(['#e9f3ff','#ffe3ec','#e6fbef'][i%3],{roughness:.95}),0,-.3,-1.75,g);return{s,g,lm,p:0}});

  // cintas transportadoras
  const bt=X.canvas(128,128,g=>{g.fillStyle='#343a66';g.fillRect(0,0,128,128);g.fillStyle='#2b3058';g.fillRect(0,0,128,10);g.fillRect(0,64,128,10);g.strokeStyle='#ffd23f';g.lineWidth=15;g.lineJoin='round';g.lineCap='round';g.beginPath();g.moveTo(44,30);g.lineTo(84,64);g.lineTo(44,98);g.stroke()});
  const bl=T1.belts.map(s=>{const g=grp(s.x,s.y,-s.d),L=s.hd*2,t=X.tex(bt,{rep:[2.3,L/2.05]});mesh(rbox(4.2,.7,L,.2,3),M.white,0,-.5,0,g);const o=mesh(new THREE.PlaneGeometry(4.5,L-.35),std('#fff',{map:t,roughness:.75}),0,.012,0,g);o.rotation.x=-Math.PI/2;o.castShadow=false;dynamic.add(o);
    for(const q of[-1,1]){const r=mesh(cyl(.4,.4,L-.35,22),M.rubber,q*2.12,-.4,0,g);r.rotation.x=Math.PI/2;for(const e of[-1,1]){const c=mesh(cyl(.46,.46,.2,22),M.sun,q*2.12,-.4,e*(L/2-.06),g);c.rotation.x=Math.PI/2}}
    if(s.t===0)spool(s.x,s.d,s.y-.9-WATER+1.7,.8);else{const b=side(s.t,s.q,(s.u0+s.u1)/2,0,s.y-1);mesh(rbox(.42,.42,4,.12,2),M.steel,0,-.1,-.6,b)}return{s,t}});

  // ovillos
  const bs=T1.balls.map(b=>{const o=mesh(RB[0].m.geometry,RB[0].m.material);dynamic.add(o);const a=AO(0,0,0,2.8);dynamic.add(a);return{b,o,a,r:0}});
  // jabones, ascensores y baldosas
  const sg=(w,h,l)=>{const g=rbox(w,h,l,Math.min(.4,h*.42),6),p=g.attributes.position,a=[];for(let i=0;i<p.count;i++)a.push(.5+p.getX(i)/w*1.1,.5-p.getZ(i)/l*1.1);g.setAttribute('uv',new THREE.Float32BufferAttribute(a,2));return g},soapM=['#ff9fc4','#93ead6','#ffbe6b','#b9acff'].map(c=>std(c,{roughness:.24,normalMap:X.soapN,normalScale:new THREE.Vector2(1.5,1.5)}));
  const so=T1.soaps.map((s,i)=>{for(const z of[-.6,.6]){const r=mesh(cyl(.11,.11,8.4,12),M.chrome,s.x0+.9,s.y-1.15,-s.d+z);r.rotation.z=Math.PI/2}const e=mesh(cyl(.2,.26,s.y-1-7.9,14),M.chrome,s.x0-3,(s.y-1+7.9)/2,-s.d);mesh(rbox(.5,.4,1.8,.12,2),M.white,s.x0-3.1,s.y-1.12,-s.d);
    const g=grp(s.x,s.y,-s.d);dynamic.add(g);mesh(sg(s.hw*2,.82,s.hd*2),soapM[i],0,-.41,0,g);mesh(rbox(s.hw*2+.25,.2,s.hd*2+.2,.08,2),M.white,0,-.9,0,g);return{s,g}});
  const li=T1.lifts.map((s,i)=>{const g=grp(s.x,s.y,-s.d);dynamic.add(g);mesh(sg(s.hw*2,.8,s.hd*2),soapM[i?1:0],0,-.4,0,g);mesh(cyl(.7,.9,.3,28),M.white,0,-.9,0,g);mesh(cyl(.32,.32,3.2,20),M.chrome,0,-2.5,0,g);mesh(cyl(.55,.62,1.6,24),M.steel,s.x,15.94+.8,-s.d);return{s,g}});
  const pg=mergeGeometries([paint(rbox(2.08,.6,2.2,.24,4).translate(0,-.3,0),'#ffffff'),paint(new THREE.SphereGeometry(.8,18,8,0,TAU,0,Math.PI/2).scale(1,.1,1).translate(0,-.03,0),'#ffffff')]);
  const po=T1.pops.map(s=>{const m=veil(new THREE.MeshPhysicalMaterial({color:s.j?'#37c0a6':'#5b7cf5',vertexColors:true,roughness:.16,clearcoat:1,clearcoatRoughness:.1})),g=grp(s.x,s.y,-s.d);dynamic.add(g);mesh(pg,m,0,0,0,g);mesh(cyl(.16,.2,1.6,12),M.chrome,0,-1.4,0,g);return{s,g,m,c:m.color.clone(),y:0}});
  // botones con barra
  const ds=T1.discs.map((s,i)=>{const g=grp(s.x,s.y,-s.d),r=s.r,c=std(i?'#5fc9b8':'#ff9d2e',{roughness:.2});dynamic.add(g);mesh(lathe([[0,-.1],[r*.55,-.1],[r*.64,-.05],[r-.55,0],[r-.25,.03],[r-.08,-.04],[r,-.22],[r-.05,-.5],[r-.5,-.85],[0,-.9]],64),c,0,0,0,g);for(let k=0;k<4;k++){const a=k*TAU/4,q=mesh(new THREE.CircleGeometry(.28,20),M.rubber,Math.cos(a)*1.15,-.085,Math.sin(a)*1.15,g,false);q.rotation.x=-Math.PI/2}
    mesh(cyl(.5,.7,s.y-.8-7.9,24),M.wood,s.x,(s.y-.8+7.9)/2,-s.d);const b=grp(s.x,s.y+.36,-s.d);dynamic.add(b);bar3(5.6,.2,b,0);mesh(lathe([[.5,-.3],[.54,-.18],[.36,0],[.34,.5],[.44,.62],[0,.8]],24),M.blue,0,0,0,b);return{s,g,b}});
  // ventiladores de la pared y su aire
  const bs2=new THREE.Shape();bs2.moveTo(0,.12);bs2.bezierCurveTo(.5,.3,.62,.9,.22,1.12);bs2.bezierCurveTo(-.14,1.2,-.3,.6,0,.12);const bg=new THREE.ExtrudeGeometry(bs2,{depth:.05,bevelSize:.02,bevelThickness:.02,bevelSegments:2}).rotateY(.45);
  const fans=[5.3,12.6].map((u,k)=>{const g=side(1,2,u,HW-.02,k?15:14.5);mesh(lathe([[1.38,0],[1.5,.1],[1.5,.5],[1.36,.56],[1.3,.4]],40),M.tom,0,0,0,g).rotation.x=Math.PI/2;const b=mesh(new THREE.CircleGeometry(1.36,36),M.dark,0,0,.04,g,false);for(const r of[1.02,.62])mesh(new THREE.TorusGeometry(r,.03,6,32),M.chrome,0,0,.52,g,false);for(let i=0;i<8;i++){const o=mesh(rbox(.05,1.3,.04,.02,1),M.chrome,Math.cos(i/8*TAU+Math.PI/2)*.68,Math.sin(i/8*TAU+Math.PI/2)*.68,.52,g,false);o.rotation.z=i/8*TAU}
    const r=grp(0,0,.22,g);dynamic.add(r);for(let i=0;i<4;i++)mesh(bg,M.sun,0,0,0,r,false).rotation.z=i*TAU/4;mesh(new THREE.SphereGeometry(.22,14,10),M.white,0,0,.08,r,false);r.v=2;return r});
  const st=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6).scale(1.1,.035,.035),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthWrite:false}),22);st.frustumCulled=false;lv.root.add(st);const sl=Array.from({length:22},()=>({x:rnd(8.8,16),y:rnd(12.9,15.6),d:rnd(CD-8,CD+8),v:rnd(9,14)}));

  // la cima
  {const g=pin(0,TOP-.05,CD,4.6,M.gold||(M.gold=std('#ffd21f',{metalness:.35,roughness:.2,emissive:'#ffa800',emissiveIntensity:.35})),1.3);dynamic.add(g);AO(0,TOP,CD,3);
   for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){pole(a*3.2,TOP,CD+b*3.2,2.6,.13);}}
  const flag=new THREE.PlaneGeometry(1.7,1,10,1).translate(.85,0,0);{const p=flag.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)*(1-p.getX(i)/2))}
  const fl=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b],k)=>{const o=mesh(flag.clone(),veil(std(k%2?'#2447e0':'#e8402a',{side:THREE.DoubleSide,roughness:.8})),a*3.2,TOP+2,-(CD+b*3.2));dynamic.add(o);return{o,k,x0:flag.attributes.position.array.slice()}});
  return{draw(dt,t,b,cam,me){const T=W.T-b;
    for(const c of spin)c.rotation.z+=dt*c.v*(W.spin?4:1);
    for(const q of dw){const e=T1.drawerAt(q.s,T),[x,d]=at(q.s.t,q.s.q,q.s.u,HW-.12-3*e);q.g.position.x=x;q.g.position.z=-d;const w=e>.02&&e<.2?1:e>.2?.7:0;q.lm.emissiveIntensity=w*(1.6+Math.sin(t*34));if(q.p<.5&&e>=.5){const v=clamp(1-Math.hypot(x-me.x,d-me.d,(q.s.y-me.y)*2)/13,0,1);if(v>0)sfx('thump',v*.6)}q.p=e}
    for(const{s,t:m}of bl)m.offset.x=-(s.belt*T/2)%1;
    for(const q of bs){const o=T1.ballAt(q.b,T);q.o.visible=q.a.visible=o.on;if(!o.on)continue;const[x,d]=at(0,3,o.u,o.v),k=clamp(Math.min((26.5-o.u)/1.2,1),.05,1);q.o.position.set(x,o.y,-d);q.o.rotation.set(0,0,-(o.u)/1.12);q.o.scale.setScalar(k*.94);const f=o.u<0?-9:o.u<2.3?6:o.u<7.2?6.4:o.u<12?6.8:o.u<16.8?7.2:o.u<21.6?7.6:8;q.a.position.set(x,f+.03,-d);q.a.visible=f>0;q.a.scale.setScalar(1.15-(o.y-f)*.2)}
    for(const{s,g}of so){g.position.x=s.x0+s.a*Math.sin(T*s.w+s.ph);g.rotation.z=-Math.cos(T*s.w+s.ph)*.02}
    for(const{s,g}of li)g.position.y=s.y;
    for(const q of po){const k=T1.popAt(q.s,T);q.y=damp(q.y,k===2?1:0,k===2?16:13,dt);q.g.visible=q.y<.97;q.g.scale.setScalar(1-q.y*.75);q.g.position.y=q.s.y-q.y*1.6-(k===1?.05+Math.sin(t*50)*.025:0);q.m.color.copy(q.c);if(k)q.m.color.lerp(C.set('#ff8f7d'),k===1?.55+.35*Math.sin(t*26):.8)}
    for(const{s,g,b:h}of ds){g.rotation.y=s.w*T;h.rotation.y=s.ba0+s.bar*T}
    const w=T1.gustAt(T);for(const r of fans){r.v=damp(r.v,w>0?30:2,5,dt);r.rotation.z+=dt*r.v}
    st.material.opacity=damp(st.material.opacity,w*.75,8,dt);st.visible=st.material.opacity>.02&&Math.abs(me.y-13)<9;if(st.visible){sl.forEach((s,i)=>{s.x+=s.v*dt;if(s.x>16){s.x=8.8;s.y=rnd(12.9,15.6);s.d=rnd(CD-8,CD+8)}D.position.set(s.x,s.y,-s.d);D.rotation.set(0,0,0);D.scale.setScalar(Math.min(1,(s.x-8.7),(16.1-s.x)*.8));D.updateMatrix();st.setMatrixAt(i,D.matrix)});st.instanceMatrix.needsUpdate=true}
    for(const{o,k,x0}of fl){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(x0[i*3]*4.2-t*7+k)*.16*x0[i*3]);p.needsUpdate=true}}}}

/* ═══ El último aclarado ═══ */
export function aroB(lv){
  const pal=['#ff7f9f','#ffc23a','#4cc7ae'],pale=['#ffd9e2','#ffefc0','#c9f3e8'],col=pal.map(c=>new THREE.Color(c)),lo=pale.map(c=>new THREE.Color(c)),wh=new THREE.Color('#ffffff'),hot=new THREE.Color('#ff5a3c');
  const mat=veil(new THREE.MeshPhysicalMaterial({color:'#fff',vertexColors:true,roughness:.18,clearcoat:1,clearcoatRoughness:.1,envMapIntensity:1.3}));
  // una malla por carril, con la forma de su trozo de anillo
  const IM=CN.map((n,l)=>{const r0=R0+LW*l,r1=r0+LW,a=TAU/n,k=.13,s=new THREE.Shape(),i0=r0+k,i1=r1-k;s.absarc(0,0,i1,k/i1,a-k/i1,false);s.absarc(0,0,i0,a-k/i0,k/i0,true);const g=toCreasedNormals(new THREE.ExtrudeGeometry(s,{depth:.34,bevelSize:.09,bevelThickness:.1,bevelSegments:3,curveSegments:5}),.6).rotateX(-Math.PI/2).translate(0,-.44,0);
    const dot=new THREE.SphereGeometry(.42,16,6,0,TAU,0,Math.PI/2).scale(1,.12,1).translate(Math.cos(a/2)*(r0+r1)/2,-.01,-Math.sin(a/2)*(r0+r1)/2);
    const m=new THREE.InstancedMesh(mergeGeometries([paint(g,'#ffffff'),paint(dot,'#ffffff')]),mat,n*3);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.L=lv.hexs.filter(h=>h.l===l);lv.root.add(m);return m});
  // agitador central con un brazo por piso
  mesh(lathe([[2.6,-8],[2.4,-5],[1.5,-3.6],[1.25,-2.4],[1.2,12.2],[1.5,12.6],[1.35,13.6],[.7,14.6],[0,14.8]],48),M.white,0,0,-CD);
  for(const y of FY){mesh(lathe([[1.24,0],[1.75,.08],[1.75,.62],[1.24,.7]],40),M.blue,0,y+.02,-CD);mesh(lathe([[1.22,0],[1.42,.05],[1.42,.35],[1.22,.4]],40),M.sun,0,y-2.2,-CD)}
  const arms=FY.map((y,f)=>{const g=grp(0,y+.38,-CD);dynamic.add(g);const o=bar3(R1-1.2,.25,g,0);g.children.forEach(c=>c.position.x+=(R1+1.2)/2);g.s=1;return g});
  // aro de fuera: solo decorado, no se pisa
  return{draw(dt,t,b,cam,me){const cx=cam.position.x-me.x,cd=-cam.position.z-me.d,cl=cx*cx+cd*cd||1;
    for(const m of IM){m.L.forEach((h,i)=>{const an=h.j/h.n*TAU+lv.a[h.f]-lv.v[h.f]*b;let see=1;if(h.y>me.y+1.6){const[x,d]=where(h),u=clamp(((x-me.x)*cx+(d-me.d)*cd)/cl,0,1);see=sstep(3.6,5.8,Math.hypot(x-me.x-cx*u,d-me.d-cd*u))}h.see=damp(h.see??1,see,9,dt);
      h.g=h.off?Math.min(1,(h.g||0)+dt*5):0;const hs=h.t>0&&!h.off;D.position.set(0,h.y-(h.g*h.g)*3.4-(hs?.06+Math.sin(t*48+i)*.03:0),-CD);D.rotation.set(0,an,0);const k=h.see*(1-h.g);D.scale.set(h.see>.98&&!h.off?1:h.see,Math.max(.001,k),h.see>.98&&!h.off?1:h.see);if(h.g>=1||h.see<.03)D.scale.setScalar(0);D.updateMatrix();m.setMatrixAt(i,D.matrix);
      C.copy(h.hp>1?col[h.f]:lo[h.f]);if(h.hp>1)C.multiplyScalar(.9+.1*((h.j+h.l)%2));if(hs||h.off)C.lerp(hot,.55+.3*Math.sin(t*30));m.setColorAt(i,C)});m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
    arms.forEach((g,f)=>{g.rotation.y=lv.b[f]-lv.bv[f]*b;g.s=damp(g.s,FY[f]>me.y+1.8?0:1,9,dt);g.visible=g.s>.05;g.scale.set(1,g.s,g.s)})}}}
