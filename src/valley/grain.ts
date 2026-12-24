/** Blades of grass, gravel and paving, drawn once by the graphics chip: the ground is sharp close by. */
import * as T from "three";

export function grain(renderer: T.WebGLRenderer, side = 1024) {
  const target = new T.WebGLRenderTarget(side, side, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
    anisotropy: 8,
  });
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
varying vec2 U;
vec3 hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
/* Blades that all lean away from the guest, so they seem to stand. */
float blades(float n,float seed,float v){
 vec2 p=U*n,c=floor(p);
 for(int y=-3;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 o=c+vec2(x,y);
  vec3 h=hash(mod(o,n)+seed);
  float lean=(h.z-.5)*1.5,tall=1.5+1.4*h.x;
  vec2 d=p-o-h.xy;
  float t=clamp(d.y/tall,0.,1.);
  float w=.17*(1.-t*.92);
  float off=abs(d.x-lean*t*t);
  float in_=step(0.,d.y)*step(d.y,tall)*(1.-smoothstep(w*.62,w,off));
  v=mix(v,(.3+.62*t)*(.72+.5*h.y)+.1*smoothstep(w*.5,0.,off),in_);
 }
 return v;
}
float stones(float n,float seed,out float own){
 vec2 p=U*n,c=floor(p);float a=9.,b=9.;own=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 o=c+vec2(x,y);vec3 h=hash(mod(o,n)+seed);
  float d=length((p-o-.15-.7*h.xy)*vec2(1.,1.25));
  if(d<a){b=a;a=d;own=h.z;}else b=min(b,d);
 }
 return b-a;
}
void main(){
 float g=.34;
 g=blades(19.,1.,g);g=blades(23.,5.,g);g=blades(29.,9.,g);g=blades(31.,14.,g);
 float k,l;
 float a=stones(52.,3.,k),b=stones(121.,8.,l);
 // Fine gravel with a few larger stones pressed into the dust.
 float s=.5+.13*(l-.5)*smoothstep(0.,.3,b)-.07*(1.-smoothstep(0.,.16,b));
 float big=step(.86,k)*smoothstep(.12,.34,a);
 s=mix(s,.5+.5*(k-.93)+.07*smoothstep(.2,.7,a),big);
 // Paving stones laid in arcs.
 vec2 q=U*vec2(12.,16.);q.x+=.5*mod(floor(q.y),2.);
 vec2 c=floor(q),e=abs(fract(q)-.5);vec3 h=hash(vec2(mod(c.x,12.),mod(c.y,16.))+20.);
 float round_=length(max(e-vec2(.3,.27),0.));
 float top=1.-smoothstep(.1,.2,round_);
 float p=mix(.2,.5+.24*(h.x-.5)+.1*(l-.5)+.08*(1.-smoothstep(0.,.2,round_)),top);
 gl_FragColor=vec4(g,s,p,1.);
}`,
    }),
  );
  quad.frustumCulled = false;
  const scene = new T.Scene().add(quad),
    /** Once at the start, and again when the browser has taken the memory of the chip away. */
    draw = () => {
      renderer.setRenderTarget(target);
      renderer.render(scene, new T.Camera());
      renderer.setRenderTarget(null);
      quad.geometry.dispose();
      quad.material.dispose();
    };
  draw();
  return { texture: target.texture, draw, dispose: () => target.dispose() };
}
