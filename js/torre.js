// La torre de lavadoras: una escalada en espiral, tres vueltas cada vez más estrechas, con el agua pisándote los talones.
// Quien se cae aterriza en la vuelta de abajo; si el agua ya cubre su punto de control, está fuera.
import {box,W,TAU,rnd,clamp,lerp,sstep,groundAt} from './map.js';
import {G,on,actors,knock} from './sim.js';
import {CD,goTo,barAt,wrap} from './kit.js';
// media anchura de cada vuelta, media anchura del camino y altura de cada esquina
export const H=[16,11,6],HW=2.3,Y=[[0,2,4,6,8],[8,10,12,14,16],[16,18.3,20.2,22,25]],TOP=25,PS=20;
const F=[[0,1],[1,0],[0,-1],[-1,0]],Rt=[[1,0],[0,-1],[-1,0],[0,1]],O=[[-1,-1],[-1,1],[1,1],[1,-1]];
// de (lo que llevas andado, lo que te separas del centro del camino) a coordenadas de la sala; v positiva mira a la torre
export const at=(t,q,u,v)=>[O[q][0]*H[t]+F[q][0]*u+Rt[q][0]*v,CD+O[q][1]*H[t]+F[q][1]*u+Rt[q][1]*v];
const loc=(t,q,x,d)=>{const X=x-O[q][0]*H[t],D=d-CD-O[q][1]*H[t];return[X*F[q][0]+D*F[q][1],X*Rt[q][0]+D*Rt[q][1]]};
const solids=[],way=[];
const add=(t,q,u0,u1,v0,v1,y,o={})=>{const[xa,da]=at(t,q,u0,v0),[xb,db]=at(t,q,u1,v1),s=box((xa+xb)/2,Math.min(da,db),Math.max(da,db),Math.abs(xb-xa)/2,y,{th:1.6,bare:1,tw:1,t,q,u0,u1,v0,v1,c:'#fff6dc',s:'#e8402a',...o});s.x0=s.x;s.d0=s.d;s.y0=y;solids.push(s);if(!o.core){s.wi=way.length;way.push(s)}return s};
const COR=[['#fff6dc','#2447e0'],['#ffe08a','#e8402a'],['#ffc7d6','#fffdf4']];
const corner=(t,q)=>add(t,q,-HW,HW,-HW,HW,Y[t][q],{th:2,cor:1,c:COR[t][0],s:COR[t][1]});
const row=(t,q,l,o)=>l.map(([u0,u1,v0,v1,y,p])=>add(t,q,u0,u1,v0,v1,y,{...o,...p}));
// cuerpo de la torre: el techo de cada bloque es la terraza donde caes
const core=[[13.7,-9,7.94],[8.7,7.94,15.94],[3.7,15.94,22]].map(([w,y0,y1],i)=>{const s=box(0,CD-w,CD+w,w,y1,{th:y1-y0,core:1,nom:1,bare:1,t:i});solids.push(s);return s});

