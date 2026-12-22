// Ping: see by sonar, get heard by it too. Distances are in cave cells.
import { COLS, ROWS, distances, makeCave } from './cave.js';

const TUNE = {
  swim: 4.6, // cells per second
  pingSpeed: 15, pingReach: 15, fade: 3.4, rest: 0.55,
  hearing: 22, // swimming distance at which a creature hears a ping
  hunt: (level) => Math.min(4.2, 2.5 + level * 0.22), drift: 0.9,
  creatures: (level) => Math.min(5, 1 + Math.floor(level / 2)),
  touch: 0.75, view: 26,
};

const $ = (id) => document.getElementById(id);
const canvas = $('stage'), g = canvas.getContext('2d');
const s = { mode: 'title', level: 1, t: 0, me: { x: 0, y: 0, a: 0 }, vx: 0, vy: 0, pings: [], echoes: [], beasts: [], bubbles: [], rest: 0, pingsUsed: 0 };

let W, H, cell, dpr;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  cell = Math.max(W, H) / TUNE.view; if (Math.min(W, H) / cell < 13) cell = Math.min(W, H) / 13;
}
addEventListener('resize', resize); resize();

const wall = (x, y) => s.cave.map[Math.floor(y)]?.[Math.floor(x)] !== 0;
const clear = (x, y, r) => !wall(x - r, y - r) && !wall(x + r, y - r) && !wall(x - r, y + r) && !wall(x + r, y + r);

function dive(level) {
  s.level = level; s.cave = makeCave();
  s.me = { x: s.cave.start[0] + 0.5, y: s.cave.start[1] + 0.5, a: 0 };
  s.exit = { x: s.cave.exit[0] + 0.5, y: s.cave.exit[1] + 0.5 };
  s.pings = []; s.echoes = []; s.rest = 0; s.pingsUsed = 0; s.vx = s.vy = 0;
  const from = distances(s.cave.map, s.cave.start);
  const far = s.cave.spots.filter(([x, y]) => from[y][x] > 16);
  s.beasts = Array.from({ length: TUNE.creatures(level) }, () => {
    const [x, y] = far[Math.floor(Math.random() * far.length)] ?? s.cave.exit;
    return { x: x + 0.5, y: y + 0.5, path: null, wander: Math.random() * 7, calm: 0 };
  });
  $('depth').textContent = `Cave ${level}`;
}

// ---------- sound ----------
let audio = null, muted = false;
function tone(from, to, length, volume, type = 'sine') {
  if (muted || !audio) return;
  const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  v.gain.setValueAtTime(volume, t); v.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(v).connect(audio.destination); o.start(t); o.stop(t + length);
}
$('sound').addEventListener('click', () => { muted = !muted; $('sound').textContent = muted ? 'Sound off' : 'Sound on'; });

let sayTimer;
function say(text) { const n = $('say'); n.textContent = text; n.classList.add('on'); clearTimeout(sayTimer); sayTimer = setTimeout(() => n.classList.remove('on'), 2200); }

// ---------- the ping ----------
function ping() {
  if (s.mode !== 'play' || s.rest > 0) return;
  s.rest = TUNE.rest; s.pingsUsed++;
  const { x, y } = s.me, p = { x, y, r: 0, found: new Set() };
  s.pings.push(p);
  tone(1250, 900, 0.9, 0.12); setTimeout(() => tone(1150, 850, 0.7, 0.03), 380);
  // Cast rays now, and show each wall when the ring gets to it
  for (let i = 0; i < 420; i++) {
    const a = (i / 420) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
    for (let d = 0.1; d < TUNE.pingReach; d += 0.07) {
      if (wall(x + dx * d, y + dy * d)) { s.echoes.push({ x: x + dx * d, y: y + dy * d, at: s.t + d / TUNE.pingSpeed, power: 1 - d / TUNE.pingReach, kind: 'wall' }); break; }
    }
  }
  const heard = distances(s.cave.map, [Math.floor(x), Math.floor(y)]);
  let woke = false;
  for (const b of s.beasts) {
    const d = heard[Math.floor(b.y)][Math.floor(b.x)];
    if (d >= 0 && d < TUNE.hearing) { b.path = heard; b.calm = 0; b.goal = { x, y }; woke = true; }
  }
  if (woke) { say('Something heard that.'); setTimeout(() => tone(70, 42, 1.1, 0.16, 'sawtooth'), 500); }
}

