// Las rondas: reglas, suelo, trampas y cabeza de los rivales. El dibujo vive en arenas.js.
import {box,W,WATER,TAU,rnd,clamp,lerp,sstep,shuf,seeded} from './map.js';
import {G,on,actors,knock,hangerD,ropeA,race} from './sim.js';
import {CD,live,wrap,pick,goTo,ring,barAt} from './kit.js';
import {torre} from './torre.js';
import {aro} from './aro.js';
import {rampa,tabla,arriba,parkour} from './mapas.js';
export {CD};

/* ══ Memoria ══ */
export const ITEMS=['la camiseta','el gorro','el guante','el calzoncillo','el pantalón','la bufanda'];
const tiles=[];for(let r=0;r<5;r++)for(let c=0;c<5;c++)tiles.push(box((c-2)*4.1,CD+(r-2)*4.1-2.05,CD+(r-2)*4.1+2.05,2.05,0,{th:.9,item:0,up:1,y0:0,i:r*5+c}));
export const memo={id:'memo',name:'Cada prenda en su sitio',tip:'Memoriza qué prenda hay en cada baldosa',survive:1,free:1,limit:170,cam:{D:12.5,H:9.5,cx:.75,cd:.7},camP:{D:16.5,H:27.5,cx:.12,cd:.3},home:[0,3,CD],solids:tiles,tiles,checks:[[0,CD,0]],c:[0,0,CD],
  spawn:(s,n)=>{const t=tiles[(s*7+12)%25];return[t.x+(s>24?1:0),0,t.d]},
  reset(){Object.assign(memo,{ph:'wait',pt:.8,wave:0,want:-1,sw:0,sd:Math.floor(rnd(1e9)),swaps:[]});for(const t of tiles)Object.assign(t,{y:0,off:0,up:0,item:0,bad:0})},
  deal(){seeded(memo.sd+memo.wave*131,memo.deal2)},
  deal2(){const w=memo.wave,n=Math.min(6,3+Math.floor(w*.8)),it=shuf([0,1,2,3,4,5]).slice(0,n),want=it[0],few=w>=7?1:w>=5?2:w>=3?3:0,l=[];
    for(let i=0;i<25;i++)l.push(few?(i<few?want:it[1+i%(n-1)]):it[i%n]);shuf(l);tiles.forEach((t,i)=>t.item=l[i]);memo.next=want},
  move(dt){if(!W.run)return;const m=memo,w=m.wave;m.pt-=dt;
    if(m.ph==='drop')for(const t of tiles)if(t.bad){t.y=-9*sstep(0,.75,m.len-m.pt-.25);if(t.y<-.5)t.off=1}
    if(m.ph==='back')for(const t of tiles)if(t.bad)t.y=-9*sstep(0,.9,m.pt);
    if(m.pt>0)return;const go=(p,l)=>{m.ph=p;m.pt=m.len=l;on.phase(p)};
    if(m.ph==='wait'||m.ph==='back'){for(const t of tiles){t.y=0;t.off=t.bad=0;t.up=1}m.want=-1;m.deal();go('show',Math.max(2.8,5.2-w*.35))}
    else if(m.ph==='show'||m.ph==='swap'){for(const t of tiles)t.up=0;m.sw=m.ph==='show'?(w>=5?2:w>=2?1:0):m.sw-1;
      if(m.sw>0){const[a,b]=seeded(m.sd+w*131+7+m.sw,()=>{const a=pick(tiles);return[a,pick(tiles.filter(t=>t.item!==a.item))]});m.swaps=[a,b];[a.item,b.item]=[b.item,a.item];go('swap',1.5)}
      else{m.swaps=[];m.want=m.next;go('ask',Math.max(2.5,5-w*.32));
        const good=tiles.filter(t=>t.item===m.want);for(const b of live()){const ok=rnd()<clamp(.74+.36*b.skill-w*.075,.12,.98);b.plan=ok?good.reduce((q,t)=>Math.hypot(t.x-b.x,t.d-b.d)<Math.hypot(q.x-b.x,q.d-b.d)?t:q):rnd()<.45?null:pick(tiles);b.react=rnd(.15,1.1)*(1.4-b.skill);b.ox=rnd(-1.2,1.2);b.od=rnd(-1.2,1.2)}
        // quien duda sigue a otro, acierte o no
        for(const b of live())if(!b.plan){const o=pick(live());b.plan=o.plan||pick(tiles);b.react+=.5}}}
    else if(m.ph==='ask'){for(const t of tiles){t.up=1;t.bad=t.item!==m.want?1:0}go('drop',2.3)}
    else if(m.ph==='drop'){m.wave++;go('back',1.1)}},
  brain(b,dt){const m=memo;if(m.ph==='ask'&&b.plan){b.react-=dt;if(b.react<0){const l=goTo(b,b.plan.x+b.ox,b.plan.d+b.od);if(l<.25)b.mx=b.md=0;return}}
    if((m.ph==='drop'||m.ph==='back')&&b.plan){goTo(b,b.plan.x+b.ox,b.plan.d+b.od);return}
    if(b.think>1.4||!b.wx){b.wx=rnd(-6,6)||1;b.wd=CD+rnd(-6,6)}if(goTo(b,b.wx,b.wd,.6)<.6)b.mx=b.md=0;b.mx*=.6;b.md*=.6}};

