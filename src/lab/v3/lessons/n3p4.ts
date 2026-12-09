/**
 * Interactive lesson pictures for project n3p4 (The Drug Is Losing). Every widget name starts with 'n3p4_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; those functions are exported and tested
 * in tests/lessons_n3p4.test.ts.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, LESSON, FORCE, UP, BACK, MUTED, rng, gaussian } from '../lessons01.js';

export type { VizCtx };
const RED = '#f85149', GOLD = '#e3b341', TEXT = '#e6edf3';

/* ------------------------------------------------------------------ the maths */

/** Cells after a number of hours, doubling every tdMin minutes. */
export function doubled(n0: number, hours: number, tdMin: number) { return n0 * 2 ** ((hours * 60) / tdMin); }
/** The exact logistic curve n(t) = K n0 e^(rt) / (K + n0 (e^(rt) − 1)). */
export function logisticExact(r: number, K: number, n0: number, t: number) { const e = Math.exp(r * t); return (K * n0 * e) / (K + n0 * (e - 1)); }
/** Time for the logistic curve to reach K/2: e^(rt) = K/n0 − 1. */
export function halfKTime(r: number, K: number, n0: number) { return Math.log(K / n0 - 1) / r; }
/** Decay rate k from a half-life: k = ln 2 / t½. */
export function decayRate(halfLife: number) { return Math.LN2 / halfLife; }
/** Kill rate per hour: kmax × x^h / (1 + x^h), with x = C / MIC. At C = MIC it is kmax / 2. */
export function killRate(C: number, mic: number, kmax = 1.6, h = 1) { const x = (Math.max(C, 0) / mic) ** h; return (kmax * x) / (1 + x); }
/** Drug concentration sampled every dt hours: a jump of D at each dose (every tau hours), exponential decay in between. */
export function sawtooth(D: number, tau: number, halfLife: number, T: number, dt = 0.02) {
  const k = decayRate(halfLife), out: [number, number][] = []; let C = 0, next = 0;
  const n = Math.round(T / dt);
  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    if (t >= next - 1e-9) { C += D; next += tau; }
    out.push([t, C]);
    C *= Math.exp(-k * dt);
  }
  return out;
}
/** Hours spent above a level, from a sampled curve. */
export function timeAbove(samples: [number, number][], level: number) {
  let s = 0; for (let i = 1; i < samples.length; i++) if (samples[i - 1][1] > level) s += samples[i][0] - samples[i - 1][0];
  return s;
}
/** One explicit Euler step on y′ = −k y multiplies y by this. */
export const explicitMultiplier = (kdt: number) => 1 - kdt;
/** One backward (implicit) Euler step on y′ = −k y multiplies y by this. */
export const implicitMultiplier = (kdt: number) => 1 / (1 + kdt);
/** Explicit Euler is stable on y′ = −k y only while dt < 2 / k. */
export const explicitLimit = (k: number) => 2 / k;

/** Two strains sharing one dish (or, if shared = false, wrongly each with its own room). Euler with a small step. */
export function twoStrains(cost: number, shared: boolean, T = 30, dt = 0.01, mu = 1e-6, r = 0.8, K = 1e9, n0 = 1e6) {
  let s = n0, q = n0; const out: [number, number, number][] = [[0, s, q]];
  const n = Math.round(T / dt);
  for (let i = 1; i <= n; i++) {
    const roomS = shared ? 1 - (s + q) / K : 1 - s / K, roomR = shared ? 1 - (s + q) / K : 1 - q / K;
    const ds = r * s * roomS - mu * s + mu * q, dq = (r - cost) * q * roomR + mu * s - mu * q;
    s += dt * ds; q += dt * dq;
    if (i % 10 === 0) out.push([i * dt, s, q]);
  }
  return out;
}

