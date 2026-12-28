// Synthesised sound only — no audio files, no network.
let ctx = null, muted = false, slideGain = null, slideSrc = null;
export function setMuted(m) { muted = m; if (slideGain) slideGain.gain.value = 0; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    slideSrc = ctx.createBufferSource(); slideSrc.buffer = buf; slideSrc.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7;
    slideGain = ctx.createGain(); slideGain.gain.value = 0;
    slideSrc.connect(f).connect(slideGain).connect(ctx.destination);
    slideSrc.start();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function slide(level) { if (ctx && slideGain) slideGain.gain.setTargetAtTime(muted ? 0 : Math.min(0.14, level), ctx.currentTime, 0.08); }
export function clack(hard = 1) {
  if (muted) return; const c = ac(), t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(2100 + hard * 700, t);
  o.frequency.exponentialRampToValueAtTime(620, t + 0.07);
  g.gain.setValueAtTime(Math.min(0.5, 0.16 + hard * 0.3), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.12);
}
export function crackle() {
  if (muted) return; const c = ac(), t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(3200 + Math.random() * 2400, t);
  o.frequency.exponentialRampToValueAtTime(480, t + 0.05);
  g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.07);
}
export function chime(good = true) {
  if (muted) return; const c = ac(), t = c.currentTime;
  (good ? [659, 880, 1318] : [392, 330, 262]).forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + i * 0.11);
    g.gain.exponentialRampToValueAtTime(0.16, t + i * 0.11 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.5);
    o.connect(g).connect(c.destination); o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.55);
  });
}
export function unlock() { ac(); }
