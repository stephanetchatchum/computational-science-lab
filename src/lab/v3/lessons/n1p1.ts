/**
 * Interactive lesson pictures for project n1p1 (Dodge the Debris). Every widget name starts with 'n1p1_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; those functions are exported and tested
 * in tests/lessons_n1p1.test.ts.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, rad, LESSON, FORCE, UP, BACK, MUTED, arrow, rng } from '../lessons01.js';

export type { VizCtx };

const RED = '#f85149', GOLD = '#e3b341', WHITE = '#e6edf3';

/* ------------------------------------------------------------------ the maths, exported for the tests */

/** Earth's gravity constant μ = GM in m³/s², and Earth's radius in metres (the guide's values). */
export const MU = 3.986004418e14, R_EARTH = 6.371e6;
/** Speed of a circular orbit of radius r (metres from Earth's centre): v = √(μ / r). */
export function circularSpeed(r: number) { return Math.sqrt(MU / r); }
/** Time for one lap of a circular orbit, in seconds: distance round ÷ speed. */
export function periodS(r: number) { return (2 * Math.PI * r) / circularSpeed(r); }
/** Pull of gravity, in m/s², at radius r. */
export function gravityAt(r: number) { return MU / (r * r); }

/** Bisection on f between a and b, n halvings: the list of brackets, starting with [a, b]. */
export function bisectBrackets(f: (x: number) => number, a: number, b: number, n: number) {
  const out: [number, number][] = [[a, b]];
  for (let i = 0; i < n; i++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; out.push([a, b]); }
  return out;
}
/** How many halvings until a bracket of this width is narrower than tol. */
export function halvingsNeeded(width: number, tol: number) { let n = 0; while (width >= tol) { width /= 2; n++; } return n; }
/** Newton's method: the list of guesses x0, x1, ... (stops early if the slope is zero). */
export function newtonIterates(f: (x: number) => number, df: (x: number) => number, x0: number, n: number) {
  const xs = [x0];
  for (let i = 0; i < n; i++) { const x = xs[xs.length - 1], d = df(x); if (d === 0) break; xs.push(x - f(x) / d); }
  return xs;
}
/** Newton with the guide's stopping rule (stop when a step changes x by less than tol): the root and the number of steps. */
export function newtonCount(f: (x: number) => number, df: (x: number) => number, x0: number, tol: number) {
  let x = x0;
  for (let it = 1; it <= 50; it++) { const xn = x - f(x) / df(x); const ch = Math.abs(xn - x); x = xn; if (ch < tol) return { root: x, iters: it }; }
  return { root: x, iters: 50 };
}

/** Forward and central differences. */
export const forwardDiff = (f: (x: number) => number, x: number, h: number) => (f(x + h) - f(x)) / h;
export const centralDiff = (f: (x: number) => number, x: number, h: number) => (f(x + h) - f(x - h)) / (2 * h);
/** Error of each difference for sin at x = 1 (exact answer cos 1). */
export function diffErrors(h: number) {
  return { fw: Math.abs(forwardDiff(Math.sin, 1, h) - Math.cos(1)), ce: Math.abs(centralDiff(Math.sin, 1, h) - Math.cos(1)) };
}
/** Machine epsilon for 64-bit floats. */
export const EPS = 2 ** -52;
/** The best h among 1e-1 ... 1e-16 for each difference, as a power of ten, and its error. */
export function bestStep() {
  let bf = { k: 0, e: Infinity }, bc = { k: 0, e: Infinity };
  for (let k = 1; k <= 16; k++) { const { fw, ce } = diffErrors(10 ** -k); if (fw < bf.e) bf = { k: -k, e: fw }; if (ce < bc.e) bc = { k: -k, e: ce }; }
  return { fw: bf, ce: bc };
}

/** One circular orbit at 400 km followed with a fixed step: 'euler' moves with the old speed first; 'leapfrog' is half kick, drift, half kick.
 *  Returns the path (metres) and the largest distance the radius strayed from the start. */
export function orbitRun(kind: 'euler' | 'leapfrog', dt: number, tEnd: number, r0 = R_EARTH + 400e3) {
  let x = r0, y = 0, vx = 0, vy = circularSpeed(r0), worst = 0;
  const acc = (px: number, py: number) => { const r = Math.hypot(px, py), k = -MU / (r * r * r); return [k * px, k * py]; };
  const path: [number, number][] = [[x, y]]; const n = Math.round(tEnd / dt);
  for (let i = 0; i < n; i++) {
    if (kind === 'euler') { const [ax, ay] = acc(x, y); x += vx * dt; y += vy * dt; vx += ax * dt; vy += ay * dt; }
    else { let [ax, ay] = acc(x, y); vx += 0.5 * dt * ax; vy += 0.5 * dt * ay; x += vx * dt; y += vy * dt; [ax, ay] = acc(x, y); vx += 0.5 * dt * ax; vy += 0.5 * dt * ay; }
    path.push([x, y]); worst = Math.max(worst, Math.abs(Math.hypot(x, y) - r0));
  }
  return { path, worst };
}

/** Number of different pairs among n things. */
export const pairCount = (n: number) => (n * (n - 1)) / 2;
/** Grid cell index along one axis for cell side R (floor, so negative positions work too). */
export const cellIndex = (x: number, R: number) => Math.floor(x / R);

