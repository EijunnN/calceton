// Todo el sonido es sintetizado. La melodía es propia: 16 compases, marimba, bajo y chasquidos.
let ac,master,mus,fxb,next=0,beat=0,mute=false,noiseB;
function graph(ctx){const c=ctx.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=5;c.attack.value=.004;c.release.value=.16;master=ctx.createGain();master.gain.value=mute?0:1.05;c.connect(master).connect(ctx.destination);mus=ctx.createGain();mus.gain.value=.62;mus.connect(c);fxb=ctx.createGain();fxb.gain.value=1;fxb.connect(c);
  noiseB=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
export function audio(){if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}try{ac=new(window.AudioContext||window.webkitAudioContext)();graph(ac)}catch{ac=null}}
export function setMute(m){mute=m;if(master)master.gain.setTargetAtTime(m?0:1.05,ac.currentTime,.02)}
export const duck=v=>{if(mus)mus.gain.setTargetAtTime(v?.2:.62,ac.currentTime,.15)};
function tone(ctx,out,f,t,l,v,type='sine',to=f,at=.004){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to!==f)o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+l);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0008,t+l);o.connect(g).connect(out);o.start(t);o.stop(t+l+.02)}
function noise(ctx,out,t,l,v,f,q=.8,to=f,type='bandpass'){const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseB;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to!==f)b.frequency.exponentialRampToValueAtTime(to,t+l);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+l);s.connect(b).connect(g).connect(out);s.start(t,Math.random()*.5);s.stop(t+l+.02)}
const F={
  jump(c,o,t,v){tone(c,o,260,t,.17,.32*v,'triangle',560);noise(c,o,t,.07,.18*v,1800)},
  dive(c,o,t,v){noise(c,o,t,.3,.5*v,2400,.9,500);tone(c,o,620,t,.24,.16*v,'triangle',200)},
  step(c,o,t,v){noise(c,o,t,.05,.2*v,420,.7);tone(c,o,150,t,.05,.12*v,'sine',90)},
  land(c,o,t,v){noise(c,o,t,.1,.42*v,300,.6);tone(c,o,130,t,.1,.3*v,'sine',60)},
  hit(c,o,t,v){tone(c,o,230,t,.22,.42*v,'triangle',60);noise(c,o,t,.12,.6*v,700,.6);tone(c,o,720,t+.05,.3,.12*v,'sine',300)},
  splash(c,o,t,v){noise(c,o,t,.55,.7*v,1100,.5,350);[520,690,610].forEach((f,i)=>tone(c,o,f,t+.12+i*.08,.09,.14*v,'sine',f*1.7))},
  boing(c,o,t,v){tone(c,o,130,t,.42,.5*v,'sine',620);tone(c,o,262,t+.02,.36,.14*v,'triangle',980)},
  thump(c,o,t,v){tone(c,o,95,t,.24,.75*v,'sine',38);noise(c,o,t,.09,.5*v,260,.6);noise(c,o,t+.05,.5,.22*v,5200,.5,2600)},
  check(c,o,t,v){tone(c,o,784,t,.14,.24*v,'triangle');tone(c,o,1175,t+.09,.26,.24*v,'triangle')},
  grab(c,o,t,v){noise(c,o,t,.06,.35*v,1300,.9);tone(c,o,330,t,.12,.24*v,'triangle',440)},
  pop(c,o,t,v){tone(c,o,420,t,.09,.4*v,'sine',1250);noise(c,o,t,.03,.25*v,4200)},
  crack(c,o,t,v){tone(c,o,700,t,.07,.25*v,'triangle',480);noise(c,o,t,.04,.3*v,2600)},
  tick(c,o,t,v){tone(c,o,523,t,.18,.4*v,'triangle');noise(c,o,t,.03,.2*v,3000)},
  go(c,o,t,v){[523,784,1047].forEach(f=>tone(c,o,f,t,.5,.26*v,'triangle'))},
  ui(c,o,t,v){tone(c,o,660,t,.07,.18*v,'triangle',880)},
  win(c,o,t,v){[523,659,784,1047,988,1319].forEach((f,i)=>{tone(c,o,f,t+i*.11,.4,.3*v,'triangle');tone(c,o,f/2,t+i*.11,.3,.16*v)})},
  lose(c,o,t,v){[440,392,349,262].forEach((f,i)=>tone(c,o,f,t+i*.19,.34,.3*v,'triangle',f*.96))}};
