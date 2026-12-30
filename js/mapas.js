// Cuatro recorridos: la cascada, la tabla voladora, el armario y el parkour.
import {box,W,TAU,rnd,clamp,lerp} from './map.js';
import {G,on,actors,knock} from './sim.js';
import {CD,live} from './kit.js';
import {pista,rollAt} from './piezas.js';
const fila=(w,n=6)=>s=>s?[-w+(s%n)*(2*w/(n-1)),0,12-Math.floor(s/n)*3.1]:[.2,0,12];

/* ══ La cascada: cuesta arriba, con el agua detrás ══ */
export const rampa=pista({id:'rampa',name:'Cascada arriba',tip:'Sube la cascada antes de que te trague el agua',limit:200,mantle:1,flood:1,flags:1,fw:8.2,cam:{D:9.6,H:5.2,cx:.94},spawn:fila(7.2),home:[0,28,176],
  checks:[[0,6,0],[41,43,5.2],[63,65,7.6],[95,97,14.8],[125,127,16]],
  gy:d=>d<14?0:d<40?(d-14)*.2:d<62?5.2+(d-46)*.1:d<67?7.6:d<94?7.6+(d-67)*.265:d<123?14.8:d<130?16:d<160?16+(d-130)*.3:25,
  zones:[[12,'Émbolos','Salen de los lados: cambia de carril'],[43,'Rodillos al revés','Corre más que ellos, o toma el atajo de la izquierda'],[64,'Los mazos','Escalón a escalón, cuando el mazo se aparte'],[96,'Dos caminos','El corto son botones; el largo tiene barra'],[126,'Carretes sueltos','Sáltalos o esquívalos']],
  mv(dt){if(W.run&&G.clock>5){if(!rampa.fl){rampa.fl=1;on.flood()}W.wy=Math.min(22.4,W.wy+.33*dt)}},re(){rampa.fl=0}});
{const p=rampa.p;p(0,-7,14,9,0,{th:1.8,c:'#fff6dc',s:'#2447e0'});p(0,14,40,7,0,{sl:.2,th:1.8,c:'#8fd3f5',s:'#fffdf4'});p(0,40,46,7.5,5.2,{th:1.8});
 [[18.5,1],[23.5,-1],[28.5,1],[33,-1],[37,1]].forEach(([d,s],i)=>rampa.push.push({d,s,y:(d-14)*.2,w:7.1,l:7.4,hd:1.15,per:2.9-i*.12,o:0,i}));
 for(let i=0;i<5;i++)p(1.7,47+i*3.1,49.7+i*3.1,4.4,5.7+i*.36,{rd:2,vd:-3.1-i*.35,rolls:1,th:1.6,c:'#ffc21a',s:'#fffdf4'});
 for(const[a,b,y]of[[46.8,53,6.2],[55.6,61.6,7.2]])p(-5.6,a,b,.62,y,{off0:1,tw:0,th:.5});
 p(0,62.6,67,7.5,7.6,{th:1.8,c:'#fff6dc',s:'#e8402a'});
 for(let i=0;i<6;i++)p(0,67+i*4.5,71.5+i*4.5,6.4,8.8+i*1.2,{th:2,c:i%2?'#ffc7d6':'#b9a8f2',s:'#fffdf4'});
 [1,2,3,4,5].forEach(i=>rampa.maz.push({d:69.6+i*4.5,x:0,y:8.8+i*1.2+7.6,l:6.4,a:.8,w:1.5+i*.13,r:1.15,ph:0,i}));
 p(0,94,100,7.5,14.8,{th:1.8});
 // corto por la izquierda, largo por la derecha
 [[-4.6,103.6],[-5.2,108.4],[-4.2,113.2],[-4.8,118]].forEach(([x,d],i)=>{const s={k:'d',x,d,r:1.15,y:15.2+i*.15,th:.7,w:0,a:0,bar:0,b0:0,ba:0,ba0:0,x0:x,y0:15.2+i*.15};rampa.solids.push(s)});
 p(3.4,102.4,107.4,1.7,15,{th:1,c:'#5fc9b8',s:'#fffdf4'});rampa.disc(3.8,112.4,3.9,15.3,.35,1.9,{});p(3.4,118.4,121.2,1.7,15.7,{th:1,c:'#5fc9b8',s:'#fffdf4'});
 p(0,123.4,130,7.5,16,{th:1.8});p(0,130,160,7,16,{sl:.3,th:1.8,c:'#f58ab0',s:'#fff6dc'});p(0,160,184,10,25,{th:1.8,c:'#fff6dc',s:'#e8402a'});
 for(let i=0;i<4;i++)rampa.roll.push({i,d0:130,d1:159,v:9,o:i/4,hw:2.5,r:.78,xs:[-4.2,0,4.2,-2.4,2.6,4.2,-4.2],sd:0,gy:d=>16+(d-130)*.3});
 rampa.fin={d:167,y:25}}

