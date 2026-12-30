// Una partida en marcha, en su propio hilo: manda ella. Simula a 60 pasos por segundo y reparte fotos del estado.
import {W,seeded} from '../js/map.js';
import {G,actors,on,seat,resetRound,roundStep,applyInput,brain,judge,through,PRE,STEP,NAMES} from '../js/sim.js';
import {LEVELS,SOLO,plan,program,seats,score} from '../js/levels.js';
import {pack} from '../js/state.js';
const CADA=3,FIESTA=9,ULTIMA=8; // pasos entre fotos; segundos entre rondas y tras la final
const say=(m,to)=>postMessage({m,to}),live=[],inq=[],last=[],lead=[];
let roster,show,rid=0,n=0,evs=[],phase='',wait=0,ids,humansDone=0,board=[],round=null;const tot={};

const E=(...a)=>evs.push(a);
Object.assign(on,{splash:(x,d,m,a)=>E('splash',a.i,+x.toFixed(1),+d.toFixed(1)),bounce:a=>E('bounce',a.i),hit:a=>E('hit',a.i),spin:a=>E('spin',a.i),finish:a=>E('finish',a.i),lose:a=>E('lose',a.i),
  pop:h=>E('pop',h.i),grab:a=>E('grab',a.i),tail:(a,b)=>E('tail',a.i,b?b.i:-1),pipe:(a,k)=>E('pipe',a.i,k),open:(s,a)=>E('open',s.row*6+s.n,a.i),flood:()=>E('flood'),phase:p=>E('phase',p)});

// órdenes: 1 byte de tipo, 4 del primer paso, 1 de cuántos y 3 por paso (x, avance, botones)
function input(s,b){
  if(!inq[s]||b.length<9||b[0]!==1)return;const v=new DataView(b.buffer,b.byteOffset,b.length),t=v.getUint32(1),c=Math.min(b[5],16);if(b.length!==6+c*3)return;
  for(let i=0;i<c;i++){const k=t+i,q=[v.getInt8(6+i*3),v.getInt8(7+i*3),b[8+i*3]&7];if(k>n+90)break;
    if(k>n)inq[s].set(k,q);else{ // llegó tarde: se aplica ya, sin perder los botones
      const l=last[s];l[0]=q[0];l[1]=q[1];l[2]|=q[2]}}
  lead[s]=t+c-1-n;last[s].t=n}
function drive(a){
  if(a.rank||!a.hu||!live[a.i]){brain(a,STEP);return}
  const l=last[a.i],q=inq[a.i].get(n);if(q){inq[a.i].delete(n);l[0]=q[0];l[1]=q[1];l[2]|=q[2]}
  else if(n-l.t>45)l[0]=l[1]=0;
  applyInput(a,l[0],l[1],l[2]);l[2]=0}
function begin(){
  const id=show.prog[show.r],seed=Math.floor(Math.random()*4294967296),q=show.pts?seats(id,ids.length):show.cuts[show.r],lv=LEVELS[id];rid=rid%250+1;n=0;evs=[];humansDone=0;
  G.quota=q;G.pts=show.pts;seeded(seed,()=>resetRound(lv,show.level,ids));
  for(let i=0;i<24;i++){inq[i]=new Map();last[i]=Object.assign([0,0,0],{t:0});lead[i]=0;actors[i].hu=!!roster[i].hu&&live[i]}
  round={t:'ronda',rid,id,seed,ids,quota:q,level:show.level,r:show.r,of:show.prog.length,solo:show.solo,pts:show.pts,roster};phase='juego';postMessage({ronda:round})}
function finish(quick){
  const ok=through().map(a=>a.i),final=show.r>=show.prog.length-1||!show.pts&&ok.length<2;
  // los que caen aquí quedan por detrás de los que siguen, ordenados por lo que aguantaron
  const out=ids.filter(i=>!ok.includes(i)).sort((a,b)=>(actors[b].at??999)-(actors[a].at??999)||(W.lv.fin?actors[b].prog-actors[a].prog:0));
  if(show.pts)return tally(ok,out,final,quick);
  const pos=[...ok,...out];out.forEach((i,k)=>{if(roster[i].pid)board.push({pid:roster[i].pid,slot:i,r:show.r,place:ok.length+k+1})});
  if(final)ok.forEach((i,k)=>{if(roster[i].pid)board.push({pid:roster[i].pid,slot:i,r:show.r+1,place:k+1})});
  const left=ok.some(i=>roster[i].pid),end=final||!left;ids=ok;wait=(end?ULTIMA:FIESTA)/STEP;phase=end?'final':'pausa';
  flush();say({t:'fin',rid,n,quick,ok,pos,end,champ:final?ok[0]??-1:-1,next:end?null:{id:show.prog[show.r+1],en:FIESTA},board:end?board.sort((a,b)=>a.place-b.place):null});
  if(end)postMessage({end:1,champ:final&&roster[ok[0]]?.pid||0})}