/* ══ Final: suelo de pompas ══ */
const HW=2.5,HR=HW/Math.sqrt(3),RG=6,FY=[15,9.5,4,-1.5];const hx=(q,r)=>[HW*(q+r/2),1.5*HR*r];
const floors=FY.map((y,f)=>{const m=new Map();for(let q=-RG;q<=RG;q++)for(let r=Math.max(-RG,-q-RG);r<=Math.min(RG,-q+RG);r++){const[x,d]=hx(q,r);m.set(q*99+r,{k:'h',q,r,f,x,d:CD+d,y,i:0,off:0,t:0,hp:0,thick:0,wear:0,pop:0})}return m});
const hexs=floors.flatMap(m=>[...m.values()]);hexs.forEach((h,i)=>h.i=i);
const hexAt=(f,x,d)=>{const r=(d-CD)/(1.5*HR),q=x/HW-r/2,s=-q-r;let a=Math.round(q),b=Math.round(r),c=Math.round(s);const da=Math.abs(a-q),db=Math.abs(b-r),dc=Math.abs(c-s);if(da>db&&da>dc)a=-b-c;else if(db>dc)b=-a-c;return floors[f].get(a*99+b)};
const N6=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],nb=(h,q,r)=>floors[h.f].get((h.q+q)*99+h.r+r),free6=h=>N6.reduce((n,[q,r])=>{const o=nb(h,q,r);return n+(o&&!o.off&&!o.t?1:0)},0);
export const hex={id:'hex',name:'Suelo de pompas',tip:'Explotan al pisarlas. Gana quien aguante arriba',survive:1,free:1,final:1,limit:200,cam:{D:12,H:8.5,cx:.85},home:[0,18,CD],solids:[],hexs,checks:[[0,CD,16]],c:[0,15,CD],
  spawn:(s,n)=>ring(n>6?10:6,CD,15)(s,n),
  ground(x,y,d){for(let f=0;f<4;f++){if(FY[f]>y+.45)continue;const h=hexAt(f,x,d);if(h&&!h.off)return{h:FY[f],s:h}}return null},
  reset(){hex.u=0;for(const h of hexs)Object.assign(h,{off:0,t:0,wear:0,pop:0,thick:rnd()<.13?1:0}),h.hp=h.thick?3:1},
  move(dt){if(!W.run)return;hex.u+=dt;for(const h of hexs)if(h.t>0&&!h.off&&(h.t-=dt)<=0){h.off=1;on.pop(h)}},
  // al acabar, el campeón conserva un trocito de suelo
  crown(a){let f=0;while(f<3&&FY[f]>a.y+1)f++;const o=[...floors[f].values()].sort((p,q)=>Math.hypot(p.x-a.x,p.d-a.d)-Math.hypot(q.x-a.x,q.d-a.d)).slice(0,19);for(const h of o){h.off=0;h.t=0}if(a.y<FY[f]+.1||!a.g){a.x=o[0].x;a.d=o[0].d;a.y=FY[f]+.05;a.vy=a.vx=a.vd=0}},
  touch(a,h){if(!W.run||a.rank)return;
    if(h.thick){h.wear+=1/60;if(a.lt!==h||h.wear>1.15){h.wear=0;if(--h.hp<=0&&!h.t)h.t=.28;else on.crack(h,a)}}else if(!h.t)h.t=lerp(.6,.26,clamp(hex.u/75,0,1));a.lt=h},
  brain(b,dt){if(!b.g){if(b.tg)goTo(b,b.tg.x,b.tg.d,2);return}const h=b.s;if(!h)return;
    const at=b.tg&&Math.hypot(b.tg.x-b.x,b.tg.d-b.d)<.5;
    if(!b.tg||b.tg.off||b.tg.f!==h.f||at){
      // un buen jugador apura cada pompa antes de saltar a la siguiente
      if(at&&h===b.tg&&h.t>.5-b.skill*.12&&rnd()<b.skill){b.mx=b.md=0;return}
      let best=null,bs=-99;for(const[q,r]of N6)for(const k of[1,2]){const o=nb(h,q*k,r*k);if(!o||o.off)continue;let s=free6(o)*.55+(o.thick?.8:0)-(o.t?4:0)-(k-1)*.9+rnd(3.2*(1.05-b.skill));const e=Math.hypot(o.x,o.d-CD);s-=e*.05;for(const a of actors)if(a!==b&&!a.out&&Math.hypot(a.x-o.x,a.d-o.d)<1.5&&Math.abs(a.y-o.y)<2)s-=1.3;if(s>bs){bs=s;best=o}}
      if(!best){let bd=99;for(const o of floors[h.f].values())if(!o.off&&!o.t&&o!==h){const l=Math.hypot(o.x-b.x,o.d-b.d);if(l<bd){bd=l;best=o}}}
      b.tg=best}
    if(!b.tg){b.mx=Math.sin(b.f);b.md=Math.cos(b.f);return}
    const l=goTo(b,b.tg.x,b.tg.d,3),n=Math.hypot(b.mx,b.md)||1;if(l>1.2&&!hex.ground(b.x+b.mx/n*.8,b.y,b.d+b.md/n*.8)?.s||(l>3&&rnd()<.3))b.jb=.1}};