/* ══ La tabla voladora: el suelo viaja y los obstáculos se te echan encima ══ */
const TV=u=>u<=0?0:Math.min(3.6,u*3)+.026*u,TP=u=>8+(u<1.2?1.5*u*u:3.6*u-2.16)+.013*u*u,TY=2;
const OB=[];export const LT=64;
const tab=box(0,-7,7,5.2,TY,{th:.7,bare:1});
const muro=(d,l,o={})=>{const y1=o.y1??TY+3.4,y0=o.y0??TY-1;l.forEach(([a,b])=>OB.push(box((a+b)/2,d-.35,d+.35,(b-a)/2,y1,{th:y1-y0,nom:1,ob:o.t||'m',fd:d,x0:(a+b)/2,mx:o.mx||null,ph:0,row:o.n})))};
{// [distancia, tipo, datos]: lo = saltar, hi = no saltar, los números son los huecos
 const F=[[34,'lo'],[44,'g',-5.4,-1],[53,'g',1,5.4],[62,'lo'],[69,'hi'],[78,'g',-2.1,2.1],[87,'lo'],[93,'lo'],[102,'s',1.9],[112,'g',-5.4,-2.2],[119,'g',2.2,5.4],[128,'hi'],[133,'lo'],[142,'s',1.7],[150,'g',-1.6,1.6],[157,'lo'],[162.5,'lo'],[170,'g',-5.4,-2.6],[177,'g',2.6,5.4],[184,'hi'],[189,'lo'],[196,'s',1.6],[203,'s',1.6],[210,'g',-1.4,1.4],[216.5,'lo'],[222,'hi'],[227,'lo'],[234,'g',2.7,5.4],[240.5,'g',-5.4,-2.7],[247,'s',1.5],[254,'lo'],[259,'lo'],[264,'hi']];
 F.forEach(([d,t,a,b],n)=>{if(t==='lo')muro(d,[[-6.5,6.5]],{t,n,y1:TY+.95,y0:TY+.25});else if(t==='hi')muro(d,[[-6.5,6.5]],{t,n,y1:TY+3.4,y0:TY+1.62});else if(t==='g'){const l=[];if(a>-5.3)l.push([-6.5,a]);if(b<5.3)l.push([b,6.5]);muro(d,l,{t,n})}else muro(d,[[-13,-a],[a,13]],{t,n,mx:[3.1,1.15+n*.012]})})}
