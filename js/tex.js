// Texturas procedurales: punto, rizo de toalla, madera, azulejo, etiquetas.
import * as THREE from 'three';
import {rnd,TAU,clamp} from './map.js';
export const canvas=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d',{willReadFrequently:true}),w,h);return c};
export const tex=(c,o={})=>{const t=new THREE.CanvasTexture(c);t.colorSpace=o.data?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...(o.rep||[1,1]));t.anisotropy=o.an||8;if(o.ch)t.channel=o.ch;return t};
// mapa de normales a partir de una altura en grises (con repetición)
export function normals(c,k=2){const w=c.width,h=c.height,s=c.getContext('2d').getImageData(0,0,w,h).data;
  return canvas(w,h,g=>{const o=g.createImageData(w,h),H=(x,y)=>s[(((y+h)%h)*w+(x+w)%w)*4]/255;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(H(x-1,y)-H(x+1,y))*k,dy=(H(x,y+1)-H(x,y-1))*k,l=1/Math.hypot(dx,dy,1),i=(y*w+x)*4;o.data[i]=(dx*l*.5+.5)*255;o.data[i+1]=(dy*l*.5+.5)*255;o.data[i+2]=(l*.5+.5)*255;o.data[i+3]=255}
    g.putImageData(o,0,0)})}
const wrapBlob=(g,w,h,x,y,rx,ry,a,c)=>{for(const ox of[-w,0,w])for(const oy of[-h,0,h]){if(x+ox<-40||x+ox>w+40||y+oy<-40||y+oy>h+40)continue;g.save();g.translate(x+ox,y+oy);g.rotate(a);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,c);q.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,TAU);g.fill();g.restore()}};

// rizo: miles de bucles pequeños
const terryH=canvas(512,512,(g,w,h)=>{g.fillStyle='#383838';g.fillRect(0,0,w,h);for(let y=0;y<64;y++)for(let x=0;x<64;x++)wrapBlob(g,w,h,x*8+rnd(-3,3)+(y%2)*4,y*8+rnd(-3,3),rnd(4,6.5),rnd(3,5),rnd(TAU),`rgba(255,255,255,${rnd(.45,.95)})`)});
export const terryN=tex(normals(terryH,3),{data:1,ch:1}),terryT=tex(terryH,{data:1,ch:1});
// variación suave de color (pelo peinado) que multiplica
export const cloudy=(g,w,h,n,a,sz=60)=>{for(let i=0;i<n;i++){const v=i%2?'255,255,255':'40,20,60';wrapBlob(g,w,h,rnd(w),rnd(h),rnd(sz*.4,sz),rnd(sz*.3,sz*.8),rnd(TAU),`rgba(${v},${a})`)}};

// toalla: franjas tejidas a lo ancho (v = avance, 8 unidades por repetición) y dobladillo a los lados
export const towel=(c,s)=>tex(canvas(512,1024,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);cloudy(g,w,h,30,.035,140);
  // jacquard tono sobre tono: cuadros de gofre
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){g.fillStyle=(x+y)%2?'#ffffff20':'#3a10300f';g.fillRect(x*w/16,y*h/16,w/16,h/16)}
  const band=(y,k,col)=>{g.fillStyle=col;g.fillRect(0,y,w,k);g.fillStyle='#0000001c';g.fillRect(0,y-3,w,3);g.fillRect(0,y+k,w,3);g.fillStyle='#ffffff22';for(let i=0;i<k;i+=4)g.fillRect(0,y+i,w,1)};
  band(96,112,s);band(228,18,s);band(58,18,s);
  // greca de rombos tejida en la franja ancha
  g.fillStyle=c;for(let i=0;i<32;i++){const x=i*16+8,y=152;g.beginPath();g.moveTo(x,y-26);g.lineTo(x+6,y);g.lineTo(x,y+26);g.lineTo(x-6,y);g.fill()}
  const e=g.createLinearGradient(0,0,w,0);e.addColorStop(0,'#0002');e.addColorStop(.012,'#0000');e.addColorStop(.988,'#0000');e.addColorStop(1,'#0002');g.fillStyle=e;g.fillRect(0,0,w,h);
  g.strokeStyle='#ffffffb0';g.lineWidth=2.5;g.setLineDash([13,9]);for(const x of[13,w-13]){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}}));

