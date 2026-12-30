// Salas de principio a fin contra el servidor real, en un puerto libre. Con CALCETON_BIN=./calceton prueba el ejecutable.
import {test,expect,beforeAll,afterAll} from 'bun:test';
import {score} from '../js/levels.js';
let srv,port;const libre=()=>{const s=Bun.serve({port:0,fetch:()=>new Response('')}),p=s.port;s.stop(true);return p};
beforeAll(async()=>{port=libre();srv=Bun.spawn(process.env.CALCETON_BIN?[process.env.CALCETON_BIN]:[process.execPath,'server/index.js'],{env:{...process.env,PORT:String(port),ESPERA_RECONEXION:'1'},stdout:'ignore',stderr:'inherit'});for(let i=0;i<50;i++){try{if((await fetch(`http://localhost:${port}/salud`)).ok)return}catch{}await Bun.sleep(100)}});
afterAll(()=>srv.kill());
async function cliente(opt){const ws=new WebSocket(`ws://localhost:${port}/ws`,opt),c={ws,l:[],fotos:0,d:m=>ws.send(JSON.stringify(m)),
  async espera(t,f=()=>true,ms=5000){const fin=Date.now()+ms;while(Date.now()<fin){const i=c.l.findIndex(m=>m.t===t&&f(m));if(i>=0){const m=c.l[i];c.l.splice(0,i+1);return m}await Bun.sleep(5)}throw new Error('no llegó '+t+' '+JSON.stringify(c.l).slice(0,300))}};
  ws.binaryType='arraybuffer';ws.onmessage=e=>typeof e.data==='string'?c.l.push(JSON.parse(e.data)):c.fotos++;await new Promise((r,x)=>{ws.onopen=r;ws.onerror=()=>x(new Error('sin conexión'))});return c}
const sala=async(n,extra={})=>{const l=[await cliente()];l[0].d({t:'crear',name:'Ana',c:1,p:0,...extra});const code=(await l[0].espera('dentro')).code;for(let i=1;i<n;i++){const c=await cliente();c.d({t:'entrar',code:code.toLowerCase(),name:'Ana',c:9,p:-4,w:['x',-3]});c.yo=await c.espera('dentro');l.push(c)}return[code,...l]};

test('solo sirve los archivos del juego',async()=>{const g=(p,o)=>fetch(`http://localhost:${port}${p}`,o);
  expect(await(await g('/')).text()).toContain('data-online');expect((await g('/js/main.js')).headers.get('content-type')).toContain('javascript');
  for(const p of['/server/index.js','/package.json','/..%2fpackage.json','/js/../server/index.js','/.claude/launch.json'])expect((await g(p)).status).toBe(404);
  const e=(await g('/')).headers.get('etag');expect((await g('/',{headers:{'if-none-match':e}})).status).toBe(304);
  expect((await g('/ws',{headers:{origin:'https://otra.example'}})).status).toBe(403)});
test('crear, entrar, nombres repetidos, mandar y echar',async()=>{const[code,a,b]=await sala(2);
  const v=await a.espera('sala',m=>m.players.length===2);expect(v.players.map(p=>p.name)).toEqual(['Ana','Ana 2']);expect(v.players[1]).toMatchObject({c:9,p:0,w:[0,0,0,0]});
  b.d({t:'opc',level:2});b.d({t:'empezar'});a.d({t:'opc',mode:'hex',level:0,pub:true});const o=await b.espera('sala',m=>m.opc.mode==='hex');expect(o.opc.level).toBe(0);expect(o.playing).toBe(false);
  const x=await cliente();x.d({t:'lista'});expect((await x.espera('lista')).l.find(r=>r.code===code)).toMatchObject({n:2,host:'Ana'});
  x.d({t:'entrar',code:'ZZZZ'});expect((await x.espera('error')).k).toBe('code');
  a.d({t:'echar',id:b.yo.id});await b.espera('fuera');await a.espera('sala',m=>m.players.length===1);a.ws.close();b.ws.close();x.ws.close()});
