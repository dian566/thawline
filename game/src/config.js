// THAWLINE — a curling game where sweeping wins the stone and ruins the sheet.
// Every brush stroke melts the ice: the trail you sweep becomes cracked, grabby
// ice for every stone that follows. Eight ends. The sheet remembers.
export const W = 1280, H = 720;
export const SHEET = { x: 56, y: 118, w: 1168, h: 540 };
export const HOUSE = { x: 1032, y: 388, r12: 152, r8: 102, r4: 56, button: 24 };
export const HACK = { x: 168, y: 388 };
export const HOG_FAR = 856;          // stone must fully cross this line to stay
export const BACK_LINE = 1206;
export const STONE_R = 17;
export const ENDS = 8;
export const STONES_PER_END = 8;     // per team
export const FRICTION = 52;          // px/s^2 on clean ice
export const CRACK_FRICTION = 95;    // extra decel on cracked / melted ice
export const CURL_ACCEL = 26;        // lateral accel at full curl, slow stone
export const TEAMS = {
  red:  { name: 'EMBER', color: '#e63b2e', dark: '#8f1d14', light: '#ff8a76' },
  blue: { name: 'FROST', color: '#2470e0', dark: '#123f7d', light: '#7db4ff' },
};
export const other = t => (t === 'red' ? 'blue' : 'red');
