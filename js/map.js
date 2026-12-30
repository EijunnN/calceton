// Mapa y obstáculos. Coordenadas de juego: x = lado, y = altura, d = avance (en el mundo, z = -d).
export const TAU=Math.PI*2, $=i=>document.getElementById(i), rnd=(a=1,b)=>b===undefined?R()*a:a+R()*(b-a);
// azar con semilla: servidor y navegadores barajan igual cada ronda
let R=Math.random;export const seeded=(s,f)=>{const o=R;let n=s>>>0;R=()=>{n=n+0x6D2B79F5>>>0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};try{return f()}finally{R=o}};
export const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export const FINISH=270, WATER=-6, LIMIT=180, N=24, QUOTA=12;
export const box=(x,d0,d1,hw,y,o={})=>({k:'b',x,d:(d0+d1)/2,hd:(d1-d0)/2,hw,y,sl:0,th:1.8,vx:0,...o});
export const HX=-5.8;
export const solids=[
  box(0,-6,16,11,0,{c:'#fff6dc',s:'#e8402a'}),
  box(0,16,51,8,0,{c:'#b9a8f2',s:'#fff6dc'}),
  box(0,86,94.2,9,0,{c:'#fff6dc',s:'#2447e0'}),
  box(0,127.8,132,8,0,{c:'#fff6dc',s:'#e8402a'}),
  box(0,132,142,7,0,{sl:.4,c:'#5fc9b8',s:'#fff6dc'}),
  box(0,142,180,7,4,{c:'#5fc9b8',s:'#fff6dc'}),
  // reglas partidas: cada carril tiene el hueco en un sitio
  ...[[-5,180,187.5],[-5,190.7,202],[0,180,185],[0,188.2,194],[0,197,202],[5,180,193],[5,196.2,202]].map(([x,a,b])=>box(x,a,b,1.35,4,{th:.7,c:'#d99a55',s:'#c27f3b'})),
  // atajo elevado: estropajo de salto y reglas estrechas por encima de los jabones
  box(HX+.5,47.7,51,1.9,.4,{th:1.2,bounce:18,sponge:1}),
  ...[[53,62],[65,73.6],[76.8,85.4]].map(([a,b])=>box(HX,a,b,.85,4.6,{th:.5,high:1})),
  box(0,202,208,8,4,{c:'#fff6dc',s:'#2447e0'}),
  box(0,208,212,8,4.2,{bounce:18,c:'#ffe45c',sponge:1}),
  box(0,214,222,8,8,{c:'#fff6dc',s:'#e8402a'}),
  box(0,222,262,7.5,8,{sl:.25,c:'#f58ab0',s:'#fff6dc'}),
  box(0,262,290,11,18,{c:'#fff6dc',s:'#e8402a'})
];
export const rows=[0,1,2,3,4].map(i=>{const d=55.5+i*6.5;
  return {d,s:[-8,0,8].map(x=>{const s=box(x,d-2.2,d+2.2,2.5,0,{th:1.1,soap:1,x0:x,i,ph:i*Math.PI,wear:0,occ:0});solids.push(s);return s})}});
export const discs=[[0,100.5,6,.35,'#f58ab0',1.6],[-5.5,111,5,-.6,'#2447e0',1.05],[5.5,111,5,.6,'#ff9d2e',-1.05],[0,121.5,6,-.35,'#5fc9b8',-1.8]].map(([x,d,r,w,c,bar])=>{
  const s={k:'d',x,d,r,y:0,th:1,w,a:0,c,bar:bar||0,b0:bar||0,ba:rnd(TAU)};solids.push(s);return s});
export const pend=[[23.6,1.7,0],[28.1,2.1,2],[32.6,1.85,4],[37.1,2.3,1],[41.6,2.1,3]].map(([d,w,p])=>({d,w,p,x:0,y:0,v:0}));
export const irons=[];[149,157.5,166].forEach((d,r)=>[-4.6,0,4.6].forEach((x,l)=>irons.push({d,x,o:r*1.15+l*1.07,h:5,u:0})));
export const balls=[0,1,2,3,4,5,6,7,8].map(i=>({i,x:0,d:0,r:1.2,on:false}));
export const posts=[[-5,20],[0,20],[5,20],[-3,30.4],[3,30.4],[-6,39.4],[0,39.4],[6,39.4],[-1.5,45],[4,45],[-4,235],[3.5,243],[-2,252]].map(([x,d])=>({x,d,r:.45,y:d>200?8+(d-222)*.25:0,h:2}));
discs.filter(s=>s.bar).forEach(s=>posts.push({x:s.x,d:s.d,r:.6,y:0,h:1.5,hub:1}));
[-9.5,9.5].forEach(x=>posts.push({x,d:FINISH,r:.8,y:18,h:7,hub:1}));
export const checks=[[0,4,0],[44,46.5,0],[86.5,89,0],[128.2,130,0],[142.5,144,4],[172,175,4],[202.3,204.5,4],[214.2,217,8]];
export const zones=[[11,'El tendedero','Cinco botes y ningún hueco fijo'],[44,'Pastillas de jabón','Se gastan al pisarlas. La esponja lleva al atajo'],[86,'Botones locos','Salta por encima de las perchas'],[132,'Las planchas','Cruza justo cuando suban'],[172,'Reglas al viento','Salta los huecos y corrige el viento'],[203,'La esponja','Písala y sal volando'],[215,'Cuesta de lana','Esquiva las bolas, ya casi estás']];

