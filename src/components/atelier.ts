import * as T from "three";
import { onWeaker, phone, sharpness } from "../lib/device";
import { hand, special } from "../lib/letters";
import { diamond } from "./diamond";
import { drop, follow, next, pieces } from "./frame";
import { glow, stardust } from "./stardust";

const tau = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const span = (v: number, from: number, to: number) =>
  ease(clamp((v - from) / (to - from)));

// A procedural studio with bright softboxes, narrow black flags and a warm horizon.
function metal(stone = false) {
  return new T.ShaderMaterial({
    uniforms: { stone: { value: stone } },
    vertexShader: `
varying vec3 N,V,P;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 P=position;V=-p.xyz;N=normalMatrix*normal;
 gl_Position=projectionMatrix*p;
}`,
    fragmentShader: `
uniform bool stone;
varying vec3 N,V,P;
float strip(float d,float width){return 1.-smoothstep(0.,width,abs(d));}
void main(){
 vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
 float y=r.y+.22*r.x+.08*r.z;
 float soft=strip(y-.57,.42)+strip(y+.58,.38)*.7;
 float bar=strip(y-.14,.08)+strip(y+.88,.09)+strip(r.x-.52,.075);
 float edge=pow(1.-max(0.,dot(n,v)),3.);
 float shine=pow(max(0.,dot(r,normalize(vec3(.58,.59,.55)))),48.);
 vec3 gold=mix(vec3(.28,.095,.028),vec3(1.,.68,.29),.28+soft*.7);
 gold=mix(gold,vec3(1.,.92,.7),strip(y-.52,.25)+.42*strip(y+.7,.2));
 gold+=vec3(.86,.81,.72)*(bar*.76+edge*.68+shine);
 if(stone){
 float angle=atan(P.z,P.x);
float face=floor(angle*1.91+0.5);
float ring=floor(4.*length(P.xz)*5.);
float flash=.55+.45*cos(face*9.+ring*13.+dot(r,vec3(4.,7.,9.)));
float star=pow(abs(cos(angle*6.)),14.);
flash=clamp(flash+star*.42,0.,1.);
 gold=mix(vec3(.26,.36,.53),vec3(1.,.98,.93),flash)+.47*bar+.29*edge+.28*soft;
 }
 gl_FragColor=vec4(gold,1.);
}`,
  });
}
function jewelry() {
  const group = new T.Group(),
    gold = metal(),
    crystal = metal(true);
  const pair = [new T.Group(), new T.Group()];
  let brilliant!: ReturnType<typeof diamond>;
  const gem = new T.IcosahedronGeometry(0.081, 0);
  for (const [i, ring] of pair.entries()) {
    const w = i ? 0.105 : 0.17;
    const profile = [
      [0.83, -w + 0.03],
      [0.86, -w],
      [0.956, -w],
      [0.99, -w + 0.023],
      [1.008, 0],
      [0.99, w - 0.023],
      [0.956, w],
      [0.86, w],
      [0.83, w - 0.03],
      [0.83, 0],
      [0.83, -w + 0.03],
    ];
    ring.add(
      new T.Mesh(
        new T.LatheGeometry(
          profile.map(([x, y]) => new T.Vector2(x, y)),
          96,
        ),
        gold,
      ),
    );
    const thread = new T.TorusGeometry(0.996, 0.013, 6, 96);
    for (const side of [-1, 1]) {
      const line = new T.Mesh(thread, gold);
      line.rotation.x = Math.PI / 2;
      line.position.y = side * w * 0.64;
      ring.add(line);
    }
    if (i) {
      for (let j = -7; j <= 7; j++) {
        const a = j * 0.146;
        const jewel = new T.Mesh(gem, crystal);
        jewel.position.set(Math.sin(a), 0, Math.cos(a));
        jewel.rotation.y = a;
        ring.add(jewel);
      }
      const head = new T.Group();
      const stone = diamond();
      stone.scale.setScalar(0.35);
      stone.position.y = 0.3;
      head.add(stone);
      brilliant = stone;
      const claw = new T.CylinderGeometry(0.025, 0.052, 0.36, 8);
      const tip = new T.SphereGeometry(0.034, 8, 6);
      for (let k = 0; k < 6; k++) {
        const holder = new T.Group(),
          post = new T.Mesh(claw, gold),
          end = new T.Mesh(tip, gold);
        post.position.set(0.235, 0.17, 0);
        post.rotation.z = -0.44;
        end.position.set(0.31, 0.33, 0);
        holder.rotation.y = (k * tau) / 6;
        holder.add(post, end);
        head.add(holder);
      }
      head.rotation.x = Math.PI / 2;
      head.position.z = 0.96;
      ring.add(head);
    }
    group.add(ring);
  }
  const engraving = inscription();
  pair[0].add(engraving.band);
  return {
    group,
    brilliant,
    engrave: engraving.write,
    // p joins the rings; away sends them spinning back into the galaxy.
    pose(p: number, t: number, away: number) {
      const gap = 1.03 - 0.48 * ease(clamp(p * 1.85));
      pair[0].position.set(-gap, -0.04, -0.14);
      pair[1].position.set(gap, 0.035, 0.12);
      pair[0].rotation.set(
        0.82 + 0.1 * Math.sin(t * 0.5),
        0.3,
        -0.62 - (1 - p) * 0.45,
      );
      pair[1].rotation.set(
        -0.94,
        0.26 + 0.085 * Math.cos(t),
        0.66 + (1 - p) * 0.38,
      );
      engraving.band.rotation.y = 0.9 - t * 0.22;
      for (const [i, ring] of pair.entries()) {
        const side = i ? 1 : -1;
        ring.position.x += side * 1.5 * Math.sin(away * 2.6);
        ring.position.y += side * 2.1 * away;
        ring.position.z -= 11 * away * away;
        ring.rotation.x += side * away * 7;
        ring.rotation.y += away * 5;
      }
    },
  };
}