// madera
const grain=(base,dark)=>canvas(256,1024,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<120;i++){g.strokeStyle=dark+(i%3?'24':'48');g.lineWidth=rnd(.6,3);const x=rnd(-10,w+10),k=rnd(4,18),f=rnd(TAU);g.beginPath();for(let y=0;y<=h;y+=32)g.lineTo(x+Math.sin(y/h*TAU+f)*k,y);g.stroke()}});
export const woodT=tex(grain('#dfa766','#7a4315')),paintT=tex(grain('#ffffff','#c9b8a0'));
export const poleT=tex(canvas(256,256,(g,w,h)=>{g.fillStyle='#fff6e0';g.fillRect(0,0,w,h);g.fillStyle='#2447e0';for(const o of[-256,0,256]){g.beginPath();g.moveTo(0,o+128);g.lineTo(w,o-128);g.lineTo(w,o);g.lineTo(0,o+256);g.fill()}}));export const rulerBase=grain('#f0bb6c','#a0601c');
export const rulerT=tex(canvas(256,2048,(g,w,h)=>{g.drawImage(rulerBase,0,0,w,h);g.fillStyle='#4a2508';g.textAlign='center';g.textBaseline='middle';g.font='700 46px Rubik,sans-serif';
  for(let i=0;i<110;i++){const y=h-i*h/110,l=i%10?i%5?26:40:58;g.fillRect(8,y-2,l,4);g.fillRect(w-8-l,y-2,l,4);if(i%10===0&&i){g.fillText(i/10,w/2,y)}}g.fillStyle='#ffffff30';g.fillRect(0,0,6,h);g.fillRect(w-6,0,6,h)}));

// punto: cada puntada es una V
const stitch=canvas(32,32,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(const q of[-1,1])wrapBlob(g,w,h,16+q*7.5,16,8.5,19,q*.5,'rgba(255,255,255,1)')});
const knitH=canvas(256,256,(g)=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++)g.drawImage(stitch,x*32,y*32)});
export const knitN=tex(normals(knitH,2.4),{data:1});knitN.repeat.set(4,9);
export const COLSN=32,ROWSN=56,ROWST=72; // las 16 últimas filas son el parche de la puntera
const DIB=['0001000,0101010,0011100,1111111,0011100,0101010,0001000','0110110,1111111,1111111,0111110,0011100,0001000','0001000,0011000,0011010,0111110,1111111,1110111,0110110','0111110,1111111,1001001,1111111,0110110,0111110,0101010','0001110,0011100,0111000,1111110,0001100,0011000,0010000','0001000,0001000,1111111,0111110,0011100,0110110,0100010'].map(s=>s.split(',').map(l=>l+'0'));
export function knitColor(A,B,pat,px){ // px = píxeles por puntada
  return tex(canvas(COLSN*px,ROWST*px,(g,w,h)=>{
    for(let r=0;r<ROWST;r++)for(let c=0;c<COLSN;c++){
      const s=r/ROWSN;let b=s<.13||s>.86;
      if(!b){if(pat===0)b=Math.floor((r-8)/4)%2===1;
        if(pat===1){const y=(r-9)%8,x=(c+(Math.floor((r-9)/8)%2)*4)%8;b=(y===1||y===4)?(x>1&&x<4):(y===2||y===3)&&x>0&&x<5}
        if(pat===2){const y=(r-9)%12,x=c%8;b=y===11?x%2===0:Math.abs(y-5)+Math.abs(x-3.5)<4.1&&Math.abs(y-5)+Math.abs(x-3.5)>1.4}
        if(pat===3)b=r===9||r===11;
        if(pat>3){const m=DIB[pat-4],H=m.length+3,q=r-9;if(q>=0){const y=q%H,f=Math.floor(q/H)%2*4;b=y<m.length&&m[y][(c+f)%8]==='1'}}}
      // talón: por detrás (la columna 24 mira atrás)
      const hx=Math.abs(((c-24+48)%32)-16);if(s>.46&&s<.62&&16-hx<8.5-Math.abs(s-.54)*52)b=true;
      g.fillStyle=b?B:A;g.fillRect(c*px,h-(r+1)*px,px,px);
      if(s<.115&&c%4<2){g.fillStyle='#7a2f3a26';g.fillRect(c*px,h-(r+1)*px,px,px)}
      if(Math.random()<.5){g.fillStyle=Math.random()<.5?'#ffffff12':'#00000012';g.fillRect(c*px,h-(r+1)*px,px,px)}
    }
    g.globalCompositeOperation='multiply';const p=g.createPattern(canvas(px,px,q=>{q.drawImage(stitch,0,0,px,px);q.globalCompositeOperation='lighten';q.fillStyle='#f6e2d2';q.fillRect(0,0,px,px)}),'repeat');g.fillStyle=p;g.fillRect(0,0,w,h)}),{an:8})}

