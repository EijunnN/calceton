// Juego en línea: conexión con la sala y predicción. El servidor manda; aquí se adelanta la partida para que tus
// órdenes se vean al instante y, con cada foto que llega, se rebobina y se vuelve a simular hasta el presente.
import {W,clamp} from './map.js';
import {on,actors,me,applyInput,roundStep} from './sim.js';
import {unpack,peek} from './state.js';
export const ONLINE='online' in document.documentElement.dataset;
export const net={live:false,room:null,id:0,rtt:80,n:0,rid:0,fix:0,h:{},open:()=>ws?.readyState===1,dbg:()=>({S,P:net.n,rate,lead:lead[me.i],m:marg.length?Math.min(...marg):0,rtt:net.rtt,fix:net.fix})};
let ws=null,tries=0,want=null,pingT=0,pend=[];
const KEY='calceton-sala',mem={get(){try{return JSON.parse(sessionStorage.getItem(KEY)||'null')}catch{return null}},set(v){try{v?sessionStorage.setItem(KEY,JSON.stringify(v)):sessionStorage.removeItem(KEY)}catch{}}};
export const seatSaved=()=>mem.get();
export function send(m){if(ws?.readyState===1)ws.send(m instanceof Uint8Array?m:JSON.stringify(m));else if(!(m instanceof Uint8Array)){if(m.t!=='ping'&&m.t!=='lista')pend=pend.filter(q=>q.t!==m.t);pend.push(m);connect()}}
export function connect(){if(ws&&ws.readyState<2)return;const s=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');s.binaryType='arraybuffer';
  s.onopen=()=>{tries=0;const k=mem.get();if(want&&k){s.send(JSON.stringify({t:'entrar',code:k.code,tok:k.tok,back:1}));pend=[]}for(const m of pend)s.send(JSON.stringify(m));pend=[];ping()};
  s.onmessage=e=>{if(ws!==s)return;if(typeof e.data!=='string'){if(net.live&&peek(e.data).rid===net.rid)snap=e.data;return}const m=JSON.parse(e.data);(MSG[m.t]||(()=>{}))(m)};
  s.onclose=e=>{if(ws!==s)return;ws=null;net.up=false;if(e.code===4001){gone();return}
    if(want&&tries<9){tries++;net.h.lost?.(true);setTimeout(connect,Math.min(4000,400*tries))}else{const w=want;pend=[];gone();net.h.failed?.(!!w)}}}
const gone=()=>{want=null;net.room=null;net.live=false;mem.set(null)};
export function leave(){send({t:'salir'});gone();const s=ws;ws=null;setTimeout(()=>s?.close(),200)}
const ping=()=>send({t:'ping',x:Math.round(performance.now())});setInterval(()=>{if(ws?.readyState===1)ping()},2000);
const MSG={pong(m){const r=performance.now()-m.x;net.rtt+=(r-net.rtt)*(r<net.rtt?.6:.25)},
  dentro(m){want=m.code;net.id=m.id;mem.set({code:m.code,tok:m.tok});net.up=true;net.h.lost?.(false)},
  // lo que el anfitrión acaba de tocar manda sobre las respuestas atrasadas
  sala(m){for(const k in net.own){const o=net.own[k];if(performance.now()-o.t>1000||net.room?.code!==m.code)delete net.own[k];else if(k==='pub')m.pub=o.v;else m.opc[k]=o.v}net.room=m;net.h.room?.(m)},lista(m){net.h.list?.(m.l)},
  error(m){if(m.k==='back')gone();net.h.error?.(m)},fuera(m){gone();net.h.out?.(m.m)},aviso(m){net.h.note?.(m.m,m.salir)},
  ronda(m){net.live=true;net.rid=m.rid;snap=null;net.n=0;S=-1;acc=0;fired.clear();ht.fill(-1);marg=[];rate=1;sendQ=[];net.stall=false;net.h.round?.(m)},
  ev(m){if(m.rid===net.rid&&net.live)for(const[k,...a]of m.l)serverEvent(k,a,m.n)},
  fin(m){if(m.rid===net.rid&&net.live)net.h.fin?.(m)}};

