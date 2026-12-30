// Física de los corredores y cerebro de los rivales. No sabe nada del dibujo: avisa por `on`.
import {FINISH,WATER,N,solids,rows,discs,pend,irons,balls,posts,checks,moveRace,groundAt,windAt,ironSafe,soapX,pendA,shuffle,shuf,moveWorld,HX,W,TAU,rnd,clamp,lerp} from './map.js';
export const G={pts:false,last:0,finished:0,ended:false,clock:0,alive:N,n:N,quota:12,limit:180};
const no=()=>{};export const on={sfx:no,buzz:no,splash:no,shake:no,finish:no,land:no,bounce:no,hit:no,squash:no,spin:no,lose:no,pop:no,grab:no,tail:no,pipe:no,open:no,gone:no};
export const keep=a=>{a.px=a.x;a.py=a.y;a.pd=a.d;a.pf=a.f};
export const NAMES=['Pelusa','Zurcido','Talonazo','Tomate','Rombos','Puntera','Lanudo','Elástico','Sinpar','Remiendo','Costurón','Algodón','Mitón','Dobladillo','Hilacha','Ovillo','Polaina','Suavizante','Botón','Pinza','Calado','Felpa','Trapillo'];
export const actors=[];
// quién ocupa cada calcetín: en solitario tú eres el 0; en línea `who` trae la lista de la sala y `mi` tu asiento (-1 en el servidor)
let mi=0;export let who=null;
const blank=i=>({i,me:i===mi,hu:who?!!who[i].hu:i===0,name:who?who[i].name:i?NAMES[i-1]:'Tú',rs:0,ox:0,oy:0,od:0,of:0,x:0,y:0,d:0,vx:0,vy:0,vd:0,f:0,mx:0,md:0,jb:0,db:0,g:true,s:null,co:0,stun:0,inv:0,dive:0,flat:0,spin:0,hop:rnd(TAU),cp:0,rank:0,prog:0,lane:0,side:1,spd:8.2,err:0,think:0,stuck:0,ld:0,splash:0,time:0,out:0,hang:null,hc:0,gb:0,gt:0,gc:0,held:0,tail:0,pipe:null,box:null,lt:null,bd:0});
for(let i=0;i<N;i++)actors.push(blank(i));
export let me=actors[0];
export function seat(i,list=null){mi=i;who=list;me=actors[Math.max(0,i)];for(const a of actors){const b=blank(a.i);a.me=b.me;a.hu=b.hu;a.name=b.name}}

