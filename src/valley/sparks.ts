/** Everything small that shines or flies: lamps, fireflies, petals, dust, fireworks. */
import * as T from "three";
import { air } from "./light";

const pictures = new Map<string, T.Texture>();
/** Soft round pictures drawn once. */
export function soft(kind: "glow" | "shadow" | "star") {
  let made = pictures.get(kind);
  if (made) return made;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!,
    g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  if (kind === "shadow") {
    g.addColorStop(0, "#fff");
    g.addColorStop(0.42, "#ffffffd8");
    g.addColorStop(0.75, "#ffffff48");
    g.addColorStop(1, "#ffffff00");
  } else {
    g.addColorStop(0, "#fff");
    g.addColorStop(0.1, "#ffffffb8");
    g.addColorStop(0.3, "#ffffff42");
    g.addColorStop(0.62, "#ffffff10");
    g.addColorStop(1, "#ffffff00");
  }
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  if (kind === "star") {
    x.globalCompositeOperation = "lighter";
    for (const turn of [0, Math.PI / 2]) {
      x.save();
      x.translate(64, 64);
      x.rotate(turn);
      const beam = x.createLinearGradient(-64, 0, 64, 0);
      beam.addColorStop(0, "#fff0");
      beam.addColorStop(0.5, "#ffffffd0");
      beam.addColorStop(1, "#fff0");
      x.fillStyle = beam;
      x.beginPath();
      x.moveTo(-64, 0);
      x.lineTo(0, -2.6);
      x.lineTo(64, 0);
      x.lineTo(0, 2.6);
      x.fill();
      x.restore();
    }
  }
  made = new T.CanvasTexture(c);
  pictures.set(kind, made);
  return made;
}
/** Called when the valley is taken down: its pictures belong to that renderer. */
export function forget() {
  pictures.forEach((t) => t.dispose());
  pictures.clear();
}

const FOOT = `
float d=length(v.xyz);
gl_Position=projectionMatrix*v;`;

/** Halos of all lamps. They light up one after another, along the road. */
export function halos(spots: number[][]) {
  const g = new T.BufferGeometry(),
    uniforms = { ...air, glow: { value: 0 }, map: { value: soft("star") }, scale: { value: 800 } };
  g.setAttribute("position", new T.Float32BufferAttribute(spots.flatMap((s) => s.slice(1, 4)), 3));
  g.setAttribute("size", new T.Float32BufferAttribute(spots.map((s) => s[4]), 1));
  const points = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
attribute float size;uniform float scale,time,wake,glow;varying float a;
void main(){
 vec4 v=viewMatrix*vec4(position,1.);${FOOT}
 float on=glow*smoothstep(wake-2.,wake+2.,position.z);
 float live=.86+.14*sin(time*(2.+fract(position.x*7.)*3.)+position.z*9.);
 // A lamp flares up for a moment when it is lit.
 float flare=1.+1.4*glow*exp(-abs(position.z-wake-1.)*.35);
 a=on*live*smoothstep(150.,30.,d)*min(1.,d*.25)*.85;
 gl_PointSize=min(scale*size*1.5*flare/d,scale*.42);
 if(a<.01)gl_Position=vec4(2.,2.,2.,1.);
}`,
      fragmentShader: `
uniform sampler2D map;varying float a;
void main(){float k=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(mix(vec3(1.,.55,.2),vec3(1.,.9,.66),k)*k*a,1.);}`,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 5;
  return { points, uniforms };
}

/** Fireflies: a cloud of lights that always surrounds the camera. */
export function fireflies(n: number) {
  const g = new T.BufferGeometry(),
    uniforms = { ...air, eye: { value: new T.Vector3() }, map: { value: soft("glow") }, scale: { value: 800 }, power: { value: 0 } };
  g.setAttribute("position", new T.Float32BufferAttribute(Array.from({ length: n * 3 }, () => Math.random()), 3));
  const points = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
uniform float time,scale,power;uniform vec3 eye;varying float a;
void main(){
 vec3 box=vec3(26.,5.5,30.);
 vec3 p=position*box+vec3(sin(time*.5+position.y*40.),.5*sin(time*.8+position.x*50.),cos(time*.4+position.z*30.))*.9;
 vec3 o=eye-vec3(13.,2.4,26.);
 p=o+mod(p-o,box);
 vec4 v=viewMatrix*vec4(p,1.);${FOOT}
 float blink=smoothstep(.1,.9,sin(time*(1.+position.x*1.6)+position.z*60.));
 a=power*blink*smoothstep(1.2,3.5,d)*smoothstep(27.,16.,d);
 gl_PointSize=scale*.3/d;
}`,
      fragmentShader: `
uniform sampler2D map;varying float a;
void main(){float k=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(mix(vec3(.75,.85,.2),vec3(1.,1.,.75),k)*k*a,1.);}`,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 6;
  return { points, uniforms };
}

