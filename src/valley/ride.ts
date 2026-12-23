/** The newlyweds' car: lit live, because it turns through the whole evening. */
import * as T from "three";
import type { Pack, Shape } from "./pack";
import type { World } from "./world";
import { air } from "./light";
import { soft } from "./sparks";

const vec = (a: number[]) => new T.Vector3(a[0], a[1], a[2]);

export type Road = ReturnType<typeof road>;
/** The road as a line: a place, a direction and a height for every metre. */
export function road({ x, y, z, turn }: Pack["book"]["road"]) {
  const last = x.length - 1.001,
    pick = (a: number[], s: number) => {
      const v = Math.min(last, Math.max(0, s)),
        i = v | 0;
      return a[i] + (a[i + 1] - a[i]) * (v - i);
    };
  return {
    length: last,
    at(s: number, out: T.Vector3) {
      out.set(pick(x, s), pick(y, s), pick(z, s));
      // Before its first metre the road runs straight on.
      if (s < 0) out.z -= s;
      return out;
    },
    /** 0 looks along -z, to the house; positive turns to the left. */
    turn: (s: number) => pick(turn, s) - Math.PI / 2,
    /** The metre of the road that lies nearest to a place. */
    near(px: number, pz: number) {
      let best = 0,
        far = 1e9;
      for (let i = 0; i < x.length; i++) {
        const d = (x[i] - px) ** 2 + (z[i] - pz) ** 2;
        if (d < far) (far = d), (best = i);
      }
      return best;
    },
  };
}

