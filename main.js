// Opt-in. Only the player's initials, score and pseudonymous device key are submitted.
function arcade(game){
 const daily=game==='before-or-after',host=document.createElement('div')
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>
 :host{position:fixed;bottom:max(12px,env(safe-area-inset-bottom));right:12px;z-index:9999;font:15px system-ui;color:#fff}button,input{font:600 15px system-ui;border:1px solid #ffffff33;border-radius:14px;background:#142237;color:white;padding:10px 13px;cursor:pointer}dialog{font:15px system-ui;background:#101c30;color:white;max-width:85vw;width:320px;border:1px solid #425670;border-radius:20px;padding:19px}dialog::backdrop{background:#050f20aa}h2{margin:6px 0 16px}#close{float:right}button[aria-pressed=true],#send{background:#a2f4de;color:#102235}input{width:54px;text-transform:uppercase}form{margin:14px 0}ol{padding:0;list-style:none;max-height:36vh;overflow:auto}li{padding:7px;border-bottom:1px solid #ffffff1a;font:16px monospace;white-space:pre}b{float:right}.you{color:#a2f4de}small{color:#bbcfdf;display:block;margin-top:6px}#open{box-shadow:0 3px 12px #0003}#open[hidden]{display:none}</style>
 <button id="open">🏆 Scores</button><dialog><button id="close" aria-label="Close">×</button><h2>High scores</h2><button id="a">${daily?'Today':'All time'}</button> <button id="b">${daily?'Best streak':'This week'}</button>
 <form hidden><p id="result"></p><input aria-label="Three initials" required pattern="[A-Za-z]{3}" maxlength="3" placeholder="FOX"> <button id="send">Post score</button><small>Your initials and score will be public.</small></form><p id="msg" role="status"></p><ol></ol><div id="mine"></div></dialog>`
 const q=s=>root.querySelector(s),dialog=q('dialog'),btn=q('#open'),form=q('form')
 let key=crypto.randomUUID(),period='',last,version=0
 try{key=localStorage.arcadeKey||key;localStorage.arcadeKey=key;q('input').value=localStorage.arcadeName||''}catch{}
 let ticket,preparing
 const day=()=>Math.floor(Date.now()/864e5)
 const url='https://afox-arcade-scores.afoxx.chatgpt.site/'+game
 async function begin(){
  if(preparing)return preparing
  btn.hidden=true;last=null;ticket=null;form.hidden=true;btn.textContent='🏆 Scores'
  preparing=(async()=>{
   try{
    const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,action:'begin'}),signal:AbortSignal.timeout(3500)})
    if(res.ok){ticket=await res.json();return ticket.seed}
   }catch{}
   return Math.floor(Math.random()*4294967296)
  })()
  const seed=await preparing;preparing=null;return seed
 }
 async function load(post=false){
  const id=++version
  q('#msg').textContent='Loading…';q('ol').replaceChildren();q('#mine').textContent=''
  q('#a').setAttribute('aria-pressed',!period);q('#b').setAttribute('aria-pressed',!!period)
  try{
   let initials=q('input').value.toUpperCase()
   const res=await fetch('https://afox-arcade-scores.afoxx.chatgpt.site/'+game+'?period='+period+'&day='+(last?.day||day()),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(post?{key,initials,action:'finish',id:ticket.id,moves:last.moves}:{key}),signal:AbortSignal.timeout(8000)})
   if(!res.ok)throw Error(res.status)
   let {top,me}=await res.json()
   if(id!==version)return
   if(post){form.hidden=true;try{localStorage.arcadeName=initials}catch{}}
   q('#msg').textContent=top.length?(post?'Score saved.':''):'No scores yet.'
   let rank=0
   top.forEach((x,i)=>{if(!i||x.points!==top[i-1].points)rank=i+1
    const li=document.createElement('li'),b=document.createElement('b');li.textContent=String(rank).padStart(2,'0')+'   '+x.initials+(x.mine?'  You':'');b.textContent=x.points;li.append(b);if(x.mine)li.className='you';q('ol').append(li)})
   if(me)q('#mine').textContent='Your best · #'+me.rank+' · '+me.points
  }catch(e){if(id===version)q('#msg').textContent=e.message==='429'?'Try again in a minute.':['409','422'].includes(e.message)?'Could not verify this run, or already posted.':'Scores unavailable. You can still play.'}
 }
 btn.onclick=()=>{dialog.showModal();load()};q('#close').onclick=()=>dialog.close()
 q('#a').onclick=()=>{period='';load()};q('#b').onclick=()=>{period=daily?'streak':'week';load()}
 form.onsubmit=async e=>{e.preventDefault();q('#send').disabled=true;await load(true);q('#send').disabled=false}

 return {begin,hide(){btn.hidden=true;dialog.close()},show(){btn.hidden=false;form.hidden=true;btn.textContent='🏆 Scores'},async end(points,moves){
  if(preparing)await preparing
  last={moves:moves.slice()};form.hidden=!ticket;btn.hidden=false;btn.textContent=ticket?'🏆 Post '+points+' · Scores':'🏆 Scores';q('#result').textContent='Your score · '+points;period=''
 }}
}
function randomSource(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}

const board=arcade('ping');let random=Math.random,moves=[],ticks=0,acc=0,busy=false
async function ranked(){busy=true;board.hide();random=randomSource(await board.begin());moves=[];ticks=0;acc=0;busy=false}
// Ping: see by sonar, get heard by it too. The rules live here, the picture is in scene.js. Distances are in cave cells.
import { distances, makeCave, rock } from './cave.js';
import { makeScene } from './scene.js';
import * as sound from './sound.js';

const TUNE = {
  swim: 4.6, // cells per second
  pingSpeed: 15, pingReach: 15, fade: 4.2, rest: 0.55,
  hearing: 22, // swimming distance at which a creature hears a ping
  hunt: (level) => Math.min(4.2, 2.5 + level * 0.22), drift: 0.9,
  creatures: (level) => Math.min(5, 1 + Math.floor(level / 2)),
  touch: 0.85,
};

const $ = (id) => document.getElementById(id), canvas = $('stage');
const best = { get: () => { try { return Number(localStorage.getItem('ping-best')) || 0; } catch { return 0; } }, set: (v) => { try { localStorage.setItem('ping-best', v); } catch { /* private mode */ } } };
// mode: title, play, over
const s = { mode: 'title', level: 1, t: 0, me: { x: 0, y: 0, a: 0 }, vx: 0, vy: 0, pings: [], beasts: [], rest: 0, pingsUsed: 0, pulse: 0 };

let world;
try { world = makeScene(canvas, { reach: TUNE.pingReach, speed: TUNE.pingSpeed, fade: TUNE.fade }); } catch (e) { console.error(e); $('text').textContent = 'This game needs 3D graphics, and this browser has them switched off.'; $('go').hidden = true; }
const resize = () => world?.resize(innerWidth, innerHeight);
addEventListener('resize', resize); resize();

const wall = (x, y) => rock(s.cave.map, x, y) > 0.5;
const clear = (x, y, r) => [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]].every(([dx, dy]) => !wall(x + dx, y + dy));
const side = (x) => (x - s.me.x) / 9; // for stereo

function dive(level) {
  s.level = level; s.cave = makeCave(random); s.biter = null; s.cut = true;
  s.me = { x: s.cave.start[0] + 0.5, y: s.cave.start[1] + 0.5, a: 0.3 };
  s.exit = { x: s.cave.exit[0] + 0.5, y: s.cave.exit[1] + 0.5 };
  s.pings = []; s.rest = 0; s.pingsUsed = 0; s.vx = s.vy = 0;
  const from = distances(s.cave.map, s.cave.start), far = s.cave.spots.filter(([x, y]) => from[y][x] > 16);
  s.beasts = Array.from({ length: TUNE.creatures(level) }, () => {
    const [x, y] = far[Math.floor(random() * far.length)] ?? s.cave.exit;
    return { x: x + 0.5, y: y + 0.5, path: null, wander: random() * 7, calm: 0, facing: 0, seen: false };
  });
  world?.setCave(s.cave.map); $('depth').textContent = `Cave ${level}`;
}

let sayTimer;
function say(text) { const n = $('say'); n.textContent = text; n.classList.add('on'); clearTimeout(sayTimer); sayTimer = setTimeout(() => n.classList.remove('on'), 2200); }

// ---------- the ping ----------
function send(x, y) {
  // Feel out how far it gets in every direction, so rock hides what is behind it
  const n = world?.RAYS ?? 512, hits = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let d = 0.1;
    while (d < TUNE.pingReach && !wall(x + dx * d, y + dy * d)) d += 0.08;
    hits[i] = d;
  }
  world?.ping(x, y, hits);
}

function ping() {
  if (s.mode !== 'play' || s.rest > 0) return;
  moves.push([ticks,'p']);s.rest = TUNE.rest; s.pingsUsed++;
  const { x, y } = s.me; s.pings.push({ x, y, r: 0, found: new Set() }); send(x, y); sound.ping();
  const heard = distances(s.cave.map, [Math.floor(x), Math.floor(y)]);
  let woke = null, close = Infinity;
  for (const b of s.beasts) {
    const d = heard[Math.floor(b.y)][Math.floor(b.x)];
    if (d >= 0 && d < TUNE.hearing) { b.path = heard; b.calm = 0; b.goal = { x, y }; b.seen = true; if (d < close) { close = d; woke = b; } }
  }
  if (woke) { say('Something heard that.'); sound.growl(side(woke.x), 1 - close / TUNE.hearing); }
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
    b.wander += (random() - 0.5) * dt * 5; dx = Math.cos(b.wander); dy = Math.sin(b.wander); speed = TUNE.drift;
  }
  const len = Math.hypot(dx, dy) || 1, step = Math.min(speed * dt, b.path ? len : 9);
  if (dx || dy) b.facing = Math.atan2(dy, dx);
  const nx = b.x + (dx / len) * step, ny = b.y + (dy / len) * step;
  if (!wall(nx, ny)) { b.x = nx; b.y = ny; } else b.wander += 2;
}

function finish(title, text, label, next) {
  if(next===1)board.end(s.level,moves);s.mode = 'over'; s.next = next;
  $('title').textContent = title; $('text').textContent = text; $('go').textContent = label;
  setTimeout(() => { $('panel').hidden = false; $('go').focus({ preventScroll: true }); }, s.biter ? 1300 : 700);
}

function step(dt) {
  s.t += dt; s.rest = Math.max(0, s.rest - dt);
  for (const p of s.pings) {
    p.r += TUNE.pingSpeed * dt;
    for (const [i, o] of [...s.beasts, s.exit].entries()) {
      if (p.found.has(i) || Math.hypot(o.x - p.x, o.y - p.y) > p.r) continue;
      p.found.add(i);
      if (!sees(p.x, p.y, o.x, o.y)) continue;
      world?.echo(o === s.exit ? 'exit' : 'beast', o.x, o.y, o.facing ?? 0.6); if (o === s.exit) sound.found(side(o.x), 0); else o.seen = true;
    }
  }
  s.pings = s.pings.filter((p) => p.r < TUNE.pingReach);
  if (s.mode === 'title') { s.idle = (s.idle ?? 1) - dt; if (s.idle < 0) { s.idle = 4.4; send(s.me.x, s.me.y); } return; }
  if (s.mode !== 'play') { s.vx *= 1 - Math.min(1, dt * 4); s.vy *= 1 - Math.min(1, dt * 4); return; }

  const want=steer(), ix=Math.round(want.x*100),iy=Math.round(want.y*100)
  if(moves.at(-1)?.[1]!==ix||moves.at(-1)?.[2]!==iy)moves.push([ticks,ix,iy])
  want.x=ix/100;want.y=iy/100;
  s.vx += (want.x * TUNE.swim - s.vx) * Math.min(1, dt * 5); s.vy += (want.y * TUNE.swim - s.vy) * Math.min(1, dt * 5);
  const nx = s.me.x + s.vx * dt, ny = s.me.y + s.vy * dt, r = 0.36;
  if (clear(nx, s.me.y, r)) s.me.x = nx; else s.vx = 0;
  if (clear(s.me.x, ny, r)) s.me.y = ny; else s.vy = 0;
  if (want.x || want.y) s.me.a = Math.atan2(want.y, want.x);

  let nearest = Infinity;
  for (const b of s.beasts) {
    moveBeast(b, dt); const d = Math.hypot(b.x - s.me.x, b.y - s.me.y); nearest = Math.min(nearest, d);
    if (d < TUNE.touch) {
      s.biter = b; b.facing = Math.atan2(s.me.y - b.y, s.me.x - b.x); b.x -= Math.cos(b.facing) * 0.7; b.y -= Math.sin(b.facing) * 0.7; sound.bite(); send(s.me.x, s.me.y);
      return finish('It found you', s.level === 1 ? 'Try pinging, then swimming away from where you pinged.' : `You made it to cave ${s.level}. Your best is cave ${Math.max(best.get(), s.level)}.`, 'Dive again', 1);
    }
  }
  // Your heart gives away how close it is, even in the dark
  s.pulse -= dt; if (nearest < 9 && s.pulse < 0) { const near = 1 - nearest / 9; sound.heart(near); s.pulse = 1.15 - near * 0.65; }
  $('dread').style.opacity = nearest < 7 ? (1 - nearest / 7) * 0.9 : 0;

  if (Math.hypot(s.exit.x - s.me.x, s.exit.y - s.me.y) < 1.1) {
    sound.out_(); if (s.level + 1 > best.get()) best.set(s.level + 1); $('dread').style.opacity = 0;
    finish('Way out found', `${s.pingsUsed} ${s.pingsUsed === 1 ? 'ping' : 'pings'}. The next cave has hungrier company.`, `Dive to cave ${s.level + 1}`, s.level + 1);
  }
}

// ---------- input: tap to ping, hold to swim ----------
const keys = new Set(), DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
let press = null;
function steer() {
  let x = 0, y = 0;
  for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; }
  if (press && (press.moved || performance.now() - press.at > 170)) { x = press.x - innerWidth / 2; y = (press.y - innerHeight / 2) * 1.2; if (Math.hypot(x, y) < 18) x = y = 0; }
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

$('sound').addEventListener('click', (e) => { sound.mute(!sound.isMuted()); e.currentTarget.textContent = sound.isMuted() ? 'Sound off' : 'Sound on'; e.currentTarget.blur(); });
$('go').addEventListener('click', async () => {
  if(busy)return;sound.wake(); if(!s.next||s.next===1)await ranked();dive(s.next ?? 1); keys.clear(); press = null; $('panel').hidden = true; $('dread').style.opacity = 0; s.mode = 'play';
  setTimeout(ping, 500);
});

let last = 0;
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; acc+=dt;while(acc>=1/30){let play=s.mode==="play";step(1/30);if(play)ticks++;acc-=1/30} world?.draw(s, dt); requestAnimationFrame(frame); }
dive(1); requestAnimationFrame(frame);
window.__game = s; window.__ping = ping;