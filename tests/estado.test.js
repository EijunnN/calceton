// La foto binaria tiene que bastar para continuar la ronda exactamente igual que el servidor.
import {test,expect} from 'bun:test';
import {W,seeded} from '../js/map.js';
import {G,actors,seat,resetRound,roundStep,brain,judge,PRE,STEP} from '../js/sim.js';
import {LEVELS,plan} from '../js/levels.js';
import {pack,unpack} from '../js/state.js';
const roster=Array.from({length:24},(_,i)=>({name:'J'+i,hu:i<4,c:0,p:0}));
const bots=a=>brain(a,STEP);
for(const id in LEVELS)test(`${id}: restaurar una foto y seguir da el mismo resultado`,()=>{
  let max=0;
  for(let s=1;s<=3;s++){
    seat(-1,roster);seeded(s,()=>resetRound(LEVELS[id],1,[...Array(LEVELS[id].fin?24:14).keys()]));G.quota=1;G.limit=1e9;
    let n=0;for(let r=0;r<60;r++){
      for(let i=0;i<47;i++)roundStep(++n,bots);
      if(judge())break;
      const foto=pack(n,1);max=Math.max(max,foto.length);const m=n;
      const avanza=()=>{for(let i=1;i<=12;i++)roundStep(m+i,()=>{});return actors.map(a=>a.out?null:[a.x,a.y,a.d,a.f,+!!a.hang,+!!a.pipe])};
      unpack(foto.buffer);const a=avanza();unpack(foto.buffer);const b=avanza();
      expect(b).toEqual(a); // la foto no arrastra nada de lo que hubiera antes
    }}
  expect(max).toBeLessThan(2600);
});
for(const id in LEVELS)test(`${id}: la foto predice lo mismo que el original`,()=>{
  seat(-1,roster);seeded(9,()=>resetRound(LEVELS[id],1,[...Array(LEVELS[id].fin?24:14).keys()]));G.quota=1;
  let n=0,malos=0,total=0;
  for(let r=0;r<50;r++){
    for(let i=0;i<40;i++)roundStep(++n,bots);if(judge())break;
    const foto=pack(n,1),orden=actors.map(a=>[a.mx,a.md]);
    // original: sigue desde el estado vivo con las mismas órdenes
    for(let i=1;i<=9;i++)roundStep(n+i,a=>{});
    const real=actors.map(a=>a.out?null:[a.x,a.y,a.d]);
    unpack(foto.buffer);for(let i=1;i<=9;i++)roundStep(n+i,()=>{});
    actors.forEach((a,i)=>{if(!real[i]&&a.out)return;total++;if(!real[i]||a.out||Math.hypot(a.x-real[i][0],a.y-real[i][1],a.d-real[i][2])>.12)malos++});
    n+=9;
  }
  console.log(id,'desvíos',malos,'de',total);
  expect(malos/total).toBeLessThan(.02);
});
test('las plazas siempre bajan hasta un solo ganador',()=>{
  for(let n=2;n<=24;n++)for(const f of[true,false]){const p=plan(n,null,f);let q=n;for(const c of p.cuts){expect(c).toBeLessThan(q);q=c}expect(q).toBe(1);expect(p.prog.length).toBe(p.cuts.length);expect(LEVELS[p.prog.at(-1)].final).toBe(1)}
  expect(plan(24,null,true).cuts).toEqual([14,8,5,1]);
});
// un rival recordaba la baldosa de la ronda anterior y acababa en una posición imposible
test('cambiar de ronda no arrastra el objetivo de los rivales',()=>{
  const ids=[...Array(10).keys()];seat(-1,roster.map(r=>({...r,hu:false})));
  for(let s=1;s<=60;s++)for(const id of['hex','memo','aro']){
    seeded(s,()=>resetRound(LEVELS[id],2,ids));G.quota=1;
    expect(actors.every(a=>!a.tg)).toBe(true);
    for(let n=1;n<=1500&&!judge();n++)roundStep(n,bots);
    expect(actors.every(a=>Number.isFinite(a.x+a.y+a.d))).toBe(true);
  }
},20000);