test('los nombres se limpian y los mensajes raros no tiran el servidor',async()=>{const a=await cliente();
  for(const m of['','{','null','[]','{"t":"constructor"}','{"t":"__proto__"}','{"t":"empezar"}','{"t":"opc"}'])a.ws.send(m);a.ws.send(new Uint8Array([1,2,3]));
  a.d({t:'crear',name:'\u202e<b>\n\u0007Pepe largo de verdad</b>'});const v=await a.espera('sala');expect(v.players[0].name).toBe('<b>Pepe largo');a.ws.close()});
test('si el anfitrión se cae manda otro, y al volver recupera su sitio',async()=>{const[code,a,b]=await sala(2);const h=await a.espera('sala');a.d({t:'salir'});const v=await b.espera('sala',m=>m.players.length===1);expect(v.host).toBe(b.yo.id);expect(v.host).not.toBe(h.host);
  const c=await cliente();c.d({t:'entrar',code,name:'Leo'});await b.espera('sala',m=>m.players.length===2);b.ws.close();await c.espera('sala',m=>m.players.some(p=>!p.on));
  const d=await cliente();d.d({t:'entrar',code,tok:b.yo.tok,back:1});expect((await d.espera('dentro')).id).toBe(b.yo.id);
  d.ws.close();await c.espera('sala',m=>m.players.length===1);c.ws.close()});
test('partida: fotos, reconexión, resultado y vuelta a la sala',async()=>{const[code,a,b]=await sala(2);a.d({t:'opc',mode:'bar',bots:true});a.d({t:'empezar'});
  const r=await b.espera('ronda');expect(r.ids.length).toBe(12);expect(r.roster.filter(p=>p.pid).length).toBe(2);await a.espera('ronda');
  const t=await cliente();t.d({t:'entrar',code,name:'Tarde'});await t.espera('sala',m=>m.playing);
  b.ws.close();await Bun.sleep(300);const c=await cliente();c.d({t:'entrar',code,tok:b.yo.tok,back:1});expect((await c.espera('ronda')).rid).toBe(r.rid);await Bun.sleep(1000);expect(c.fotos).toBeGreaterThan(12);expect(c.fotos).toBeLessThan(28);expect(t.fotos).toBe(0);
  const f=await a.espera('fin',()=>true,60000);expect(f.end).toBe(true);expect(f.board.length).toBe(2);expect(f.ok.length).toBe(4);expect(new Set(f.pos).size).toBe(12);
  await a.espera('sala',m=>!m.playing);a.d({t:'empezar'});await a.espera('ronda');await t.espera('ronda');for(const x of[a,c,t])x.ws.close()},70000);
test('dos personas sin rivales juegan cuatro rondas por puntos',async()=>{const[,a,b]=await sala(2);a.d({t:'opc',bots:false});a.d({t:'empezar'});const r=await b.espera('ronda');expect(r).toMatchObject({id:'race',ids:[0,1],of:4,quota:2,pts:true});a.ws.close();b.ws.close()});
test('los empatados suman lo mismo y el siguiente baja lo que toca',()=>{
  expect(score([4,2,7],()=>false).map(q=>q.gain)).toEqual([3,2,1]);expect(score([1,2,3,4],(a,b)=>a<3===b<3).map(q=>q.gain)).toEqual([4,4,2,2]);expect(score([5],()=>true)[0]).toMatchObject({gain:1,place:1})});
test('quien se cae siendo el último en juego conserva su partida',async()=>{const a=await cliente();a.d({t:'crear',name:'Sol'});const yo=await a.espera('dentro');a.d({t:'opc',mode:'tail'});a.d({t:'empezar'});const r=await a.espera('ronda');
  await Bun.sleep(7400);a.ws.close();await Bun.sleep(700);const b=await cliente();b.d({t:'entrar',code:yo.code,tok:yo.tok,back:1});expect((await b.espera('ronda')).rid).toBe(r.rid);
  await Bun.sleep(4500);expect(b.l.some(m=>m.t==='fin')).toBe(false);expect(b.fotos).toBeGreaterThan(60);b.ws.close()},20000);
