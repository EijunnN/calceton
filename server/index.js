// Calcetón en línea: sirve el juego y lleva las salas. Cada partida corre aparte, en server/partida.js.
import {join,resolve} from 'node:path';
import {readdirSync} from 'node:fs';
const num=(k,d)=>{const v=Number(process.env[k]);return Number.isFinite(v)&&process.env[k]?v:d};
const PORT=num('PORT',3000),HOST=process.env.HOST||'0.0.0.0',MAX_ROOMS=num('MAX_SALAS',40),MAX_PLAYERS=Math.min(24,num('MAX_JUGADORES',16)),PROXY=process.env.TRUST_PROXY==='1',GRACE=num('ESPERA_RECONEXION',30)*1000,MAX_IP=num('MAX_POR_IP',24);
const MODES=['','race','doors','memo','bar','tail','lav','hex','torre','aro','rampa','tabla','arriba','parkour'],ABC='BCDFGHJKLMNPQRSTVWXYZ23456789',ROOT=resolve(import.meta.dir,'..');
const log=(...a)=>console.log(new Date().toISOString(),...a);

/* ── archivos: solo estos, en memoria y ya comprimidos ── */
const files=new Map(),TYPES={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',webp:'image/webp'};
const SEC={'x-content-type-options':'nosniff','referrer-policy':'same-origin','content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'"};
for(const f of ['index.html',...readdirSync(join(ROOT,'js')).filter(f=>f.endsWith('.js')).map(f=>'js/'+f)]){
  let s=await Bun.file(join(ROOT,f)).text();if(f==='index.html')s=s.replace('<html lang="es">','<html lang="es" data-online>'); // enseña el botón de jugar con amigos
  const raw=new TextEncoder().encode(s);files.set('/'+f,{raw,gz:Bun.gzipSync(raw),etag:`"${Bun.hash(raw).toString(36)}"`,type:TYPES[f.split('.').pop()]})}
for(const f of readdirSync(join(ROOT,'img')).filter(f=>f.endsWith('.webp'))){const raw=new Uint8Array(await Bun.file(join(ROOT,'img',f)).arrayBuffer());files.set('/img/'+f,{raw,gz:null,etag:`"${Bun.hash(raw).toString(36)}"`,type:TYPES.webp})}
files.set('/',files.get('/index.html'));
function serveFile(req,path){const f=files.get(path);if(!f)return new Response('No encontrado',{status:404});if(req.method!=='GET'&&req.method!=='HEAD')return new Response(null,{status:405});
  const h={...SEC,'content-type':f.type,etag:f.etag,'cache-control':'no-cache',vary:'accept-encoding'};
  if(req.headers.get('if-none-match')===f.etag)return new Response(null,{status:304,headers:h});
  const gz=f.gz&&/\bgzip\b/.test(req.headers.get('accept-encoding')||'');if(gz)h['content-encoding']='gzip';return new Response(req.method==='HEAD'?null:gz?f.gz:f.raw,{headers:h})}

/* ── salas ── */
const rooms=new Map(),perIp=new Map(),made=new Map();let ids=0;
const rand=n=>{const b=crypto.getRandomValues(new Uint8Array(n));return[...b]},newCode=()=>{let c;do c=rand(4).map(x=>ABC[x%32]).join('');while(rooms.has(c));return c};
const int=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+v)?Math.floor(+v):a));
// cuatro números: cabeza, cara, cuello y espalda. Cada navegador ignora los que no conozca
const ropa=w=>[0,1,2,3].map(i=>int(Array.isArray(w)?w[i]:0,0,99));
const cleanName=(s,room,self)=>{let n=String(s??'').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim();n=[...n].slice(0,14).join('').trim()||'Calcetín';
  const used=new Set([...room.players.values()].filter(p=>p!==self).map(p=>p.name.toLowerCase()));let m=n,i=2;while(used.has(m.toLowerCase()))m=[...n].slice(0,12).join('')+' '+i++;return m};