/* ── primera vuelta ── */
export const start=box(-17.8,CD-31,CD-18.3,3.9,0,{th:2,bare:1,tw:1,c:'#fff6dc',s:'#2447e0'});start.wi=0;solids.push(start);way.push(start);
corner(0,0);
row(0,0,[[4.6,7.6,-2.3,.5,.4],[10.4,13,-.5,2.3,.8],[15.8,18.2,-2.3,.4,1.2],[21,23.4,-.4,2.3,1.6],[26,29.7,-2.3,2.3,2]],{c:'#5fc9b8',s:'#fff6dc',tw:1});
corner(0,1);
row(0,1,[[2.3,8.2,-2.3,2.3,2.4],[8.2,14.2,-2.3,2.3,2.8],[14.2,20.2,-2.3,2.3,3.2],[20.2,26.2,-2.3,2.3,3.6],[26.2,29.7,-2.3,2.3,4]],{c:'#b9e4f5',s:'#2447e0'});
corner(0,2);
export const belts=[...row(0,2,[[3.4,9.4,-2.3,2.3,4.5,{belt:4.6}],[12,18,-2.3,2.3,5.1,{belt:5.6}],[20.6,26.6,-2.3,2.3,5.7,{belt:6.4}]],{th:.9})];
add(0,2,28.2,29.7,-2.3,2.3,6);
corner(0,3);
row(0,3,[[2.3,7.2,-2.3,2.3,6.4],[7.2,12,-2.3,2.3,6.8],[12,16.8,-2.3,2.3,7.2],[16.8,21.6,-2.3,2.3,7.6],[21.6,29.7,-2.3,2.7,8]],{c:'#f58ab0',s:'#fff6dc'});
/* ── segunda vuelta ── */
corner(1,0);
export const soaps=[4.6,8.6,12.6,16.6].map((u,i)=>add(1,0,u-1.15,u+1.15,-1.35,1.35,8.7+i*.42,{th:.9,soapy:i+1,a:2.1,w:1.15+i*.16,ph:0}));
corner(1,1);
export const discs=[5.9,12.1].map((u,i)=>{const[x,d]=at(1,1,u,-.6),s={k:'d',x,d,r:2.9,y:10.6+i*.6,th:.9,w:i?-.7:.6,a:0,bar:i?-2:1.75,ba:0,t:1,q:1,wi:way.length};solids.push(s);way.push(s);return s});
add(1,1,15.6,19.7,-2.3,2.3,12,{c:'#b9a8f2',s:'#fff6dc'});
corner(1,2);
export const beams=row(1,2,[[2.9,8.4,-1.75,-.55,12.8],[10.7,15.6,-1.75,-.55,13.3],[2.9,6.2,.55,1.75,12.8],[8.3,13.6,.55,1.75,13.3],[17.3,19.7,-2.3,2.3,13.8]],{th:.6}).slice(0,4);beams.forEach(s=>s.tw=0);
corner(1,3);
export const pops=[];[4.1,6.9,9.7,12.5].forEach((u,i)=>[-1,1].forEach((k,j)=>pops.push(add(1,3,u-1.15,u+1.15,k*1.18-1.08,k*1.18+1.08,14.4+i*.4,{th:.7,pop:1,j,i,nom:1,see:1}))));
add(1,3,14.6,19.5,-2.3,2.7,16,{c:'#fff6dc',s:'#e8402a'});
/* ── tercera vuelta y cima ── */
corner(2,0);
row(2,0,[[2.6,6.1,-2.3,2.3,17.2],[6.1,9.7,-2.3,2.3,18.3]],{c:'#5fc9b8',s:'#fff6dc'});
corner(2,1);
export const lifts=[4,7.9].map((u,i)=>add(2,1,u-1.15,u+1.15,-1.9,1.9,19.2,{th:.8,lift:i+1,nom:1}));
corner(2,2);
export const belt2=add(2,2,2.7,9.3,-2.3,2.3,20.9,{th:.9,belt:3.2});belts.push(belt2);
corner(2,3);
export const sponge=add(2,3,3.9,8.1,-2.1,1.9,22.3,{th:1,sponge:1,bounce:15.5});
export const crown=add(2,3,0,0,0,0,TOP,{});Object.assign(crown,{x:0,x0:0,d:CD,d0:CD,hw:3.6,hd:3.6,th:2.2,c:'#ffe08a',s:'#e8402a'});

