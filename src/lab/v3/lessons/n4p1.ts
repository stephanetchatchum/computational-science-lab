/**
 * Interactive lesson pictures for project n4p1 (Beat the Wave). Every widget name starts with 'n4p1_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; the functions are exported and tested
 * in tests/lessons_n4p1.test.ts.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, LESSON, FORCE, UP, BACK, MUTED, arrow, rng, gaussian } from '../lessons01.js';

export type { VizCtx };
const RED = '#f85149', GOLD = '#e3b341', TEXT = '#e6edf3', SEA = 'rgba(88,166,255,.35)', FLOOR = '#8b7a5a';

/* ------------------------------------------------------------------ the physics */

export const G = 9.81;
/** Long-wave speed √(g h), m/s. */
export const waveSpeed = (depth: number) => Math.sqrt(G * depth);
/** The CFL limit on the time step: a wave may cross at most one cell per step. */
export const cflDt = (dx: number, depth: number) => dx / waveSpeed(depth);
/** Courant number: cells crossed per step. */
export const courant = (depth: number, dt: number, dx: number) => (waveSpeed(depth) * dt) / dx;
/** Ritter (1892) dam break on a dry bed: depth and water speed at the dam, and the front speed. */
export function ritter(h0: number) { const c0 = waveSpeed(h0); return { h: (4 / 9) * h0, u: (2 / 3) * c0, front: 2 * c0, back: c0 }; }
/** Ritter's exact depth at position x (dam at x = 0, lake on the left) and time t > 0. */
export function ritterDepth(x: number, t: number, h0: number) {
  const c0 = waveSpeed(h0), s = x / t;
  if (s <= -c0) return h0;
  if (s >= 2 * c0) return 0;
  return (2 * c0 - s) ** 2 / (9 * G);
}
/** Relative error in percent. */
export const pctErr = (mine: number, exact: number) => (Math.abs(mine - exact) / Math.abs(exact)) * 100;

/* ------------------------------------------------------------------ a 1D finite-volume solver (the scheme the lessons teach) */

const DRY = 1e-6;
/** Rusanov face flux between a left state (h, hu) and a right state: [mass flux, momentum flux, fastest speed a]. */
export function rusanov(hL: number, qL: number, hR: number, qR: number): [number, number, number] {
  const uL = hL > DRY ? qL / hL : 0, uR = hR > DRY ? qR / hR : 0;
  const a = Math.max(Math.abs(uL) + Math.sqrt(G * Math.max(hL, 0)), Math.abs(uR) + Math.sqrt(G * Math.max(hR, 0)));
  const fL0 = hL * uL, fR0 = hR * uR, fL1 = hL * uL * uL + 0.5 * G * hL * hL, fR1 = hR * uR * uR + 0.5 * G * hR * hR;
  return [0.5 * (fL0 + fR0) - 0.5 * a * (hR - hL), 0.5 * (fL1 + fR1) - 0.5 * a * (qR - qL), a];
}
/** One step of the 1D shallow-water equations with walls at both ends. Each face flux is computed once and used by both cells. */
export function swStep(h: number[], q: number[], dx: number, dt: number) {
  const n = h.length, Fh = new Array(n + 1).fill(0), Fq = new Array(n + 1).fill(0);
  for (let f = 0; f <= n; f++) {
    // Face f sits between cell f-1 and cell f. Outside the ends, a mirror cell: same depth, opposite flow.
    const hL = f === 0 ? h[0] : h[f - 1], qL = f === 0 ? -q[0] : q[f - 1];
    const hR = f === n ? h[n - 1] : h[f], qR = f === n ? -q[n - 1] : q[f];
    const [a, b] = rusanov(hL, qL, hR, qR); Fh[f] = a; Fq[f] = b;
  }
  const h2 = h.map((v, i) => v - (dt / dx) * (Fh[i + 1] - Fh[i]));
  const q2 = q.map((v, i) => (h2[i] > DRY ? v - (dt / dx) * (Fq[i + 1] - Fq[i]) : 0));
  return { h: h2.map(v => Math.max(v, 0)), q: q2, Fh };
}
/** The fastest signal anywhere in the grid, |u| + √(g h). */
export function fastest(h: number[], q: number[]) { let a = 0; for (let i = 0; i < h.length; i++) { const u = h[i] > DRY ? q[i] / h[i] : 0; a = Math.max(a, Math.abs(u) + Math.sqrt(G * h[i])); } return a; }
export const total = (h: number[], dx: number) => h.reduce((s, v) => s + v, 0) * dx;

/** The dam break run with the solver: n cells from -500 m to 500 m, lake of depth h0 on the left, until time t. */
export function damRun(n: number, h0: number, tEnd: number) {
  const L = 1000, dx = L / n, x = Array.from({ length: n }, (_, i) => -500 + (i + 0.5) * dx);
  let h = x.map(v => (v < 0 ? h0 : 0)), q: number[] = new Array(n).fill(0), t = 0;
  while (t < tEnd - 1e-12) { const dt = Math.min(0.45 * dx / fastest(h, q), tEnd - t); const r = swStep(h, q, dx, dt); h = r.h; q = r.q; t += dt; }
  // Depth at the dam: the two cells either side of x = 0, averaged.
  const atDam = 0.5 * (h[n / 2 - 1] + h[n / 2]);
  let front = -500; for (let i = n - 1; i >= 0; i--) if (h[i] > 1e-3) { front = x[i] + dx / 2; break; }
  return { x, h, atDam, front };
}

/** The CFL demonstration: 200 cells of 1 km, 4,000 m deep, a 1 m bump; time step = ratio × the CFL limit. Returns the highest point above 4,000 m after each step (stops when it passes a million metres or stops being a number). */
export function blowupRun(ratio: number, steps = 150) {
  const n = 200, dx = 1000, dt = ratio * cflDt(dx, 4000);
  let h = Array.from({ length: n }, (_, i) => 4000 + Math.exp(-(((i * dx - 100e3) / 2e3) ** 2))), q: number[] = new Array(n).fill(0);
  const out: number[] = [];
  for (let k = 0; k < steps; k++) {
    const r = swStep(h, q, dx, dt); h = r.h; q = r.q;
    let m = -Infinity; for (const v of h) m = Math.max(m, v);
    out.push(m - 4000);
    if (!Number.isFinite(m) || m - 4000 > 1e6) break;
  }
  return out;
}