/* ── avisos: los que solo decide el servidor y los que se adelantan sin repetirse ── */
const real={},ONLY=new Set(['finish','lose','spin','tail','flood','gone']),GAP={sfx:18,bounce:15,hit:30,grab:15,pipe:30,open:25,pop:90,land:8,splash:45,phase:30,crack:8};
const fired=new Map();let tick=0,replay=false;
const keyOf=(k,a)=>k==='sfx'?'s'+a[0]:k==='splash'?'w'+(a[3]?.i??''):k==='open'?`o${a[0].row}-${a[0].n}`:k==='phase'?'f'+a[0]:k==='pop'||k==='crack'?k+a[0].i:k+a[0].i+(a[1]===undefined?'x':'');
const fresh=(k,a,n)=>{const q=keyOf(k,a),l=fired.get(q);if(l!==undefined&&Math.abs(n-l)<GAP[k])return false;fired.set(q,n);return true};
export function hook(){for(const k of Object.keys(on)){const f=real[k]=on[k];on[k]=(...a)=>{if(!net.live)return f(...a);if(ONLY.has(k))return;if(!(k in GAP)){if(!replay)f(...a);return}if(fresh(k,a,tick))f(...a)}}}
function serverEvent(k,a,n){const l=W.lv,A=actors[a[0]];let g;
  if(k==='splash')g=[a[1],a[2],A.me,A];else if(k==='pop')g=[l.hexs?.[a[0]]];else if(k==='open'){g=[l.rows?.[Math.floor(a[0]/6)]?.l[a[0]%6],actors[a[1]]]}else if(k==='tail')g=[A,actors[a[1]]];else if(k==='pipe')g=[A,a[1]??undefined];else if(k==='phase'||k==='flood')g=a;else g=[A];
  if(k!=='flood'&&!g[0]&&k!=='splash')return;if(k==='grab'&&!A.hang)return;
  if(ONLY.has(k))return real[k]?.(...g);if(!fresh(k,g,n))return;real[k](...g);if(k==='hit'&&A.me){real.sfx('hit');real.shake(.5);real.buzz(40)}}

/* ── predicción ── */
const H=256,hx=new Int8Array(H),hy=new Int8Array(H),hf=new Uint8Array(H),ht=new Int32Array(H).fill(-1);
let snap=null,S=-1,acc=0,rate=1,marg=[],sendQ=[];const lead=[],from=new Float64Array(actors.length*4),was=[];
const drive=a=>{if(!a.me||a.rank)return;const i=tick&H-1;if(ht[i]===tick)applyInput(a,hx[i],hy[i],hf[i])};
const sim=(n,re)=>{tick=n;replay=re;roundStep(n,drive)};
function reconcile(){
  const b=snap;snap=null;const{n}=peek(b),first=S<0,ahead=Math.ceil(net.rtt*.06)+4;let P=net.n;
  if(!first&&n<=S)return;
  actors.forEach((a,i)=>{was[i]=!a.out;from[i*4]=a.x;from[i*4+1]=a.y;from[i*4+2]=a.d;from[i*4+3]=a.f});
  S=unpack(b,lead);const jump=first||n>=P||P-n>75;if(jump)P=n+ahead;
  for(let i=n+1;i<=P;i++)sim(i,true);
  let worst=0;actors.forEach((a,i)=>{const x=from[i*4]-a.x,y=from[i*4+1]-a.y,d=from[i*4+2]-a.d,l=Math.hypot(x,y,d);
    if(first||jump||!was[i]||a.out||l>4){a.ox=a.oy=a.od=a.of=0;return}if(a.me)worst=l;
    a.ox+=x;a.oy+=y;a.od+=d;const f=from[i*4+3]-a.f;a.of+=Math.atan2(Math.sin(f),Math.cos(f))});
  net.fix+=(worst-net.fix)*.1;net.n=P;
  // reloj: que tus órdenes lleguen al servidor un poco antes de hacer falta, ni tarde ni demasiado pronto
  if(jump)marg=[];else{marg.push(lead[me.i]);if(marg.length>16)marg.shift()}
  const m=marg.length>3?Math.min(...marg):2;rate=m<1?1+Math.min(.12,(1.5-m)*.03):m>4?1-Math.min(.08,(m-4)*.02):1}
// avanza la partida; `gather` da las órdenes de este paso y `each` recibe cada paso nuevo. Devuelve la fracción para interpolar
export function advance(dt,gather,each){
  if(snap)reconcile();if(S<0)return 1;
  acc=Math.min(acc+dt*rate,.15);
  while(acc>=1/60){if(net.n-S>75){acc=0;net.stall=true;break}net.stall=false;acc-=1/60;const n=net.n=net.n+1,i=n&H-1,[x,y,f]=gather();hx[i]=Math.round(clamp(x,-1,1)*127);hy[i]=Math.round(clamp(y,-1,1)*127);hf[i]=f;ht[i]=n;
    sendQ.push(n);if(sendQ.length>1)ship();sim(n,false);each(n)}
  for(const a of actors){const k=Math.exp(-dt*(a.me?14:9));a.ox*=k;a.oy*=k;a.od*=k;a.of*=k}
  return clamp(acc*60,0,1)}
function ship(){const c=sendQ.length,b=new Uint8Array(6+c*3),v=new DataView(b.buffer);b[0]=1;v.setUint32(1,sendQ[0]);b[5]=c;sendQ.forEach((n,k)=>{const i=n&H-1;v.setInt8(6+k*3,hx[i]);v.setInt8(7+k*3,hy[i]);b[8+k*3]=hf[i]});sendQ=[];if(ws?.readyState===1)ws.send(b)}
