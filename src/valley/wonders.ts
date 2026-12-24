/** Balloons, paper lanterns, the golden date, living silk and the sign of the restaurant. */
import * as T from "three";
import { hand } from "../lib/letters";
import type { Pack } from "./pack";
import type { World } from "./world";
import { air } from "./light";
import { soft } from "./sparks";

const vec = (a: number[]) => new T.Vector3(a[0], a[1], a[2]);

/** Hot-air balloons drift over the valley. At night their burners make them glow. */
export function balloons(world: World) {
  const group = new T.Group();
  // x, height, z, size, which one, its own rhythm
  const fleet = [
    [-13, 24, -62, 1.15, 0, 0],
    [17, 33, -96, 1.35, 1, 2.1],
    [-34, 46, -150, 1.7, 1, 4.2],
    [44, 58, -196, 2.1, 0, 5.3],
  ].map(([x, y, z, size, kind, beat]) => {
    const one = world.sets[kind ? "balloon_b" : "balloon_a"].group.clone(),
      lit = { value: 0 };
    // Its own lamp line: the balloon breathes light when the burner roars.
    one.traverse((part) => {
      const mesh = part as T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
      if (!mesh.isMesh) return;
      const skin = mesh.material.clone();
      for (const [name, u] of Object.entries(mesh.material.uniforms)) skin.uniforms[name] = u;
      skin.uniforms.wake = lit;
      mesh.material = skin;
    });
    one.scale.setScalar(size);
    group.add(one);
    return { one, x, y, z, beat, lit };
  });
  return {
    group,
    drift(time: number) {
      for (const { one, x, y, z, beat, lit } of fleet) {
        one.position.set(
          x + 3.5 * Math.sin(time * 0.07 + beat),
          y + 1.3 * Math.sin(time * 0.31 + beat * 2) + 1.6 * Math.sin(time * 0.05 + beat),
          z + 3 * Math.cos(time * 0.06 + beat),
        );
        one.rotation.y = beat + 0.25 * Math.sin(time * 0.1 + beat);
        one.rotation.z = 0.025 * Math.sin(time * 0.5 + beat);
        const roar = Math.max(0, Math.sin(time * 0.62 + beat * 3)) ** 3;
        lit.value = one.position.z + 5 - 10 * (0.52 + 0.4 * roar + 0.05 * Math.sin(time * 9 + beat));
      }
    },
  };
}

/** Paper lanterns rise from the garden into the night. */
export function lanterns(pack: Pack, world: World, n: number) {
  const s = pack.book.sets.sky_lantern,
    base = world.shape(s),
    g = new T.InstancedBufferGeometry(),
    uniforms = { ...air, lo: { value: vec(s.lo) }, size: { value: vec(s.size) }, power: { value: 0 }, map: { value: soft("glow") }, scale: { value: 800 } };
  g.index = base.index;
  g.setAttribute("position", base.getAttribute("position"));
  g.setAttribute("b", new T.BufferAttribute(pack.read(s.b) as Uint8Array, 3, true));
  const seed = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) seed[i] = Math.random();
  g.setAttribute("seed", new T.InstancedBufferAttribute(seed, 4));
  g.instanceCount = n;
  // Where a lantern is at this moment: the same line for the paper and for its halo.
  const path = `
uniform float time,power;
vec4 fly(vec4 s){
 float t=fract(time*(.014+.01*s.w)+s.x*7.+s.y);
 vec3 p=vec3((s.x-.5)*70.,24.+t*62.,-168.+(s.z-.5)*76.);
 p.x+=2.6*sin(time*.21+s.y*30.);p.z+=2.6*cos(time*.17+s.x*30.);
 return vec4(p,smoothstep(0.,.05,t)*smoothstep(1.,.72,t)*step(s.y,power)*min(1.,power*1.4));
}`;
  const paper = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