const filas=[];for(const o of OB){(filas[o.row]||=[]).push(o)}
export const tabla={id:'tabla',name:'La tabla voladora',tip:'Aguanta a bordo hasta el final del viaje',survive:1,free:1,limit:LT,cam:{D:11,H:6.6,cx:.7},camP:{D:15,H:11,cx:.5},noche:1,solids:[tab,...OB],tab,obs:OB,filas,home:[0,4,8],checks:[[0,8,TY]],c:[0,TY,8],u:0,
  zones:[],spawn:(s,n)=>{const c=n>8?5:4;return[-3.7+(s%c)*7.4/(c-1),TY,12-Math.floor(s/c)*2.6]},
  reset(){tabla.u=0;let p=0;for(const f of filas){p=rnd(TAU);for(const o of f)o.ph=p}},
  move(dt){if(W.run&&!G.ended)tabla.u+=dt;const d=TP(tabla.u);tab.d=d;{const q=clamp((tabla.u-14)/42,0,1);tab.hw=lerp(5.2,3.5,q);tab.hd=lerp(7,4.6,q)}tabla.checks[0][1]=tabla.home[2]=d;tabla.c[2]=8;tabla.v=W.run&&!G.ended?TV(tabla.u)*W.k:0;
    for(const o of OB)if(o.mx){o.x=o.x0+o.mx[0]*Math.sin(W.T*o.mx[1]+o.ph)}},
  // el viento de la marcha: quien salta sigue el ritmo de la tabla
  drift:a=>a.y>TY-1.2?tabla.v:0,
  brain(b,dt){const v=tabla.v||.1,d0=tab.d;let tx=clamp(b.lane*.55,-3.6,3.6),td=d0+((b.i%4)-1.2)*1.1,t2=9,f=null;
    for(const q of filas){const e=q[0].fd-b.d;if(e>.2&&e/v<2.7){f=q;t2=e/v;break}}
    if(f){const t=f[0].ob,T=W.T+t2*W.k;if(t==='g'||t==='s'){const g=[];let a=-4.6;const ls=f.map(o=>[(o.mx?o.x0+o.mx[0]*Math.sin(T*o.mx[1]+o.ph):o.x)-o.hw,(o.mx?o.x0+o.mx[0]*Math.sin(T*o.mx[1]+o.ph):o.x)+o.hw]).sort((p,q)=>p[0]-q[0]);for(const[p,q]of ls){if(p>a)g.push([a,p]);a=Math.max(a,q)}if(a<4.6)g.push([a,4.6]);const w=g.sort((p,q)=>(q[1]-q[0])-(p[1]-p[0]))[0]||[-1,1],m=(w[0]+w[1])/2,h=Math.max(0,(w[1]-w[0])/2-.75);if(t2<(b.err?.6:1.2+b.skill))tx=clamp(m+((b.i*7)%5-2)*.45,m-h,m+h);if(Math.abs(b.x-tx)>1.3&&t2<1)td=b.d-1.5}
      if(t==='lo'){td=Math.min(td,d0+1.5);if(b.g&&t2<(b.err?.1+(b.i%3)*.05:.3)+.04&&t2>.02)b.jb=.1}}
    if(b.d<d0-tab.hd+2)td=d0;tx=clamp(tx,.7-tab.hw,tab.hw-.7);b.mx=clamp((tx-b.x)*1.2,-1,1);b.md=clamp((td-b.d)*.8,-1,1);if(!b.g&&f)b.md=Math.max(b.md,.2)}};

/* ══ El armario: subir y subir, y si te caes, a volver a trepar ══ */
export const arriba=pista({id:'arriba',name:'Hasta el techo',tip:'Trepa por el armario. Si caes, sigues desde donde aterrices',limit:240,mantle:1,alt:1,cam:{D:11.5,H:5.6,cx:.82},camP:{D:15.5,H:9,cx:.86},home:[1.8,38,178],posts:[{x:0,d:179,r:.7,y:36,h:5}],
  checks:[[-99,127,0]],prog:a=>clamp(a.y,0,36),spawn:(s,n)=>[-14+(s%5)*1.9,0,125-Math.floor(s/5)*2],
  vista:u=>{const e=u*u*(3-2*u);return[Math.sin((1-e)*2.4)*13,lerp(44,6.5,e),lerp(128,112,e),lerp(0,-9,e),lerp(34,2,e),lerp(160,128,e)]},
  zones:[]});