/* ══ Percha giratoria ══ */
const plate={k:'d',x:0,d:CD,r:9.5,y:0,th:1.2,w:0,a:0};
export const bar={id:'bar',name:'La percha giratoria',tip:'Salta la baja y no saltes bajo la alta',survive:1,free:1,limit:120,cam:{D:11.5,H:7.5,cx:.8},camP:{D:17,H:15,cx:.5,cd:.7},home:[0,3,CD],solids:[plate],plate,posts:[{x:0,d:CD,r:.9,y:0,h:4}],checks:[[0,CD-5,0]],c:[0,0,CD],lo:0,hi:0,
  spawn:(s,n)=>ring(6)(s,n),
  reset(){Object.assign(bar,{u:0,lo:Math.PI/2+.6,hi:-.4,vl:0,vh:0});plate.r=9.5},
  move(dt){if(!W.run)return;const u=bar.u+=dt,rev=Math.floor(u/14)%2?-1:1;bar.vl=lerp(bar.vl,rev*Math.min(3.1,1.15+u*.036),1-Math.exp(-dt*1.6));bar.vh=u<9?lerp(bar.vh,0,.1):lerp(bar.vh,-rev*Math.min(1.6,.6+u*.014),1-Math.exp(-dt*1.6));bar.lo+=bar.vl*dt;bar.hi+=bar.vh*dt;plate.r=lerp(9.5,6.6,clamp((u-22)/40,0,1))},
  hazards(a){if(a.rank)return;const R=9.6;{const q=barAt(a,0,CD,bar.lo);if(Math.abs(q.al)<R&&Math.abs(q.pe)<.5&&a.y>-.6&&a.y<.72&&Math.abs(bar.vl)>.3){const w=Math.sign(bar.vl*q.al);knock(a,-q.n*w+a.x*.06,q.c*w+(a.d-CD)*.06,9.5,6.5)}}
    {const q=barAt(a,0,CD,bar.hi);if(q.al>0&&q.al<R&&Math.abs(q.pe)<.5&&a.y>.5&&a.y<3.2&&Math.abs(bar.vh)>.2){const w=Math.sign(bar.vh);knock(a,-q.n*w,q.c*w,9,3)}}},
  brain(b,dt){const r=Math.min(plate.r-1.8,5.2+(b.i%4)*.5);let an=Math.atan2(b.d-CD,b.x);if(b.a0===undefined)b.a0=an;b.a0+=dt*.1*b.side;goTo(b,Math.cos(b.a0)*r,CD+Math.sin(b.a0)*r,1);
    if(b.g){const q=barAt(b,0,CD,bar.lo),v=bar.vl*q.al-(b.vd*q.c-b.vx*q.n),t=q.pe/(v||.01);const late=b.err&&rnd()<.75;if(t>.04&&t<(late?.09:.25))b.jb=.1;
      const h=barAt(b,0,CD,bar.hi),th=h.pe/((bar.vh*h.al)||.01);if(h.al>0&&th>-.1&&th<.5&&b.jb>0&&t>.13)b.jb=0}}};

