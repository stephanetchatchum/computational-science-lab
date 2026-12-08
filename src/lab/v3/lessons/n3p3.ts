/**
 * Interactive lesson pictures for project n3p3 (Cholera). Every widget name starts with 'n3p3_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; the functions are exported and tested
 * in tests/lessons_n3p3.test.ts.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, LESSON, FORCE, UP, BACK, MUTED, arrow, box, n0, rng, gaussian } from '../lessons01.js';

export type { VizCtx };
const RED = '#f85149', GOLD = '#e3b341', TEXT = '#e6edf3';

/* ------------------------------------------------------------------ the model */

/** SIWR parameters: contact rate, water rate, recovery rate, shedding rate, bacteria decay rate (all per day). */
export interface SiwrP { bI: number; bW: number; g: number; xi: number; d: number }
/** The parameters the guide's tests use: R0 = 2 exactly, half through people and half through water. */
export const TEST_P: SiwrP = { bI: 0.25, bW: 0.5, g: 0.25, xi: 0.1, d: 0.2 };
/** R0 = bI/g + bW·xi/(g·d): person route plus water route. */
export const r0 = (p: SiwrP) => p.bI / p.g + (p.bW * p.xi) / (p.g * p.d);
export const r0Person = (p: SiwrP) => p.bI / p.g;
export const r0Water = (p: SiwrP) => (p.bW * p.xi) / (p.g * p.d);
/** The bW that makes R0 exactly 1, found by rearranging the R0 formula. */
export const thresholdBW = (bI: number, g: number, xi: number, d: number) => ((1 - bI / g) * g * d) / xi;

type Y4 = [number, number, number, number];
/** The four rates of change: dS/dt, dI/dt, dW/dt, dR/dt (fractions of the town; W in its own units). */
export function siwrDeriv(y: Y4, p: SiwrP): Y4 {
  const [S, I, W] = y, inf = p.bI * S * I + p.bW * S * W;
  return [-inf, inf - p.g * I, p.xi * I - p.d * W, p.g * I];
}
export function rk4Step(y: Y4, dt: number, p: SiwrP): Y4 {
  const add = (a: Y4, k: number, b: Y4) => a.map((v, i) => v + k * b[i]) as Y4;
  const k1 = siwrDeriv(y, p), k2 = siwrDeriv(add(y, dt / 2, k1), p), k3 = siwrDeriv(add(y, dt / 2, k2), p), k4 = siwrDeriv(add(y, dt, k3), p);
  return y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as Y4;
}
/** Run the model; returns one state per whole day (index = day). */
export function simSIWR(p: SiwrP, days: number, i0 = 1e-4, dt = 0.25): Y4[] {
  let y: Y4 = [1 - i0, i0, 0, 0]; const out: Y4[] = [y]; const per = Math.round(1 / dt);
  for (let day = 1; day <= days; day++) { for (let k = 0; k < per; k++) y = rk4Step(y, dt, p); out.push(y); }
  return out;
}
/** Plain SIR: the same model with the water switched off. */
export const simSIR = (beta: number, gamma: number, days: number, i0 = 1e-4, dt = 0.25) => simSIWR({ bI: beta, bW: 0, g: gamma, xi: 0, d: 1 }, days, i0, dt);
/** New cases per day in a town of N people: the daily rise in I + R. */
export function dailyCases(p: SiwrP, days: number, N = 10000, i0 = 1e-4): number[] {
  const run = simSIWR(p, days, i0);
  return run.slice(1).map((y, k) => (y[1] + y[3] - run[k][1] - run[k][3]) * N);
}
/** Growth rate per day of I, measured between day t1 and t2 of a run started very small. */
export function growthRate(p: SiwrP, t1 = 100, t2 = 200, i0 = 1e-6) {
  const run = simSIWR(p, t2, i0);
  return Math.log(run[t2][1] / run[t1][1]) / (t2 - t1);
}
/** Final size: the fraction of the town ever infected, from ln(S0/S∞) = R0·(S0 − S∞), solved by bisection. s0 = fraction still susceptible at the start. */
export function finalSize(R: number, s0 = 1): number {
  if (R * s0 <= 1) return 0;
  let lo = 1e-12, hi = s0 - 1e-12; const f = (z: number) => Math.log(s0 / (s0 - z)) - R * z;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const rmse = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);
export const sse = (a: number[], b: number[]) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);

/* ------------------------------------------------------------------ small plotting helper */
function plotFrame(c: VizCtx, x0: number, x1: number, y0: number, y1: number, xl: string, yl: string, fx?: (v: number) => string, fy?: (v: number) => string) {
  c.view(x0, x1, y0, y1); c.grid(); c.axes(xl, yl); c.ticks(fx ?? (v => v.toFixed(0)), fy ?? (v => n0(v)));
}
const memo = new Map<string, any>();
function cached<T>(key: string, make: () => T): T { if (!memo.has(key)) { if (memo.size > 400) memo.clear(); memo.set(key, make()); } return memo.get(key); }

/* ------------------------------------------------------------------ step 1: the town as a network */