/* ── trampas: todas son funciones puras del reloj ── */
// cajones que salen de la pared: [vuelta, lado, u, altura, periodo, desfase]
export const drawers=[[0,1,5.4,2.4,3.1,0],[0,1,11.2,2.8,2.7,1.1],[0,1,17.2,3.2,2.9,.4],[0,1,23.2,3.6,2.5,1.7],[2,0,4.3,17.2,2.9,.9],[2,2,4.2,20.9,2.8,0],[2,2,7.7,20.9,2.8,1.4]].map(([t,q,u,y,p,o],i)=>({t,q,u,y,p,o,i,e:0,hw:1.25}));
const DO=3.2; // lo que sobresale: pegado al borde de fuera no te toca
export const drawerAt=(s,T)=>{const m=(((T+s.o)%s.p)+s.p)%s.p,k=m-(s.p-1.5);return k<0?0:k<.55?.1:k<.68?lerp(.1,1,(k-.55)/.13):k<1.05?1:1-(k-1.05)/.45};
const drawerSafe=(s,T,l)=>{for(let e=0;e<=l;e+=.1)if(drawerAt(s,T+e)>.3)return false;return true};
// ovillos que bajan botando los escalones
export const BU=8.2,balls=[0,1,2].map(i=>({i,r:1.12,u:0,v:0,y:0,on:false}));const BP=9;
export const ballAt=(b,T)=>{const m=(((T+b.i*3)%BP)+BP)%BP,c=Math.floor((T+b.i*3)/BP),u=26.5-m*3.4,f=u<0?9:u<2.3?6:u<7.2?6.4:u<12?6.8:u<16.8?7.2:u<21.6?7.6:8,k=(m*1.7)%1;return{u,v:((c*5+b.i*3+torre.sd)%7)%2?1.12:-1.12,y:f+1.12+1.1*k*(1-k)*2,on:m<7.4&&m>.05}};
export const popAt=(s,T)=>{const m=(((T/1.12+s.i*.5+s.j)%2)+2)%2;return m<1.18?0:m<1.45?1:2}; // 0 firme, 1 avisa, 2 hundida
export const gustAt=T=>{const m=(((T)%3.4)+3.4)%3.4;return m<1.5?0:m<1.8?(m-1.5)/.3:m<3.1?1:(3.4-m)/.3};
const liftAt=(s,T)=>19.25+1.25*Math.sin(T*1.25+(s.lift-1)*Math.PI+torre.lp);
const soapAt=(s,T)=>s.x0+s.a*Math.sin(T*s.w+s.ph);

/* ── dónde está cada cual ── */
const spot=(x,d,y)=>{const e=d-CD,r=Math.max(Math.abs(x),Math.abs(e));
  if(e<-HW-H[0]||y<5&&x<-13.5&&e<-13.5)return{t:0,q:0,k:0,r,s:0,m:0};
  const q=-x>=Math.abs(e)?0:e>=Math.abs(x)?1:x>=Math.abs(e)?2:3,al=[e,x,-e,-x][q],t=Math.min(y>=15.4?2:y>=7.4?1:0,r>13.55?0:r>8.55?1:2);return{t,q,k:(al+r)/(2*r||1),r,s:al+r,m:r-al}};
export const rumbo=a=>{const p=spot(a.x,a.d,a.y);
  if(p.t===2&&p.q===3)return TAU*(3+sstep(0,.45,p.k)*1)/4;
  let h=p.q;const w=Math.min(11,p.r*.85);h+=.5*(1-sstep(0,w,p.m));if(p.q||p.t)h-=.5*(1-sstep(0,w,p.s));return h*TAU/4};
const prog=a=>{if(a.y>TOP-.6&&Math.abs(a.x)<4.2&&Math.abs(a.d-CD)<4.2)return 12*PS;const p=spot(a.x,a.d,a.y),y0=Y[p.t][p.q],y1=Y[p.t][p.q+1];let s=p.q+p.k;
  if(a.y<lerp(y0,y1,p.k)-2.4){let i=0;while(i<3&&Y[p.t][i+1]<a.y)i++;s=Math.min(s,i+.4)}return(p.t*4+s)*PS};