export const AF=[133,144,155,166],AH=9;
{const B=(x,d0,d1,hw,y,o)=>{const s=box(x,d0,d1,hw,y,{bare:1,nom:1,...o});arriba.solids.push(s);return s};
 const suelo=B(0,112,176,18,0,{th:1.8,tw:1,c:'#fff6dc',s:'#2447e0',base:0});arriba.suelo=suelo;const cu=arriba.cuerpos=AF.map((d,i)=>B(0,d,194,16.5,(i+1)*AH,{th:AH,cuerpo:i,base:0}));
 const P=(i,l,x,w,h,y,o={})=>arriba.p(x,AF[i]-(l?3.1:7.2)-h,AF[i]-(l?3.1:7.2)+h,w,i*AH+y,{th:.8,...o});
 const tier=(i,A,Bk)=>{const b=arriba.way.length;for(const[x,w,h,y,o]of A)P(i,0,x,w,h,y,o);for(const[x,w,h,y,o]of Bk)P(i,1,x,w,h,y,o);(i?cu[i-1]:suelo).base=b};
 const J={jab:1},bt={bot:1,th:.6},rg={tw:0,th:.5,reg:1};
 tier(0,[[-13,1.7,1.4,.9],[-8,1.6,1.4,1.7,J],[-3,1.6,1.4,2.4],[2.4,1.5,1.4,3,J],[7.6,1.4,1.4,3.7],[12.4,1.8,1.6,4.4]],[[13.4,1.7,1.3,5.3,J],[8,1.5,1.2,5.9],[2.6,1.3,1.1,6.5,J],[-2.8,1.4,1.1,7.1],[-8.4,1.4,1.1,7.7,J],[-13,1.6,1.2,8.3]]);
 tier(1,[[-12.6,1.6,1.4,1],[-7.4,2.6,.42,1.7,rg],[-.6,1.5,1.3,2.4,{mx:[2,1.1],...J}],[6.4,2.4,.42,3.1,rg],[12.6,1.6,1.4,4]],[[13.2,1.5,1.2,5],[7.6,1.4,1.2,5.7,{mx:[1.7,1.3],...J}],[1.2,2.4,.42,6.3,rg],[-5,1.3,1.1,7,{mx:[1.6,-1.2],...J}],[-11.6,1.7,1.2,7.8]]);
 tier(2,[[-12.6,1.5,1.4,1],[-7.6,1.35,1.3,1.8,{pp:[4,2.5],fo:0}],[-2.8,1.35,1.3,2.5,{pp:[4,2.5],fo:3}],[2,1.35,1.3,3.2,{pp:[4,2.5],fo:2}],[7.2,1.4,1.3,3.9],[12.6,1.5,1.3,4.7]],[[13,1.5,1.2,5.7,{my:[.7,1.2],...J}],[7.6,1.5,1.1,6.2],[2.2,1.3,1.1,6.9,{pp:[4,2.5],fo:1}],[-2.8,1.3,1.1,7.5,{pp:[4,2.5],fo:0}],[-8.2,1.3,1.1,8],[-13,1.5,1.2,8.6]]);
 tier(3,[[-12.6,1.4,1.4,1],[-7.8,.95,.95,1.8,bt],[-3.2,.95,.95,2.6,bt],[1.4,.95,.95,3.3,bt],[6.2,1.3,1.2,4,{mx:[1.8,1.35],...J}],[12.4,1.4,1.3,4.9]],[[13.2,1.3,1.1,6,{my:[.8,1.35],...J}],[7.8,.9,.9,6.5,bt],[3.2,2,.4,7.1,rg],[-2.8,.9,.9,7.7,bt],[-8,2,1.4,5.4,{sponge:1,bounce:14.5,th:1}]]);
 cu[3].wi=arriba.way.length;arriba.way.push(cu[3]);
 arriba.maz.push({d:AF[1]-7.2,x:3,y:AH+9.2,l:6.2,a:.75,w:1.5,r:1,ph:0,i:0},{d:AF[3]-3.1,x:5.6,y:3*AH+13.6,l:6.4,a:.8,w:1.6,r:1,ph:0,i:1});
 arriba.fin={d:176,y:36,p:36,at:a=>a.y>35.8&&a.g&&a.d>AF[3],r:3}}