export function ride({ book, read }: Pack, world: World) {
  const light = {
    sun: { value: vec([-0.57, 0.36, 0.74]).normalize() },
    /** Lamplight on the way: colour and strength. */
    lamp: { value: new T.Color(0, 0, 0) },
    low: { value: new T.Color() },
    top: { value: new T.Color() },
    beam: { value: 0 },
  };
  const look = (veil: boolean) =>
    new T.ShaderMaterial({
      uniforms: { ...air, ...light },
      side: T.DoubleSide,
      transparent: veil,
      depthWrite: !veil,
      vertexShader: `
attribute vec3 n,c;attribute vec4 m;${veil ? "attribute float sway;" : ""}
varying vec3 N,V,C;varying vec4 M;varying float far${veil ? ",edge" : ""};uniform float time;
void main(){
 vec3 p=position;
 ${
   veil
     ? `// The veil flies in the wind and never quite repeats itself.
 float w=sway*sway;
 p.y+=(.055*sin(position.z*14.-time*9.)+.04*sin(position.z*7.-time*5.3+position.x*9.))*w*7./7.;
 p.x+=(.05*sin(position.z*10.-time*6.7)+.05*sin(time*2.1))*w;
 edge=sway;`
     : ""
 }
 vec4 q=modelMatrix*vec4(p,1.);
 N=normalize(mat3(modelMatrix)*((n*255.-128.)/127.));V=cameraPosition-q.xyz;C=c;M=m;far=length(V);
 gl_Position=projectionMatrix*viewMatrix*q;
}`,
      fragmentShader: `
varying vec3 N,V,C;varying vec4 M;varying float far${veil ? ",edge" : ""};
uniform vec3 sun,lamp,low,top,haze,flash;uniform float night,dusk,beam;
vec3 around(vec3 r){
 vec3 ground=mix(vec3(.62,.5,.3),vec3(.09,.09,.17),night)+lamp*.35;
 vec3 c=mix(ground,low*1.12,smoothstep(-.16,.03,r.y));
 c=mix(c,top,smoothstep(.06,.75,r.y));
 // Clouds and hills break the reflection into bright and dark bands.
 c*=.86+.3*smoothstep(.02,.1,sin(r.y*17.+r.x*3.)*.5)*step(0.,r.y);
 c+=vec3(1.,.8,.5)*pow(max(0.,dot(r,sun)),60.)*1.5*(1.-night);
 return c+lamp*pow(max(0.,r.y*.6+.4),6.)*1.6;
}
void main(){
 vec3 n=normalize(N),v=normalize(V);
 if(dot(n,v)<0.)n=-n;
 vec3 r=reflect(-v,n);
 vec3 base=pow(C,vec3(2.2));
 float shade=.28+.72*M.a;
 float up=.5+.5*n.y;
 vec3 day=mix(vec3(.5,.4,.33),vec3(.72,.72,.98),up)*.8*shade+vec3(1.55,1.08,.62)*max(0.,dot(n,sun))*mix(1.,M.a,.7);
 vec3 dark=mix(vec3(.05,.05,.1),vec3(.2,.24,.52),up)*shade*1.15;
 vec3 l=mix(day*mix(vec3(1.),vec3(.95,.66,.78),dusk),dark,night)+lamp*(.45+.55*up)*shade;
 vec3 e=around(r);
 float rim=pow(1.-max(0.,dot(n,v)),4.);
 vec3 c=base*l;
 c+=e*M.r*(.05+.5*rim)*shade*mix(1.,.7,night);
 vec3 chrome=e*(.75+.5*rim)*mix(vec3(1.),C*1.05,.35)*(.45+.55*M.a);
 c=mix(c,chrome*chrome*.95+chrome*.12,M.g);
 c+=base*M.b*beam*3.2;
 c+=flash*base*1.4;
 c=c*1.12;c=c*(1.+c/9.)/(1.+.62*c);
 c=pow(clamp(c,0.,1.),vec3(1./2.2));
 c=mix(c,haze,(1.-exp(-far*.00125*1.9)));
 ${
   veil
     ? `float a=mix(.82,.4,edge)*(.75+.5*rim);gl_FragColor=vec4(c*1.06,clamp(a,0.,1.));`
     : `gl_FragColor=vec4(c,1.);`
 }
}`,
    });
  const solid = look(false),
    thin = look(true);
  function part(name: string, material: T.Material) {
    const s = book.live[name] as Shape & (typeof book.live)[string],
      g = world.shape(s),
      p = g.getAttribute("position"),
      out = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++)
      for (let c = 0; c < 3; c++) out[i * 3 + c] = p.getComponent(i, c) * s.size[c] + s.lo[c];
    g.setAttribute("position", new T.BufferAttribute(out, 3));
    g.setAttribute("n", new T.BufferAttribute(read(s.n) as Uint8Array, 3, true));
    g.setAttribute("c", new T.BufferAttribute(read(s.c) as Uint8Array, 3, true));
    g.setAttribute("m", new T.BufferAttribute(read(s.m) as Uint8Array, 4, true));
    if (s.w) g.setAttribute("sway", new T.BufferAttribute(read(s.w) as Uint8Array, 1, true));
    return new T.Mesh(g, material);
  }
  const group = new T.Group(),
    body = new T.Group(),
    wheels: T.Group[] = [];
  const shell = part("car", solid),
    veil = part("veil", thin),
    tyre = part("wheel", solid);
  veil.renderOrder = 3;
  body.add(shell, veil);
  book.wheels.forEach(([x, y, z]) => {
    const axle = new T.Group(),
      one = new T.Mesh(tyre.geometry, solid);
    axle.position.set(x, y, z);
    if (x < 0) one.rotation.y = Math.PI;
    const spin = new T.Group();
    spin.add(one);
    axle.add(spin);
    wheels.push(axle);
    body.add(axle);
  });
  // A soft shadow keeps the car on the ground.
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.9, 5.6).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: soft("shadow"), color: "#20120a", transparent: true, depthWrite: false, opacity: 0.62 }),
  );
  shadow.position.y = 0.07;
  shadow.renderOrder = 1;
  // Headlights: two cones of light and a bright pool on the road.
  const cone = new T.Mesh(
    new T.ConeGeometry(1.5, 7.5, 24, 1, true).translate(0, -3.75, 0).rotateX(Math.PI / 2 + 0.06),
    new T.ShaderMaterial({
      uniforms: light,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `varying float d,s;void main(){d=clamp(-position.z/7.5,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);s=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying float d,s;uniform float beam;void main(){float a=beam*pow(1.-d,2.2)*smoothstep(0.,.65,s)*.32;gl_FragColor=vec4(vec3(1.,.86,.58)*a,1.);}`,
    }),
  );
  const pool = new T.Mesh(
    new T.PlaneGeometry(5.6, 11).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: soft("glow"), color: "#ffcf86", transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }),
  );
  pool.position.set(0, 0.12, -7.4);
  pool.renderOrder = 1;
  const cones = [-0.6, 0.6].map((x) => {
    const c = cone.clone();
    c.position.set(x, 0.68, -1.78);
    c.renderOrder = 4;
    body.add(c);
    return c;
  });
  // The number plate carries the day of the wedding.
  const sign = document.createElement("canvas");
  sign.width = 256;
  sign.height = 78;
  const print = new T.CanvasTexture(sign);
  const plate = new T.Mesh(
    new T.PlaneGeometry(0.45, 0.137),
    new T.MeshBasicMaterial({ map: print, transparent: true }),
  );
  plate.position.set(0, 0.43, 2.214);
  body.add(plate);
  group.add(shadow, pool, body);

  const here = new T.Vector3(),
    ahead = new T.Vector3();
  let rolled = 0;
  return {
    group,
    light,
    write(text: string) {
      const c = sign.getContext("2d")!;
      c.fillStyle = "#fffaf0";
      c.fillRect(0, 0, 256, 78);
      c.strokeStyle = "#7a4a2a";
      c.lineWidth = 5;
      c.strokeRect(4, 4, 248, 70);
      c.fillStyle = "#4a2a1a";
      c.font = '500 46px Manrope, "Helvetica Neue", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, 128, 42, 230);
      print.needsUpdate = true;
    },
    /** Puts the car on a metre of the road. */
    drive(track: Road, s: number, time: number, beam: number) {
      track.at(s - 1.25, here);
      track.at(s + 1.25, ahead);
      group.position.copy(here).lerp(ahead, 0.5);
      const heading = track.turn(s);
      group.rotation.set(0, heading, 0);
      const jolt = Math.min(1, Math.abs(s - rolled) * 6);
      body.rotation.x = Math.atan2(ahead.y - here.y, 2.5) + 0.004 * jolt * Math.sin(s * 5);
      body.position.y = 0.05 + 0.008 * jolt * Math.sin(s * 9) + 0.004 * Math.sin(time * 14);
      const steer = (track.turn(s + 2.4) - track.turn(s)) * 1.5;
      body.rotation.z = -steer * 0.05;
      wheels.forEach((axle, i) => {
        if (i < 2) axle.rotation.y = steer;
        axle.children[0].rotation.x = -s / 0.34;
      });
      rolled = s;
      light.beam.value = beam;
      for (const c of cones) c.visible = beam > 0.02;
      (pool.material as T.MeshBasicMaterial).opacity = beam * 0.5;
      pool.visible = beam > 0.02;
      (shadow.material as T.MeshBasicMaterial).opacity = 0.62 - 0.2 * air.night.value;
    },
  };
}
