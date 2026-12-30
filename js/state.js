// Foto binaria de una ronda en marcha. El servidor la escribe (`pack`) y el navegador la restaura (`unpack`).
import {W,rows,discs,clamp} from './map.js';
import {G,actors} from './sim.js';
import {LEVELS} from './levels.js';
const B=new ArrayBuffer(8192),O=new DataView(B),U=new Uint8Array(B);let o=0,I=O;
const u8=v=>{O.setUint8(o,v);o+=1},u16=v=>{O.setUint16(o,v);o+=2},f32=v=>{O.setFloat32(o,v);o+=4},i16=v=>{O.setInt16(o,clamp(Math.round(v*1000),-32768,32767));o+=2};
const U8=()=>I.getUint8(o++),U16=()=>{o+=2;return I.getUint16(o-2)},F32=()=>{o+=4;return I.getFloat32(o-4)},I16=()=>{o+=2;return I.getInt16(o-2)/1000};
const bits=(l,f)=>{for(let i=0;i<l.length;i+=8){let b=0;for(let j=0;j<8&&i+j<l.length;j++)if(f(l[i+j]))b|=1<<j;u8(b)}},BITS=(l,f)=>{for(let i=0;i<l.length;i+=8){const b=U8();for(let j=0;j<8&&i+j<l.length;j++)f(l[i+j],b>>j&1)}};
const few=(l,is,w)=>{const q=l.filter(is);u16(q.length);for(const s of q){u16(l.indexOf(s));w(s)}},FEW=(l,r)=>{for(let n=U16();n>0;n--)r(l[U16()])};
// cada suelo lleva su número para poder nombrarlo en la foto
for(const k in LEVELS){const l=LEVELS[k];(l.hexs||l.solids).forEach((s,i)=>s.ix=i)}
const floor=i=>i===65535?null:(W.lv.hexs||W.lv.solids)[i];
const PH=['wait','show','swap','ask','drop','back'],soaps=rows.flatMap(r=>r.s),doorL=LEVELS.doors.rows.flatMap(r=>r.l),{memo,bar,doors,hex,lav,aro}=LEVELS;
// lo que cambia en cada escenario además del reloj
const pkT={
  race:[()=>{for(const s of discs){f32(s.a);f32(s.ba)}for(const s of soaps)f32(s.wear);bits(soaps,s=>s.occ)},
    ()=>{for(const s of discs){s.a=F32();s.ba=F32()}for(const s of soaps)s.wear=F32();const q=[];BITS(soaps,(s,b)=>q.push(b));return()=>soaps.forEach((s,i)=>s.occ=q[i])}],
  doors:[()=>{for(const s of doors.sweeps)f32(s.a);bits(doorL,s=>s.off);bits(doorL,s=>s.tried);few(doorL,s=>s.bump>0,s=>i16(s.bump))},
    ()=>{for(const s of doors.sweeps)s.a=F32();BITS(doorL,(s,b)=>{s.off=s.open=b;s.bump=0});BITS(doorL,(s,b)=>s.tried=b);FEW(doorL,s=>s.bump=I16())}],
  memo:[()=>{const m=memo;u8(PH.indexOf(m.ph));f32(m.pt);f32(m.len||1);u8(m.wave);u8(m.want+1);u8((m.next??-1)+1);u8(m.sw);u8(m.swaps.length);for(const t of m.swaps)u8(t.i);for(const t of m.tiles)u8(t.item|t.up<<3|t.bad<<4|t.off<<5)},
    ()=>{const m=memo;m.ph=PH[U8()];m.pt=F32();m.len=F32();m.wave=U8();m.want=U8()-1;m.next=U8()-1;m.sw=U8();m.swaps=Array.from({length:U8()},()=>m.tiles[U8()]);for(const t of m.tiles){const b=U8();t.item=b&7;t.up=b>>3&1;t.bad=b>>4&1;t.off=b>>5&1;t.y=0}}],
  bar:[()=>{for(const k of['u','lo','hi','vl','vh'])f32(bar[k])},()=>{for(const k of['u','lo','hi','vl','vh'])bar[k]=F32()}],
  tail:[()=>{},()=>{}],torre:[()=>{},()=>{}],rampa:[()=>{},()=>{}],arriba:[()=>{},()=>{}],parkour:[()=>{},()=>{}],tabla:[()=>f32(LEVELS.tabla.u),()=>{LEVELS.tabla.u=F32()}],
  aro:[()=>{f32(aro.u);for(const l of[aro.a,aro.v,aro.b,aro.bv])l.forEach(f32);bits(aro.hexs,h=>h.off);bits(aro.hexs,h=>h.hp>1);few(aro.hexs,h=>h.t>0&&!h.off,h=>f32(h.t));few(aro.hexs,h=>h.wear>0&&!h.off,h=>f32(h.wear))},
    ()=>{aro.u=F32();for(const l of[aro.a,aro.v,aro.b,aro.bv])for(let i=0;i<3;i++)l[i]=F32();BITS(aro.hexs,(h,b)=>{h.off=b;h.t=0;h.wear=0;h.w=aro.v[h.f]});BITS(aro.hexs,(h,b)=>h.hp=b?2:h.off?0:1);FEW(aro.hexs,h=>{h.t=F32();h.hp=0});FEW(aro.hexs,h=>h.wear=F32())}],
  lav:[()=>{for(const s of lav.drums)f32(s.a);f32(lav.disc.a);f32(lav.disc.ba);u8(lav.fl);for(const b of lav.boxes){f32(b.x);f32(b.d)}},
    ()=>{for(const s of lav.drums)s.a=F32();lav.disc.a=F32();lav.disc.ba=F32();lav.fl=U8();for(const b of lav.boxes){b.x=F32();b.d=F32()}}],
  hex:[()=>{f32(hex.u);bits(hex.hexs,h=>h.off);few(hex.hexs,h=>h.t>0&&!h.off,h=>f32(h.t));few(hex.hexs,h=>h.thick&&(h.hp<3||h.wear>0),h=>{u8(Math.max(0,h.hp));f32(h.wear)})},
    ()=>{hex.u=F32();BITS(hex.hexs,(h,b)=>{h.off=b;h.t=0;h.wear=0;h.hp=h.thick?3:1});FEW(hex.hexs,h=>h.t=F32());FEW(hex.hexs,h=>{h.hp=U8();h.wear=F32()})}]};
