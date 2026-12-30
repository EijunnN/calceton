// El calcetín: malla de punto con cuatro huesos (pie, puntera, caña y puño).
import {THREE,LOW} from './geo.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TAU,lerp,clamp,sstep,rnd} from './map.js';
import {knitColor,knitN} from './tex.js';
import {pieza,une} from './ropa.js';
export const COLS=[['#e8402a','#fff3d6'],['#2447e0','#ffdb45'],['#ff8f1f','#6a2bb0'],['#0f9d88','#ffb3cf'],['#ee4c97','#fff3d6'],['#7a3fd0','#a8ee5a'],['#fff3d6','#e8402a'],['#2b2f55','#5fdcff'],['#c9191e','#1f9a55'],['#20212e','#f0b81f'],['#bfe8fa','#ffffff'],['#8a5a34','#ffe2b8']];
export const PATS=['Rayas','Lunares','Rombos','Liso','Copos','Corazones','Llamas','Calaveras','Rayos','Estrellas'];
export const fuzz=(m,k=.45)=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float fz=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);outgoingLight+=(diffuseColor.rgb*.8+.2)*fz*${k.toFixed(2)};\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'fz'+k;return m};

// velo: trama de puntos que deja ver al jugador cuando algo queda pegado a la cámara
export const veilR={value:new THREE.Vector2(1,2)},ojoP={value:new THREE.Vector3()}; // ojoP: el calcetín visto desde la cámara (x, y, profundidad)
// modo 'z': por profundidad (decorado fundido); 'o': objeto entero según su distancia; 'g': solo a mano; 'p': ventana alrededor del jugador si tapa la vista
export const veil=(m,mode='z',u={value:1})=>{m.userData.velo=mode;const o=m.onBeforeCompile,k=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{o.call(m,s,r);s.uniforms.gh=u;s.uniforms.vr=veilR;s.uniforms.oj=ojoP;
  if(mode==='o')s.vertexShader='varying float vod;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvod=distance(modelMatrix[3].xz,cameraPosition.xz)+1.2;');
  const e=mode==='p'?'max(.1,max(smoothstep(1.15,2.1,length(-vViewPosition.xy*oj.z/vViewPosition.z-oj.xy)),smoothstep(oj.z-2.4,oj.z-1.5,vViewPosition.z)))':mode==='g'?'gh':mode==='o'?'smoothstep(vr.x-.3,vr.x+.7,vod)':'smoothstep(vr.x,vr.y,vViewPosition.z)';
  s.fragmentShader='uniform float gh;uniform vec2 vr;uniform vec3 oj;'+(mode==='o'?'varying float vod;':'')+'\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`float vl=${e};if(vl<.99&&vl*1.12-.12<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))+.004)discard;
#include <clipping_planes_fragment>`)};m.customProgramCacheKey=()=>k+'veil'+mode;return m};
const makeBody=(J,S)=>{
  const cv=new THREE.CatmullRomCurve3([[1.86,.05],[1.5,.02],[1.05,.04],[.66,.13],[.41,.02],[.345,-.3],[.335,-.66],[.325,-.98]].map(([y,z])=>new THREE.Vector3(0,y,z)));
  const CAP=Math.round(S*.95),R=[]; // anillos: centro, tangente, radio, v, sombra
  for(const[y,r,k]of[[1.32,.33,.12],[1.55,.345,.2],[1.74,.36,.42],[1.84,.385,.75],[1.885,.42,1]])R.push({y,z:.05,ty:-1,tz:0,r,v:.03,k,in:1});
  for(let i=0;i<=S;i++){const s=i/S,p=cv.getPointAt(s),t=cv.getTangentAt(s);
    let r=s<.42?lerp(.415,.39,s/.42):s<.6?lerp(.39,.415,sstep(.42,.54,s)):lerp(.415,.375,(s-.6)/.25);
    if(s<.13)r=.445+.018*Math.sin(s/.13*Math.PI)-.03*sstep(.105,.13,s)-(i===0?.012:0);
    if(s>.84)r*=Math.sqrt(Math.max(0,1-((s-.84)/.16)**2));
    const e={y:p.y,z:p.z,ty:t.y,tz:t.z,r,v:s,k:1};R.push(e);if(i===CAP)R.push({...e,cap:1});else if(i>CAP)e.cap=1}
  const P=[],U=[],C=[],I=[],SI=[],SW=[];
  for(const q of R)for(let j=0;j<=J;j++){const a=j/J*TAU,rib=q.v<.13&&!q.in?1+.014*Math.cos(a*8):1,c=Math.cos(a)*q.r*rib,n=Math.sin(a)*q.r*rib;
    // sección algo aplastada en el pie para que apoye
    const y=Math.max(q.y+n*-q.tz,.008+(q.v>.6?0:.0)),z=q.z+n*q.ty;
    P.push(c*(q.v>.6?1.07:1),y,z);if(q.cap)U.push(.5+c*.41,(64+n*q.ty*0+n*15)/72);else U.push(j/J,q.v*56/72);const ao=q.k*(1-.28*Math.max(0,1-y/.22));C.push(ao,ao,ao);
    const toe=sstep(-.28,-.62,q.z),top=sstep(1,1.55,q.y),sh=sstep(.42,.95,q.y);
    if(toe>0){SI.push(0,1,0,0);SW.push(1-toe,toe,0,0)}else{SI.push(0,2,3,0);SW.push(1-sh,sh*(1-top),sh*top,0)}}
  for(let i=0;i<R.length-1;i++)for(let j=0;j<J;j++){const a=i*(J+1)+j,b=a+J+1;I.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();const f=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));f('position',P,3);f('uv',U,2);f('color',C,3);f('skinWeight',SW,4);g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));g.setIndex(I);g.computeVertexNormals();
  const N=g.attributes.normal;for(let i=0;i<R.length;i++){const a=i*(J+1),b=a+J;const v=new THREE.Vector3().fromBufferAttribute(N,a).add(new THREE.Vector3().fromBufferAttribute(N,b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z)}
  // costura de la puntera: misma normal a ambos lados
  {const a0=(5+CAP)*(J+1),b0=a0+J+1;for(let j=0;j<=J;j++){const v=new THREE.Vector3().fromBufferAttribute(N,a0+j).add(new THREE.Vector3().fromBufferAttribute(N,b0+j)).normalize();N.setXYZ(a0+j,v.x,v.y,v.z);N.setXYZ(b0+j,v.x,v.y,v.z)}}
  return g};
