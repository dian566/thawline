// THAWLINE game flow: 8 ends, 8 stones a side, hammer, sweeping that melts.
// You are EMBER (red). FROST (blue) is the rival skip.
import { W, H, HOUSE, HACK, ENDS, STONES_PER_END, TEAMS, other } from './config.js';
import { Ice } from './ice.js';
import { makeStone, stepStones, settleStone, scoreEnd, shotInfo, speed } from './physics.js';
import { planThrow } from './ai.js';
import { draw } from './render.js';
import * as sfx from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = parseInt(params.get('seed') || '7', 10);
const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const g = {
  state: 'title', stones: [], ice: new Ice(rng),
  end: 1, hammer: 'blue', turn: 'red',
  score: { red: 0, blue: 0 }, left: { red: 8, blue: 8 },
  power: 0.46, curl: 0.55, aimAngle: 0, aimPath: [],
  mouse: { x: HOUSE.x, y: HOUSE.y, down: false, moved: 0 },
  brush: { visible: false, x: 0, y: 0, angle: 0 },
  movingStone: null, shotStone: null, banner: null, message: '',
  wait: 0, paused: false, sweepHeat: 0,
};

function resetMatch() {
  g.score = { red: 0, blue: 0 }; g.end = 1; g.hammer = 'blue';
  g.ice.reset(); startEnd();
}
function startEnd() {
  g.stones = []; g.left = { red: STONES_PER_END, blue: STONES_PER_END };
  g.turn = other(g.hammer); // non-hammer throws first
  g.banner = { title: `END ${g.end}`, sub: `${TEAMS[g.hammer].name} has the hammer 🔨 — last stone` };
  g.wait = 1.5; g.state = 'banner';
  updateMessage();
}
function updateMessage() {
  const info = shotInfo(g.stones, g.turn);
  const shotTxt = info.leader ? `${TEAMS[info.leader].name} lying ${info.count}` : 'house is empty';
  if (g.state === 'aim') g.message = g.turn === 'red'
    ? `Your stone · ${shotTxt} · aim with mouse, click to throw`
    : `FROST is reading the ice… · ${shotTxt}`;
  else if (g.state === 'moving') g.message = g.movingStone?.team === 'red'
    ? 'SWEEP! Hold mouse and scrub ahead of the stone — but every stroke melts the sheet'
    : 'FROST sweeps… watch the cracks spread';
  else if (g.state === 'banner') g.message = g.banner ? g.banner.sub : '';
}

function predictPath() {
  // Simulate the throw on a copy to show where it stops (cracks included).
  const s = makeStone('red', HACK.x, HACK.y);
  const v = 190 + g.power * 380;
  s.vx = Math.cos(g.aimAngle) * v; s.vy = Math.sin(g.aimAngle) * v; s.curl = g.curl;
  const ghosts = g.stones.filter(x => x.live).map(x => ({ ...x }));
  const all = [s, ...ghosts];
  const pts = [];
  for (let i = 0; i < 900; i++) {
    if (!stepStones(all, g.ice, 1 / 60, { active: false }, rng)) break;
    if (i % 7 === 0) pts.push({ x: s.x, y: s.y });
    if (!s.live) break;
  }
  pts.push({ x: s.x, y: s.y });
  g.aimPath = pts;
}

function throwStone(team, angle, v, curl) {
  const s = makeStone(team, HACK.x, HACK.y);
  s.vx = Math.cos(angle) * v; s.vy = Math.sin(angle) * v;
  s.curl = curl; s.thrown = true;
  g.stones.push(s); g.movingStone = s; g.left[team]--;
  g.state = 'moving'; g.sweepHeat = 0;
  updateMessage();
}
function playerThrow() {
  sfx.unlock();
  throwStone('red', g.aimAngle, 190 + g.power * 380, g.curl);
}
function aiThrow() {
  const plan = planThrow(g.stones, g.ice, rng, g.left.blue, g.hammer === 'blue');
  g.aiKind = plan.kind;
  throwStone('blue', plan.angle, plan.speed, plan.curl);
}