const topAt=(s,x,d)=>{
  if(s.k==='c'){ // tambor: se corre por dentro del cilindro
    const u=x-s.x;if(Math.abs(d-s.d)>s.hd||Math.abs(u)>s.R*.86)return null;
    return s.hole&&s.hole(u,d)?null:s.y+s.R-Math.sqrt(s.R*s.R-u*u)}
  if(s.k==='d'&&s.gone&&s.gone(x,d))return null;
  if(s.k==='b')return Math.abs(x-s.x)<=s.hw&&Math.abs(d-s.d)<=s.hd?s.y+s.sl*(d-s.d+s.hd)-(s.rd?s.rd-Math.sqrt(s.rd*s.rd-(d-s.d)**2):0):null;
  return (x-s.x)**2+(d-s.d)**2<=s.r*s.r?s.y:null};
export const groundAt=(x,y,d)=>{const l=W.lv;if(l.ground)return l.ground(x,y,d);let b=null;for(const s of l.solids){if(s.off)continue;const h=topAt(s,x,d);if(h!==null&&h<=y+.45&&(!b||h>b.h))b={h,s}}return b};
export const W={T:0,k:1,seed:0,run:0,wy:WATER,lv:{solids,posts,move(){}}};
// cada carrera baraja fases, giros y patrones: no hay un recorrido que aprenderse de memoria
export function shuffle(){W.seed=Math.floor(rnd(7));
  for(const r of rows){const ph=rnd(TAU);for(const s of r.s){s.ph=ph;s.wear=s.occ=0}}
  for(const p of pend){p.p=rnd(TAU);p.w=rnd(1.65,2.35)}
  for(const s of discs)s.bar=rnd()<.5?s.b0:-s.b0;
  const f=rnd()<.5?1:-1,g=rnd(.95,1.3);irons.forEach((i,n)=>i.o=5+Math.floor(n/3)*g+f*(n%3)*1.07)}
export const ironU=(i,t)=>(t*1.2+i.o)%3.2;
export const ironAt=(i,t)=>{const u=ironU(i,t);return u<1.7?5:u<1.95?5+(u-1.7)*2:u<2.1?5.5*(1-(u-1.95)/.15):u<2.6?0:(u-2.6)/.6*5};
export const ironSafe=(i,t)=>{const u=ironU(i,t);return u<.88||u>2.95};
export const windAt=t=>{const u=t%6;return u<2?1:u<3?0:u<5?-1:0};
// posición de cada obstáculo como función pura del tiempo: la usan la física y el dibujo interpolado
export const soapX=(s,t)=>s.x0+3*Math.sin(t*(.9+s.i*.08)+s.ph);
export const pendA=(p,t)=>.85*Math.sin(t*p.w+p.p);
export const ballAt=(b,t)=>{const q=t*10.5+b.i*28/3,c=Math.floor(q/84),m=q%84;return {d:261-m,on:m<42,x:[-4.8,3,-1.5,4.8,.8,-3.6,2][(c*3+b.i*2+W.seed)%7]+1.3*Math.sin(m*.2+b.i*2)}};
export function moveWorld(dt){dt*=W.k;W.T+=dt;W.lv.move(dt)}
export function moveRace(dt){
  const T=W.T;
  for(const r of rows)for(const s of r.s){const w=.9+s.i*.08;s.x=soapX(s,T);s.vx=3*w*Math.cos(T*w+s.ph)*W.k;
    // el jabón se gasta mientras alguien lo pisa y se recupera solo
    s.wear=clamp(s.wear+(s.occ?dt/2.6:-dt/1.8),0,1);s.occ=0;const k=1-.7*s.wear;s.hw=2.5*k;s.hd=2.2*k}
  for(const s of discs){s.a+=s.w*dt;s.ba+=s.bar*dt}
  for(const p of pend){const a=pendA(p,T);p.x=7.6*Math.sin(a);p.y=9.1-7.6*Math.cos(a);p.v=Math.cos(T*p.w+p.p)}
  for(const i of irons){i.h=ironAt(i,T);i.u=ironU(i,T)}
  for(const b of balls)Object.assign(b,ballAt(b,T));
}
