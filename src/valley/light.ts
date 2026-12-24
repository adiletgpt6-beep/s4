/** How the baked valley is painted: evening melts into night, far things sink into the haze. */
import * as T from "three";

/** Shared by every material, so one change turns the whole valley. */
export const air = {
  time: { value: 0 },
  /** 0 golden evening, 1 night */
  night: { value: 0 },
  /** The pink half hour in between. */
  dusk: { value: 0 },
  haze: { value: new T.Color() },
  /** Fireworks light the valley for a moment. */
  flash: { value: new T.Color(0, 0, 0) },
  /** The valley unfolds like a pop-up book: everything nearer than this line stands. */
  front: { value: -1e3 },
  /** Lamps are lit up to this line, one after another along the road. */
  wake: { value: -1e3 },
  wind: { value: 1 },
};

/** The colour of a point at this hour, from its evening and its night with all lamps lit. */
export const MOOD = `
uniform float night,dusk,wake;
vec3 mood(vec3 a,vec3 b,float z){
 // Without lamps only the moonlight is left: the blue part of the night.
 vec3 dark=mix(b.b*vec3(.6,.7,1.)*.94,b,smoothstep(wake-5.,wake+5.,z));
 vec3 c=mix(a,dark,smoothstep(0.,1.,night));
 float d=dusk*(1.-night*.6);
 c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.08,.84,.98),.28*d);
 return c*mix(vec3(1.),vec3(1.05,.83,.9),d);
}`;
const PLACE = `
varying vec3 tint;varying float mist;varying vec3 world;
uniform float time,front,wind;uniform vec3 haze,flash;
/* A soft jump out of the ground. */
float rise(float d){float t=clamp(d,0.,1.);return t>=1.?1.:1.-pow(2.,-9.*t)*cos(t*8.6);}
void place(vec4 p,vec3 c,float clear){
 world=p.xyz;
 vec4 v=viewMatrix*p;
 float d=length(v.xyz);
 mist=(1.-exp(-d*.00125*(1.+.9*exp(-max(p.y-8.,0.)*.03))))*clear;
 tint=c+flash*c*exp(-d*.004)*1.5;
 gl_Position=projectionMatrix*v;
}`;
const PIXEL = `
uniform vec3 haze;
varying vec3 tint;varying float mist;varying vec3 world;`;

export function paint(o: {
  vertex: string;
  pixel?: string;
  extra?: string;
  uniforms?: Record<string, T.IUniform>;
  side?: T.Side;
}) {
  return new T.ShaderMaterial({
    uniforms: { ...air, ...o.uniforms },
    vertexShader: MOOD + PLACE + o.vertex,
    fragmentShader:
      PIXEL +
      (o.extra ?? "") +
      `
void main(){
 vec3 c=tint;
 ${o.pixel ?? ""}
 gl_FragColor=vec4(mix(c,haze,mist),1.);
}`,
    side: o.side ?? T.FrontSide,
  });
}

/** Buildings and sets: two baked colours for every point. */
export const still = (own: Record<string, T.IUniform>, side?: T.Side) =>
  paint({
    uniforms: own,
    side,
    vertex: `
attribute vec3 a,b;uniform float clear;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 place(p,mood(a,b,p.z),clear);
}`,
  });

/** Roses, buds and leaves: one small model, thousands of places. */
export const copies = (own: Record<string, T.IUniform>, two: boolean) =>
  paint({
    uniforms: own,
    side: two ? T.DoubleSide : T.FrontSide,
    vertex: `
attribute vec3 a;attribute vec3 at;attribute vec4 turn;attribute float big;attribute vec3 ia,ib;
uniform float bloom;uniform vec3 size;
void main(){
 vec4 q=normalize(turn*2.-1.);
 vec3 p=position*big*bloom;
 p+=2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);
 vec4 w=modelMatrix*vec4(at*size+p,1.);
 vec3 c=mood(ia,ib,w.z),n=normalize(p+vec3(0.,1e-5,0.));
 // The side of the sun is brighter, and the depth between the petals is not grey but a deeper rose.
 c*=mix(1.+.2*dot(n,vec3(-.57,.36,.74)),1.+.16*n.y,night);
 float t=a.g*1.1;
 place(w,mix(c*c*vec3(1.,.82,.86),c,smoothstep(.05,.85,t))*(.44+.58*t),1.);
}`,
  });

/** Trees: every point of every tree has a colour of its own, kept in a picture. */
export const trees = (own: Record<string, T.IUniform>) =>
  paint({
    uniforms: own,
    vertex: `
attribute float id,sway,tone;attribute vec3 at;attribute vec2 form;attribute float row;
uniform highp sampler2D dyes;uniform vec3 lo,size;uniform float rows;
void main(){
 vec3 a=texelFetch(dyes,ivec2(int(id+.5),int(row+.5)),0).rgb;
 vec3 b=texelFetch(dyes,ivec2(int(id+.5),int(row+rows+.5)),0).rgb;
 float up=rise((at.z-front)*.055);
 vec3 p=(position*size+lo)*form.y*vec3(.35+.65*up,up,.35+.65*up);
 float s=sin(form.x),c=cos(form.x);
 p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
 float gust=sin(time*1.3+at.x*.12+at.z*.09)+.5*sin(time*2.9+at.x*.4);
 p.xz+=vec2(.16,.09)*gust*sway*wind*form.y;
 place(vec4(at+p,1.),mood(a,b,at.z)*(1.+tone),1.);
}`,
  });

/** Vines, lavender, poppies, grass: the light of one model, the shade of the place. */
export const meadow = (own: Record<string, T.IUniform>, two: boolean) =>
  paint({
    uniforms: own,
    side: two ? T.DoubleSide : T.FrontSide,
    vertex: `
attribute vec3 a,b;attribute float sway;attribute vec3 at;attribute vec2 form;attribute vec3 ia,ib;
uniform vec3 lo,size,from,span;uniform vec2 kind;
void main(){
 vec3 o=at*span+from;
 float up=rise((o.z-front)*.07);
 vec3 p=(position*size+lo)*(form.y*kind.y+kind.x)*up;
 float t=form.x*6.28319,s=sin(t),c=cos(t);
 p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
 float gust=sin(time*1.7+o.x*.5+o.z*.33)+.6*sin(time*3.1+o.x*1.1-o.z*.7);
 p.xz+=vec2(.3,.16)*gust*sway*wind;
 place(vec4(o+p,1.),mood(a,b,o.z)*mix(ia,ib,night)*1.52,1.);
}`,
  });