function afterStoneStops() {
  settleStone(g.movingStone);
  g.movingStone = null; g.brush.visible = false; sfx.slide(0);
  const info = shotInfo(g.stones, 'red');
  g.shotStone = g.stones.filter(s => s.live)
    .sort((a, b) => Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y))[0] || null;
  if (g.left.red === 0 && g.left.blue === 0) return endScoring();
  g.turn = other(g.turn);
  // Whoever still has stones throws; normally they alternate.
  if (g.left[g.turn] === 0) g.turn = other(g.turn);
  g.state = 'aim'; g.wait = g.turn === 'blue' ? 0.9 : 0;
  updateMessage();
}
function endScoring() {
  const r = scoreEnd(g.stones);
  if (r.team) {
    g.score[r.team] += r.points;
    g.hammer = other(r.team); // scored team gives up hammer... loser of end gets it
    g.banner = { title: `${TEAMS[r.team].name} +${r.points}`, sub: `End ${g.end}: ${TEAMS[r.team].name} scores ${r.points} · hammer to ${TEAMS[g.hammer].name}` };
    sfx.chime(r.team === 'red');
  } else {
    g.banner = { title: 'BLANK END', sub: `Nobody scores — hammer stays with ${TEAMS[g.hammer].name}` };
  }
  g.state = 'banner'; g.wait = 2.6; g.end++;
  updateMessage();
  if (g.end > ENDS) { g.pendingOver = true; }
}

// ---- staged scenes for screenshots (?shot=1|2|3): real game state, frozen mid-drama
function stageShot(n) {
  g.state = 'aim'; g.end = n === 3 ? 8 : 3; g.hammer = 'red';
  g.score = n === 3 ? { red: 5, blue: 5 } : { red: 4, blue: 3 };
  g.left = { red: 3, blue: 2 };
  g.ice.reset();
  // A sheet already scarred by two ends of sweeping.
  for (let i = 0; i < 17; i++) g.ice.spawnCrack(430 + rng() * 720, 200 + rng() * 380);
  for (let i = 0; i < 8; i++) g.ice.pools.push({ x: 500 + rng() * 640, y: 220 + rng() * 340, rx: 26 + rng() * 36, ry: 10 + rng() * 15 });
  g.ice.melt = n === 3 ? 71 : 44;
  const put = (team, x, y, spin) => { const s = makeStone(team, x, y); s.spin = spin; s.thrown = true; s.touched = true; g.stones.push(s); return s; };
  put('blue', HOUSE.x + 12, HOUSE.y - 30, 0.6);
  put('red', HOUSE.x - 38, HOUSE.y + 34, 2.1);
  put('blue', HOUSE.x - 84, HOUSE.y - 62, 1.2);
  put('red', HOUSE.x + 66, HOUSE.y + 58, 4.0);
  put('red', HOUSE.x - 196, HOUSE.y - 18, 0.2);   // guard
  put('blue', HOUSE.x - 150, HOUSE.y + 96, 2.8);
  g.shotStone = g.stones[0];
  if (n === 1) {
    // Mid-sweep: red stone sliding for the house, brush steaming ahead of it.
    const s = put('red', 742, 452, 1.4);
    s.vx = 150; s.vy = -26; s.curl = 0.55; s.touched = false;
    g.movingStone = s; g.state = 'moving'; g.turn = 'red';
    g.brush = { visible: true, x: 806, y: 428, angle: -0.16 };
    g.ice.brushTrail = [];
    for (let i = 0; i < 34; i++) {
      const t = i / 33;
      g.ice.brushTrail.push({ x: 520 + t * 286, y: 512 - t * 84 + Math.sin(t * 9) * 17, t: i });
    }
    for (let i = 0; i < 10; i++) g.ice.spawnCrack(560 + i * 26, 500 - i * 8 + (rng() - 0.5) * 30);
    g.message = 'SWEEP! Hold mouse and scrub ahead of the stone — but every stroke melts the sheet';
  } else if (n === 2) {
    g.turn = 'red'; g.power = 0.44; g.curl = 0.62;
    g.aimAngle = Math.atan2(HOUSE.y - 66 - HACK.y, HOUSE.x - 20 - HACK.x);
    predictPath();
    g.message = 'Your stone · FROST lying 1 · aim with mouse, click to throw';
  } else {
    g.turn = 'red'; g.left = { red: 1, blue: 0 };
    g.banner = { title: 'FINAL END — HAMMER IN HAND', sub: 'Tied 5–5. One red stone left. The sheet is 71% melted.', y: 134 };
    g.message = 'Last stone of the match · FROST lying 1 · draw inside the blue or lose';
    g.power = 0.45; g.curl = -0.55;
    g.aimAngle = Math.atan2(HOUSE.y + 58 - HACK.y, HOUSE.x - 10 - HACK.x);
    predictPath();
  }
}

