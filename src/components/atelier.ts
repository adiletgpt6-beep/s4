import * as T from "three";

const tau = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => v * v * (3 - 2 * v);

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
      const crown = new T.CylinderGeometry(0.21, 0.345, 0.14, 12, 1, false);
      const base = new T.CylinderGeometry(
        0.345,
        0.03,
        0.28,
        12,
        1,
        false,
        Math.PI / 12,
      );
      for (const [j, geo] of [crown, base].entries()) {
        const flat = geo.toNonIndexed();
        flat.computeVertexNormals();
        geo.dispose();
        const cut = new T.Mesh(flat, crystal);
        cut.position.y = j ? 0.14 : 0.35;
        head.add(cut);
      }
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
  return {
    group,
    pose(p: number, t: number) {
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
    },
  };
}

// A petal is a cupped sheet with a curled lip. Each whorl opens at a different rate.
function flower() {
  const group = new T.Group(),
    layers: T.Mesh[][] = [];
  for (let l = 0; l < 6; l++) {
    const row: T.Mesh[] = [],
      n = 4 + l;
    const geo = new T.PlaneGeometry(1, 1, 18, 14),
      pos = geo.attributes.position;
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i) * 2,
        v = pos.getY(i) + 0.5;
      const width =
        (0.11 + 0.69 * Math.sin(v * 2.04)) * Math.sqrt(1.0 - 0.48 * v ** 6);
      pos.setXYZ(
        i,
        a * width,
        v * (1.12 - 0.52 * a * a + 0.04 * Math.sin(5 * a + l) * v),
        0.29 * a * a * v +
          0.2 * Math.sin(v * 3.4) -
          0.115 * v ** 6 +
          0.175 * a * v,
      );
      const col = new T.Color("#610927").lerp(
        new T.Color("#d12545"),
        v * v * 0.86 + l * 0.035,
      );
      col.lerp(new T.Color("#ffe3ac"), Math.pow(v, 16) * 0.66);
      colors.push(col.r, col.g, col.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new T.MeshStandardMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.54,
      metalness: 0.06,
    });
    for (let j = 0; j < n; j++) {
      const blade = new T.Mesh(geo, mat),
        pivot = new T.Group();
      pivot.rotation.z = (j * tau) / n + l * 2.4;
      blade.position.y = 0.036 + l * 0.077;
      blade.position.z = 0.31 - l * 0.12;
      blade.scale.setScalar(0.38 + 0.15 * l + 0.055 * Math.sin(j * 4.2 + l));
      row.push(blade);
      pivot.add(blade);
      group.add(pivot);
    }
    layers.push(row);
  }
  return {
    group,
    pose(p: number, t: number) {
      layers.forEach((row, l) =>
        row.forEach((blade, j) => {
          const open = ease(clamp(p * 1.45 - (5 - l) * 0.085));
          blade.rotation.set(
            1.21 -
              0.055 * l -
              open * (0.16 + 0.148 * l) +
              0.09 * Math.cos(j * 3 + t * 0.57),
            0.13,
            0.16,
          );
        }),
      );
    },
  };
}

function stars() {
  const geo = new T.BufferGeometry(),
    points = [],
    sizes = [];
  for (let i = 0; i < 530; i++) {
    const a = i * 2.39996,
      r = 1.22 + ((i * 79) % 101) / 87;
    points.push(
      r * Math.cos(a),
      r * Math.sin(a) * 0.82,
      Math.sin(i * 71) * 0.62,
    );
    sizes.push(i % 19 === 0 ? 9 : 1 + (i % 4));
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("size", new T.Float32BufferAttribute(sizes, 1));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: `
 attribute float size;uniform float time;varying float glow;
 void main(){glow=.55+.45*sin(position.x*17.+position.y*11.+time*1.8);gl_PointSize=size*(.75+.65*glow);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying float glow;void main(){vec2 d=abs(gl_PointCoord-.5);float g=max(0.,1.-length(d)*2.);gl_FragColor=vec4(1.,.78,.42,(g*g+g*exp(-60.*min(d.x,d.y)))*glow);}`,
  });
  return new T.Points(geo, mat);
}

