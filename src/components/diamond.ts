import * as T from "three";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";

// A round brilliant cut described only by its facet planes (normal.xyz, distance).
// The same planes build the mesh and guide the light inside the stone.
function facets() {
  const planes = [new T.Vector4(0, 1, 0, 0.28)];
  const tier = (count: number, degrees: number, d: number, turn = 0) => {
    const tilt = (Math.abs(degrees) * Math.PI) / 180;
    for (let i = 0; i < count; i++) {
      const a = ((i + turn) / count) * Math.PI * 2;
      planes.push(
        new T.Vector4(
          Math.sin(tilt) * Math.cos(a),
          Math.sign(degrees) * Math.cos(tilt),
          Math.sin(tilt) * Math.sin(a),
          Math.sin(tilt) * d,
        ),
      );
    }
  };
  tier(8, 34, 0.97);
  tier(16, 43, 0.985, 0.5);
  tier(8, -41, 0.97);
  tier(8, -43.5, 1, 0.5);
  // A slim polished girdle keeps the outline perfectly round.
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    planes.push(new T.Vector4(Math.cos(a), 0, Math.sin(a), 0.93));
  }
  return planes;
}

function hull(planes: T.Vector4[]) {
  const points: T.Vector3[] = [],
    n = planes.map((p) => new T.Vector3(p.x, p.y, p.z)),
    bc = new T.Vector3(),
    ca = new T.Vector3(),
    ab = new T.Vector3();
  for (let i = 0; i < n.length; i++)
    for (let j = i + 1; j < n.length; j++)
      for (let k = j + 1; k < n.length; k++) {
        bc.crossVectors(n[j], n[k]);
        const det = n[i].dot(bc);
        if (Math.abs(det) < 1e-5) continue;
        ca.crossVectors(n[k], n[i]);
        ab.crossVectors(n[i], n[j]);
        const p = bc
          .clone()
          .multiplyScalar(planes[i].w)
          .addScaledVector(ca, planes[j].w)
          .addScaledVector(ab, planes[k].w)
          .divideScalar(det);
        if (
          n.every((m, q) => m.dot(p) < planes[q].w + 1e-4) &&
          !points.some((o) => o.distanceToSquared(p) < 1e-6)
        )
          points.push(p);
      }
  return new ConvexGeometry(points);
}

export function diamond() {
  const planes = facets();
  const material = new T.ShaderMaterial({
    uniforms: { planes: { value: planes }, time: { value: 0 } },
    vertexShader: `
varying vec3 P,E;flat varying vec3 F;
void main(){
 P=position;F=normal;
 E=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`,
    fragmentShader: `
#define COUNT ${planes.length}
uniform vec4 planes[COUNT];uniform mat4 modelMatrix;uniform float time;
varying vec3 P,E;flat varying vec3 F;
float lamp(vec3 d,vec3 at,float size){return smoothstep(size,size+.035,dot(d,normalize(at)));}
// Small bright lamps against darkness: contrast is what makes a diamond sparkle.
vec3 studio(vec3 local){
 vec3 d=normalize(mat3(modelMatrix)*local);
 float s=sin(time*.35)*.25;
 vec3 c=mix(vec3(.05,.035,.05),vec3(.3,.34,.44),smoothstep(-.5,.9,d.y));
 c+=vec3(1.25,1.2,1.12)*lamp(d,vec3(.5+s,.9,.6),.86);
 c+=vec3(.75,.9,1.2)*lamp(d,vec3(-.9,.35,.5-s),.88);
 c+=vec3(1.2,.72,.36)*lamp(d,vec3(.8,-.5,.3+s),.88);
 c+=vec3(1.)*lamp(d,vec3(-.25,.2+s,1.),.92);
 c+=vec3(1.1,.75,.7)*lamp(d,vec3(-.4,-.8,-.4),.9);
 c+=vec3(.8,.9,1.1)*lamp(d,vec3(.1,.5,-1.),.88);
 return c;
}
void main(){
 vec3 n=normalize(F),v=normalize(P-E);
 float f=.17+.83*pow(1.-max(0.,-dot(n,v)),5.);
 vec3 color=studio(reflect(v,n))*f;
 vec3 d=refract(v,n,1./2.42),p=P-n*.0005;
 float left=1.-f;
 for(int bounce=0;bounce<4;bounce++){
  float near=9.;vec3 wall=n;
  for(int i=0;i<COUNT;i++){
   float into=dot(planes[i].xyz,d);
   if(into>1e-4){
    float t=(planes[i].w-dot(planes[i].xyz,p))/into;
    if(t<near){near=t;wall=planes[i].xyz;}
   }
  }
  p+=d*max(0.,near-.0005);
  vec3 r=refract(d,-wall,2.36),g=refract(d,-wall,2.42),b=refract(d,-wall,2.5);
  if(dot(g,g)>.1||bounce==3){
   vec3 back=reflect(d,wall);
   if(dot(r,r)<.1)r=back;if(dot(g,g)<.1)g=back;if(dot(b,b)<.1)b=back;
   color+=left*.88*vec3(studio(r).r,studio(g).g,studio(b).b);
   left*=.12;
  }
  d=reflect(d,wall);
  if(left<.05)break;
 }
 gl_FragColor=vec4(pow(color,vec3(.82))*1.08,1.);
}`,
  });
  return new T.Mesh(hull(planes), material);
}