attribute vec3 b;attribute vec4 seed;uniform vec3 lo,size;varying vec3 c;${path}
void main(){
 vec4 f=fly(seed);
 // Far away and right after the start a lantern is small, never dark.
 vec3 q=(position*size+lo)*(1.5+seed.z)*sqrt(f.w);
 float lean=.13*sin(time*.9+seed.x*40.);
 q.x+=q.y*lean;
 c=b*(.9+.1*sin(time*5.+seed.y*50.))*(.72+.28*f.w);
 gl_Position=projectionMatrix*viewMatrix*vec4(f.xyz+q,1.);
}`,
      fragmentShader: `varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`,
    }),
  );
  const halo = new T.BufferGeometry();
  halo.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
  halo.setAttribute("seed", new T.BufferAttribute(seed, 4));
  const light = new T.Points(
    halo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
attribute vec4 seed;uniform float scale;varying float a;${path}
void main(){
 vec4 f=fly(seed);vec4 v=viewMatrix*vec4(f.xyz+vec3(0.,.6,0.),1.);
 a=f.w*(.8+.2*sin(time*5.+seed.y*50.));
 gl_PointSize=scale*3.4/length(v.xyz);
 gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;
}`,
      fragmentShader: `uniform sampler2D map;varying float a;void main(){float k=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(vec3(1.,.55,.2)*k*a*.75,1.);}`,
    }),
  );
  for (const m of [paper, light]) m.frustumCulled = false;
  light.renderOrder = 5;
  const group = new T.Group();
  group.add(paper, light);
  return { group, uniforms };
}

