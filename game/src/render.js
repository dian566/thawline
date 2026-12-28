// All art is drawn in code: a lamplit sheet at night, glowing cracks in the
// melting ice, granite stones with coloured handles, a steaming brush trail.
import { W, H, SHEET, HOUSE, HACK, HOG_FAR, STONE_R, TEAMS, ENDS } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// Deterministic pebble texture so screenshots are stable.
const pebbles = [];
{ let s = 1234567; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) pebbles.push({ x: SHEET.x + rnd() * SHEET.w, y: SHEET.y + rnd() * SHEET.h, r: 0.8 + rnd() * 1.8, a: 0.05 + rnd() * 0.13 }); }

export function draw(ctx, g, now) {
  // Arena: dark hall, warm lamps, crowd silhouettes.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a1c2e'); bg.addColorStop(0.55, '#0d2a40'); bg.addColorStop(1, '#05101c');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  for (const lx of [220, 640, 1060]) {
    const glow = ctx.createRadialGradient(lx, 30, 10, lx, 30, 340);
    glow.addColorStop(0, 'rgba(255,214,150,0.30)'); glow.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = glow; ctx.fillRect(lx - 340, 0, 680, 380);
    ctx.fillStyle = '#ffd996'; ctx.beginPath(); ctx.arc(lx, 26, 7, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(4,12,20,0.85)';
  for (let i = 0; i < 46; i++) { const x = 24 + i * 27.5, y = 690 + Math.sin(i * 2.7) * 5; ctx.beginPath(); ctx.arc(x, y, 11, Math.PI, 0); ctx.fill(); }

  drawSheet(ctx, g, now);
  drawAim(ctx, g, now);
  for (const s of g.stones) if (s.live) drawStone(ctx, s, g);
  drawBrush(ctx, g, now);
  drawHUD(ctx, g, now);
  if (g.banner) drawBanner(ctx, g);
  if (g.state === 'title') drawTitle(ctx, g, now);
  if (g.state === 'gameover') drawGameOver(ctx, g);
}

function drawSheet(ctx, g, now) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 12;
  rr(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26);
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x, SHEET.y + SHEET.h);
  ice.addColorStop(0, '#dceef8'); ice.addColorStop(0.5, '#c4e2f2'); ice.addColorStop(1, '#a9cfe8');
  ctx.fillStyle = ice; ctx.fill();
  ctx.restore();
  ctx.save(); rr(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26); ctx.clip();
  // Skate-scratch sheen bands.
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.05 + (i % 2) * 0.035})`;
    ctx.fillRect(SHEET.x, SHEET.y + i * 78, SHEET.w, 38);
  }
  for (const p of pebbles) { ctx.fillStyle = `rgba(255,255,255,${p.a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(430, 612); ctx.rotate(-0.02);
  ctx.fillStyle = 'rgba(36,90,140,0.16)'; ctx.font = 'bold 54px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('T H A W L I N E', 0, 0); ctx.restore();
  ctx.fillStyle = 'rgba(36,90,140,0.4)'; ctx.font = 'italic 16px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('the sheet remembers every sweep', 84, 162);
  // Centre line + hog lines + tee line.
  ctx.strokeStyle = 'rgba(36,90,140,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x, HOUSE.y); ctx.lineTo(SHEET.x + SHEET.w, HOUSE.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,40,40,0.75)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(HOG_FAR, SHEET.y); ctx.lineTo(HOG_FAR, SHEET.y + SHEET.h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(352, SHEET.y); ctx.lineTo(352, SHEET.y + SHEET.h); ctx.stroke();
  ctx.fillStyle = 'rgba(150,30,30,0.85)'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_FAR, SHEET.y + 24);
  ctx.strokeStyle = 'rgba(36,90,140,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y); ctx.lineTo(HOUSE.x, SHEET.y + SHEET.h); ctx.stroke();
  // The house: 12 / 8 / 4 foot rings and the button.
  const ring = (r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fill(); };
  ring(HOUSE.r12, '#2470e0'); ring(HOUSE.r8, '#f4f9fd'); ring(HOUSE.r4, '#e63b2e'); ring(HOUSE.button, '#f4f9fd');
  ctx.strokeStyle = 'rgba(20,50,80,0.35)'; ctx.lineWidth = 2;
  for (const r of [HOUSE.r12, HOUSE.r8, HOUSE.r4, HOUSE.button]) { ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.stroke(); }
  ctx.fillStyle = '#123f7d'; ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 5, 0, 7); ctx.fill();
  // Hack.
  ctx.fillStyle = '#5a3d22'; rr(ctx, HACK.x - 26, HACK.y - 30, 16, 60, 5); ctx.fill();
  ctx.fillStyle = '#7a5733'; rr(ctx, HACK.x - 26, HACK.y - 30, 6, 60, 3); ctx.fill();
  // Melt pools: dark water shining through.
  for (const p of g.ice.pools) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, p.ry / p.rx);
    const pg = ctx.createRadialGradient(0, 0, 2, 0, 0, p.rx);
    pg.addColorStop(0, 'rgba(30,105,175,0.42)'); pg.addColorStop(0.7, 'rgba(70,150,215,0.26)'); pg.addColorStop(1, 'rgba(120,195,245,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(0, 0, p.rx, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, p.rx * 0.82, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
    ctx.restore();
  }
  // Cracks: bright fractured lines with a cold glow — the twist, on screen.
  for (const c of g.ice.cracks) {
    ctx.strokeStyle = 'rgba(30,110,180,0.55)'; ctx.lineWidth = c.w + 2.4; ctx.lineJoin = 'round';
    ctx.beginPath(); c.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = c.w;
    ctx.beginPath(); c.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  }
  // Brush trail: a steaming polished ribbon where the brush has been.
  const trail = g.ice.brushTrail;
  if (trail.length > 1) {
    for (let i = 1; i < trail.length; i++) {
      const a = i / trail.length;
      ctx.strokeStyle = `rgba(255,255,255,${a * 0.5})`;
      ctx.lineWidth = 6 + a * 20; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
      ctx.strokeStyle = `rgba(140,220,255,${a * 0.35})`;
      ctx.lineWidth = 2 + a * 5;
      ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
    }
  }
  ctx.restore();
  rr(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26);
  ctx.strokeStyle = 'rgba(160,210,240,0.7)'; ctx.lineWidth = 3; ctx.stroke();
}

