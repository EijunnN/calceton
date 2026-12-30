// El dibujo de la cascada, la tabla voladora, el armario y el parkour.
import {THREE} from './geo.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {W,WATER,TAU,rnd,clamp,lerp} from './map.js';
import {ropeA} from './sim.js';
import {sx,sy,ppAt,mazA,pushAt,rollAt} from './piezas.js';
import {AF,AH} from './mapas.js';
import * as X from './tex.js';
import {paint,veil} from './sock.js';
import {platform,mesh,grp,std,M,cyl,rbox,lathe,tube,AO,dynamic,pin,pinM,pole,spool,washer,TOUCH} from './world.js';
import {bar3,goal,flagsOf,wave} from './arenas.js';
import {jabG} from './arenas2.js';
const C=new THREE.Color(),D=new THREE.Object3D(),damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-dt*k));
const memo={},una=(k,f)=>memo[k]||(memo[k]=f());
const jabM=i=>una('j'+i,()=>std(['#ff9fc4','#93ead6','#ffbe6b','#b9acff'][i],{roughness:.24,normalMap:X.soapN,normalScale:new THREE.Vector2(1.5,1.5)}));
const reglaM=()=>una('r',()=>veil(std('#fff',{map:X.rulerT,roughness:.45})));
const boton=(r,c,p)=>{mesh(lathe([[0,-.09],[r*.55,-.09],[r*.66,-.04],[r*.84,0],[r*.94,-.05],[r,-.2],[r*.96,-.42],[r*.8,-.6],[0,-.62]],48),std(c,{roughness:.2}),0,0,0,p);const e=r*.24;for(let k=0;k<4;k++){const a=k*TAU/4+.78,q=mesh(new THREE.CircleGeometry(r*.1,18),M.rubber,Math.cos(a)*e,-.075,Math.sin(a)*e,p,false);q.rotation.x=-Math.PI/2}};
// lo que queda entre la cámara y el jugador se vuelve una trama que deja ver
const tras=(gs,min)=>{const u={value:1},m=new Map();for(const g of gs)g.traverse(o=>{if(!o.isMesh)return;let c=m.get(o.material);if(!c){c=veil(o.material.clone(),'g',u);m.set(o.material,c)}o.material=c});return(si,dt)=>{u.value=damp(u.value,si?min:1,si?14:9,dt)}};
// dibuja las piezas comunes y devuelve cómo moverlas
function piezas(lv,sup){const mv=[],BC=['#ff9d2e','#5fc9b8','#f58ab0','#5b7cf5'];let n=0;
  lv.solids.forEach((s,i)=>{if(s.cuerpo!==undefined)return;n++;
    if(s.k==='d'){const g=grp(s.x,s.y,-s.d);dynamic.add(g);boton(s.r,BC[n%4],g);sup?.(s);let h=null;if(s.bar){h=grp(s.x,s.y+.36,-s.d);dynamic.add(h);bar3(s.r*1.94,.2,h,0);mesh(lathe([[.5,-.3],[.54,-.18],[.36,0],[.34,.5],[.44,.62],[0,.8]],24),M.blue,0,0,0,h)}mv.push((T)=>{g.rotation.y=s.w*T;if(h)h.rotation.y=s.ba0+s.bar*T});return}
    if(s.jab){const g=grp(s.x,s.y,-s.d);mesh(jabG(s.hw*2,s.th,s.hd*2),jabM(n%4),0,-s.th/2,0,g);sup?.(s);if(s.mx||s.my){dynamic.add(g);mv.push(T=>{g.position.x=sx(s,T);g.position.y=sy(s,T);if(s.mx)g.rotation.z=-Math.cos(T*s.mx[1]+s.ph)*.025*Math.sign(s.mx[1])})}return}
    if(s.pp){const m=veil(new THREE.MeshPhysicalMaterial({color:n%2?'#37c0a6':'#5b7cf5',roughness:.16,clearcoat:1,clearcoatRoughness:.1})),c=m.color.clone(),g=grp(s.x,s.y,-s.d);dynamic.add(g);mesh(rbox(s.hw*2,.6,s.hd*2,.24,4),m,0,-.3,0,g);const o=mesh(new THREE.SphereGeometry(s.hw*.62,18,8,0,TAU,0,Math.PI/2).scale(1,.1,1),m,0,-.02,0,g);let y=0;sup?.(s);
      mv.push((T,dt,t)=>{const k=ppAt(s,T);y=damp(y,k===2?1:0,k===2?16:13,dt);g.visible=y<.97;g.scale.setScalar(1-y*.75);g.position.y=s.y-y*1.8-(k===1?.05+Math.sin(t*50)*.025:0);m.color.copy(c);if(k)m.color.lerp(C.set('#ff8f7d'),k===1?.55+.35*Math.sin(t*26):.8)});return}
    if(s.bot){const g=grp(s.x,s.y,-s.d);boton(s.hw*1.12,BC[n%4],g);sup?.(s);return}
    if(s.rolls){const g=grp(s.x,s.y-s.rd,-s.d);dynamic.add(g);const o=cyl(1.96,1.96,s.hw*2-.5,TOUCH?28:44),u=o.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,u.getX(k)*6,u.getY(k)*4);o.rotateZ(Math.PI/2);mesh(o,una('rod',()=>std('#fff',{roughness:.6,map:X.tex(X.canvas(64,64,g=>{g.fillStyle='#ffc21a';g.fillRect(0,0,64,64);g.fillStyle='#f3a712';g.fillRect(0,0,20,64);g.fillStyle='#fff3c4';g.fillRect(20,0,5,64)}))})),0,0,0,g);for(const q of[-1,1]){const l=mesh(cyl(2.02,2.02,.34,40),M.tom,q*(s.hw-.17),0,0,g);l.rotation.z=Math.PI/2;for(let k=0;k<5;k++){const a=k/5*TAU,b=mesh(cyl(.24,.24,.1,14),M.white,q*(s.hw+.02),Math.cos(a)*1.25,Math.sin(a)*1.25,g);b.rotation.z=Math.PI/2}mesh(rbox(.5,s.y+3.6,.9,.15,2),M.white,s.x+q*(s.hw+.32),(s.y-s.rd-6)/2+.2,-s.d)}mv.push(T=>g.rotation.x=-s.vd*T/s.rd);return}
    if(s.tw===0&&!s.sponge){const L=Math.max(s.hw,s.hd)*2,w=Math.min(s.hw,s.hd)*2,g=rbox(w,s.th,L,.07,2),p=g.attributes.position,a=[];for(let k=0;k<p.count;k++)a.push(.5+p.getX(k)/w,.5-p.getZ(k)/L);g.setAttribute('uv',new THREE.Float32BufferAttribute(a,2));if(s.hw>s.hd)g.rotateY(Math.PI/2);mesh(g,reglaM(),s.x,s.y-s.th/2,-s.d);sup?.(s);return}
    if(s.hw<2)s.one=1;platform(s);sup?.(s)});
  // mazos: de madera, con aro rojo
  for(const m of lv.maz){const g=grp(m.x,m.y,-m.d);dynamic.add(g);mesh(cyl(.13,.13,m.l,12),M.wood,0,-m.l/2,0,g);const h=mesh(cyl(m.r*.92,m.r*.92,m.r*2,28),M.wood,0,-m.l,0,g);h.rotation.z=Math.PI/2;for(const q of[-1,1]){const o=mesh(cyl(m.r,m.r,.42,28),M.tom,q*m.r*.86,-m.l,0,g);o.rotation.z=Math.PI/2;const w=mesh(cyl(m.r*.74,m.r*.74,.12,28),M.white,q*(m.r*.86+.2),-m.l,0,g);w.rotation.z=Math.PI/2}const k=mesh(cyl(.34,.34,.7,18),M.chrome,0,0,0,g);k.rotation.x=Math.PI/2;const gh=tras([g],.3);mv.push((T,dt,t,me)=>{g.rotation.z=mazA(m,T);gh(m.d<me.d-.8&&m.d>me.d-12,dt)})}
  // émbolos: desatascadores que salen de la pared
  for(const p of lv.push){const y=p.y+.95,g=grp(p.s*p.w,y,-p.d);dynamic.add(g);g.rotation.z=p.s*Math.PI/2;mesh(lathe([[.2,1.5],[.5,1.25],[1,.75],[1.18,.2],[1.2,0],[1.05,0],[.9,.35],[0,.7]],32),M.tom,0,0,0,g);mesh(cyl(.17,.17,8.4,14),M.wood,0,5.5,0,g);
    const b=mesh(rbox(1.5,2.9,3,.3,4),M.white,p.s*(p.w+1.35),y-.1,-p.d);const r=mesh(new THREE.TorusGeometry(1.02,.16,10,32),M.blue,p.s*(p.w+.58),y,-p.d);r.rotation.y=Math.PI/2;mesh(cyl(.5,.62,y+6,18),M.steel,p.s*(p.w+1.35),(y-7.4)/2,-p.d);const lm=std('#ffe9b0',{emissive:'#ff3a1e',emissiveIntensity:0,roughness:.3});dynamic.add(mesh(new THREE.SphereGeometry(.24,16,12),lm,p.s*(p.w+1.1),y+1.55,-p.d,undefined,false));
    mv.push((T,dt,t)=>{const e=pushAt(p,T);g.position.x=p.s*(p.w-p.l*e);lm.emissiveIntensity=e>.05&&e<.3?1.6+Math.sin(t*34):e>.3?.7:0})}
  // carretes que bajan rodando
  for(const r of lv.roll){const g=grp(0,0,0);dynamic.add(g);const t=X.threadN.clone();t.repeat.set(1,14);const a=mesh(cyl(r.r*.86,r.r*.86,r.hw*2-.5,28),std(['#e8402a','#2447e0','#2fae9a','#e8402a'][r.i%4],{normalMap:t,normalScale:new THREE.Vector2(1.2,1.2),roughness:.55}),0,0,0,g);a.rotation.z=Math.PI/2;for(const q of[-1,1]){const o=mesh(cyl(r.r,r.r,.3,32),M.wood,q*(r.hw-.15),0,0,g);o.rotation.z=Math.PI/2;for(let k=0;k<4;k++){const an=k*TAU/4,c=mesh(cyl(.11,.11,.06,12),M.tom,q*(r.hw+.01),Math.cos(an)*.42,Math.sin(an)*.42,g);c.rotation.z=Math.PI/2}}const ao=AO(0,0,0,r.hw*2.2,2.6,Math.atan(.3));dynamic.add(ao);
    mv.push(T=>{const q=rollAt(r,T);g.visible=ao.visible=q.on;if(!q.on)return;const y=r.gy(q.d),k=clamp(Math.min((r.d1-q.d)/1.2,(q.d-r.d0)/1.2),.05,1);g.position.set(q.x,y+r.r*k+.05,-q.d);g.scale.setScalar(k);g.rotation.x=(r.d1-q.d)/r.r;ao.position.set(q.x,y+.05,-q.d)})}
  // cuerdas y telas
  for(const [i,r] of lv.ropes.entries()){const g=grp(r.x,r.y,-r.d);dynamic.add(g);const L=[];for(let k=0;k<3;k++){const p=[];for(let j=0;j<=44;j++){const a=j*.62+k*TAU/3;p.push([Math.cos(a)*.085,-j/44*r.l,Math.sin(a)*.085])}L.push(tube(p,.085,TOUCH?80:130,6))}mesh(mergeGeometries(L),M.rope,0,0,0,g);mesh(new THREE.SphereGeometry(.36,18,14).scale(1,.8,1),M.tom,0,-r.l,0,g);for(const q of[-1,1])pole(q*5,WATER-1,r.d,r.y-WATER+1.4,.36);const b=mesh(cyl(.24,.24,11,16),M.wood,0,r.y+.15,-r.d);b.rotation.z=Math.PI/2;mv.push(T=>g.rotation.x=ropeA(r,T))}
  for(const c of lv.cloths){const h=c.y1-c.y0,g=new THREE.PlaneGeometry(c.w,h+.5,14,26),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,.16+.09*Math.sin(x*4.2+y*.5)+.05*Math.sin(y*1.9+x));u.setXY(i,u.getX(i),u.getY(i)*h/8)}g.computeVertexNormals();mesh(g,una('tela',()=>std('#fff',{roughness:1,map:X.towel('#ffd257','#e8402a'),normalMap:X.terryN,side:THREE.DoubleSide})),c.x,(c.y0+c.y1)/2+.2,-c.d+.02);const t=mesh(cyl(.13,.13,c.w+.5,14),M.wood,c.x,c.y1+.28,-c.d+.22);t.rotation.z=Math.PI/2;for(let i=0;i<Math.floor(h/1.05);i++){const r=mesh(cyl(.055,.055,c.w-.3,8),M.rope,c.x,c.y0+.8+i*1.05,-c.d+.36);r.rotation.z=Math.PI/2}}
  return(T,dt,t,me)=>{for(const f of mv)f(T,dt,t,me)}}