export function sfx(n,v=1){if(!ac||ac.state!=='running'||v<.03)return;F[n]?.(ac,fxb,ac.currentTime,v)}
// música: Do mayor con swing, 116 ppm
const CH=[[36,'M'],[45,'m'],[41,'M'],[43,'7'],[36,'M'],[40,'m'],[41,'M'],[43,'7'],[45,'m'],[40,'m'],[41,'M'],[36,'M'],[38,'m'],[43,'7'],[36,'M'],[43,'7']],IV={M:[0,4,7,12],m:[0,3,7,12],7:[0,4,7,10]};
const ME='4..7..9.7.4.2...|0..4..7.4.2.0...|5..9..12.9.7.5...|7.7..5.4.2.....|4..7..9.12.11.7...|11..7..4.7.9.7...|9..12.9.5.7.9...|7..9.11..14....|12..12.9..7.4...|11..11.7..4.2...|9.7.5.9.12....|7..4.0.4.7...|5..5.9.14.12.9...|11.9.7.5.2.5...|4..7..12..7....|7.5.2..-1.....';
const LINES=ME.split('|').map(l=>{const o=[];l.replace(/(-?\d+)|\.(?=\.)|\./g,(m,n)=>{if(n!==undefined)o.push(+n);else o.push(null)});const r=[];for(let i=0;i<o.length;i++){r.push(o[i])}while(r.length<16)r.push(null);return r.slice(0,16)});
const hz=m=>440*2**((m-69)/12);
function bar(ctx,out,b,t){const s=b%16,m=Math.floor(b/16)%16,[r,q]=CH[m],iv=IV[q];
  if(s===0||s===6||s===8||s===14)tone(ctx,out,hz(r+(s===6?7:s===14?iv[2]:0)),t,.26,.62,'triangle');
  if(s%4===2){noise(ctx,out,t,.05,.2,5200,.8);for(const i of iv.slice(1,3))tone(ctx,out,hz(r+24+i),t,.12,.13,'triangle')}
  if(s===4||s===12)noise(ctx,out,t,.09,.42,1900,1.1);if(s%2===0)noise(ctx,out,t,.022,s%4?.12:.2,9000,.7,9000,'highpass');
  const n=LINES[m][s];if(n!==null&&n!==undefined){const f=hz(72+n);tone(ctx,out,f,t,.34,.34,'sine');tone(ctx,out,f*4,t,.06,.1,'sine');if(m>7)tone(ctx,out,f/2,t,.2,.12,'triangle')}}
const S16=60/116/4,sw=b=>b%2?S16*.16:0;
export function music(){if(!ac||ac.state!=='running'||document.hidden)return;if(next<ac.currentTime-.2)next=ac.currentTime+.05;while(next<ac.currentTime+.16){bar(ac,mus,beat,next+sw(beat));next+=S16;beat++}}
// análisis fuera de línea: mezcla real para medir nivel y saturación
export async function analyse(sec=34){const c=new OfflineAudioContext(1,44100*sec,44100),k=[ac,master,mus,fxb,noiseB,mute];mute=false;graph(c);for(let b=0;b*S16<sec-1;b++)bar(c,mus,b,b*S16+sw(b)+.05);Object.keys(F).forEach((n,i)=>F[n](c,fxb,2+i*2,1));const d=(await c.startRendering()).getChannelData(0);[ac,master,mus,fxb,noiseB,mute]=k;let p=0,s=0;for(const v of d){p=Math.max(p,Math.abs(v));s+=v*v}return{peak:p,rmsdB:20*Math.log10(Math.sqrt(s/d.length)),pcm:Array.from({length:Math.floor(d.length/4)},(_,i)=>+d[i*4].toFixed(3))}}
