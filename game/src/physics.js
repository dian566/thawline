// Stone physics: friction (clean vs cracked ice), curl, collisions, lines.
import { SHEET, HOUSE, HOG_FAR, BACK_LINE, STONE_R, FRICTION, CRACK_FRICTION, CURL_ACCEL } from './config.js';
import { clack } from './audio.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, curl: 0, spin: 0, live: true, thrown: false, touched: false, sink: 0 };
}
export const speed = s => Math.hypot(s.vx, s.vy);

// Advance all stones dt seconds. sweep = {active, x, y} brush position.
// Returns true while anything still moves.
export function stepStones(stones, ice, dt, sweep, rng) {
  let moving = false;
  for (const s of stones) {
    if (!s.live) continue;
    const sp = speed(s);
    if (sp < 2.2) { s.vx = 0; s.vy = 0; continue; }
    moving = true;
    const ux = s.vx / sp, uy = s.vy / sp;
    const dmg = ice.damageAt(s.x, s.y);
    let decel = FRICTION + dmg * CRACK_FRICTION;
    // Sweeping just ahead of the stone polishes the ice: less friction,
    // straighter line — and the brush melts the sheet (handled by caller).
    let swept = false;
    if (sweep.active) {
      const bx = s.x + ux * 34, by = s.y + uy * 34;
      if (Math.hypot(sweep.x - bx, sweep.y - by) < 78) swept = true;
    }
    if (swept) decel *= 0.42;
    // Curl: lateral acceleration, stronger as the stone slows.
    const curlAcc = s.curl * CURL_ACCEL * Math.min(1.6, 190 / Math.max(60, sp)) * (swept ? 0.45 : 1);
    s.vx += -uy * curlAcc * dt;
    s.vy += ux * curlAcc * dt;
    // Cracked ice shudders the stone sideways.
    if (dmg > 0.45 && sp > 40) {
      const j = (rng() - 0.5) * dmg * 46 * dt;
      s.vx += -uy * j; s.vy += ux * j;
    }
    const nsp = Math.max(0, sp - decel * dt);
    const csp = speed(s) || 1;
    s.vx = (s.vx / csp) * nsp; s.vy = (s.vy / csp) * nsp;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.spin += s.curl * dt * 1.6;
    // Out of bounds: sides and back line remove the stone.
    if (s.y < SHEET.y + STONE_R || s.y > SHEET.y + SHEET.h - STONE_R || s.x > BACK_LINE + STONE_R) {
      s.live = false; s.vx = s.vy = 0;
    }
  }
  // Collisions: equal-mass elastic with a little energy loss.
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (!a.live || !b.live) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = STONE_R * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap;
    b.x += nx * overlap; b.y += ny * overlap;
    const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (p > 0) {
      const rest = 0.94;
      a.vx -= p * rest * nx; a.vy -= p * rest * ny;
      b.vx += p * rest * nx; b.vy += p * rest * ny;
      a.touched = b.touched = true;
      if (p > 26) clack(Math.min(1, p / 260));
      moving = true;
    }
  }
  return moving;
}

// After everything stops: hog-line removal for the just-thrown stone.
export function settleStone(s) {
  if (s && s.live && s.thrown && !s.touched && s.x < HOG_FAR) s.live = false;
}

// Curling scoring: only the team with the stone nearest the button scores,
// one point per stone nearer than the opponent's best.
export function scoreEnd(stones) {
  const inHouse = stones.filter(s => s.live && Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= HOUSE.r12 + STONE_R)
    .map(s => ({ team: s.team, d: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
    .sort((a, b) => a.d - b.d);
  if (!inHouse.length) return { team: null, points: 0 };
  const winner = inHouse[0].team;
  const oppBest = inHouse.find(s => s.team !== winner);
  const limit = oppBest ? oppBest.d : Infinity;
  return { team: winner, points: inHouse.filter(s => s.team === winner && s.d < limit).length };
}
export function shotInfo(stones, team) {
  const inHouse = stones.filter(s => s.live && Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= HOUSE.r12 + STONE_R)
    .sort((a, b) => Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y));
  if (!inHouse.length) return { leader: null, count: 0 };
  const leader = inHouse[0].team;
  const opp = inHouse.find(s => s.team !== leader);
  const limit = opp ? Math.hypot(opp.x - HOUSE.x, opp.y - HOUSE.y) : Infinity;
  return { leader, count: inHouse.filter(s => s.team === leader && Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) < limit).length };
}
