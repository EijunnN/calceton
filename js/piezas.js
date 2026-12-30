// Piezas con las que se montan los recorridos: suelos que se mueven, trampas y un cerebro que los sabe cruzar.
// Todo depende solo del reloj y de las fases que se reparten al empezar: la foto de red no necesita nada más.
import {box,W,TAU,rnd,clamp,lerp,groundAt} from './map.js';
import {knock,ropeA} from './sim.js';
import {goTo,barAt} from './kit.js';
// posición de un suelo móvil: mx y my son vaivenes [amplitud, velocidad]; pp es [periodo, tiempo firme]
export const sx=(s,T)=>s.mx?s.x0+s.mx[0]*Math.sin(T*s.mx[1]+s.ph):s.x0;
export const sy=(s,T)=>s.my?s.y0+s.my[0]*Math.sin(T*s.my[1]+s.ph):s.y0;
export const ppAt=(s,T)=>{const[p,on]=s.pp,m=(((T+s.o)%p)+p)%p;return m<on?0:m<on+.45?1:2}; // 0 firme, 1 avisa, 2 hundido
// mazos que se balancean, émbolos que salen de la pared y carretes que ruedan cuesta abajo
export const mazA=(m,T)=>m.a*Math.sin(T*m.w+m.ph);
export const pushAt=(p,T)=>{const m=(((T+p.o)%p.per)+p.per)%p.per,k=m-(p.per-1.7);return k<0?0:k<.55?.1:k<.72?lerp(.1,1,(k-.55)/.17):k<1.15?1:1-(k-1.15)/.55};
export const rollAt=(r,T)=>{const L=r.d1-r.d0,q=T*r.v+r.o*L,c=Math.floor(q/L),m=q-c*L;return{d:r.d1-m,x:r.xs[((c*3+r.i*2+r.sd)%r.xs.length+r.xs.length)%r.xs.length],on:m>.2&&m<L-.2}};
export function pista(o){
  const way=[],S=[],L={solids:S,way,maz:[],push:[],roll:[],bars:[],ropes:[],cloths:[],...o};
  // pieza del camino: x, principio, final, media anchura, altura
  L.p=(x,d0,d1,hw,y,q={})=>{const s=box(x,d0,d1,hw,y,{th:1.1,bare:1,tw:1,c:'#fff6dc',s:'#e8402a',ph:0,o:0,...q});s.x0=x;s.y0=y;S.push(s);if(!q.off0){s.wi=way.length;way.push(s)}return s};
  L.disc=(x,d,r,y,w,bar,q={})=>{const s={k:'d',x,d,r,y,th:.9,w,a:0,bar:bar||0,b0:bar||0,ba:0,ba0:0,ph:0,x0:x,y0:y,...q};S.push(s);s.wi=way.length;way.push(s);if(bar)L.bars.push(s);return s};
  L.soga=(x,y,d,l,a=.74,w=1.5)=>{const r={x,y,d,l,a,w,p:0};L.ropes.push(r);way.push({rope:r,x,d,y});return r};
  L.tela=(x,d,y0,y1,w=3)=>{const c={x,d,y0,y1,w,wet:0};L.cloths.push(c);return c};
  L.reset=()=>{for(const s of S){s.ph=s.fase??rnd(TAU);if(s.pp)s.o=s.fo??rnd(s.pp[0])}for(const m of L.maz)m.ph=rnd(TAU);for(const p of L.push)p.o=rnd(p.per);const k=rnd()<.5?-1:1;for(const s of L.bars){s.bar=s.b0*k;s.ba0=rnd(TAU)}L.roll.forEach((r,i)=>r.sd=Math.floor(rnd(7)));for(const r of L.ropes)r.p=rnd(TAU);L.re?.()};
  L.move=dt=>{const T=W.T;for(const s of S){if(s.mx){s.x=sx(s,T);s.vx=s.mx[0]*s.mx[1]*Math.cos(T*s.mx[1]+s.ph)*W.k}if(s.my)s.y=sy(s,T);if(s.pp)s.off=ppAt(s,T)===2?1:0;if(s.k==='d'){s.a=s.w*T;s.ba=s.ba0+s.bar*T}}L.mv?.(dt)};
  L.hazards=a=>{if(a.rank)return;const T=W.T;
    for(const m of L.maz){if(Math.abs(a.d-m.d)>1.9)continue;const q=mazA(m,T),x=m.x+m.l*Math.sin(q),y=m.y-m.l*Math.cos(q),dx=a.x-x,dy=a.y+.7-y,dd=a.d-m.d;if(dx*dx+dy*dy+dd*dd<(m.r+.55)**2)knock(a,Math.sign(m.a*m.w*Math.cos(T*m.w+m.ph))*2+dx*.5,dd*.6,9.5,5.5)}
    for(const p of L.push){const e=pushAt(p,T);if(e<.16||Math.abs(a.d-p.d)>p.hd+.35||a.y>p.y+1.75||a.y<p.y-1)continue;const h=p.s*(p.w-p.l*e);if((a.x-h)*p.s<-.4||(a.x-p.s*p.w)*p.s>.4)continue;a.x=h-p.s*.42;if(pushAt(p,T-.03)<=e)knock(a,-p.s,0,9,5,.6)}
    for(const r of L.roll){const q=rollAt(r,T);if(!q.on||Math.abs(a.x-q.x)>r.hw+.3)continue;const y=r.gy(q.d)+r.r,dy=a.y+.35-y,dd=a.d-q.d;if(dy*dy+dd*dd<(r.r+.42)**2)knock(a,(a.x-q.x)*.25,-1.4,8.5,5,.7)}
    for(const s of L.bars)if(a.y>s.y-.6&&a.y<s.y+.78){const q=barAt(a,s.x,s.d,s.ba);if(Math.abs(q.al)<s.r&&Math.abs(q.pe)<.46){const w=Math.sign(s.bar*q.al);knock(a,-q.n*w,q.c*w,6.4,5.5,.6)}}
    L.hz?.(a)};
  L.brain=(b,dt)=>seguir(b,dt,L);
  return L}