/** Polished gold for the date and the sign. */
const gold = () =>
  new T.ShaderMaterial({
    uniforms: { ...air, shine: { value: 0 } },
    vertexShader: `
varying vec3 N,V,P;
void main(){vec4 q=modelMatrix*vec4(position,1.);P=q.xyz;V=cameraPosition-q.xyz;N=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `
varying vec3 N,V,P;uniform vec3 haze,flash;uniform float night,time,shine;
float strip(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
void main(){
 vec3 n=normalize(N),v=normalize(V);if(dot(n,v)<0.)n=-n;
 vec3 r=reflect(-v,n);
 float y=r.y+.2*r.x;
 float soft=strip(y-.5,.5)+.65*strip(y+.5,.4);
 float bar=strip(y-.16,.09)+strip(r.x+.45,.08)*.8;
 float edge=pow(1.-max(0.,dot(n,v)),3.);
 vec3 c=mix(vec3(.4,.17,.05),vec3(1.,.72,.32),.3+.72*soft);
 c=mix(c,vec3(1.,.94,.74),.8*strip(y-.44,.22));
 c+=vec3(.9,.8,.62)*(bar*.6+edge*.5);
 // A gleam runs over the metal.
 c+=vec3(1.,.92,.7)*smoothstep(.5,0.,abs(P.x+P.y*.55-mod(time*4.6,34.)+17.))*.75;
 c*=mix(1.,.8,night);
 c+=flash*c;
 gl_FragColor=vec4(mix(c,haze,1.-exp(-length(V)*.0022)),1.);
}`,
  });

/** From one row of the date to the next. */
const STEP = 1.56;
/** The date in golden figures, standing on a curved bar. */
export function date(book: Pack["book"]) {
  const group = new T.Group(),
    metal = gold(),
    shapes = new Map<string, T.BufferGeometry>();
  function figure(sign: string) {
    let g = shapes.get(sign);
    if (g) return g;
    const { loops } = book.digits[sign],
      lines = loops.map((l) => {
        const p: T.Vector2[] = [];
        for (let i = 0; i < l.length; i += 2) p.push(new T.Vector2(l[i], l[i + 1]));
        if (p.length > 1 && p[0].distanceTo(p[p.length - 1]) < 1e-3) p.pop();
        return p;
      }),
      area = lines.map((p) => T.ShapeUtils.area(p));
    // The largest outline is the body, outlines inside it are holes.
    const outer = area.map((a) => Math.sign(a) === Math.sign(area[area.map(Math.abs).indexOf(Math.max(...area.map(Math.abs)))]));
    const bodies = lines.filter((_, i) => outer[i]).map((p) => new T.Shape(p));
    lines.forEach((p, i) => {
      if (!outer[i]) bodies[0].holes.push(new T.Path(p));
    });
    g = new T.ExtrudeGeometry(bodies, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.026,
      bevelSegments: 3,
      curveSegments: 1,
    });
    g.translate(-book.digits[sign].w / 2, 0, -0.08);
    shapes.set(sign, g);
    return g;
  }
  let figures: { mesh: T.Mesh; y: number; order: number }[] = [];
  return {
    group,
    /** How wide and high the figures are together, in metres. */
    size: { w: 1, h: 1 },
    /** One row on a wide screen, two rows on a phone: the day and the month above, the year below. */
    write(text: string, rows: boolean) {
      group.clear();
      figures = [];
      const tall = 1.22,
        gap = 0.075,
        cut = text.lastIndexOf("."),
        lines = rows ? [text.slice(0, cut), text.slice(cut + 1)] : [text],
        R = rows ? 9 : 6.4;
      this.size = { w: 0, h: lines.length * STEP };
      lines.forEach((line, row) => {
        const wide = [...line].map((c) => (book.digits[c]?.w ?? 0.3) * tall + gap),
          all = wide.reduce((a, b) => a + b, 0),
          up = (lines.length - 1 - row) * STEP;
        this.size.w = Math.max(this.size.w, all);
        let x = -all / 2;
        [...line].forEach((c, i) => {
          const a = (x + wide[i] / 2) / R,
            mesh = new T.Mesh(figure(c), metal);
          x += wide[i];
          mesh.position.set(R * Math.sin(a), R * Math.cos(a) - R + up, 0);
          mesh.rotation.z = -a;
          mesh.scale.setScalar(tall);
          group.add(mesh);
          figures.push({ mesh, y: mesh.position.y, order: figures.length });
        });
      });
    },
    /** The figures drop from the sky one after another and bounce a little. */
    fall(k: number) {
      for (const { mesh, y, order } of figures) {
        const t = Math.min(1, Math.max(0, (k * 1.55 - order * 0.055) / 1)),
          down = t >= 1 ? 0 : Math.abs(Math.cos(t * Math.PI * 2.5)) * (1 - t) ** 2.2;
        mesh.position.y = y + down * 15;
        mesh.rotation.y = down * 3;
        mesh.visible = t > 0;
      }
    },
  };
}

/** Silk in the colours of the dress code. It hangs from the bar and answers the finger. */
export function silks(colors: string[]) {
  const wide = 4.3 / colors.length,
    long = 4.55,
    top = 5.12,
    group = new T.Group(),
    g = new T.PlaneGeometry(wide * 1.12, long, 20, 48),
    touch = Array.from({ length: 4 }, () => new T.Vector4(0, 0, -99, 0));
  const sheets = colors.map((color, i) => {
    const uniforms = {
      ...air,
      color: { value: new T.Color().setStyle(color, T.LinearSRGBColorSpace) },
      open: { value: 0 },
      own: { value: i * 1.7 },
      touch: { value: touch },
      from: { value: new T.Vector2() },
    };
    const mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms,
        side: T.DoubleSide,
        vertexShader: `
uniform float time,open,own;uniform vec2 from;uniform vec4 touch[4];varying vec3 P;varying vec2 U;
void main(){
 U=uv;
 float down=1.-uv.y;
 // Rolled up at the bar until its turn comes.
 float l=${long.toFixed(2)}*open;
 vec3 p=vec3(position.x*(1.-.1*sin(down*3.1)),-down*l,0.);
 float free=down*down*.85+.04;
 float a=time*1.25+own;
 float folds=sin(position.x*13.+own+.55*sin(a*.6+down*2.4))*.075*(.55+.6*down);
 p.z+=folds+free*(.22*sin(a+position.x*2.1-down*3.4)+.1*sin(a*1.9-down*6.+position.x*4.));
 p.x+=free*.13*sin(a*.8-down*2.2);
 for(int i=0;i<4;i++){
  float t=time-touch[i].z;
  if(t>0.&&t<3.2){
   vec2 d=vec2(p.x+from.x,p.y)-touch[i].xy;float r=length(d);
   float k=touch[i].w*exp(-t*1.5)*exp(-r*.55);
   p.z-=k*(.75*exp(-r*r*2.4)*cos(t*6.)+.42*sin(r*7.5-t*10.)*smoothstep(t*3.4,t*3.4-1.4,r))*(.25+down);
  }
 }
 vec4 q=modelMatrix*vec4(p,1.);P=q.xyz;
 gl_Position=projectionMatrix*viewMatrix*q;
}`,
        fragmentShader: `
varying vec3 P;varying vec2 U;uniform vec3 color,haze,flash;uniform float night,time,open;
void main(){
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));vec3 v=normalize(cameraPosition-P);
 if(dot(n,v)<0.)n=-n;
 vec3 base=color*color*.35+color*.65;
 vec3 key=normalize(vec3(-.5,.5,.75));
 float d=max(0.,dot(n,key)),sheen=pow(1.-max(0.,dot(n,v)),2.4);
 float spec=pow(max(0.,dot(reflect(-v,n),key)),14.);
 vec3 c=base*(.42+.78*d)+(color*.6+.4)*(spec*.42+sheen*.24);
 // At night lamps behind the bar shine through the silk.
 vec3 dark=base*(.3+.62*d)*vec3(1.,.86,.78)+base*vec3(1.35,.86,.5)*(.42+.3*n.x)*smoothstep(1.,.0,abs(U.y-.55)*1.25)+(color*.5+.5)*vec3(1.,.82,.6)*(spec*.5+sheen*.2);
 c=mix(c,dark,night);
 c*=.8+.2*smoothstep(0.,.06,1.-U.y);
 // A golden hem.
 float hem=smoothstep(.022,.014,U.y)+smoothstep(.985,.992,abs(U.x-.5)*2.)*.0;
 c=mix(c,vec3(.95,.74,.4)*(.6+.7*d),hem*.85);
 c+=flash*base;
 gl_FragColor=vec4(c,1.);
}`,
      }),
    );
    const x = (i - (colors.length - 1) / 2) * wide;
    mesh.position.set(x, top, 0.02 * (i % 2));
    uniforms.from.value.set(x, 0);
    mesh.frustumCulled = false;
    group.add(mesh);
    return uniforms;
  });
  let next = 0;
  const ray = new T.Raycaster(),
    plane = new T.Plane(),
    hit = new T.Vector3(),
    normal = new T.Vector3();
  return {
    group,
    open(k: number) {
      sheets.forEach((u, i) => {
        const t = Math.min(1, Math.max(0, k * 2 - i * 0.22));
        u.open.value = t >= 1 ? 1 : Math.max(0.02, 1 - 2 ** (-8 * t) * Math.cos(t * 7));
      });
    },
    /** A finger on the screen sends a wave through the silk. */
    stroke(point: T.Vector2, camera: T.Camera, time: number, power: number) {
      group.updateWorldMatrix(true, false);
      normal.set(0, 0, 1).transformDirection(group.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(normal, hit.setFromMatrixPosition(group.matrixWorld));
      ray.setFromCamera(point, camera);
      if (!ray.ray.intersectPlane(plane, hit)) return false;
      group.worldToLocal(hit);
      if (Math.abs(hit.x) > 2.5 || hit.y > 5.5 || hit.y < 0) return false;
      touch[next].set(hit.x, hit.y - top, time, power);
      next = (next + 1) % 4;
      return true;
    },
  };
}

/** The name of the restaurant in lights over the entrance. */
export function sign() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  const uniforms = { ...air, map: { value: map }, power: { value: 0 } };
  const mesh = new T.Mesh(
    new T.PlaneGeometry(6.2, 1.55),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 U;varying float far;void main(){U=uv;vec4 v=modelViewMatrix*vec4(position,1.);far=length(v.xyz);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `
varying vec2 U;varying float far;uniform sampler2D map;uniform float power,time,night;
void main(){
 vec4 t=texture2D(map,U);
 // Red: the letters, green: their halo.
 float letters=t.r,halo=t.g;
 float gleam=smoothstep(.09,0.,abs(U.x-mod(time*.22,1.9)+.3+U.y*.1));
 vec3 off=mix(vec3(.62,.36,.13),vec3(.86,.6,.28),U.y);
 vec3 on=mix(vec3(1.,.82,.45),vec3(1.,.97,.85),letters);
 vec3 c=mix(off,on,power)*letters+vec3(1.,.55,.18)*halo*power*(.85+.06*sin(time*3.));
 c+=vec3(1.,.95,.8)*gleam*letters*.6;
 float a=max(letters,halo*power*.8);
 gl_FragColor=vec4(c/max(a,.001),a);
}`,
    }),
  );
  mesh.renderOrder = 4;
  // Over the gate the letters hang between two golden bars.
  const arch = new T.Group(),
    metal = gold(),
    bow = (from: number, up: number, thick: number) =>
      new T.Mesh(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(
            Array.from({ length: 13 }, (_, i) => {
              const a = (i / 12 - 0.5) * 2;
              return new T.Vector3(a * 3.3, from + up * (1 - a * a), 0);
            }),
          ),
          40,
          thick,
          7,
        ),
        metal,
      ),
    word = new T.Mesh(mesh.geometry, mesh.material);
  word.position.set(0, 4.62, 0.03);
  word.scale.setScalar(1.08);
  word.renderOrder = 4;
  arch.add(bow(3.75, 0.24, 0.045), bow(4.35, 1.28, 0.06), word);
  // Behind the doors is a whole hall with set tables. Rays paint it on one flat piece in the doorway.
  const room = new T.Mesh(
    new T.PlaneGeometry(2.3, 3.4).translate(0, 1.65, 0),
    new T.ShaderMaterial({
      uniforms: { ...air, power: { value: 0 } },
      vertexShader: `
varying vec3 P,E;
void main(){P=position;E=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
varying vec3 P,E;uniform float time,power;
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
/* Where the ray meets an egg of this size; -1 when it flies past. */
float egg(vec3 o,vec3 d,vec3 c,vec3 r){
 vec3 q=(o-c)/r,e=d/r;float a=dot(e,e),b=dot(q,e),k=b*b-a*(dot(q,q)-1.);
 return k<0.?-1.:(-b-sqrt(k))/a;
}
void main(){
 if(1.06-abs(P.x)<0.||(P.y>2.05&&length(vec2(P.x,P.y-2.05))>1.06))discard;
 vec3 d=normalize(P-E),o=P;
 vec3 far=vec3((d.x>0.?3.7:-3.7)-o.x,(d.y>0.?4.3:0.)-o.y,-13.-o.z)/d;
 float t=min(far.x,min(far.y,far.z));vec3 h=o+d*t,c;
 if(t==far.z){
  // The far wall: tall windows of light with a heart of roses between them.
  float win=smoothstep(.62,.5,abs(abs(h.x)-2.3))*smoothstep(3.5,3.3,h.y+pow(abs(abs(h.x)-2.3),2.)*2.)*step(.7,h.y);
  c=mix(vec3(.86,.55,.26),vec3(1.,.9,.62),win);
  vec2 q=vec2(h.x,h.y-2.2)/1.05;float a=q.x*q.x+q.y*q.y-.62,s=a*a*a-q.x*q.x*q.y*q.y*q.y*1.6;
  c=mix(c,vec3(.93,.42,.42)*(.7+.5*hash(floor(h.xy*9.))),smoothstep(.02,-.01,s));
 }else if(t==far.y){
  if(d.y>0.)c=vec3(.6,.36,.17)*(.8+.3*step(.12,abs(fract(h.z*.42)-.5)));
  else{
   c=vec3(.42,.23,.11)*(.82+.3*hash(floor(vec2(h.x*3.,h.z*.8+floor(h.x*3.)*.5))));
   c=mix(c,vec3(.97,.86,.7),smoothstep(.74,.7,abs(h.x)));
  }
 }else{
  float bay=fract(h.z/2.6)-.5;
  c=mix(vec3(.8,.5,.24),vec3(.97,.74,.44),smoothstep(.36,.3,abs(bay))*step(.9,h.y)*step(h.y,3.4));
  c+=vec3(1.,.72,.36)*exp(-(bay*bay*6.8+(h.y-2.5)*(h.y-2.5))*7.)*.9;
 }
 // Round tables with white cloths and roses on both sides of the aisle.
 for(int i=0;i<8;i++){
  float k=float(i/2),side=float(i-(i/2)*2)*2.-1.;
  vec3 at=vec3(side*2.15,0.,-1.9-2.5*k);
  float e=egg(o,d,at+vec3(0.,.1,0.),vec3(1.02,.74,1.02));
  if(e>0.&&e<t){t=e;vec3 p=o+d*e;c=vec3(1.,.9,.76)*(.5+.55*clamp(p.y/.84,0.,1.)+.07*sin(atan(p.x-at.x,p.z-at.z)*18.)*step(p.y,.6));}
  e=egg(o,d,at+vec3(0.,1.06,0.),vec3(.36,.27,.36));
  if(e>0.&&e<t){t=e;vec3 p=o+d*e;c=mix(vec3(.96,.62,.58),vec3(1.,.9,.84),hash(floor(p.xy*11.)))*(.7+.45*clamp((p.y-.85)/.45,0.,1.));}
 }
 // Candles and chandeliers: points of light that shine through the air.
 for(int i=0;i<12;i++){
  vec3 l;float k=float(i),big=0.;
  if(i<8){float side=mod(k,2.)*2.-1.;l=vec3(side*2.15,1.5,-1.9-2.5*floor(k/2.));}
  else{l=vec3(0.,3.35,-1.6-3.*(k-8.));big=1.;}
  vec3 w=l-o;float b=dot(w,d),q=dot(w,w)-b*b;
  if(b>0.&&b<t+.5)c+=mix(vec3(1.,.74,.4),vec3(1.,.86,.6),big)*(exp(-q*mix(150.,26.,big))+mix(.05,.16,big)/(1.+q*mix(40.,9.,big)))*(.93+.07*sin(time*7.+k*3.));
 }
 c=mix(c,vec3(1.,.8,.48),.16+.022*min(12.,-(o+d*t).z));
 gl_FragColor=vec4(c*(.55+.5*power),1.);
}`,
    }),
  );
  // Its light falls out through the gap.
  const glow = Object.assign(
    new T.Mesh(
      new T.PlaneGeometry(10, 10).translate(0, 1.7, 0),
      new T.ShaderMaterial({
        uniforms: { power: { value: 0 }, time: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying vec2 U;void main(){U=(uv-.5)*10.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `
varying vec2 U;uniform float power,time;
void main(){
 float r=length(U*vec2(1.,.8)),a=atan(U.x,U.y+.6);
 float rays=.62+.38*sin(a*13.+time*.5)*sin(a*7.-time*.37);
 gl_FragColor=vec4(vec3(1.,.68,.32)*exp(-r*.82)*rays*power*.6*smoothstep(5.,3.,r),1.);
}`,
      }),
    ),
    {
      power(k: number, time: number) {
        const u = (glow.material as T.ShaderMaterial).uniforms;
        u.power.value = k;
        u.time.value = time;
        (room.material as T.ShaderMaterial).uniforms.power.value = k;
        room.visible = glow.visible = k > 0.001;
      },
    },
  );
  glow.renderOrder = 3;
  return {
    mesh,
    arch,
    room,
    glow,
    uniforms,
    write(name: string) {
      const x = canvas.getContext("2d")!,
        font = (size: number) => `500 ${size}px "Cormorant Infant", Georgia, serif`;
      let size = 176;
      x.font = font(size);
      size *= Math.min(1, 860 / x.measureText(name).width);
      const put = (color: string, blur: number) => {
        x.fillStyle = color;
        x.shadowColor = color;
        x.shadowBlur = blur;
        x.fillText(name, 512, 138);
      };
      x.globalCompositeOperation = "source-over";
      x.shadowBlur = 0;
      x.fillStyle = "#000";
      x.fillRect(0, 0, 1024, 256);
      x.globalCompositeOperation = "lighter";
      x.font = font(size);
      x.textAlign = "center";
      x.textBaseline = "middle";
      for (const blur of [64, 40, 20]) put("#007000", blur);
      x.lineWidth = 3;
      x.shadowBlur = 0;
      x.strokeStyle = "#ff0000";
      x.strokeText(name, 512, 138);
      put("#ff0000", 0);
      map.needsUpdate = true;
    },
  };
}

/** The board at the first stop greets the guests by the names of the couple. */
export function board(at: number[]) {
  const canvas = document.createElement("canvas");
  canvas.width = 456;
  canvas.height = 612;
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(0.76, 1.02),
    new T.ShaderMaterial({
      uniforms: { ...air, map: { value: map } },
      vertexShader: `varying vec2 U;void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 U;uniform sampler2D map;uniform float night;void main(){gl_FragColor=vec4(texture2D(map,U).rgb*mix(vec3(1.,.95,.87),vec3(.62,.5,.42),night),1.);}`,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  mesh.matrixAutoUpdate = false;
  mesh.matrix.fromArray(at);
  mesh.matrixWorldNeedsUpdate = true;
  return {
    mesh,
    write(hello: string, names: string[], date: string) {
      const x = canvas.getContext("2d")!,
        put = (text: string, font: (size: number) => string, size: number, y: number, color = "#6b3f2c") => {
          x.font = font(size);
          x.font = font(size * Math.min(1, 372 / x.measureText(text).width));
          x.fillStyle = color;
          x.fillText(text, 228, y);
        },
        serif = (size: number) => `500 ${size}px "Cormorant Infant", Georgia, serif`,
        script = hand(names.join("")),
        own = (size: number) => `400 ${size}px ${script}`;
      x.fillStyle = "#fffaf0";
      x.fillRect(0, 0, 456, 612);
      x.textAlign = "center";
      x.textBaseline = "middle";
      put(hello, serif, 46, 196);
      put(names[0], own, 92, 292, "#a4573f");
      put("&", serif, 54, 362, "#c98f4d");
      put(names[1], own, 92, 430, "#a4573f");
      put(date, serif, 40, 512);
      map.needsUpdate = true;
    },
  };
}

/** White doves that fly ahead of the guest. */
export function doves(n: number) {
  const P = [[0, 0.01, -0.37]],
    I: number[] = [];
  // The body: rings around a line from the beak to the tail.
  for (const [z, r, y] of [
    [-0.27, 0.052, 0.02],
    [-0.08, 0.088, 0],
    [0.15, 0.05, 0.01],
  ])
    for (const [x, up] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ])
      P.push([x * r, y + up * r, z]);
  P.push([0, 0.015, 0.27]);
  for (let k = 0; k < 4; k++) {
    const next = (k + 1) % 4;
    I.push(0, 1 + k, 1 + next, 13, 9 + next, 9 + k);
    for (const ring of [1, 5]) I.push(ring + k, ring + 4 + k, ring + next, ring + next, ring + 4 + k, ring + 4 + next);
  }
  // The tail is a fan, the wings bend at the elbow and end in a point.
  P.push([-0.13, 0.01, 0.47], [0, 0.02, 0.52], [0.13, 0.01, 0.47]);
  I.push(13, 14, 15, 13, 15, 16);
  for (const side of [1, -1]) {
    const o = P.length;
    P.push(
      ...[
        [0.05, 0.04, -0.17],
        [0.05, 0.03, 0.13],
        [0.42, 0, -0.27],
        [0.4, 0, 0.09],
        [0.78, 0, -0.13],
        [0.7, 0, 0.12],
        [1.02, 0, 0.13],
      ].map(([x, y, z]) => [x * side, y, z]),
    );
    I.push(...[0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6].map((i) => o + i));
  }
  const g = new T.InstancedBufferGeometry(),
    uniforms = { ...air, center: { value: new T.Vector3() }, power: { value: 1 } };
  g.setAttribute("position", new T.Float32BufferAttribute(P.flat(), 3));
  g.setIndex(I);
  g.setAttribute("seed", new T.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 ? Math.random() : (i / 4 + 0.5) / n)), 4));
  g.instanceCount = n;
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
attribute vec4 seed;uniform float time,power,night,dusk;uniform vec3 center;varying vec3 c;
vec3 path(float t){
 float a=t*.34+seed.x*6.283;
 vec3 r=vec3((9.+5.*seed.y)*cos(a),2.4*sin(a*2.+seed.z*6.)+3.5*seed.w,(7.+4.*seed.z)*sin(a));
 return r+vec3(sin(t*.23+seed.y*9.),.5*sin(t*.9+seed.x*20.),cos(t*.19))*1.4;
}
void main(){
 float t=time+seed.y*3.;
 vec3 here=path(t),go=normalize(path(t+.12)-here);
 // They beat their wings a few times and then glide.
 float beat=smoothstep(-.35,.25,sin(t*.8+seed.w*20.)),w=sin(t*13.+seed.z*9.)*mix(.12,1.,beat)+.22;
 vec3 p=position;float out_=abs(p.x);
 p.y+=(min(out_,.42)*w*.85+max(0.,out_-.42)*(w*.6-cos(t*13.+seed.z*9.)*.55*beat))*step(.2,out_);
 p.x*=1.-.18*abs(w)*step(.2,out_);
 vec3 side=normalize(cross(go,vec3(0.,1.,0.))),up=cross(side,go);
 side=normalize(side+up*.35*sin(t*.34));up=cross(side,go);
 vec3 q=center+here+(side*p.x+up*p.y-go*p.z)*.72;
 vec3 lit=mix(vec3(1.,.985,.96),vec3(1.,.84,.8),dusk)*(.9+.08*w+.8*position.y*step(out_,.2)-.1*out_);
 c=mix(lit,vec3(.5,.54,.82),night);
 gl_Position=seed.x>power?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(q,1.);
}`,
      fragmentShader: `varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`,
    }),
  );
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}