// empieza una ronda: `ids` son los que siguen en juego
export function resetRound(lv,level,ids){
  Object.assign(G,{last:0,finished:0,ended:false,clock:0,alive:ids.length,n:ids.length,limit:lv.limit||180});G.level=level;
  Object.assign(W,{lv,k:[.86,1,1.12][level],spin:0,run:0,wy:WATER});lv.reset?.(level,ids.length);
  const own=!who&&ids.includes(0),slots=shuf([...Array(ids.length-own).keys()].map(i=>i+own)),sk=[0,.5,1][level];
  for(const a of actors){Object.assign(a,{tg:null,lt:null},blank(a.i));if(!ids.includes(a.i)){a.out=1;a.y=-90;keep(a);continue}
    const i=a.i||who?1:0,h=a.hu,s=i?slots.pop():0,[x,y,d]=lv.spawn(s,ids.length);
    Object.assign(a,{x:x+(i?rnd(-.3,.3):0),y,d,spd:!h?lerp(6.1,7.7,sk)+rnd(0,.8):8.3,lane:i?rnd(-6,6):0,side:rnd()<.5?-1:1,skill:i?clamp(lerp(.3,.85,sk)+rnd(-.15,.15),.15,.97):1,agg:i?sk*rnd(.3,1):0,high:!!i&&rnd()<.3,wait:h?0:rnd(0,.55),ld:d});
    keep(a)}
  lv.begin?.();
}
export function knock(a,nx,nd,p,up=6,st=.85){
  if(a.inv>0||a.rank||a.out||a.pipe)return;a.hang=null;a.box=null;a.hc=.6;
  const l=Math.hypot(nx,nd)||1;a.vx=nx/l*p;a.vd=nd/l*p;a.vy=up;a.g=false;a.stun=st;a.inv=st+.65;a.dive=0;a.spin=0;
  on.hit(a);if(a.me){on.sfx('hit');on.shake(.5);on.buzz(40)}
}
export function respawn(a){const l=W.lv;let c=l.checks[a.cp];
  // si el agua ya cubre tu punto de control, te sube al primero que siga seco
  while(c[2]<W.wy+1&&a.cp<l.checks.length-1)c=l.checks[++a.cp];
  a.rs=a.rs+1&255;Object.assign(a,{x:((a.i*5+a.rs*7)%13/2-3)*(l.jit||1)+(c[3]||0),y:c[2]+2.5,d:c[1],vx:0,vy:0,vd:0,stun:0,inv:1.2,bd:0,dive:0,g:false,s:null,f:0,flat:0,hang:null,box:null});keep(a);
  if(!a.me){a.lane=rnd(-5,5);a.high=rnd()<.25}
}
const drown=a=>{on.splash(a.x,a.d,a.me,a);if(a.me){on.sfx('splash');on.buzz(60)}
  const l=W.lv;if(a.rank){const[x,y,d]=l.home||[0,20,278];a.x=x;a.d=d;a.y=y;a.vy=0;a.hang=null;keep(a)}
  else if(G.ended||(l.flood?l.checks[a.cp][2]>W.wy+.6:!l.survive||l.soft||G.alive<=1))respawn(a);
  else{a.adv=a.prog;a.out=1;a.y=-90;a.x=0;keep(a);a.at=G.clock;G.alive--;on.lose(a)}};
