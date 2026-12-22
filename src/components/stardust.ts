import * as T from "three";

// One cloud, three shapes: a galaxy, a halo around the rings and a beating heart.
export function stardust(count: number) {
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(count * 3), 3),
  );
  geometry.setAttribute("seed", new T.BufferAttribute(seeds, 4));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      time: { value: 0 },
      halo: { value: 0 },
      travel: { value: 0 },
      heart: { value: 0 },
      burst: { value: 0 },
      scale: { value: 1 },
      fit: { value: 1 },
    },
    vertexShader: `
attribute vec4 seed;
uniform float travel,time,halo,heart,burst,scale,fit;
varying vec4 tint;
float stagger(float t){return smoothstep(0.,1.,clamp(t*1.6-seed.w*.6,0.,1.));}
void main(){
 float a=seed.x*6.28318;
 // Galaxy: two spiral arms, denser and faster near the core.
 float r=.35+5.4*pow(seed.y,1.5);
 float arm=floor(seed.x*2.)*3.14159+r*1.25+(seed.z-.5)*(.5+1.6*seed.w*seed.w)-(time*.5+travel*9.)/(.6+r*.45);
 r*=1.+travel*2.4;
 vec3 galaxy=vec3(cos(arm)*r,(seed.z-.5)*.55*exp(-r*.3)+(seed.w-.5)*.25,sin(arm)*r);
 galaxy.yz=mat2(.56,.83,-.83,.56)*galaxy.yz;
 // Halo: tilted orbits wrapped around the jewellery.
 float o=a+time*(.18+.35*seed.z),q=1.75+1.5*seed.y*seed.y;
 vec3 orbit=vec3(cos(o)*q,(seed.z-.5)*1.3+sin(o)*.45,sin(o)*q);
 // Heart: most stars trace the outline, the rest fill it with a soft mist.
 float k=sin(a);
 float edge=seed.y<.72?1.+.07*(seed.z-.5):sqrt(seed.z);
 float beat=1.+.045*pow(max(0.,sin(time*2.6)),6.);
 vec3 love=vec3(16.*k*k*k,13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.,0.)*.132*edge*beat*fit;
 love.z=(seed.w-.5)*.55-.7;
 love+=.03*vec3(sin(time+a*9.),cos(time*1.2+a*7.),0.);
 vec3 at=mix(mix(galaxy,orbit,stagger(halo)),love,stagger(heart));
 at+=normalize(at+vec3(.001))*burst*(.4+2.2*seed.z);
 vec4 eye=modelViewMatrix*vec4(at,1.);
 gl_Position=projectionMatrix*eye;
 float twinkle=.5+.5*sin(time*(1.+3.*seed.z)+seed.w*40.);
 float big=step(.975,seed.w);
 gl_PointSize=min(64.,scale*(19.+34.*seed.z*seed.z+big*95.)*(.65+.45*twinkle)/max(.5,-eye.z));
 vec3 c=mix(vec3(1.,.66,.28),vec3(1.,.93,.78),seed.z);
 c=mix(c,vec3(1.,.42,.36),step(.72,fract(seed.w*7.))*.5+stagger(heart)*.42);
 tint=vec4(c,(.35+.65*twinkle)*smoothstep(.4,1.6,-eye.z)*(big+1.)*.85);
}`,
    fragmentShader: `
varying vec4 tint;
void main(){
 vec2 d=abs(gl_PointCoord-.5);
 float g=max(0.,1.-length(d)*2.);
 gl_FragColor=vec4(tint.rgb,min(1.,(g*g+g*exp(-55.*min(d.x,d.y))*.9)*tint.a));
}`,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

// Camera-facing light: soft rays, a travelling shockwave and the diamond's star.
export function glow(kind: "rays" | "wave" | "star") {
  const shape = {
    rays: `float w=.5+.5*sin(a*9.+time*.35)*sin(a*5.-time*.22);
 v=(.2+.8*w*w)*pow(max(0.,1.-r),2.)*.6;`,
    wave: `v=exp(-pow((r-.86)*44.,2.))+.2*exp(-pow((r-.72)*9.,2.));v*=smoothstep(1.,.93,r);`,
    star: `vec2 k=abs(q);float fade=max(0.,1.-r);
 v=fade*fade*(exp(-k.x*70.)+exp(-k.y*70.)+.45*exp(-abs(k.x-k.y)*60.)*fade)+.7*exp(-r*r*70.);`,
  }[kind];
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: kind === "rays",
      blending: T.AdditiveBlending,
      uniforms: {
        time: { value: 0 },
        power: { value: 0 },
        tint: { value: new T.Color(1, 0.72, 0.4) },
      },
      vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float time,power;uniform vec3 tint;
void main(){float r=length(q),a=atan(q.y,q.x),v=0.;${shape}
 gl_FragColor=vec4(mix(tint,vec3(1.),min(1.,v*v*.8)),min(1.,v*power));}`,
    }),
  );
  mesh.renderOrder = kind === "rays" ? -1 : 2;
  return mesh;
}