// relojes del cuerpo: solo viajan los que están en marcha
const TM=['jb','db','co','stun','inv','dive','flat','hc','gb','gt','gc','held','spin','bd'];
const HK=['c','r','h','m'],hl=k=>k==='c'?W.lv.cloths:k==='r'?W.lv.ropes:W.lv.hangers,HM=['t','x0','y0','d0','x','y','d'],PK=['t','T','x0','y0','d0','x','y','d','v'];
function putA(a){
  if(a.out){u16(1);return}
  u16(a.g<<1|(a.tail?4:0)|(a.hang?8:0)|(a.pipe?16:0)|(a.hu?32:0)|(a.box?64:0)|(a.rank?128:0));
  i16(a.x);i16(a.y);O.setUint16(o,clamp(Math.round((a.d+10)*200),0,65535));o+=2;i16(a.vx);i16(a.vy);i16(a.vd);i16(Math.atan2(Math.sin(a.f),Math.cos(a.f)));
  O.setInt8(o++,Math.round(clamp(a.mx,-1,1)*127));O.setInt8(o++,Math.round(clamp(a.md,-1,1)*127));u8(a.cp);u8(a.rs);u16(a.s?a.s.ix:65535);
  let m=0;TM.forEach((k,i)=>{if(k==='bd'?a.bd:a[k]>0)m|=1<<i});u16(m);TM.forEach((k,i)=>{if(m>>i&1)i16(a[k])});
  if(a.rank){u8(a.rank);f32(a.time)}if(a.box)u8(W.lv.boxes.indexOf(a.box));if(W.lv.hexs)u16(a.lt?a.lt.ix:65535);
  if(a.hang){const h=a.hang;u8(HK.indexOf(h.k));if(h.k==='m')for(const k of HM)f32(h[k]);else{u8(hl(h.k).indexOf(h.o));f32(h.s||0);f32(h.q||0);f32(h.v||0)}}
  if(a.pipe)for(const k of PK)f32(a.pipe[k])}
function getA(a){
  const b=U16();if(b&1){a.out=1;a.y=-90;a.x=0;a.hang=a.pipe=a.box=null;return}
  a.out=0;a.g=!!(b&2);a.tail=b&4?1:0;a.hu=!!(b&32);
  a.x=I16();a.y=I16();a.d=U16()/200-10;a.vx=I16();a.vy=I16();a.vd=I16();a.f=I16();a.mx=I.getInt8(o++)/127;a.md=I.getInt8(o++)/127;a.cp=U8();a.rs=U8();a.s=floor(U16());
  const m=U16();TM.forEach((k,i)=>a[k]=m>>i&1?I16():0);a.rank=0;if(b&128){a.rank=U8();a.time=F32()}a.box=b&64?W.lv.boxes[U8()]:null;if(W.lv.hexs)a.lt=floor(U16());
  a.hang=null;if(b&8){const k=HK[U8()];if(k==='m'){a.hang={k};for(const q of HM)a.hang[q]=F32()}else{const q=hl(k)[U8()];a.hang={k,o:q,s:F32(),q:F32(),v:F32()}}}
  a.pipe=null;if(b&16){a.pipe={};for(const k of PK)a.pipe[k]=F32()}
  a.prog=a.rank?1000-a.rank:W.lv.prog?W.lv.prog(a):a.d}
// `lead[i]`: con cuántos pasos de adelanto llegan las órdenes de cada jugador
export function pack(n,rid,lead){o=0;I=O;u8(rid);O.setUint32(o,n);o+=4;O.setFloat64(o,W.T);o+=8;f32(W.k);f32(W.wy);f32(G.clock);u8(W.run|W.spin<<1|(G.ended?4:0));u8(G.finished);u8(G.alive);
  for(let i=0;i<actors.length;i++)O.setInt8(o++,clamp(lead?.[i]??0,-100,100));pkT[W.lv.id][0]();for(const a of actors)putA(a);return U.slice(0,o)}
export const peek=b=>{const v=new DataView(b);return{rid:v.getUint8(0),n:v.getUint32(1)}};
export function unpack(b,lead=[]){I=new DataView(b);o=1;const n=I.getUint32(o);o+=4;W.T=I.getFloat64(o);o+=8;W.k=F32();W.wy=F32();G.clock=F32();const f=U8();W.run=f&1;W.spin=f>>1&1;G.ended=!!(f&4);G.finished=U8();G.alive=U8();
  for(let i=0;i<actors.length;i++)lead[i]=I.getInt8(o++);const end=pkT[W.lv.id][1]();
  // con dt=0 el escenario recoloca todo lo que se deduce del reloj
  const run=W.run;if(W.lv.id==='lav')W.run=0;W.lv.move(0);W.run=run;end?.();for(const a of actors)getA(a);return n}