/* ══ Puertas falsas ══ */
const rowsD=[],dSol=[box(0,-6,57.5,9.7,0,{c:'#ffc7d6',s:'#fffdf4'}),box(0,61.5,99,9.7,0,{c:'#b9e4f5',s:'#2447e0'}),box(0,103,146,9.7,0,{c:'#fff6dc',s:'#e8402a'}),box(0,150,216,9.7,0,{c:'#b9a8f2',s:'#fffdf4'})];
const sweeps=[[-4.9,51,2],[4.9,51,-2],[-4.9,93,-2.2],[4.9,93,2.2],[0,138,1.7],[0,161.5,-1.9]].map(([x,d,w],i)=>({x,d,w,r:i<4?4:7.5,a:i}));
[20,31,42,68,77,86,110,119,128,156,168,178,188].forEach((d,i)=>{const l=[0,1,2,3,4,5].map(k=>{const s=box(-8+3.2*k,d-.3,d+.3,1.6,4.4,{th:4.4,door:1,nom:1,row:i,n:k,real:0,tried:0,open:0,bump:0,off:0});dSol.push(s);return s});rowsD.push({d,l})});
export const doors={id:'doors',sweeps,name:'Puertas falsas',tip:'Unas se abren y otras no: lánzate y prueba',limit:150,solids:dSol,posts:sweeps.map(s=>({x:s.x,d:s.d,r:.45,y:0,h:1.3})),rows:rowsD,cam:{D:8.8,H:4.3,cx:.94},checks:[[0,6,0],[32,34,0],[62,64,0],[79,81,0],[103.5,105.5,0],[121,123,0],[150.5,152.5,0],[170,172,0]],fin:{d:199,y:0},home:[0,3,206],flags:1,
  spawn:s=>s?[-8.2+(s%6)*3.3,0,11-Math.floor(s/6)*3.1]:[.2,0,11],
  reset(){rowsD.forEach((r,i)=>{const n=[3,3,2,3,2,2,2,2,1,2,2,1,1][i],q=shuf([0,1,2,3,4,5]).slice(0,n);r.l.forEach((s,k)=>Object.assign(s,{real:q.includes(k)?1:0,tried:0,open:0,bump:0,off:0}))})},
  move(dt){for(const s of sweeps)s.a+=s.w*dt;for(const r of rowsD)for(const s of r.l)s.bump=Math.max(0,s.bump-dt*4)},
  hazards(a){if(a.rank)return;for(const s of sweeps)if(Math.abs(a.d-s.d)<s.r+1&&a.y>-.6&&a.y<.7){const q=barAt(a,s.x,s.d,s.a);if(Math.abs(q.al)<s.r&&Math.abs(q.pe)<.48){const w=Math.sign(s.w*q.al);knock(a,-q.n*w,q.c*w,6.2,5.5,.6)}}
    for(const r of rowsD){const e=r.d-a.d;if(e<0||e>.95)continue;for(const s of r.l)if(!s.off&&Math.abs(a.x-s.x)<1.45&&(a.md>.25||a.vd>3)){
      if(s.real){s.off=1;s.open=1;on.open(s,a)}else if(a.inv<=0){s.bump=1;s.tried=1;on.open(s,a);a.d=r.d-1;knock(a,(a.x-s.x)*.2,-1,6.5,4,.45)}}}},
  brain(b,dt){let r=rowsD.find(r=>r.d>b.d-.2);b.md=1;let tx=clamp(b.lane,-8,8);
    if(r){const op=r.l.filter(s=>s.off);let t;if(op.length&&(b.skill>.35||b.i%3))t=op.reduce((q,s)=>Math.abs(s.x-b.x)<Math.abs(q.x-b.x)?s:q);else{if(b.pr!==r||(b.dr.tried&&!b.dr.real)){const c=r.l.filter(s=>!s.tried);b.pr=r;const near=c.filter(s=>Math.abs(s.x-b.x)<4.5);b.dr=pick(near.length?near:c)||r.l[0]}t=b.dr}
      tx=t.x;if(r.d-b.d<3&&Math.abs(tx-b.x)>1.2)b.md=r.d-b.d<1.6?-.2:.35}
    if(b.g&&!doors.any(b.x,b.d+.6)&&b.d<199)b.jb=.1;b.mx=clamp((tx-b.x)*1.2,-1,1);if(!doors.any(b.x,b.d+3.6)||!doors.any(b.x,b.d)){b.mx*=.2;b.md=1}
    if(b.g&&!b.err)for(const s of sweeps)if(Math.abs(b.d-s.d)<s.r+.5){const q=barAt(b,s.x,s.d,s.a),v=s.w*q.al-(b.vd*q.c-b.vx*q.n),t=q.pe/(v||.01);if(Math.abs(q.al)<s.r+.3&&t>.05&&t<.22)b.jb=.1}},
  any:(x,d)=>dSol.some(s=>!s.door&&Math.abs(d-s.d)<=s.hd)};