function sees(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay);
  for (let i = 0.2; i < d; i += 0.2) if (wall(ax + ((bx - ax) * i) / d, ay + ((by - ay) * i) / d)) return false;
  return true;
}

function moveBeast(b, dt) {
  let dx, dy, speed;
  if (b.path) {
    // Follow the sound downhill, back to where the ping was sent from
    const cx = Math.floor(b.x), cy = Math.floor(b.y), here = b.path[cy][cx];
    let next = [cx, cy], low = here;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = b.path[cy + oy]?.[cx + ox]; if (d >= 0 && d < low) { low = d; next = [cx + ox, cy + oy]; } }
    const tx = here === 0 ? b.goal.x : next[0] + 0.5, ty = here === 0 ? b.goal.y : next[1] + 0.5;
    dx = tx - b.x; dy = ty - b.y; speed = TUNE.hunt(s.level);
    if (here === 0 && Math.hypot(dx, dy) < 0.15) { b.calm += dt; dx = dy = 0; if (b.calm > 2) b.path = null; }
  } else {
    b.wander += (Math.random() - 0.5) * dt * 5; dx = Math.cos(b.wander); dy = Math.sin(b.wander); speed = TUNE.drift;
  }
  const len = Math.hypot(dx, dy) || 1, step = Math.min(speed * dt, b.path ? len : 9);
  const nx = b.x + (dx / len) * step, ny = b.y + (dy / len) * step;
  if (!wall(nx, ny)) { b.x = nx; b.y = ny; } else b.wander += 2;
}

function finish(title, text, label, next) {
  s.mode = 'over'; s.next = next;
  $('title').textContent = title; $('text').textContent = text; $('go').textContent = label;
  setTimeout(() => { $('panel').hidden = false; $('go').focus({ preventScroll: true }); }, 600);
}

function step(dt) {
  s.t += dt; s.rest = Math.max(0, s.rest - dt);
  for (const p of s.pings) {
    p.r += TUNE.pingSpeed * dt;
    for (const [i, o] of [...s.beasts, s.exit].entries()) {
      if (p.found.has(i) || Math.hypot(o.x - p.x, o.y - p.y) > p.r) continue;
      p.found.add(i);
      if (sees(p.x, p.y, o.x, o.y)) s.echoes.push({ x: o.x, y: o.y, at: s.t, power: 1, kind: o === s.exit ? 'exit' : 'beast' });
    }
  }
  s.pings = s.pings.filter((p) => p.r < TUNE.pingReach);
  s.echoes = s.echoes.filter((e) => s.t - e.at < TUNE.fade);
  if (s.mode !== 'play') return;

  const want = steer();
  s.vx += (want.x * TUNE.swim - s.vx) * Math.min(1, dt * 5); s.vy += (want.y * TUNE.swim - s.vy) * Math.min(1, dt * 5);
  const nx = s.me.x + s.vx * dt, ny = s.me.y + s.vy * dt, r = 0.3;
  if (clear(nx, s.me.y, r)) s.me.x = nx; else s.vx = 0;
  if (clear(s.me.x, ny, r)) s.me.y = ny; else s.vy = 0;
  if (want.x || want.y) s.me.a = Math.atan2(want.y, want.x);

  for (const b of s.beasts) {
    moveBeast(b, dt);
    if (Math.hypot(b.x - s.me.x, b.y - s.me.y) < TUNE.touch) {
      tone(160, 30, 1.2, 0.3, 'sawtooth');
      s.echoes.push({ x: b.x, y: b.y, at: s.t, power: 1, kind: 'beast' });
      return finish('It found you', s.level === 1 ? 'Try pinging, then swimming away from where you pinged.' : `You made it to cave ${s.level}.`, 'Dive again', 1);
    }
  }
  if (Math.hypot(s.exit.x - s.me.x, s.exit.y - s.me.y) < 1) {
    tone(520, 1040, 0.5, 0.1);
    finish('Way out found', `${s.pingsUsed} ${s.pingsUsed === 1 ? 'ping' : 'pings'}. The next cave has hungrier company.`, `Dive to cave ${s.level + 1}`, s.level + 1);
  }
}

