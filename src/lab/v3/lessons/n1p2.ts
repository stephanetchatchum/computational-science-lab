/**
 * Interactive lesson pictures for project n1p2 (Locust War). Every widget name starts with 'n1p2_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; those functions are exported and tested.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, LESSON, FORCE, UP, BACK, MUTED, arrow, box, n0, rng, gaussian } from '../lessons01.js';

export type { VizCtx };
const RED = '#f85149', GOLD = '#e3b341', TEXT = '#e6edf3';
type V = number[];

/* ---------------- maths the lessons teach ---------------- */

/** Spread of a random walk: n random steps of size sigma spread a cloud to sigma × √n. */
export function spreadAfter(sigma: number, n: number) { return sigma * Math.sqrt(n); }
/** Standard deviation of a list of numbers. */
export function stdDev(xs: number[]) { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length); }
/** Random-walk cloud: n points start at 0 and take `steps` Gaussian steps of size sigma along x and y. */
export function walkCloud(n: number, steps: number, sigma: number, seed = 3) {
  const r = rng(seed), pts: [number, number][] = [];
  for (let i = 0; i < n; i++) { let x = 0, y = 0; for (let k = 0; k < steps; k++) { x += gaussian(r, sigma); y += gaussian(r, sigma); } pts.push([x, y]); }
  return pts;
}
/** Straight-line distance between two points in any number of dimensions. */
export function dist(a: V, b: V) { return Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0)); }
/** Centre of a set of points: the average of each coordinate. Empty set → zeros. */
export function centre(pts: V[], dims = 3) { const c = new Array(dims).fill(0); if (!pts.length) return c; for (const p of pts) p.forEach((x, i) => { c[i] += x / pts.length; }); return c; }
/** Separation: for each neighbour closer than radius, push away along (me − other) ÷ distance². */
export function separation(me: V, others: V[], radius: number) {
  const s = me.map(() => 0);
  for (const o of others) { const d = dist(me, o); if (d > 0 && d < radius) me.forEach((x, i) => { s[i] += (x - o[i]) / (d * d); }); }
  return s;
}
/** Alignment: neighbours' average velocity minus mine. No neighbours → zeros. */
export function alignment(myVel: V, vels: V[]) { if (!vels.length) return myVel.map(() => 0); const m = centre(vels, myVel.length); return m.map((x, i) => x - myVel[i]); }
/** Cohesion: neighbours' centre minus my position. No neighbours → zeros. */
export function cohesion(me: V, others: V[]) { if (!others.length) return me.map(() => 0); const c = centre(others, me.length); return c.map((x, i) => x - me[i]); }
/** Weighted sum of the three rules. */
export function steer(sep: V, ali: V, coh: V, w: { sep: number; ali: number; coh: number }) { return sep.map((_, i) => w.sep * sep[i] + w.ali * ali[i] + w.coh * coh[i]); }
/** Speed cap: shrink the velocity to vmax if it is faster, keeping its direction. */
export function capSpeed(v: V, vmax: number) { const s = Math.hypot(...v); return s > vmax ? v.map(x => (x * vmax) / s) : v.slice(); }
/** Position gap after n steps between "velocity then position" and "position then velocity", constant acceleration a. */
export function orderGap(v0: number, a: number, dt: number, n: number) {
  let xa = 0, va = v0, xb = 0, vb = v0;
  for (let i = 0; i < n; i++) { va += a * dt; xa += va * dt; xb += vb * dt; vb += a * dt; }
  return xa - xb;
}
/** Memory for every pairwise difference (N × N × 3 numbers, 8 bytes each), in bytes. */
export function pairBytes(n: number) { return n * n * 3 * 8; }
/** Checks per step: all pairs, and a grid with cells one radius wide on a swarm `lr` radii wide (3D, 27 cells searched). */
export function gridChecks(n: number, lr: number) {
  const all = n * (n - 1), grid = Math.min(all, 27 * n * n / (lr * lr * lr));
  return { all, grid, speedup: all / grid };
}
/** Distance carried by a wind of `ms` metres per second in `hours` hours, in km. */
export function windKm(ms: number, hours: number) { return (ms * hours * 3600) / 1000; }
/** Straight-line blend between two samples (t0, v0) and (t1, v1). */
export function lerpTime(t0: number, v0: number, t1: number, v1: number, t: number) { return v0 + ((t - t0) / (t1 - t0)) * (v1 - v0); }
/** Wind samples every 6 hours for two days (m/s), used by the time-interpolation picture. */
export const WIND6H = [4, 10, 7, 3, 5, 9, 6, 2, 4];
export function windAtHour(h: number) { const i = Math.min(WIND6H.length - 2, Math.floor(h / 6)); return lerpTime(i * 6, WIND6H[i], i * 6 + 6, WIND6H[i + 1], h); }
/** Pure advection plus diffusion: n locusts from the origin, `steps` steps of dt; returns the centre x. */
export function advectCentre(n: number, steps: number, wind: number, sigma: number, dt = 1, seed = 5) {
  const r = rng(seed); let sum = 0;
  for (let i = 0; i < n; i++) { let x = 0; for (let k = 0; k < steps; k++) x += wind * dt + gaussian(r, sigma); sum += x; }
  return sum / n;
}
/** Exponential growth: N0 × R^g. */
export function expGrowth(n0: number, R: number, g: number) { return n0 * R ** g; }
/** Logistic growth, one generation at a time: the multiplier R shrinks to 1 as N reaches K. */
export function logisticNext(n: number, R: number, K: number) { return (R * n) / (1 + ((R - 1) * n) / K); }
export function logisticSeries(n0: number, R: number, K: number, g: number) { const out = [n0]; for (let i = 0; i < g; i++) out.push(logisticNext(out[i], R, K)); return out; }
/** Weekly rain for one year (mm): a rainy season around week 20, seeded wobble. */
export function rainWeeks() { const r = rng(21); return Array.from({ length: 52 }, (_, w) => Math.max(0, 40 * Math.exp(-(((w - 20) / 4) ** 2)) + 8 * Math.exp(-(((w - 38) / 2.5) ** 2)) + 3 * r())); }
/** Shift a weekly series later by `lag` weeks: out[t] = series[t − lag], zero before the start. */
export function lagShift(xs: number[], lag: number) { return xs.map((_, t) => (t - lag >= 0 ? xs[t - lag] : 0)); }
export const argmax = (xs: number[]) => xs.reduce((b, x, i) => (x > xs[b] ? i : b), 0);
/** Forecast scores. */
export function mae(errs: number[]) { return errs.reduce((a, e) => a + Math.abs(e), 0) / errs.length; }
export function rmse(errs: number[]) { return Math.sqrt(errs.reduce((a, e) => a + e * e, 0) / errs.length); }
export function skill(model: number, baseline: number) { return 1 - model / baseline; }
export function stdErrMean(sigma: number, n: number) { return sigma / Math.sqrt(n); }
export function ci95Half(sigma: number, n: number) { return 1.96 * stdErrMean(sigma, n); }
/** Truth, baseline and model ensemble positions (km) at day d, for the lead-time picture. */
export function truthAt(d: number): [number, number] { return [25 * d, 60 * Math.sin(d / 12) + 0.08 * d * d]; }
export function baselineAt(d: number): [number, number] { return [25 * d, 0]; }
export function ensembleAt(d: number, runs = 20, perDay = 9, seed = 17): [number, number][] {
  const r = rng(seed), out: [number, number][] = [], t = truthAt(d);
  for (let k = 0; k < runs; k++) { const gx = gaussian(r, 1), gy = gaussian(r, 1); out.push([t[0] + gx * perDay * Math.sqrt(d), t[1] + gy * perDay * Math.sqrt(d)]); }
  return out;
}
export function leadScores(d: number) {
  const t = truthAt(d), ens = ensembleAt(d), model = mae(ens.map(p => dist(p, t))), base = dist(baselineAt(d), t);
  return { model, base, skill: base > 0 ? skill(model, base) : 0 };
}
/** Greedy allocation: put each of k strips on the busiest cell left. Returns the chosen cells and the total. */
export function greedyStrips(counts: number[], k: number) {
  const idx = counts.map((_, i) => i).sort((a, b) => counts[b] - counts[a]).slice(0, k);
  return { cells: idx, total: idx.reduce((s, i) => s + counts[i], 0) };
}
export const CELLS = [40, 90, 70, 20, 60, 10, 30, 50];
/** Spray: the swarm tomorrow, the aim of each policy, and the fraction inside three side-by-side strips. */
export const SPRAY = { wind: 25, drift: 9, modelErr: [2, -2.5] as [number, number], len: 40 };
export function swarmTomorrow(seed = 9): [number, number][] { const r = rng(seed); return Array.from({ length: 600 }, () => [SPRAY.wind + gaussian(r, 6), SPRAY.drift + gaussian(r, 6)] as [number, number]); }
export function sprayAim(policy: number): [number, number] { return policy === 0 ? [0, 0] : policy === 1 ? [SPRAY.wind, 0] : [SPRAY.wind + SPRAY.modelErr[0], SPRAY.drift + SPRAY.modelErr[1]]; }
export function sprayKill(policy: number, width: number) {
  const [ax, ay] = sprayAim(policy), pts = swarmTomorrow();
  const hit = pts.filter(([x, y]) => Math.abs(x - ax) <= SPRAY.len / 2 && Math.abs(y - ay) <= 1.5 * width).length;
  return hit / pts.length;
}
/** Squeeze a value into 0..1 between a minimum and a maximum. */
export function normalise(v: number, lo: number, hi: number) { return (v - lo) / (hi - lo); }
/** A simple blue → green → yellow colour map for a value in 0..1. */
export function colourOf(t: number) {
  const s = Math.max(0, Math.min(1, t)), a: [number, number, number] = s < 0.5 ? [68, 1, 84] : [33, 145, 140], b: [number, number, number] = s < 0.5 ? [33, 145, 140] : [253, 231, 37], u = s < 0.5 ? s * 2 : (s - 0.5) * 2;
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * u)).join(',')})`;
}
/** Bytes sent to the graphics card per frame: N points × 3 coordinates × 4 bytes (float32). */
export function frameBytes(n: number) { return n * 3 * 4; }

/* ---------------- pictures ---------------- */

VIZ.n1p2_randomwalk = {
  ...STEP,
  title: 'A swarm with no rules spreads out',
  eq: 'each step: move a random amount of size σ  ·  spread after n steps = σ × √n',
  note: 'Every locust starts at the centre and takes random steps, with nothing pulling it back. The dashed ring is one spread, σ × √n, from the formula. Watch the cloud grow and thin out: four times the steps only doubles the spread, but it never stops growing.',
  h: 380, autoplay: true, resetOnParam: true,
  params: [{ k: 's', label: 'Random step σ', min: 0.2, max: 2, val: 1, step: 0.1, unit: ' m' }],
  init() { const r = rng(3); return { r, pts: Array.from({ length: 400 }, () => [0, 0]), n: 0, acc: 0 }; },
  step(S: any, dt: number, P: any) {
    S.acc += Math.min(dt, 0.05); const sig = Number(P.s);
    while (S.acc > 0.02) { S.acc -= 0.02; if (S.n >= 400) { S.pts = S.pts.map(() => [0, 0]); S.n = 0; } S.pts.forEach((p: number[]) => { p[0] += gaussian(S.r, sig); p[1] += gaussian(S.r, sig); }); S.n++; }
  },
  draw(c: VizCtx, S: any, P: any) {
    const sig = Number(P.s), R = spreadAfter(sig, S.n);
    c.resize(); c.bg(); c.view(-100, 100, -70, 70, true);
    S.pts.forEach((p: number[]) => c.dot(p[0], p[1], 2.2, LESSON));
    const ctx = c.ctx; ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(c.X(0), c.Y(0), Math.abs(c.X(R) - c.X(0)), 0, 7); ctx.stroke(); ctx.restore();
    c.path([[-90, -62], [-70, -62]], MUTED, 2); c.txt(c.X(-80), c.Y(-62) - 20, '20 m', MUTED, 11, 'center');
    c.txt(c.X(95), c.Y(66), `steps n = ${S.n}`, TEXT, 13, 'right');
    c.txt(c.X(95), c.Y(66) + 20, `spread σ√n = ${R.toFixed(1)} m`, GOLD, 13, 'right');
  },
  stats(S: any, P: any) {
    const sig = Number(P.s), xs = S.pts.map((p: number[]) => p[0]);
    return [['Spread from the formula', `${sig.toFixed(1)} × √${S.n} = ${spreadAfter(sig, S.n).toFixed(1)} m`], ['Spread measured (left-right)', `${stdDev(xs).toFixed(1)} m`]];
  },
};

const NB = [[3, 2], [2, -3], [-4, -1.5], [7, 4]], NBV = [[0, 1.5], [1.5, 1], [1, -0.5], [-1.5, 0]], RAD = 5;
VIZ.n1p2_rules = {
  ...STEP,
  title: 'Three rules, three arrows',
  eq: 'separation = Σ (me − other) ÷ d²  ·  alignment = their average velocity − mine  ·  cohesion = their centre − me',
  note: 'You are the big dot, flying right. Only locusts inside the dashed circle are neighbours; the grey one outside is ignored. Move the orange neighbour and switch the rules on and off. Bring it very close and separation grows fast, because it divides by the distance squared.',
  h: 420,
  toggles: [{ k: 'sep', label: 'Separation', on: true }, { k: 'ali', label: 'Alignment', on: true }, { k: 'coh', label: 'Cohesion', on: true }],
  params: [
    { k: 'nx', label: 'Orange neighbour x', min: -4.5, max: 4.5, val: 1.5, step: 0.1 },
    { k: 'ny', label: 'Orange neighbour y', min: -4.5, max: 4.5, val: 0.8, step: 0.1 },
  ],
  init() { return {}; },
  calc(P: any) {
    const me = [0, 0], mv = [1.2, 0], all = [[Number(P.nx), Number(P.ny)], ...NB], vels = [[1.2, 0.6], ...NBV];
    const inR = all.map(p => dist(p, me) < RAD), on = all.filter((_, i) => inR[i]), onV = vels.filter((_, i) => inR[i]);
    return { me, mv, all, vels, inR, sep: separation(me, on, RAD), ali: alignment(mv, onV), coh: cohesion(me, on) };
  },
  draw(c: VizCtx, _S: any, P: any) {
    const k = (VIZ.n1p2_rules as any).calc(P);
    c.resize(); c.bg(); c.view(-8, 9, -5.6, 7.6, true);
    const ctx = c.ctx; ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = MUTED; ctx.beginPath(); ctx.arc(c.X(0), c.Y(0), c.X(RAD) - c.X(0), 0, 7); ctx.stroke(); ctx.restore();
    k.all.forEach((p: number[], i: number) => { const col = !k.inR[i] ? 'rgba(200,210,225,.3)' : i === 0 ? FORCE : TEXT; c.dot(p[0], p[1], 6, col); arrow(c, p[0], p[1], p[0] + k.vels[i][0] * 0.7, p[1] + k.vels[i][1] * 0.7, col, undefined, 1.5); });
    c.dot(0, 0, 9, LESSON); arrow(c, 0, 0, k.mv[0] * 0.7, 0, LESSON, undefined, 1.5);
    const show: [string, number[], string][] = [];
    if (P.sep) show.push(['separation', k.sep, RED]); if (P.ali) show.push(['alignment', k.ali, BACK]); if (P.coh) show.push(['cohesion', k.coh, UP]);
    show.forEach(([, v, col]) => { const s = 3 * Math.hypot(v[0], v[1]), m = s > 4.5 ? (3 * 4.5) / s : 3; arrow(c, 0, 0, v[0] * m, v[1] * m, col, undefined, 3.5); });
    show.forEach(([n, v, col], i) => c.txt(c.X(-7.8), c.Y(7.4) + i * 18, `${n} (${v[0].toFixed(2)}, ${v[1].toFixed(2)})`, col, 13, 'left'));
    c.txt(c.X(8.8), c.Y(-5.2), `${k.inR.filter(Boolean).length} neighbours · rule arrows drawn 3× longer`, MUTED, 12, 'right');
  },
  stats(_S: any, P: any) {
    const k = (VIZ.n1p2_rules as any).calc(P), f = (v: number[]) => `(${v[0].toFixed(2)}, ${v[1].toFixed(2)})`;
    return [['Separation', f(k.sep)], ['Alignment', f(k.ali)], ['Cohesion', f(k.coh)]];
  },
};

VIZ.n1p2_speedcap = {
  ...STEP,
  title: 'A speed limit that keeps the direction',
  eq: 'speed = √(vx² + vy²)  ·  if speed > vmax:  velocity = velocity × vmax ÷ speed',
  note: 'The faint arrow is the velocity after the rules pushed it. The circle is the speed limit. If the arrow pokes outside, it is shrunk back to the circle along the same line: same direction, smaller length. Inside the circle it is left alone.',
  h: 380,
  params: [
    { k: 'vx', label: 'vx', min: -12, max: 12, val: 9, step: 0.5, unit: ' m/s' },
    { k: 'vy', label: 'vy', min: -12, max: 12, val: 12, step: 0.5, unit: ' m/s' },
    { k: 'vmax', label: 'Speed limit vmax', min: 2, max: 14, val: 5, step: 0.5, unit: ' m/s' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const v = [Number(P.vx), Number(P.vy)], vm = Number(P.vmax), cv = capSpeed(v, vm);
    c.resize(); c.bg(); c.view(-17, 17, -16, 16, true);
    c.path([[-16, 0], [16, 0]], 'rgba(200,210,225,.15)', 1); c.path([[0, -16], [0, 16]], 'rgba(200,210,225,.15)', 1);
    const ctx = c.ctx; ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.X(0), c.Y(0), c.X(vm) - c.X(0), 0, 7); ctx.stroke(); ctx.restore();
    c.txt(c.X(0) + (c.X(vm) - c.X(0)) * 0.72 + 6, c.Y(0) + (c.X(vm) - c.X(0)) * 0.72, `limit ${vm} m/s`, GOLD, 12, 'left');
    arrow(c, 0, 0, v[0], v[1], 'rgba(200,210,225,.45)', undefined, 2);
    arrow(c, 0, 0, cv[0], cv[1], LESSON, undefined, 4);
    c.txt(c.X(v[0]) + (v[0] >= 0 ? 8 : -8), c.Y(v[1]) - 8, `before ${Math.hypot(v[0], v[1]).toFixed(1)}`, MUTED, 12, v[0] >= 0 ? 'left' : 'right');
  },
  stats(_S: any, P: any) {
    const v = [Number(P.vx), Number(P.vy)], vm = Number(P.vmax), s = Math.hypot(v[0], v[1]), cv = capSpeed(v, vm);
    return [['Speed before', `√(${v[0] ** 2} + ${v[1] ** 2}) = ${s.toFixed(2)} m/s`], ['After the cap', `(${cv[0].toFixed(2)}, ${cv[1].toFixed(2)})`], ['Speed after', `${Math.hypot(cv[0], cv[1]).toFixed(2)} m/s`]];
  },
};

const PX = [0, 1.5, 4, 4.8, 7.2, 9, 2.6, 6.1];
VIZ.n1p2_pairs = {
  ...STEP,
  title: 'Every pair at once: a table of differences',
  eq: 'diff[i, j] = pos[j] − pos[i]  ·  N locusts → N × N differences',
  note: 'Each locust sits on a line (one coordinate, to keep it small). The table holds every difference at once: row i, column j is how far j is from i. The diagonal is each locust compared with itself, always 0. Green cells are neighbours, closer than the radius. Broadcasting builds this whole table in one line.',
  h: 440,
  params: [
    { k: 'n', label: 'Locusts N', min: 3, max: 8, val: 5, step: 1 },
    { k: 'r', label: 'Neighbour radius', min: 0.5, max: 5, val: 2, step: 0.5, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const n = Number(P.n), R = Number(P.r), p = PX.slice(0, n);
    c.resize(); c.bg(); c.view(0, 1, 0, 1);
    const x0 = 40, x1 = c.W - 40, lx = (v: number) => x0 + (v / 9.5) * (x1 - x0), ly = 50;
    c.ctx.save(); c.ctx.strokeStyle = MUTED; c.ctx.beginPath(); c.ctx.moveTo(x0, ly); c.ctx.lineTo(x1, ly); c.ctx.stroke(); c.ctx.restore();
    p.forEach((v, i) => { c.sdot(lx(v), ly, 6, FORCE); c.txt(lx(v), ly - 26, `${i}`, FORCE, 12, 'center'); c.txt(lx(v), ly + 10, v.toFixed(1), MUTED, 11, 'center'); });
    const cw = Math.min(64, (c.W - 120) / n), ch = Math.min(32, (c.H - 130) / (n + 1)), gx = (c.W - cw * n) / 2 + 20, gy = 110;
    for (let j = 0; j < n; j++) c.txt(gx + j * cw + cw / 2, gy - ch + 8, `j=${j}`, FORCE, 12, 'center');
    for (let i = 0; i < n; i++) {
      c.txt(gx - 10, gy + i * ch + ch / 2 - 7, `i=${i}`, FORCE, 12, 'right');
      for (let j = 0; j < n; j++) {
        const d = p[j] - p[i], near = i !== j && Math.abs(d) < R;
        c.ctx.fillStyle = i === j ? 'rgba(200,210,225,.08)' : near ? 'rgba(63,185,80,.3)' : 'rgba(157,140,255,.08)';
        c.ctx.fillRect(gx + j * cw + 1, gy + i * ch + 1, cw - 2, ch - 2);
        c.txt(gx + j * cw + cw / 2, gy + i * ch + ch / 2 - 7, d.toFixed(1), i === j ? MUTED : TEXT, 12, 'center');
      }
    }
  },
  stats(_S: any, P: any) {
    const n = Number(P.n), R = Number(P.r), p = PX.slice(0, n); let k = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && Math.abs(p[j] - p[i]) < R) k++;
    return [['Cells in the table', `${n} × ${n} = ${n * n}`], ['Neighbour cells (green)', `${k}`]];
  },
};

VIZ.n1p2_gridcost = {
  ...STEP,
  title: 'How much a grid saves depends on the swarm\'s size',
  eq: 'all pairs: N × (N − 1) checks  ·  grid: about 27 × N² ÷ (L/R)³  ·  saving ≈ (L/R)³ ÷ 27',
  note: 'Seen from above. The swarm is L wide; cells are one neighbour radius R wide. The gold locust only checks the shaded block of cells around its own (3 × 3 here, 3 × 3 × 3 = 27 in 3D). A swarm many radii wide has many cells, so each block holds few locusts. Make the swarm only 3 radii wide and the block is the whole swarm: no saving at all.',
  h: 420,
  params: [
    { k: 'lr', label: 'Swarm width L, in radii', min: 3, max: 30, val: 10, step: 1 },
    { k: 'n', label: 'Locusts N', min: 500, max: 50000, val: 5000, step: 500 },
  ],
  init() { const r = rng(12); return { pts: Array.from({ length: 700 }, () => [r(), r()]) }; },
  draw(c: VizCtx, S: any, P: any) {
    const lr = Number(P.lr), N = Number(P.n), cell = 1 / lr, show = Math.min(700, Math.round(N / 20) + 150);
    c.resize(); c.bg(); c.view(-0.05, 1.9, -0.05, 1.05, true);
    const q = S.pts[0], qi = Math.floor(q[0] / cell), qj = Math.floor(q[1] / cell);
    box(c, Math.max(0, (qi - 1) * cell), Math.max(0, (qj - 1) * cell), Math.min(1, (qi + 2) * cell) - Math.max(0, (qi - 1) * cell), Math.min(1, (qj + 2) * cell) - Math.max(0, (qj - 1) * cell), 'rgba(227,179,65,.18)', 'rgba(0,0,0,0)');
    for (let k = 0; k <= lr; k++) { c.path([[k * cell, 0], [k * cell, 1]], 'rgba(200,210,225,.18)', 1); c.path([[0, k * cell], [1, k * cell]], 'rgba(200,210,225,.18)', 1); }
    S.pts.slice(1, show).forEach((p: number[]) => c.dot(p[0], p[1], 2, LESSON));
    c.dot(q[0], q[1], 6, GOLD);
    const g = gridChecks(N, lr), tx = c.X(1.08);
    c.txt(tx, c.Y(0.98), 'checks per step (3D)', TEXT, 13, 'left');
    c.txt(tx, c.Y(0.98) + 26, `all pairs: ${n0(g.all)}`, RED, 13, 'left');
    c.txt(tx, c.Y(0.98) + 48, `grid:      ${n0(g.grid)}`, UP, 13, 'left');
    c.txt(tx, c.Y(0.98) + 80, `saving: ${g.speedup.toFixed(1)} times fewer`, GOLD, 14, 'left');
    c.txt(tx, c.Y(0.98) + 112, `${lr} × ${lr} × ${lr} = ${n0(lr ** 3)} cells`, MUTED, 12, 'left');
  },
  stats(_S: any, P: any) { const g = gridChecks(Number(P.n), Number(P.lr)); return [['All pairs', n0(g.all)], ['Grid', n0(g.grid)], ['Saving', `${g.speedup.toFixed(1)} ×`]]; },
};

/** The picture's wind field (m/s): a steady wind to the east with a slow swirl on top. */
export function windField(x: number, y: number, base: number, swirl: number): [number, number] {
  return [base + swirl * Math.sin((y / 400) * Math.PI), swirl * Math.cos((x / 300) * Math.PI)];
}
VIZ.n1p2_windfield = {
  ...STEP,
  title: 'Wind: an arrow at every place',
  eq: 'wind(x, y) = (east part, north part) in m/s  ·  a locust with no will of its own moves with the arrow it is sitting on',
  note: 'Each grey arrow is the wind at that spot, from the data grid. The orange dots are locusts that only ride the wind, leaving a trail. Where the arrows bend, the trails bend. One second of animation is six hours.',
  h: 400, autoplay: true, resetOnParam: true,
  params: [
    { k: 'b', label: 'Steady wind to the east', min: 0, max: 8, val: 3, step: 0.5, unit: ' m/s' },
    { k: 'w', label: 'Swirl', min: 0, max: 6, val: 3, step: 0.5, unit: ' m/s' },
  ],
  init() { return { t: 0, p: Array.from({ length: 8 }, (_, i) => ({ tr: [[20, 30 + i * 48]] as number[][] })) }; },
  step(S: any, dt: number, P: any) {
    const h = Math.min(dt, 0.05) * 6; S.t += h;
    S.p.forEach((o: any) => { const [x, y] = o.tr[o.tr.length - 1]; const [u, v] = windField(x, y, Number(P.b), Number(P.w)); o.tr.push([x + windKm(u, h), y + windKm(v, h)]); });
    if (S.t > 48 || S.p.some((o: any) => o.tr[o.tr.length - 1][0] > 640)) Object.assign(S, (VIZ.n1p2_windfield as any).init());
  },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg(); c.view(0, 640, -50, 420, true);
    for (let x = 30; x < 640; x += 70) for (let y = 20; y < 420; y += 60) { const [u, v] = windField(x, y, Number(P.b), Number(P.w)); arrow(c, x, y, x + u * 5, y + v * 5, 'rgba(200,210,225,.4)', undefined, 1.5); }
    S.p.forEach((o: any) => { c.path(o.tr, 'rgba(240,136,62,.6)', 1.5); const e = o.tr[o.tr.length - 1]; c.dot(e[0], e[1], 4, FORCE); });
    c.txt(c.X(630), c.Y(-25), `${Math.floor(S.t)} hours  ·  box is 640 km wide`, MUTED, 12, 'right');
  },
  stats(_S: any, P: any) { const b = Number(P.b); return [['Steady wind alone, in one day', `${b} × 86,400 s = ${windKm(b, 24).toFixed(1)} km`]]; },
};

VIZ.n1p2_timeinterp = {
  ...STEP,
  title: 'Wind between two data times',
  eq: 'wind(t) = wind before + (t − time before) ÷ 6 h × (wind after − wind before)',
  note: 'The data only has the wind every 6 hours (the dots). Your locusts move every few minutes, so you need the wind in between. Draw a straight line between the two nearest dots and read it off. Exactly at a data time you get the stored value back, which is what the test checks.',
  h: 320,
  params: [{ k: 'h', label: 'Hour', min: 0, max: 48, val: 10, step: 0.5, unit: ' h' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const h = Number(P.h), w = windAtHour(h);
    c.resize(); c.bg(); c.view(-3, 50, -2, 12.5, false);
    c.path([[0, 0], [48, 0]], MUTED, 1.2);
    for (let t = 0; t <= 48; t += 12) c.txt(c.X(t), c.Y(0) + 6, `${t} h`, MUTED, 11, 'center');
    c.path(WIND6H.map((v, i) => [i * 6, v] as [number, number]), LESSON, 2);
    WIND6H.forEach((v, i) => c.dot(i * 6, v, 5, TEXT));
    c.path([[h, 0], [h, w]], 'rgba(240,136,62,.5)', 1.5); c.dot(h, w, 7, FORCE);
    c.txt(c.X(h) + (h > 40 ? -10 : 10), c.Y(w) - 26, `${w.toFixed(2)} m/s`, FORCE, 13, h > 40 ? 'right' : 'left');
    c.txt(c.X(-2), c.Y(12.3), 'wind, m/s', MUTED, 11, 'left');
  },
  stats(_S: any, P: any) {
    const h = Number(P.h), i = Math.min(WIND6H.length - 2, Math.floor(h / 6));
    return [['Between', `${i * 6} h (${WIND6H[i]} m/s) and ${i * 6 + 6} h (${WIND6H[i + 1]} m/s)`], ['Fraction of the way', ((h - i * 6) / 6).toFixed(3)], ['Wind', `${windAtHour(h).toFixed(2)} m/s`]];
  },
};

VIZ.n1p2_advect = {
  ...STEP,
  title: 'Carried by the wind, spread by the wobble',
  eq: 'each step: position = position + wind × dt + random wobble  ·  centre moves at exactly the wind speed',
  note: 'Rules off: 300 locusts start together and only ride the wind, plus a random wobble. The wobble spreads the cloud (diffusion). The wind carries the whole cloud (advection). The cross is where wind × time says the centre should be; the gold dot is the real centre. The wobbles cancel out on average, so they stay together.',
  h: 270, autoplay: true, resetOnParam: true,
  params: [
    { k: 'u', label: 'Wind', min: 0, max: 5, val: 3, step: 0.5, unit: ' m/s' },
    { k: 's', label: 'Wobble σ per step', min: 0, max: 3, val: 1, step: 0.25, unit: ' m' },
  ],
  init() { return { r: rng(5), pts: Array.from({ length: 300 }, () => [0, 0]), n: 0, acc: 0 }; },
  step(S: any, dt: number, P: any) {
    S.acc += Math.min(dt, 0.05); const u = Number(P.u), s = Number(P.s);
    while (S.acc > 0.1) { S.acc -= 0.1; if (S.n >= 60) Object.assign(S, (VIZ.n1p2_advect as any).init()); S.pts.forEach((p: number[]) => { p[0] += u + gaussian(S.r, s); p[1] += gaussian(S.r, s); }); S.n++; }
  },
  draw(c: VizCtx, S: any, P: any) {
    const u = Number(P.u), cx = S.pts.reduce((a: number, p: number[]) => a + p[0], 0) / S.pts.length;
    c.resize(); c.bg(); c.view(-15, 320, -45, 45, true);
    for (let m = 0; m <= 300; m += 50) c.txt(c.X(m), c.Y(-40), `${m} m`, MUTED, 11, 'center');
    S.pts.forEach((p: number[]) => c.dot(p[0], p[1], 2, LESSON));
    const ex = u * S.n; c.path([[ex - 5, -5], [ex + 5, 5]], TEXT, 2); c.path([[ex - 5, 5], [ex + 5, -5]], TEXT, 2);
    c.dot(cx, 0, 5, GOLD);
    c.txt(c.X(-12), c.Y(42), `t = ${S.n} s   wind × t = ${ex.toFixed(0)} m   centre = ${cx.toFixed(1)} m`, TEXT, 13, 'left');
  },
  stats(S: any, P: any) { return [['Where the wind says', `${Number(P.u)} × ${S.n} = ${(Number(P.u) * S.n).toFixed(0)} m`], ['Real centre', `${(S.pts.reduce((a: number, p: number[]) => a + p[0], 0) / S.pts.length).toFixed(2)} m`]]; },
};

VIZ.n1p2_breed = {
  ...STEP,
  title: 'Unlimited growth against growth with a ceiling',
  eq: 'exponential: N × R each generation  ·  logistic: N × R ÷ (1 + (R − 1) × N ÷ K)',
  note: 'Both start from 1,000 locusts and multiply by R each generation while they are few. Orange never stops: it shoots off the top. Purple slows as it nears K, the most the land can feed, and stops there. Set R below 1 (a dry year) and both shrink.',
  h: 360,
  params: [
    { k: 'R', label: 'Multiplier R', min: 0.5, max: 25, val: 20, step: 0.5 },
    { k: 'K', label: 'Ceiling K (millions)', min: 1, max: 50, val: 10, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const R = Number(P.R), K = Number(P.K) * 1e6, top = Math.max(K * 1.5, 3000), G = 6, lg = logisticSeries(1000, R, K, G);
    c.resize(); c.bg(); c.view(-0.8, G + 0.8, -top * 0.1, top * 1.3, false);
    c.path([[-0.5, 0], [G + 0.5, 0]], MUTED, 1.2);
    c.path([[-0.5, K], [G + 0.5, K]], GOLD, 1.5); c.txt(c.X(-0.5), c.Y(K) - 18, `K = ${n0(K)}`, GOLD, 12, 'left');
    for (let g = 0; g <= G; g++) {
      const e = expGrowth(1000, R, g);
      box(c, g - 0.34, 0, 0.32, Math.min(e, top), FORCE, 'rgba(0,0,0,0)'); box(c, g + 0.02, 0, 0.32, lg[g], LESSON, 'rgba(0,0,0,0)');
      if (e > top) c.txt(c.X(g - 0.18), c.Y(top) - 16, '↑ off', FORCE, 11, 'center');
      c.txt(c.X(g), c.Y(0) + 6, `gen ${g}`, MUTED, 11, 'center');
    }
    c.txt(c.X(G + 0.7), c.Y(top * 1.28), 'orange: exponential   purple: logistic', MUTED, 12, 'right');
  },
  stats(_S: any, P: any) {
    const R = Number(P.R), K = Number(P.K) * 1e6, lg = logisticSeries(1000, R, K, 3);
    return [['Exponential after 3 generations', n0(expGrowth(1000, R, 3))], ['Logistic after 3 generations', n0(lg[3])]];
  },
};

VIZ.n1p2_lag = {
  ...STEP,
  title: 'Rain now, green later',
  eq: 'green in week t = rain in week (t − lag)',
  note: 'Blue bars are the rain each week. Plants need weeks to grow after the rain, so the green curve is the same shape shifted later by the lag. Locusts breed on the green, not on the rain. Slide the lag and watch the green peak move.',
  h: 340,
  params: [{ k: 'lag', label: 'Lag', min: 0, max: 8, val: 3, step: 1, unit: ' weeks' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const lag = Number(P.lag), rain = rainWeeks(), veg = lagShift(rain, lag);
    c.resize(); c.bg(); c.view(-2, 54, -14, 50, false);
    rain.forEach((r, w) => box(c, w + 0.1, 0, 0.8, r, 'rgba(88,166,255,.55)', 'rgba(0,0,0,0)'));
    c.path(veg.map((v, w) => [w + 0.5, v] as [number, number]), UP, 2.5);
    c.path([[0, 0], [52, 0]], MUTED, 1.2);
    for (let w = 0; w <= 52; w += 10) c.txt(c.X(w), c.Y(0) + 6, `week ${w}`, MUTED, 11, 'center');
    const pr = argmax(rain), pv = argmax(veg);
    c.txt(c.X(pr + 0.5) - 6, c.Y(rain[pr]) - 18, `rain peak: week ${pr}`, BACK, 12, 'right');
    c.txt(c.X(pv + 3), c.Y(veg[pv]) - 4, `green peak: week ${pv}`, UP, 12, 'left');
  },
  stats(_S: any, P: any) { const rain = rainWeeks(), veg = lagShift(rain, Number(P.lag)); return [['Rain peak', `week ${argmax(rain)}`], ['Green peak', `week ${argmax(veg)}`]]; },
};

VIZ.n1p2_scores = {
  ...STEP,
  title: 'Two ways to average the misses',
  eq: 'MAE = average of |error|  ·  RMSE = √(average of error²)',
  note: 'Five forecasts and how far each one missed. Drag the last miss. The mean absolute error (MAE) treats every kilometre the same. The root mean square error (RMSE) squares first, so one big miss pulls it up much more. RMSE is never smaller than MAE.',
  h: 320,
  params: [{ k: 'e', label: 'Last forecast\'s miss', min: 0, max: 200, val: 100, step: 5, unit: ' km' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const errs = [10, 20, 30, 40, Number(P.e)], m = mae(errs), r = rmse(errs);
    c.resize(); c.bg(); c.view(-0.5, 7.2, -45, 215, false);
    errs.forEach((e, i) => { box(c, i + 0.2, 0, 0.6, e, LESSON, 'rgba(0,0,0,0)'); c.txt(c.X(i + 0.5), c.Y(0) + 6, `run ${i + 1}`, MUTED, 11, 'center'); c.txt(c.X(i + 0.5), c.Y(0) + 22, `${e} km`, TEXT, 12, 'center'); });
    c.path([[0, m], [5.1, m]], UP, 2); c.txt(c.X(5.2), c.Y(m) - 7, `MAE ${m.toFixed(1)}`, UP, 13, 'left');
    c.path([[0, r], [5.1, r]], FORCE, 2); c.txt(c.X(5.2), c.Y(r) - (Math.abs(c.Y(r) - c.Y(m)) < 18 ? 22 : 7), `RMSE ${r.toFixed(1)}`, FORCE, 13, 'left');
    c.path([[0, 0], [5, 0]], MUTED, 1.2);
  },
  stats(_S: any, P: any) { const errs = [10, 20, 30, 40, Number(P.e)]; return [['MAE', `${mae(errs).toFixed(2)} km`], ['RMSE', `${rmse(errs).toFixed(2)} km`]]; },
};

VIZ.n1p2_leadtime = {
  ...STEP,
  title: 'The further ahead, the bigger the miss',
  eq: 'error = distance from the forecast to the truth  ·  skill = 1 − model error ÷ baseline error',
  note: 'White is the held-back truth: where the swarm really went. The grey line is the baseline, pure wind drift, which misses the slow turn. Orange dots are 20 runs of your model with different random seeds; they spread out the further ahead you look. Slide the lead time to 7, 14 and 30 days.',
  h: 330,
  params: [{ k: 'd', label: 'Lead time', min: 1, max: 30, val: 14, step: 1, unit: ' days' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const d = Number(P.d), tr: [number, number][] = [];
    for (let t = 0; t <= 30; t += 0.5) tr.push(truthAt(t));
    c.resize(); c.bg(); c.view(-30, 820, -70, 215, true);
    c.path([[0, 0], [750, 0]], 'rgba(200,210,225,.45)', 2); c.path(tr, TEXT, 2);
    ensembleAt(d).forEach(p => c.dot(p[0], p[1], 3.5, FORCE));
    const t = truthAt(d), b = baselineAt(d); c.dot(t[0], t[1], 6, TEXT); c.dot(b[0], b[1], 6, MUTED);
    c.path([b, t], 'rgba(248,81,73,.7)', 1.5);
    c.dot(0, 0, 5, LESSON); c.txt(c.X(0), c.Y(0) + 8, 'today', LESSON, 12, 'center');
    c.txt(c.X(780), c.Y(0) + 8, 'baseline: wind drift', MUTED, 12, 'right');
    const s = leadScores(d);
    c.txt(c.X(-25), c.Y(205), `day ${d}:  model error ${s.model.toFixed(0)} km   baseline error ${s.base.toFixed(0)} km`, TEXT, 13, 'left');
  },
  stats(_S: any, P: any) { const s = leadScores(Number(P.d)); return [['Model (average over 20 runs)', `${s.model.toFixed(1)} km`], ['Baseline', `${s.base.toFixed(1)} km`], ['Skill', s.skill.toFixed(2)]]; },
};

VIZ.n1p2_greedy = {
  ...STEP,
  title: 'Few planes, many places: spend them where they count',
  eq: 'greedy rule: each plane goes to the busiest cell that no plane has taken yet',
  note: 'The numbers are thousands of locusts forecast in each strip of land tomorrow. You have only a few spray runs. The greedy rule takes the biggest number, then the next biggest, and so on. Add planes and watch the extra kill get smaller each time: the best targets go first.',
  h: 280,
  params: [{ k: 'k', label: 'Spray runs', min: 1, max: 8, val: 3, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const k = Number(P.k), g = greedyStrips(CELLS, k), tot = CELLS.reduce((a, b) => a + b, 0);
    c.resize(); c.bg(); c.view(-0.3, 8.3, -40, 120, false);
    CELLS.forEach((n, i) => {
      const on = g.cells.includes(i);
      box(c, i + 0.08, 0, 0.84, n, on ? 'rgba(248,81,73,.75)' : 'rgba(157,140,255,.35)', 'rgba(0,0,0,0)');
      c.txt(c.X(i + 0.5), c.Y(n) - 18, `${n}`, on ? RED : TEXT, 13, 'center');
      if (on) c.txt(c.X(i + 0.5), c.Y(0) + 6, `plane ${g.cells.indexOf(i) + 1}`, RED, 11, 'center');
    });
    c.path([[0, 0], [8, 0]], MUTED, 1.2);
    c.txt(c.X(8.2), c.Y(115), `killed ${g.total} of ${tot} thousand (${((g.total / tot) * 100).toFixed(0)}%)`, TEXT, 13, 'right');
  },
  stats(_S: any, P: any) {
    const k = Number(P.k), g = greedyStrips(CELLS, k), prev = k > 1 ? greedyStrips(CELLS, k - 1).total : 0;
    return [['Killed', `${g.total} thousand`], ['Gained by the last plane', `${g.total - prev} thousand`]];
  },
};

const POLICY = ['where it is now', 'where wind drift says', 'where your model says'];
VIZ.n1p2_spray = {
  ...STEP,
  title: 'Aim today, spray tomorrow',
  eq: 'swarm tomorrow = today + wind drift + its own drift  ·  killed = locusts inside the strips',
  note: 'Seen from above, in kilometres. The faint ring is the swarm today. The dots are where it really is tomorrow, when the planes arrive. The three red strips are aimed today using one of three policies. Wind drift alone misses the swarm\'s own sideways drift; the model is closer but not perfect.',
  h: 400,
  params: [
    { k: 'p', label: 'Policy: 0 now, 1 wind drift, 2 model', min: 0, max: 2, val: 1, step: 1 },
    { k: 'w', label: 'Strip width', min: 1, max: 8, val: 4, step: 0.5, unit: ' km' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const p = Number(P.p), w = Number(P.w), [ax, ay] = sprayAim(p);
    c.resize(); c.bg(); c.view(-40, 70, -30, 40, true);
    const ctx = c.ctx; ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = MUTED; ctx.beginPath(); ctx.arc(c.X(0), c.Y(0), c.X(12) - c.X(0), 0, 7); ctx.stroke(); ctx.restore();
    c.txt(c.X(0), c.Y(-12) + 4, 'today', MUTED, 12, 'center');
    swarmTomorrow().forEach(([x, y]) => c.dot(x, y, 1.8, FORCE));
    for (let k = -1; k <= 1; k++) box(c, ax - SPRAY.len / 2, ay + k * w - w / 2, SPRAY.len, w, 'rgba(248,81,73,.22)', RED);
    arrow(c, 0, 0, SPRAY.wind, 0, BACK, undefined, 2);
    c.txt(c.X(-38), c.Y(38), `aim: ${POLICY[p]}   killed ${(sprayKill(p, w) * 100).toFixed(0)}%`, TEXT, 13, 'left');
  },
  stats(_S: any, P: any) { const w = Number(P.w); return POLICY.map((n, i) => [n, `${(sprayKill(i, w) * 100).toFixed(1)}%`] as [string, string]); },
};

/** Ground height for the colour picture. */
export function hill(x: number) { return 200 + 250 * Math.exp(-(((x - 30) / 18) ** 2)) + 120 * Math.exp(-(((x - 75) / 12) ** 2)); }
VIZ.n1p2_colour = {
  ...STEP,
  title: 'Colour carries a number',
  eq: 'colour value = (value − smallest) ÷ (largest − smallest)  ·  0 → dark blue, 1 → yellow',
  note: 'Side view of a swarm over hills. In grey you see a blob. Colour by height and the layers appear: which locusts fly high, which skim the ground. Colour by speed and you see where the swarm is stretching. Every point gets one number, squeezed into 0 to 1, then looked up on the colour bar.',
  h: 360,
  params: [{ k: 'm', label: 'Colour by: 0 nothing, 1 height, 2 speed', min: 0, max: 2, val: 1, step: 1 }],
  init() { const r = rng(4); return { pts: Array.from({ length: 900 }, () => { const x = 10 + r() * 90; const y = hill(x) + 60 + Math.abs(gaussian(r, 140)); return [x, y, 2 + 10 * r() * (x / 100)]; }) }; },
  draw(c: VizCtx, S: any, P: any) {
    const m = Number(P.m); c.resize(); c.bg(); c.view(0, 115, 140, 990, false);
    const ys = S.pts.map((p: number[]) => p[1]), sp = S.pts.map((p: number[]) => p[2]);
    const [lo, hi] = m === 1 ? [Math.min(...ys), Math.max(...ys)] : [Math.min(...sp), Math.max(...sp)];
    S.pts.forEach((p: number[]) => c.dot(p[0], p[1], 2.2, m === 0 ? 'rgba(200,210,225,.6)' : colourOf(normalise(m === 1 ? p[1] : p[2], lo, hi))));
    const g: [number, number][] = []; for (let x = 0; x <= 105; x += 1) g.push([x, hill(x)]); c.path(g, '#8b6b3d', 3);
    if (m > 0) {
      for (let i = 0; i < 40; i++) box(c, 106, 300 + i * 15, 4, 15, colourOf(i / 39), 'rgba(0,0,0,0)');
      c.txt(c.X(108), c.Y(300) + 4, `${lo.toFixed(0)}`, MUTED, 11, 'center'); c.txt(c.X(108), c.Y(900) - 18, `${hi.toFixed(0)}`, MUTED, 11, 'center');
      c.txt(c.X(104), c.Y(975), m === 1 ? 'height, m' : 'speed, m/s', MUTED, 11, 'right');
    }
  },
  stats(_S: any, P: any) { const m = Number(P.m); return [['Colouring', ['none', 'by height', 'by speed'][m]], ['Example', 'height 350 between 200 and 800 → 0.25']]; },
};