// ---- input
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener('mousemove', e => {
  const p = toGame(e);
  g.mouse.moved += Math.hypot(p.x - g.mouse.x, p.y - g.mouse.y);
  g.mouse.x = p.x; g.mouse.y = p.y;
  if (g.state === 'aim' && g.turn === 'red') {
    g.aimAngle = Math.atan2(p.y - HACK.y, Math.max(60, p.x - HACK.x));
    g.aimAngle = Math.max(-0.30, Math.min(0.30, g.aimAngle));
    predictPath();
  }
});
canvas.addEventListener('mousedown', e => {
  sfx.unlock(); g.mouse.down = true;
  if (g.state === 'title') { resetMatch(); return; }
  if (g.state === 'aim' && g.turn === 'red' && !shot) playerThrow();
});
window.addEventListener('mouseup', () => g.mouse.down = false);
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  if (g.state === 'aim' && g.turn === 'red') { g.power = Math.max(0.05, Math.min(1, g.power - Math.sign(e.deltaY) * 0.03)); predictPath(); }
}, { passive: false });
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (g.state === 'title' && (k === 'enter' || k === ' ')) { sfx.unlock(); resetMatch(); return; }
  if (k === 'r' && (g.state === 'gameover' || e.shiftKey)) { resetMatch(); return; }
  if (k === 'm') { sfx.setMuted(!sfx.isMuted()); g.message = sfx.isMuted() ? 'Sound off (M)' : 'Sound on (M)'; return; }
  if (k === 'p') { g.paused = !g.paused; g.message = g.paused ? 'Paused — P to resume' : ''; if (!g.paused) updateMessage(); return; }
  if (g.state !== 'aim' || g.turn !== 'red') return;
  if (k === 'w' || k === 'arrowup') g.power = Math.min(1, g.power + 0.025);
  else if (k === 's' || k === 'arrowdown') g.power = Math.max(0.05, g.power - 0.025);
  else if (k === 'a' || k === 'arrowleft') g.curl = Math.max(-1, g.curl - 0.18);
  else if (k === 'd' || k === 'arrowright') g.curl = Math.min(1, g.curl + 0.18);
  else if (k === ' ' || k === 'enter') { playerThrow(); return; }
  else return;
  predictPath();
});

// ---- main loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (!g.paused && !shot) update(dt);
  draw(ctx, g, now);
  requestAnimationFrame(frame);
}
function update(dt) {
  if (g.wait > 0) {
    g.wait -= dt;
    if (g.wait <= 0) {
      if (g.state === 'banner') {
        g.banner = null;
        if (g.pendingOver) { g.pendingOver = false; g.state = 'gameover'; sfx.chime(g.score.red > g.score.blue); }
        else if (g.stones.length && g.left.red === 0 && g.left.blue === 0) startEnd();
        else { g.state = 'aim'; updateMessage(); }
      } else if (g.state === 'aim' && g.turn === 'blue') aiThrow();
    }
    if (g.state === 'banner') return;
  }
  if (g.state === 'moving') {
    const s = g.movingStone;
    let sweep = { active: false, x: 0, y: 0 };
    if (s && speed(s) > 8) {
      if (s.team === 'red' && g.mouse.down) {
        // Player sweeps where the mouse scrubs; scrubbing speed = strength.
        const strength = Math.min(1, 0.25 + g.mouse.moved / 260);
        g.brush = { visible: true, x: g.mouse.x, y: g.mouse.y, angle: Math.atan2(s.vy, s.vx) };
        sweep = { active: true, x: g.mouse.x, y: g.mouse.y };
        g.ice.sweep(g.mouse.x, g.mouse.y, strength);
        if (rng() < 0.3) sfx.crackle();
      } else if (s.team === 'blue') {
        // FROST sweeps its own stone — and melts the sheet doing it.
        const sp = speed(s) || 1;
        const bx = s.x + (s.vx / sp) * 46, by = s.y + (s.vy / sp) * 46 + Math.sin(now() / 90) * 22;
        g.brush = { visible: true, x: bx, y: by, angle: Math.atan2(s.vy, s.vx) };
        sweep = { active: true, x: bx, y: by };
        g.ice.sweep(bx, by, 0.5);
      } else g.brush.visible = false;
      sfx.slide(Math.min(0.14, speed(s) / 2600));
    }
    g.mouse.moved = 0;
    const sub = 3;
    let moving = false;
    for (let i = 0; i < sub; i++) moving = stepStones(g.stones, g.ice, dt / sub, sweep, rng) || moving;
    if (!moving) afterStoneStops();
  }
}
const now = () => performance.now();

if (shot) stageShot(parseInt(shot, 10) || 1);
else g.message = 'Click to play';
requestAnimationFrame(frame);