/* ── colgarse, trepar y encaramarse ── */
export const ropeA=(r,t)=>r.a*Math.sin(t*r.w+r.p),hangerD=(h,t)=>h.d0+((h.o+t*h.v)%h.len);
function tryHang(a){const l=W.lv;if(a.hc>0||a.dive)return;
  for(const c of l.cloths||[])if(Math.abs(a.x-c.x)<c.w/2+.1&&a.d>c.d-.95&&a.d<c.d+.2&&a.y>c.y0-1.2&&a.y<c.y1-.5&&(a.md>.3||a.gb>0))return hang(a,{k:'c',o:c});
  if(a.g)return;
  for(const o of l.ropes||[]){const q=ropeA(o,W.T),hy=a.y+1.65,s=clamp((o.y-hy)/Math.cos(q),2,o.l);if(Math.abs(a.x-o.x)<1.15&&Math.abs(o.d+s*Math.sin(q)-a.d)<1.15&&Math.abs(o.y-s*Math.cos(q)-hy)<1)return hang(a,{k:'r',o,s})}
  for(const o of l.hangers||[]){const d=hangerD(o,W.T);if(Math.abs(a.x-o.x)<1.5&&Math.abs(d-a.d)<1.35&&Math.abs(o.y-1.95-a.y)<1.05)return hang(a,{k:'h',o})}
}
function hang(a,h){a.hang=h;a.bd=0;a.g=false;a.s=null;a.vy=0;a.dive=0;a.box=null;on.grab(a);if(a.me)on.sfx('grab')}
function letGo(a,vx,vy,vd,c=.45){a.hang=null;a.hc=c;a.vx=vx;a.vy=vy;a.vd=vd;a.jb=0;if(a.me)on.sfx('jump')}
export function climbTo(a,x,y,d){hang(a,{k:'m',t:0,x0:a.x,y0:a.y,d0:a.d,x,y,d})}
function stepHang(a,dt){const h=a.hang,o=h.o,T=W.T,mx=clamp(a.mx,-1,1),md=clamp(a.md,-1,1);
  if(h.k==='m'){h.t+=dt/.3;const u=Math.min(1,h.t);a.y=lerp(h.y0,h.y,Math.min(1,u*1.5));const v=clamp(u*2.2-1.2,0,1);a.x=lerp(h.x0,h.x,v);a.d=lerp(h.d0,h.d,v);if(u>=1){a.hang=null;a.vx=a.vd=a.vy=0;a.hc=.1}return}
  if(h.k==='c'){a.f=0;const wet=o.wet;a.x=clamp(a.x+mx*3*dt,o.x-o.w/2,o.x+o.w/2);a.y+=((md*(wet?3.5:4.3))-(wet?1.25:0))*dt;a.d=o.d-.42;a.vx=mx*3;a.vd=0;h.v=md;
    if(a.jb>0){if(md<-.3)return letGo(a,mx*4,5,-5,.6);return letGo(a,mx*3.5,8.6,0,.3)}
    if(a.y>o.y1-1)return climbTo(a,a.x,o.y1,o.d+.75);if(a.y<o.y0-1)letGo(a,0,0,-1,.4);return}
  if(h.k==='r'){const q=ropeA(o,T),w=o.a*o.w*W.k*Math.cos(T*o.w+o.p);h.s=clamp(h.s-md*1.2*dt,3,o.l);a.x=lerp(a.x,o.x,1-Math.exp(-dt*12));a.y=o.y-h.s*Math.cos(q)-1.65;a.d=o.d+h.s*Math.sin(q);h.q=q;a.vd=h.s*w*Math.cos(q);a.vx=0;a.f*=Math.exp(-dt*8);
    if(a.jb>0)letGo(a,mx*5,6.6+Math.max(0,h.s*w*Math.sin(q))*.6,a.vd*1.08,.55);return}
  const d=hangerD(o,T);if(d<a.d-3||d>o.end)return letGo(a,0,3,o.v+2,.6);a.x=lerp(a.x,o.x,1-Math.exp(-dt*14));a.y=o.y-1.95;a.d=d;a.vd=o.v*W.k;a.vx=0;a.f*=Math.exp(-dt*8);
  if(a.jb>0){letGo(a,mx*8.3,8.6,o.v*W.k,.3);a.bd=o.v*W.k}}
/* ── agarrar: rivales, cajas y pinzas ── */
export function grabs(dt){const l=W.lv;for(const a of actors){a.held-=dt;a.gc-=dt;if(a.out||a.pipe||a.rank)continue;
  if(!(a.gb>0)||a.stun>0||a.hang||a.dive){a.gt=0;a.box=null;continue}a.gb-=dt;
  if(l.boxes&&!a.box&&a.g)for(const b of l.boxes)if(Math.abs(a.x-b.x)<b.hw+.75&&Math.abs(a.d-b.d)<b.hd+.75&&a.y<b.y-.5){a.box=b;if(a.me)on.sfx('grab');break}
  if(a.box||a.gc>0)continue;
  const sx=Math.sin(a.f),cd=Math.cos(a.f);let t=null,bd=l.steal?2:1.75;for(const b of actors){if(b===a||b.out||b.rank||b.pipe||b.hang||(l.steal&&(!b.tail||a.tail)))continue;const dx=b.x-a.x,dd=b.d-a.d,q=Math.hypot(dx,dd);if(q<bd&&Math.abs(a.y-b.y)<1.4&&(q<.9||(dx*sx+dd*cd)/q>.3)){bd=q;t=b}}
  if(!t)continue;
  if(l.steal){if(t.inv<=0&&!G.ghost){t.tail=0;a.tail=1;a.inv=1.3;a.gc=.5;t.gc=.9;on.tail(a,t)}continue}
  if(a.gt===0&&a.me)on.sfx('grab');a.gt+=dt;t.held=.1;t.vx+=(a.x-t.x)*6*dt;t.vd+=(a.d-t.d)*6*dt;if(a.gt>1.1){a.gt=0;a.gc=1.3}}}