/* ══ Robar la pinza ══ */
const tSol=[box(0,CD-12,CD+12,12,0,{c:'#ffe08a',s:'#e8402a'}),box(0,CD-3,CD+3,3,1.5,{th:1.5,c:'#b9a8f2',s:'#fff6dc',bare:1}),box(-7.5,CD+5.7,CD+9.3,1.8,.4,{th:.9,bounce:14,sponge:1}),box(7.5,CD-9.3,CD-5.7,1.8,.4,{th:.9,bounce:14,sponge:1})];
export const tail={id:'tail',name:'Roba la pinza',tip:'Ten una pinza dorada cuando acabe el tiempo',survive:1,soft:1,free:1,steal:1,timed:1,limit:45,cam:{D:11.5,H:7.5,cx:.85},home:[0,5,CD],solids:tSol,checks:[[0,CD-8,0]],c:[0,1,CD],
  posts:[[-7,CD-7],[7,CD+7],[0,CD+8.5],[0,CD-8.5]].map(([x,d])=>({x,d,r:.7,y:0,h:3})),
  spawn:(s,n)=>ring(9)(s,n),move(){},
  begin(){for(const a of shuf(live()).slice(0,G.quota))a.tail=1},
  hazards(a){if(a.tail&&a.y<-3){a.tail=0;const l=live().filter(b=>!b.tail&&b!==a);if(l.length){const b=l.reduce((q,o)=>Math.hypot(o.x-a.x,o.d-a.d)<Math.hypot(q.x-a.x,q.d-a.d)?o:q);b.tail=1;on.tail(b,a)}}},
  brain(b,dt){let vx=0,vd=0;const cx=-b.x,cd=CD-b.d,e=Math.hypot(cx,cd);
    if(b.tail){for(const a of actors)if(a!==b&&!a.out&&!a.tail){const dx=b.x-a.x,dd=b.d-a.d,l=Math.hypot(dx,dd)||1;if(l<8){const k=(8-l)/l;vx+=dx*k;vd+=dd*k}}
      const k=e>8?(e-8)*2.2:.15;vx+=cx/e*k*3+Math.sin(W.T*1.3+b.i)*1.2;vd+=cd/e*k*3+Math.cos(W.T*1.1+b.i*2)*1.2;if(b.g&&rnd()<.012)b.jb=.1}
    else{let t=null,m=99;for(const a of actors)if(a.tail&&!a.out){const l=Math.hypot(a.x-b.x,a.d-b.d)+(a.i*7+b.i*3)%5;if(l<m){m=l;t=a}}if(t){const l=Math.hypot(t.x-b.x,t.d-b.d);vx=t.x+t.vx*l*.06-b.x;vd=t.d+t.vd*l*.06-b.d;if(l<1.9&&rnd()<.05+b.skill*.07)b.gb=.12}
      if(b.g&&t&&t.y>b.y+1&&Math.hypot(vx,vd)<3)b.jb=.1}
    for(const p of tail.posts){const dx=b.x-p.x,dd=b.d-p.d,l=Math.hypot(dx,dd);if(l<1.6){vx+=-dd/l*3+dx;vd+=dx/l*3+dd}}
    const l=Math.hypot(vx,vd)||1;b.mx=vx/l;b.md=vd/l;if(b.g&&e>11&&(b.x*b.mx+(b.d-CD)*b.md)>0){b.mx=cx/e;b.md=cd/e}
    if(b.g&&Math.abs(b.x)<4&&Math.abs(b.d-CD)<4&&b.y<1&&rnd()<.1)b.jb=.1}};

/* ══ Dentro de la lavadora ══ */
const DR=6.5,mkDrum=(d,hd,w,holes,pads)=>({k:'c',x:0,y:0,R:DR,d,hd,w,a:rnd(TAU),holes,pads,hole(u,dd){const f=Math.asin(clamp(u/DR,-1,1))-this.a;for(const h of holes)if(dd>h[1]&&dd<h[2]&&Math.abs(wrap(f-h[0]))<h[3])return true;return false}});
const d1=mkDrum(19.5,7.5,.5,[[.3,16,18.3,.3],[2.4,20.5,22.8,.3],[4.4,16.5,18.8,.3]],[1.3,3.4,5.5]),d2=mkDrum(37.5,7.5,-.68,[[0,33,35.4,.32],[1.6,38.5,40.9,.32],[3.2,33.5,35.9,.32],[4.8,39,41.4,.32]],[.8,2.9,5]);
const pipes=[-5,0,5].map((x,i)=>({x,i,kind:0})),boxes=[-5,0,5].map(x=>box(x,62.7,65.3,1.3,1.7,{th:1.7,mov:1,nom:1,x0:x}));
const LS=[box(0,-7,12,8.5,0,{c:'#fff6dc',s:'#2447e0'}),d1,box(0,27,30,4.6,0,{c:'#ffc21a',s:'#fffdf4',bare:1}),d2,box(0,45,53,8,0,{c:'#b9a8f2',s:'#fff6dc'}),box(0,53,55,8.4,8,{th:9,nom:1,wall:1}),
  box(0,57,75,8,0,{c:'#ffb37a',s:'#fffdf4'}),box(0,75,84.5,8,4.1,{th:6,c:'#fff6dc',s:'#e8402a',bare:1}),box(0,84.5,92,8,10.5,{th:12,c:'#5fc9b8',s:'#fff6dc',bare:1}),box(0,104,112,8,11.5,{th:4,c:'#ffc21a',s:'#fffdf4'}),box(0,112,120,8,18,{th:12,c:'#f58ab0',s:'#fff6dc',bare:1}),box(0,156,166.3,8,18,{c:'#b9a8f2',s:'#fff6dc'}),box(0,185,212,10.5,18,{c:'#fff6dc',s:'#e8402a'})];