const send=(ws,m)=>{if(ws?.readyState===1)ws.send(typeof m==='string'?m:JSON.stringify(m))};
const each=(r,f)=>{for(const p of r.players.values())if(p.ws)f(p)};
const view=r=>({t:'sala',code:r.code,host:r.host,pub:r.pub,opc:r.opc,playing:!!r.w&&!r.over,max:MAX_PLAYERS,players:[...r.players.values()].map(p=>({id:p.id,name:p.name,c:p.c,p:p.p,w:p.w,wins:p.wins,on:!!p.ws,inGame:!!r.w&&!r.over&&p.slot>=0}))});
const update=r=>{const m=JSON.stringify(view(r));each(r,p=>send(p.ws,m))};
function dropRoom(r,why){if(!rooms.has(r.code))return;stop(r);rooms.delete(r.code);each(r,p=>{send(p.ws,{t:'fuera',m:why||'La sala se ha cerrado.'});p.ws.data.p=null;p.ws.data.r=null});for(const p of r.players.values())clearTimeout(p.bye);log('sala',r.code,'cerrada. Quedan',rooms.size)}
function stop(r){const w=r.w;r.w=null;r.over=false;r.ronda=null;for(const p of r.players.values())p.slot=-1;if(w){w.onmessage=w.onerror=null;w.terminate()}}
function start(r){
  stop(r);const people=[...r.players.values()].filter(p=>p.ws);people.forEach((p,i)=>p.slot=i);
  const w=r.w=new Worker(new URL('./partida.js',import.meta.url).href);
  w.onmessage=({data:d})=>{if(r.w!==w)return;
    if(d instanceof Uint8Array){each(r,p=>{if(p.slot>=0&&p.ws.getBufferedAmount()<48e3)p.ws.sendBinary(d)});return} // a quien va atascado se le salta esta foto
    if(d.ronda){r.fin=null;r.ronda=JSON.stringify(d.ronda);each(r,p=>p.slot>=0&&send(p.ws,r.ronda))}
    else if(d.m){const m=JSON.stringify(d.m);if(d.m.t==='fin')r.fin=m;each(r,p=>p.slot>=0&&send(p.ws,m))}
    else if(d.end){r.over=true;const c=r.players.get(d.champ);if(c)c.wins++;update(r)}
    else if(d.bye){stop(r);sweep(r);if(rooms.has(r.code))update(r)}};
  w.onerror=e=>{log('fallo en la partida',r.code,e.message);if(r.w!==w)return;stop(r);each(r,p=>send(p.ws,{t:'aviso',m:'La partida se ha interrumpido. Podéis empezar otra.',salir:1}));sweep(r);if(rooms.has(r.code))update(r)};
  w.postMessage({people:people.map(p=>({id:p.id,name:p.name,c:p.c,p:p.p,w:p.w,on:true})),opc:r.opc,first:!r.shows++});update(r);log('sala',r.code,'empieza con',people.length)}
// quita a quien se desconectó y no volvió
const sweep=r=>{for(const p of[...r.players.values()])if(!p.ws&&Date.now()-p.left>GRACE)remove(r,p)};
function remove(r,p){clearTimeout(p.bye);r.players.delete(p.id);if(r.w&&p.slot>=0)r.w.postMessage({live:p.slot,v:false,quit:1});if(p.ws){p.ws.data.p=null;p.ws.data.r=null}
  if(!r.players.size)return dropRoom(r);if(r.host===p.id)r.host=([...r.players.values()].find(q=>q.ws)||r.players.values().next().value).id;update(r)}
function away(r,p){p.ws=null;p.left=Date.now();if(r.w&&p.slot>=0)r.w.postMessage({live:p.slot,v:false});
  p.bye=setTimeout(()=>{if(p.ws||!rooms.has(r.code))return;remove(r,p)},GRACE);
  if(r.host===p.id){const q=[...r.players.values()].find(q=>q.ws);if(q)r.host=q.id}update(r)}
function seatIn(ws,r,m){const p={id:++ids,tok:Buffer.from(rand(18)).toString('base64url'),wins:0,slot:-1,ws,c:int(m.c,0,11),p:int(m.p,0,9),w:ropa(m.w)};p.name=cleanName(m.name,r,p);r.players.set(p.id,p);if(!r.host)r.host=p.id;ws.data.p=p;ws.data.r=r;send(ws,{t:'dentro',id:p.id,tok:p.tok,code:r.code});update(r)}
const list=()=>[...rooms.values()].filter(r=>r.pub&&r.players.size<MAX_PLAYERS).slice(0,30).map(r=>({code:r.code,host:r.players.get(r.host)?.name||'',n:r.players.size,max:MAX_PLAYERS,playing:!!r.w&&!r.over}));
const err=(ws,m,k)=>send(ws,{t:'error',m,k});