// azulejo
export const tileC=tex(canvas(1024,1024,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);const n=8,k=w/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=rnd(.93,1);g.fillStyle=`rgb(${255*v},${255*v},${250*v})`;g.beginPath();g.roundRect(x*k+3,y*k+3,k-6,k-6,9);g.fill()}g.globalCompositeOperation='destination-over';g.fillStyle='#ead3a0';g.fillRect(0,0,w,h);g.globalCompositeOperation='multiply';}),{});
const tileH=canvas(512,512,(g,w)=>{g.fillStyle='#000';g.fillRect(0,0,w,w);g.filter='blur(1.5px)';for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle='#fff';g.beginPath();g.roundRect(x*64+4,y*64+4,56,56,6);g.fill()}});
export const tileN=tex(normals(tileH,1.6),{data:1});

// lana e hilo de carrete
export const threadN=tex(normals(canvas(64,64,(g,w,h)=>{for(let y=0;y<h;y++){const v=Math.abs(Math.sin(y/h*Math.PI*4))*255;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y,w,1)}}),2),{data:1});
export const yarnN=tex(normals(canvas(64,64,(g,w,h)=>{g.fillStyle='#222';g.fillRect(0,0,w,h);for(let i=0;i<4;i++)wrapBlob(g,w,h,i*16+8,32,5,34,.62,'rgba(255,255,255,1)')}),2),{data:1});
// esponja
const pores=canvas(512,512,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<420;i++){const r=Math.pow(rnd(),3)*17+3;wrapBlob(g,w,h,rnd(w),rnd(h),r,r*rnd(.6,1),rnd(TAU),'rgba(0,0,0,1)')}});
export const spongeN=tex(normals(pores,2.5),{data:1});
export const spongeC=tex(canvas(512,512,(g,w,h)=>{g.fillStyle='#ffd93b';g.fillRect(0,0,w,h);g.globalCompositeOperation='multiply';g.globalAlpha=.42;g.drawImage(pores,0,0)}));
export const blobT=new THREE.CanvasTexture(canvas(128,128,g=>{const q=g.createRadialGradient(64,64,4,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.45,'rgba(255,255,255,.62)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}));

// etiqueta del detergente ZAS
export const labelT=tex(canvas(512,512,(g,w,h)=>{g.fillStyle='#fffdf4';g.fillRect(0,0,w,h);g.fillStyle='#2447e0';g.beginPath();g.ellipse(256,300,300,150,-.12,0,TAU);g.fill();g.fillStyle='#ffd23f';g.beginPath();g.moveTo(256,30);g.bezierCurveTo(330,130,350,170,350,215);g.arc(256,215,94,0,Math.PI);g.bezierCurveTo(162,170,182,130,256,30);g.fill();
  g.save();g.translate(256,318);g.rotate(-.12);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.font='400 158px Chango,sans-serif';g.strokeStyle='#14206b';g.lineWidth=26;g.strokeText('ZAS',0,0);g.fillStyle='#fffdf4';g.fillText('ZAS',0,0);g.restore();g.fillStyle='#e8402a';g.font='700 40px Rubik,sans-serif';g.textAlign='center';g.fillText('quita hasta la pareja',256,476)}));
export const metaT=tex(canvas(2048,384,(g,w,h)=>{g.fillStyle='#e8402a';g.fillRect(0,0,w,h);for(let i=0;i<48;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'#fffdf4':'#14206b';const k=w/48;g.fillRect(i*k,j*k,k,k);g.fillRect(i*k,h-(j+1)*k,k,k)}g.font='400 220px Chango,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#a32413';g.fillText('META',w/2,h/2+20);g.fillStyle='#fffdf4';g.fillText('META',w/2,h/2+8)}));
export const soapT=tex(canvas(512,512,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);g.filter='blur(3px)';g.strokeStyle='#202020';g.lineWidth=16;g.beginPath();g.ellipse(256,256,226,206,0,0,TAU);g.stroke();g.fillStyle='#202020';g.setTransform(1,0,0,1.5,0,-131);g.font='400 112px Chango,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('BURBU',256,262)}),{data:1});
export const soapN=tex(normals(soapT.image,5),{data:1});soapN.wrapS=soapN.wrapT=THREE.ClampToEdgeWrapping;
export const skyT=tex(canvas(512,512,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#4aa7ff');q.addColorStop(1,'#cfeeff');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#ffffffee';for(const[cx,cy,s]of[[150,330,1.1],[380,230,.8],[330,430,1.4]])for(let i=0;i<9;i++){g.beginPath();g.arc(cx+(i-4)*22*s,cy-Math.sin(i/8*Math.PI)*34*s+rnd(-6,6),(18+Math.sin(i/8*Math.PI)*24)*s,0,TAU);g.fill()}}));