const fdisc={k:'d',x:0,d:175.6,r:9,y:18,th:1.1,w:.22,a:0,bar:1.45,ba:0,gone(x,d){const dx=x,dd=d-this.d;if(Math.hypot(dx,dd)<3)return false;return secU(Math.floor(((Math.atan2(dd,dx)-this.a)/TAU%1+1)%1*10))<1.9}};
export const secU=i=>(W.T*.8+i*3.7)%9.25;
LS.push(fdisc,...boxes);
const cloths=[[-5,84.5,4.1,10.5],[0,84.5,4.1,10.5,1],[5,84.5,4.1,10.5],[-5,112,11.5,18,1],[0,112,11.5,18],[5,112,11.5,18,1]].map(([x,d,y0,y1,wet])=>({x,d:d,y0,y1,w:3,wet:wet||0}));
const ropes=[-4.8,0,4.8].map((x,i)=>({x,y:22,d:98,l:9.6,a:.74,w:1.5,p:i*2.1})),hangers=[];[-4.6,0,4.6].forEach((x,l)=>{for(let i=0;i<6;i++)hangers.push({x,l,y:21,d0:117.5,o:i*7,v:4.7,len:42,end:157.6})});
const blocks=[[0,130],[1,130],[1,140],[2,140],[0,149.5],[2,149.5]].map(([l,d])=>({l,x:(l-1)*4.6,d,y:19.6}));
export const lav={id:'lav',name:'Dentro de la lavadora',tip:'Corre, empuja, trepa y cuélgate',limit:200,mantle:1,solids:LS,cloths,ropes,hangers,boxes,blocks,pipes,drums:[d1,d2],disc:fdisc,fin:{d:191,y:18},home:[0,20,198],cam:{D:9.4,H:4.6,cx:.94},
  posts:[{x:0,d:175.6,r:.7,y:18,h:1.6}],checks:[[0,3,0],[27.3,28.4,0],[45.3,47,0],[57.3,59.5,0],[75.3,78,4.1],[84.8,87.5,10.5],[104.3,107,11.5],[112.3,115,18],[156.3,159,18]],flags:1,
  gy:d=>d>112?18:d>104?11.5:d>84?10.5:d>75?4:0,
  zones:[[12,'El tambor','Gira: salta las aletas y los huecos'],[45,'Las tuberías','Entra por la que echa pompas'],[57,'El muro','Empuja una caja y súbete a ella'],[75.5,'¡Sube el agua!','Trepa por la ropa tendida'],[86,'Las cuerdas','Salta a una y suéltate al subir'],[104.5,'Más arriba','Las telas mojadas resbalan'],[112.5,'Perchas voladoras','Cuélgate y cambia de carril'],[156.5,'El centrifugado','Las porciones que parpadean caen']],
  spawn:s=>s?[-6.6+((s-1)%5)*3.3,0,9-Math.floor((s-1)/5)*3]:[0,0,10.4],
  reset(){for(const b of boxes){b.x=b.x0;b.d=64+rnd(-1,1)}const k=shuf([0,1,2]);pipes.forEach((p,i)=>p.kind=k[i]);lav.fl=0;lav.puff=0;const s=rnd()<.5?1:-1;d1.w=.5*s;d2.w=-.68*s;fdisc.bar=1.45*(rnd()<.5?1:-1);ropes.forEach(r=>r.p=rnd(TAU));},
  move(dt){for(const s of lav.drums)s.a+=s.w*dt;fdisc.a+=fdisc.w*dt;fdisc.ba+=fdisc.bar*dt;
    if(!lav.fl&&W.run&&actors.some(a=>!a.out&&a.d>76)){lav.fl=1;on.flood()}
    if(lav.fl)W.wy=Math.min(15.8,W.wy+.36*dt)},
  boxMove(b,dx,dd){const x=clamp(b.x+dx,b.x0-1.1,b.x0+1.1),d=clamp(b.d+dd,58.4,73.66);for(const o of boxes)if(o!==b&&Math.abs(o.x-x)<2.62&&Math.abs(o.d-d)<2.62)return false;const m=Math.abs(x-b.x)+Math.abs(d-b.d)>1e-5;b.x=x;b.d=d;return m},
  hazards(a){if(a.rank)return;const d=a.d;
    for(const s of lav.drums)if(Math.abs(d-s.d)<s.hd&&a.y<7&&a.y>-.8){if(Math.abs(a.x)>DR*.8){a.x=Math.sign(a.x)*DR*.8;a.vx=0}
      const f=Math.asin(clamp(a.x/DR,-1,1)),h=a.y-(DR-Math.sqrt(DR*DR-a.x*a.x));if(h<.62&&h>-.5)for(const p of s.pads)if(Math.abs(wrap(f-s.a-p))*DR<.55)knock(a,Math.sign(s.w),0,6,6,.5)}
    if(d>52.1&&d<53.2&&a.y<2.2&&a.md>.2)for(const p of pipes)if(Math.abs(a.x-p.x)<1.15){const k=p.kind;a.g=false;a.s=null;a.box=null;a.used=(a.used||0)|1<<p.i;
      a.pipe=k===0?{t:0,T:1.5,x0:p.x,y0:.4,d0:53,x:p.x*.6,y:1.4,d:46,v:-5}:k===1?{t:0,T:.9,x0:p.x,y0:.4,d0:53,x:p.x,y:1.2,d:57.6,v:8}:{t:0,T:1.3,x0:p.x,y0:.4,d0:53,x:p.x*.8,y:6,d:76.5,v:4};on.pipe(a,k);return}
    if(a.hang?.k==='h')for(const b of blocks)if(Math.abs(a.x-b.x)<1.3&&Math.abs(d-b.d)<1.15)knock(a,(a.i%3-1)*.2,-1,5,2);
    if(d>166&&d<186&&a.y>17.4&&a.y<18.75){const q=barAt(a,0,fdisc.d,fdisc.ba);if(Math.abs(q.al)<8.7&&Math.abs(q.pe)<.55){const w=Math.sign(fdisc.bar*q.al);knock(a,-q.n*w,q.c*w,7,5.5)}}},
  brain(b,dt){const d=b.d,x=b.x,h=b.hang,lx=clamp(Math.round(b.lane/4),-1,1)*5;let tx=0,go=1;
    if(h){b.mx=0;b.md=1;if(h.k==='c'){b.mx=0;return}
      if(h.k==='r'){b.md=0;if(h.q>(b.err?.28:.42)&&Math.cos(W.T*h.o.w+h.o.p)>0){b.jb=.1;b.md=1}return}
      if(h.k==='h'){b.md=0;const l=h.o.l,bk=blocks.find(q=>q.l===l&&q.d>d&&q.d-d<(b.err?3.5:8));if(bk){const f=[l-1,l+1].filter(q=>q>=0&&q<3&&!blocks.some(o=>o.l===q&&Math.abs(o.d-bk.d)<1));const t=f.length?f[0]:l?l-1:1;b.mx=Math.sign(t-l);b.tl=t;b.jb=.1}else if(d>155)b.jb=.1}return}
    const gnd=(e)=>{for(const s of LS){if(s.k==='b'&&!s.mov&&Math.abs(x-s.x)<=s.hw&&Math.abs(d+e-s.d)<=s.hd&&s.y<b.y+1&&s.y>b.y-3)return true;if(s.k==='c'&&Math.abs(d+e-s.d)<=s.hd&&!s.hole(clamp(x,-5,5),d+e))return true;if(s.k==='d'&&Math.hypot(x,d+e-s.d)<s.r&&!s.gone(x,d+e))return true}return false};
    if(d<45){tx=b.lane*.25;for(const s of lav.drums)if(Math.abs(d-s.d)<s.hd+.5){tx=-Math.sign(s.w)*1.6;if(b.g&&!b.err){const f=Math.asin(clamp(x/DR,-1,1));for(const p of s.pads){const e=wrap(f-s.a-p)*Math.sign(s.w)*DR;if(e>.3&&e<1.5+(b.skill-.5))b.jb=.1}}}if(b.g&&d>11&&!gnd(1))b.jb=.1}
    else if(d<55){if(b.pk===undefined){const kd=rnd()<.45?2:1;b.pk=rnd()<b.skill*.8?pipes.find(p=>p.kind===kd).i:Math.floor(rnd(3))}if(b.used&1<<b.pk&&!b.rp){const o=pipes.filter(p=>!(b.used&1<<p.i));b.pk=(pick(o)||pipes.find(p=>p.kind===1)).i}tx=pipes[b.pk].x;if(d>50&&Math.abs(x-tx)>.9)go=0}
    else if(d<75){const c=boxes[((b.i+(b.sk||0))%3)],at=c.d>72.9;tx=clamp(x,c.x-.8,c.x+.8);if(!b.g&&Math.abs(x-c.x)<1.7&&d>c.d-3)go=1;else
      if(b.y>1.2&&b.g){go=1;if(d>73.2||at)b.jb=.1}
      else if(d>c.d-1.2){tx=c.x+(Math.abs(c.x)>3?-Math.sign(c.x):x>c.x?1:-1)*2.3;go=-.8;if(Math.abs(x-c.x)<1.9)go=0}
      else{if(Math.abs(x-c.x)>1.1&&d>c.d-2.4)go=0;if(at&&b.g&&d>c.d-2.5&&Math.abs(x-c.x)<1.2)b.jb=.1}}
    else if(d<84.6)tx=lx;
    else if(d<104){const r=ropes[b.i%3];tx=r.x;if(b.g&&d>90.4){const q=ropeA(r,W.T+.4*W.k);go=0;if(d<91.1)go=.5;if(q<-.36&&q>-.68&&Math.abs(x-r.x)<.8){go=1;b.jb=.1;b.jgo=1}}else if(!b.g)go=1}
    else if(d<112.1)tx=lx;
    else if(d<156){const l=(b.i+(b.sk||0))%3;if(b.g)b.tl=l;tx=((b.tl??l)-1)*4.6;if(b.g&&d>117.8){go=d<118.9?.5:0;for(const o of hangers)if(o.l===l){const e=hangerD(o,W.T+.36*W.k)-(d+.36*b.spd*.9);if(Math.abs(e)<.7&&Math.abs(x-tx)<.8){go=1;b.jb=.1}}}else if(!b.g)go=b.bd?0:1}
    else{tx=d<184?b.side*4.2:b.lane;if(d>165){if(b.g&&!gnd(1.1)&&d<185){if(d<167.5||gnd(4))b.jb=.1;else go=0}
        if(b.g&&!b.err&&d>166&&d<185){const q=barAt(b,0,fdisc.d,fdisc.ba),v=fdisc.bar*q.al-(b.vd*q.c-b.vx*q.n),t=q.pe/(v||.01);if(t>.06&&t<.24)b.jb=.1}}}
    b.mx=clamp((tx-x)*1.3,-1,1);b.md=go}};