// ---------- drawing ----------
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#02090d'; g.fillRect(0, 0, W, H);
  if (!s.cave) return;
  const sx = (x) => W / 2 + (x - s.me.x) * cell, sy = (y) => H / 2 + (y - s.me.y) * cell;
  g.globalCompositeOperation = 'lighter';
  for (const e of s.echoes) {
    const age = s.t - e.at; if (age < 0) continue;
    const k = (1 - age / TUNE.fade) ** 1.6, x = sx(e.x), y = sy(e.y);
    if (e.kind === 'wall') { g.fillStyle = `rgba(70, 215, 240, ${k * (0.3 + e.power * 0.7)})`; const r = cell * 0.1; g.fillRect(x - r, y - r, r * 2, r * 2); continue; }
    const colour = e.kind === 'exit' ? '90, 255, 160' : '255, 84, 60', r = cell * (e.kind === 'exit' ? 1.5 : 1.1);
    const glow = g.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(${colour}, ${k})`); glow.addColorStop(0.35, `rgba(${colour}, ${k * 0.4})`); glow.addColorStop(1, `rgba(${colour}, 0)`);
    g.fillStyle = glow; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (const p of s.pings) {
    g.strokeStyle = `rgba(126, 240, 255, ${0.4 * (1 - p.r / TUNE.pingReach)})`; g.lineWidth = 2;
    g.beginPath(); g.arc(sx(p.x), sy(p.y), p.r * cell, 0, 7); g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  // A faint feel for what is right beside you
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    for (let d = 0.3; d < 1.5; d += 0.1) { const x = s.me.x + Math.cos(a) * d, y = s.me.y + Math.sin(a) * d; if (wall(x, y)) { g.fillStyle = `rgba(120, 190, 205, ${0.5 * (1.6 - d)})`; g.fillRect(sx(x) - 1.5, sy(y) - 1.5, 3, 3); break; } }
  }
  g.save(); g.translate(W / 2, H / 2); g.rotate(s.me.a);
  const kick = Math.sin(s.t * 9) * Math.min(1, Math.hypot(s.vx, s.vy) / 3) * 0.12, u = cell * 0.62;
  g.fillStyle = '#e8fbff';
  g.beginPath(); g.ellipse(0, 0, u * 0.52, u * 0.2, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(u * 0.6, 0, u * 0.2, 0, 7); g.fill();
  g.strokeStyle = '#e8fbff'; g.lineWidth = u * 0.12; g.lineCap = 'round';
  for (const side of [1, -1]) { g.beginPath(); g.moveTo(-u * 0.4, side * u * 0.08); g.lineTo(-u * 1.05, side * u * (0.14 + kick * side)); g.stroke(); }
  g.restore();
}

// ---------- input: tap to ping, hold to swim ----------
const keys = new Set(), DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
let press = null;
function steer() {
  let x = 0, y = 0;
  for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; }
  if (press && (press.moved || performance.now() - press.at > 170)) { x = press.x - W / 2; y = press.y - H / 2; if (Math.hypot(x, y) < cell * 0.5) x = y = 0; }
  const len = Math.hypot(x, y); return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, at: performance.now(), moved: false }; });
addEventListener('pointermove', (e) => { if (press) { press.x = e.clientX; press.y = e.clientY; if (Math.hypot(e.clientX - press.sx, e.clientY - press.sy) > 14) press.moved = true; } });
addEventListener('pointerup', () => { if (press && !press.moved && performance.now() - press.at <= 170) ping(); press = null; });
addEventListener('pointercancel', () => { press = null; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (s.mode !== 'play') return; if (DIR[e.code]) { keys.add(e.code); e.preventDefault(); } if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) ping(); } });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); press = null; });

$('go').addEventListener('click', () => {
  audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
  dive(s.next ?? 1); keys.clear(); press = null; $('panel').hidden = true; s.mode = 'play';
  setTimeout(ping, 350);
});

let last = 0;
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; step(dt); draw(); requestAnimationFrame(frame); }
dive(1); requestAnimationFrame(frame);
window.__game = s;
window.__ping = ping;