/** Nine settlements on a 3 × 3 hillside, numbered 1 to 9 from the top left. Row 1 is uphill. Pipes carry water one way. */
export const TOWN_EDGES: [number, number][] = [[1, 4], [2, 5], [3, 5], [4, 7], [5, 8], [5, 6], [6, 9], [7, 8], [8, 9]];
/** Every settlement that water from well `src` can reach, following the pipes. */
export function downstreamOf(src: number): number[] {
  const seen = new Set<number>(), todo = [src];
  while (todo.length) { const a = todo.pop()!; for (const [u, v] of TOWN_EDGES) if (u === a && !seen.has(v)) { seen.add(v); todo.push(v); } }
  return [...seen].sort((a, b) => a - b);
}
const townXY = (n: number): [number, number] => [((n - 1) % 3) * 2, 4 - Math.floor((n - 1) / 3) * 2];

VIZ.n3p3_townnet = {
  ...STEP,
  title: 'Which settlements can one bad well reach?',
  eq: 'pipes carry water one way: downhill  ·  reachable = every settlement you can get to by following the arrows',
  note: 'Pick the well that gets contaminated. Red is that well. Orange settlements are downstream: its water can reach them by following the arrows. Grey ones are safe from this well, however close they look. Try a top well, then the middle one, then a bottom one.',
  h: 380,
  params: [{ k: 'src', label: 'Contaminated well', min: 1, max: 9, val: 2, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const src = Number(P.src), down = new Set(downstreamOf(src));
    c.resize(); c.bg(); c.view(-1.4, 5.4, -0.9, 5.2, true);
    for (const [u, v] of TOWN_EDGES) {
      const [x0, y0] = townXY(u), [x1, y1] = townXY(v), L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
      const hot = (u === src || down.has(u)) && down.has(v);
      arrow(c, x0 + ux * 0.38, y0 + uy * 0.38, x1 - ux * 0.38, y1 - uy * 0.38, hot ? FORCE : 'rgba(88,166,255,.55)', undefined, hot ? 3.5 : 2);
    }
    for (let n = 1; n <= 9; n++) {
      const [x, y] = townXY(n), col = n === src ? RED : down.has(n) ? FORCE : 'rgba(200,210,225,.35)';
      c.dot(x, y, 15, col); c.txt(c.X(x), c.Y(y) - 7, String(n), '#0b0f16', 14, 'center');
    }
    c.txt(c.X(0) - 26, c.Y(4) - 7, 'uphill', MUTED, 12, 'right'); c.txt(c.X(0) - 26, c.Y(0) - 7, 'downhill', MUTED, 12, 'right');
  },
  stats(_S: any, P: any) {
    const d = downstreamOf(Number(P.src));
    return [['Downstream of well ' + P.src, d.length ? d.join(', ') : 'none'], ['How many', `${d.length} of the other 8`]];
  },
};

/* ------------------------------------------------------------------ step 2: SIR and R0 */

VIZ.n3p3_sir = {
  ...STEP,
  title: 'Three boxes: susceptible, infected, recovered',
  eq: 'dS/dt = −β S I  ·  dI/dt = β S I − γ I  ·  dR/dt = γ I',
  note: 'Blue is the share of the town who can still catch it (S), red the share ill now (I), green the share recovered (R). The three always add up to 1. Raise β (how easily it spreads) or lower γ (how fast people recover) and the red hump grows. Make β smaller than γ and there is no hump at all.',
  h: 320,
  params: [
    { k: 'beta', label: 'Spreading rate β', min: 0.1, max: 1, val: 0.5, step: 0.05, unit: ' /day' },
    { k: 'gamma', label: 'Recovery rate γ', min: 0.1, max: 0.5, val: 0.25, step: 0.05, unit: ' /day' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const b = Number(P.beta), g = Number(P.gamma), run = cached(`sir${b},${g}`, () => simSIR(b, g, 160, 1e-3));
    c.resize(); c.bg(); plotFrame(c, 0, 160, 0, 1.08, 'days', 'share of the town', undefined, v => v.toFixed(1));
    const line = (k: number) => run.map((y: Y4, t: number) => [t, y[k]] as [number, number]);
    c.path(line(0), BACK, 2.5); c.path(line(1), RED, 2.5); c.path(line(3), UP, 2.5);
    c.legend([['S can catch it', BACK], ['I ill now', RED], ['R recovered', UP]]);
  },
  stats(_S: any, P: any) {
    const b = Number(P.beta), g = Number(P.gamma), run: Y4[] = cached(`sir${b},${g}`, () => simSIR(b, g, 160, 1e-3));
    const peak = Math.max(...run.map(y => y[1]));
    return [['R0 = β ÷ γ', (b / g).toFixed(2)], ['Most ill at once', `${(peak * 100).toFixed(1)}%`], ['Ever ill by day 160', `${(run[160][3] * 100 + run[160][1] * 100).toFixed(1)}%`]];
  },
};

/* ------------------------------------------------------------------ step 3: the model contains SIR */

VIZ.n3p3_reduce = {
  ...STEP,
  title: 'Switch the water off and you get SIR back',
  eq: 'SIWR with β_W = 0 or ξ = 0  →  exactly SIR  ·  here β_I = 0.5, γ = 0.25',
  note: 'The white line is a plain SIR run. The red line is your SIWR model. Turn the water route down to zero (either slider) and the red line lands exactly on the white one: the biggest gap reads 0. Any water at all and the two separate.',
  h: 320,
  params: [
    { k: 'bW', label: 'Water rate β_W', min: 0, max: 0.6, val: 0.3, step: 0.05, unit: ' /day' },
    { k: 'xi', label: 'Shedding ξ', min: 0, max: 0.2, val: 0.1, step: 0.02, unit: ' /day' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const bW = Number(P.bW), xi = Number(P.xi);
    const sir = cached('red-sir', () => simSIR(0.5, 0.25, 120)), w = cached(`red${bW},${xi}`, () => simSIWR({ bI: 0.5, bW, g: 0.25, xi, d: 0.2 }, 120));
    const top = Math.max(0.2, ...w.map((y: Y4) => y[1])) * 1.15;
    c.resize(); c.bg(); plotFrame(c, 0, 120, 0, top, 'days', 'share ill now, I', undefined, v => v.toFixed(2));
    c.path(sir.map((y: Y4, t: number) => [t, y[1]] as [number, number]), TEXT, 6);
    c.path(w.map((y: Y4, t: number) => [t, y[1]] as [number, number]), RED, 2.5);
    c.legend([['plain SIR', TEXT], ['your SIWR', RED]]);
  },
  stats(_S: any, P: any) {
    const bW = Number(P.bW), xi = Number(P.xi);
    const sir: Y4[] = cached('red-sir', () => simSIR(0.5, 0.25, 120)), w: Y4[] = cached(`red${bW},${xi}`, () => simSIWR({ bI: 0.5, bW, g: 0.25, xi, d: 0.2 }, 120));
    const gap = Math.max(...w.map((y, t) => Math.abs(y[1] - sir[t][1])));
    return [['Biggest gap in I', gap === 0 ? '0 exactly' : gap.toExponential(2)], ['R0', r0({ bI: 0.5, bW, g: 0.25, xi, d: 0.2 }).toFixed(2)]];
  },
};

/* ------------------------------------------------------------------ step 4: the threshold, by simulation */

export const SCAN_P = { bI: 0.1, g: 0.25, xi: 0.1, d: 0.2 };
/** Scan bW from 0.20 to 0.40 in steps of h; returns [bW, growth rate] pairs. */
export function scanBW(h: number): [number, number][] {
  const out: [number, number][] = []; const n = Math.round(0.2 / h);
  for (let i = 0; i <= n; i++) { const bW = 0.2 + i * h; out.push([bW, growthRate({ ...SCAN_P, bW })]); }
  return out;
}
/** First scanned bW that grows, and the crossing found by drawing a straight line between the last that dies and the first that grows. */
export function scanThreshold(pts: [number, number][]) {
  const k = pts.findIndex(p => p[1] > 0);
  if (k <= 0) return { first: NaN, interp: NaN };
  const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
  return { first: x1, interp: x0 + (0 - y0) * (x1 - x0) / (y1 - y0) };
}

VIZ.n3p3_logcurve = {
  ...STEP,
  title: 'Growing or dying? Look on a log scale',
  eq: 'growth rate = ln(I on day 200 ÷ I on day 100) ÷ 100  ·  above 0 grows, below 0 dies',
  note: 'The height is I on a log scale: each grid step up is ten times more. A straight line going up is exponential growth; going down, the outbreak dies. Notice the dip in the first days: the water starts clean, so early on it always looks like dying. That is why the rate is measured between day 100 and day 200, not at the start.',
  h: 320,
  params: [{ k: 'bW', label: 'Water rate β_W', min: 0.2, max: 0.4, val: 0.35, step: 0.005, unit: ' /day' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const bW = Number(P.bW), run: Y4[] = cached(`lc${bW}`, () => simSIWR({ ...SCAN_P, bW }, 240, 1e-6));
    const pts = run.map((y, t) => [t, Math.log10(y[1])] as [number, number]);
    c.resize(); c.bg(); plotFrame(c, 0, 240, -8, -2, 'days', 'I, log scale', undefined, v => `1e${Math.round(v)}`);
    c.clip(c.pad.l, c.pad.t, c.W - c.pad.l - c.pad.r, c.H - c.pad.t - c.pad.b, () => c.path(pts, RED, 2.5));
    for (const t of [100, 200]) { c.path([[t, -8], [t, -2]], 'rgba(227,179,65,.45)', 1); c.dot(t, pts[t][1], 5, GOLD); }
    c.txt(c.X(100) + 5, c.Y(-2) + 4, 'day 100', GOLD, 11, 'left'); c.txt(c.X(200) + 5, c.Y(-2) + 4, 'day 200', GOLD, 11, 'left');
  },
  stats(_S: any, P: any) {
    const p = { ...SCAN_P, bW: Number(P.bW) }, r = growthRate(p);
    return [['R0', r0(p).toFixed(3)], ['Growth rate', `${r.toFixed(4)} /day`], ['Verdict', r > 0 ? 'grows' : 'dies out']];
  },
};

VIZ.n3p3_scan = {
  ...STEP,
  title: 'Scan β_W and find where growth starts',
  eq: 'algebra: β_W = (1 − β_I/γ)·γ·δ ÷ ξ = 0.300  ·  agreement = |numerical − algebra| ÷ algebra',
  note: 'Each dot is one full simulation: its growth rate at that β_W. Red dots die out, green ones grow. The dashed line is the threshold from your R0 formula. A coarse scan only tells you the threshold is somewhere between two dots; make the scan finer, or draw a straight line between the last red and first green dot, and the agreement tightens.',
  h: 330,
  params: [{ k: 'h', label: 'Scan step', min: 0.005, max: 0.05, val: 0.05, step: 0.005 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const h = Number(P.h), pts: [number, number][] = cached(`scan${h}`, () => scanBW(h));
    c.resize(); c.bg(); plotFrame(c, 0.19, 0.41, -0.04, 0.03, 'β_W', 'growth rate /day', v => v.toFixed(2), v => v.toFixed(2));
    c.path([[0.19, 0], [0.41, 0]], MUTED, 1.2);
    const ctx = c.ctx; ctx.save(); ctx.setLineDash([5, 4]); c.path([[0.3, -0.04], [0.3, 0.03]], GOLD, 1.5); ctx.restore();
    c.txt(c.X(0.3) + 6, c.Y(-0.03), 'R0 = 1 from algebra', GOLD, 12, 'left');
    c.path(pts, 'rgba(200,210,225,.3)', 1);
    for (const [x, y] of pts) c.dot(x, y, 5, y > 0 ? UP : RED);
  },
  stats(_S: any, P: any) {
    const pts: [number, number][] = cached(`scan${Number(P.h)}`, () => scanBW(Number(P.h))), { first, interp } = scanThreshold(pts), a = 0.3;
    return [['First β_W that grows', `${first.toFixed(3)}  (${(100 * Math.abs(first - a) / a).toFixed(1)}% off)`], ['Straight line between', `${interp.toFixed(4)}  (${(100 * Math.abs(interp - a) / a).toFixed(2)}% off)`], ['Simulations run', String(pts.length)]];
  },
};

/* ------------------------------------------------------------------ step 5: water on a network */

/** One Euler step of transport: each pipe a→b moves k·W[a]·dt from a to b. Nothing is created or lost. */
export function transportStep(W: number[], edges: [number, number][], k: number, dt: number, decay = 0): number[] {
  const out = W.slice();
  for (const [a, b] of edges) { const m = k * W[a] * dt; out[a] -= m; out[b] += m; }
  return out.map((w, i) => w - decay * W[i] * dt);
}
export const FLOW_EDGES: [number, number][] = [[0, 2], [1, 2], [2, 3]];
const FLOW_XY: [number, number][] = [[0, 2], [0, 0], [3, 1], [6, 1]];

VIZ.n3p3_flow = {
  ...STEP,
  title: 'What leaves one well arrives at the next',
  eq: 'each pipe, each step:  moved = k × W(from) × dt  ·  take it from one end, add it to the other',
  note: 'Bacteria start in well A. Each step, every pipe takes a share from the well at its start and adds the same amount to the well at its end. Watch the total: with decay at 0 it never changes, however fast the flow. Add decay and the total falls, because bacteria die, not because the pipes leak.',
  h: 320, autoplay: true, resetOnParam: true,
  params: [
    { k: 'k', label: 'Flow rate k', min: 0, max: 0.5, val: 0.2, step: 0.05, unit: ' /day' },
    { k: 'd', label: 'Decay δ', min: 0, max: 0.3, val: 0, step: 0.05, unit: ' /day' },
  ],
  init() { return { t: 0, W: [10, 0, 0, 0] }; },
  step(S: any, dt: number, P: any) {
    const h = 0.1, n = Math.max(1, Math.round(Math.min(dt, 0.05) * 3 / h));
    for (let i = 0; i < n; i++) { S.W = transportStep(S.W, FLOW_EDGES, Number(P.k), h, Number(P.d)); S.t += h; }
    if (S.t > 30) Object.assign(S, { t: 0, W: [10, 0, 0, 0] });
  },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg(); c.view(-1.5, 7.5, -1.2, 4.6, false);
    for (const [a, b] of FLOW_EDGES) { const [x0, y0] = FLOW_XY[a], [x1, y1] = FLOW_XY[b]; arrow(c, x0 + 0.6, y0 + (y1 - y0) * 0.6 / 3, x1 - 0.6, y1 - (y1 - y0) * 0.6 / 3, 'rgba(88,166,255,.7)', undefined, 2.5); }
    S.W.forEach((w: number, i: number) => {
      const [x, y] = FLOW_XY[i];
      box(c, x - 0.45, y - 0.5, 0.9, 1.2, 'rgba(255,255,255,.05)');
      box(c, x - 0.45, y - 0.5, 0.9, 1.2 * Math.min(1, w / 10), 'rgba(88,166,255,.75)', 'rgba(0,0,0,0)');
      c.txt(c.X(x), c.Y(y + 0.7) - 18, `${'ABCD'[i]}  ${w.toFixed(2)}`, TEXT, 12, 'center');
    });
    const tot = S.W.reduce((a: number, b: number) => a + b, 0);
    c.txt(c.X(3), c.Y(4.4), `day ${S.t.toFixed(1)}     total ${tot.toFixed(6)}`, GOLD, 14, 'center');
  },
  stats(S: any) { const tot = S.W.reduce((a: number, b: number) => a + b, 0); return [['Total at the start', '10'], ['Total now', tot.toFixed(10)]]; },
};

/** Three settlements in a row, A → B → C, each with its own S, I, W, R. Water moves down the chain at rate k. Only A starts with a case. */
export function simChain(k: number, days = 250, p: SiwrP = TEST_P, i0 = 1e-4, dt = 0.1): number[][] {
  const n = 3; let S = [1 - i0, 1, 1], I = [i0, 0, 0], W = [0, 0, 0], R = [0, 0, 0];
  const F = (S: number[], I: number[], W: number[]) => {
    const dS: number[] = [], dI: number[] = [], dW: number[] = [], dR: number[] = [];
    for (let j = 0; j < n; j++) { const inf = p.bI * S[j] * I[j] + p.bW * S[j] * W[j]; dS.push(-inf); dI.push(inf - p.g * I[j]); dW.push(p.xi * I[j] - p.d * W[j]); dR.push(p.g * I[j]); }
    for (let j = 0; j < n - 1; j++) { dW[j] -= k * W[j]; dW[j + 1] += k * W[j]; }
    return [dS, dI, dW, dR];
  };
  const add = (y: number[][], h: number, d: number[][]) => y.map((v, a) => v.map((x, j) => x + h * d[a][j]));
  const hist: number[][] = [I.slice()]; const per = Math.round(1 / dt);
  let y = [S, I, W, R];
  for (let day = 1; day <= days; day++) {
    for (let s = 0; s < per; s++) {
      const k1 = F(y[0], y[1], y[2]), y2 = add(y, dt / 2, k1), k2 = F(y2[0], y2[1], y2[2]), y3 = add(y, dt / 2, k2), k3 = F(y3[0], y3[1], y3[2]), y4 = add(y, dt, k3), k4 = F(y4[0], y4[1], y4[2]);
      y = y.map((v, a) => v.map((x, j) => x + (dt / 6) * (k1[a][j] + 2 * k2[a][j] + 2 * k3[a][j] + k4[a][j])));
    }
    hist.push(y[1].slice());
  }
  return hist;
}
/** First day the share ill passes thr (1%) in each settlement; −1 if never. */
export const onsetDays = (hist: number[][], thr = 0.01) => [0, 1, 2].map(j => hist.findIndex(h => h[j] > thr));

VIZ.n3p3_downstream = {
  ...STEP,
  title: 'Cases arrive downstream days later',
  eq: 'A → B → C along the pipes  ·  only A starts with a case  ·  onset = first day more than 1% are ill',
  note: 'Each curve is the share ill in one settlement. Only A has a case at the start; B and C only get it through the water that flows down to them. The ticks on the floor mark each onset. Slow flow spreads the onsets out by days. Very fast flow makes them bunch up, as if everywhere fell ill at once.',
  h: 320,
  params: [{ k: 'k', label: 'Flow along the pipes k', min: 0.01, max: 0.2, val: 0.02, step: 0.01, unit: ' /day' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const k = Number(P.k), hist: number[][] = cached(`ch${k}`, () => simChain(k, 160)), on = onsetDays(hist);
    c.resize(); c.bg(); plotFrame(c, 0, 160, 0, 0.14, 'days', 'share ill in each settlement', undefined, v => v.toFixed(2));
    const cols = [RED, FORCE, GOLD];
    [0, 1, 2].forEach(j => { c.path(hist.map((h, t) => [t, h[j]] as [number, number]), cols[j], 2.5); if (on[j] >= 0) c.path([[on[j], 0], [on[j], 0.012]], cols[j], 3); });
    c.legend([['A (top)', RED], ['B', FORCE], ['C (bottom)', GOLD]]);
  },
  stats(_S: any, P: any) {
    const on = onsetDays(cached(`ch${Number(P.k)}`, () => simChain(Number(P.k), 160)));
    return [['Onset A, B, C', on.map(d => (d < 0 ? 'never' : `day ${d}`)).join(', ')], ['A to C', on[2] >= 0 ? `${on[2] - on[0]} days later` : '—']];
  },
};

/* ------------------------------------------------------------------ step 6: fitting, and holding data back */

export const OUTBREAK_DAYS = 120;
/** A made-up outbreak to practise on: the test parameters (R0 = 2, 4 days ill) plus seeded random noise. */
export function outbreakData(seed = 5): number[] {
  const truth = dailyCases(TEST_P, OUTBREAK_DAYS), r = rng(seed);
  return truth.map(v => Math.max(0, Math.round(v + gaussian(r, Math.sqrt(Math.max(v, 1))))));
}
/** The model with half the R0 through water, given R0 and how many days people stay ill. */
export function modelFromR0(R: number, daysIll: number, share = 0.5, xi = 0.1, d = 0.2): SiwrP {
  const g = 1 / daysIll; return { bI: R * (1 - share) * g, bW: (R * share * g * d) / xi, g, xi, d };
}

VIZ.n3p3_fit = {
  ...STEP,
  title: 'Turn the dials until the curve fits the dots',
  eq: 'RMSE = √(average of (model − data)²)  ·  fit on the purple dots only, then test on the grey ones',
  note: 'Dots are cases per day from an outbreak (made up for practice). Purple dots are the ones you fit to; grey dots, after the dashed line, are held back. Move R0 and days ill to make the fit error small. Then read the held-back error: that is the honest score. Move the cut earlier and see how easily a good fit predicts badly.',
  h: 340,
  params: [
    { k: 'R', label: 'R0', min: 1.2, max: 3, val: 1.6, step: 0.05 },
    { k: 'ill', label: 'Days ill (1/γ)', min: 2, max: 8, val: 4, step: 0.25, unit: ' days' },
    { k: 'cut', label: 'Last day you fit to', min: 30, max: 110, val: 80, step: 10 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const R = Number(P.R), ill = Number(P.ill), cut = Number(P.cut), data: number[] = cached('obdata', () => outbreakData());
    const m: number[] = cached(`fit${R},${ill}`, () => dailyCases(modelFromR0(R, ill), OUTBREAK_DAYS));
    c.resize(); c.bg(); plotFrame(c, 0, OUTBREAK_DAYS, 0, 420, 'day', 'new cases per day');
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(200,210,225,.06)'; ctx.fillRect(c.X(cut), c.pad.t, c.X(OUTBREAK_DAYS) - c.X(cut), c.H - c.pad.t - c.pad.b); ctx.setLineDash([5, 4]); c.path([[cut, 0], [cut, 420]], MUTED, 1.5); ctx.restore();
    data.forEach((v, t) => c.dot(t + 1, v, 2.6, t < cut ? LESSON : 'rgba(200,210,225,.55)'));
    c.clip(c.pad.l, c.pad.t, c.W - c.pad.l - c.pad.r, c.H - c.pad.t - c.pad.b, () => c.path(m.map((v, t) => [t + 1, v] as [number, number]), FORCE, 2.5));
    c.txt(c.X(cut) + 6, c.pad.t + 22, 'held back', MUTED, 12, 'left');
  },
  stats(_S: any, P: any) {
    const R = Number(P.R), ill = Number(P.ill), cut = Number(P.cut), data: number[] = cached('obdata', () => outbreakData());
    const m: number[] = cached(`fit${R},${ill}`, () => dailyCases(modelFromR0(R, ill), OUTBREAK_DAYS));
    return [['Fit error (RMSE, purple)', `${rmse(m.slice(0, cut), data.slice(0, cut)).toFixed(1)} cases/day`], ['Held-back error (grey)', `${rmse(m.slice(cut), data.slice(cut)).toFixed(1)} cases/day`]];
  },
};

/* ------------------------------------------------------------------ step 7: identifiability */

/**
 * Best fit of γ and δ (by Nelder-Mead, done in Python) for each share of R0 through water, with R0 held at 2 and ξ = 0.1,
 * fitted to the noise-free test outbreak. The tests check that each row really fits.
 */
export const SPLIT_FIT: { s: number; g: number; d: number }[] = [
  { s: 0.0, g: 0.145, d: 0.301 }, { s: 0.1, g: 0.153, d: 0.399 }, { s: 0.2, g: 0.162, d: 0.393 }, { s: 0.3, g: 0.174, d: 0.376 },
  { s: 0.4, g: 0.209, d: 0.234 }, { s: 0.5, g: 0.25, d: 0.2 }, { s: 0.6, g: 0.307, d: 0.184 }, { s: 0.7, g: 0.396, d: 0.175 },
  { s: 0.8, g: 0.556, d: 0.169 }, { s: 0.9, g: 0.161, d: 2.425 }, { s: 1.0, g: 0.161, d: 2.741 },
];
/** R0 = 2 split so that a share s goes through water. */
export function splitParams(s: number, g: number, d: number, R = 2, xi = 0.1): SiwrP { return { bI: R * (1 - s) * g, bW: (R * s * g * d) / xi, g, xi, d }; }
export function splitProfile(): [number, number][] {
  const data = outbreakData();
  return SPLIT_FIT.map(f => [f.s, rmse(dailyCases(splitParams(f.s, f.g, f.d), OUTBREAK_DAYS), data)]);
}

VIZ.n3p3_split = {
  ...STEP,
  title: 'Person or water? The data cannot tell',
  eq: 'R0 held at 2  ·  for each water share, γ and δ refitted  ·  fit error barely moves',
  note: 'Top: the outbreak dots and the best curve for the water share you choose. Bottom: the fit error for every share from 0 (all person to person) to 1 (all water). Move the slider: the curve changes very little, and the error line is almost flat. A flat line means the case data cannot tell you how much goes through the water.',
  h: 440,
  params: [{ k: 's', label: 'Share of R0 through water', min: 0, max: 1, val: 0.5, step: 0.1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const s = Math.round(Number(P.s) * 10) / 10, f = SPLIT_FIT[Math.round(s * 10)], data: number[] = cached('obdata', () => outbreakData());
    const m: number[] = cached(`split${s}`, () => dailyCases(splitParams(f.s, f.g, f.d), OUTBREAK_DAYS)), prof: [number, number][] = cached('splitprof', splitProfile);
    c.resize(); c.bg();
    const o = c.pads(null, null, 24, Math.round(c.H * 0.5));
    c.view(0, OUTBREAK_DAYS, 0, 400); c.grid(); c.axes(); c.ticks(v => v.toFixed(0), v => v.toFixed(0));
    c.txt(c.pad.l + 6, c.pad.t - 18, 'cases per day, by day', MUTED, 11, 'left');
    data.forEach((v, t) => c.dot(t + 1, v, 2.3, 'rgba(157,140,255,.8)'));
    c.path(m.map((v, t) => [t + 1, v] as [number, number]), FORCE, 2.5);
    c.unpad(o); const o2 = c.pads(null, null, Math.round(c.H * 0.6), null);
    c.view(0, 1, 0, 30); c.grid(); c.axes(); c.ticks(v => v.toFixed(2), v => v.toFixed(0));
    c.txt(c.pad.l + 6, c.pad.t - 18, 'fit error (cases per day) against water share', MUTED, 11, 'left');
    c.path(prof, GOLD, 2.5); prof.forEach(([x, y]) => c.dot(x, y, 3.5, GOLD));
    const cur = prof[Math.round(s * 10)]; c.dot(cur[0], cur[1], 7, FORCE);
    c.unpad(o2);
  },
  stats(_S: any, P: any) {
    const prof: [number, number][] = cached('splitprof', splitProfile), s = Math.round(Number(P.s) * 10), f = SPLIT_FIT[s];
    const ys = prof.map(p => p[1]);
    return [['Refitted γ, δ', `${f.g}, ${f.d}`], ['Fit error here', `${prof[s][1].toFixed(2)} cases/day`], ['Error range, all shares', `${Math.min(...ys).toFixed(2)} to ${Math.max(...ys).toFixed(2)}`]];
  },
};

/** n pairs with correlation rho, from a seeded generator. */
export function correlatedCloud(rho: number, n = 300, seed = 3): [number, number][] {
  const r = rng(seed), out: [number, number][] = [];
  for (let i = 0; i < n; i++) { const a = gaussian(r), b = gaussian(r); out.push([a, rho * a + Math.sqrt(1 - rho * rho) * b]); }
  return out;
}
/** Sample correlation: covariance ÷ (σx × σy). */
export function sampleCorr(pts: [number, number][]) {
  const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxy = 0, sxx = 0, syy = 0; for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
  return sxy / Math.sqrt(sxx * syy);
}

VIZ.n3p3_corr = {
  ...STEP,
  title: 'Two fitted numbers that move together',
  eq: 'correlation = covariance ÷ (σ₁ × σ₂)  ·  always between −1 and +1',
  note: 'Each dot is one refit of the same model to a slightly different noisy outbreak: the two fitted numbers it gave. Near 0 the cloud is round: knowing one tells you nothing about the other. Near −1 or +1 it squashes into a line: the data only pins down a combination of the two, not each one.',
  h: 340,
  params: [{ k: 'rho', label: 'Correlation', min: -0.99, max: 0.99, val: -0.95, step: 0.01 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const pts = correlatedCloud(Number(P.rho));
    c.resize(); c.bg(); c.view(-4, 4, -4, 4, true); c.grid(); c.axes();
    c.txt(c.W - c.pad.r - 4, c.Y(0) + 6, 'number 1', MUTED, 11, 'right'); c.txt(c.X(0) + 6, c.pad.t + 2, 'number 2', MUTED, 11, 'left');
    for (const [x, y] of pts) c.dot(x, y, 2.6, 'rgba(157,140,255,.75)');
  },
  stats(_S: any, P: any) { return [['Measured correlation', sampleCorr(correlatedCloud(Number(P.rho))).toFixed(3)]]; },
};

/* ------------------------------------------------------------------ step 8: interventions */

/** Cases per 10,000 after each action, R0 = 2 with a share w through water. Chlorination: δ × 3. Vaccination: 30% protected. Sanitation: ξ × 0.6. */
export function interventionCases(w: number, N = 10000) {
  const Rp = 2 * (1 - w), Rw = 2 * w;
  return { none: finalSize(2) * N, chlorine: finalSize(Rp + Rw / 3) * N, vaccine: finalSize(2, 0.7) * N, sanitation: finalSize(Rp + Rw * 0.6) * N };
}

VIZ.n3p3_levers = {
  ...STEP,
  title: 'Three levers, three parameters',
  eq: 'chlorination raises δ  ·  sanitation lowers ξ  ·  vaccination moves people from S to R  ·  start: R0 = 1 + 1 = 2',
  note: 'The bars are the two routes of R0: person to person and through water. Chlorination and sanitation only shrink the water bar. Vaccination leaves R0 alone but takes people out of S before it starts. The number below is the final size: how many of 10,000 people ever fall ill.',
  h: 300,
  params: [
    { k: 'chl', label: 'Chlorination: δ times', min: 1, max: 4, val: 1, step: 0.5 },
    { k: 'san', label: 'Sanitation: ξ times', min: 0.2, max: 1, val: 1, step: 0.1 },
    { k: 'vac', label: 'Vaccinated share', min: 0, max: 0.6, val: 0, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const chl = Number(P.chl), san = Number(P.san), vac = Number(P.vac);
    const p = { ...TEST_P, d: TEST_P.d * chl, xi: TEST_P.xi * san }, Rp = r0Person(p), Rw = r0Water(p);
    c.resize(); c.bg(); c.view(-0.4, 3.2, 0, 4, false);
    c.txt(c.X(-0.35), c.Y(3.55), 'R0', MUTED, 12, 'left');
    box(c, 0, 2.6, Rp, 0.6, 'rgba(240,136,62,.85)'); box(c, Rp, 2.6, Rw, 0.6, 'rgba(88,166,255,.85)');
    c.txt(c.X(Rp / 2), c.Y(2.9) - 7, 'person', '#0b0f16', 12, 'center'); if (Rw > 0.35) c.txt(c.X(Rp + Rw / 2), c.Y(2.9) - 7, 'water', '#0b0f16', 12, 'center');
    c.txt(c.X(Rp + Rw) + 8, c.Y(2.9) - 8, `= ${(Rp + Rw).toFixed(2)}`, TEXT, 13, 'left');
    c.path([[1, 2.3], [1, 3.5]], RED, 1.5); c.txt(c.X(1) + 4, c.Y(2.3), '1', RED, 11, 'left');
    if (vac > 0) box(c, 0, 1.1, 3 * vac, 0.6, 'rgba(63,185,80,.85)');
    c.txt(c.X(0), c.Y(1.1) + 6, `vaccinated before it starts: ${(vac * 100).toFixed(0)}%`, UP, 12, 'left');
    const z = finalSize(Rp + Rw, 1 - vac);
    c.txt(c.X(1.4), c.Y(0.45), `ever ill: ${n0(z * 10000)} of 10,000`, TEXT, 15, 'center');
  },
  stats(_S: any, P: any) {
    const p = { ...TEST_P, d: TEST_P.d * Number(P.chl), xi: TEST_P.xi * Number(P.san) };
    return [['R0 after', r0(p).toFixed(3)], ['Ever ill', n0(finalSize(r0(p), 1 - Number(P.vac)) * 10000)]];
  },
};

VIZ.n3p3_rank = {
  ...STEP,
  title: 'Which action wins depends on the water',
  eq: 'same budget buys: δ × 3, or 30% vaccinated, or ξ × 0.6  ·  R0 = 2 throughout',
  note: 'The slider says how much of R0 goes through water. The bars are how many of 10,000 people fall ill after each action. With little water, vaccination wins. With mostly water, chlorination wins. The honest answer to "which is best?" is "it depends on this slider", and step 7 showed the data cannot pin the slider down.',
  h: 300,
  params: [{ k: 'w', label: 'Share of R0 through water', min: 0, max: 1, val: 0.3, step: 0.05 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const r = interventionCases(Number(P.w)), rows: [string, number, string][] = [['nothing', r.none, MUTED], ['chlorinate', r.chlorine, BACK], ['vaccinate', r.vaccine, UP], ['sanitation', r.sanitation, FORCE]];
    const best = Math.min(r.chlorine, r.vaccine, r.sanitation);
    c.resize(); c.bg(); c.view(-3600, 10500, -0.2, 4.2, false);
    rows.forEach(([name, v, col], i) => {
      const y = 3.3 - i;
      c.txt(c.X(-200), c.Y(y + 0.3) - 7, name, col, 13, 'right');
      box(c, 0, y, Math.max(v, 1), 0.6, col, v === best ? TEXT : 'rgba(0,0,0,0)');
      c.txt(c.X(v) + 8, c.Y(y + 0.3) - 7, n0(v) + (v === best && i > 0 ? '  best' : ''), TEXT, 12, 'left');
    });
  },
  stats(_S: any, P: any) {
    const r = interventionCases(Number(P.w));
    return [['Averted by chlorine', n0(r.none - r.chlorine)], ['Averted by vaccine', n0(r.none - r.vaccine)], ['Averted by sanitation', n0(r.none - r.sanitation)]];
  },
};

/* ------------------------------------------------------------------ step 9: a fair comparison */

/** 200 made-up outbreaks, each scored under two policies on the same seed. The outbreaks vary a lot; the policy effect is steadier. */
export function pairedOutbreaks(n = 200, seed = 21) {
  const r = rng(seed), a: number[] = [], b: number[] = [];
  for (let i = 0; i < n; i++) { const base = 1500 * Math.exp(gaussian(r, 0.45)); a.push(base * (0.85 + gaussian(r, 0.03))); b.push(base * (0.75 + gaussian(r, 0.03))); }
  return { a, b };
}
export function meanCI(x: number[]) {
  const n = x.length, m = x.reduce((s, v) => s + v, 0) / n, sd = Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1));
  return { mean: m, sd, half: (1.96 * sd) / Math.sqrt(n) };
}

VIZ.n3p3_paired = {
  ...STEP,
  title: 'Same outbreaks, two policies',
  eq: '95% interval = mean ± 1.96 × σ ÷ √n  ·  paired: compare each outbreak with itself',
  note: 'Each dot is one outbreak (made up for practice). Left: total cases when chlorine goes where the cases are. Middle: the same outbreak, same seed, when chlorine goes upstream. The two clouds overlap a lot, because outbreaks differ hugely. Right: the difference for each outbreak. It is positive almost every time: the upstream policy wins, and the paired interval is much narrower.',
  h: 360,
  params: [{ k: 'n', label: 'Outbreaks shown', min: 20, max: 200, val: 200, step: 20 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const n = Number(P.n), { a, b } = pairedOutbreaks(), r = rng(9);
    c.resize(); c.bg(); c.view(-0.6, 3.4, -900, 5200, false);
    c.path([[-0.6, 0], [3.4, 0]], MUTED, 1.2);
    for (let i = 0; i < n; i++) { const j = (r() - 0.5) * 0.3; c.path([[0 + j, a[i]], [1 + j, b[i]]], 'rgba(200,210,225,.08)', 1); c.dot(0 + j, a[i], 2.4, FORCE); c.dot(1 + j, b[i], 2.4, BACK); c.dot(2.4 + j, a[i] - b[i], 2.4, UP); }
    const lab = ['where the cases are', 'upstream', 'difference'];
    [0, 1, 2.4].forEach((x, i) => c.txt(c.X(x), c.Y(0) + 8, lab[i], [FORCE, BACK, UP][i], 12, 'center'));
    c.txt(c.pad.l + 4, c.pad.t + 22, 'total cases in one outbreak', MUTED, 11, 'left');
  },
  stats(_S: any, P: any) {
    const n = Number(P.n), { a, b } = pairedOutbreaks(), A = meanCI(a.slice(0, n)), B = meanCI(b.slice(0, n)), D = meanCI(a.slice(0, n).map((v, i) => v - b[i]));
    return [['Where the cases are', `${n0(A.mean)} ± ${n0(A.half)}`], ['Upstream', `${n0(B.mean)} ± ${n0(B.half)}`], ['Difference, paired', `${n0(D.mean)} ± ${n0(D.half)}`]];
  },
};