/** Rose petals in the wind, always around the camera. */
export function petals(n: number) {
  const g = new T.InstancedBufferGeometry(),
    uniforms = { ...air, eye: { value: new T.Vector3() }, power: { value: 1 }, gust: { value: 0 } };
  // A petal is a small bowl of two triangles.
  g.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 0.6, 0.42, 0.18, 1.25, 0, 0.05, 0.6, -0.42, 0.18], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("seed", new T.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => Math.random()), 4));
  g.instanceCount = n;
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      vertexShader: `
attribute vec4 seed;uniform float time,power,gust,night;uniform vec3 eye;varying vec3 c;varying float a;
void main(){
 vec3 box=vec3(15.,9.,19.);
 vec3 o=eye-vec3(7.5,4.,17.);
 vec3 p=seed.xyz*box+vec3(time*.55+gust*2.+.8*sin(time*.7+seed.w*30.),-time*(.42+.3*seed.w),time*.25+.7*sin(time*.9+seed.x*20.));
 p=o+mod(p-o,box);
 vec3 t=vec3(time*(1.1+seed.x),time*(.8+seed.y),time*.6)+seed.yzw*20.;
 vec3 q=position*(.05+.055*seed.w);
 q.yz=mat2(cos(t.x),sin(t.x),-sin(t.x),cos(t.x))*q.yz;
 q.xz=mat2(cos(t.y),sin(t.y),-sin(t.y),cos(t.y))*q.xz;
 q.xy=mat2(cos(t.z),sin(t.z),-sin(t.z),cos(t.z))*q.xy;
 vec4 v=viewMatrix*vec4(p+q,1.);
 float d=length(v.xyz);
 a=smoothstep(.55,1.5,d)*smoothstep(17.,11.,d)*step(seed.w,power);
 c=mix(vec3(.98,.68,.64),vec3(1.,.93,.88),step(.55,seed.x))*(.95+.1*sin(t.x));
 c*=mix(vec3(1.),vec3(.42,.42,.72),night);
 gl_Position=projectionMatrix*v;
}`,
      fragmentShader: `varying vec3 c;varying float a;void main(){if(a<.02)discard;gl_FragColor=vec4(c,a);}`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  return { mesh, uniforms };
}

