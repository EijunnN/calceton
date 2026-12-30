// Piezas pequeñas que comparten las reglas de varias rondas.
import {TAU,rnd} from './map.js';
import {actors} from './sim.js';
export const CD=150; // centro de las pistas redondas y cuadradas dentro de la sala
export const live=()=>actors.filter(a=>!a.out&&!a.rank),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),pick=a=>a[Math.floor(rnd(a.length))];
export const goTo=(b,x,d,k=1.6)=>{const dx=(x-b.x)*k,dd=(d-b.d)*k,l=Math.hypot(dx,dd);b.mx=l>1?dx/l:dx;b.md=l>1?dd/l:dd;return Math.hypot(x-b.x,d-b.d)};
export const ring=(r,cd=CD,y=0)=>(s,n)=>{const a=s/n*TAU-Math.PI/2;return[Math.cos(a)*r,y,cd+Math.sin(a)*r]};
// barra que gira a ras de suelo o por alto
export const barAt=(a,x,d,an)=>{const c=Math.cos(an),n=Math.sin(an),dx=a.x-x,dd=a.d-d;return{al:dx*c+dd*n,pe:-dx*n+dd*c,c,n}};
