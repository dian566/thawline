// The melting sheet: cracks and melt pools left by sweeping.
// Cracked ice grabs stones (extra friction + a sideways shudder), so the
// perfect sweep for this stone is a trap for the next one.
import { SHEET } from './config.js';

export class Ice {
  constructor(rng) {
    this.rng = rng;
    this.cracks = [];   // {pts:[{x,y}...], w}
    this.pools = [];    // {x,y,rx,ry}
    this.brushTrail = []; // recent brush positions {x,y,t}
    this.melt = 0;      // total melt, drives integrity %
  }
  reset() { this.cracks = []; this.pools = []; this.brushTrail = []; this.melt = 0; }
  get integrity() { return Math.max(4, Math.round(100 - this.melt)); }

  // A sweep stroke at (x,y): polish the ice now, crack it for later.
  sweep(x, y, strength) {
    this.brushTrail.push({ x, y, t: performance.now() });
    if (this.brushTrail.length > 90) this.brushTrail.shift();
    this.melt += strength * 0.55;
    if (this.rng() < 0.55 * strength) this.spawnCrack(x, y);
    if (this.rng() < 0.10 * strength && this.pools.length < 46) {
      this.pools.push({ x, y, rx: 26 + this.rng() * 44, ry: 12 + this.rng() * 20 });
    }
  }
  spawnCrack(x, y) {
    const pts = [{ x, y }];
    let ang = this.rng() * Math.PI * 2;
    const segs = 3 + Math.floor(this.rng() * 4);
    for (let i = 0; i < segs; i++) {
      ang += (this.rng() - 0.5) * 1.1;
      const len = 16 + this.rng() * 34;
      const nx = Math.max(SHEET.x + 6, Math.min(SHEET.x + SHEET.w - 6, pts[pts.length - 1].x + Math.cos(ang) * len));
      const ny = Math.max(SHEET.y + 6, Math.min(SHEET.y + SHEET.h - 6, pts[pts.length - 1].y + Math.sin(ang) * len * 0.7));
      pts.push({ x: nx, y: ny });
    }
    this.cracks.push({ pts, w: 1 + this.rng() * 2.2 });
    if (this.cracks.length > 260) this.cracks.shift();
  }
  // 0 = clean ice, 1 = deep in cracked/melted ice at this point.
  damageAt(x, y) {
    let d = 0;
    for (const p of this.pools) {
      const dx = (x - p.x) / p.rx, dy = (y - p.y) / p.ry;
      const q = dx * dx + dy * dy;
      if (q < 1) d = Math.max(d, 1 - q * 0.55);
    }
    for (const c of this.cracks) {
      for (let i = 0; i + 1 < c.pts.length; i++) {
        const a = c.pts[i], b = c.pts[i + 1];
        const vx = b.x - a.x, vy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1)));
        const dx = x - (a.x + vx * t), dy = y - (a.y + vy * t);
        const dist = Math.hypot(dx, dy);
        if (dist < 26) d = Math.max(d, (1 - dist / 26) * 0.85);
      }
    }
    return d;
  }
}
