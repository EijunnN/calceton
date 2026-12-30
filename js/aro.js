// El último aclarado: tres anillos que giran, baldosas que se rompen a la segunda pisada y un brazo que barre cada piso.
import {W,TAU,rnd,clamp,lerp} from './map.js';
import {G,on,actors,knock} from './sim.js';
import {CD,goTo,ring,barAt,wrap} from './kit.js';
export const R0=6.2,LW=2.8,R1=R0+3*LW,CN=[18,24,30],FY=[12,5.5,-1];
const tiles=[],by=FY.map((y,f)=>CN.map((n,l)=>Array.from({length:n},(_,j)=>{const s={k:'d',x:0,d:CD,y,f,l,j,n,i:tiles.length,w:0,off:0,t:0,hp:2,wear:0};tiles.push(s);return s})));
export const where=(s,b=0)=>{const a=(s.j+.5)/s.n*TAU+aro.a[s.f]-aro.v[s.f]*b,r=R0+LW*(s.l+.5);return[Math.cos(a)*r,CD+Math.sin(a)*r]};
const tileAt=(f,x,d)=>{const e=d-CD,r=Math.hypot(x,e),l=Math.floor((r-R0)/LW);if(l<0||l>2)return null;const n=CN[l];return by[f][l][Math.floor(((Math.atan2(e,x)-aro.a[f])/TAU%1+1)%1*n)%n]};
export const aro={id:'aro',name:'El último aclarado',tip:'Todo gira y cada baldosa aguanta dos pisadas',survive:1,free:1,final:1,limit:200,cam:{D:12,H:8.5,cx:.9},camP:{D:15,H:12,cx:.9},home:[0,16,CD],solids:[],hexs:tiles,checks:[[0,CD-10,13]],c:[0,12,CD],a:[0,0,0],v:[0,0,0],b:[0,0,0],bv:[0,0,0],u:0,sg:1,
  spawn:(s,n)=>ring(R0+LW*1.5,CD,12)(s,n),
  ground(x,y,d){for(let f=0;f<3;f++){if(FY[f]>y+.45)continue;const s=tileAt(f,x,d);if(s&&!s.off)return{h:FY[f],s}}return null},
  reset(){aro.u=0;aro.sg=rnd()<.5?1:-1;for(let f=0;f<3;f++){aro.a[f]=rnd(TAU);aro.v[f]=0;aro.b[f]=-Math.PI/2+Math.PI/12;aro.bv[f]=0}for(const s of tiles)Object.assign(s,{off:0,t:0,hp:2,wear:0,w:0})},
  move(dt){if(!W.run)return;const u=aro.u+=dt;
    for(let f=0;f<3;f++){const g=aro.sg*(f%2?-1:1);aro.v[f]=lerp(aro.v[f],g*lerp(.2,.5,clamp(u/70,0,1)),1-Math.exp(-dt*1.2));aro.a[f]+=aro.v[f]*dt;
      aro.bv[f]=lerp(aro.bv[f],u>6?-g*lerp(.75,1.5,clamp((u-6)/70,0,1)):0,1-Math.exp(-dt));aro.b[f]+=aro.bv[f]*dt}
    for(const s of tiles){s.w=aro.v[s.f];if(s.t>0&&!s.off&&(s.t-=dt)<=0){s.off=1;on.pop(s)}}},
  crown(a){let f=0;while(f<2&&FY[f]>a.y+1)f++;const o=by[f].flat().sort((p,q)=>{const A=where(p),B=where(q);return Math.hypot(A[0]-a.x,A[1]-a.d)-Math.hypot(B[0]-a.x,B[1]-a.d)}).slice(0,14);for(const s of o){s.off=0;s.t=0;s.hp=Math.max(1,s.hp)}for(let i=0;i<3;i++)aro.v[i]=aro.bv[i]=0;for(const s of tiles)s.w=0;
    if(a.y<FY[f]+.1||!a.g){[a.x,a.d]=where(o[0]);a.y=FY[f]+.05;a.vy=a.vx=a.vd=0}},
  touch(a,s){if(!W.run||a.rank)return;s.wear+=1/60;
    if(a.lt!==s||s.wear>1.3){s.wear=0;if(--s.hp<=0&&!s.t)s.t=lerp(.5,.3,clamp(aro.u/80,0,1));else if(s.hp>0)on.crack(s,a)}a.lt=s},
  hazards(a){if(a.rank||a.out)return;for(let f=0;f<3;f++){if(Math.abs(aro.bv[f])<.3||a.y<FY[f]-.6||a.y>FY[f]+.74)continue;const q=barAt(a,0,CD,aro.b[f]);if(q.al>R0-.4&&q.al<R1+.3&&Math.abs(q.pe)<.46){const w=Math.sign(aro.bv[f]);knock(a,-q.n*w+q.c*.35,q.c*w+q.n*.35,6.6,6,.65)}}},
  brain(b,dt){if(!b.g){if(b.tg){const[x,d]=where(b.tg);goTo(b,x,d,2)}return}const s=b.s;if(!s||s.l===undefined)return;
    {const q=barAt(b,0,CD,aro.b[s.f]),v=(aro.bv[s.f]-s.w)*W.k*q.al-(b.vd*q.c-b.vx*q.n),t=q.pe/(v||.01);if(q.al>0&&t>.04&&t<(b.err?.1:.24)){b.jb=.1;return}}
    let D=b.tg?Math.hypot(where(b.tg)[0]-b.x,where(b.tg)[1]-b.d):9;const atT=D<.6;
    if(!b.tg||b.tg.off||b.tg.f!==s.f||atT){
      // apura cada baldosa antes de moverse
      if(atT&&s===b.tg&&!s.t&&s.wear<1.02+b.skill*.12&&rnd()<b.skill){b.mx=b.md=0;return}
      if(atT&&s===b.tg&&s.t>.42-b.skill*.12&&rnd()<b.skill){b.mx=b.md=0;return}
      let best=null,bs=-99;for(const l of by[s.f])for(const o of l){if(o===s||o.off)continue;const[x,d]=where(o),e=Math.hypot(x-b.x,d-b.d);if(e>6.2)continue;let k=(o.t?-5:0)+o.hp*.9-Math.abs(e-2.8)*.55-Math.abs(o.l-1)*.25+rnd(3*(1.05-b.skill));for(const a of actors)if(a!==b&&!a.out&&Math.abs(a.y-o.y)<2&&Math.hypot(a.x-x,a.d-d)<1.6)k-=1.2;if(k>bs){bs=k;best=o}}
      b.tg=best}
    if(!b.tg){b.mx=Math.sin(b.f);b.md=Math.cos(b.f);return}
    const[x,d]=where(b.tg);D=goTo(b,x,d,3);const n=Math.hypot(b.mx,b.md)||1;if(D>1.2&&!aro.ground(b.x+b.mx/n*.85,b.y,b.d+b.md/n*.85)?.s||D>3.4&&rnd()<.25)b.jb=.1}};