function drawStone(ctx, s, g) {
  const t = TEAMS[s.team];
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(10,40,70,0.35)';
  ctx.beginPath(); ctx.ellipse(3, 6, STONE_R + 2, STONE_R * 0.82, 0, 0, 7); ctx.fill();
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  body.addColorStop(0, '#8d99a6'); body.addColorStop(0.55, '#5d6a78'); body.addColorStop(1, '#39434f');
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(15,25,35,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath(); ctx.ellipse(-6, -8, 7, 4, -0.6, 0, 7); ctx.fill();
  // Coloured band + gooseneck handle, rotated by spin.
  ctx.strokeStyle = t.color; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 4.5, 0, 7); ctx.stroke();
  ctx.rotate(s.spin);
  ctx.strokeStyle = t.dark; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, 3); ctx.quadraticCurveTo(0, -11, 9, -3); ctx.stroke();
  ctx.strokeStyle = t.light; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-8, 1.5); ctx.quadraticCurveTo(0, -12.5, 9, -4.5); ctx.stroke();
  ctx.restore();
  if (g.shotStone === s) {
    ctx.strokeStyle = 'rgba(255,205,60,0.95)'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  }
}

function drawBrush(ctx, g, now) {
  if (!g.brush.visible) return;
  const { x, y } = g.brush;
  const ang = g.brush.angle || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  // Steam puffs rising off the melt.
  for (let i = 0; i < 5; i++) {
    const ph = (now / 420 + i * 0.23) % 1;
    ctx.fillStyle = `rgba(255,255,255,${0.34 * (1 - ph)})`;
    ctx.beginPath(); ctx.arc(-14 - ph * 26, Math.sin(i * 2.4) * 9 - ph * 16, 5 + ph * 11, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-64, -34); ctx.stroke();
  // The sweeper: leaning figure gripping the brush, skidding on the melt.
  ctx.strokeStyle = '#20303f'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-64, -34); ctx.lineTo(-88, -58); ctx.stroke();      // torso
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-88, -58); ctx.lineTo(-112, -34); ctx.stroke();     // back leg
  ctx.beginPath(); ctx.moveTo(-88, -58); ctx.lineTo(-76, -28); ctx.stroke();      // front leg
  ctx.strokeStyle = '#c33'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-80, -50); ctx.lineTo(-52, -28); ctx.stroke();      // arm to brush
  ctx.fillStyle = '#e8b98d'; ctx.beginPath(); ctx.arc(-94, -70, 10, 0, 7); ctx.fill(); // head
  ctx.fillStyle = '#c33'; ctx.beginPath(); ctx.arc(-94, -73, 10.5, Math.PI, 0); ctx.fill(); // cap
  ctx.fillRect(-84, -75, 13, 4);
  ctx.fillStyle = '#c33'; rr(ctx, -6, -17, 15, 34, 4); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  for (let i = 0; i < 6; i++) ctx.fillRect(7, -15 + i * 5.4, 7, 3);
  ctx.restore();
}