const portico=(m,w,b=.3)=>{for(const q of[-1,1])pole(q*w,WATER-1,m.d,m.y-WATER+1.6,b);const o=mesh(cyl(.26,.26,w*2+.6,16),M.wood,0,m.y+.1,-m.d);o.rotation.z=Math.PI/2};
const pata=s=>{const r=s.k==='d'?s.r:Math.min(s.hw,s.hd);mesh(cyl(Math.min(.34,r*.3),Math.min(.5,r*.42),s.y+6.4,16),M.white,s.x0??s.x,(s.y-.5-7.1)/2,-s.d);mesh(cyl(r*.55,r*.3,.4,20),M.sun,s.x0??s.x,s.y-(s.th||.7)-.25,-s.d)};

/* ═══ Cascada arriba ═══ */
export function rampaB(lv){
  const mv=piezas(lv,s=>{if(s.k==='d'||s.hw<2)pata(s);else if(!s.rolls&&!s.sl&&s.hw>5)for(const q of[-1,1])spool(q*(s.hw-1.8),s.d,s.y+3.4,.9)});for(const m of lv.maz)portico(m,8);
  // chorros de agua a los lados de cada cuesta
  const tx=X.canvas(128,256,g=>{g.fillStyle='#4fb4f0';g.fillRect(0,0,128,256);for(let i=0;i<70;i++){const x=rnd(128),y=rnd(256),h=rnd(26,90),w=rnd(2,8);g.fillStyle=i%3?'rgba(255,255,255,.75)':'rgba(28,110,220,.55)';for(const o of[-256,0,256]){g.beginPath();g.roundRect(x,y+o,w,h,4);g.fill()}}}),T=X.tex(tx,{rep:[1,1]}),wm=std('#fff',{map:T,roughness:.12,envMapIntensity:1.4});
  const P=[[14,0],[40,5.2],[46,5.2],[62,7.4],[67,7.6],[94,14.8],[100,14.8],[123,15.8],[130,16],[160,25],[163,25]];
  for(const q of[-1,1]){const pos=[],uv=[],ix=[];let l=0;P.forEach(([d,y],i)=>{if(i)l+=Math.hypot(d-P[i-1][0],y-P[i-1][1]);const a=q*10.9,b=q*13.3;pos.push(a,y-.55,-d,b,y-.55,-d);uv.push(0,l/7,1,l/7);if(i){const k=i*2;q>0?ix.push(k-2,k-1,k,k-1,k+1,k):ix.push(k-2,k,k-1,k-1,k,k+1)}});pos.push(q*10.9,-7,-13.4,q*13.3,-7,-13.4);uv.push(0,-1,1,-1);{const k=P.length*2;q>0?ix.push(k,k+1,0,k+1,1,0):ix.push(k,0,k+1,k+1,0,1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const o=mesh(g,wm);o.castShadow=false;dynamic.add(o);
    for(let i=1;i<P.length;i++){const[a,b]=[P[i-1],P[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),r=Math.atan2(b[1]-a[1],b[0]-a[0]);for(const x of[10.75,13.45]){const e=mesh(rbox(.42,.9,L+.3,.18,3),x<12?M.white:M.blue,q*x,(a[1]+b[1])/2-.45,-(a[0]+b[0])/2);e.rotation.x=r}const u=mesh(rbox(2.5,.3,L,.1,2),M.steel,q*12.1,(a[1]+b[1])/2-.95,-(a[0]+b[0])/2);u.rotation.x=r}
    for(const[d,y]of P)if(d>14)mesh(cyl(.45,.6,y+6,16),M.white,q*12.1,(y-1.2-7)/2,-d);
    const f=grp(q*12.1,26.6,-166);mesh(rbox(3.6,3.4,4,.5,4),M.tom,0,0,0,f);const c=mesh(lathe([[1,0],[1.25,.1],[1.25,.9],[1,1]],30),M.chrome,0,-.7,2,f);c.rotation.x=Math.PI/2}
  goal(lv.fin.d,25,8.4);const fl=flagsOf(lv);
  return{draw(dt,t,b,cam,me){const Q=W.T-b;mv(Q,dt,t,me);T.offset.y=(t*1.1)%1;wave(fl,t)}}}

/* ═══ La tabla voladora ═══ */
export function tablaB(lv){const L=8.4,g=grp(0,2,0);dynamic.add(g);
  const cv=X.tex(X.canvas(512,700,c=>{c.fillStyle='#3a4fe0';c.fillRect(0,0,512,700);for(let i=0;i<46;i++){const x=rnd(512),y=rnd(700),r=rnd(7,20);c.fillStyle=['#ffd23f','#fffdf4','#ff9fc4'][i%3];c.beginPath();for(let k=0;k<10;k++){const a=k/10*TAU-Math.PI/2,q=k%2?r*.45:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.fill()}c.strokeStyle='#fffdf4';c.lineWidth=16;c.setLineDash([34,20]);c.strokeRect(26,26,460,648)}));
  const top=rbox(10.4,.5,14,.24,4),p=top.attributes.position,a=[];for(let i=0;i<p.count;i++)a.push(.5+p.getX(i)/10.4,.5-p.getZ(i)/14);top.setAttribute('uv',new THREE.Float32BufferAttribute(a,2));mesh(top,std('#fff',{map:cv,roughness:.85}),0,-.25,0,g);mesh(rbox(10.1,.35,13.7,.15,3),M.chrome,0,-.62,0,g);mesh(rbox(10.55,.2,14.15,.1,2),M.sun,0,-.42,0,g);
  const fm=new THREE.MeshBasicMaterial({color:'#ffd257',transparent:true,opacity:.92,toneMapped:false}),fb=new THREE.MeshBasicMaterial({color:'#ff6a2e',transparent:true,opacity:.7,depthWrite:false,toneMapped:false}),fl=[];
  for(const x of[-3.4,3.4]){const e=grp(x,-1.7,4.4,g);const n=mesh(lathe([[.5,-3],[.95,-2.4],[1.05,.6],[.8,1.2],[1.05,1.7],[.85,1.7],[0,1.2]],30),M.tom,0,0,0,e);n.rotation.x=Math.PI/2;mesh(rbox(.4,1.1,3,.12,2),M.white,0,.7,-.6,e);for(const[m,r,h]of[[fb,.82,3.4],[fm,.5,2.3]]){const f=mesh(new THREE.ConeGeometry(r,h,20,1,true).translate(0,h/2,0),m,0,0,1.6,e,false);f.rotation.x=Math.PI/2;dynamic.add(f);fl.push(f)}}
  // obstáculos: colores de neón para que se lean de lejos
  const ne=(c,e=.75)=>std(c,{roughness:.35,emissive:c,emissiveIntensity:e}),cs={g:ne('#ff5f9e',.5),s:ne('#2fd6b4',.5),lo:ne('#ffc21a',.7),hi:ne('#54b8ff',.7)},ed=ne('#fff3d8',.9),sl=[];
  const arrow=X.tex(X.canvas(128,128,c=>{c.fillStyle='#fffdf4';c.strokeStyle='#fffdf4';c.lineWidth=20;c.lineCap=c.lineJoin='round';c.clearRect(0,0,128,128);c.beginPath();c.moveTo(64,104);c.lineTo(64,28);c.moveTo(34,58);c.lineTo(64,26);c.lineTo(94,58);c.stroke()})),am=new THREE.MeshBasicMaterial({map:arrow,transparent:true,toneMapped:false});
  for(const o of lv.obs){const w=o.hw*2,h=o.th,G=grp(o.x0,o.y-h/2,-o.d);G.userData.y=G.position.y;dynamic.add(G);sl.push({o,G})
    if(o.ob==='lo'||o.ob==='hi'){const k=mesh(rbox(w,h,.7,.3,4),cs[o.ob],0,0,0,G);for(let i=0;i<5;i++)mesh(rbox(.5,h+.06,.76,.2,3),ed,(i-2)*2.6,0,0,G);if(o.ob==='lo')for(const x of[-1.3,1.3]){const q=mesh(new THREE.PlaneGeometry(1.2,1.2),am,x*2,1.15,.1,G,false)}for(const q of[-1,1]){mesh(cyl(.32,.42,o.ob==='hi'?13:9.5,18),M.white,q*(o.hw+.3),o.ob==='hi'?-4:-3.8,0,G);mesh(new THREE.SphereGeometry(.5,18,14),cs[o.ob],q*(o.hw+.3),o.ob==='hi'?2.7:1.1,0,G)}}
    else{mesh(rbox(w,h,.7,.28,4),cs[o.ob],0,0,0,G);mesh(rbox(w-.5,h-.5,.8,.2,3),std(o.ob==='g'?'#7a2f9a':'#17588f',{roughness:.4}),0,0,0,G);for(let x=-w/2+1;x<w/2-.6;x+=1.6)for(let y=-h/2+1;y<h/2-.6;y+=1.4){const k=mesh(cyl(.26,.26,.9,16),ed,x,y,0,G);k.rotation.x=Math.PI/2}if(!o.mx)mesh(cyl(.4,.55,8,18),M.white,0,-h/2-3.6,0,G)}}
  for(const o of lv.filas)if(o[0].mx){const r=mesh(cyl(.16,.16,34,14),M.chrome,0,2-1.35,-o[0].fd);r.rotation.z=Math.PI/2;for(const q of[-1,1])mesh(cyl(.5,.6,8,18),M.white,q*17,-3,-o[0].fd)}
  const vel=lv.filas.map(f=>[f[0].fd,tras(sl.filter(q=>f.includes(q.o)).map(q=>q.G),.24)]);
  // noche: estrellas, luna y farolillos en el agua
  const n=TOUCH?260:520,sp=new Float32Array(n*3);for(let i=0;i<n;i++){const q=rnd()<.5?-1:1;sp[i*3]=q*rnd(34,58);sp[i*3+1]=rnd(12,54);sp[i*3+2]=-rnd(-40,340)}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));const star=X.tex(X.canvas(32,32,c=>{const q=c.createRadialGradient(16,16,1,16,16,15);q.addColorStop(0,'#fff');q.addColorStop(.35,'rgba(255,244,200,.8)');q.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=q;c.fillRect(0,0,32,32)}));const st=new THREE.Points(sg,new THREE.PointsMaterial({map:star,size:.85,transparent:true,depthWrite:false,fog:false,toneMapped:false}));st.frustumCulled=false;lv.root.add(st);dynamic.add(st);
  const moon=grp(16,46,-318);mesh(new THREE.SphereGeometry(9,40,28),new THREE.MeshBasicMaterial({color:'#fff1c0',fog:false,toneMapped:false}),0,0,0,moon,false);for(const[x,y,r]of[[-3,3,1.7],[2.5,-1,2.2],[-1,-4,1.2]])mesh(new THREE.CircleGeometry(r,28),new THREE.MeshBasicMaterial({color:'#efd99a',fog:false,toneMapped:false}),x,y,Math.sqrt(Math.max(1,81-x*x-y*y))+.15,moon,false);
  const lc=['#ffd257','#ff8fb8','#7df0d8'].map(c=>new THREE.MeshBasicMaterial({color:c,toneMapped:false}));for(let i=0;i<34;i++){const q=i%2?1:-1,x=q*(9.5+(i*7%5)),d=16+i*8.2;mesh(new THREE.SphereGeometry(.62,16,12),lc[i%3],x,WATER+1,-d,undefined,false);mesh(cyl(.8,.95,.3,18),M.white,x,WATER+.2,-d)}
  let hit=0;
  return{draw(dt,t,b,cam,me){for(const[fd,gh]of vel)gh(fd<me.d-.5,dt);const T=W.T-b,d=lv.tab.d-(lv.v||0)*b/(W.k||1);g.position.z=-d;g.scale.set(lv.tab.hw/5.2,1,lv.tab.hd/7);g.rotation.z=Math.sin(t*1.1)*.006;for(const{o,G}of sl){if(o.mx)G.position.x=o.x0+o.mx[0]*Math.sin(T*o.mx[1]+o.ph);const k=clamp((d-lv.tab.hd-.6-o.fd)/2.6,0,1);G.visible=k<1;G.position.y=G.userData.y-k*k*11}fl.forEach((f,i)=>f.scale.set(1+Math.sin(t*37+i)*.08,.55+.5*Math.min(1,(lv.v||0)/4)+Math.sin(t*43+i*2)*.13,1+Math.sin(t*37+i)*.08));st.material.opacity=.8+Math.sin(t*2)*.12}}}

/* ═══ Hasta el techo ═══ */
export function arribaB(lv){const cs=['#8fc7e8','#ffd9a0','#f3a9bd','#a8dccb'],dk=['#6fa9cf','#f0bb74','#dd86a0','#7fc2ad'];
  const mv=piezas(lv,s=>{if(s===lv.suelo){for(const x of[-15,-5,5,15])spool(x,114,4.2,.9);return}if(s.wi===undefined)return;const i=Math.min(3,Math.floor((s.wi)/12)),f=AF.find(q=>q>s.d)??AF[3],w=s.hw*.6;for(const q of s.hw>1.2?[-1,1]:[0]){const l=f-s.d;if(s.mx){continue}mesh(rbox(.24,.3,l,.09,2),M.chrome,s.x0+q*w,s.y0-(s.th||.8)-.12,-(s.d+l/2))}if(s.mx){const r=mesh(cyl(.13,.13,(s.hw+s.mx[0])*2+1,14),M.chrome,s.x0,s.y0-s.th-.18,-s.d);r.rotation.z=Math.PI/2;for(const q of[-1,1])mesh(rbox(.26,.3,f-s.d+.2,.09,2),M.chrome,s.x0+q*(s.hw+s.mx[0]+.4),s.y0-s.th-.18,-(s.d+f)/2)}});
  lv.cuerpos.forEach((s,i)=>{const m=std(cs[i],{roughness:.42}),m2=std(dk[i],{roughness:.42}),y=s.y-AH,f=-(s.d-s.hd);mesh(rbox(33,AH,s.hd*2,.35,4),m,0,s.y-AH/2,-s.d);mesh(rbox(33.7,.55,1.2,.2,3),M.white,0,s.y-.3,f+.02);
    // puertas y cajones con tirador
    for(let k=0;k<4;k++){const x=-12.2+k*8.13;if((k+i)%2){for(let j=0;j<3;j++){mesh(rbox(7.4,2.45,.34,.2,3),j%2?m2:M.cream,x,y+1.55+j*2.72,f+.12);mesh(rbox(2.1,.3,.4,.14,3),M.sun,x,y+1.65+j*2.72,f+.42)}}else for(const q of[-1,1]){mesh(rbox(3.6,7.9,.34,.2,3),q>0?m2:M.cream,x+q*1.88,y+4.25,f+.12);mesh(rbox(2.6,6.7,.12,.1,2),q>0?M.cream:m2,x+q*1.88,y+4.25,f+.3);mesh(new THREE.SphereGeometry(.28,18,14),M.sun,x+q*.55,y+4.3,f+.55)}}
    // alfombra de la repisa
    const o=mesh(new THREE.PlaneGeometry(32,i<3?10.2:26),std('#fff',{map:X.tex(X.canvas(128,128,g=>{g.fillStyle='#fffaf0';g.fillRect(0,0,128,128);g.fillStyle=cs[(i+1)%4];g.fillRect(0,0,64,64);g.fillRect(64,64,64,64)}),{rep:[8,i<3?2.5:6.5]}),roughness:.7}),0,s.y+.015,f-(i<3?5.9:14));o.rotation.x=-Math.PI/2;o.castShadow=false});
  for(const m of lv.maz){const f=AF.find(q=>q>m.d);mesh(rbox(.4,.4,f-m.d+12,.12,2),M.wood,m.x,m.y+.1,-(m.d+f+11)/2);if(m.i===0)mesh(cyl(.2,.2,.1,10),M.wood,m.x,m.y,-m.d);pole(m.x,AH*(m.i?4:2),f+10,m.y-AH*(m.i?4:2)+.4,.22)}
  const g=pin(0,35.95,179,6,M.gold||(M.gold=std('#ffd21f',{metalness:.35,roughness:.2,emissive:'#ffa800',emissiveIntensity:.35})),1.3);dynamic.add(g);AO(0,36,179,4);for(const x of[-9,9])for(const d of[170,186])pole(x,36,d,3.4,.16);
  return{draw(dt,t,b,cam,me){mv(W.T-b,dt,t,me)}}}

/* ═══ Parkour del tendedero ═══ */
export function parkourB(lv){
  const mv=piezas(lv,s=>{if(s.th>5||s.sponge&&0)return;if(s.mx){const r=mesh(cyl(.13,.13,(s.hw+s.mx[0])*2+1.4,14),M.chrome,0,s.y-1.05,-s.d);r.rotation.z=Math.PI/2;for(const q of[-1,1])mesh(cyl(.3,.4,s.y+5.6,16),M.white,q*(s.hw+s.mx[0]+.7),(s.y-1-6.6)/2,-s.d);return}if(s.k==='b'&&s.hw>3){for(const q of[-1,1])spool(q*(s.hw-1.4),s.d,s.y+3.3,.8);return}if(s.tw===0){for(const e of[-1,1])mesh(cyl(.16,.22,s.y+6,14),M.chrome,s.x,(s.y-.5-7)/2,-(s.d+e*(s.hd-.8)));return}pata(s)});
  for(const m of lv.maz)portico(m,4.8,.26);{const s=lv.solids.find(s=>s.th>5);for(const q of[-1,1])spool(q*2,s.d,s.y-3.2,.8)}
  goal(lv.fin.d,12,7);const fl=flagsOf(lv);return{draw(dt,t,b,cam,me){mv(W.T-b,dt,t,me);wave(fl,t)}}}