// sin rivales no se elimina a nadie: cada ronda reparte puntos y gana quien más sume
function tally(ok,out,final,quick){
  const good=new Set(ok),pos=[...ok,...out].filter(i=>ids.includes(i)),lv=W.lv,l=score(pos,(a,b)=>!lv.fin&&good.has(a)===good.has(b)&&(good.has(a)||actors[a].at===actors[b].at));
  for(const q of l)q.tot=tot[q.i]=(tot[q.i]||0)+q.gain;
  const end=final||ids.length<2,tab=l.sort((a,b)=>b.tot-a.tot||a.place-b.place).map(q=>[q.i,q.gain,q.tot,q.place]),champ=end&&tab.length?tab[0][0]:-1;
  wait=(end?ULTIMA:FIESTA)/STEP;phase=end?'final':'pausa';flush();
  say({t:'fin',rid,n,quick,ok,pos,end,champ,next:end?null:{id:show.prog[show.r+1],en:FIESTA},board:null,tab});
  if(end)postMessage({end:1,champ:roster[champ]?.pid||0})}
// quien se va deja de contar en el acto
function gone(i){ids=ids.filter(k=>k!==i);const a=actors[i];if(phase!=='juego'||a.out)return;
  if(a.tail){a.tail=0;const b=ids.map(k=>actors[k]).find(b=>!b.out&&!b.tail);if(b)b.tail=1}
  if(!a.rank){a.out=1;a.y=-90;G.alive--;G.n--;if(W.lv.fin)G.quota--}}
function flush(){const b=pack(n,rid,lead);if(evs.length){say({t:'ev',rid,n,l:evs});evs=[]}postMessage(b,[b.buffer])}
function step(){
  roundStep(++n,drive);
  if(phase==='juego'){if(judge())finish(false);
    else if(n>PRE&&!ids.some(i=>roster[i].pid&&!actors[i].out&&!actors[i].rank)&&++humansDone>210){
      // ya no queda nadie con la suerte por decidir: el resto se resuelve de golpe
      while(!judge()&&n<PRE+400*60)roundStep(++n,drive);evs=[];finish(true)}
    else if(n%CADA===0)flush()}
  else{if(--wait<=0){if(phase==='final'){clearInterval(loop);postMessage({bye:1});return true}show.r++;begin();return}if(n%CADA===0)flush()}}
let loop,t0=0,acc=0;
onmessage=({data:d})=>{
  if(d.in!==undefined)return input(d.in,d.b);
  if(d.live!==undefined){live[d.live]=d.v;if(actors[d.live]&&roster[d.live].pid)actors[d.live].hu=d.v;if(inq[d.live])inq[d.live].clear();if(d.quit){roster[d.live]={...roster[d.live],pid:0,hu:false};if(show.pts)gone(d.live)}return}
  // arranque: primero las personas y luego rivales hasta llenar
  const {people,opc,first}=d,id=opc.mode||null,base=id?SOLO[id][0]:24,bots=opc.bots||people.length<2,total=Math.min(24,bots?Math.max(base,people.length):people.length);
  const used=new Set(people.map(p=>p.name.toLowerCase())),free=NAMES.filter(x=>!used.has(x.toLowerCase())).sort(()=>Math.random()-.5);
  roster=Array.from({length:24},(_,i)=>{const p=people[i];live[i]=!!p?.on;return p?{pid:p.id,name:p.name,c:p.c,p:p.p,w:p.w,hu:true}:{pid:0,name:free[i-people.length]||'Calcetín',c:(i*3+Math.floor(i/7))%8,p:(i*7+Math.floor(i/4))%4,hu:false}});
  ids=[...Array(total).keys()];seat(-1,roster);show={...plan(total,id,first),r:0,level:opc.level,solo:!!id,pts:!id&&!bots};if(show.pts)show.prog=program(first);begin();
  t0=performance.now();loop=setInterval(()=>{const t=performance.now();acc+=Math.min(250,t-t0)/1000;t0=t;while(acc>=STEP){acc-=STEP;if(step())break}},4)};
