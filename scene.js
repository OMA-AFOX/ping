// Draws the cave as a sonar picture: tens of thousands of dots that only light up when a ping reaches them.
// It only reads the game's state. Cave cells are world units, with the cave's y running along world z.
import {
  AdditiveBlending, BufferGeometry, Color, DataTexture, Float32BufferAttribute, FloatType, HemisphereLight, Line, Mesh, MeshBasicMaterial, MeshSurfaceSampler, NearestFilter, PerspectiveCamera, PointLight, Points, RedFormat, RingGeometry,
  Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderer,
} from './vendor/three.js';
import { COLS, ROWS, rock } from './cave.js';
import { makeBeast, makeBell, makeDiver } from './models.js';

const PINGS = 5, RAYS = 512;
const ease = (now, to, speed, dt) => now + (to - now) * (1 - Math.exp(-speed * dt));

export function makeScene(canvas, { reach, speed, fade }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), scene = new Scene(), camera = new PerspectiveCamera(44, 1, 0.1, 80), time = { value: 0 }, size = { value: 60 };
  scene.background = new Color('#01070b');

  // Each ping is a place, a start time, and how far it got in every direction before hitting rock
  const pings = { value: Array.from({ length: PINGS }, () => new Vector4(0, 0, -99, 0)) }, data = new Float32Array(RAYS * PINGS), shade = new DataTexture(data, RAYS, PINGS, RedFormat, FloatType);
  shade.magFilter = shade.minFilter = NearestFilter; shade.needsUpdate = true;
  let next = 0;

  const HEARD = `uniform vec4 pings[${PINGS}]; uniform sampler2D shade; uniform float time, size;
    // How brightly a spot shows: x is the lingering picture, y the bright edge of the ring as it passes
    vec2 heard(vec3 p, float slack){
      vec2 best = vec2(0.);
      for (int i = 0; i < ${PINGS}; i++) {
        vec2 off = p.xz - pings[i].xy; float d = length(off), age = time - pings[i].z - d / ${speed.toFixed(1)};
        float turn = atan(off.y, off.x) / 6.2831853 + .5, wall = texture2D(shade, vec2(turn, (float(i) + .5) / ${PINGS}.)).r;
        if (age > 0. && age < ${fade.toFixed(1)} && d < wall + slack) { float k = pow(1. - age / ${fade.toFixed(1)}, 1.25) * (1. - .45 * d / ${reach.toFixed(1)}); best = max(best, vec2(k, exp(-age * 9.))); }
      }
      return best;
    }`;
  const uniforms = { pings, shade: { value: shade }, time, size };
  const dots = new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending,
    vertexShader: `${HEARD} attribute float seed; varying vec4 tone;
      void main(){
        vec3 p = position; vec2 k = heard(p, 1.1);
        p.y += k.y * .22 * sin(seed * 40.); p.xz += .02 * vec2(sin(time * 2. + seed * 60.), cos(time * 1.7 + seed * 80.));
        float h = clamp(p.y / 2.9, 0., 1.); vec3 deep = vec3(.02, .3, .55), mid = vec3(.1, .85, .95), high = vec3(.62, .62, 1.);
        vec3 c = h < .5 ? mix(deep, mid, h * 2.) : mix(mid, high, h * 2. - 1.); c = mix(c, vec3(1.), k.y * .85);
        tone = vec4(c, k.x * (.5 + .7 * fract(seed * 91.)));
        vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = k.x > 0. ? size * (.8 + .6 * fract(seed * 17.) + k.y * 1.1) / -v.z : 0.; gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: 'varying vec4 tone; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(tone.rgb, tone.a * smoothstep(.5, .1, d)); if (tone.a < .004) discard; }',
  });
  let cave = null;

  function setCave(map) {
    if (cave) { scene.remove(cave); cave.geometry.dispose(); }
    const at = [], seed = [], gap = 0.092, put = (x, y, z) => { at.push(x, y, z); seed.push(Math.random()); };
    for (let y = 1; y < ROWS - 1; y += gap) for (let x = 1; x < COLS - 1; x += gap) {
      let px = x + (Math.random() - 0.5) * gap, py = y + (Math.random() - 0.5) * gap, r = rock(map, px, py);
      if (r > 0.36 && r < 0.64) {
        // Slide onto the exact edge of the rock, then stack dots up the wall
        const gx = (rock(map, px + 0.05, py) - rock(map, px - 0.05, py)) * 10, gy = (rock(map, px, py + 0.05) - rock(map, px, py - 0.05)) * 10, g2 = gx * gx + gy * gy;
        if (g2 < 0.05) continue;
        px += ((0.5 - r) * gx) / g2; py += ((0.5 - r) * gy) / g2; const n = Math.sqrt(g2);
        for (let h = Math.random() * 0.2; h < 2.9; h += 0.2 + Math.random() * 0.1) { const lean = Math.sin(px * 2.1 + h * 1.7) * 0.1 + Math.sin(py * 1.7 - h * 2.3) * 0.1 + h * h * 0.035; put(px + (gx / n) * lean, h, py + (gy / n) * lean); }
      } else if (r < 0.36 && Math.random() < 0.06) put(px, -0.12 + Math.sin(px * 1.3) * 0.07 + Math.sin(py * 1.9) * 0.07, py);
      else if (r > 0.64 && r < 0.98 && Math.random() < 0.1) put(px, 2.9 + Math.random() * 0.15, py);
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setAttribute('seed', new Float32BufferAttribute(seed, 1));
    cave = new Points(g, dots); cave.frustumCulled = false; scene.add(cave);
    pings.value.forEach((p) => p.set(0, 0, -99, 0)); ghosts.forEach((o) => { o.born = -99; });
  }

  // ---------- echoes of things: a shape made of dots, frozen where the ping found it ----------
  const sample = (g, count) => { const s = new MeshSurfaceSampler(new Mesh(g)).build(), p = new Vector3(), a = []; for (let i = 0; i < count; i++) { s.sample(p); a.push(p.x, p.y, p.z); } const out = new BufferGeometry(); out.setAttribute('position', new Float32BufferAttribute(a, 3)); return out; };
  const model = makeBeast(); model.root.updateMatrixWorld(true);
  const beastDots = []; model.root.traverse((o) => { if (o.isMesh) { const g = sample(o.geometry, o.parent === model.root ? 420 : 1500); g.applyMatrix4(o.matrixWorld); beastDots.push(...g.attributes.position.array); } });
  const beastShape = new BufferGeometry(); beastShape.setAttribute('position', new Float32BufferAttribute(beastDots, 3));
  const bellShape = sample(makeBell(), 2600);
  const ghost = (shape, colour) => {
    const m = new ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, uniforms: { k: { value: 0 }, size, time, tint: { value: new Color(colour) } },
      vertexShader: 'uniform float k, size, time; varying float b; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 4375.5); } void main(){ vec3 p = position; float r = h(p); p += (1. - k) * (1. - k) * .8 * vec3(r - .5, .6 * r, fract(r * 7.) - .5); b = .45 + .55 * fract(r * 13.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = size * .95 / -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: 'uniform float k; uniform vec3 tint; varying float b; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(tint, vec3(1.), smoothstep(.85, 1., k) * .7), k * b * smoothstep(.5, .1, d)); }',
    });
    const o = new Points(shape, m); o.frustumCulled = false; o.visible = false; scene.add(o); return { o, m, born: -99 };
  };
  const ghosts = [...Array.from({ length: 8 }, () => ghost(beastShape, '#ff4326')), ghost(bellShape, '#3dff9a')];
  let turn = 0;
  function echo(kind, x, y, facing) {
    const e = kind === 'exit' ? ghosts[8] : ghosts[turn++ % 8];
    e.o.position.set(x, kind === 'exit' ? 0 : 0.7, y); e.o.rotation.y = -facing; e.born = time.value;
  }

  function ping(x, y, hits) {
    pings.value[next].set(x, y, time.value, 0);
    for (let i = 0; i < RAYS; i++) data[next * RAYS + i] = hits[i];
    shade.needsUpdate = true; rings[next].at = time.value; rings[next].o.position.set(x, 0.05, y); next = (next + 1) % PINGS;
  }
  const rings = Array.from({ length: PINGS }, () => { const o = new Mesh(new RingGeometry(0.985, 1, 96).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#7ef0ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, depthTest: false })); o.visible = false; scene.add(o); return { o, at: -99 }; });

  // ---------- the diver and what lives here ----------
  const diver = makeDiver(), lamp = new PointLight('#fff0dc', 7, 5, 1.6); diver.root.position.y = 0.8; scene.add(diver.root, lamp, new HemisphereLight('#8fd8ff', '#05202c', 0.9));
  const beasts = Array.from({ length: 5 }, () => { const b = makeBeast(), light = new PointLight('#9ff0ff', 0, 4, 1.5), glow = new Mesh(b.lure, new MeshBasicMaterial({ color: '#d8fbff' })); b.root.add(glow, light); light.position.set(0.95, 0.95, 0); b.root.visible = false; scene.add(b.root); return { ...b, light, glow, facing: 0 }; });

  // Specks drifting in the water near you
  const specks = new BufferGeometry(), drift = []; for (let i = 0; i < 420; i++) drift.push(Math.random() * 22, Math.random() * 3.4, Math.random() * 22);
  specks.setAttribute('position', new Float32BufferAttribute(drift, 3));
  const dust = new Points(specks, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { time, size, me: { value: new Vector3() } },
    vertexShader: 'uniform float time, size; uniform vec3 me; varying float a; void main(){ vec3 p = position; p.y += sin(time * .3 + p.x * 4.) * .3; p.xz += vec2(time * .12, sin(time * .2 + p.z)); p.xz = mod(p.xz - me.xz + 11., 22.) - 11. + me.xz; a = smoothstep(7., 1., distance(p.xz, me.xz)); vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = size * .5 / -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(.5, .85, .95, a * .42 * smoothstep(.5, .1, length(gl_PointCoord - .5))); }',
  })); dust.frustumCulled = false; scene.add(dust);

  const bubbles = Array.from({ length: 16 }, (_, i) => { const b = new Mesh(new RingGeometry(0.035, 0.05, 12), new MeshBasicMaterial({ color: '#c8f6ff', transparent: true, depthWrite: false })); b.life = -i * 0.22; scene.add(b); return b; });

  let wide = 1; const cam = { x: 0, z: 0, up: 13, back: 9 };
  function resize(w, h) { renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false); wide = w / h; camera.aspect = wide; camera.updateProjectionMatrix(); size.value = h * 0.085; }

  function draw(s, dt) {
    time.value += dt; const t = time.value, me = s.me, moving = Math.min(1, Math.hypot(s.vx, s.vy) / 4);
    // Diver
    diver.root.position.set(me.x, 0.8 + Math.sin(t * 1.3) * 0.05, me.y);
    let spin = (-me.a - diver.root.rotation.y) % (Math.PI * 2); if (spin > Math.PI) spin -= Math.PI * 2; if (spin < -Math.PI) spin += Math.PI * 2;
    diver.root.rotation.y += spin * (1 - Math.exp(-9 * dt)); diver.root.rotation.x = spin * -0.35; diver.root.scale.setScalar(1.25);
    diver.legs.forEach((l, i) => { const a = Math.sin(t * (3 + moving * 7) + i * Math.PI) * (0.16 + moving * 0.42); l.hip.rotation.z = a; l.knee.rotation.z = a * 0.7 - 0.12; });
    diver.tail.rotation.y = Math.sin(t * (1.6 + moving * 4)) * (0.22 + moving * 0.2) - spin * 0.5; diver.tip.rotation.y = Math.sin(t * (1.6 + moving * 4) - 0.9) * (0.3 + moving * 0.22) - spin * 0.4; diver.tail.rotation.z = -0.08;
    diver.arms.forEach((a, i) => { a.rotation.y = (i ? 1 : -1) * (0.15 + Math.sin(t * 1.4) * 0.08) * (1 - moving); });
    lamp.position.set(me.x, 2.3, me.y + 0.6); dust.material.uniforms.me.value.set(me.x, 0, me.y);

    // Creatures stay in the dark until they are nearly on you, when the light they fish with gives them away
    beasts.forEach((b, i) => {
      const o = s.beasts[i]; b.root.visible = false; if (!o) { b.light.intensity = 0; return; }
      const d = Math.hypot(o.x - me.x, o.y - me.y), bite = s.mode === 'over' && s.biter === o, near = bite ? 1 : Math.max(0, 1 - d / 4.2) * (o.seen ? 1 : 0);
      b.light.intensity = near * 6; if (near <= 0) return;
      b.root.visible = true; let w = (-o.facing - b.root.rotation.y) % (Math.PI * 2); if (w > Math.PI) w -= Math.PI * 2; if (w < -Math.PI) w += Math.PI * 2; b.root.rotation.y += w * (1 - Math.exp(-7 * dt));
      b.root.position.set(o.x, 0.7 + Math.sin(t * 2 + i) * 0.08, o.y); b.root.scale.setScalar(bite ? ease(b.root.scale.x, 1.9, 6, dt) : 1); b.jaw.rotation.z = bite ? -0.25 - Math.abs(Math.sin(t * 9)) * 0.55 : -0.12 - near * 0.4; b.tail.rotation.y = Math.sin(t * 9) * 0.5;
    });
    ghosts.forEach((e, i) => { const age = t - e.born, k = Math.max(0, 1 - age / (fade * (i === 8 ? 1.5 : 1))); e.o.visible = k > 0; e.m.uniforms.k.value = k; });
    rings.forEach((r) => { const age = t - r.at, d = age * speed; r.o.visible = d < reach; r.o.scale.setScalar(Math.max(0.01, d)); r.o.material.opacity = 0.5 * (1 - d / reach); });
    bubbles.forEach((b) => { b.life += dt; if (b.life > 2.6) { b.life = -Math.random() * 1.6; } if (b.life < 0 && b.life > -dt) b.start = [me.x + Math.cos(me.a) * 0.6, me.y + Math.sin(me.a) * 0.6]; b.visible = b.life > 0 && Boolean(b.start); if (b.visible) { b.position.set(b.start[0] + Math.sin(b.life * 5 + b.start[1]) * 0.12, 1 + b.life * 1.5, b.start[1]); b.scale.setScalar(1 + b.life * 0.7); b.material.opacity = 0.5 * (1 - b.life / 2.6); b.quaternion.copy(camera.quaternion); } });

    const tall = wide < 0.9, close = s.mode === 'title' ? 0.42 : s.mode === 'over' && s.biter ? 0.5 : 1;
    cam.up = ease(cam.up, (tall ? 17.5 : 13.2) * close, 2.4, dt); cam.back = ease(cam.back, (tall ? 9 : 9.4) * close, 2.4, dt); cam.x = s.cut ? me.x : ease(cam.x, me.x + s.vx * 0.22, 5, dt); cam.z = s.cut ? me.y : ease(cam.z, me.y + s.vy * 0.22, 5, dt); s.cut = false;
    camera.position.set(cam.x, cam.up, cam.z + cam.back); camera.lookAt(cam.x, 0.6, cam.z - (s.mode === 'title' ? 1.2 : 0)); renderer.render(scene, camera);
  }
  return { draw, resize, setCave, ping, echo, RAYS };
}