function drawAim(ctx, g, now) {
  if (g.state !== 'aim' || g.turn !== 'red') return;
  const pts = g.aimPath || [];
  for (let i = 0; i < pts.length; i++) {
    const a = 1 - i / pts.length;
    ctx.fillStyle = `rgba(255,190,60,${0.25 + a * 0.65})`;
    ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, 2 + a * 3.4, 0, 7); ctx.fill();
  }
  if (pts.length) {
    const end = pts[pts.length - 1];
    ctx.strokeStyle = 'rgba(255,170,40,0.95)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R, 0, 7); ctx.stroke();
    ctx.fillStyle = '#7a4a00'; ctx.font = 'bold 14px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('stops here — if the ice holds', end.x, end.y - STONE_R - 10);
  }
}

function drawHUD(ctx, g, now) {
  // Top bar: title, end, hammer, score, ice integrity.
  ctx.fillStyle = 'rgba(5,18,30,0.88)'; rr(ctx, 40, 14, W - 80, 88, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,240,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 40px Georgia';
  ctx.fillText('THAWLINE', 64, 58);
  ctx.fillStyle = '#9fd4f5'; ctx.font = 'italic 16.5px Georgia';
  ctx.fillText('every sweep melts the ice', 66, 84);
  // Score plates.
  const plate = (x, team, score) => {
    const t = TEAMS[team];
    ctx.fillStyle = t.dark; rr(ctx, x, 28, 168, 60, 12); ctx.fill();
    ctx.fillStyle = t.color; rr(ctx, x, 28, 168, 10, 5); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Georgia'; ctx.textAlign = 'left';
    ctx.fillText(t.name, x + 16, 62);
    ctx.font = 'bold 38px Georgia'; ctx.textAlign = 'right';
    ctx.fillText(String(score), x + 150, 74);
    if (g.hammer === team) {
      ctx.font = '20px Georgia'; ctx.textAlign = 'left';
      ctx.fillText('🔨', x + 92, 62);
    }
  };
  plate(430, 'red', g.score.red);
  ctx.fillStyle = '#cfe9fa'; ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('—', 632, 66);
  plate(662, 'blue', g.score.blue);
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 25px Georgia'; ctx.textAlign = 'left';
  ctx.fillText(`END ${Math.min(g.end, ENDS)} / ${ENDS}`, 858, 54);
  ctx.font = '16px Georgia'; ctx.fillStyle = '#9fd4f5';
  ctx.fillText(`hammer: ${TEAMS[g.hammer].name}`, 858, 80);
  // Ice integrity meter — the pressure gauge of the twist.
  const integ = g.ice.integrity;
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 15px Georgia';
  ctx.fillText('ICE INTEGRITY', 1036, 40);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, 1036, 48, 176, 16, 8); ctx.fill();
  const col = integ > 55 ? '#53d8fb' : integ > 30 ? '#ffb340' : '#ff5340';
  ctx.fillStyle = col; if (integ > 2) { rr(ctx, 1036, 48, 176 * integ / 100, 16, 8); ctx.fill(); }
  ctx.fillStyle = col; ctx.font = 'bold 19px Georgia';
  ctx.fillText(integ + '%', 1036, 88);
  ctx.fillStyle = '#9fd4f5'; ctx.font = 'italic 14.5px Georgia';
  ctx.fillText(integ > 55 ? 'sheet is holding' : integ > 30 ? 'cracks grab stones' : 'sheet coming apart!', 1096, 88);
  // Stones remaining pips + turn line, bottom.
  const pips = (x, team, left) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < left ? TEAMS[team].color : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(x + i * 24, 678, 8, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
  };
  pips(70, 'red', g.left.red); pips(1030, 'blue', g.left.blue);
  ctx.fillStyle = 'rgba(5,18,30,0.82)'; rr(ctx, 318, 656, 644, 44, 12); ctx.fill();
  ctx.fillStyle = '#eaf6ff'; ctx.font = '17.5px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(g.message, W / 2, 684);
  if (g.state === 'aim' && g.turn === 'red') {
    // Power + curl gauges.
    ctx.fillStyle = 'rgba(5,18,30,0.85)'; rr(ctx, 64, 560, 252, 78, 12); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = '#cfe9fa'; ctx.font = 'bold 14px Georgia';
    ctx.fillText('WEIGHT  (W/S or wheel)', 80, 584);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, 80, 592, 220, 13, 6); ctx.fill();
    ctx.fillStyle = '#ffb340'; rr(ctx, 80, 592, 220 * g.power, 13, 6); ctx.fill();
    ctx.fillStyle = '#cfe9fa'; ctx.fillText('CURL (A/D)', 80, 626);
    ctx.fillStyle = g.curl < -0.05 ? '#53d8fb' : 'rgba(255,255,255,0.25)';
    ctx.fillText('◀ in', 162, 626);
    ctx.fillStyle = g.curl > 0.05 ? '#53d8fb' : 'rgba(255,255,255,0.25)';
    ctx.fillText('out ▶', 216, 626);
  }
}