/** Golden dust and petals behind the car: a ring of puffs, each drawn from its own birthday. */
export function dust(n: number) {
  const g = new T.BufferGeometry(),
    place = new Float32Array(n * 3),
    born = new Float32Array(n).fill(-99),
    uniforms = { ...air, map: { value: soft("glow") }, scale: { value: 800 } };
  g.setAttribute("position", new T.BufferAttribute(place, 3));
  g.setAttribute("born", new T.BufferAttribute(born, 1));
  const points = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
attribute float born;uniform float time,scale,night;varying float a;varying vec3 c;
void main(){
 float age=(time-born)/1.9;
 vec3 p=position+vec3(sin(born*70.)*.5*age,.75*age,cos(born*50.)*.5*age);
 vec4 v=viewMatrix*vec4(p,1.);${FOOT}
 a=(age>0.&&age<1.)?(1.-age)*smoothstep(0.,.1,age)*.26:0.;
 c=mix(vec3(1.,.9,.7),vec3(.5,.48,.66),night);
 gl_PointSize=scale*(.65+1.9*age)/d;
 if(a<.005)gl_Position=vec4(2.,2.,2.,1.);
}`,
      fragmentShader: `uniform sampler2D map;varying float a;varying vec3 c;void main(){gl_FragColor=vec4(c,texture2D(map,gl_PointCoord).a*a);}`,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 2;
  let next = 0;
  return {
    points,
    uniforms,
    puff(p: T.Vector3, time: number) {
      place.set([p.x + (Math.random() - 0.5) * 1.5, p.y + 0.15, p.z + (Math.random() - 0.5) * 0.6], next * 3);
      born[next] = time;
      next = (next + 1) % n;
      g.attributes.position.needsUpdate = g.attributes.born.needsUpdate = true;
    },
  };
}

/** Golden dust that follows the finger. It is drawn on the screen itself, over everything else. */
export function glitter(n: number) {
  const g = new T.BufferGeometry(),
    place = new Float32Array(n * 3).fill(9),
    way = new Float32Array(n * 3).fill(-99),
    uniforms = { time: air.time, map: { value: soft("star") }, size: { value: 800 } };
  // x, y and the size of a spark; where it drifts and when it was born.
  g.setAttribute("position", new T.BufferAttribute(place, 3));
  g.setAttribute("way", new T.BufferAttribute(way, 3));
  const points = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
attribute vec3 way;uniform float time,size;varying vec3 c;
void main(){
 float s=position.z,t=(time-way.z)/(.65+.95*s);
 vec2 p=position.xy+way.xy*(1.-exp(-t*2.6))-vec2(0.,.13*t*t);
 float a=t>0.&&t<1.?pow(1.-t,1.3)*(.62+.38*sin(time*(17.+9.*s)+s*90.)):0.;
 c=mix(vec3(1.,.66,.26),vec3(1.,.95,.76),fract(s*7.3))*a;
 gl_PointSize=size*(.016+.05*s*s)*(1.-.4*t);
 gl_Position=a<.01?vec4(2.,2.,2.,1.):vec4(p,0.,1.);
}`,
      fragmentShader: `uniform sampler2D map;varying vec3 c;void main(){float k=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(c*(k+k*k),1.);}`,
    }),
  );
  points.frustumCulled = false;
  points.visible = false;
  points.renderOrder = 20;
  let next = 0,
    until = 0;
  return {
    points,
    uniforms,
    /** A few sparks at x, y (-1 to 1). */
    scatter(x: number, y: number, aspect: number, time: number, many: number) {
      for (let i = 0; i < many; i++) {
        const a = Math.random() * 6.283,
          far = 0.02 + 0.1 * Math.random();
        place.set([x + (0.016 * Math.cos(a)) / aspect, y + 0.016 * Math.sin(a), Math.random()], next * 3);
        way.set([(far * Math.cos(a)) / aspect, far * Math.sin(a), time], next * 3);
        next = (next + 1) % n;
      }
      g.attributes.position.needsUpdate = g.attributes.way.needsUpdate = true;
      until = time + 1.7;
    },
    play(time: number) {
      points.visible = time < until;
    },
  };
}