export function stepActor(a,dt){
  if(a.out)return;const L=W.lv;a.hc-=dt;
  if(a.pipe){const p=a.pipe;p.t+=dt/p.T;const u=Math.min(1,p.t);a.x=lerp(p.x0,p.x,u);a.y=lerp(p.y0,p.y,u)+Math.sin(u*Math.PI)*(p.y>4?4.5:1);a.vy=6*Math.cos(u*Math.PI);a.g=false;a.f=p.v<0?Math.PI:0;a.d=lerp(p.d0,p.d,u);if(u>=1){a.pipe=null;a.vd=p.v;a.vx=0;a.vy=4;a.g=false;a.inv=.4;a.f=p.v<0?Math.PI:0;on.pipe(a)}return}
  a.inv-=dt;a.flat-=dt;a.jb-=dt;a.db-=dt;a.co-=dt;
  if(a.stun>0){a.stun-=dt;a.spin+=dt*9}
  const free=a.stun<=0;
  if(a.dive>0&&a.g){a.dive-=dt;if(a.dive<=0)a.dive=0}
  let mx=free?a.mx:0,md=free?a.md:0;const ml=Math.hypot(mx,md);if(ml>1){mx/=ml;md/=ml}
  const acc=!free?(a.g?14:1):a.dive?(a.g?16:5):a.g?55:24;
  const sf=(a.held>0?.35:1)*(a.gt>0?.6:1)*(a.box?.5:1),tx=mx*a.spd*sf,td=md*a.spd*sf+a.bd,ex=tx-a.vx,ed=td-a.vd,el=Math.hypot(ex,ed),q=acc*dt;
  if(el>q){a.vx+=ex/el*q;a.vd+=ed/el*q}else{a.vx=tx;a.vd=td}
  if(ml>.1&&free&&!a.dive){let df=Math.atan2(mx,md)-a.f;df=Math.atan2(Math.sin(df),Math.cos(df));a.f+=df*Math.min(1,dt*13)}
  if(a.hang){stepHang(a,dt);if(a.y<W.wy+.2)drown(a);else L.hazards?.(a,dt);a.db=0;a.prog=L.prog?L.prog(a):a.d;return}
  if(free&&!a.rank)tryHang(a);
  // salto y lanzamiento
  if(a.g)a.co=.11;
  if(a.jb>0&&a.co>0&&free&&!a.dive){a.vy=10;a.jb=a.co=0;if(a.s&&a.s.vx)a.vx+=a.s.vx*.6;a.g=false;a.s=null;if(a.me)on.sfx('jump')}
  if(a.db>0&&free&&!a.dive){a.db=0;a.dive=.42;a.vx=Math.sin(a.f)*11.5;a.vd=Math.cos(a.f)*11.5;a.vy=a.g?4.5:Math.max(a.vy,3);a.g=false;if(a.me)on.sfx('dive')}
  // arrastre de la plataforma y viento
  let cx=0,cd=L.drift?L.drift(a):0;
  if(a.g&&a.s){cx+=a.s.vx||0;cd+=a.s.vd||0;if(a.s.k==='d'){const w=a.s.w*W.k;cx+=-(a.d-a.s.d)*w;cd+=(a.x-a.s.x)*w}
    if(a.s.k==='c'){const s=(a.x-a.s.x)/a.s.R;cx+=a.s.w*W.k*a.s.R*Math.sqrt(Math.max(0,1-s*s));a.vx-=11*s*dt}}
  if(L.wind)cx+=L.wind(a);
  a.vy-=26*dt;const py=a.y,ox0=a.x,od0=a.d;
  a.x+=(a.vx+cx)*dt;a.d+=(a.vd+cd)*dt;a.y+=a.vy*dt;
  // suelo
  const was=a.g;a.g=false;
  if(a.vy<=0){const g=groundAt(a.x,Math.max(py,a.y),a.d);
    if(g&&(a.y<=g.h||(was&&a.y-g.h<.35))){
      const hard=a.vy<-8;if(!was)on.land(a,a.vy);a.y=g.h;a.vy=0;a.g=true;a.bd=0;a.s=g.s;if(g.s.soap)g.s.occ=1;L.touch?.(a,g.s,was);
      if(g.s.bounce){a.vy=g.s.bounce;a.g=false;a.s=null;a.dive=0;a.stun=0;on.bounce(a);if(a.me){on.sfx('boing');on.buzz(20)}}
      else if(a.me&&hard&&!was)on.sfx('land')}}
  if(!a.g&&was)a.s=null;
  // bordes laterales
  if(a.box){const b=a.box;if(!L.boxMove(b,a.x-ox0,a.d-od0)){a.x=ox0;a.d=od0}if(Math.abs(a.x-b.x)>b.hw+1.1||Math.abs(a.d-b.d)>b.hd+1.1)a.box=null}
  for(const s of L.solids){if(s.off||s===a.box||s.k==='c')continue;
    const R=.35;
    if(s.k==='b'){const ox=s.hw+R-Math.abs(a.x-s.x),od=s.hd+R-Math.abs(a.d-s.d);if(ox<=0||od<=0)continue;
      const h=s.y+s.sl*clamp(a.d-s.d+s.hd,0,2*s.hd);if(a.y>h-.45||a.y+1.4<h-s.th)continue;
      if(s.mov&&a.g){const v=3.6*dt;L.boxMove(s,ox<od?-clamp(ox,0,v)*Math.sign(a.x-s.x):0,ox<od?0:-clamp(od,0,v)*Math.sign(a.d-s.d))}
      // encaramarse a un borde que queda a mano
      if(L.mantle&&free&&!a.g&&a.hc<=0&&!s.nom&&a.vy<5&&h-a.y>.45&&h-a.y<1.45){const nx=ox<od?Math.sign(a.x-s.x):0,nd=ox<od?0:Math.sign(a.d-s.d);if(mx*nx+md*nd<-.3){climbTo(a,a.x-nx*.85,h,a.d-nd*.85);return}}
      if(ox<od){a.x+=ox*Math.sign(a.x-s.x||1)}else{a.d+=od*Math.sign(a.d-s.d||-1);a.vd=0}
    }else{const dx=a.x-s.x,dd=a.d-s.d,l=Math.hypot(dx,dd)||1,o=s.r+R-l;if(o>0&&a.y<s.y-.45&&a.y+1.4>s.y-s.th){a.x+=dx/l*o;a.d+=dd/l*o}}
  }
  for(const p of L.posts||[]){if(a.y>p.y+p.h||a.y<p.y-1)continue;const dx=a.x-p.x,dd=a.d-p.d,l=Math.hypot(dx,dd)||.01,o=p.r+.42-l;if(o>0){a.x+=dx/l*o;a.d+=dd/l*o}}
  L.hazards?.(a,dt);if(a.out)return;
  if(a.g)for(let i=a.cp+1;i<L.checks.length;i++)if((L.prog?L.prog(a):a.d)>=L.checks[i][0]&&a.y>L.checks[i][2]-1){a.cp=i;if(a.me)on.sfx('check')}
  if(a.y<W.wy+.2)drown(a);
  const F=L.fin;if(F&&!a.rank&&(F.at?F.at(a):a.d>=F.d&&a.y>F.y-1)&&!G.ended){a.rank=++G.finished;if(a.rank===1){W.k*=1.3;W.spin=1;on.spin(a)}a.time=G.clock;a.stun=0;a.fx=a.me?0:rnd(2.4,8.5)*(rnd()<.5?-1:1);a.fd=F.d+(a.me?4.5:rnd(2.5,9));if(F.r){const q=rnd(TAU);a.fx=Math.cos(q)*F.r;a.fd=F.d+Math.sin(q)*F.r}on.finish(a)}
  a.prog=a.rank?1000-a.rank:L.prog?L.prog(a):a.d;
}
function hazards(a){
  if(a.rank)return;const d=a.d;
  if(d>20&&d<46)for(const p of pend){const dx=a.x-p.x,dd=d-p.d,dy=a.y+.7-p.y;if(dx*dx+dd*dd+dy*dy<2.5)knock(a,Math.sign(p.v||1)*2+dx,dd*.8,12,6)}
  if(d>94&&d<128&&a.y>-.5&&a.y<.8)for(const s of discs)if(s.bar){
    const c=Math.cos(s.ba),n=Math.sin(s.ba),dx=a.x-s.x,dd=d-s.d,al=dx*c+dd*n,pe=-dx*n+dd*c;
    if(Math.abs(al)<5.4&&Math.abs(pe)<.55){const w=Math.sign(s.bar*al);knock(a,-n*w,c*w,6.2,5.5)}}
  if(d>145&&d<170)for(const i of irons){const dx=a.x-i.x,dd=d-i.d,ox=2.2-Math.abs(dx),od=2.7-Math.abs(dd);
    if(ox>0&&od>0&&i.h<1.5&&a.y<4+i.h+1.5){
      if(i.u>1.95&&i.u<2.2&&ox>.4&&od>.4&&a.inv<=0){a.flat=.7;knock(a,dx*.4,-3,8,3);a.d-=.2}
      else if(ox<od)a.x+=ox*Math.sign(dx||1);else a.d+=od*Math.sign(dd||-1)}}
  if(d>215&&d<264)for(const b of balls)if(b.on){const by=8+Math.max(0,b.d-222)*.25+b.r,dx=a.x-b.x,dd=d-b.d,dy=a.y+.7-by;if(dx*dx+dd*dd+dy*dy<2.9)knock(a,dx*.7,-2,10,6)}
}
export function bumps(){
  for(let i=0;i<N;i++)for(let j=i+1;j<N;j++){const a=actors[i],b=actors[j];if(a.out||b.out||a.hang||b.hang||a.pipe||b.pipe)continue;const dx=b.x-a.x,dd=b.d-a.d;if(Math.abs(dx)>1.12||Math.abs(dd)>1.12||Math.abs(a.y-b.y)>1.3)continue;
    const l=Math.hypot(dx,dd)||.01,o=1.08-l;if(o<=0)continue;const nx=dx/l,nd=dd/l,q=o*.3;a.x-=nx*q;a.d-=nd*q;b.x+=nx*q;b.d+=nd*q;
    const rv=(a.vx-b.vx)*nx+(a.vd-b.vd)*nd;if(rv>0){const k=rv*.45;a.vx-=nx*k;a.vd-=nd*k;b.vx+=nx*k;b.vd+=nd*k}
    if(a.dive&&!a.g&&!b.rank&&rv>7)knock(b,nx,nd,6,4);else if(b.dive&&!b.g&&!a.rank&&rv>7)knock(a,-nx,-nd,6,4)}
}

