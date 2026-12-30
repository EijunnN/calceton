// Three.js con las curvas aligeradas en pantallas táctiles: mismas formas y tamaños, menos caras.
import * as T from 'three';
export const LOW=matchMedia('(pointer:coarse)').matches;
// n: caras que pide la pieza; r: su tamaño. Lo enorme conserva más, que su silueta se ve de cerca.
const few=(n,min,r=1)=>Math.min(n,Math.max(min,Math.round(n*(r>20?1:r>3?.7:r<.3?.45:.55))));
// lados mínimos para que un aro se lea redondo
const round=r=>r>3?44:r>.9?28:r>.3?16:9;
const G={
  SphereGeometry:function(r=1,w=32,h=16,...a){return new T.SphereGeometry(r,few(w,r<.3?6:10,r),few(h,r<.3?4:7,r),...a)},
  CylinderGeometry:function(a=1,b=1,h=1,n=32,...o){return new T.CylinderGeometry(a,b,h,few(n,7,Math.max(a,b)),...o)},
  TorusGeometry:function(r=1,t=.4,k=12,n=48,...a){return new T.TorusGeometry(r,t,few(k,t<.06?4:6,t*3),few(n,round(r),r),...a)},
  CircleGeometry:function(r=1,n=32,...a){return new T.CircleGeometry(r,few(n,r<.3?8:round(r),r),...a)},
  LatheGeometry:function(p,n=12,...a){return new T.LatheGeometry(p,few(n,Math.max(12,round(Math.max(...p.map(q=>q.x)))),Math.max(...p.map(q=>q.x))),...a)},
  TubeGeometry:function(c,n=64,r=1,k=8,...a){return new T.TubeGeometry(c,few(n,8),r,few(k,5,r),...a)},
  ConeGeometry:function(r=1,h=1,n=32,...a){return new T.ConeGeometry(r,h,few(n,10),...a)},
  CapsuleGeometry:function(r=1,h=1,c=4,n=8){return new T.CapsuleGeometry(r,h,few(c,2),few(n,6))},
  ExtrudeGeometry:function(s,o={}){return new T.ExtrudeGeometry(s,{...o,bevelSegments:Math.min(o.bevelSegments??3,(o.bevelSegments??3)>4?3:2),curveSegments:few(o.curveSegments??12,2)})},
  IcosahedronGeometry:function(r=1,d=0){return new T.IcosahedronGeometry(r,d>3?d-1:d)}};
export const THREE=LOW?{...T,...G}:T;
// sombras: 9 lecturas por píxel en lugar de 16, con el mismo borde suave
if(LOW)T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 tx=vec2(1.)/shadowMapSize,uv=shadowCoord.xy,f=fract(uv*shadowMapSize);uv+=(.5-f)*tx;vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);
			#define SH(i,j) texture2DCompare(shadowMap,uv+vec2(i,j)*tx,shadowCoord.z)
			shadow=(dot(wx,vec3(SH(-1.,-1.),SH(0.,-1.),SH(1.,-1.)))*wy.x+dot(wx,vec3(SH(-1.,0.),SH(0.,0.),SH(1.,0.)))+dot(wx,vec3(SH(-1.,1.),SH(0.,1.),SH(1.,1.)))*wy.z)*.25;
		#elif defined( SOMBRA_COMPLETA )`);