const COLORS = ["#ffd27a", "#ff8f9c", "#fff1cf", "#c9a2ff", "#ffb35c", "#8fd0ff"].map((c) =>
  new T.Color().setStyle(c, T.LinearSRGBColorSpace),
);
/** Fireworks. A shell climbs, opens into a ball or a heart and rains down as gold. */
export function fireworks(each: number, shells = 7) {
  const seeds = new Float32Array(each * 3),
    heart = new Float32Array(each * 2);
  for (let i = 0; i < each; i++) {
    const h = 1 - (2 * (i + 0.5)) / each,
      a = i * 2.39996,
      r = Math.sqrt(1 - h * h),
      t = (i / each) * Math.PI * 2;
    seeds.set([r * Math.cos(a), h, r * Math.sin(a)], i * 3);
    heart.set([Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + 0.1], i * 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(seeds, 3));
  g.setAttribute("heart", new T.BufferAttribute(heart, 2));
  const group = new T.Group();
  const pool = Array.from({ length: shells }, () => {
    const uniforms = {
      from: { value: new T.Vector3() },
      spot: { value: new T.Vector3() },
      right: { value: new T.Vector3(1, 0, 0) },
      color: { value: new T.Color() },
      age: { value: -1 },
      wide: { value: 8 },
      love: { value: 0 },
      map: { value: soft("glow") },
      scale: { value: 800 },
    };
    const points = new T.Points(
      g,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
attribute vec2 heart;uniform vec3 from,spot,right,color;uniform float age,wide,love,scale;varying vec3 c;
float hash(float v){return fract(sin(v*91.7)*4373.1);}
void main(){
 float k=hash(position.x*13.+position.y*7.),climb=.75;
 vec3 p;float a,size;
 if(age<climb){
  // The first sparks draw the tail of the climbing shell.
  float t=age/climb,back=k*.16,u=max(0.,t-back);
  p=mix(from,spot,1.-pow(1.-u,1.7));p+=right*(hash(k*9.)-.5)*back*2.;
  a=step(.72,k)*(1.-back*5.)*step(back,t)*.9;size=.55;c=vec3(1.,.8,.45);
 }else{
  float t=(age-climb)/2.1,open=1.-exp(-t*5.2);
  vec3 ball=position*(.82+.26*k);
  vec3 shape=mix(ball,right*heart.x*1.1+vec3(0.,heart.y*1.1,0.)+ball*.07,love);
  p=spot+shape*wide*open;p.y-=wide*(.62*t*t);
  float twinkle=mix(1.,.55+.45*sin(age*38.+k*60.),smoothstep(.35,.7,t));
  a=pow(max(0.,1.-t),1.5)*twinkle;size=1.15-.4*t;
  c=mix(vec3(1.,.97,.86),mix(color,vec3(1.,.72,.36),smoothstep(.45,.95,t)),smoothstep(0.,.13,t));
 }
 vec4 v=viewMatrix*vec4(p,1.);
 float d=length(v.xyz);
 c*=a;
 gl_PointSize=scale*size/d*wide*.135;
 gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;
}`,
        fragmentShader: `uniform sampler2D map;varying vec3 c;void main(){float k=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(c*(k+k*k*1.5),1.);}`,
      }),
    );
    points.frustumCulled = false;
    points.visible = false;
    points.renderOrder = 8;
    group.add(points);
    return { points, uniforms, start: -99 };
  });
  let next = 0;
  return {
    group,
    pool,
    launch(from: T.Vector3, spot: T.Vector3, right: T.Vector3, wide: number, time: number, love = false) {
      const s = pool[next];
      s.uniforms.from.value.copy(from);
      s.uniforms.spot.value.copy(spot);
      s.uniforms.right.value.copy(right);
      s.uniforms.wide.value = wide;
      s.uniforms.love.value = love ? 1 : 0;
      s.uniforms.color.value.copy(love ? COLORS[1] : COLORS[next % COLORS.length]);
      s.start = time;
      s.points.visible = true;
      next = (next + 1) % pool.length;
    },
    /** Moves all shells; the valley takes the light of the brightest one. */
    play(time: number, scale: number) {
      air.flash.value.setRGB(0, 0, 0);
      let busy = false;
      for (const s of pool) {
        if (!s.points.visible) continue;
        const age = time - s.start;
        s.uniforms.age.value = age;
        s.uniforms.scale.value = scale;
        if (age > 2.9) s.points.visible = false;
        else busy = true;
        const k = age < 0.75 ? 0 : Math.max(0, 1 - (age - 0.75) / 0.8) ** 2 * 0.42;
        air.flash.value.r += s.uniforms.color.value.r * k;
        air.flash.value.g += s.uniforms.color.value.g * k;
        air.flash.value.b += s.uniforms.color.value.b * k;
      }
      return busy;
    },
  };
}