function drawBanner(ctx, g) {
  const y = g.banner.y ?? 250;
  ctx.fillStyle = 'rgba(5,18,30,0.88)'; rr(ctx, W / 2 - 330, y, 660, 104, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,60,0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 37px Georgia';
  ctx.fillText(g.banner.title, W / 2, y + 50);
  ctx.fillStyle = '#eaf6ff'; ctx.font = '19px Georgia';
  ctx.fillText(g.banner.sub, W / 2, y + 84);
}

function drawTitle(ctx, g, now) {
  ctx.fillStyle = 'rgba(4,14,24,0.62)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 104px Georgia';
  ctx.fillText('THAWLINE', W / 2, 238);
  ctx.fillStyle = '#9fd4f5'; ctx.font = 'italic 30px Georgia';
  ctx.fillText('every sweep melts the ice', W / 2, 288);
  ctx.fillStyle = '#eaf6ff'; ctx.font = '21px Georgia';
  const lines = [
    'Curling, with one rule bent: your brush polishes the stone home —',
    'and cracks the sheet for every stone that follows. 8 ends vs FROST.',
    '',
    'Mouse aims · W/S weight · A/D curl · Click / Space throws',
    'While your stone slides: hold mouse + scrub to sweep (and melt!)',
    'Closest stone scores. Hammer throws last. Mind the cracks.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 356 + i * 34));
  const pulse = 0.72 + Math.sin(now / 380) * 0.28;
  ctx.fillStyle = `rgba(255,210,62,${pulse})`; ctx.font = 'bold 27px Georgia';
  ctx.fillText('Click or press Enter to step on the ice', W / 2, 622);
}

function drawGameOver(ctx, g) {
  ctx.fillStyle = 'rgba(4,14,24,0.66)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const won = g.score.red > g.score.blue, tied = g.score.red === g.score.blue;
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 74px Georgia';
  ctx.fillText(tied ? 'A DRAW ON MELTING ICE' : won ? 'EMBER WINS!' : 'FROST WINS', W / 2, 268);
  ctx.fillStyle = '#eaf6ff'; ctx.font = '30px Georgia';
  ctx.fillText(`EMBER ${g.score.red} — ${g.score.blue} FROST   ·   ice integrity left: ${g.ice.integrity}%`, W / 2, 330);
  ctx.font = 'italic 22px Georgia'; ctx.fillStyle = '#9fd4f5';
  ctx.fillText(won ? 'You read the cracks better than you made them.' : 'The sheet remembers every sweep. Run it back?', W / 2, 382);
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 25px Georgia';
  ctx.fillText('Press R for a fresh sheet', W / 2, 470);
}
