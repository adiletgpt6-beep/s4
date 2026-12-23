/** The sky around the valley: a golden evening, a pink sunset, a night with the moon. */
import * as T from "three";
import { air } from "./light";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const rgb = (hex: string) => new T.Color().setStyle(hex, T.LinearSRGBColorSpace);
// Hour of the day (0 to 1), then the colours from the horizon up.
const HOURS: [number, ...string[]][] = [
  [0, "#ffe2b8", "#fbc9bd", "#c9bfe6", "#7f9ddb"],
  [0.34, "#ffd49a", "#fcb2a4", "#c39ccf", "#6f7fc4"],
  [0.58, "#ffb173", "#ef8289", "#94629f", "#3d3f8a"],
  [0.8, "#c9709a", "#7e5199", "#3a3678", "#15184d"],
  [1, "#474a90", "#2a2f73", "#141a4e", "#060a28"],
];
const steps = HOURS.map(([at, ...c]) => ({ at, c: c.map(rgb) }));
const mixed = [0, 1, 2, 3].map(() => new T.Color());

export function dome(rich: boolean) {
  const uniforms = {
    ...air,
    day: { value: 0 },
    low: { value: mixed[0] },
    warm: { value: mixed[1] },
    mid: { value: mixed[2] },
    top: { value: mixed[3] },
  };
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 1, 3, -1, 1, -1, 3, 1], 3));
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      defines: { LAYERS: rich ? 3 : 2, OCTAVES: rich ? 4 : 3 },
      depthWrite: false,
      depthTest: false,
      vertexShader: `
varying vec3 dir;
void main(){
 vec4 e=inverse(projectionMatrix)*vec4(position.xy,1.,1.);
 dir=transpose(mat3(viewMatrix))*(e.xyz/e.w);
 gl_Position=vec4(position.xy,1.,1.);
}`,
      fragmentShader: `
varying vec3 dir;
uniform float time,day,night;uniform vec3 low,warm,mid,top,flash;
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<OCTAVES;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
void main(){
 vec3 d=normalize(dir);
 float h=max(d.y,0.),side=atan(d.x,-d.z);
 vec3 c=mix(low,warm,smoothstep(0.,.13,h));
 c=mix(c,mid,smoothstep(.09,.34,h));c=mix(c,top,smoothstep(.27,.78,h));
 float dark=smoothstep(.72,1.,day);
 // The sun sinks behind the mountains on the left.
 vec2 s=vec2(side+.42,d.y-(.235-.42*day));
 float far=length(s*vec2(.8,1.1));
 c+=(vec3(1.,.62,.3)*exp(-far*far*9.)*.5+vec3(1.,.86,.6)*exp(-far*far*160.)*.75)*(1.-smoothstep(.62,.8,day));
 vec3 sky=c;
 // Stars, the band of the Milky Way, the moon.
 if(dark>0.){
  vec2 g=vec2(side,d.y*1.12)*46.;vec2 cell=floor(g);float k=hash(cell);
  vec2 at=vec2(.2)+.6*vec2(hash(cell+7.),hash(cell+13.));float r=length(fract(g)-at);
  float shine=.55+.45*sin(time*(.9+2.*k)+k*40.);
  c+=dark*step(.42,k)*shine*exp(-r*r*(330.-240.*step(.93,k)))*vec3(1.,.95,.84)*smoothstep(.03,.2,h);
  vec2 b=mat2(.82,.57,-.57,.82)*vec2(side+.1,d.y-.55);
  float band=exp(-b.y*b.y*30.)*fbm(b*vec2(5.,11.)+3.);
  c+=dark*band*vec3(.36,.33,.58)*.8;
  vec2 m=vec2(side-.2,(d.y-.46+(1.-dark)*.3)*1.06);float q=length(m);
  float disc=smoothstep(.052,.0495,q);
  vec3 face=vec3(1.,.95,.8)*(.86+.2*fbm(m*36.+2.));
  c=mix(c,face,disc*dark);
  c+=dark*(vec3(.62,.62,1.)*.42*exp(-q*q*42.)+vec3(.8,.76,.9)*.2*exp(-q*q*330.));
  // A shooting star now and then.
  float t=fract(time/8.)*8.;vec2 go=normalize(vec2(-1.,-.42)),from=vec2(.3+.2*sin(floor(time/8.)*4.),.74);
  vec2 w=vec2(side,d.y)-from-go*t*.62;float along=dot(w,-go),across=dot(w,vec2(-go.y,go.x));
  c+=dark*step(t,1.2)*step(0.,along)*exp(-along*11.)*exp(-across*across*2.4e5)*vec3(1.,.95,.85);
 }
 // Clouds painted in layers, lit from below by the sunset.
 vec2 p=d.xz/(h+.2);
 float glow=exp(-far*far*2.2);
 for(int i=0;i<LAYERS;i++){
  float z=float(i);
  vec2 q=p*(.92+z*.5)+vec2(time*.006*(1.+z*.7)+z*7.3,z*3.1);
  q+=.75*vec2(fbm(q*1.25),fbm(q*1.25+4.));
  float v=fbm(q),relief=v-fbm(q+vec2(.07,-.1));
  float cover=smoothstep(.515+z*.022,.62+z*.02,v)*smoothstep(.015,.13,h)*(1.-.72*dark);
  vec3 lit=mix(mix(vec3(1.,.965,.93),vec3(1.,.77,.6),smoothstep(.1,.55,day)),mix(warm,vec3(1.,.62,.55),.5),smoothstep(.5,.75,day));
  lit=mix(lit,mid*1.9+.03,dark);
  vec3 shade=mix(mix(mid,warm,.45)*.97,mid*.92,smoothstep(.3,.8,day));
  vec3 cloud=mix(shade,lit,clamp(.5+relief*5.5+.28*glow,0.,1.));
  c=mix(c,cloud,cover*(.62+.1*z));
 }
 c+=flash*.28*(1.-h);
 c+=(hash(gl_FragCoord.xy+fract(time)*7.)-.5)*.011;
 gl_FragColor=vec4(c,1.);
}`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return {
    mesh,
    /** Turns the sky and the haze to an hour of the day. */
    turn(day: number) {
      let i = 0;
      while (i < steps.length - 2 && day > steps[i + 1].at) i++;
      const a = steps[i],
        b = steps[i + 1],
        k = clamp((day - a.at) / (b.at - a.at));
      mixed.forEach((c, n) => c.copy(a.c[n]).lerp(b.c[n], k));
      uniforms.day.value = day;
      air.haze.value.copy(mixed[0]).lerp(mixed[1], 0.42);
    },
  };
}