/** Green's law: amplitude at depth h, starting from a0 at depth h0. */
export const greens = (a0: number, h0: number, h: number) => a0 * Math.pow(h0 / h, 0.25);

/** Shoaling run: a small wave (linear long-wave equations, staggered grid) crossing 300 km of 4,000 m water, then a slope
 * of the given length up to a 50 m shelf. Returns the depth and the highest surface seen in each cell on the slope, and the
 * fitted exponent (slope of log amplitude against log depth). */
export function shoalRun(slopeKm: number) {
  const dx = 1000, L0 = 300e3, Ls = slopeKm * 1000, Lsh = 150e3, deep = 4000, shelf = 50, a0 = 0.5;
  const N = Math.round((L0 + Ls + Lsh) / dx);
  const depth = (x: number) => (x < L0 ? deep : x < L0 + Ls ? deep + ((shelf - deep) * (x - L0)) / Ls : shelf);
  const xc = Array.from({ length: N }, (_, i) => (i + 0.5) * dx), hf = Array.from({ length: N + 1 }, (_, i) => depth(i * dx));
  const bump = (x: number) => a0 * Math.exp(-(((x - 150e3) / 30e3) ** 2));
  const eta = xc.map(bump), u = hf.map((h, i) => (i === 0 || i === N ? 0 : bump(i * dx) * Math.sqrt(G / h)));
  const dt = (0.5 * dx) / waveSpeed(deep), mx = eta.slice(), probe = Math.round((L0 + Ls + Lsh - 40e3) / dx);
  for (let k = 0; k < 200000; k++) {
    for (let i = 1; i < N; i++) u[i] -= ((G * dt) / dx) * (eta[i] - eta[i - 1]);
    for (let i = 0; i < N; i++) { eta[i] -= (dt / dx) * (hf[i + 1] * u[i + 1] - hf[i] * u[i]); if (eta[i] > mx[i]) mx[i] = eta[i]; }
    if (eta[probe] > 0.05 * a0) break;
  }
  const pts: [number, number][] = [];
  for (let i = 0; i < N; i++) if (xc[i] > L0 && xc[i] < L0 + Ls) pts.push([depth(xc[i]), mx[i]]);
  return { pts, a0, deep, shelf, exponent: fitSlope(pts.map(p => Math.log(p[0])), pts.map(p => Math.log(p[1]))) };
}
/** Least-squares slope of y against x. */
export function fitSlope(x: number[], y: number[]) {
  const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; }
  return sxy / sxx;
}
/** Water wave speed for any wavelength (m) and depth: √(g/k × tanh(k h)). For long waves it becomes √(g h). */
export function dispersionSpeed(wavelength: number, depth: number) { const k = (2 * Math.PI) / wavelength; return Math.sqrt((G / k) * Math.tanh(k * depth)); }

/* ------------------------------------------------------------------ a tide-gauge record and arrival times */

/** A made-up tide-gauge record: one sample every 5 s for 4 hours, sea noise of 1.5 cm, and a wave arriving at 120 minutes. */
export function gaugeSeries() {
  const r = rng(21), out: number[] = [];
  for (let k = 0; k <= 2880; k++) {
    const tm = (k * 5) / 60, s = tm - 120;
    out.push(gaussian(r, 0.015) + (s >= 0 ? 0.6 * Math.sin((2 * Math.PI * s) / 20) * Math.exp(-s / 40) : 0));
  }
  return out;
}
/** Julia's findfirst: the 1-based index of the first value above the mark, or 0 for none. */
export function firstAbove(series: number[], mark: number) { const i = series.findIndex(v => v > mark); return i < 0 ? 0 : i + 1; }
/** Time in minutes of a 1-based sample index, for samples every dt seconds starting at t = 0. */
export const indexToMinutes = (i: number, dt: number) => ((i - 1) * dt) / 60;
/** Gaussian bump: height at distance r from the centre. */
export const bumpHeight = (A: number, r: number, sigma: number) => A * Math.exp(-(r * r) / (2 * sigma * sigma));
/** Root mean square of a list of misses. */
export const rmse = (e: number[]) => Math.sqrt(e.reduce((s, v) => s + v * v, 0) / e.length);

/** A made-up basin, 2,000 km square: 4,000 m deep, a coast on the right with a 300 km shelf, and an island. Depth in m, 0 = land. */
export function basinDepth(xKm: number, yKm: number) {
  const coast = 1800 + 80 * Math.sin(yKm / 260);
  if (xKm >= coast) return 0;
  const isl = Math.hypot(xKm - 1150, yKm - 1450);
  if (isl < 60) return 0;
  let d = 4000;
  if (xKm > coast - 300) d = Math.min(d, 100 + (3900 * (coast - xKm)) / 300);
  if (isl < 220) d = Math.min(d, 100 + (3900 * (isl - 60)) / 160);
  return d;
}
/** Arrival time (s) in every cell of an n × n grid over the basin, by Dijkstra: each step between neighbours takes distance ÷ average speed. */
export function arrivalGrid(n: number, sxKm: number, syKm: number, depthFn = basinDepth) {
  const dx = 2000 / n, dep = new Float64Array(n * n), T = new Float64Array(n * n).fill(Infinity), done = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) dep[j * n + i] = depthFn((i + 0.5) * dx, (j + 0.5) * dx);
  const si = Math.min(n - 1, Math.floor(sxKm / dx)), sj = Math.min(n - 1, Math.floor(syKm / dx));
  const heap: [number, number][] = [];
  const push = (t: number, k: number) => { heap.push([t, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const s = sj * n + si; if (dep[s] <= 0) return { T, dep, dx };
  T[s] = 0; push(0, s);
  while (heap.length) {
    const [t, k] = pop(); if (done[k]) continue; done[k] = 1;
    const i = k % n, j = (k - i) / n;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= n || b >= n) continue;
      const kk = b * n + a; if (dep[kk] <= 0 || done[kk]) continue;
      const tt = t + (Math.hypot(di, dj) * dx * 1000) / (0.5 * (waveSpeed(dep[k]) + waveSpeed(dep[kk])));
      if (tt < T[kk]) { T[kk] = tt; push(tt, kk); }
    }
  }
  return { T, dep, dx };
}