export function mount(panels: HTMLElement[]) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 30);
  const sun = new T.DirectionalLight(0xffedd7, 3.2),
    rim = new T.DirectionalLight(0xffac7b, 2.6);
  sun.position.set(3, 5, 5);
  rim.position.set(-4, -2, 1);
  const pieces = [jewelry(), flower()],
    dust = stars();
  scene.add(
    ...pieces.map((p) => p.group),
    sun,
    rim,
    new T.HemisphereLight(0xffe8de, 0xe77992, 1.65),
    dust,
  );
  let active = -1,
    raf = 0,
    previous = 0,
    progress = 0,
    target = 0,
    spin = 0,
    goal = 0,
    drag = 0,
    holding = false,
    lastTap = -10000,
    limit = 0;
  const clean = new AbortController(),
    signal = clean.signal;
  const wake = () => {
    if (active >= 0 && !document.hidden && !raf)
      raf = requestAnimationFrame(draw);
  };
  function draw(now: number) {
    raf = 0;
    if (active < 0 || document.hidden) return;
    const dt = now - previous;
    if (dt < 30) {
      wake();
      return;
    }
    previous = now;
    const t = now * 0.001,
      easing = 1 - Math.exp(-Math.min(100, dt) * 0.009);
    progress += (target - progress) * easing;
    spin +=
      (goal - spin) *
      (holding ? easing : 1 - Math.exp(-Math.min(dt, 100) * 0.0033));
    const phase = clamp((now - lastTap) / 1800),
      pulse = Math.sin(Math.PI * phase);
    const piece = pieces[active];
    const p = ease(clamp(progress * 1.65 - 0.14));
    piece.pose(
      active && phase < 1 ? 1 - Math.sin(Math.PI * Math.pow(phase, 0.55)) : p,
      t,
    );
    piece.group.rotation.set(
      0.1 * Math.sin(t * 0.53),
      spin,
      active ? t * 0.055 : 0.045 * Math.cos(t),
    );
    dust.rotation.z = t * 0.045 + progress * 0.65;
    dust.scale.setScalar(1 + pulse * 0.21);
    dust.material.uniforms.time.value = t;
    const az =
      (progress - 0.5) * (active ? 1.25 : 1.55) + 0.11 * Math.sin(t * 0.46);
    const elevation = active
      ? 0.38 - 0.58 * progress
      : 0.21 * Math.cos(progress * Math.PI);
    const radius =
      (active ? 6.1 : 6.55) +
      1.5 * (1 - p) -
      (active ? 1.35 : 1.02) * pulse +
      0.6 * Math.max(0, progress - 0.75);
    camera.position.setFromSphericalCoords(radius, Math.PI / 2 - elevation, az);
    camera.lookAt(active ? 0 : pulse * 0.38, active ? 0 : pulse * 0.35, 0);
    renderer.render(scene, camera);
    if (
      now < limit ||
      Math.abs(target - progress) > 0.002 ||
      Math.abs(goal - spin) > 0.002
    )
      wake();
  }
  function locate() {
    let best = -1,
      distance = Infinity;
    for (const [i, el] of panels.entries()) {
      const r = el.getBoundingClientRect(),
        offset = innerHeight / 2 - r.top - r.height / 2;
      if (r.top < innerHeight && r.bottom > 0 && Math.abs(offset) < distance) {
        best = i;
        distance = Math.abs(offset);
        target = clamp(0.5 + offset / (innerHeight * 0.73 + r.height * 0.35));
      }
    }
    if (best !== active) {
      active = best;
      pieces.forEach((piece, i) => (piece.group.visible = i === active));
      if (active < 0) return;
      panels[active].append(canvas);
      progress = target;
      spin = goal = 0;
      lastTap = -10000;
    }
    if (active < 0) return;
    const side = Math.min(
      770,
      Math.round(panels[active].clientWidth * Math.min(devicePixelRatio, 1.65)),
    );
    if (side && side !== canvas.width) renderer.setSize(side, side, false);
    limit = performance.now() + 12000;
    wake();
  }
  function turn() {
    if (active < 0) return;
    goal += active ? 0.72 : tau;
    lastTap = performance.now();
    limit = lastTap + 7500;
    wake();
  }
  for (const el of panels) {
    let startX = 0;
    el.addEventListener(
      "pointerup",
      (e) => {
        if (holding && Math.abs(e.clientX - startX) < 5) turn();
      },
      { signal },
    );
    el.parentElement!.querySelector("button")!.addEventListener("click", turn, {
      signal,
    });
    el.addEventListener(
      "pointerdown",
      (e) => {
        holding = true;
        startX = e.clientX;
        drag = e.clientX;
        el.setPointerCapture(e.pointerId);
      },
      { signal },
    );
    el.addEventListener(
      "pointermove",
      (e) => {
        if (!holding) return;
        goal += (e.clientX - drag) * 0.017;
        drag = e.clientX;
        limit = performance.now() + 4500;
        wake();
      },
      { signal },
    );
    el.addEventListener(
      "lostpointercapture",
      () => {
        holding = false;
      },
      { signal },
    );
  }
  const resize = new ResizeObserver(locate);
  resize.observe(document.body);
  window.addEventListener("scroll", locate, { signal, passive: true });
  window.addEventListener("resize", locate, { signal });
  document.addEventListener("visibilitychange", locate, { signal });
  function release() {
    clean.abort();
    resize.disconnect();
    cancelAnimationFrame(raf);
    canvas.remove();
    panels.forEach((el) => el.parentElement!.classList.remove("live"));
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Points) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
    renderer.dispose();
  }
  canvas.addEventListener("webglcontextlost", release, { signal });
  panels.forEach((el) => el.parentElement!.classList.add("live"));
  locate();
  return release;
}