/* ── mensajes ── */
const DO={
  ping(ws,m){send(ws,{t:'pong',x:Number(m.x)||0})},
  lista(ws){send(ws,{t:'lista',l:list()})},
  crear(ws,m){if(ws.data.p)return;const now=Date.now(),l=(made.get(ws.data.ip)||[]).filter(t=>now-t<600e3);if(l.length>=15)return err(ws,'Has creado muchas salas seguidas. Espera unos minutos.');if(rooms.size>=MAX_ROOMS)return err(ws,'El servidor está lleno ahora mismo. Prueba en un rato.');
    l.push(now);made.set(ws.data.ip,l);const r={code:newCode(),pub:!!m.pub,host:0,opc:{mode:'',level:1,bots:false},players:new Map(),w:null,over:false,ronda:null,fin:null,shows:0};rooms.set(r.code,r);seatIn(ws,r,m);log('sala',r.code,'creada. Hay',rooms.size)},
  entrar(ws,m){if(ws.data.p)return;const r=rooms.get(String(m.code||'').toUpperCase().trim());if(!r){if(++ws.data.bad>12)return ws.close(1008,'demasiados intentos');return err(ws,'No hay ninguna sala con ese código.','code')}
    if(m.tok){const p=[...r.players.values()].find(p=>p.tok===m.tok);if(p){if(p.ws){const o=p.ws;o.data.p=null;o.data.r=null;send(o,{t:'fuera',m:'Has abierto esta sala en otra pestaña.'});o.close(4001)}clearTimeout(p.bye);p.ws=ws;ws.data.p=p;ws.data.r=r;send(ws,{t:'dentro',id:p.id,tok:p.tok,code:r.code});update(r);
        if(r.w&&p.slot>=0){r.w.postMessage({live:p.slot,v:true});if(r.ronda&&!r.over){send(ws,r.ronda);if(r.fin)send(ws,r.fin)}}return}
      if(m.back)return err(ws,'Tu sitio en la sala ya no está.','back')}
    if(r.players.size>=MAX_PLAYERS)return err(ws,'La sala está llena.','code');seatIn(ws,r,m)},
  look(ws,m){const{p,r}=ws.data;if(!p)return;if(m.name!==undefined)p.name=cleanName(m.name,r,p);if(m.c!==undefined)p.c=int(m.c,0,11);if(m.p!==undefined)p.p=int(m.p,0,9);if(m.w!==undefined)p.w=ropa(m.w);update(r)},
  opc(ws,m){const{p,r}=ws.data;if(!p||r.host!==p.id)return;if(MODES.includes(m.mode))r.opc.mode=m.mode;if(m.level!==undefined)r.opc.level=int(m.level,0,2);if(m.bots!==undefined)r.opc.bots=!!m.bots;if(m.pub!==undefined)r.pub=!!m.pub;update(r)},
  empezar(ws){const{p,r}=ws.data;if(!p||r.host!==p.id||r.w&&!r.over)return;start(r)},
  echar(ws,m){const{p,r}=ws.data;if(!p||r.host!==p.id||m.id===p.id)return;const q=r.players.get(m.id);if(!q)return;send(q.ws,{t:'fuera',m:'Te han sacado de la sala.'});remove(r,q)},
  salir(ws){const{p,r}=ws.data;if(p)remove(r,p)}};
const ipOf=(req,srv)=>PROXY&&req.headers.get('x-forwarded-for')?.split(',').pop().trim()||srv.requestIP(req)?.address||'?';
const server=Bun.serve({port:PORT,hostname:HOST,maxRequestBodySize:1024,
  fetch(req,srv){const u=new URL(req.url);
    if(u.pathname==='/ws'){
      // solo la propia página puede abrir la conexión
      const o=req.headers.get('origin');if(o){let h='';try{h=new URL(o).host}catch{}if(h!==req.headers.get('host'))return new Response('Origen no permitido',{status:403})}
      const ip=ipOf(req,srv);if((perIp.get(ip)||0)>=MAX_IP)return new Response('Demasiadas conexiones',{status:429});
      return srv.upgrade(req,{data:{ip,p:null,r:null,bad:0,t:Date.now(),k:200}})?undefined:new Response('Se esperaba WebSocket',{status:426})}
    if(u.pathname==='/salud')return Response.json({ok:true,salas:rooms.size,jugadores:[...rooms.values()].reduce((n,r)=>n+r.players.size,0)});
    return serveFile(req,u.pathname)},
  error(e){log('error',e);return new Response('Error del servidor',{status:500})},
  websocket:{maxPayloadLength:1024,idleTimeout:30,backpressureLimit:1<<20,closeOnBackpressureLimit:true,perMessageDeflate:false,
    open(ws){perIp.set(ws.data.ip,(perIp.get(ws.data.ip)||0)+1)},
    close(ws){const d=ws.data,c=perIp.get(d.ip)-1;c>0?perIp.set(d.ip,c):perIp.delete(d.ip);if(d.p&&d.p.ws===ws)away(d.r,d.p)},
    message(ws,msg){const d=ws.data,now=Date.now();
      // 90 mensajes por segundo de media, con margen para ráfagas
      d.k=Math.min(200,d.k+(now-d.t)*.09);d.t=now;if(--d.k<0)return ws.close(1008,'demasiados mensajes');
      if(typeof msg!=='string'){if(d.r?.w&&d.p.slot>=0)d.r.w.postMessage({in:d.p.slot,b:new Uint8Array(msg)});return}
      let m;try{m=JSON.parse(msg)}catch{return}if(m&&typeof m==='object'&&Object.hasOwn(DO,m.t))DO[m.t](ws,m)}}});
setInterval(()=>{const now=Date.now();for(const[k,l]of made)if(now-l.at(-1)>600e3)made.delete(k)},600e3);
for(const s of['SIGTERM','SIGINT'])process.on(s,()=>{for(const r of rooms.values())each(r,p=>send(p.ws,{t:'aviso',m:'El servidor se está reiniciando. Vuelve en un minuto.'}));setTimeout(()=>{server.stop(true);process.exit(0)},300)});
log(`Calcetón en http://localhost:${server.port}`);
