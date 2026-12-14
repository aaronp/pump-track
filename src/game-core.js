// ---------- Pure game core: no IO, no clock, no randomness. ----------
// One button, PUMP. On the ground, pumping pushes the bike into the track: held on a downslope it adds speed, held on
// an upslope it costs speed, so the skill is pump down, release up. Release over a crest and you pop into the air;
// hold PUMP in the air to flip, and finish the flip before you land or crash.
// Heights are px above the baseline, y up; x runs along the track and the lap repeats every LAP px.

export const LAP = 3200;
// Keypoints [x, height] of one lap; the track eases between them (cosine), flat at each point.
const POINTS = [[0, 0], [300, 0],
  [460, 30], [620, 0], [780, 30], [940, 0], [1100, 30], [1260, 0], [1420, 30], [1580, 0],   // rollers
  [1690, 80], [1770, 10], [1870, 70], [2280, 0],                                           // kicker, gap, landing
  [2440, 34], [2600, 0], [2760, 34], [2920, 0], [LAP, 0]];                                  // rollers

export const MODES = {
  trial: { label: 'TIME TRIAL', laps: 3 },
  free: { label: 'FREE RIDE' },
  jam: { label: 'TRICK JAM', seconds: 60 },
};

const G = 1500;              // gravity, px/s²
const PUSH = 1.3, LIGHT = 0.8; // weight on the bike, pumping and not, × G
const DRAG = 0.1;            // per second, on speed
const VMIN = 140;            // you can always pedal this fast
const SPIN = (2 * Math.PI) / 0.4; // rad/s held in the air: a flip in 0.4s
const CLEAN = 0.6;           // rad short of (or past) a whole flip you can still land
const CRASH = 1.2;           // seconds on the floor after a crash

function seg(x) {
  x = ((x % LAP) + LAP) % LAP;
  let i = 1;
  while (POINTS[i][0] < x) i++;
  const [x0, h0] = POINTS[i - 1], [x1, h1] = POINTS[i], L = x1 - x0, t = (x - x0) / L, d = h1 - h0;
  return { t, d, L, h0 };
}
/** Track height at x. */
export function height(x) { const { t, d, h0 } = seg(x); return h0 + d * (1 - Math.cos(Math.PI * t)) / 2; }
/** dh/dx at x. */
export function slope(x) { const { t, d, L } = seg(x); return d * Math.PI / (2 * L) * Math.sin(Math.PI * t); }
/** d²h/dx² at x: negative over a crest. */
function bend(x) { const { t, d, L } = seg(x); return d * (Math.PI / L) ** 2 / 2 * Math.cos(Math.PI * t); }

export function createGame({ mode = 'trial' } = {}) {
  return { mode, phase: 'ready', t: 0, x: 0, y: 0, v: 0, vx: 0, vy: 0, air: false, airT: 0, spin: 0, pitch: 0,
    crash: 0, score: 0, top: 0, msg: '', msgT: 0 };
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Advance the game by dt seconds with PUMP held or not. Returns a new state, or g itself if nothing moves. */
export function step(g, { dt, pump }) {
  if (g.phase === 'over' || (g.phase === 'ready' && !pump)) return g;
  const s = { ...g, phase: 'ride', t: g.t + dt, msgT: Math.max(0, g.msgT - dt) };
  if (g.phase === 'ready') s.v = 320;

  if (s.crash > 0) {
    s.crash = Math.max(0, s.crash - dt);
    if (s.crash === 0) s.v = VMIN;
  } else if (s.air) {
    s.vy -= G * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.airT += dt;
    if (pump) s.spin += SPIN * dt;
    s.pitch = Math.atan2(s.vy, s.vx) + s.spin;
    if (s.y <= height(s.x)) land(s);
  } else {
    const k = slope(s.x), c = 1 / Math.sqrt(1 + k * k), w = pump ? PUSH : LIGHT;
    s.v = Math.max(VMIN, s.v - (w * G * k * c + DRAG * s.v) * dt);
    s.x += s.v * c * dt;
    s.y = height(s.x);
    s.pitch = Math.atan(slope(s.x));
    // Off the ground when the track falls away faster than your weight pulls you round it.
    const k2 = slope(s.x), c2 = 1 / (1 + k2 * k2);
    if (-bend(s.x) * s.v * s.v * c2 * c2 > w * G) {
      const a = Math.atan(k2);
      Object.assign(s, { air: true, airT: 0, spin: 0, vx: s.v * Math.cos(a), vy: s.v * Math.sin(a) });
    }
  }
  s.top = Math.max(s.top, s.v);

  const m = MODES[s.mode];
  if ((m.laps && s.x >= m.laps * LAP) || (m.seconds && s.t >= m.seconds)) s.phase = 'over';
  return s;
}

function land(s) {
  const a = Math.atan(slope(s.x)), flips = Math.round(s.spin / (2 * Math.PI));
  s.air = false; s.y = height(s.x);
  if (Math.abs(wrap(s.spin)) > CLEAN) {   // a case or a flat landing just costs speed; a half flip puts you down
    Object.assign(s, { crash: CRASH, v: 0, pitch: a, msg: 'CRASH', msgT: 1.2 });
    return;
  }
  s.v = Math.max(VMIN, s.vx * Math.cos(a) + s.vy * Math.sin(a));
  s.pitch = a;
  const pts = flips * 1000 + (s.airT > 0.3 ? Math.round(s.airT * 200) : 0);
  if (pts) { s.score += pts; s.msg = (flips ? (flips > 1 ? flips + 'x ' : '') + 'BACKFLIP ' : 'AIR ') + '+' + pts; s.msgT = 1.2; }
}

/** The lap you're on (1-based) and the run's time in ms: what the HUD and the `gameover` event show. */
export const lap = (g) => Math.min(Math.floor(g.x / LAP) + 1, MODES[g.mode].laps ?? Infinity);
export const ms = (g) => Math.round(g.t * 1000);
/** Better run for this mode? Time trial: faster; trick jam: more points. */
export const better = (mode, a, b) => b == null || (mode === 'trial' ? a.ms < b.ms : a.score > b.score);

export const KEYS = new Set(['Space', 'ArrowDown', 'KeyS', 'Enter']);