hex.lv=1;race.flags=1;race.cam={D:8.8,H:4.3,cx:.94};
Object.assign(on,{phase(){},crack(){},flood(){}});
export const LEVELS={race,doors,memo,bar,tail,lav,hex,torre,aro,rampa,tabla,arriba,parkour};
// cuántos empiezan y cuántos se salvan cuando la ronda se juega suelta
// para elegir ronda: qué clase de prueba es y lo difícil que resulta
export const CLASE={race:['Carrera',1],doors:['Carrera',0],memo:['Memoria',1],bar:['Supervivencia',1],tail:['Robo',0],lav:['Carrera',2],hex:['Supervivencia',1],torre:['Escalada',2],aro:['Supervivencia',2],rampa:['Carrera',1],tabla:['Supervivencia',2],arriba:['Escalada',2],parkour:['Precisión',2]},DUREZA=['fácil','normal','difícil'];
export const SOLO={race:[24,12],doors:[24,12],memo:[16,6],bar:[12,4],tail:[16,8],lav:[14,7],hex:[10,1],torre:[14,7],aro:[10,1],rampa:[20,10],tabla:[14,5],arriba:[12,6],parkour:[16,8]};
export const CUTS=[14,8,5,1];
export const program=first=>first?['race','memo','torre','aro']:[pick(['race','doors','rampa','parkour']),pick(['memo','bar','tail','tabla']),pick(['lav','torre','arriba']),pick(['hex','aro'])];
// por puntos juegan todos siempre: a la meta llegan todos, hay pinza para la mitad y en el resto gana el último en pie
export const seats=(id,n)=>LEVELS[id].fin?n:LEVELS[id].steal?Math.max(1,Math.floor(n/2)):1;
// puntos de una ronda: el primero suma `n`, el siguiente uno menos… y los empatados, lo mismo. `l` viene ordenada; `tie` dice si dos empatan
export const score=(l,tie)=>{let p=0;return l.map((i,k)=>{if(!k||!tie(l[k-1],i))p=k;return{i,gain:l.length-p,place:p+1}})};
// rondas y plazas para `n` calcetines: con pocos jugadores y sin rivales, el programa se acorta
export function plan(n,id,first){if(id){const[s,q]=SOLO[id];return{prog:[id],cuts:[LEVELS[id].final?1:clamp(Math.round(n*q/s),1,Math.max(1,n-1))]}}
  const r=clamp(n-1,1,4),f=program(first),prog=r===4?f:r===3?[f[0],f[1],f[3]]:r===2?[f[0],f[3]]:[f[3]];let left=n;
  return{prog,cuts:prog.map((_,i)=>left=i===r-1?1:clamp(Math.round(n*CUTS[i]/24),r-i,left-1))}}