// The couple's names, engraved around the plain band.
function inscription() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 128;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.RepeatWrapping;
  texture.repeat.x = 2;
  texture.anisotropy = 8;
  const band = new T.Mesh(
    new T.CylinderGeometry(1.012, 1.012, 0.2, 96, 1, true),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  return {
    band,
    write(names: string) {
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, 2048, 128);
      ctx.font = `700 ${special(names) ? 88 : 112}px ${hand(names)}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const [shift, color] of [
        [3, "#ffe9b0"],
        [0, "#2b0f02"],
      ] as const) {
        ctx.fillStyle = color;
        ctx.fillText(names, 1024, 66 + shift, 1500);
        ctx.fillText("♥", 0, 66 + shift);
        ctx.fillText("♥", 2048, 66 + shift);
      }
      texture.needsUpdate = true;
    },
  };
}

type Rings = NonNullable<Awaited<ReturnType<typeof forge>>>;
/** Makes the rings piece by piece and out of sight, so that the page never stumbles over them. */
export async function forge(halt: AbortSignal) {
  const canvas = document.createElement("canvas"),
    context = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    }),
    rest = pieces(halt);
  if (!context) return;
  await rest();
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  // Asking for the mistakes of a program makes the page wait for the graphics chip.
  renderer.debug.checkShaderErrors = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 40),
    away = () => {
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Points) {
          obj.geometry.dispose();
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  try {
    await rest();
    const rings = jewelry(),
      dust = stardust(phone() < 3 ? 4500 : 9000),
      rays = glow("rays"),
      wave = glow("wave"),
      star = glow("star");
    scene.add(rings.group, dust, rays, wave, star);
    await rest();
    await renderer.compileAsync(scene, camera);
    await rest();
    // The first picture is always slow. Nobody sees this one.
    renderer.setSize(8, 8, false);
    renderer.render(scene, camera);
    await rest();
    return { canvas, renderer, scene, camera, rings, dust, rays, wave, star, away };
  } catch (error) {
    away();
    throw error;
  }
}

/** Shows the rings in their place. Returns how to take them away. */
export function mount(section: HTMLElement, made: Rings) {
  const { canvas, renderer, scene, camera, rings, dust, rays, wave, star, away } = made,
    panel = section.querySelector<HTMLElement>(".orbit")!,
    stage = section.querySelector<HTMLElement>(".stage")!,
    title = section.querySelector<HTMLElement>(".engraving")!;
  panel.append(canvas);

  let previous = 0,
    progress = 0,
    target = 0,
    visible = false,
    spin = 0,
    goal = 0,
    drag = 0,
    startX = 0,
    holding = false,
    lastTap = -10000,
    limit = 0,
    slow = 0,
    density = sharpness(),
    tiltX = 0,
    tiltY = 0,
    leanX = 0,
    leanY = 0;
  const jewel = new T.Vector3(),
    axis = new T.Vector3(),
    wide = new T.Vector3(),
    close = new T.Vector3(),
    look = new T.Vector3(),
    turnQ = new T.Quaternion();
  const clean = new AbortController(),
    signal = clean.signal;
  const step = (now: number) => () => draw(now);
  const wake = () => {
    if (visible && !document.hidden) next(step);
  };
  let fits = "";
  function size() {
    const w = panel.clientWidth,
      h = panel.clientHeight,
      now = [w, h, density].join();
    if (!w || !h || now === fits) return;
    fits = now;
    renderer.setPixelRatio(density);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dust.material.uniforms.scale.value = (h * density) / 844;
    dust.material.uniforms.fit.value = Math.min(1, camera.aspect * 1.9);
  }
  const relax = onWeaker(() => {
    density = Math.min(density, sharpness());
    size();
  });
  signal.addEventListener("abort", relax);
  // Slow phones trade resolution for smoothness.
  function adapt(dt: number) {
    if (dt > 200) return;
    slow = dt > 30 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24 && density > 0.9) {
      density = Math.max(0.9, density * 0.8);
      slow = 0;
      size();
    }
  }
  function draw(now: number) {
    if (!visible || document.hidden) return;
    const dt = Math.min(100, now - previous);
    adapt(now - previous);
    previous = now;
    const t = now * 0.001,
      easing = 1 - Math.exp(-dt * 0.007);
    progress += (target - progress) * easing;
    spin += (goal - spin) * (holding ? easing : 1 - Math.exp(-dt * 0.0033));
    leanX += (tiltX - leanX) * easing;
    leanY += (tiltY - leanY) * easing;
    const phase = clamp((now - lastTap) / 1500),
      pulse = Math.sin(Math.PI * phase);

    // Four acts: galaxy, meeting, diamond, heart.
    // Everything answers the very first pixel of scrolling: no eased dead zone.
    const arrive = 1 - (1 - clamp(progress / 0.32)) ** 1.6,
      join = span(progress, 0.16, 0.4),
      zoom = span(progress, 0.46, 0.6) * (1 - span(progress, 0.7, 0.86)),
      heart = span(progress, 0.7, 0.92),
      clash = clamp((progress - 0.33) / 0.13);

    rings.pose(join, t, 1 - arrive);
    rings.group.visible = arrive > 0.001;
    rings.group.rotation.set(
      0.1 * Math.sin(t * 0.53),
      spin + Math.min(0, progress - 0.9) * 2.2,
      0.045 * Math.cos(t),
    );
    rings.group.scale.setScalar(1 - 0.1 * heart);
    rings.group.position.y = 0.18 * heart;
    rings.group.updateMatrixWorld(true);
    rings.brilliant.material.uniforms.time.value = t;
    rings.brilliant.getWorldPosition(jewel);
    axis
      .set(0, 1, 0)
      .applyQuaternion(rings.brilliant.getWorldQuaternion(turnQ));

    const portrait = Math.max(1, 0.74 / camera.aspect);
    const az = (progress - 0.6) * 0.9 + leanX,
      elevation = 0.1 + 0.16 * Math.cos(progress * Math.PI) + leanY;
    wide.setFromSphericalCoords(
      (6.5 + 2.2 * (1 - arrive) - 0.4 * pulse + 1.7 * heart) * portrait,
      Math.PI / 2 - elevation,
      az * (1 - heart * 0.8),
    );
    close
      .copy(axis)
      .multiplyScalar(0.75)
      .add(look.set(leanX + (progress - 0.62) * 5 + 0.12 * Math.sin(t * 0.4), 0.15 + leanY, 1))
      .normalize()
      .multiplyScalar(1.85 * portrait)
      .add(jewel);
    camera.position.lerpVectors(wide, close, zoom);
    // On short screens the heart moves up to leave room for the names.
    const lift = 0.55 * heart * clamp((camera.aspect - 0.46) / 0.14);
    look.set(0, -lift, 0).lerp(jewel, zoom);
    camera.lookAt(look);

    const cloud = dust.material.uniforms;
    cloud.time.value = t;
    cloud.travel.value = progress;
    cloud.halo.value = span(progress, 0.16, 0.42);
    cloud.heart.value = heart;
    cloud.burst.value =
      Math.sin(Math.PI * clash) * 0.75 + pulse * (0.35 + 0.25 * heart);

    const face = (m: typeof rays, x: number, y: number, z: number) => {
      m.position.set(x, y, z);
      m.quaternion.copy(camera.quaternion);
      m.material.uniforms.time.value = t;
    };
    face(rays, 0, 0, 0);
    rays.translateZ(-2.4);
    rays.scale.setScalar(4.6);
    rays.material.uniforms.power.value =
      0.75 * join * (1 - 0.55 * zoom) + 0.8 * Math.sin(Math.PI * clash);
    face(wave, 0, 0, 0);
    const knock = phase < 1 ? phase : clash;
    wave.scale.setScalar(0.3 + 4.6 * (1 - (1 - knock) ** 2));
    wave.material.uniforms.power.value = (1 - knock) * clamp(knock * 9);
    // The heart of the galaxy becomes the first sparkle of the stone.
    look.set(0, 0, 0).lerp(jewel, join);
    face(star, look.x, look.y, look.z);
    star.translateZ(0.4);
    star.rotateZ(0.12 * Math.sin(t * 0.7));
    const flicker = 0.5 + 0.5 * Math.sin(t * 1.9) * Math.sin(t * 3.1);
    star.scale.setScalar(
      (0.75 + 0.35 * flicker + 1.5 * (1 - join)) * (1 - 0.45 * zoom) + pulse * 0.7,
    );
    star.material.uniforms.power.value =
      (0.4 + 0.5 * flicker * join) * (1 - 0.55 * zoom) + pulse * 0.5;

    stage.style.setProperty("--intro", String(1 - span(progress, 0.24, 0.36)));
    stage.style.setProperty("--finale", String(span(progress, 0.78, 0.94)));
    stage.style.setProperty("--done", String(progress));
    stage.style.setProperty("--cue", String(1 - span(progress, 0.2, 0.3)));
    stage.classList.toggle("finale", progress > 0.8);
    renderer.render(scene, camera);
    if (
      now < limit ||
      Math.abs(target - progress) > 0.001 ||
      Math.abs(goal - spin) > 0.002
    )
      wake();
  }
  function locate() {
    const r = section.getBoundingClientRect(),
      // Its soft edges are drawn only while they can be seen.
      whole = r.top < innerHeight * -0.25 && r.bottom > innerHeight * 1.1,
      before = visible;
    visible = r.top < innerHeight && r.bottom > 0;
    if (!visible) return;
    // The film starts while the stage is still sliding into place.
    const lead = innerHeight * 0.6;
    target = clamp(
      (lead - r.top) / Math.max(1, r.height - stage.offsetHeight + lead),
    );
    if (!before) {
      progress = target;
      previous = performance.now();
    }
    limit = performance.now() + 20000;
    wake();
    return () => section.classList.toggle("whole", whole);
  }
  function turn() {
    goal += tau;
    lastTap = performance.now();
    limit = lastTap + 12000;
    wake();
  }
  section.querySelector("button")!.addEventListener("click", turn, { signal });
  panel.addEventListener(
    "pointerdown",
    (e) => {
      holding = true;
      startX = drag = e.clientX;
      panel.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  panel.addEventListener(
    "pointerup",
    (e) => {
      if (holding && Math.abs(e.clientX - startX) < 5) turn();
    },
    { signal },
  );
  panel.addEventListener(
    "pointermove",
    (e) => {
      if (!holding) return;
      goal += (e.clientX - drag) * 0.012;
      drag = e.clientX;
      limit = performance.now() + 12000;
      wake();
    },
    { signal },
  );
  panel.addEventListener("lostpointercapture", () => (holding = false), {
    signal,
  });
  // Tilting the phone shifts the camera, where the browser allows it unprompted.
  let rest: [number, number] | undefined;
  window.addEventListener(
    "deviceorientation",
    (e) => {
      if (e.gamma === null || e.beta === null || !visible) return;
      rest ??= [e.gamma, e.beta];
      const lean = (v: number) => Math.max(-0.22, Math.min(0.22, v * 0.012));
      const x = lean(e.gamma - rest[0]),
        y = lean(e.beta - rest[1]);
      if (Math.abs(x - tiltX) + Math.abs(y - tiltY) < 0.012) return;
      tiltX = x;
      tiltY = y;
      limit = Math.max(limit, performance.now() + 1500);
      wake();
    },
    { signal },
  );
  const write = () => rings.engrave(title.textContent || "");
  const rename = new MutationObserver(write);
  rename.observe(title, {
    characterData: true,
    childList: true,
    subtree: true,
  });
  document.fonts
    .load("700 92px " + hand(title.textContent || ""), title.textContent || "")
    .catch(() => {})
    .then(() => {
      if (signal.aborted) return;
      write();
      wake();
    });
  const resize = new ResizeObserver(() => {
    size();
    next(locate);
  });
  resize.observe(panel);
  document.addEventListener("visibilitychange", () => next(locate), { signal });
  let leave = () => {};
  function release() {
    clean.abort();
    resize.disconnect();
    rename.disconnect();
    leave();
    drop(locate);
    drop(step);
    canvas.remove();
    section.classList.remove("live", "whole");
    away();
  }
  canvas.addEventListener("webglcontextlost", release, { signal });
  section.classList.add("live");
  size();
  leave = follow(locate);
  return release;
}