export function brain(b,dt){
  if(b.out||b.pipe)return;if(b.rank){if(b.fx===undefined){b.mx=b.md=0;b.f+=dt*b.side*3;if(b.g&&rnd()<.05)b.jb=.1;return}const dx=b.fx-b.x,dd=b.fd-b.d;const far=Math.hypot(dx,dd)>1;b.mx=far?dx*.4:0;b.md=far?dd*.4:0;if(!far){if(b.hu)b.f*=.9;else b.f+=dt*b.side*3.5;if(b.g&&rnd()<.05)b.jb=.1}return}
  if(G.clock<b.wait){b.mx=b.md=0;return}
  b.think-=dt;if(b.think<=0){b.think=rnd(1.5,3);b.err=rnd()>b.skill}
  {const p=W.lv.prog?b.prog/7:b.d;if(p>b.ld+1||p<b.ld-6){b.ld=p;b.stuck=0}else b.stuck+=dt}//else b.stuck+=dt;
  if(b.stuck>5&&!W.lv.survive&&!W.lv.prog){b.sk=(b.sk||0)+1;b.stuck=0;b.ld=b.d;b.lane=rnd(-5,5);b.side*=-1;b.jb=.1}
  W.lv.brain(b,dt)}
function raceBrain(b,dt){
  let tx=b.lane,go=1;const d=b.d,x=b.x;
  if(d<47){tx=clamp(b.lane,-6.5,6.5);
    if(!b.err)for(const p of pend){const e=p.d-d;if(e>0&&e<3.4){const px=7.6*Math.sin(pendA(p,W.T+e/b.spd*W.k));if(Math.abs(px-x)<2.6&&e>1.7)go=0}}
    for(const p of posts){const e=p.d-d;if(e>0&&e<2.5&&Math.abs(p.x-x)<1)tx=p.x+(x>=p.x?1.8:-1.8)}
    if(b.high&&d>40)tx=HX;
  }else if(d<86&&(b.y>3||(b.high&&d<51.2))){
    tx=HX;if(d<47&&Math.abs(x-HX)>1.3)go=.25;if(b.g&&b.y>3&&d<83&&!(groundAt(x,b.y,d+.8)?.h>3))b.jb=.1;
  }else if(d<86){
    let edge=51,ni=0;for(let i=0;i<5;i++)if(d>rows[i].d-2.4){edge=rows[i].d+(b.s&&b.s.soap?b.s.hd:2.2);ni=i+1}
    const nr=rows[ni];
    if(!nr){tx=x;if(b.g&&d>edge-.8)b.jb=.1}
    else{let s=nr.s[0];for(const q of nr.s)if(Math.abs(q.x-x)<Math.abs(s.x-x))s=q;
      const px=soapX(s,W.T+.5*W.k);
      if(b.g){const near=d>edge-1;tx=near||!b.s||!b.s.soap?px:b.s.x;
        if(b.s&&b.s.soap)tx=clamp(tx,b.s.x-b.s.hw*.76,b.s.x+b.s.hw*.76);
        if(near){if(Math.abs(px-x)<(b.err||(b.s&&b.s.wear>.75)?3.1:2.1))b.jb=.1;else go=d>edge-.6?-.15:0}}
      else{tx=s.x;go=d>nr.d-.4?.1:1}}
  }else if(d<128){
    tx=d<105.2?b.side*2.6:d<116?b.side*3.5:d<121.5?b.side*3:b.side*2;
    if(d<94)tx=b.side*2;
    if(b.g&&d>94&&d<127.8){
      const l=Math.hypot(tx-x,3),nx=x+(tx-x)/l,nd=d+3/l;if(!groundAt(nx,b.y,nd))b.jb=.1;
      if(b.s&&b.s.bar&&!b.err){const s=b.s,c=Math.cos(s.ba),n=Math.sin(s.ba),dx=x-s.x,dd=d-s.d,al=dx*c+dd*n,pe=-dx*n+dd*c,v=s.bar*W.k*al-(b.vd*c-b.vx*n),t=pe/(v||.01);if(t>.06&&t<.24&&Math.abs(al)<5.6)b.jb=.1}}
  }else if(d<171){
    tx=clamp(Math.round(b.lane/4.6),-1,1)*4.6;
    if(!b.err||d%1<.02)for(const i of irons){const e=i.d-2.7-d;if(e>.0&&e<1.3&&Math.abs(i.x-x)<2.4&&!ironSafe(i,W.T+e/b.spd*W.k))go=0}
  }else if(d<202.5){
    const bx=clamp(Math.round(b.lane/4.6),-1,1)*5;tx=bx-(d>179?windAt(W.T)*(b.err?0:.35):0);
    if(d<181&&d>177&&Math.abs(x-bx)>.8)go=0;else if(d>180&&Math.abs(x-bx)>.6)go=.6;
    if(b.g&&d>181&&d<201&&!groundAt(x,b.y,d+(b.err?.35:.8))){b.jb=.1;go=1}
  }else if(d<222)tx=clamp(b.lane,-6,6);
  else{tx=clamp(b.lane,-6,6);
    if(!b.err)for(const q of balls){const e=q.d-d;if(q.on&&e>-1&&e<11&&Math.abs(q.x-tx)<2.1){tx=q.x+(x>q.x?2.5:-2.5);if(Math.abs(tx)>6.8)tx=q.x-Math.sign(tx)*2.5}}
    for(const p of posts){const e=p.d-d;if(e>0&&e<2.5&&Math.abs(p.x-x)<1)tx=p.x+(x>=p.x?1.8:-1.8)}}
  // los rivales con mala idea se lanzan contra quien tengan justo delante
  if(b.agg&&b.g&&!b.dive&&(d<43||d>223&&d<258)&&rnd()<b.agg*.02)for(const a of actors)if(a!==b&&!a.rank&&!a.out&&a.inv<=0){const e=a.d-d;if(e>.9&&e<2.6&&Math.abs(a.x-x)<.8){b.db=.1;break}}
  b.mx=clamp((tx-x)*1.3,-1,1);b.md=go;
}
// la carrera original, como una ronda más
export const race={id:'race',name:'La gran colada',tip:'Llega entre los primeros',solids,posts,checks,fin:{d:FINISH,y:18},limit:180,home:[0,20,278],
  reset:()=>shuffle(),move:moveRace,hazards,brain:raceBrain,wind:a=>a.d>180&&a.d<202?windAt(W.T)*(a.g?1.9:2.6):0,
  spawn:s=>s?[-8.4+(s%6)*3.3,0,12.5-Math.floor(s/6)*3.2]:[0,0,12.5]};

