// Miniaturas del vestuario: se dibujan con el mismo motor en una esquina del lienzo, justo antes de pintar el fotograma.
import {THREE} from './geo.js';
import {Sock,ropaM} from './sock.js';
import {pieza,HUECOS} from './ropa.js';
const cola=[];let S=null,cam,item,muda;
function monta(scene){S=new THREE.Scene();S.background=new THREE.Color('#aebcf5');S.environment=scene.environment;S.environmentIntensity=.4;
  const a=new THREE.DirectionalLight('#fff3dc',1.9);a.position.set(-3,5,-5);const b=new THREE.DirectionalLight('#cfdcff',.6);b.position.set(4,2,4);S.add(a,b,new THREE.HemisphereLight('#ffffff','#8f8fc4',.35));
  cam=new THREE.PerspectiveCamera(24,1,.1,60);item=new THREE.Mesh(new THREE.BufferGeometry(),ropaM);S.add(item);muda=new Sock(S,1,true)}
const ver=new Map();
// pide una miniatura cuando su casilla vaya a verse
let ojo;export function revelar(raiz,lienzo,que){ver.set(lienzo,que);(ojo??=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){ojo.unobserve(e.target);cola.push(e.target)}},{root:raiz,rootMargin:'160px'})).observe(lienzo)}
// las que de frente no se entienden, desde donde mejor se ven
const MIRA={'Huevo frito':[-.35,1.15,-1],'Aleta de tiburón':[-1,.25,-.5],'Gorra para atrás':[-.8,.35,.9],'Pañuelo rojo':[-1,.3,.55],'Nariz de zanahoria':[-1,.2,-.5],'Llave de cuerda':[-.9,.4,1],'Desatascador':[-.45,.1,-1],'Gorguera':[-.3,.9,-1],'Capa de héroe':[-.8,.2,1]};
const caja=new THREE.Box3(),esf=new THREE.Sphere(),dir=new THREE.Vector3();
export function icono(R,scene){if(!cola.length)return;if(!S)monta(scene);
  const k=R.getPixelRatio(),lado=Math.min(128,Math.floor(Math.min(innerWidth,innerHeight))),old=R.getScissorTest();R.setScissorTest(true);R.setViewport(0,0,lado/k,lado/k);R.setScissor(0,0,lado/k,lado/k);
  for(let n=0;n<3&&cola.length;n++){const cv=cola.shift(),q=ver.get(cv);item.visible=q.h!==undefined;muda.root.visible=!item.visible;
    if(item.visible){item.geometry=pieza(q.h,q.k);caja.setFromBufferAttribute(item.geometry.attributes.position).getBoundingSphere(esf);q.h===3?dir.set(-.5,.25,1):q.h===1?dir.set(-.35,.12,-1):dir.set(-.45,q.h===2?.5:.32,-1)}
    else{muda.look(q.c,q.p,true,q.w);let top=2.05;for(const h of[0,3]){const g=pieza(h,q.w[h]);if(g){caja.setFromBufferAttribute(g.attributes.position);top=Math.max(top,caja.max.y+.05)}}esf.set(new THREE.Vector3(.05,top/2,-.03),Math.max(1.16,top*.51+.04));dir.set(-.62,.16,-1)}
    const mm=item.visible&&MIRA[HUECOS[q.h][1][q.k].n];if(mm)dir.set(...mm);dir.normalize();cam.position.copy(esf.center).addScaledVector(dir,esf.radius*.97/Math.sin(cam.fov*Math.PI/360));cam.lookAt(esf.center);
    R.render(S,cam);const x=cv.getContext('2d');x.clearRect(0,0,128,128);x.drawImage(R.domElement,0,R.domElement.height-lado,lado,lado,0,0,128,128)}
  R.setScissorTest(old);R.setViewport(0,0,R.domElement.width/k,R.domElement.height/k)}