const zs=[[17,'Los cajones','Se abren de golpe: cruza cuando se cierren'],[37,'Cintas al revés','Te arrastran hacia el agua'],[57,'Ovillos escaleras abajo','Cambia de lado para esquivarlos'],[81,'Jabones patinadores','Si caes, repites la vuelta'],[101,'Botones con barra','Salta la barra antes de que te barra'],[121,'Reglas con ventilador','Sopla a rachas: espera a que pare'],[141,'Baldosas que respiran','Se hunden por turnos'],[161,'Ya casi','Encarámate y vigila el cajón'],[181,'Los ascensores','Sube con uno y salta al otro'],[201,'Cinta y cajones','Lo peor, justo al final'],[221,'¡La esponja!','Rebota y métete en la cima']];

export const torre={id:'torre',name:'La torre de lavadoras',tip:'Sube antes de que te alcance el agua',limit:260,mantle:1,flood:1,solids,way,at,cam:{D:9.2,H:4.8,cx:1},camP:{D:10.6,H:6.6,cx:1},jit:.45,home:[1.9,TOP+2,CD],posts:[{x:0,d:CD,r:.6,y:TOP,h:4}],
  checks:[[0,CD-25,0,-17.8],[80,CD-11,8,-11],[160,CD-6,16,-6]],vista:u=>{const e=u*u*(3-2*u),a=Math.atan2(-17.8,-31)+(1-e)*4.4,r=lerp(31,36,1-e),y=lerp(5.2,34,(1-e)**1.3),q=sstep(.7,1,u);return[Math.sin(a)*r,y,CD+Math.cos(a)*r,lerp(0,-17.8,q),lerp(y-7,1.4,q),lerp(CD,CD-12,q)]},
  fin:{d:CD,y:TOP,p:12*PS,at:a=>a.y>TOP-.2&&Math.abs(a.x)<3.9&&Math.abs(a.d-CD)<3.9,r:2.6},prog,rumbo,zones:zs,sd:0,lp:0,
  spawn:s=>[-17.8+((s%5)-2)*1.55,0,CD-20.6-Math.floor(s/5)*2.1],
  reset(){torre.sd=Math.floor(rnd(97));torre.lp=rnd(TAU);torre.fl=0;soaps.forEach(s=>s.ph=rnd(TAU));const k=rnd()<.5?1:-1;discs.forEach((s,i)=>{s.bar=(i?-2:1.75)*k;s.ba0=rnd(TAU)});for(const s of drawers)s.o=(s.i===6?drawers[5].o+1.4:rnd(s.p))},
  move(dt){const T=W.T;
    for(const s of belts)s.vx=[1,0,1][s.q]*s.belt*W.k;
    for(const s of soaps){s.x=soapAt(s,T);s.vx=s.a*s.w*Math.cos(T*s.w+s.ph)*W.k}
    for(const s of lifts)s.y=liftAt(s,T);
    for(const s of discs){s.a=s.w*T;s.ba=s.ba0+s.bar*T}
    for(const s of pops)s.off=popAt(s,T)===2?1:0;
    for(const s of drawers)s.e=drawerAt(s,T);
    for(const b of balls)Object.assign(b,ballAt(b,T));
    if(W.run&&G.clock>8){if(!torre.fl){torre.fl=1;on.flood()}W.wy=Math.min(TOP-2.2,W.wy+torre.v*dt)}},v:.143,
  wind(a){const[u,v]=loc(1,2,a.x,a.d);return a.y>12.3&&a.y<17&&u>2.6&&u<17.2&&Math.abs(v)<3.4?gustAt(W.T)*(a.g?2.6:3.4)*W.k:0},
  hazards(a){if(a.rank)return;
    for(const s of drawers){if(s.e<.16||a.y>s.y+1.5||a.y<s.y-.8)continue;const[u,v]=loc(s.t,s.q,a.x,a.d),v0=HW+.2-DO*s.e;if(Math.abs(u-s.u)>s.hw+.35||v<v0-.4||v>HW+.6)continue;
      const w=v0-.42;[a.x,a.d]=at(s.t,s.q,u,w);if(s.e>.2&&drawerAt(s,W.T)>=drawerAt(s,W.T-.03))knock(a,-Rt[s.q][0],-Rt[s.q][1],8.5,5,.6)}
    if(a.y>5&&a.y<11.5){const[u,v]=loc(0,3,a.x,a.d);if(Math.abs(v)<4)for(const b of balls)if(b.on){const du=u-b.u,dv=v-b.v,dy=a.y+.7-b.y;if(du*du+dv*dv+dy*dy<2.5){const n=[-F[3][0]+Rt[3][0]*dv*.7,-F[3][1]+Rt[3][1]*dv*.7];knock(a,n[0],n[1],8.5,5.5)}}}
    for(const s of discs)if(a.y>s.y-.6&&a.y<s.y+.78){const q=barAt(a,s.x,s.d,s.ba);if(Math.abs(q.al)<2.9&&Math.abs(q.pe)<.46){const w=Math.sign(s.bar*q.al);knock(a,-q.n*w,q.c*w,6.4,5.5,.6)}}},
  /* ── rivales: van de una pieza del camino a la siguiente y esperan el momento ── */
  brain(b,dt){
    if(b.g){const s=b.s;if(s&&s.wi!==undefined)b.k=s.wi;else if(s?.core){ // en una terraza: vuelta al principio de la vuelta
        const p=spot(b.x,b.d,b.y),r=s.t?6.6:11.2,g=p.q<2?-1:1;b.k=way.findIndex(w=>w.cor&&w.t===s.t+1);const c=[[-r,-r],[-r,r],[r,r],[r,-r]],n=g<0?p.q:p.q+1;
        const near=Math.hypot(b.x+r,b.d-CD+r)<r*.75;const[x,e]=near?[way[b.k].x,way[b.k].d-CD]:c[n%4];goTo(b,x,CD+e);if(b.stuck>2.5&&b.g&&rnd()<.04)b.jb=.1;return}}
    const k=b.k||0;let c=way[k],n=way[k+1];if(!n)n=c;
    if(c.pop){const l=way.filter(s=>s.pop&&s.i===c.i+1);n=l.length?l[(b.i+k)%2]:way[way.indexOf(pops[7])+1]}else if(n.pop){const l=[n,way[n.wi+1]];n=l[b.i%2]}
    if(n.pop&&popAt(n,W.T+.3)===2){const o=pops.find(s=>s.i===n.i&&s!==n);if(o)n=o}
    const bi=beams.indexOf(c),ni=beams.indexOf(n);if(ni===0&&b.i%2)n=beams[2];else if(bi===0)n=beams[1];else if(bi===1||bi===3)n=way[beams[3].wi+1];else if(bi===2)n=beams[3];
    let tx,td;
    if(n.k==='d'){tx=n.x;td=n.d}else{const mu=Math.min(.75,n.hw*.6),md=Math.min(.75,n.hd*.6);tx=clamp(b.x,n.x-n.hw+mu,n.x+n.hw-mu);td=clamp(b.d,n.d-n.hd+md,n.d+n.hd-md)}
    if(b.vy>11&&b.y>21)b.cr=1;else if(b.g)b.cr=0;if(b.cr){n=crown;tx=clamp(b.x,-2.5,2.5);td=CD-2}
    const dx=tx-b.x,dd=td-b.d,l=Math.hypot(dx,dd)||1,ux=dx/l,ud=dd/l;b.mx=ux;b.md=ud;
    if(!b.g){const e=Math.min(1,l/(n.soapy||n.pop||n.lift?1.5:.6));b.mx*=e;b.md*=e;return}
    const T=W.T,[u,v]=c.t===undefined?[0,0]:loc(c.t,c.q,b.x,b.d);let hold=false;
    // cajones: espera justo antes
    if(!b.err)for(const s of drawers)if(s.t===c.t&&s.q===c.q&&Math.abs(b.y-s.y)<1.6){const e=s.u-u;if(e>1.9&&e<3.3&&!drawerSafe(s,T,(e+2)/7.6*W.k))hold=true}
    // ovillos: al otro lado
    if(c.t===0&&c.q===3){let to=b.lane>0?1.3:-1.3;for(const q of balls)if(q.on&&q.u>u-1&&q.u<u+(b.err?3:9)){to=q.v>0?-1.45:1.45;break}const[x,d]=at(0,3,u+3,to);b.mx=clamp(x-b.x,-1,1);b.md=clamp((d-b.d)*1.6,-1,1);if(u>23){b.mx=ux;b.md=ud}}
    // cintas y viento: corrige la deriva
    if(c.belt&&c.vx)b.mx=clamp(b.mx-c.vx/b.spd-(b.err?0:.1),-1,1);
    if(c.t===1&&c.q===2){const g=gustAt(T+.25)*2.6*W.k;if(bi>=0){b.mx=clamp((c.x-b.x)*1.2-g/b.spd,-1,1)}if(!b.err&&n!==c&&Math.max(gustAt(T+.1),gustAt(T+.75*W.k))>.25)b.wt=1;else b.wt=0}else b.wt=0;
    // barra de los botones
    if(c.k==='d'){const q=barAt(b,c.x,c.d,c.ba),vv=c.bar*W.k*q.al-(b.vd*q.c-b.vx*q.n),t=q.pe/(vv||.01);if(t>.05&&t<(b.err?.12:.24)&&Math.abs(q.al)<3.1){b.jb=.1;return}}
    // borde: salta si la siguiente pieza está a tiro
    const ah=e=>groundAt(b.x+ux*e,b.y+.5,b.d+ud*e),g0=ah(.75),high=n.y>b.y+.42,edge=!g0||g0.h<b.y-.9;
    const gap=n.k==='d'?Math.max(0,l-n.r):Math.hypot(Math.max(0,Math.abs(b.x-n.x)-n.hw),Math.max(0,Math.abs(b.d-n.d)-n.hd));
    if(edge||high&&gap<1.3){let ok=!b.wt&&gap<5.6;const f=T+.42*W.k;
      if(n.soapy)ok=ok&&Math.abs(soapAt(n,f)-b.x)<(b.err?2.4:1.3);
      if(n.k==='d'&&!b.err){const q=barAt({x:b.x+ux*4,d:b.d+ud*4},n.x,n.d,n.ba+n.bar*.6*W.k),w=(((-q.pe/(q.al||.1)*Math.sign(n.bar))%Math.PI)+Math.PI)%Math.PI;if(w<.35||w>2.6)ok=false}
      if(n.lift)ok=ok&&liftAt(n,f)<b.y+1.35&&liftAt(n,f)>b.y-3;if(c.lift&&!n.lift)ok=ok&&n.y<b.y+1.3;
      if(n.pop)ok=ok&&popAt(n,f)===0&&(b.err||popAt(n,f+.35*W.k)<2);
      for(const s of drawers)if(n.t===s.t&&n.q===s.q&&n!==c&&Math.abs(n.y-s.y)<.1&&!b.err&&s.u-n.u0<2.4&&!drawerSafe(s,T+.2,.75))ok=false;
      if(ok)b.jb=.1;else if(edge||n.lift||b.wt){b.mx=b.md=0;if(c.vx){b.mx=clamp(-c.vx/b.spd+(c.soapy?0:(c.x-b.x)*.3),-1,1);if(c.soapy)b.mx=0}if(c.pop&&popAt(c,T+.2)>0)b.jb=.1,b.mx=ux,b.md=ud}}
    if(hold){b.mx=b.md=0;if(c.vx)b.mx=clamp(-c.vx/b.spd,-1,1)}
    if(b.stuck>4.5&&rnd()<.03){b.jb=.1;b.stuck=2}}};