/* Lotka-Volterra, with an optional carrying capacity K for the prey (K = Infinity is the classic model). */
export const LV = { a: 1.0, b: 0.1, g: 1.5, d: 0.075 };
export function lvRate(x: number, y: number, K = Infinity): [number, number] {
  return [LV.a * x * (1 - x / K) - LV.b * x * y, LV.d * x * y - LV.g * y];
}
export function lvEuler(x: number, y: number, dt: number, K = Infinity): [number, number] { const [fx, fy] = lvRate(x, y, K); return [x + dt * fx, y + dt * fy]; }
export function lvRK4(x: number, y: number, dt: number, K = Infinity): [number, number] {
  const k1 = lvRate(x, y, K), k2 = lvRate(x + dt / 2 * k1[0], y + dt / 2 * k1[1], K);
  const k3 = lvRate(x + dt / 2 * k2[0], y + dt / 2 * k2[1], K), k4 = lvRate(x + dt * k3[0], y + dt * k3[1], K);
  return [x + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), y + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
}
/** The quantity the classic model never changes: V = δx − γ ln x + βy − α ln y. */
export function lvV(x: number, y: number) { return LV.d * x - LV.g * Math.log(x) + LV.b * y - LV.a * Math.log(y); }
/** The balance point: x = γ/δ, y = (α/β)(1 − x/K). */
export function lvBalance(K = Infinity): [number, number] { const x = LV.g / LV.d; return [x, (LV.a / LV.b) * (1 - x / K)]; }

/**
 * The toy two-drug model behind the schedule picture. Hours. Strains: sensitive, resists A, resists B.
 * mode 0 = drug A only, 1 = cycle A and B every `period` hours, 2 = both at half dose.
 */
export function scheduleRun(mode: number, period: number, cost: number, D = 8, T = 720, dt = 0.05, mu = 1e-6) {
  const K = 1e9, r = 0.8, lo = 1, hi = 16, tau = 8, dec = Math.exp(-decayRate(4) * dt);
  let n = [1e8, 1e4, 1e4], CA = 0, CB = 0, next = 0;
  const hist: number[][] = [[0, ...n, 0, 0]];
  const steps = Math.round(T / dt);
  for (let i = 0; i < steps; i++) {
    const t = i * dt;
    if (t >= next - 1e-9) {
      if (mode === 0) CA += D;
      else if (mode === 1) { if (Math.floor(t / period) % 2 === 0) CA += D; else CB += D; }
      else { CA += D / 2; CB += D / 2; }
      next += tau;
    }
    const room = 1 - (n[0] + n[1] + n[2]) / K;
    const micA = [lo, hi, lo], micB = [lo, lo, hi], rr = [r, r - cost, r - cost];
    const mut = [mu * (-2 * n[0] + n[1] + n[2]), mu * (n[0] - n[1]), mu * (n[0] - n[2])];
    n = n.map((v, j) => { const w = v + dt * (rr[j] * v * room - (killRate(CA, micA[j]) + killRate(CB, micB[j])) * v + mut[j]); return w < 1 ? 0 : w; });
    CA *= dec; CB *= dec;
    if ((i + 1) % 20 === 0) hist.push([(i + 1) * dt, ...n, CA, CB]);
  }
  const tot = n[0] + n[1] + n[2];
  return { hist, total: tot, resistantFraction: tot > 0 ? (n[1] + n[2]) / tot : 0 };
}

/** How many dots to draw, and how many of them resistant, for a colony of `total` cells at `perDot` cells a dot. */
export function colonyDots(total: number, resistantFraction: number, perDot: number) {
  const dots = Math.round(total / perDot); return { dots, resistant: Math.round(dots * resistantFraction) };
}

const sci = (v: number) => (v === 0 ? '0' : v.toExponential(2).replace('e+', 'e'));
const lg = (v: number) => (v >= 1 ? Math.log10(v) : NaN);
/** Draw a series that may vanish (log of 0): split into pieces wherever it is missing. */
function pieces(c: VizCtx, pts: [number, number][], col: string, w = 2.4) {
  let run: [number, number][] = [];
  for (const p of pts) { if (Number.isFinite(p[1])) run.push(p); else { c.path(run, col, w); run = []; } }
  c.path(run, col, w);
}
const dashed = (c: VizCtx, pts: [number, number][], col: string, w = 1.6) => { c.ctx.save(); c.ctx.setLineDash([6, 5]); c.path(pts, col, w); c.ctx.restore(); };