const bodyHi=LOW?makeBody(24,40):makeBody(28,60),body=LOW?makeBody(18,28):bodyHi,bodyFar=LOW?makeBody(12,16):body;

const C=new THREE.Color();export const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3);C.set(c);for(let i=0;i<n;i++)C.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const TOPY=1.12,sph=(r,a=18,b=14)=>new THREE.SphereGeometry(r,a,b);
const eyesG=mergeGeometries([-1,1].flatMap(q=>[paint(new THREE.SphereGeometry(.165,24,12,0,TAU,0,1.75).rotateX(-Math.PI/2).scale(1,1.1,.8).translate(q*.172,0,0),'#ffffff'),paint(sph(.098).scale(1,1.1,.5).translate(q*.162,-.005,-.112),'#15153a'),paint(sph(.032,8,6).translate(q*.162+.035,.045,-.158),'#ffffff')]));
const mouthG=(()=>{const s=new THREE.Shape();s.moveTo(-.15,.03);s.quadraticCurveTo(0,.06,.15,.03);s.quadraticCurveTo(.12,-.13,0,-.135);s.quadraticCurveTo(-.12,-.13,-.15,.03);
  const wrap=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,p.getZ(i)+(.41-Math.sqrt(Math.max(.01,.168-x*x))))}g.computeVertexNormals();return g};
  return mergeGeometries([paint(wrap(new THREE.ShapeGeometry(s,12).rotateY(Math.PI)),'#4b1024'),paint(wrap(new THREE.CircleGeometry(.072,16).scale(1,.6,1).rotateY(Math.PI).translate(0,-.082,-.006)),'#ff7d92')])})();
// prendas: el alfa del color dice si es tela (1), plástico (.5) o metal (0)
export const ropaM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});ropaM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
float fa=vColor.a;roughnessFactor=fa>.75?.88:fa>.25?.2:.24;metalnessFactor=fa<.25?.78:0.;diffuseColor.a=1.;`).replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*(fa>.75?.1:.06)+(fa>.75?pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6)*.3*(diffuseColor.rgb*.8+.2):vec3(0.));\n#include <opaque_fragment>`)};ropaM.customProgramCacheKey=()=>'ropa';veil(ropaM,'o');
const tagG=paint(new THREE.BoxGeometry(.13,.17,.012),'#fffdf4');
const faceM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.22,side:THREE.DoubleSide}),accM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55});veil(faceM,'o');veil(accM,'o');
// sombra propia: compartir el material de sombra con el decorado obligaba a recalcularlo en cada calcetín
const sombraM=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
const mats=new Map(),NADA=new THREE.BufferGeometry();
function material(c,p,hi){const k=c+'-'+p+hi;if(!mats.has(k)){const m=fuzz(new THREE.MeshStandardMaterial({map:knitColor(...COLS[c],p,hi?16:8),normalMap:knitN,normalScale:new THREE.Vector2(.85,.85),roughness:.92,vertexColors:true}),hi?.85:.4);m.envMapIntensity=.55;m.emissive.set('#ffffff');m.emissiveMap=m.map;m.emissiveIntensity=.17;veil(m,'o');mats.set(k,m)}return mats.get(k)}