/** Fit a straight line to (log10 N, log10 t): the slope p in t ≈ c·N^p. */
export function fitSlope(N: number[], t: number[]) {
  const X = N.map(Math.log10), Y = t.map(Math.log10), n = X.length;
  const mx = X.reduce((a, b) => a + b, 0) / n, my = Y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (X[i] - mx) * (Y[i] - my); sxx += (X[i] - mx) ** 2; }
  return sxy / sxx;
}

/** Two objects in straight lines: the time of closest approach and the miss distance. r and v are B relative to A. */
export function closest(r: [number, number], v: [number, number]) {
  const vv = v[0] * v[0] + v[1] * v[1], t = -(r[0] * v[0] + r[1] * v[1]) / vv;
  return { t, miss: Math.hypot(r[0] + v[0] * t, r[1] + v[1] * t) };
}
/** The approach picture's set-up: A flies right, B flies up, both at 8 km/s; B passes the crossing point late so the miss is m km. */
export function approachSetup(m: number) {
  const d0 = m * Math.SQRT2;
  return { A0: [-400, 0] as [number, number], vA: [8, 0] as [number, number], B0: [d0, -400] as [number, number], vB: [0, 8] as [number, number] };
}
/** Relative speed of two objects with the same speed v whose paths cross at angle deg. */
export const relSpeed = (v: number, deg: number) => 2 * v * Math.sin(rad(deg) / 2);
/** Kinetic energy in joules, mass in kg, speed in m/s. */
export const kineticJ = (m: number, v: number) => 0.5 * m * v * v;
/** Mass in grams of a steel ball (7.8 g/cm³) of diameter d centimetres. */
export const steelBallG = (dCm: number) => 7.8 * (4 / 3) * Math.PI * (dCm / 2) ** 3;
/** Joules in one gram of TNT. */
export const TNT_J_PER_G = 4184;

/* ------------------------------------------------------------------ small drawing helpers */

function axesBox(c: VizCtx, x0: number, x1: number, y0: number, y1: number) {
  c.path([[x0, 0], [x1, 0]], MUTED, 1.3); c.path([[0, y0], [0, y1]], MUTED, 1.3);
}
const fmt = (x: number, d = 4) => (Math.abs(x) < 1e-3 && x !== 0 ? x.toExponential(1) : x.toFixed(d));

/* ------------------------------------------------------------------ root finding */

const sq2 = (x: number) => x * x - 2;