/* ------------------------------------------------------------------ step 1: doubling */
VIZ.n3p4_doubling = {
  ...STEP,
  title: 'Doubling: slow, slow, then everything',
  eq: 'cells = start × 2^(number of doublings)  ·  doublings = minutes ÷ doubling time',
  note: 'One cell, doubling on a fixed timer. For hours the line hugs the floor; then it shoots past a billion, the most a lab dish of broth can hold. Nothing in the rule says stop. Drag the hours and the doubling time.',
  h: 320,
  params: [
    { k: 'hrs', label: 'Hours', min: 1, max: 12, val: 10, step: 0.5, unit: ' h' },
    { k: 'td', label: 'Doubling time', min: 15, max: 60, val: 20, step: 5, unit: ' min' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const H = Number(P.hrs), td = Number(P.td), top = 1.6e9;
    c.view(0, 12, 0, top); c.grid(6, 4); c.axes('hours', 'cells'); c.ticks(v => v.toFixed(0), v => (v / 1e9).toFixed(1) + 'e9');
    dashed(c, [[0, 1e9], [12, 1e9]], GOLD); c.txt(c.X(0.3), c.Y(1e9) - 18, 'a full dish: about 1e9 cells', GOLD, 12, 'left');
    const pts: [number, number][] = []; for (let t = 0; t <= H + 1e-9; t += 0.02) pts.push([t, Math.min(doubled(1, t, td), top * 1.2)]);
    c.path(pts, LESSON, 2.6);
    const n = doubled(1, H, td); c.dot(H, Math.min(n, top), 6, FORCE);
    c.chip(c.X(Math.min(H, 7.5)) + 10, c.Y(Math.min(n, top)) + (n > top * 0.8 ? 14 : -28), `${(H * 60 / td).toFixed(0)} doublings → ${n >= 1e5 ? sci(n) : Math.round(n).toLocaleString('en-US')}`, FORCE);
  },
  stats(_S: any, P: any) { const H = Number(P.hrs), td = Number(P.td), d = H * 60 / td; return [['Doublings', `${H * 60} ÷ ${td} = ${d.toFixed(1)}`], ['Cells', `2^${d.toFixed(1)} = ${sci(doubled(1, H, td))}`]]; },
};

/* ------------------------------------------------------------------ step 2: the exact logistic curve */
VIZ.n3p4_logistic = {
  ...STEP,
  title: 'The S-curve, worked out exactly',
  eq: 'n(t) = K n0 e^(rt) ÷ (K + n0 (e^(rt) − 1))  ·  half of K when e^(rt) = K/n0 − 1',
  note: 'Purple is the exact logistic curve; the dashed line is plain exponential growth with the same r. They agree while the dish is nearly empty, then the logistic one bends over at K. The orange dot marks the moment it reaches half of K.',
  h: 330,
  params: [
    { k: 'r', label: 'Growth rate r', min: 0.3, max: 1.5, val: 0.8, step: 0.05, unit: ' per hour' },
    { k: 'p', label: 'Start n0 = 10^p cells', min: 3, max: 8, val: 6, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const r = Number(P.r), n0 = 10 ** Number(P.p), K = 1e9, T = 32;
    c.view(0, T, 0, 1.35e9); c.grid(6, 4); c.axes('hours', 'cells'); c.ticks(v => v.toFixed(0), v => (v / 1e9).toFixed(1) + 'e9');
    dashed(c, [[0, K], [T, K]], GOLD); c.txt(c.X(T) - 4, c.Y(K) - 18, 'K = 1e9', GOLD, 12, 'right');
    const ex: [number, number][] = [], lo: [number, number][] = [];
    for (let t = 0; t <= T; t += 0.05) { const e = n0 * Math.exp(r * t); if (e < 1.5e9) ex.push([t, e]); lo.push([t, logisticExact(r, K, n0, t)]); }
    dashed(c, ex, MUTED, 1.8); c.path(lo, LESSON, 2.6);
    const th = halfKTime(r, K, n0); c.dot(th, K / 2, 6, FORCE);
    c.txt(c.X(th) + 10, c.Y(K / 2) + 4, `half of K at ${th.toFixed(2)} h`, FORCE, 13, 'left');
  },
  stats(_S: any, P: any) { const r = Number(P.r), n0 = 10 ** Number(P.p); return [['Half of K at', `ln(${(1e9 / n0 - 1).toFixed(0)}) ÷ ${r} = ${halfKTime(r, 1e9, n0).toFixed(2)} h`], ['n at 10 h', sci(logisticExact(r, 1e9, n0, 10))]]; },
};

/* ------------------------------------------------------------------ step 3: strains sharing one dish */
VIZ.n3p4_strains = {
  ...STEP,
  title: 'Two strains, one dish',
  eq: 'room = 1 − (all cells) ÷ K  ·  each strain grows by its own r × its own cells × room',
  note: 'Blue is the ordinary strain (r = 0.8 per hour), orange the resistant one, which pays a fitness cost. Both start at a million cells. Set "share the room" to 0 to see the classic bug: each strain only looks at itself, and together they grow past K.',
  h: 330,
  params: [
    { k: 'cost', label: 'Fitness cost of resistance', min: 0, max: 0.3, val: 0.1, step: 0.01, unit: ' per hour' },
    { k: 'sh', label: 'Share the room? (1 yes, 0 the bug)', min: 0, max: 1, val: 1, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const h = twoStrains(Number(P.cost), Number(P.sh) > 0, 32), T = 32;
    c.view(0, T, 0, 2.3e9); c.grid(6, 4); c.axes('hours', 'cells'); c.ticks(v => v.toFixed(0), v => (v / 1e9).toFixed(1) + 'e9');
    dashed(c, [[0, 1e9], [T, 1e9]], GOLD); c.txt(c.X(0) + 6, c.Y(1e9) - 18, 'K', GOLD, 12, 'left');
    c.path(h.map(p => [p[0], p[1] + p[2]] as [number, number]), TEXT, 1.6);
    c.path(h.map(p => [p[0], p[1]] as [number, number]), BACK, 2.6);
    c.path(h.map(p => [p[0], p[2]] as [number, number]), FORCE, 2.6);
    c.legend([['ordinary', BACK], ['resistant', FORCE], ['total', TEXT]]);
  },
  stats(_S: any, P: any) { const h = twoStrains(Number(P.cost), Number(P.sh) > 0, 32), e = h[h.length - 1]; return [['Total after 32 h', sci(e[1] + e[2])], ['Resistant share', `${(100 * e[2] / (e[1] + e[2])).toFixed(1)}%`], ['Past K?', e[1] + e[2] > 1.001e9 ? 'yes: a bug' : 'no']]; },
};

/* ------------------------------------------------------------------ step 4: half-life */
VIZ.n3p4_halflife = {
  ...STEP,
  title: 'Half gone, every half-life',
  eq: 'C = C0 × e^(−k t)  ·  k = ln 2 ÷ half-life',
  note: 'One dose at time 0, then nothing. Every half-life the level halves: the dots mark 1, 2, 3, 4 half-lives. A longer half-life stretches the curve sideways; the halving pattern stays the same.',
  h: 320,
  params: [
    { k: 'th', label: 'Half-life', min: 1, max: 8, val: 4, step: 0.5, unit: ' h' },
    { k: 'c0', label: 'Starting level C0', min: 2, max: 16, val: 8, step: 1, unit: ' mg/L' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const th = Number(P.th), c0 = Number(P.c0), k = decayRate(th), T = 24;
    c.view(0, T, 0, 18); c.grid(6, 3); c.axes('hours', 'mg/L'); c.ticks(v => v.toFixed(0), v => v.toFixed(0));
    const pts: [number, number][] = []; for (let t = 0; t <= T; t += 0.05) pts.push([t, c0 * Math.exp(-k * t)]);
    c.path(pts, LESSON, 2.6);
    for (let j = 1; j <= 4 && j * th <= T; j++) { const y = c0 / 2 ** j; c.path([[j * th, 0], [j * th, y]], 'rgba(200,210,225,.25)', 1); c.dot(j * th, y, 5, FORCE); c.txt(c.X(j * th) + 6, c.Y(y) - 18, j < 3 ? `${y.toFixed(1)}` : `${y.toFixed(2)}`, FORCE, 12, 'left'); }
  },
  stats(_S: any, P: any) { const th = Number(P.th); return [['k = ln 2 ÷ half-life', `0.693 ÷ ${th} = ${decayRate(th).toFixed(4)} per hour`]]; },
};

/* ------------------------------------------------------------------ step 4: kill rate */
VIZ.n3p4_kill = {
  ...STEP,
  title: 'More drug, faster killing, up to a limit',
  eq: 'kill = kmax × x ÷ (1 + x)  ·  x = C ÷ MIC  ·  kmax = 1.6 per hour',
  note: 'Blue: an ordinary strain with MIC 1 mg/L. Orange: a resistant strain with MIC 16 mg/L. The red line is the growth rate, 0.8 per hour. Where a curve is above the red line, that strain shrinks. Each curve crosses the red line exactly at its own MIC.',
  h: 320,
  params: [{ k: 'C', label: 'Drug level C', min: 0, max: 40, val: 3, step: 0.5, unit: ' mg/L' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const C = Number(P.C);
    c.view(0, 40, 0, 1.75); c.grid(8, 4); c.axes('mg/L', 'kill per hour'); c.ticks(v => v.toFixed(0), v => v.toFixed(1));
    c.path([[0, 0.8], [40, 0.8]], RED, 1.6); c.txt(c.X(40) - 4, c.Y(0.8) + 4, 'growth 0.8', RED, 12, 'right');
    const a: [number, number][] = [], b: [number, number][] = []; for (let x = 0; x <= 40; x += 0.1) { a.push([x, killRate(x, 1)]); b.push([x, killRate(x, 16)]); }
    c.path(a, BACK, 2.6); c.path(b, FORCE, 2.6);
    c.path([[C, 0], [C, 1.75]], 'rgba(200,210,225,.35)', 1);
    c.dot(C, killRate(C, 1), 6, BACK); c.dot(C, killRate(C, 16), 6, FORCE);
    c.legend([['MIC 1', BACK], ['MIC 16', FORCE]]);
  },
  stats(_S: any, P: any) { const C = Number(P.C), s = killRate(C, 1), q = killRate(C, 16); return [['Ordinary: kill', `${s.toFixed(2)} → ${s > 0.8 ? 'shrinks' : 'grows'}`, BACK], ['Resistant: kill', `${q.toFixed(2)} → ${q > 0.8 ? 'shrinks' : 'grows'}`, FORCE]]; },
};

/* ------------------------------------------------------------------ step 4: doses make a sawtooth */
VIZ.n3p4_sawtooth = {
  ...STEP,
  title: 'Doses make a sawtooth',
  eq: 'at each dose: C = C + D  ·  between doses: C halves every half-life',
  note: 'Three doses a day. Each dose jumps the level up; between doses it decays. The dashed lines are the MICs of the two strains. The time above each line is what decides whether that strain is losing.',
  h: 330,
  params: [
    { k: 'D', label: 'Dose D', min: 2, max: 20, val: 8, step: 1, unit: ' mg/L' },
    { k: 'tau', label: 'Hours between doses', min: 4, max: 12, val: 8, step: 1, unit: ' h' },
    { k: 'th', label: 'Half-life', min: 1, max: 8, val: 4, step: 0.5, unit: ' h' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const s = sawtooth(Number(P.D), Number(P.tau), Number(P.th), 23.98);
    const top = Math.max(21, Math.ceil(Math.max(...s.map(p => p[1])) * 1.12 / 3) * 3);
    c.view(0, 24, 0, top); c.grid(6, 4); c.axes('hours', 'mg/L'); c.ticks(v => v.toFixed(0), v => v.toFixed(0));
    dashed(c, [[0, 1], [24, 1]], BACK); c.txt(c.X(24) - 4, c.Y(1) - 17, 'MIC 1', BACK, 12, 'right');
    dashed(c, [[0, 16], [24, 16]], FORCE); c.txt(c.X(24) - 4, c.Y(16) - 17, 'MIC 16', FORCE, 12, 'right');
    c.path(s, LESSON, 2.6);
  },
  stats(_S: any, P: any) {
    const s = sawtooth(Number(P.D), Number(P.tau), Number(P.th), 24);
    return [['Above MIC 1', `${timeAbove(s, 1).toFixed(1)} of 24 h`, BACK], ['Above MIC 16', `${timeAbove(s, 16).toFixed(1)} of 24 h`, FORCE]];
  },
};

/* ------------------------------------------------------------------ step 5: explicit Euler, step by step */
VIZ.n3p4_multiplier = {
  ...STEP,
  title: 'Each step multiplies by the same number',
  eq: 'explicit Euler on y′ = −k y:  y_new = (1 − k dt) × y',
  note: 'The white curve is the true answer: a smooth fall to zero. The orange dots are explicit Euler, one per step. Below k dt = 1 they fall smoothly; between 1 and 2 they flip sides but shrink; past 2 they flip and grow.',
  h: 330,
  params: [{ k: 'kdt', label: 'k × dt', min: 0.1, max: 2.4, val: 0.5, step: 0.05 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const kdt = Number(P.kdt), m = explicitMultiplier(kdt), N = 16;
    c.view(0, N, -3, 3); c.grid(8, 3); c.axes('step number', 'y'); c.ticks(v => v.toFixed(0), v => v.toFixed(1));
    const ex: [number, number][] = []; for (let s = 0; s <= N; s += 0.05) ex.push([s, Math.exp(-kdt * s)]);
    c.path(ex, TEXT, 1.8);
    let y = 1; const pts: [number, number][] = [];
    for (let i = 0; i <= N; i++) { pts.push([i, Math.max(-3, Math.min(3, y))]); y *= m; }
    c.path(pts, 'rgba(240,136,62,.45)', 1.4); pts.forEach(p => c.dot(p[0], p[1], 4.5, FORCE));
    c.chip(c.X(N * 0.45), c.pad.t + 4, `multiplier 1 − k dt = ${m.toFixed(2)}`, Math.abs(m) < 1 ? UP : RED);
  },
  stats(_S: any, P: any) { const m = explicitMultiplier(Number(P.kdt)); return [['Multiplier', m.toFixed(2)], ['After 16 steps', (m ** 16).toPrecision(3)], ['', Math.abs(m) < 1 ? 'shrinks: stable' : 'grows: unstable', Math.abs(m) < 1 ? UP : RED]]; },
};

/* ------------------------------------------------------------------ step 6: one explicit and one implicit step */
VIZ.n3p4_backstep = {
  ...STEP,
  title: 'Slope from where you are, or from where you land',
  eq: 'explicit: y_new = y + dt × f(y_old)  ·  implicit: y_new = y + dt × f(y_new) → y_new = y ÷ (1 + k dt)',
  note: 'One step on y′ = −k y from y = 1. Orange uses the slope at the start and follows it: with a big step it dives far below zero. Green chooses the landing point whose own slope, drawn back to the start, passes through y = 1. It can never cross zero.',
  h: 340,
  params: [{ k: 'kdt', label: 'k × dt', min: 0.2, max: 4, val: 2.5, step: 0.1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const kdt = Number(P.kdt), e = explicitMultiplier(kdt), im = implicitMultiplier(kdt);
    c.view(-0.08, 1.25, -3.3, 1.4); c.grid(5, 4); c.axes('steps', 'y'); c.ticks(v => v.toFixed(1), v => v.toFixed(1));
    const ex: [number, number][] = []; for (let s = 0; s <= 1.2; s += 0.01) ex.push([s, Math.exp(-kdt * s)]);
    c.path(ex, TEXT, 1.6);
    c.path([[0, 1], [1, e]], FORCE, 2.4); c.dot(1, e, 6, FORCE);
    c.path([[0, 1], [1, im]], UP, 2.4); c.dot(1, im, 6, UP); c.dot(0, 1, 5, TEXT);
    c.txt(c.X(1) + 10, c.Y(e) - 7, `explicit ${e.toFixed(2)}`, FORCE, 13, 'left');
    c.txt(c.X(1) + 10, c.Y(im) - (Math.abs(im - e) < 0.35 ? 22 : 7), `implicit ${im.toFixed(2)}`, UP, 13, 'left');
  },
  stats(_S: any, P: any) { const kdt = Number(P.kdt); return [['Explicit: 1 − k dt', explicitMultiplier(kdt).toFixed(3), FORCE], ['Implicit: 1 ÷ (1 + k dt)', implicitMultiplier(kdt).toFixed(3), UP]]; },
};

/* ------------------------------------------------------------------ step 7: the phase plane */
VIZ.n3p4_phase = {
  ...STEP,
  title: 'Prey across, predators up',
  eq: 'dx/dt = αx(1 − x/K) − βxy  ·  dy/dt = δxy − γy  ·  α = 1, β = 0.1, γ = 1.5, δ = 0.075',
  note: 'Each small arrow shows which way the populations move from that point. The purple line is one run, started at 30 prey and 6 predators, solved with RK4. With no ceiling (K at the far right, "none") it goes round the same loop for ever. Lower K and the loop becomes a spiral into the balance point, the white cross.',
  h: 380,
  params: [{ k: 'K', label: 'Prey ceiling K (far right = none)', min: 30, max: 400, val: 400, step: 10 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const Kp = Number(P.K), K = Kp >= 400 ? Infinity : Kp;
    c.view(0, 60, 0, 36); c.grid(6, 4); c.axes('prey x', 'predators y'); c.ticks(v => v.toFixed(0), v => v.toFixed(0));
    for (let x = 4; x < 60; x += 6) for (let y = 3; y < 36; y += 4.5) {
      const [fx, fy] = lvRate(x, y, K), sx = fx * (c.X(1) - c.X(0)), sy = -fy * (c.Y(0) - c.Y(1)), L = Math.hypot(sx, sy) || 1;
      const X0 = c.X(x), Y0 = c.Y(y), X1 = X0 + sx / L * 12, Y1 = Y0 + sy / L * 12;
      const ctx = c.ctx; ctx.save(); ctx.strokeStyle = 'rgba(200,210,225,.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke();
      ctx.beginPath(); ctx.arc(X1, Y1, 1.8, 0, 7); ctx.fillStyle = 'rgba(200,210,225,.6)'; ctx.fill(); ctx.restore();
    }
    let p: [number, number] = [30, 6]; const pts: [number, number][] = [p];
    for (let i = 0; i < 4000; i++) { p = lvRK4(p[0], p[1], 0.01, K); pts.push(p); }
    c.path(pts, LESSON, 2.4); c.dot(30, 6, 5, FORCE);
    const [bx, by] = lvBalance(K); const ctx = c.ctx; ctx.save(); ctx.strokeStyle = TEXT; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(c.X(bx) - 7, c.Y(by)); ctx.lineTo(c.X(bx) + 7, c.Y(by)); ctx.moveTo(c.X(bx), c.Y(by) - 7); ctx.lineTo(c.X(bx), c.Y(by) + 7); ctx.stroke(); ctx.restore();
  },
  stats(_S: any, P: any) { const Kp = Number(P.K), K = Kp >= 400 ? Infinity : Kp, [bx, by] = lvBalance(K); return [['Prey ceiling', K === Infinity ? 'none' : `${Kp}`], ['Balance point', `(${bx.toFixed(1)}, ${by.toFixed(2)})`]]; },
};

/* ------------------------------------------------------------------ step 7: the conserved quantity drifts */
export function lvDrift(method: 'euler' | 'rk4', dt: number, T = 20) {
  let p: [number, number] = [30, 6]; const V0 = lvV(p[0], p[1]), loop: [number, number][] = [p], drift: [number, number][] = [[0, 0]];
  const n = Math.round(T / dt);
  for (let i = 1; i <= n; i++) { p = method === 'euler' ? lvEuler(p[0], p[1], dt) : lvRK4(p[0], p[1], dt); if (!(p[0] > 0 && p[1] > 0)) break; loop.push(p); drift.push([i * dt, lvV(p[0], p[1]) - V0]); }
  return { loop, drift, V0, end: drift[drift.length - 1][1] };
}
VIZ.n3p4_lvdrift = {
  ...STEP,
  title: 'A number that should never change',
  eq: 'V = δx − γ ln x + βy − α ln y  ·  the true orbit keeps V fixed',
  note: 'The same start (30 prey, 6 predators) for 20 time units, solved two ways with the same step. Orange is Euler: its loop spirals outwards and V climbs. Green is RK4: it stays on one loop. Make the step smaller and watch Euler\'s drift shrink slowly, RK4\'s almost vanish.',
  h: 360,
  params: [{ k: 'dt', label: 'Step dt', min: 0.005, max: 0.1, val: 0.05, step: 0.005 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const dt = Number(P.dt), e = lvDrift('euler', dt), r = lvDrift('rk4', dt);
    c.view(0, 80, 0, 45); c.grid(4, 3); c.axes('prey x', 'predators y'); c.ticks(v => v.toFixed(0), v => v.toFixed(0));
    c.path(e.loop, FORCE, 1.6); c.path(r.loop, UP, 2.6);
    c.legend([['Euler', FORCE], ['RK4', UP]]);
  },
  stats(_S: any, P: any) { const dt = Number(P.dt), e = lvDrift('euler', dt), r = lvDrift('rk4', dt); return [['Start V', e.V0.toFixed(4)], ['Euler drift in V', e.end.toExponential(2), FORCE], ['RK4 drift in V', r.end.toExponential(2), UP]]; },
};

/* ------------------------------------------------------------------ step 8: one treatment schedule */
const MODES = ['drug A only', 'cycling A and B', 'both at half dose'];
VIZ.n3p4_schedule = {
  ...STEP,
  title: 'Thirty days of treatment',
  eq: 'three strains: ordinary, resists A, resists B  ·  dose every 8 h, half-life 4 h  ·  a strain below 1 cell is gone',
  note: 'A toy model, not a drug. Lines are populations on a log scale: 9 means a billion cells. The strip at the bottom shows which drug is in the body. Try each schedule, then raise the fitness cost or shorten the cycling period. Read both numbers under the picture.',
  h: 360,
  params: [
    { k: 'mode', label: 'Schedule (0 A only, 1 cycle, 2 both)', min: 0, max: 2, val: 0, step: 1 },
    { k: 'per', label: 'Cycling period', min: 24, max: 240, val: 72, step: 24, unit: ' h' },
    { k: 'cost', label: 'Fitness cost', min: 0, max: 0.4, val: 0.1, step: 0.02, unit: ' per hour' },
    { k: 'D', label: 'Dose D', min: 1, max: 12, val: 8, step: 1, unit: ' mg/L' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const run = scheduleRun(Number(P.mode), Number(P.per), Number(P.cost), Number(P.D));
    c.pad.l = 66; c.view(0, 30, -3, 12); c.grid(6, 4); c.axes('days', 'log₁₀ cells'); c.ticks(v => v.toFixed(0), v => (v < -0.5 ? '' : v.toFixed(0)));
    const H = run.hist, ctx = c.ctx;
    for (let i = 1; i < H.length; i++) {
      const x0 = c.X(H[i - 1][0] / 24), x1 = c.X(H[i][0] / 24), a = Math.min(1, H[i][4] / 10), b = Math.min(1, H[i][5] / 10);
      ctx.fillStyle = `rgba(240,136,62,${a.toFixed(2)})`; ctx.fillRect(x0, c.Y(-0.6), x1 - x0 + 0.5, c.Y(-1.6) - c.Y(-0.6));
      ctx.fillStyle = `rgba(57,208,216,${b.toFixed(2)})`; ctx.fillRect(x0, c.Y(-1.8), x1 - x0 + 0.5, c.Y(-2.8) - c.Y(-1.8));
    }
    c.chip(8, c.Y(-1.1) - 7, 'drug A', FORCE); c.chip(8, c.Y(-2.3) - 7, 'drug B', '#39d0d8');
    const cols = [BACK, FORCE, '#39d0d8'];
    for (let j = 0; j < 3; j++) pieces(c, H.map(h => [h[0] / 24, lg(h[1 + j])] as [number, number]), cols[j]);
    c.legend([['ordinary', BACK], ['resists A', FORCE], ['resists B', '#39d0d8']]);
  },
  stats(_S: any, P: any) { const run = scheduleRun(Number(P.mode), Number(P.per), Number(P.cost), Number(P.D)); return [['Schedule', MODES[Number(P.mode)]], ['Total at day 30', sci(run.total)], ['Resistant fraction', `${(100 * run.resistantFraction).toFixed(1)}%`]]; },
};

/* ------------------------------------------------------------------ step 10: drawing a colony with fewer dots */
VIZ.n3p4_colony = {
  ...STEP,
  title: 'A billion cells, drawn with a few thousand dots',
  eq: 'dots = cells ÷ cells per dot  ·  orange dots = dots × resistant fraction',
  note: 'Each dot stands for many cells. Lower the total and the cloud thins; raise the resistant fraction and orange takes over. The positions are made up, because the model has no space in it: only the counts and colours carry information.',
  h: 340,
  params: [
    { k: 'tot', label: 'Total cells, ×1e8', min: 0.5, max: 10, val: 10, step: 0.5 },
    { k: 'fr', label: 'Resistant fraction', min: 0, max: 100, val: 3, step: 1, unit: '%' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const { dots, resistant } = colonyDots(Number(P.tot) * 1e8, Number(P.fr) / 100, 5e5);
    c.view(-1.25, 1.25, -1.1, 1.1, true);
    const ctx = c.ctx; ctx.save(); ctx.strokeStyle = 'rgba(200,210,225,.3)'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.ellipse(c.X(0), c.Y(0), c.X(1.05) - c.X(0), c.Y(0) - c.Y(1.05), 0, 0, 7); ctx.stroke(); ctx.restore();
    const r = rng(5);
    for (let i = 0; i < dots; i++) {
      let x = 0, y = 0; do { x = gaussian(r, 0.38); y = gaussian(r, 0.38); } while (x * x + y * y > 1);
      // resistant cells sit together in one patch, so the colour reads as a region
      const isR = i >= dots - resistant; const px = isR ? 0.45 + x * 0.55 : x, py = isR ? 0.2 + y * 0.55 : y;
      c.dot(Math.max(-1, Math.min(1, px)), Math.max(-1, Math.min(1, py)), isR ? 2.6 : 2, isR ? FORCE : BACK);
    }
  },
  stats(_S: any, P: any) { const { dots, resistant } = colonyDots(Number(P.tot) * 1e8, Number(P.fr) / 100, 5e5); return [['Cells per dot', '500,000'], ['Dots', `${dots}`], ['Orange dots', `${resistant}`, FORCE]]; },
};