export class Sock{
  constructor(scene,acc,me){this.fine=!LOW||me;
    const B=this.b=[0,1,2,3].map(()=>new THREE.Bone());B[1].position.set(0,.22,-.36);B[2].position.set(0,.5,.06);B[3].position.set(0,TOPY-.5,-.03);B[0].add(B[1],B[2]);B[2].add(B[3]);
    this.root=new THREE.Group();this.piv=new THREE.Group();this.piv.position.y=.7;this.in=new THREE.Group();this.in.position.y=-.7;this.piv.add(this.in);this.root.add(this.piv);
    const m=this.m=new THREE.SkinnedMesh(acc===1&&this.fine?bodyHi:body,accM);m.add(B[0]);m.bind(new THREE.Skeleton(B));m.castShadow=m.receiveShadow=true;m.customDepthMaterial=sombraM;m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,-.2),1.7);this.in.add(m);
    if(!eyesG.moved){eyesG.translate(0,0,-.33);mouthG.translate(0,0,-.43);eyesG.moved=1}
    const at=(g,mat,y,z)=>{const o=new THREE.Mesh(g,mat);o.position.set(0,y-TOPY,z+.0);B[3].add(o);return o};
    this.eyes=at(eyesG,faceM,1.42,0);this.mouth=at(mouthG,faceM,1.12,0);this.acc=acc;
    this.hat=at(NADA,ropaM,0,0);this.hat.castShadow=true;this.tor=new THREE.Mesh(NADA,ropaM);this.tor.position.set(0,-.5,-.06);this.tor.castShadow=true;B[2].add(this.tor);this.tag=at(tagG,accM,1.6,.475);this.tag.position.x=.17;this.tag.rotation.set(.05,.32,.08);
    scene.add(this.root);
    Object.assign(this,{wk:1,sd:rnd()<.5?1:-1,hop:rnd(1),sy:1,vy:0,rx:0,rz:0,by:0,sx:0,sxv:0,sz:0,szv:0,toe:0,blink:rnd(4),pv:[0,0],air:0,h:0,imp:0});
  }
  // w: prenda de cabeza, cara, cuello y espalda. Las dos primeras van en el hueso del puño y las otras en el de la caña
  look(c,p,hi,w){this.m.material=material(c,p,hi);const k=w.join();if(k===this.ropa)return;this.ropa=k;
    for(const[o,l]of[[this.hat,[pieza(0,w[0]),pieza(1,w[1])]],[this.tor,[pieza(2,w[2]),pieza(3,w[3])]]]){const g=l.filter(Boolean);if(o.geometry!==NADA)o.geometry.dispose();o.geometry=g.length?une(g):NADA;o.hay=o.visible=g.length>0;if(o===this.hat){this.alto=1.9;if(g.length){o.geometry.computeBoundingBox();this.alto=Math.max(1.9,o.geometry.boundingBox.max.y)}}}}
  // en móvil, los que quedan lejos llevan una malla más sencilla (con margen para que no vaya y venga)
  lod(l,det=22){if(LOW){this.hat.visible=this.hat.hay&&l<det*1.55;this.tor.visible=this.tor.hay&&l<det*.9}if(this.fine)return;const f=l>(this.far?13:15);if(f!==this.far){this.far=f;this.m.geometry=f?bodyFar:body}}
  land(v){this.imp=Math.min(1,-v/16)}
  // a: corredor ya interpolado {x,y,d,f}; s: estado de la física
  pose(p,a,dt,t){
    const r=this.root,sp=Math.hypot(a.vx,a.vd);r.position.set(p.x,p.y,-p.d);
    // contoneo: gira un poco a cada salto para que la puntera asome a un lado y al otro
    const hopping=a.g&&!a.stun>0&&sp>.7;if(hopping&&this.hop<(this.ph??0))this.sd=-(this.sd||1);this.ph=this.hop;
    this.wg=lerp(this.wg||0,a.rank||a.stun>0||a.dive?0:(this.sd||1)*(sp>.7?.42:.3),1-Math.exp(-dt*9));r.rotation.y=-p.f+this.wg*this.wk;
    let y=0,sy=1,rx=0,rz=0,toe=0,contact=false;
    if(a.hang){const k=a.hang.k;this.hop=.3;if(k==='c'){const v=Math.abs(a.hang.v)>.2?1:0;sy=1.06+Math.sin(t*15)*.09*v;toe=.4*Math.sin(t*15)*v;rx=.08}else if(k==='m'){sy=1.12;rx=-.35;toe=.5}else{sy=1.16;rx=k==='r'?-(a.hang.q||0)*.8:.16+Math.sin(t*3)*.06;toe=.35+Math.sin(t*6)*.2}}
    else if(a.stun>0){sy=1.02;toe=.5*Math.sin(t*25)}
    else if(a.dive){rx=a.g?-1.42:-1.2;sy=1.1;toe=.35;y=a.g?-.28:0}
    else if(!a.g){this.hop=.3;sy=1+clamp(a.vy*.016,-.1,.2);rx=clamp(-a.vy*.018,-.22,.2);toe=clamp(a.vy*.07,-.45,.6)}
    else if(sp>.7){const pr=this.hop;this.hop=(this.hop+dt*(1.55+sp*.16))%1;const u=this.hop,amp=Math.min(1,sp/5);
      if(u<.3){const c=Math.sin(u/.3*Math.PI);sy=1-.2*c*amp;toe=-.28*Math.max(0,(u-.15)/.15)*amp;contact=pr>u}
      else{const q=(u-.3)/.7;y=4*q*(1-q)*.44*amp;sy=1+.13*Math.sin(q*Math.PI)*amp;toe=lerp(.55,-.25,q)*amp}
      rx=-.17*amp;rz=this.wg*-.24}
    else{this.hop=.3;sy=1+Math.sin(t*2.6+this.blink*3)*.018}
    if(this.imp>0){sy-=this.imp*.34;this.imp=Math.max(0,this.imp-dt*5.5)}
    if(a.flat>0){sy=.2;rx=0;y=0}
    // muelle vertical y retardo de la caña
    const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;
    const fx=(a.vx-this.pv[0])/Math.max(dt,.004),fd=(a.vd-this.pv[1])/Math.max(dt,.004);this.pv=[a.vx,a.vd];
    const cf=Math.cos(p.f),sf=Math.sin(p.f),lf=clamp(fx*sf+fd*cf,-60,60),ls=clamp(fx*cf-fd*sf,-60,60);
    for(let i=0;i<n;i++){this.vy+=((sy-this.sy)*620-this.vy*30)*h;this.sy+=this.vy*h;
      this.sxv+=((lf*.006+(a.stun>0?Math.sin(t*17)*.35:0)-this.sx)*170-this.sxv*13)*h;this.sx+=this.sxv*h;
      this.szv+=((ls*.006-this.sz)*170-this.szv*13)*h;this.sz+=this.szv*h}
    const k=1-Math.exp(-dt*22);this.by=lerp(this.by,y,1-Math.exp(-dt*45));this.toe=lerp(this.toe,toe,k);
    if(a.stun>0){this.rx=a.spin;this.rz=Math.sin(a.spin*.7)*.5}else{this.rx=Math.atan2(Math.sin(this.rx),Math.cos(this.rx));this.rx=lerp(this.rx,rx,k);this.rz=lerp(this.rz,rz,k)}
    const S=clamp(this.sy,.18,1.4),w=Math.min(1.38,1/Math.sqrt(S));this.piv.position.y=.7*S+this.by;this.in.position.y=-.7;this.piv.scale.set(w,S,w);this.piv.rotation.set(this.rx,0,this.rz);
    const B=this.b,bob=(this.sy-1)*.9;B[1].rotation.x=this.toe;B[2].rotation.set(clamp(this.sx*.7-bob*.25,-.6,.6),0,clamp(-this.sz*.7,-.5,.5));B[3].rotation.set(clamp(this.sx*1.1+bob*.7,-.75,.75),0,clamp(-this.sz*1.1,-.6,.6));
    this.blink-=dt;if(this.blink<-.13)this.blink=rnd(1.5,5);const hurt=a.stun>0;this.eyes.scale.y=lerp(this.eyes.scale.y,hurt?1.18:this.blink<0?.2:1,.5);const mo=hurt?1.5:!a.g?1.25:.95;this.mouth.scale.y=lerp(this.mouth.scale.y,mo,.3);
    return contact}
}