/* ══ El parkour: precisión pura, con punto de control en cada tramo ══ */
export const parkour=pista({id:'parkour',name:'Parkour del tendedero',tip:'Precisión: cada salto cuenta',limit:220,mantle:1,flags:1,fw:4.4,cam:{D:9,H:4.9,cx:.94},spawn:fila(6.6),home:[0,14,218],
  checks:[[0,6,0],[43,44.5,1.6],[73,74.5,2.2],[103,104.5,9],[129,130.5,9],[160,161.5,9.6],[186,187.5,12]],
  gy:d=>d<73?1.5:d<82?5:d<160?9:11,
  zones:[[13,'Pasos cortos','Suelta el mando antes de caer'],[44,'Cuerda floja','Reglas finas y mazos: mide el paso'],[74,'Tela y cuerdas','Trepa, salta a la cuerda y suéltate arriba'],[104,'Jabones traviesos','Salta cuando venga hacia ti'],[130,'Ahora sí, ahora no','Las que tiemblan se hunden'],[161,'Botones','Salta la barra y sigue'],[187,'A botes','De esponja en esponja hasta la meta']]});
{const q=parkour,p=q.p,A={c:'#5fc9b8',s:'#fffdf4'},Bz={c:'#ffc21a',s:'#fffdf4'},C={th:1.6},rg={tw:0,th:.5};
 p(0,-7,14,8.4,0,{th:1.8,c:'#fff6dc',s:'#2447e0'});
 [[-2.4,17.4,1.15],[1.6,21.6,1.05],[-1.8,26,1],[2.6,30,.95],[-1.2,34.4,.95],[1.4,38.6,.95]].forEach(([x,d,r],i)=>p(x,d-r,d+r,r,.3+i*.2,{...(i%2?A:Bz),th:1}));
 p(0,42,47,3.6,1.6,C);
 p(-1.4,49,56.4,.5,1.7,rg);p(1.6,57.6,64,.46,1.9,rg);p(-.6,65.4,71,.42,2.1,rg);
 [[52.8,-1.4],[60.8,1.6],[68.2,-.6]].forEach(([d,x],i)=>q.maz.push({d,x,y:9.6,l:6.8,a:.72,w:1.35+i*.15,r:1,ph:0,i}));
 p(0,72.4,80,3.6,2.2,C);q.tela(-1.9,80,2.3,9,3);q.tela(1.9,80,2.3,9,3);p(0,80,86,3.8,9,{th:7.4,nom:1,c:'#b9a8f2',s:'#fffdf4'});
 q.soga(0,19.4,92.6,9.4);p(0,99.4,107,3.6,9,C);
 [[0,111.2,1.5,2.4,1],[0,116.4,1.35,2.7,-1.15],[0,121.6,1.25,2.9,1.3]].forEach(([x,d,r,a,w],i)=>p(x,d-1.2,d+1.2,r,9.1+i*.1,{mx:[a,w],jab:1,th:.8}));
 p(0,126,133,3.6,9,C);
 [[-1.6,136.4,0],[1.6,140.6,2.7],[-1.6,144.8,1.8],[1.6,149,.9],[-1,153.2,0]].forEach(([x,d,o],i)=>p(x,d-1.3,d+1.3,1.3,9.1+i*.1,{pp:[3.6,2.2],fo:o,th:.8}));
 p(0,157.4,164,3.6,9.6,C);
 q.disc(0,169.2,2.9,10,.6,1.7);[[1.5,174.6],[-1.1,178.8],[1.2,183]].forEach(([x,d],i)=>p(x,d-.9,d+.9,.9,10.6+i*.4,{bot:1,th:.6}));
 p(0,184.8,190,3.6,12,C);
 [[0,195.2],[0,202]].forEach(([x,d],i)=>p(x,d-1.7,d+1.7,1.9,11.4,{sponge:1,bounce:12.5,th:1}));
 p(0,206.6,232,8.4,12,{th:1.8,c:'#fff6dc',s:'#e8402a'});q.fin={d:212,y:12}}
