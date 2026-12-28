// FROST, the rival skip: draws, guards and takeouts, with human error.
// It reads the cracked ice too — late in a match it aims around the melt.
import { HOUSE, HACK, FRICTION } from './config.js';
import { shotInfo } from './physics.js';

export function planThrow(stones, ice, rng, stonesLeft, hasHammer) {
  const info = shotInfo(stones, 'blue');
  const reds = stones.filter(s => s.live && s.team === 'red')
    .sort((a, b) => Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y));
  const err = () => (rng() + rng() - 1) * 15; // aim error, px at the house
  let target, kind;
  if (info.leader === 'red' && reds.length && Math.hypot(reds[0].x - HOUSE.x, reds[0].y - HOUSE.y) < HOUSE.r12) {
    // Takeout: hit the shot stone square, with weight to spare.
    target = { x: reds[0].x, y: reds[0].y };
    kind = 'takeout';
  } else if (stonesLeft > 5 && !hasHammer && rng() < 0.5) {
    target = { x: HOUSE.x - 215 + err(), y: HOUSE.y + (rng() < 0.5 ? -46 : 46) + err() * 0.4 };
    kind = 'guard';
  } else {
    // Draw to the button, offset to the clean side of the ice.
    const side = ice.damageAt(HOUSE.x, HOUSE.y - 60) < ice.damageAt(HOUSE.x, HOUSE.y + 60) ? -1 : 1;
    target = { x: HOUSE.x - 8 + err(), y: HOUSE.y + side * 26 + err() * 0.6 };
    kind = 'draw';
  }
  const dx = target.x - HACK.x, dy = target.y - HACK.y;
  const dist = Math.hypot(dx, dy);
  const damage = ice.damageAt(HACK.x + dx * 0.75, HACK.y + dy * 0.75);
  const extra = kind === 'takeout' ? 1.34 : 1.0;
  const speed = Math.sqrt(2 * (FRICTION + damage * 55) * dist) * extra * (1 + (rng() - 0.5) * 0.035);
  const curl = (rng() < 0.5 ? -1 : 1) * (0.45 + rng() * 0.4);
  // Aim off-line so the curl brings it back.
  const aimAng = Math.atan2(dy, dx) - curl * 0.045;
  return { angle: aimAng, speed, curl, kind };
}