const libre=(p,T,l)=>{for(let e=0;e<=l;e+=.12)if(pushAt(p,T+e)>.3)return false;return true};
// de una pieza a la siguiente, esperando el momento de cada trampa
export function seguir(b,dt,L){const way=L.way,T=W.T,h=b.hang;
  if(h){b.mx=0;b.md=1;if(h.k==='r'){b.md=0;if(h.q>(b.err?.28:.42)&&Math.cos(T*h.o.w+h.o.p)>0){b.jb=.1;b.md=1;b.k=way.findIndex(w=>w.rope===h.o)}}return}
  if(b.g){const s=b.s;if(s&&s.wi!==undefined)b.k=s.wi;else if(s&&s.base!==undefined)b.k=s.base-1}
  if(!b.g&&b.vy>11){const i=way.findIndex(w=>w.sponge&&Math.abs(w.x-b.x)<w.hw+1&&Math.abs(w.d-b.d)<w.hd+1);if(i>=0)b.k=i}
  const k=b.k??0,onW=b.s&&b.s.wi===undefined,c=onW?b.s:way[k]||way[0];let n=way[k+1]||way[k];
  if(!way[k+1]&&b.g){const F=L.fin;b.mx=clamp(-b.x*.2,-1,1);b.md=b.d<F.d+1?1:0;if(b.stuck>3&&rnd()<.03)b.jb=.1;return}
  if(!b.g&&n.rope&&b.d<n.d-6)n=way[k+1];
  if(n.rope){const r=n.rope;b.mx=clamp((r.x-b.x)*1.4,-1,1);b.md=1;if(b.g){const e=c.d+c.hd-b.d;if(e<1.7){const q=ropeA(r,T+.4*W.k);b.md=e>1?.5:0;if(q<-.34&&q>-.7&&Math.abs(b.x-r.x)<.9){b.md=1;b.jb=.1}}}return}
  // el sitio al que apunta: el punto más cercano de la pieza siguiente
  const f=T+.45*W.k,nx=n.mx?sx(n,b.g?f:T+.15):n.x,mu=Math.min(.7,(n.hw??n.r)*.6),md=Math.min(.7,(n.hd??n.r)*.6);let tx,td;
  if(n.k==='d'){tx=nx;td=n.d}else{const w=n.hw-mu,ln=n.mx?0:clamp(b.lane*.3,-w,w);tx=n.hw>3&&b.g&&n.cuerpo===undefined?clamp(nx+ln,nx-w,nx+w):clamp(b.x,nx-w,nx+w);td=clamp(b.d,n.d-n.hd+md,n.d+n.hd-md)}
  // por una pieza larga se va recto hasta el final, y ante una estrecha primero se alinea
  if(b.g&&c.k==='b'&&c.hd>2.2&&n.d>c.d+c.hd){const e=c.d+c.hd-b.d,w=Math.max(0,c.hw-.55);if(e>1){tx=c.hw<1?c.x+(b.x-c.x)*(b.err?.5:.1):clamp(tx,c.x-w,c.x+w);td=b.d+3}else if(c.hw>1&&n.k==='b'&&n.hw<1&&Math.abs(tx-b.x)>.45){td=b.d;}}
  if(b.g&&c.k==='b'&&c.hw>2&&c.reg){const s=Math.sign(n.x-c.x),e=c.hw-(b.x-c.x)*s;if(e>1){tx=b.x+s*3;td=c.d+(b.d-c.d)*.1}}
  const dx=tx-b.x,dd=td-b.d,l=Math.hypot(dx,dd)||1,ux=dx/l,ud=dd/l;b.mx=ux;b.md=ud;
  if(!b.g){const e=Math.min(1,l/(n.hw<1.3||n.mx||n.my?1.3:.6));b.mx*=e;b.md*=e;return}
  let hold=false;
  if(c.k==='b'&&c.hd>4&&Math.abs(ud)>.5){ // pista larga: busca carril entre las trampas
    let to=b.x;for(const p of L.push){const e=p.d-b.d;if(e>-1&&e<4.5&&Math.abs(p.y-b.y)<3){const lim=p.w-p.l-.9;if(!b.err&&e>1.3&&!libre(p,T+(e-1.6)/7.6,.55)&&p.s*b.x>lim){if(e<2.7)hold=true;to=p.s*(lim-.3)}}}
    for(const r of L.roll){const q=rollAt(r,T),e=q.d-b.d;if(q.on&&e>-.5&&e<(b.err?3:10)&&Math.abs(q.x-b.x)<r.hw+.8){to=q.x+(q.x>0?-1:1)*(r.hw+1.4);if(e<2.4&&e>1.2&&Math.abs(q.x-b.x)<r.hw+.4)b.jb=.1}}
    if(to!==b.x){b.mx=clamp((clamp(to,c.x-c.hw+.8,c.x+c.hw-.8)-b.x)*1.2,-1,1)}}
  if(!b.err)for(const m of L.maz){const e=m.d-b.d;if(e>1.5&&e<3.2&&Math.abs(m.y-m.l-b.y)<4){const q=mazA(m,T+e/7.6*W.k);if(Math.abs(m.x+m.l*Math.sin(q)-b.x)<m.r+1)hold=true}}
  if(c.vd)b.md=1;if(c.vx)b.mx=clamp(b.mx-c.vx/b.spd,-1,1);
  if(c.k==='d'&&c.bar){const q=barAt(b,c.x,c.d,c.ba),vv=c.bar*W.k*q.al-(b.vd*q.c-b.vx*q.n),t=q.pe/(vv||.01);if(t>.05&&t<(b.err?.12:.24)&&Math.abs(q.al)<c.r+.2){b.jb=.1;return}}
  const g0=groundAt(b.x+ux*.75,b.y+.5,b.d+ud*.75),ny=n.my?sy(n,f):n.y,edge=!g0||g0.h<b.y-1,up=ny>b.y+.42;
  const gap=n.k==='d'?Math.max(0,l-n.r):Math.hypot(Math.max(0,Math.abs(b.x-nx)-n.hw),Math.max(0,Math.abs(b.d-n.d)-n.hd));
  if(edge||up&&gap<1.4&&g0?.s!==n){let ok=gap<5.8&&ny<b.y+(L.mantle?2.9:1.8);
    if(n.pp)ok=ok&&ppAt(n,f)===0&&(b.err||ppAt(n,f+.5)<2);if(n.mx)ok=ok&&Math.abs(nx-b.x)<n.hw+(b.err?3.6:Math.abs(dd)>2?2:3.4);
    if(n.bar&&!b.err){const q=barAt({x:b.x+ux*3.6,d:b.d+ud*3.6},n.x,n.d,n.ba+n.bar*.6*W.k),w=(((-q.pe/(q.al||.1)*Math.sign(n.bar))%Math.PI)+Math.PI)%Math.PI;if(w<.35||w>2.6)ok=false}
    if(!b.err)for(const m of L.maz)if(Math.abs(m.d-n.d)<n.hd+.5&&m.d-b.d>-1&&m.d-b.d<5&&Math.abs(m.x+m.l*Math.sin(mazA(m,T+(m.d-b.d)/8*W.k))-tx)<m.r+.9)ok=false;
    if(ok)b.jb=.1;else if(edge||n.my||n.pp){b.mx=c.vx?clamp((c.mx?0:-c.vx/b.spd),-1,1):0;b.md=c.vd?-c.vd/b.spd:0;if(c.pp&&ppAt(c,T+.25)>0){b.jb=.1;b.mx=ux;b.md=ud}}}
  if(hold){b.mx*=.2;b.md=c.vd?-c.vd/b.spd:0}
  if(b.stuck>4&&rnd()<.04){b.jb=.1;b.mx=ux;b.md=ud}}