/* ── una ronda, paso a paso: lo comparten el servidor y la predicción del navegador ── */
export const INTRO=288,PRE=INTRO+144,STEP=1/60;
export const applyInput=(a,x,y,f)=>{a.mx=x/127;a.md=y/127;if(f&1)a.jb=.13;if(f&2)a.db=.1;if(f&4)a.gb=.12};
export function roundStep(n,drive){
  for(const a of actors)keep(a);if(n===PRE)W.run=1;moveWorld(STEP);
  if(n<PRE){for(const a of actors){a.mx=a.md=0;stepActor(a,STEP)}return}
  G.clock+=STEP;for(const a of actors)if(!a.out)drive(a);bodies(STEP);
  // por puntos nadie se queda sin meta de golpe: cuando solo falta uno, tiene medio minuto más
  if(G.pts&&W.lv.fin&&!G.last&&!G.ended&&G.finished&&G.finished>=G.alive-1){G.last=1;G.limit=Math.min(G.limit,G.clock+30)}}
export function bodies(dt){if(!G.ended)grabs(dt);for(const a of actors){if(G.ended&&!a.rank)a.mx=a.md=0;stepActor(a,dt)}bumps()}
// ¿ha terminado la ronda? si es así, la cierra
export function judge(){const lv=W.lv;if(G.ended||!(G.clock>=G.limit||(lv.fin?G.finished>=G.quota||G.alive<=G.finished:!lv.timed&&G.alive<=G.quota)))return false;
  G.ended=true;W.run=0;if(lv.crown){const c=actors.find(a=>!a.out);if(c){lv.crown(c);keep(c)}}
  if(lv.steal)for(const a of actors)if(!a.out&&!a.tail){G.alive--;if(!a.hu){on.gone(a);a.out=1;a.y=-90;keep(a)}}
  return true}
// los que siguen adelante, en orden
export const through=()=>W.lv.fin?actors.filter(a=>a.rank).sort((a,b)=>a.rank-b.rank):actors.filter(a=>!a.out&&(!W.lv.steal||!G.ended||a.tail));