/* ------------------------------------------------------------------ small drawing helpers */

function label(c: VizCtx, sx: number, sy: number, t: string, col: string, size = 12, align: CanvasTextAlign = 'left') { c.txt(sx, sy, t, col, size, align); }
function fillUnder(c: VizCtx, top: [number, number][], bottom: [number, number][], col: string) {
  const ctx = c.ctx; ctx.save(); ctx.fillStyle = col; ctx.beginPath();
  top.forEach(([x, y], i) => (i ? ctx.lineTo(c.X(x), c.Y(y)) : ctx.moveTo(c.X(x), c.Y(y))));
  for (let i = bottom.length - 1; i >= 0; i--) ctx.lineTo(c.X(bottom[i][0]), c.Y(bottom[i][1]));
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function dashed(c: VizCtx, pts: [number, number][], col: string, w = 1.2) { const ctx = c.ctx; ctx.save(); ctx.setLineDash([5, 4]); c.path(pts, col, w); ctx.restore(); }

/* ------------------------------------------------------------------ step 1: the basin at true scale */

/** Floor of the side view: 4,000 m deep basin, shelf from 1,500 km to the coast at 1,850 km, then a hill. Heights in km. */
export function sideFloor(xKm: number) {
  if (xKm < 1500) return -4;
  if (xKm < 1850) return -4 + (3.9 * (xKm - 1500)) / 350 - 0.1 * ((xKm - 1500) / 350);
  return Math.min(0.5, (xKm - 1850) / 300);
}
/** Pixels the ocean's depth fills on screen when a basin widthKm wide is drawn across screenPx, stretched E times. */
export const drawnPx = (depthKm: number, widthKm: number, E: number, screenPx: number) => (depthKm / widthKm) * E * screenPx;

VIZ.n4p1_scale = {
  ...STEP,
  title: 'An ocean at true scale is a line',
  eq: 'drawn depth = real depth × exaggeration  ·  always print the factor on screen',
  note: 'A side view of a 2,000 km basin, 4 km deep, with a shelf near the coast. At ×1 the whole ocean is thinner than a line. Stretch only the heights until you can see the sea floor, and notice the label that tells the viewer you did.',
  h: 320,
  params: [{ k: 'E', label: 'Vertical exaggeration', min: 1, max: 200, val: 1, step: 1, unit: '×' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const E = Number(P.E);
    c.resize(); c.bg(); c.view(-40, 2040, -880, 200, false);
    const fl: [number, number][] = [], sea: [number, number][] = [];
    for (let x = 0; x <= 2000; x += 5) { fl.push([x, sideFloor(x) * E]); sea.push([x, Math.max(0, sideFloor(x) * E)]); }
    fillUnder(c, sea.filter(p => p[0] <= 1850), fl.filter(p => p[0] <= 1850), SEA);
    c.path(fl, FLOOR, 2.5); c.path([[0, 0], [1850, 0]], BACK, 1.5);
    c.dot(500, 0, 7, RED); label(c, c.X(500), c.Y(0) - 26, 'quake', RED, 12, 'center');
    c.dot(1850, 0, 6, UP); label(c, c.X(1850), c.Y(0) - 26, 'town', UP, 12, 'center');
    label(c, c.X(0), c.Y(200) + 4, `heights × ${E}`, GOLD, 15, 'left');
    label(c, c.X(1000), c.Y(-880) - 22, '2,000 km', MUTED, 12, 'center');
  },
  stats(_S: any, P: any) {
    const E = Number(P.E);
    return [['Depth ÷ width as drawn', `4 × ${E} ÷ 2,000 = ${((4 * E) / 2000).toFixed(3)}`], ['On a 1,000 px wide screen', `${drawnPx(4, 2000, E, 1000).toFixed(0)} px tall`]];
  },
};

/* ------------------------------------------------------------------ step 3: a PDE is about place and time */

/** A bump 1 m high and 80 km wide, starting at 300 km and moving right at 713 km/h (11.9 km per minute). */
export function humpEta(xKm: number, tMin: number) { const c = (waveSpeed(4000) * 60) / 1000; return Math.exp(-(((xKm - 300 - c * tMin) / 80) ** 2)); }

VIZ.n4p1_pde = {
  ...STEP,
  title: 'One height, two inputs: where and when',
  eq: 'η(x, t)  ·  top: a photo at one time t  ·  bottom: a gauge at one place x',
  note: 'The top picture is the whole sea at one moment, like a photo from a plane. The bottom is what a tide gauge at one place records over time. Move the time: the photo changes. Move the gauge: its record changes. The height needs both numbers.',
  h: 400,
  params: [
    { k: 't', label: 'Time t', min: 0, max: 100, val: 30, step: 1, unit: ' min' },
    { k: 'xg', label: 'Gauge position x', min: 400, max: 1500, val: 700, step: 10, unit: ' km' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const t = Number(P.t), xg = Number(P.xg), half = Math.round(c.H / 2);
    c.resize(); c.bg();
    const o = c.pads(46, 20, 30, c.H - half + 16);
    c.view(0, 1600, -0.2, 1.3, false);
    const top: [number, number][] = []; for (let x = 0; x <= 1600; x += 5) top.push([x, humpEta(x, t)]);
    fillUnder(c, top, top.map(p => [p[0], -0.2] as [number, number]), SEA); c.path(top, BACK, 2);
    c.path([[xg, -0.2], [xg, 1.25]], GOLD, 1.2); c.dot(xg, humpEta(xg, t), 6, GOLD);
    label(c, c.X(0) + 4, 6, `photo at t = ${t} min`, TEXT, 13);
    label(c, c.X(xg) + 6, c.Y(1.25), 'gauge', GOLD, 12);
    for (const x of [0, 400, 800, 1200, 1600]) label(c, c.X(x), c.Y(-0.2) + 3, `${x} km`, MUTED, 10, x === 1600 ? 'right' : 'center');
    c.unpad(o);
    const o2 = c.pads(46, 20, half + 22, 22);
    c.view(0, 100, -0.2, 1.3, false);
    const rec: [number, number][] = []; for (let s = 0; s <= 100; s += 0.5) rec.push([s, humpEta(xg, s)]);
    c.path([[0, 0], [100, 0]], MUTED, 1); c.path(rec, GOLD, 2); c.dot(t, humpEta(xg, t), 6, GOLD);
    label(c, c.X(0) + 4, half + 2, `gauge record at x = ${xg} km`, TEXT, 13);
    for (const s of [0, 25, 50, 75, 100]) label(c, c.X(s), c.Y(-0.2) + 3, `${s} min`, MUTED, 10, s === 100 ? 'right' : 'center');
    c.unpad(o2);
  },
  stats(_S: any, P: any) {
    const t = Number(P.t), xg = Number(P.xg), e = 1e-3;
    return [['η at the gauge now', `${humpEta(xg, t).toFixed(2)} m`], ['∂η/∂t: rising per minute', `${((humpEta(xg, t + e) - humpEta(xg, t - e)) / (2 * e)).toFixed(3)} m`], ['∂η/∂x: slope per km', `${((humpEta(xg + e, t) - humpEta(xg - e, t)) / (2 * e)).toFixed(4)} m`]];
  },
};

/* ------------------------------------------------------------------ step 3: cells and faces */

const CELLS = 24;
function cellsInit(A: number) { const h = Array.from({ length: CELLS }, (_, i) => 0.4 + A * Math.exp(-(((i - 7.5) / 2) ** 2))); return { h, q: new Array(CELLS).fill(0), Fh: new Array(CELLS + 1).fill(0), acc: 0, k: 0, start: total(h, 1) }; }
VIZ.n4p1_cells = {
  ...STEP,
  title: 'Water moving from cell to cell',
  eq: 'new h = h − dt/dx × (flux out of the right face − flux in at the left face)',
  note: 'Each bar is one cell of a channel, 1 m wide, with walls at both ends. Each arrow is the flux across one face: the water passing per second. The same arrow takes water from one cell and gives it to the next, so watch the total: it does not change, however the water sloshes.',
  h: 320, autoplay: true, resetOnParam: true,
  params: [{ k: 'A', label: 'Height of the bump', min: 0, max: 0.8, val: 0.5, step: 0.05, unit: ' m' }],
  init(P: any) { return cellsInit(Number(P.A)); },
  step(S: any, dt: number) {
    S.acc += Math.min(dt, 0.05);
    while (S.acc > 0.07) { S.acc -= 0.07; const r = swStep(S.h, S.q, 1, 0.4 / fastest(S.h, S.q)); S.h = r.h; S.q = r.q; S.Fh = r.Fh; S.k++; }
    if (S.k > 260) Object.assign(S, cellsInit(S.A0 ?? 0.5));
  },
  draw(c: VizCtx, S: any, P: any) {
    S.A0 = Number(P.A);
    c.resize(); c.bg(); c.view(-0.6, CELLS + 0.6, -0.1, 1.75, false);
    S.h.forEach((h: number, i: number) => { const ctx = c.ctx; ctx.save(); ctx.fillStyle = SEA; ctx.strokeStyle = 'rgba(88,166,255,.8)'; ctx.fillRect(c.X(i + 0.04), c.Y(h), c.X(i + 0.96) - c.X(i + 0.04), c.Y(0) - c.Y(h)); ctx.strokeRect(c.X(i + 0.04), c.Y(h), c.X(i + 0.96) - c.X(i + 0.04), c.Y(0) - c.Y(h)); ctx.restore(); });
    c.path([[0, 0], [CELLS, 0]], MUTED, 1.5); c.path([[0, 0], [0, 1.4]], TEXT, 3); c.path([[CELLS, 0], [CELLS, 1.4]], TEXT, 3);
    const big = Math.max(0.05, ...S.Fh.map((v: number) => Math.abs(v)));
    S.Fh.forEach((f: number, i: number) => { if (Math.abs(f) > 0.25 * big) { const L = (0.45 * f) / big; arrow(c, i - L, 1.5, i + L, 1.5, FORCE, undefined, 2); } });
    label(c, c.X(0), c.Y(1.75), `total water ${total(S.h, 1).toFixed(6)} m² (start ${S.start.toFixed(6)})`, TEXT, 13);
  },
  stats(S: any) { return [['Steps taken', `${S.k}`], ['Total now − total at start', `${(total(S.h, 1) - S.start).toExponential(1)} m²`]]; },
};

/* ------------------------------------------------------------------ step 4: speed, CFL and the dam break */

VIZ.n4p1_speed = {
  ...STEP,
  title: 'Deeper water, faster wave',
  eq: 'c = √(g × depth)  ·  × 3.6 turns m/s into km/h',
  note: 'The curve is the speed of a tsunami at every depth. Move the depth and read the speed. Notice how gently it falls in deep water and how steeply near the coast: a quarter of the depth gives half the speed.',
  h: 320,
  params: [{ k: 'd', label: 'Depth', min: 10, max: 6000, val: 4000, step: 10, unit: ' m' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const d = Number(P.d), v = waveSpeed(d);
    c.resize(); c.bg(); c.view(-200, 6300, -20, 280, false);
    c.path([[0, 0], [6000, 0]], MUTED, 1.2); c.path([[0, 0], [0, 260]], MUTED, 1.2);
    for (const x of [0, 2000, 4000, 6000]) label(c, c.X(x), c.Y(0) + 5, `${x} m`, MUTED, 11, x === 6000 ? 'right' : 'center');
    for (const y of [100, 200]) label(c, c.X(0) - 6, c.Y(y) - 6, `${y}`, MUTED, 11, 'right');
    label(c, c.X(0) + 6, c.Y(275), 'speed, m/s', MUTED, 11);
    const cur: [number, number][] = []; for (let x = 0; x <= 6000; x += 20) cur.push([x, waveSpeed(x)]); c.path(cur, LESSON, 2.5);
    c.path([[d, 0], [d, v]], 'rgba(227,179,65,.5)', 1); c.dot(d, v, 7, FORCE);
    label(c, c.X(d) + (d > 4500 ? -10 : 10), c.Y(v) + 10, `${v.toFixed(1)} m/s = ${(v * 3.6).toFixed(0)} km/h`, FORCE, 13, d > 4500 ? 'right' : 'left');
  },
  stats(_S: any, P: any) { const d = Number(P.d), v = waveSpeed(d); return [['√(9.81 × depth)', `${v.toFixed(2)} m/s`], ['In km/h', `${(v * 3.6).toFixed(0)} km/h`], ['1,700 km would take', `${(1700 / (v * 3.6)).toFixed(2)} hours`]]; },
};

VIZ.n4p1_courant = {
  ...STEP,
  title: 'How far does the wave go in one step?',
  eq: 'distance in one step = c × dt  ·  Courant number = c × dt ÷ dx  ·  keep it at or below 1',
  note: 'Each box is one grid cell. The arrow is how far a real wave travels in one time step, starting from the middle of a cell. Your solver only lets a cell hear from its next-door neighbours each step. If the arrow reaches past the next cell, the wave has outrun the solver.',
  h: 260,
  params: [
    { k: 'd', label: 'Depth', min: 100, max: 6000, val: 4000, step: 100, unit: ' m' },
    { k: 'dx', label: 'Cell size dx', min: 250, max: 4000, val: 1000, step: 250, unit: ' m' },
    { k: 'dt', label: 'Time step dt', min: 0.5, max: 30, val: 4, step: 0.5, unit: ' s' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const d = Number(P.d), dx = Number(P.dx), dt = Number(P.dt), C = courant(d, dt, dx), ok = C <= 1;
    c.resize(); c.bg(); c.view(-0.3, 8.3, -1.2, 2.4, false);
    for (let i = 0; i < 8; i++) { const ctx = c.ctx; ctx.save(); ctx.strokeStyle = 'rgba(200,210,225,.5)'; ctx.fillStyle = i === 1 ? 'rgba(157,140,255,.18)' : 'rgba(88,166,255,.10)'; ctx.fillRect(c.X(i + 0.03), c.Y(1), c.X(i + 0.97) - c.X(i + 0.03), c.Y(0) - c.Y(1)); ctx.strokeRect(c.X(i + 0.03), c.Y(1), c.X(i + 0.97) - c.X(i + 0.03), c.Y(0) - c.Y(1)); ctx.restore(); }
    c.path([[2.5, -0.15], [2.5, 1.15]], UP, 1.5); label(c, c.X(2.5), c.Y(-0.2), 'next cell\'s middle', UP, 11, 'center');
    const end = Math.min(1.5 + C, 8.2);
    arrow(c, 1.5, 1.6, end, 1.6, ok ? UP : RED, undefined, 3);
    label(c, c.X(1.5), c.Y(2.35), `c × dt = ${waveSpeed(d).toFixed(0)} × ${dt} = ${(waveSpeed(d) * dt).toFixed(0)} m`, ok ? UP : RED, 13);
    label(c, c.X(8), c.Y(-0.6), ok ? 'the solver keeps up' : 'the wave skips past: unstable', ok ? UP : RED, 13, 'right');
  },
  stats(_S: any, P: any) { const d = Number(P.d), dx = Number(P.dx), dt = Number(P.dt); return [['Courant number', courant(d, dt, dx).toFixed(2)], ['dt limit = dx ÷ c', `${cflDt(dx, d).toFixed(3)} s`]]; },
};

const ritterCache = new Map<string, ReturnType<typeof damRun>>();
function damCached(n: number, h0: number, t: number) { const k = `${n}|${h0}|${t}`; if (!ritterCache.has(k)) { if (ritterCache.size > 60) ritterCache.clear(); ritterCache.set(k, damRun(n, h0, t)); } return ritterCache.get(k)!; }
VIZ.n4p1_ritter = {
  ...STEP,
  title: 'A dam bursts: the exact answer, and a solver',
  eq: 'c0 = √(g h0)  ·  depth at the dam = 4/9 × h0  ·  front speed = 2 × c0  ·  the lake drops from c0 × t behind the dam',
  note: 'The white line is Ritter\'s exact answer. The blue is the solver from your lessons, run on the cells you choose. Move the time: the depth at the dam (dashed line) stays at 4/9 of the lake. Fewer cells smear the front; more cells hug the white line.',
  h: 330,
  params: [
    { k: 'h0', label: 'Lake depth h0', min: 2, max: 20, val: 10, step: 1, unit: ' m' },
    { k: 't', label: 'Time since the dam went', min: 2, max: 20, val: 10, step: 1, unit: ' s' },
    { k: 'n', label: 'Cells across the 1 km channel', min: 100, max: 1600, val: 200, step: 100 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const h0 = Number(P.h0), t = Number(P.t), n = Number(P.n), R = damCached(n, h0, t), r = ritter(h0);
    c.resize(); c.bg(); c.view(-500, 500, -0.12 * h0, 1.3 * h0, false);
    const num: [number, number][] = R.x.map((x, i) => [x, R.h[i]]);
    fillUnder(c, num, num.map(p => [p[0], 0] as [number, number]), SEA); c.path(num, BACK, 1.5);
    const ex: [number, number][] = []; for (let x = -500; x <= 500; x += 2) ex.push([x, ritterDepth(x, t, h0)]); c.path(ex, TEXT, 2);
    c.path([[-500, 0], [500, 0]], MUTED, 1.2);
    dashed(c, [[0, 0], [0, 1.2 * h0]], GOLD);
    label(c, c.X(0) + 8, c.Y(r.h) - 18, `${r.h.toFixed(2)} m at the dam`, GOLD, 12);
    const fx = Math.min(r.front * t, 495); c.dot(fx, 0, 5, FORCE); label(c, c.X(fx) + (fx > 380 ? -8 : 8), c.Y(0) - 24, `front ${(r.front * t).toFixed(0)} m`, FORCE, 12, fx > 380 ? 'right' : 'left');
    label(c, c.X(-500) + 4, c.Y(1.3 * h0) + 2, 'white: exact   blue: solver', MUTED, 11);
    for (const x of [-400, -200, 200, 400]) label(c, c.X(x), c.Y(-0.12 * h0) - 14, `${x} m`, MUTED, 10, 'center');
  },
  stats(_S: any, P: any) {
    const h0 = Number(P.h0), t = Number(P.t), R = damCached(Number(P.n), h0, t), r = ritter(h0);
    return [['Exact depth at the dam', `${r.h.toFixed(4)} m`], ['Solver at the dam', `${R.atDam.toFixed(4)} m (${pctErr(R.atDam, r.h).toFixed(2)}% off)`], ['Front: exact / solver', `${Math.min(500, r.front * t).toFixed(0)} m / ${R.front.toFixed(0)} m`]];
  },
};

/* ------------------------------------------------------------------ step 5: watching it blow up */

const blowCache = new Map<number, number[]>();
const blowCached = (r: number) => { if (!blowCache.has(r)) blowCache.set(r, blowupRun(r)); return blowCache.get(r)!; };
VIZ.n4p1_blowup = {
  ...STEP,
  title: 'Just past the limit, the answer runs away',
  eq: 'dt = ratio × dx ÷ √(g h)  ·  the height axis is logarithmic: each line is 10 times the one below',
  note: 'The same 1 m bump in 4,000 m of water, run twice. Green uses 0.9 of the CFL limit. Red uses the ratio you choose. Under 1 the red line stays down with the green. Just over 1 it creeps, then climbs a fixed amount every step on this log axis: it is being multiplied, until it leaves the chart.',
  h: 330,
  params: [{ k: 'r', label: 'Red run: dt as a fraction of the limit', min: 0.5, max: 1.3, val: 1.1, step: 0.05 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const r = Number(P.r), a = blowCached(0.9), b = blowCached(r);
    c.resize(); c.bg(); c.pads(56, 16, 24, 34); c.view(0, 150, -2, 6.4, false);
    for (let e = -2; e <= 6; e += 2) { c.path([[0, e], [150, e]], 'rgba(120,140,170,.15)', 1); label(c, c.X(0) - 6, c.Y(e) - 6, e === 0 ? '1 m' : `1e${e} m`, MUTED, 10, 'right'); }
    for (const s of [0, 50, 100, 150]) label(c, c.X(s), c.Y(-2) + 5, `step ${s}`, MUTED, 10, s === 150 ? 'right' : 'center');
    const lg = (arr: number[]) => arr.map((v, i) => [i + 1, Math.max(-2, Math.min(6.4, Math.log10(Math.max(v, 1e-3))))] as [number, number]);
    c.path(lg(a), UP, 2.2); c.path(lg(b), RED, 2.2);
    label(c, c.X(150), c.Y(lg(a)[a.length - 1][1]) + 6, '0.9 × limit', UP, 12, 'right');
    const blew = b.length < 150; const last = lg(b)[b.length - 1];
    label(c, Math.min(c.X(last[0]) + 6, c.X(150) - 150), c.Y(last[1]) + (blew ? 4 : -18), blew ? `${r.toFixed(2)} × limit: gone at step ${b.length}` : `${r.toFixed(2)} × limit`, RED, 12, 'left');
    c.pads(46, 14, 24, 30);
  },
  stats(_S: any, P: any) { const b = blowCached(Number(P.r)); return [['Red run', b.length < 150 ? `blew up at step ${b.length}` : `peak after 150 steps ${b[b.length - 1].toFixed(3)} m`], ['Green run, peak after 150 steps', `${blowCached(0.9)[149].toFixed(3)} m`]]; },
};

/* ------------------------------------------------------------------ step 6: the surface decides, not the floor */

/** The three pushes on the water per unit area (m²/s² per metre of flow): from its own depth, from the floor, and their sum. */
export function pushes(h: number, dhdx: number, dzdx: number) { return { pressure: -G * h * dhdx, floor: -G * h * dzdx, net: -G * h * (dhdx + dzdx) }; }
const lakeFloor = (x: number) => -10 + 4 * Math.sin((2 * Math.PI * x) / 1000) + 2 * Math.sin((2 * Math.PI * x) / 370);
const lakeFloorSlope = (x: number) => 4 * ((2 * Math.PI) / 1000) * Math.cos((2 * Math.PI * x) / 1000) + 2 * ((2 * Math.PI) / 370) * Math.cos((2 * Math.PI * x) / 370);
VIZ.n4p1_surface = {
  ...STEP,
  title: 'Water follows the slope of its surface',
  eq: 'push = − g h × ∂h/∂x  − g h × ∂z/∂x  = − g h × ∂η/∂x  ·  η = h + z, the surface',
  note: 'A lake 1 km long over a bumpy floor (heights stretched). The arrows are the net push on the water at five places. With a flat surface every arrow vanishes, however bumpy the floor: the push from the depth and the push from the floor cancel exactly. Tilt the surface and they stop cancelling.',
  h: 320,
  params: [{ k: 's', label: 'Surface tilt', min: -2, max: 2, val: 0, step: 0.25, unit: ' m per km' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const s = Number(P.s) / 1000;
    c.resize(); c.bg(); c.view(-30, 1030, -18, 7, false);
    const fl: [number, number][] = [], su: [number, number][] = [];
    for (let x = 0; x <= 1000; x += 5) { fl.push([x, lakeFloor(x)]); su.push([x, s * (x - 500)]); }
    fillUnder(c, su, fl, SEA); c.path(fl, FLOOR, 2.5); c.path(su, BACK, 2);
    for (const x of [100, 300, 500, 700, 900]) {
      const h = s * (x - 500) - lakeFloor(x), p = pushes(h, s - lakeFloorSlope(x), lakeFloorSlope(x)), L = p.net * 0.5;
      c.dot(x, s * (x - 500) - h / 2, 3, MUTED);
      if (Math.abs(L) > 1) arrow(c, x, s * (x - 500) - h / 2, x + L, s * (x - 500) - h / 2, FORCE, undefined, 2.5);
    }
    label(c, c.X(0), c.Y(7), Math.abs(s) < 1e-9 ? 'flat surface: no push anywhere' : 'tilted surface: the water is pushed downhill', s === 0 ? UP : FORCE, 13);
  },
  stats(_S: any, P: any) {
    const s = Number(P.s) / 1000, x = 300, h = s * (x - 500) - lakeFloor(x), p = pushes(h, s - lakeFloorSlope(x), lakeFloorSlope(x));
    return [['At 300 m: push from the depth', p.pressure.toFixed(3)], ['push from the floor', p.floor.toFixed(3)], ['net', Math.abs(p.net) < 1e-9 ? '0' : p.net.toFixed(3)]];
  },
};

/* ------------------------------------------------------------------ step 7: arrival at a gauge */

const GAUGE = gaugeSeries();
VIZ.n4p1_gauge = {
  ...STEP,
  title: 'Arrival: the first time the sea passes a mark',
  eq: 'i = findfirst(v -> v > mark, record)  ·  time = (i − 1) × 5 s',
  note: 'Four hours of a (made-up) tide gauge, one sample every 5 s. The sea is never perfectly still: it jiggles by a centimetre or two. The wave really arrives at 120 minutes. Lower the mark until the noise sets it off early; raise it until the arrival is late.',
  h: 300,
  params: [{ k: 'm', label: 'Mark', min: 0.02, max: 0.5, val: 0.1, step: 0.01, unit: ' m' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const m = Number(P.m), i = firstAbove(GAUGE, m), tm = indexToMinutes(i, 5);
    c.resize(); c.bg(); c.view(-5, 245, -0.6, 0.75, false);
    c.path([[0, 0], [240, 0]], MUTED, 1);
    c.path(GAUGE.map((v, k) => [(k * 5) / 60, v] as [number, number]), BACK, 1.2);
    dashed(c, [[0, m], [240, m]], GOLD); label(c, c.X(2), c.Y(m) - 16, `mark ${m.toFixed(2)} m`, GOLD, 12);
    if (i) { c.path([[tm, -0.6], [tm, 0.7]], tm < 119 ? RED : UP, 1.5); label(c, c.X(tm) + (tm > 150 ? -6 : 6), c.Y(-0.45), `index ${i} → ${tm.toFixed(1)} min`, tm < 119 ? RED : UP, 13, tm > 150 ? 'right' : 'left'); }
    for (const s of [0, 60, 120, 180, 240]) label(c, c.X(s), c.Y(-0.6) + 3, `${s} min`, MUTED, 10, 'center');
  },
  stats(_S: any, P: any) { const i = firstAbove(GAUGE, Number(P.m)), tm = indexToMinutes(i, 5); return [['First index above the mark', i ? String(i) : 'nothing'], ['Arrival', i ? `${tm.toFixed(1)} min (${tm < 119 ? 'too early: noise' : `${(tm - 120).toFixed(1)} min after the true start`})` : '—']]; },
};

/* ------------------------------------------------------------------ step 8: shoaling */

const shoalCache = new Map<number, ReturnType<typeof shoalRun>>();
const shoalCached = (L: number) => { if (!shoalCache.has(L)) shoalCache.set(L, shoalRun(L)); return shoalCache.get(L)!; };
VIZ.n4p1_shoal = {
  ...STEP,
  title: 'Measuring Green\'s law on a simulated shelf',
  eq: 'Green\'s law: amplitude ∝ depth^(−1/4)  ·  on log-log axes, a straight line of slope −1/4',
  note: 'A 0.5 m wave runs from 4,000 m of water up a slope to a 50 m shelf. Each dot is the highest the sea rose in one cell on the slope, from a small wave simulation. The dashed line is Green\'s law. Make the slope very short, which means steep: part of the wave reflects instead of growing, and the dots stop following the line.',
  h: 330,
  params: [{ k: 'L', label: 'Length of the slope', min: 10, max: 800, val: 400, step: 10, unit: ' km' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const R = shoalCached(Number(P.L)), lx = (d: number) => Math.log10(d), ly = (a: number) => Math.log10(a);
    c.resize(); c.bg(); c.pads(56, 20, 24, 34); c.view(lx(5000), lx(35), ly(0.4), ly(2.2), false);
    for (const d of [4000, 1000, 400, 100, 50]) { c.path([[lx(d), ly(0.4)], [lx(d), ly(2.2)]], 'rgba(120,140,170,.15)', 1); label(c, c.X(lx(d)), c.Y(ly(0.4)) + 5, `${d} m`, MUTED, 10, 'center'); }
    for (const a of [0.5, 1, 2]) { c.path([[lx(5000), ly(a)], [lx(35), ly(a)]], 'rgba(120,140,170,.15)', 1); label(c, c.X(lx(5000)) - 6, c.Y(ly(a)) - 6, `${a} m`, MUTED, 10, 'right'); }
    dashed(c, [[lx(4000), ly(greens(0.5, 4000, 4000))], [lx(50), ly(greens(0.5, 4000, 50))]], GOLD, 1.6);
    R.pts.forEach((p, i) => { if (i % 2 === 0) c.dot(lx(p[0]), ly(p[1]), 3, LESSON); });
    label(c, c.X(lx(4000)) + 4, c.Y(ly(2.2)) + 4, `measured slope ${R.exponent.toFixed(3)}   Green −0.250`, TEXT, 13);
    label(c, c.X(lx(35)), c.Y(ly(0.4)) - 34, 'towards the coast →', MUTED, 11, 'right');
    c.pads(46, 14, 24, 30);
  },
  stats(_S: any, P: any) { const R = shoalCached(Number(P.L)), last = R.pts[R.pts.length - 1]; return [['Measured exponent', R.exponent.toFixed(3)], ['Highest at the shelf edge', `${last[1].toFixed(2)} m (Green: ${greens(0.5, 4000, last[0]).toFixed(2)} m)`]]; },
};

/* ------------------------------------------------------------------ step 9: the arrival-time map */

const ARR_N = 64;
const arrCache = new Map<string, ReturnType<typeof arrivalGrid>>();
const arrCached = (sx: number, sy: number) => { const k = `${sx}|${sy}`; if (!arrCache.has(k)) { if (arrCache.size > 40) arrCache.clear(); arrCache.set(k, arrivalGrid(ARR_N, sx, sy)); } return arrCache.get(k)!; };
export const ARR_TOWNS: [string, number, number][] = [['North Bay', 1760, 1750], ['Harbour', 1700, 1000], ['South Point', 1740, 300], ['Island', 1180, 1390]];
VIZ.n4p1_arrivals = {
  ...STEP,
  title: 'An arrival-time map',
  eq: 'colour = first arrival  ·  lines every few minutes are wavefronts  ·  each step between cells takes distance ÷ √(g h)',
  note: 'A made-up basin seen from above: deep water on the left, a shelf along the coast on the right, and an island. The colour is when the wave first reaches each cell; the lines join equal times. Move the quake. Watch the lines crowd together over the shallow shelf, where the wave slows down.',
  h: 440,
  params: [
    { k: 'sx', label: 'Quake: distance from the left', min: 100, max: 1200, val: 400, step: 50, unit: ' km' },
    { k: 'sy', label: 'Quake: distance from the bottom', min: 200, max: 1800, val: 1000, step: 50, unit: ' km' },
    { k: 'gap', label: 'Minutes between lines', min: 10, max: 60, val: 20, step: 10 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const sx = Number(P.sx), sy = Number(P.sy), gap = Number(P.gap) * 60, { T, dep } = arrCached(sx, sy), n = ARR_N;
    c.resize(); c.bg(); c.view(0, 2000, 0, 2000, true);
    const ctx = c.ctx, cw = 2000 / n;
    let tmax = 0; for (const v of T) if (Number.isFinite(v)) tmax = Math.max(tmax, v);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x0 = c.X(i * cw), y0 = c.Y((j + 1) * cw), w = c.X((i + 1) * cw) - x0 + 0.5, hh = c.Y(j * cw) - y0 + 0.5;
      if (dep[k] <= 0) ctx.fillStyle = '#5b4a33';
      else if (!Number.isFinite(T[k])) ctx.fillStyle = '#222';
      else { const f = T[k] / tmax; ctx.fillStyle = `rgb(${Math.round(30 + 200 * f)},${Math.round(60 + 110 * (1 - Math.abs(f - 0.5) * 2) * 0.6 + 40 * (1 - f))},${Math.round(150 - 110 * f)})`; }
      ctx.fillRect(x0, y0, w, hh);
    }
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4; ctx.beginPath();
    const band = (k: number) => (dep[k] > 0 && Number.isFinite(T[k]) ? Math.floor(T[k] / gap) : -1);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, b = band(k); if (b < 0) continue;
      if (i + 1 < n) { const b2 = band(k + 1); if (b2 >= 0 && b2 !== b) { ctx.moveTo(c.X((i + 1) * cw), c.Y(j * cw)); ctx.lineTo(c.X((i + 1) * cw), c.Y((j + 1) * cw)); } }
      if (j + 1 < n) { const b2 = band(k + n); if (b2 >= 0 && b2 !== b) { ctx.moveTo(c.X(i * cw), c.Y((j + 1) * cw)); ctx.lineTo(c.X((i + 1) * cw), c.Y((j + 1) * cw)); } }
    }
    ctx.stroke(); ctx.restore();
    c.dot(sx, sy, 7, RED);
    for (const [name, x, y] of ARR_TOWNS) {
      const k = Math.floor(y / cw) * n + Math.floor(x / cw); c.dot(x, y, 5, '#ffffff');
      const t = T[k], mins = Math.round(t / 60), txt = Number.isFinite(t) ? `${name} ${Math.floor(mins / 60)} h ${String(mins % 60).padStart(2, '0')}` : name;
      c.chip(c.X(x) - (name === 'Island' ? 0 : 150), c.Y(y) - 22, txt, TEXT);
    }
  },
  stats(_S: any, P: any) {
    const { T, dx } = arrCached(Number(P.sx), Number(P.sy)), k = Math.floor(1000 / dx) * ARR_N + Math.floor(1700 / dx);
    return [['Harbour reached after', `${(T[k] / 60).toFixed(0)} min`], ['Lines between quake and Harbour', `${Math.floor(T[k] / (Number(P.gap) * 60))}`]];
  },
};

/* ------------------------------------------------------------------ step 10: dispersion */

VIZ.n4p1_disp = {
  ...STEP,
  title: 'Long waves all travel at √(g h); short ones do not',
  eq: 'true speed = √(g ÷ k × tanh(k h)),  k = 2π ÷ wavelength  ·  shallow-water model: √(g h) for every wavelength',
  note: 'The curve is the true speed of a water wave for each wavelength; the dashed line is what the shallow-water equations assume. For long waves they agree. Shorten the wave below about 20 times the depth (the gold line) and the true wave is noticeably slower: the model gets it wrong.',
  h: 320,
  params: [
    { k: 'L', label: 'Wavelength', min: 2, max: 300, val: 20, step: 1, unit: ' km' },
    { k: 'd', label: 'Depth', min: 500, max: 6000, val: 4000, step: 250, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const L = Number(P.L) * 1000, d = Number(P.d), top = waveSpeed(6000) * 1.12;
    c.resize(); c.bg(); c.view(-8, 310, -15, top, false);
    c.path([[0, 0], [300, 0]], MUTED, 1.2); c.path([[0, 0], [0, top * 0.95]], MUTED, 1.2);
    for (const x of [0, 100, 200, 300]) label(c, c.X(x), c.Y(0) + 5, `${x} km`, MUTED, 11, 'center');
    label(c, c.X(0) + 6, c.Y(top) + 2, 'speed, m/s', MUTED, 11);
    const cur: [number, number][] = []; for (let x = 1; x <= 300; x += 1) cur.push([x, dispersionSpeed(x * 1000, d)]);
    c.path(cur, LESSON, 2.5); dashed(c, [[0, waveSpeed(d)], [300, waveSpeed(d)]], TEXT, 1.4);
    const r20 = (20 * d) / 1000; c.path([[r20, 0], [r20, top * 0.9]], GOLD, 1.2); label(c, c.X(r20) + 4, c.Y(top * 0.9), '20 × depth', GOLD, 11);
    const v = dispersionSpeed(L, d); c.dot(L / 1000, v, 7, FORCE);
    label(c, c.X(L / 1000) + 10, c.Y(v) + 8, `${v.toFixed(0)} m/s`, FORCE, 13, L / 1000 > 220 ? 'right' : 'left');
    label(c, c.X(300), c.Y(waveSpeed(d)) - 18, `√(g h) = ${waveSpeed(d).toFixed(0)} m/s`, TEXT, 12, 'right');
  },
  stats(_S: any, P: any) { const L = Number(P.L) * 1000, d = Number(P.d), v = dispersionSpeed(L, d), s = waveSpeed(d); return [['Wavelength ÷ depth', (L / d).toFixed(1)], ['True speed', `${v.toFixed(1)} m/s`], ['Model too fast by', `${(((s - v) / v) * 100).toFixed(1)}%`]]; },
};