VIZ.n1p1_bisect = {
  ...STEP,
  title: 'Bisection: keep the half where the sign changes',
  eq: 'middle m = (a + b) / 2  ·  if f(a) and f(m) have opposite signs, the root is in [a, m], otherwise in [m, b]',
  note: 'The curve is f(x) = x² − 2. It crosses zero at √2 = 1.41421. The shaded band is the bracket: f is negative at its left end and positive at its right end, so the crossing must be inside. Add halvings one at a time and watch the band close in.',
  h: 340,
  params: [{ k: 'n', label: 'Halvings so far', min: 0, max: 8, val: 0, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const n = Number(P.n), br = bisectBrackets(sq2, 0, 2, n), [a, b] = br[br.length - 1];
    c.resize(); c.bg(); c.view(-0.25, 2.35, -2.7, 3.4, false);
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(88,166,255,.16)'; ctx.fillRect(c.X(a), c.Y(3.0), c.X(b) - c.X(a), c.Y(-2.4) - c.Y(3.0)); ctx.restore();
    axesBox(c, -0.2, 2.3, -2.4, 3.0);
    for (const t of [0, 0.5, 1, 1.5, 2]) c.txt(c.X(t), c.Y(0) + 8, String(t), MUTED, 11, 'center');
    const pts: [number, number][] = []; for (let i = 0; i <= 200; i++) { const x = (2.2 * i) / 200; pts.push([x, sq2(x)]); }
    c.path(pts, LESSON, 2.5);
    c.dot(a, sq2(a), 6, RED); c.dot(b, sq2(b), 6, UP);
    c.dot(Math.SQRT2, 0, 4, WHITE);
    c.txt(c.X(-0.2), c.Y(3.3), `bracket [${+a.toFixed(5)}, ${+b.toFixed(5)}]   width ${+(b - a).toFixed(5)}`, WHITE, 14, 'left');
    c.txt(c.X(2.3), c.Y(-1.9), 'red end: f < 0    green end: f > 0', MUTED, 12, 'right');
  },
  stats(_S: any, P: any) {
    const br = bisectBrackets(sq2, 0, 2, Number(P.n)), [a, b] = br[br.length - 1], m = (a + b) / 2;
    return [['Bracket', `[${+a.toFixed(5)}, ${+b.toFixed(5)}]`], ['Middle', `${+m.toFixed(5)}`], ['Distance from √2', fmt(Math.abs(m - Math.SQRT2), 5)]];
  },
};

VIZ.n1p1_newton = {
  ...STEP,
  title: 'Newton: slide down the tangent to zero',
  eq: 'next guess = x − f(x) / f′(x)  ·  f(x) = x² − 2,  f′(x) = 2x',
  note: 'From the guess, draw the straight line that touches the curve there (the tangent) and follow it down to where it crosses zero. That crossing is the next guess. From x₀ = 1 it is right to 12 digits after four steps; from 2.8 it takes one more. Now set x₀ to 0: the tangent is flat and never meets zero.',
  h: 360,
  params: [
    { k: 'x0', label: 'First guess x₀', min: 0, max: 3, val: 2.8, step: 0.1 },
    { k: 'n', label: 'Steps', min: 0, max: 5, val: 1, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const x0 = Number(P.x0), n = Number(P.n), xs = newtonIterates(sq2, x => 2 * x, x0, n);
    c.resize(); c.bg(); c.view(-0.5, 3.3, -3.2, 8.2, false);
    axesBox(c, -0.4, 3.2, -2.8, 7.6);
    for (const t of [1, 2, 3]) c.txt(c.X(t), c.Y(0) + 26, String(t), MUTED, 11, 'center');
    const pts: [number, number][] = []; for (let i = 0; i <= 200; i++) { const x = -0.4 + (3.6 * i) / 200; pts.push([x, sq2(x)]); }
    c.path(pts, LESSON, 2.5);
    let lastLabel = -1e9;
    xs.forEach((x, i) => {
      if (i < xs.length - 1) { const xn = xs[i + 1]; c.path([[x, sq2(x)], [xn, 0]], FORCE, 2); c.path([[xn, 0], [xn, sq2(xn)]], 'rgba(230,237,243,.35)', 1); }
      c.dot(x, 0, i === xs.length - 1 ? 6 : 4, i === xs.length - 1 ? FORCE : 'rgba(240,136,62,.6)');
      if (Math.abs(c.X(x) - lastLabel) > 26) { c.txt(c.X(x), c.Y(0) + 8, `x${'₀₁₂₃₄₅'[i]}`, FORCE, 12, 'center'); lastLabel = c.X(x); }
    });
    const last = xs[xs.length - 1];
    if (x0 === 0 && n > 0) c.txt(c.X(3.2), c.Y(7.9), 'flat tangent at 0: no next guess', RED, 13, 'right');
    else c.txt(c.X(3.2), c.Y(7.9), `guess now ${last.toFixed(10)}`, WHITE, 13, 'right');
  },
  stats(_S: any, P: any) {
    const xs = newtonIterates(sq2, x => 2 * x, Number(P.x0), Number(P.n)), x = xs[xs.length - 1];
    return [['Guesses', xs.map(v => +v.toFixed(6)).join(' → ')], ['Distance from √2', Math.abs(x - Math.SQRT2).toExponential(1)]];
  },
};

/* ------------------------------------------------------------------ derivatives */

VIZ.n1p1_slope = {
  ...STEP,
  title: 'A slope from two nearby points',
  eq: 'forward: [f(x+h) − f(x)] / h  ·  central: [f(x+h) − f(x−h)] / 2h  ·  here f = sin, x = 1',
  note: 'White is the true tangent at x = 1: its slope is cos 1 = 0.5403. Orange joins x and x + h. Blue joins x − h and x + h, one step each side. Shrink h: both lines swing onto the white one, but the blue one is much closer at every h.',
  h: 340,
  params: [{ k: 'h', label: 'Step h', min: 0.05, max: 1, val: 0.6, step: 0.05 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const h = Number(P.h), x = 1, y = Math.sin(1);
    c.resize(); c.bg(); c.view(-0.3, 2.7, -0.25, 1.45, false);
    c.path([[-0.2, 0], [2.6, 0]], MUTED, 1.2);
    const pts: [number, number][] = []; for (let i = 0; i <= 200; i++) { const t = -0.2 + (2.8 * i) / 200; pts.push([t, Math.sin(t)]); } c.path(pts, LESSON, 2.5);
    const line = (s: number, x0: number, y0: number, col: string, w: number) => c.path([[x0 - 1.1, y0 - 1.1 * s], [x0 + 1.4, y0 + 1.4 * s]], col, w);
    line(Math.cos(1), x, y, WHITE, 1.5);
    line(forwardDiff(Math.sin, 1, h), x, y, FORCE, 2.2);
    const cs = centralDiff(Math.sin, 1, h); line(cs, 1 - h, Math.sin(1 - h), BACK, 2.2);
    c.dot(x, y, 5, WHITE); c.dot(x + h, Math.sin(x + h), 5, FORCE); c.dot(x - h, Math.sin(x - h), 5, BACK);
    c.txt(c.X(-0.25), c.Y(1.42), 'white: true slope 0.5403', WHITE, 13, 'left');
    c.txt(c.X(-0.25), c.Y(1.42) + 18, `orange, forward: ${forwardDiff(Math.sin, 1, h).toFixed(4)}`, FORCE, 13, 'left');
    c.txt(c.X(-0.25), c.Y(1.42) + 36, `blue, central: ${cs.toFixed(4)}`, BACK, 13, 'left');
  },
  stats(_S: any, P: any) { const { fw, ce } = diffErrors(Number(P.h)); return [['Forward error', fw.toFixed(5)], ['Central error', ce.toFixed(5)]]; },
};

VIZ.n1p1_vcurve = {
  ...STEP,
  title: 'Too big a step, too small a step',
  eq: 'error = truncation (shrinks with h) + rounding (about ε ÷ h, grows as h shrinks)',
  note: 'Both axes go up in powers of ten, so each grid line is ten times the last. Start at h = 1e-1 on the right and make h smaller. The error falls along a straight line, then turns round and rises: the subtraction f(x+h) − f(x) loses its digits. The bottom of each V is the best step. The dashed lines are the two errors for the forward difference on their own.',
  h: 380,
  params: [{ k: 'k', label: 'h = 10 to the power', min: -16, max: -1, val: -4, step: 0.5 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const k = Number(P.k);
    c.resize(); c.bg(); c.view(-17.2, 0.2, -14.5, 1.4, false);
    for (let e = -16; e <= -1; e += 3) { c.path([[e, -13], [e, 0.5]], 'rgba(200,210,225,.1)', 1); c.txt(c.X(e), c.Y(-13) + 6, `1e${e}`, MUTED, 11, 'center'); }
    for (let e = -12; e <= 0; e += 3) { c.path([[-16, e], [-1, e]], 'rgba(200,210,225,.1)', 1); c.txt(c.X(-16) - 6, c.Y(e) - 7, `1e${e}`, MUTED, 11, 'right'); }
    c.txt(c.X(-1), c.Y(-13) + 22, 'step h', MUTED, 11, 'right'); c.txt(c.X(-16), c.Y(0.5) - 18, 'error', MUTED, 11, 'left');
    const fw: [number, number][] = [], ce: [number, number][] = [], tr: [number, number][] = [], ro: [number, number][] = [];
    for (let e = -16; e <= -1.0001 + 1e-9; e += 0.1) {
      const h = 10 ** e, d = diffErrors(h);
      fw.push([e, Math.log10(Math.max(d.fw, 1e-14))]); ce.push([e, Math.log10(Math.max(d.ce, 1e-14))]);
      tr.push([e, Math.log10(0.4207 * h)]); ro.push([e, Math.log10(EPS / h)]);
    }
    const dash = (pts: [number, number][]) => { const ctx = c.ctx; ctx.save(); ctx.setLineDash([5, 5]); c.path(pts.filter(p => p[1] > -13 && p[1] < 0.5), 'rgba(240,136,62,.5)', 1.3); ctx.restore(); };
    dash(tr); dash(ro);
    c.path(fw, FORCE, 2.4); c.path(ce, BACK, 2.4);
    const d = diffErrors(10 ** k);
    c.dot(k, Math.log10(Math.max(d.fw, 1e-14)), 6, FORCE); c.dot(k, Math.log10(Math.max(d.ce, 1e-14)), 6, BACK);
    c.txt(c.X(-1), c.Y(1.3), 'orange: forward    blue: central', WHITE, 13, 'right');
  },
  stats(_S: any, P: any) {
    const h = 10 ** Number(P.k), d = diffErrors(h);
    return [['h', h.toExponential(1)], ['Forward error', d.fw.toExponential(1)], ['Central error', d.ce.toExponential(1)]];
  },
};

/* ------------------------------------------------------------------ orbits */

VIZ.n1p1_cannon = {
  ...STEP,
  title: 'Throw it fast enough and it falls round the Earth',
  eq: 'circular speed v = √(μ ÷ r)  ·  μ = 3.986 × 10¹⁴ m³/s²  ·  r = distance from Earth\'s centre',
  note: 'The object starts at the top, moving sideways. Gravity pulls it towards the centre the whole time. Too slow and it falls into the Earth. At the circular speed it falls exactly as fast as the ground curves away: an orbit. Faster still, it swings out on a stretched loop, and past about 1.41 times the circular speed it never comes back. Raise the height and see the circular speed drop.',
  h: 420,
  params: [
    { k: 'v', label: 'Sideways speed', min: 5, max: 11.5, val: 6.5, step: 0.1, unit: ' km/s' },
    { k: 'alt', label: 'Height above the ground', min: 200, max: 2000, val: 400, step: 100, unit: ' km' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const v = Number(P.v) * 1000, r0 = R_EARTH + Number(P.alt) * 1000, R = R_EARTH;
    c.resize(); c.bg(); c.view(-3.3, 3.3, -2.6, 1.9, true);
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(88,166,255,.35)'; ctx.strokeStyle = BACK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(c.X(0), c.Y(0), c.X(1) - c.X(0), 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); ctx.restore();
    let x = 0, y = r0, vx = v, vy = 0; const dt = 5, path: [number, number][] = [[0, r0 / R]]; let fate = 'orbit';
    const acc = () => { const r = Math.hypot(x, y), k = -MU / (r * r * r); return [k * x, k * y]; };
    for (let i = 0; i < 6000; i++) {
      let [ax, ay] = acc(); vx += 0.5 * dt * ax; vy += 0.5 * dt * ay; x += vx * dt; y += vy * dt; [ax, ay] = acc(); vx += 0.5 * dt * ax; vy += 0.5 * dt * ay;
      path.push([x / R, y / R]); const r = Math.hypot(x, y);
      if (r < R) { fate = 'falls'; break; } if (r > 5 * R) { fate = 'escapes'; break; }
    }
    c.path(path, FORCE, 2);
    c.dot(0, r0 / R, 6, LESSON);
    const vc = circularSpeed(r0), msg = fate === 'falls' ? 'too slow: it falls back to Earth' : fate === 'escapes' ? 'too fast: it leaves for good' : Math.abs(v - vc) < 60 ? 'circular speed: a round orbit' : 'an orbit, but stretched';
    c.txt(c.X(-3.2), c.Y(1.85), msg, fate === 'falls' ? RED : fate === 'escapes' ? GOLD : UP, 14, 'left');
    c.txt(c.X(0), c.Y(0) - 8, 'Earth', WHITE, 13, 'center');
  },
  stats(_S: any, P: any) {
    const r0 = R_EARTH + Number(P.alt) * 1000, vc = circularSpeed(r0);
    return [['Circular speed here', `√(μ ÷ ${(r0 / 1000).toFixed(0)} km) = ${(vc / 1000).toFixed(2)} km/s`], ['One lap takes', `${(periodS(r0) / 60).toFixed(1)} minutes`]];
  },
};

VIZ.n1p1_integrators = {
  ...STEP,
  title: 'Two ways to step an orbit',
  eq: 'red, plain Euler: move with the old speed, then update the speed  ·  green, leapfrog: half kick, move, half kick',
  note: 'Three laps of a 400 km circular orbit, seen from above, the circle drawn to scale. Both methods use the same gravity and the same step. Plain Euler gains a little energy every step, so its orbit spirals outwards. Leapfrog splits the speed change into two halves around the move and stays on the circle. Make the step smaller: Euler improves slowly, leapfrog is already right.',
  h: 400,
  params: [{ k: 'dt', label: 'Time step dt', min: 10, max: 120, val: 60, step: 10, unit: ' s' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const dt = Number(P.dt), T = 3 * periodS(R_EARTH + 400e3), R = R_EARTH;
    c.resize(); c.bg(); c.view(-2.4, 2.4, -1.75, 1.75, true);
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(88,166,255,.3)'; ctx.beginPath(); ctx.arc(c.X(0), c.Y(0), c.X(1) - c.X(0), 0, 2 * Math.PI); ctx.fill(); ctx.restore();
    const e = orbitRun('euler', dt, T), l = orbitRun('leapfrog', dt, T);
    c.clip(0, 0, c.W, c.H, () => { c.path(e.path.map(p => [p[0] / R, p[1] / R] as [number, number]), RED, 1.8); });
    c.path(l.path.map(p => [p[0] / R, p[1] / R] as [number, number]), UP, 2.4);
  },
  stats(_S: any, P: any) {
    const dt = Number(P.dt), T = periodS(R_EARTH + 400e3), e = orbitRun('euler', dt, T), l = orbitRun('leapfrog', dt, T);
    return [['Euler: radius off by, after one lap', `${(e.worst / 1000).toFixed(0)} km`], ['Leapfrog: radius off by, after one lap', `${(l.worst / 1000).toFixed(1)} km`]];
  },
};

/* ------------------------------------------------------------------ close pairs */

VIZ.n1p1_pairs = {
  ...STEP,
  title: 'Every pair: the handshake count',
  eq: 'pairs = n × (n − 1) ÷ 2',
  note: 'Each line is one pair to check. Each object shakes hands with the n − 1 others, and each handshake has two people in it, so halve: n(n − 1)/2. Add objects and watch the lines fill in far faster than the dots.',
  h: 360,
  params: [{ k: 'n', label: 'Objects n', min: 2, max: 30, val: 6, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const n = Number(P.n);
    c.resize(); c.bg(); c.view(-1.9, 1.9, -1.3, 1.35, true);
    const p: [number, number][] = Array.from({ length: n }, (_, i) => [Math.cos(2 * Math.PI * i / n + 0.3), Math.sin(2 * Math.PI * i / n + 0.3)]);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) c.path([p[i], p[j]], 'rgba(157,140,255,.35)', 1);
    p.forEach(q => c.dot(q[0], q[1], 5, FORCE));
    c.txt(c.X(-1.85), c.Y(1.3), `${n} objects`, WHITE, 14, 'left');
    c.txt(c.X(1.85), c.Y(1.3), `${pairCount(n).toLocaleString('en-US')} pairs`, LESSON, 14, 'right');
  },
  stats(_S: any, P: any) {
    const n = Number(P.n);
    return [['Pairs here', `${n} × ${n - 1} ÷ 2 = ${pairCount(n)}`], ['2,000 objects', pairCount(2000).toLocaleString('en-US')], ['20,000 objects', pairCount(20000).toLocaleString('en-US')]];
  },
};

const GRID_PTS = (() => { const r = rng(5); return Array.from({ length: 160 }, () => [r(), r()] as [number, number]); })();

VIZ.n1p1_grid = {
  ...STEP,
  title: 'A grid of boxes: only look next door',
  eq: 'box number = floor(position ÷ box side)  ·  box side = warning distance R',
  note: 'The orange dot is the object we are checking. Its circle is the warning distance R. Because each box is R wide, anything inside the circle must be in the same box or one of the 8 boxes around it (in 3D: 27 boxes). White dots are the only ones we measure; grey ones are never looked at. Green are the real close neighbours.',
  h: 420,
  params: [
    { k: 'R', label: 'Warning distance R (box side)', min: 0.08, max: 0.2, val: 0.125, step: 0.005 },
    { k: 'i', label: 'Which object', min: 0, max: 159, val: 111, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const R = Number(P.R), q = GRID_PTS[Number(P.i)], qi = cellIndex(q[0], R), qj = cellIndex(q[1], R);
    c.resize(); c.bg(); c.view(-0.02, 1.02, -0.02, 1.02, true);
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(227,179,65,.14)';
    ctx.fillRect(c.X((qi - 1) * R), c.Y((qj + 2) * R), c.X((qi + 2) * R) - c.X((qi - 1) * R), c.Y((qj - 1) * R) - c.Y((qj + 2) * R)); ctx.restore();
    for (let u = 0; u <= 1.0001; u += R) { c.path([[u, 0], [u, 1]], 'rgba(200,210,225,.18)', 1); c.path([[0, u], [1, u]], 'rgba(200,210,225,.18)', 1); }
    const circ: [number, number][] = []; for (let k = 0; k <= 60; k++) circ.push([q[0] + R * Math.cos(k * Math.PI / 30), q[1] + R * Math.sin(k * Math.PI / 30)]); c.path(circ, GOLD, 1.5);
    GRID_PTS.forEach((p, k) => {
      if (k === Number(P.i)) return;
      const near = Math.abs(cellIndex(p[0], R) - qi) <= 1 && Math.abs(cellIndex(p[1], R) - qj) <= 1, close = Math.hypot(p[0] - q[0], p[1] - q[1]) < R;
      c.dot(p[0], p[1], close ? 5 : 3.5, close ? UP : near ? WHITE : 'rgba(200,210,225,.3)');
    });
    c.dot(q[0], q[1], 6, FORCE);
  },
  stats(_S: any, P: any) {
    const R = Number(P.R), i = Number(P.i), q = GRID_PTS[i], qi = cellIndex(q[0], R), qj = cellIndex(q[1], R);
    let looked = 0, close = 0;
    GRID_PTS.forEach((p, k) => { if (k === i) return; if (Math.abs(cellIndex(p[0], R) - qi) <= 1 && Math.abs(cellIndex(p[1], R) - qj) <= 1) { looked++; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < R) close++; } });
    return [['Measured with the grid', `${looked} of 159`], ['Close neighbours found', `${close}`], ['This object\'s box', `(${qi}, ${qj})`]];
  },
};

const KD_PTS = (() => { const r = rng(21); return Array.from({ length: 64 }, () => [0.03 + 0.94 * r(), 0.03 + 0.94 * r()] as [number, number]); })();
/** Split a set of points at the median, alternating x and y, to the given depth. Returns the split lines. */
export function kdSplits(pts: [number, number][], depth: number) {
  const lines: { axis: number; at: number; lo: number; hi: number; level: number }[] = [];
  const go = (ps: [number, number][], level: number, box: [number, number, number, number]) => {
    if (level >= depth || ps.length < 2) return;
    const axis = level % 2, s = [...ps].sort((a, b) => a[axis] - b[axis]), m = s.length >> 1, at = (s[m - 1][axis] + s[m][axis]) / 2;
    lines.push({ axis, at, lo: axis === 0 ? box[1] : box[0], hi: axis === 0 ? box[3] : box[2], level });
    if (axis === 0) { go(s.slice(0, m), level + 1, [box[0], box[1], at, box[3]]); go(s.slice(m), level + 1, [at, box[1], box[2], box[3]]); }
    else { go(s.slice(0, m), level + 1, [box[0], box[1], box[2], at]); go(s.slice(m), level + 1, [box[0], at, box[2], box[3]]); }
  };
  go(pts, 0, [0, 0, 1, 1]);
  return lines;
}

VIZ.n1p1_kdtree = {
  ...STEP,
  title: 'A k-d tree: cut the crowd in half, again and again',
  eq: 'each cut splits a box at its middle point  ·  cuts take turns: across, then up, then across ...',
  note: 'Start with one box of 64 objects. The first cut splits them into two halves of 32. Each half is cut the other way, and so on. After 6 cuts every box holds one object. To find the neighbours of an object you only open the few boxes that touch its warning circle.',
  h: 420,
  params: [{ k: 'd', label: 'Levels of cuts', min: 0, max: 6, val: 2, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const d = Number(P.d), lines = kdSplits(KD_PTS, d), cols = [FORCE, BACK, UP, GOLD, LESSON, '#db61a2'];
    c.resize(); c.bg(); c.view(-0.02, 1.02, -0.02, 1.02, true);
    c.path([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], MUTED, 1.5);
    lines.slice().sort((a, b) => b.level - a.level).forEach(l => c.path(l.axis === 0 ? [[l.at, l.lo], [l.at, l.hi]] : [[l.lo, l.at], [l.hi, l.at]], cols[l.level], Math.max(1, 3 - l.level * 0.4)));
    KD_PTS.forEach(p => c.dot(p[0], p[1], 3.5, WHITE));
  },
  stats(_S: any, P: any) { const d = Number(P.d); return [['Boxes', `2 to the power ${d} = ${2 ** d}`], ['Objects per box', `64 ÷ ${2 ** d} = ${64 / 2 ** d}`]]; },
};

/* ------------------------------------------------------------------ cost and timing */

VIZ.n1p1_growth = {
  ...STEP,
  title: 'How the work grows with N',
  eq: 'every pair: grows like N²  ·  grid or tree: grows like N (or N log N)',
  note: 'Both curves are the work compared with N = 1,000, which counts as 1. Slide N up. The red curve (every pair) shoots up: double N and the work goes up 4 times. The green one (grid or tree, N log N) barely leaves the floor: double N and the work a little more than doubles.',
  h: 360,
  params: [{ k: 'N', label: 'Objects N', min: 1000, max: 50000, val: 20000, step: 1000 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const N = Number(P.N), sq = (n: number) => (n / 1000) ** 2, nl = (n: number) => (n * Math.log2(n)) / (1000 * Math.log2(1000));
    c.resize(); c.bg(); c.view(-3000, 53000, -250, 2750, false);
    c.path([[0, 0], [50000, 0]], MUTED, 1.3); c.path([[0, 0], [0, 2600]], MUTED, 1.3);
    for (const n of [10000, 20000, 30000, 40000, 50000]) c.txt(c.X(n), c.Y(0) + 6, n.toLocaleString('en-US'), MUTED, 11, 'center');
    for (const w of [1000, 2000]) c.txt(c.X(0) - 6, c.Y(w) - 7, w.toLocaleString('en-US'), MUTED, 11, 'right');
    const a: [number, number][] = [], b: [number, number][] = []; for (let n = 1000; n <= 50000; n += 500) { a.push([n, sq(n)]); b.push([n, nl(n)]); }
    c.path(a, RED, 2.4); c.path(b, UP, 2.4);
    c.dot(N, sq(N), 6, RED); c.dot(N, nl(N), 6, UP);
    c.txt(c.X(N) - 10, c.Y(sq(N)) - 8, `×${sq(N).toLocaleString('en-US', { maximumFractionDigits: 0 })}`, RED, 13, 'right');
    c.txt(c.X(N) + 4, c.Y(nl(N)) - 26, `×${nl(N).toFixed(0)}`, UP, 13, 'left');
  },
  stats(_S: any, P: any) {
    const N = Number(P.N), sq = (n: number) => (n / 1000) ** 2, nl = (n: number) => n * Math.log2(n);
    return [['Every pair, work ×', `${sq(N).toFixed(0)}`], ['Grid or tree, work ×', `${(nl(N) / nl(1000)).toFixed(1)}`], ['Double N: every pair', '× 4'], ['Double N: N log N', `× ${(nl(2 * N) / nl(N)).toFixed(2)}`]];
  },
};

const LL_N = [1000, 2000, 5000, 10000, 20000, 50000];
const LL_WOBBLE = [1.05, 0.96, 1.03, 0.98, 1.04, 0.97];
/** The pretend timings in the log-log picture: t = 0.002 × (N/1000)^p seconds, with a small fixed wobble. */
export const loglogTimes = (p: number) => LL_N.map((n, i) => 0.002 * (n / 1000) ** p * LL_WOBBLE[i]);

VIZ.n1p1_loglog = {
  ...STEP,
  title: 'Log-log axes turn a curve into a straight line',
  eq: 'time = c × N^p  ⇒  log(time) = p × log(N) + log(c)  ·  the slope is p',
  note: 'The dots are timings for six sizes N. On ordinary axes (axes = 0) a curve bends and you cannot read the power from it. Switch to log axes (axes = 1): each grid line is ten times the one before, and the dots fall on a straight line whose slope is the power p. Change p and read it back from the fitted slope.',
  h: 360,
  params: [
    { k: 'p', label: 'True power p', min: 1, max: 2, val: 2, step: 0.1 },
    { k: 'log', label: 'Axes: 0 ordinary, 1 log', min: 0, max: 1, val: 1, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const p = Number(P.p), lg = Number(P.log) > 0, t = loglogTimes(p);
    c.resize(); c.bg();
    if (lg) {
      c.view(2.75, 4.85, -3.3, 1.3, false);
      for (let e = 3; e <= 4.7; e += 1) { c.path([[e, -3], [e, 1]], 'rgba(200,210,225,.12)', 1); c.txt(c.X(e), c.Y(-3) + 6, Number(10 ** e).toLocaleString('en-US'), MUTED, 11, 'center'); }
      for (let e = -3; e <= 1; e += 1) { c.path([[3, e], [4.75, e]], 'rgba(200,210,225,.12)', 1); c.txt(c.X(3) - 6, c.Y(e) - 7, `${10 ** e} s`, MUTED, 11, 'right'); }
      const s = fitSlope(LL_N, t), mx = LL_N.reduce((a, n) => a + Math.log10(n), 0) / 6, my = t.reduce((a, v) => a + Math.log10(v), 0) / 6;
      c.path([[3, my + s * (3 - mx)], [4.75, my + s * (4.75 - mx)]], LESSON, 2);
      LL_N.forEach((n, i) => c.dot(Math.log10(n), Math.log10(t[i]), 5, FORCE));
      c.txt(c.X(3.05), c.Y(1.25), `fitted slope ${s.toFixed(2)}`, LESSON, 14, 'left');
    } else {
      const top = Math.max(...t) * 1.1;
      c.view(-3000, 53000, -top * 0.08, top * 1.12, false);
      c.path([[0, 0], [50000, 0]], MUTED, 1.3); c.path([[0, 0], [0, top]], MUTED, 1.3);
      for (const n of [10000, 30000, 50000]) c.txt(c.X(n), c.Y(0) + 6, n.toLocaleString('en-US'), MUTED, 11, 'center');
      LL_N.forEach((n, i) => c.dot(n, t[i], 5, FORCE));
      c.txt(c.X(1000), c.Y(top * 1.1), 'ordinary axes: a bend, no slope to read', WHITE, 14, 'left');
    }
  },
  stats(_S: any, P: any) { return [['Fitted slope', fitSlope(LL_N, loglogTimes(Number(P.p))).toFixed(2)], ['True power', Number(P.p).toFixed(1)]]; },
};

/* ------------------------------------------------------------------ closest approach and energy */

VIZ.n1p1_approach = {
  ...STEP,
  title: 'Closer, closer, then apart',
  eq: 'separation = position of B − position of A  ·  closest approach: where the distance stops shrinking',
  note: 'Top: A flies right, B flies up, both at 8 km/s, on paths that cross. Bottom: the distance between them against time. Slide the time. While the distance falls its slope is negative; after the closest moment it is positive. The closest moment is exactly where the slope is zero: a root.',
  h: 460,
  params: [
    { k: 't', label: 'Time', min: 0, max: 100, val: 30, step: 1, unit: ' s' },
    { k: 'm', label: 'Miss distance', min: 0, max: 60, val: 25, step: 1, unit: ' km' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const t = Number(P.t), { A0, vA, B0, vB } = approachSetup(Number(P.m));
    const pos = (p: [number, number], v: [number, number], s: number): [number, number] => [p[0] + v[0] * s, p[1] + v[1] * s];
    const dist = (s: number) => { const a = pos(A0, vA, s), b = pos(B0, vB, s); return Math.hypot(b[0] - a[0], b[1] - a[1]); };
    const ca = closest([B0[0] - A0[0], B0[1] - A0[1]], [vB[0] - vA[0], vB[1] - vA[1]]);
    c.resize(); c.bg();
    const top = c.H * 0.55;
    const o = c.pads(null, null, null, c.H - top);
    c.view(-420, 420, -260, 150, true);
    c.path([[-420, 0], [420, 0]], 'rgba(157,140,255,.25)', 1); c.path([[B0[0], -255], [B0[0], 150]], 'rgba(240,136,62,.25)', 1);
    const a = pos(A0, vA, t), b = pos(B0, vB, t);
    c.path([a, b], 'rgba(230,237,243,.5)', 1.2);
    c.dot(a[0], a[1], 6, LESSON); c.dot(b[0], b[1], 6, FORCE);
    c.txt(c.X(a[0]), c.Y(a[1]) - 22, 'A', LESSON, 13, 'center'); c.txt(c.X(b[0]) + 10, c.Y(b[1]) - 7, 'B', FORCE, 13, 'left');
    c.unpad(o);
    const o2 = c.pads(null, null, top + 10, null);
    c.view(-6, 104, -90, 760, false);
    c.path([[0, 0], [100, 0]], MUTED, 1.2); c.path([[0, 0], [0, 720]], MUTED, 1.2);
    for (const s of [0, 25, 50, 75, 100]) c.txt(c.X(s), c.Y(0) + 4, `${s} s`, MUTED, 11, 'center');
    c.txt(c.X(0) + 6, c.Y(740), 'distance, km', MUTED, 11, 'left');
    const curve: [number, number][] = []; for (let s = 0; s <= 100; s += 0.5) curve.push([s, dist(s)]); c.path(curve, WHITE, 2);
    c.path([[ca.t, 0], [ca.t, 560]], 'rgba(63,185,80,.5)', 1.2);
    const slope = (dist(t + 0.01) - dist(t - 0.01)) / 0.02;
    c.path([[t - 8, dist(t) - 8 * slope], [t + 8, dist(t) + 8 * slope]], slope < 0 ? RED : UP, 2.4);
    c.dot(t, dist(t), 6, slope < 0 ? RED : UP);
    c.txt(c.X(100), c.Y(740), slope < -1e-6 ? 'slope negative: getting closer' : slope > 1e-6 ? 'slope positive: moving apart' : 'slope zero: closest', slope < 0 ? RED : UP, 13, 'right');
    c.unpad(o2);
  },
  stats(_S: any, P: any) {
    const t = Number(P.t), { A0, vA, B0, vB } = approachSetup(Number(P.m));
    const r: [number, number] = [B0[0] - A0[0] + (vB[0] - vA[0]) * t, B0[1] - A0[1] + (vB[1] - vA[1]) * t];
    const ca = closest([B0[0] - A0[0], B0[1] - A0[1]], [vB[0] - vA[0], vB[1] - vA[1]]);
    return [['Distance now', `${Math.hypot(r[0], r[1]).toFixed(1)} km`], ['Closest at', `${ca.t.toFixed(1)} s`], ['Miss distance', `${ca.miss.toFixed(1)} km`], ['Relative speed', `${Math.hypot(8, 8).toFixed(2)} km/s`]];
  },
};

VIZ.n1p1_crossing = {
  ...STEP,
  title: 'How fast they meet depends on the angle',
  eq: 'relative speed = 2 × v × sin(angle ÷ 2)  ·  v = 7.67 km/s, both objects at 400 km',
  note: 'Both objects move at the same orbital speed, 7.67 km/s. Purple is A, orange is B. The white arrow is how B moves as seen from A: the difference of the two. Paths at a small angle meet gently. Crossing at 90° they meet at 10.85 km/s; head on, at 180°, at twice the orbital speed.',
  h: 380,
  params: [{ k: 'th', label: 'Angle between the paths', min: 0, max: 180, val: 90, step: 5, unit: '°' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const th = rad(Number(P.th)), v = 7.67;
    c.resize(); c.bg(); c.view(-9, 9, -2.5, 9, true);
    const A: [number, number] = [0, v], B: [number, number] = [v * Math.sin(th), v * Math.cos(th)];
    arrow(c, 0, 0, A[0], A[1], LESSON, 'A', 3.5, -1);
    arrow(c, 0, 0, B[0], B[1], FORCE, 'B', 3.5, Number(P.th) > 90 ? -1 : 1);
    if (Number(P.th) > 0) arrow(c, A[0], A[1], B[0], B[1], WHITE, `${relSpeed(v, Number(P.th)).toFixed(2)} km/s`, 2.5, 1);
    c.dot(0, 0, 4, MUTED);
  },
  stats(_S: any, P: any) {
    const vr = relSpeed(7672.6, Number(P.th)), m = steelBallG(1) / 1000, E = kineticJ(m, vr);
    return [['Relative speed', `${(vr / 1000).toFixed(2)} km/s`], ['A 4.08 g bolt at that speed', `${(E / 1000).toFixed(0)} kJ`], ['In grams of TNT', `${(E / TNT_J_PER_G).toFixed(1)} g`]];
  },
};
