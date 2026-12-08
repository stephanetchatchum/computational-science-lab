/**
 * Interactive lesson pictures for project n2p1 (Find the Submarine). Every widget name starts with 'n2p1_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; those functions are exported and tested
 * in tests/lessons_n2p1.test.ts.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, LESSON, FORCE, UP, BACK, MUTED, arrow, rng, gaussian } from '../lessons01.js';

export type { VizCtx };
type V3 = [number, number, number];
const RED = '#f85149', GOLD = '#e3b341', INK = '#e6edf3';

/* ---------------- maths ---------------- */

/** Matrix times vector: each answer entry is one row of A times x, added up. */
export function matVec(A: number[][], x: number[]) { return A.map(row => row.reduce((s, a, j) => s + a * x[j], 0)); }

/** Where a1·x + b1·y = c1 crosses a2·x + b2·y = c2. null when the lines are parallel (no single answer). */
export function cross2(a1: number, b1: number, c1: number, a2: number, b2: number, c2: number): [number, number] | null {
  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 1e-12) return null;
  return [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
}

/** The worked 3×3 system: 2x+y+z=4, 4x+3y+3z=10, 8x+7y+9z=24 (answer 1, 1, 1). */
export const ELIM_A = [[2, 1, 1], [4, 3, 3], [8, 7, 9]], ELIM_B = [4, 10, 24];
export interface ElimStage { M: number[][]; L: (number | null)[][]; x: (number | null)[]; note: string; row: number }
/** Every stage of elimination (no row swaps) and back substitution on the worked system, with L filled in as the multipliers appear. */
export function elimStages(A = ELIM_A, b = ELIM_B): ElimStage[] {
  const n = A.length, M = A.map((r, i) => [...r, b[i]]);
  const L: (number | null)[][] = A.map((_, i) => A.map((__, j) => (i === j ? 1 : j > i ? 0 : null)));
  const x: (number | null)[] = A.map(() => null);
  const snap = (note: string, row: number): ElimStage => ({ M: M.map(r => [...r]), L: L.map(r => [...r]), x: [...x], note, row });
  const out = [snap('Start: the numbers of the three equations, with the right-hand side after the bar.', -1)];
  for (let k = 0; k < n; k++) for (let i = k + 1; i < n; i++) {
    const m = M[i][k] / M[k][k];
    for (let j = k; j <= n; j++) M[i][j] -= m * M[k][j];
    L[i][k] = m;
    out.push(snap(`row ${i + 1} − ${m} × row ${k + 1}: the multiplier ${m} makes a zero, and is saved in L.`, i));
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * (x[j] as number);
    x[i] = s / M[i][i];
    out.push(snap(`Back substitution: row ${i + 1} gives x${i + 1} = ${x[i]}.`, i));
  }
  return out;
}

/** Solve [[eps, 1], [1, 1]] x = [1, 2] by elimination, with or without swapping the rows first (partial pivoting). */
export function pivotDemo(eps: number, pivot: boolean): [number, number] {
  let A = [[eps, 1], [1, 1]], b = [1, 2];
  if (pivot && Math.abs(A[1][0]) > Math.abs(A[0][0])) { A = [A[1], A[0]]; b = [b[1], b[0]]; }
  const m = A[1][0] / A[0][0];
  const u22 = A[1][1] - m * A[0][1], c2 = b[1] - m * b[0];
  const x2 = c2 / u22, x1 = (b[0] - A[0][1] * x2) / A[0][0];
  return [x1, x2];
}

export const C_SEA = 1500;
export const SPREAD: V3[] = [[-3000, -3000, 0], [3000, -3000, 0], [0, 3000, 0], [0, 0, 0]];
export const LINE: V3[] = [[-3000, 0, 0], [-1000, 0, 0], [1000, 0, 0], [3000, 0, 0]];
export const TARGET: V3 = [0, 0, -2000];
export const dist3 = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Arrival time at each hydrophone: distance ÷ speed of sound. */
export function arrivalTimes(src: number[], H: number[][], c = C_SEA) { return H.map(h => dist3(src, h) / c); }

/** Flat-map trilateration with hydrophones A (0,0), B (4000,0), C (0,3000): subtract A's circle from the others. */
export const TRI_H: [number, number][] = [[0, 0], [4000, 0], [0, 3000]];
export function trilat2(r0: number, r1: number, r2: number): [number, number] {
  return [(r0 * r0 - r1 * r1 + 4000 * 4000) / 8000, (r0 * r0 - r2 * r2 + 3000 * 3000) / 6000];
}

/** The layout between spread (s = 0) and a straight line (s = 1). */
export function layout(s: number): V3[] { return SPREAD.map((h, i) => h.map((v, k) => (1 - s) * v + s * LINE[i][k]) as V3); }
/** The geometry matrix: one row per hydrophone, the direction from the target to it, scaled to length 1. */
export function geomMatrix(H: number[][], target: number[] = TARGET) {
  return H.map(h => { const d = [h[0] - target[0], h[1] - target[1], h[2] - target[2]], L = Math.hypot(d[0], d[1], d[2]); return d.map(v => v / L); });
}
/** Eigenvalues and eigenvectors of a small symmetric matrix (Jacobi rotations), largest first. */
export function symEig(Min: number[][]): { vals: number[]; vecs: number[][] } {
  const n = Min.length, M = Min.map(r => [...r]);
  const V: number[][] = M.map((_, i) => M.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += M[i][j] ** 2;
    if (off < 1e-30) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(M[p][q]) < 1e-300) continue;
      const th = (M[q][q] - M[p][p]) / (2 * M[p][q]);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = c * a - s * b; M[k][q] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = M[p][k], b = M[q][k]; M[p][k] = c * a - s * b; M[q][k] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
    }
  }
  const idx = M.map((_, i) => i).sort((a, b) => M[b][b] - M[a][a]);
  return { vals: idx.map(i => M[i][i]), vecs: idx.map(i => V.map(r => r[i])) };
}
const ata = (G: number[][]) => G[0].map((_, i) => G[0].map((__, j) => G.reduce((s, r) => s + r[i] * r[j], 0)));
/** Singular values (largest first) and right singular vectors of a tall matrix. */
export function svdTall(G: number[][]) { const { vals, vecs } = symEig(ata(G)); return { s: vals.map(v => Math.sqrt(Math.max(0, v))), V: vecs }; }
/** Condition number: largest singular value ÷ smallest. Infinity when the smallest is zero (singular). */
export function condOf(G: number[][]) { const { s } = svdTall(G); const lo = s[s.length - 1]; return lo < 1e-9 * s[0] ? Infinity : s[0] / lo; }
/** Expected size (root mean square) of the 3D position error when every range has random error of size sigmaR metres. */
export function rmsError(G: number[][], sigmaR: number) { const { s } = svdTall(G); return sigmaR * Math.sqrt(s.reduce((a, v) => a + 1 / (v * v), 0)); }
/** Position errors of n fixes made from noisy ranges (best fit to all four ranges, small-error approximation). */
export function noisyFixes(G: number[][], sigmaR: number, n: number, seed: number): V3[] {
  const { s, V } = svdTall(G), r = rng(seed), out: V3[] = [];
  for (let k = 0; k < n; k++) {
    const dr = G.map(() => gaussian(r, sigmaR));
    const gtd = [0, 1, 2].map(j => G.reduce((a, row, i) => a + row[j] * dr[i], 0));
    const dx: V3 = [0, 0, 0];
    V.forEach((v, i) => { const w = (v[0] * gtd[0] + v[1] * gtd[1] + v[2] * gtd[2]) / (s[i] * s[i]); for (let j = 0; j < 3; j++) dx[j] += w * v[j]; });
    out.push(dx);
  }
  return out;
}
export const rmsOf = (e: number[][]) => Math.sqrt(e.reduce((a, v) => a + v.reduce((b, x) => b + x * x, 0), 0) / e.length);

/** SVD of a 2×2 matrix [[a, b], [c, d]]: stretch factors and the input directions that get them. */
export function svd2(a: number, b: number, c: number, d: number) {
  const { vals, vecs } = symEig([[a * a + c * c, a * b + c * d], [a * b + c * d, b * b + d * d]]);
  return { s: vals.map(v => Math.sqrt(Math.max(0, v))), V: vecs };
}

/** Best straight line through points by least squares, and the sum of squared misses for any line. */
export const LSQ_X = [0, 1, 2, 3, 4, 5], LSQ_Y = [1.4, 1.8, 3.1, 3.3, 4.6, 4.9];
export function lsqLine(xs: number[], ys: number[]) {
  const n = xs.length, mx = xs.reduce((a, v) => a + v, 0) / n, my = ys.reduce((a, v) => a + v, 0) / n;
  let num = 0, den = 0; xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
  const m = num / den; return { m, c: my - m * mx };
}
export function sse(xs: number[], ys: number[], m: number, c: number) { return xs.reduce((a, x, i) => a + (ys[i] - (m * x + c)) ** 2, 0); }

/** Expected position error with Tikhonov regularisation λ, pulling towards a first guess that is x0 away from the truth. */
export const TIK_X0: V3 = [20, 20, 20];
export function tikhonovRms(G: number[][], lam: number, sigmaR: number, x0: number[] = TIK_X0) {
  const { s, V } = svdTall(G);
  return Math.sqrt(s.reduce((a, si, i) => { const p = V[i][0] * x0[0] + V[i][1] * x0[1] + V[i][2] * x0[2], d = si * si + lam;
    return a + (lam / d) ** 2 * p * p + sigmaR * sigmaR * si * si / (d * d); }, 0));
}

/** 95th percentile the way NumPy computes it by default (straight-line between sorted values). */
export function percentile(vals: number[], q: number) {
  const s = [...vals].sort((a, b) => a - b), pos = (q / 100) * (s.length - 1), lo = Math.floor(pos), hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}
export const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
/** Range bias when you assume 1500 m/s but the sound really travelled at cTrue on average. */
export function rangeBias(range: number, cTrue: number, cAssumed = C_SEA) { return (range / cTrue) * cAssumed - range; }

/** A submarine track and noisy fixes once a second, smoothed by predict-and-correct with blend alpha (alpha = 1: raw fixes). */
export function trackSim(alpha: number, seed = 5, n = 120, noise = 40) {
  const r = rng(seed), beta = (alpha * alpha) / (2 - alpha);
  const truth: [number, number][] = [], fixes: [number, number][] = [], est: [number, number][] = [];
  for (let t = 0; t < n; t++) truth.push([-2400 + 40 * t, 900 * Math.sin(t / 30)]);
  truth.forEach(p => fixes.push([p[0] + gaussian(r, noise), p[1] + gaussian(r, noise)]));
  let x = [...fixes[0]], v = [0, 0];
  fixes.forEach((z, k) => {
    if (k > 0) {
      const pred = [x[0] + v[0], x[1] + v[1]], res = [z[0] - pred[0], z[1] - pred[1]];
      x = [pred[0] + alpha * res[0], pred[1] + alpha * res[1]]; v = [v[0] + beta * res[0], v[1] + beta * res[1]];
    }
    est.push([x[0], x[1]]);
  });
  const err = (a: [number, number][]) => a.map((p, i) => Math.hypot(p[0] - truth[i][0], p[1] - truth[i][1])).slice(10);
  return { truth, fixes, est, rawErr: err(fixes), estErr: err(est) };
}

/* ---------------- drawing helpers ---------------- */
const fmt = (v: number, d = 2) => String(parseFloat((Math.abs(v) < 5e-13 ? 0 : v).toFixed(d))).replace('-', '−');
const condTxt = (k: number) => (k === Infinity ? '∞ (singular)' : k >= 100 ? Math.round(k).toLocaleString('en-US') : k.toFixed(2));
/** Text on a dark backing, so it stays readable where lines cross. */
function tag(c: VizCtx, sx: number, sy: number, t: string, col: string, size = 12, align: CanvasTextAlign = 'left') {
  const ctx = c.ctx; ctx.save(); ctx.font = `${size}px ui-monospace, Menlo, monospace`; const w = ctx.measureText(t).width + 8;
  const x0 = align === 'left' ? sx - 4 : align === 'right' ? sx - w + 4 : sx - w / 2;
  ctx.fillStyle = 'rgba(10,14,20,.85)'; ctx.fillRect(x0, sy - 2, w, size + 6); ctx.restore();
  c.txt(sx, sy, t, col, size, align);
}
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const pow10 = (k: number) => '10' + String(k).split('').map(ch => SUP[ch] ?? ch).join('');
function circle(c: VizCtx, x: number, y: number, R: number, col: string, w = 1.5) {
  const pts: [number, number][] = []; for (let i = 0; i <= 90; i++) { const a = (i / 90) * 2 * Math.PI; pts.push([x + R * Math.cos(a), y + R * Math.sin(a)]); }
  c.path(pts, col, w);
}

/* ---------------- step 2: equations, matrices ---------------- */

VIZ.n2p1_twolines = {
  ...STEP,
  title: 'Two equations, two lines, one crossing',
  eq: 'equation 1:  2x + y = 7  ·  equation 2:  a·x + b·y = c',
  note: 'Every point on a line makes its equation true. The answer to both equations at once is where the lines cross. Change equation 2. Make the lines parallel (try a = 4, b = 2) and they never cross: no single answer.',
  h: 360,
  params: [
    { k: 'a', label: 'a', min: -2, max: 6, val: 4, step: 1 },
    { k: 'b', label: 'b', min: -2, max: 6, val: 5, step: 1 },
    { k: 'c', label: 'c', min: 0, max: 30, val: 23, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const a = Number(P.a), b = Number(P.b), cc = Number(P.c);
    c.resize(); c.bg(); c.view(-1, 7, -1, 9, false);
    c.path([[-1, 0], [7, 0]], MUTED, 1); c.path([[0, -1], [0, 9]], MUTED, 1);
    for (let k = 1; k <= 6; k++) c.txt(c.X(k), c.Y(0) + 4, String(k), MUTED, 11, 'center');
    for (let k = 2; k <= 8; k += 2) c.txt(c.X(0) - 6, c.Y(k) - 7, String(k), MUTED, 11, 'right');
    const line = (A: number, B: number, C: number, col: string) => {
      if (Math.abs(B) > 1e-9) c.path([[-1, (C + A) / B], [7, (C - 7 * A) / B]], col, 2.5);
      else if (Math.abs(A) > 1e-9) c.path([[C / A, -1], [C / A, 9]], col, 2.5);
    };
    line(2, 1, 7, BACK); line(a, b, cc, FORCE);
    tag(c, c.X(1.0), c.Y(6.4), '2x + y = 7', BACK, 13, 'left');
    c.txt(c.X(7) - 6, 10, `${a}x + ${b}y = ${cc}`, FORCE, 13, 'right');
    const p = cross2(2, 1, 7, a, b, cc);
    if (p && p[0] > -1 && p[0] < 7 && p[1] > -1 && p[1] < 9) { c.dot(p[0], p[1], 7, UP); tag(c, c.X(p[0]) - 14, c.Y(p[1]) + 10, `(${fmt(p[0])}, ${fmt(p[1])})`, UP, 14, 'right'); }
  },
  stats(_S: any, P: any) {
    const p = cross2(2, 1, 7, Number(P.a), Number(P.b), Number(P.c));
    return [['Crossing point', p ? `x = ${fmt(p[0], 3)},  y = ${fmt(p[1], 3)}` : 'none: the lines are parallel']];
  },
};

VIZ.n2p1_matvec = {
  ...STEP,
  title: 'A matrix turns one arrow into another',
  eq: 'A x = b  ·  first entry = row 1 of A times x  ·  second entry = row 2 of A times x',
  note: 'The blue arrow is x. The orange arrow is A x: what the matrix makes of it. Each entry of A x is one row of the matrix times x, added up. The faint shape shows what A does to the square with corners (0,0) and (1,1).',
  h: 400,
  params: [
    { k: 'a', label: 'row 1, first', min: -3, max: 5, val: 2, step: 0.5 },
    { k: 'b', label: 'row 1, second', min: -3, max: 5, val: 1, step: 0.5 },
    { k: 'c', label: 'row 2, first', min: -3, max: 5, val: 0.5, step: 0.5 },
    { k: 'd', label: 'row 2, second', min: -3, max: 5, val: 1.5, step: 0.5 },
    { k: 'x1', label: 'x, first', min: -3, max: 3, val: 2, step: 0.5 },
    { k: 'x2', label: 'x, second', min: -3, max: 3, val: 1, step: 0.5 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const A = [[Number(P.a), Number(P.b)], [Number(P.c), Number(P.d)]], x = [Number(P.x1), Number(P.x2)], y = matVec(A, x);
    const R = Math.max(1, Math.abs(x[0]), Math.abs(x[1]), Math.abs(y[0]), Math.abs(y[1]), Math.abs(A[0][0] + A[0][1]), Math.abs(A[1][0] + A[1][1]), 1) * 1.2;
    c.resize(); c.bg(); c.view(-R, R, -R, R, true);
    c.path([[-R, 0], [R, 0]], 'rgba(200,210,225,.2)', 1); c.path([[0, -R], [0, R]], 'rgba(200,210,225,.2)', 1);
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(157,140,255,.16)'; ctx.beginPath();
    const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(p => matVec(A, p));
    corners.forEach((p, i) => (i ? ctx.lineTo(c.X(p[0]), c.Y(p[1])) : ctx.moveTo(c.X(p[0]), c.Y(p[1])))); ctx.closePath(); ctx.fill(); ctx.restore();
    arrow(c, 0, 0, x[0], x[1], BACK, `x = (${fmt(x[0])}, ${fmt(x[1])})`, 3, -1);
    arrow(c, 0, 0, y[0], y[1], FORCE, `A x = (${fmt(y[0])}, ${fmt(y[1])})`, 3, 1);
  },
  stats(_S: any, P: any) {
    const a = Number(P.a), b = Number(P.b), cc = Number(P.c), d = Number(P.d), x1 = Number(P.x1), x2 = Number(P.x2);
    return [['first entry', `${fmt(a)}×${fmt(x1)} + ${fmt(b)}×${fmt(x2)} = ${fmt(a * x1 + b * x2)}`], ['second entry', `${fmt(cc)}×${fmt(x1)} + ${fmt(d)}×${fmt(x2)} = ${fmt(cc * x1 + d * x2)}`]];
  },
};

/* ---------------- step 3: elimination, LU, pivoting ---------------- */

const STAGES = elimStages();
VIZ.n2p1_elim = {
  ...STEP,
  title: 'Elimination, one move at a time',
  eq: 'row i  ←  row i − multiplier × pivot row  ·  multiplier = number to clear ÷ pivot',
  note: 'Slide through the moves. Each move clears one number below the diagonal to zero. The multipliers you used are kept in L, on the right. When the left part is a staircase (U), read the answers from the bottom row up.',
  h: 330,
  params: [{ k: 'k', label: 'Move', min: 0, max: STAGES.length - 1, val: 0, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const st = STAGES[Math.max(0, Math.min(STAGES.length - 1, Number(P.k)))];
    c.resize(); c.bg();
    const W = c.W, cw = Math.min(62, W / 15), rh = 40, x0 = W * 0.06, y0 = 56, lx = x0 + cw * 5.4;
    c.txt(x0, y0 - 34, 'the equations (A | b)', LESSON, 13, 'left'); c.txt(lx, y0 - 34, 'L (the multipliers)', GOLD, 13, 'left');
    st.M.forEach((row, i) => row.forEach((v, j) => {
      const col = j < i && Math.abs(v) < 1e-12 ? UP : i === st.row ? FORCE : INK;
      c.txt(x0 + j * cw + (j === 3 ? cw * 0.4 : 0) + cw / 2, y0 + i * rh, fmt(v), col, 18, 'center');
    }));
    const bx = x0 + cw * 3.2; c.ctx.save(); c.ctx.strokeStyle = MUTED; c.ctx.beginPath(); c.ctx.moveTo(bx, y0 - 8); c.ctx.lineTo(bx, y0 + rh * 2 + 26); c.ctx.stroke(); c.ctx.restore();
    st.L.forEach((row, i) => row.forEach((v, j) => c.txt(lx + j * cw * 0.8 + cw / 2, y0 + i * rh, v === null ? '·' : fmt(v), v === null ? MUTED : j < i ? GOLD : MUTED, 18, 'center')));
    const xs = st.x.map((v, i) => `x${i + 1} = ${v === null ? '?' : fmt(v)}`).join('    ');
    c.txt(x0, y0 + rh * 3 + 6, xs, UP, 15, 'left');
    c.txt(x0, y0 + rh * 3 + 40, st.note, INK, 13, 'left');
  },
  stats(_S: any, P: any) { return [['Move', `${Number(P.k)} of ${STAGES.length - 1}`]]; },
};

VIZ.n2p1_pivot = {
  ...STEP,
  title: 'A tiny pivot ruins the answer',
  eq: 'ε·x1 + x2 = 1  ·  x1 + x2 = 2  ·  true answer: x1 ≈ 1, x2 ≈ 1',
  note: 'The first pivot is ε, a tiny number. Without a row swap, the multiplier is 1 ÷ ε, enormous, and rounding wipes out x1. Swap the rows first so the bigger number is the pivot, and the same computer gets it right. Make ε smaller.',
  h: 260,
  params: [{ k: 'p', label: 'ε = 10 to the power −', min: 1, max: 20, val: 17, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const eps = 10 ** -Number(P.p), a = pivotDemo(eps, false), b = pivotDemo(eps, true);
    c.resize(); c.bg(); c.view(0, 2.4, -0.2, 2.25, false);
    const bars = (y: number, v: [number, number], col: string, name: string) => {
      c.txt(c.X(0) + 8, c.Y(y + 0.62) - 8, name, col, 13, 'left');
      v.forEach((val, i) => {
        const yy = y + 0.3 - i * 0.32, w = Math.max(0, Math.min(2.2, val));
        c.ctx.save(); c.ctx.fillStyle = col; c.ctx.fillRect(c.X(0.35), c.Y(yy) - 9, c.X(0.35 + w) - c.X(0.35), 18); c.ctx.restore();
        c.txt(c.X(0.1), c.Y(yy) - 8, `x${i + 1}`, MUTED, 12, 'left');
        c.txt(c.X(0.35 + w) + 8, c.Y(yy) - 8, fmt(val, 6), col, 13, 'left');
      });
    };
    bars(1.3, a, RED, 'no row swap'); bars(0.2, b, UP, 'rows swapped first (partial pivoting)');
    c.path([[1.35, -0.1], [1.35, 2.1]], 'rgba(227,179,65,.6)', 1); c.txt(c.X(1.35) + 6, c.Y(2.1) - 2, 'x = 1', GOLD, 11, 'left');
  },
  stats(_S: any, P: any) {
    const eps = 10 ** -Number(P.p), a = pivotDemo(eps, false), b = pivotDemo(eps, true);
    return [['No swap', `x1 = ${a[0].toPrecision(6)}, x2 = ${a[1].toPrecision(6)}`], ['With swap', `x1 = ${b[0].toPrecision(6)}, x2 = ${b[1].toPrecision(6)}`]];
  },
};

/* ---------------- step 4: sound ---------------- */

VIZ.n2p1_soundfront = {
  ...STEP,
  title: 'The sound spreads out at 1,500 m/s',
  eq: 'time = distance ÷ 1,500 m/s  ·  distance = √(dx² + dy² + dz²)',
  note: 'Seen from above. The submarine is 2,000 m below the hydrophones. The ring is where its sound sphere has reached the hydrophones\' level. Each hydrophone lights up when the ring passes it. Move the submarine and watch the order change. Time runs at half speed.',
  h: 420, autoplay: true, resetOnParam: true,
  params: [
    { k: 'x', label: 'Submarine x', min: -3000, max: 3000, val: 800, step: 100, unit: ' m' },
    { k: 'y', label: 'Submarine y', min: -3000, max: 3000, val: -400, step: 100, unit: ' m' },
  ],
  init() { return { t: 0 }; },
  step(S: any, dt: number) { S.t += Math.min(dt, 0.05) * 0.5; if (S.t > 5) S.t = 0; },
  draw(c: VizCtx, S: any, P: any) {
    const src: V3 = [Number(P.x), Number(P.y), -2000], T = arrivalTimes(src, SPREAD), R2 = (C_SEA * S.t) ** 2 - 2000 ** 2;
    c.resize(); c.bg(); c.view(-5200, 5200, -4400, 4400, true);
    if (R2 > 0) circle(c, src[0], src[1], Math.sqrt(R2), 'rgba(88,166,255,.85)', 2.5);
    c.dot(src[0], src[1], 7, LESSON); tag(c, c.X(src[0]) + 10, c.Y(src[1]) + 8, 'sub', LESSON, 12, 'left');
    SPREAD.forEach((h, i) => {
      const lit = S.t >= T[i]; c.dot(h[0], h[1], lit ? 9 : 6, lit ? GOLD : MUTED);
      tag(c, c.X(h[0]), c.Y(h[1]) - 28, `H${i + 1}: ${lit ? `${T[i].toFixed(2)} s` : 'waiting'}`, lit ? GOLD : MUTED, 12, 'center');
    });
    c.txt(14, 12, `t = ${S.t.toFixed(2)} s`, INK, 14, 'left');
  },
  stats(_S: any, P: any) { const T = arrivalTimes([Number(P.x), Number(P.y), -2000], SPREAD); return T.map((t, i) => [`H${i + 1}`, `${(t * C_SEA).toFixed(0)} m → ${t.toFixed(3)} s`] as [string, string]); },
};

/* ---------------- step 5: inverting ---------------- */

VIZ.n2p1_trilat = {
  ...STEP,
  title: 'Three circles meet at the submarine',
  eq: 'range = 1,500 × time  ·  the submarine is on a circle of that radius around each hydrophone',
  note: 'Seen from above, on a flat map. Each time gives a range, and a circle of that radius around its hydrophone. With perfect times all three circles meet at one point: the green dot from the subtraction trick lands on it. Add a timing error at B and the circles stop meeting; the fix moves.',
  h: 420,
  params: [
    { k: 'x', label: 'Submarine x', min: 500, max: 3500, val: 1000, step: 100, unit: ' m' },
    { k: 'y', label: 'Submarine y', min: 500, max: 2500, val: 2000, step: 100, unit: ' m' },
    { k: 'e', label: 'Timing error at B', min: -100, max: 100, val: 0, step: 5, unit: ' ms' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const sx = Number(P.x), sy = Number(P.y), e = Number(P.e) / 1000;
    const r = TRI_H.map(h => Math.hypot(sx - h[0], sy - h[1])); r[1] += C_SEA * e;
    const f = trilat2(r[0], r[1], r[2]);
    c.resize(); c.bg(); c.view(-2600, 6200, -1800, 5000, true);
    const cols = [BACK, FORCE, GOLD], names = ['A', 'B', 'C'];
    TRI_H.forEach((h, i) => { circle(c, h[0], h[1], Math.max(0, r[i]), cols[i], 1.8); c.dot(h[0], h[1], 6, cols[i]); tag(c, c.X(h[0]) - 10, c.Y(h[1]) + 6, names[i], cols[i], 14, 'right'); });
    c.dot(sx, sy, 6, LESSON); tag(c, c.X(sx) - 12, c.Y(sy) - 26, 'true', LESSON, 12, 'right');
    c.dot(f[0], f[1], 6, UP); tag(c, c.X(f[0]) + 12, c.Y(f[1]) + 8, 'fix', UP, 12, 'left');
  },
  stats(_S: any, P: any) {
    const sx = Number(P.x), sy = Number(P.y), e = Number(P.e) / 1000;
    const r = TRI_H.map(h => Math.hypot(sx - h[0], sy - h[1])); r[1] += C_SEA * e; const f = trilat2(r[0], r[1], r[2]);
    return [['Ranges A, B, C', r.map(v => `${v.toFixed(0)} m`).join(', ')], ['Fix', `(${f[0].toFixed(1)}, ${f[1].toFixed(1)})`], ['Miss', `${Math.hypot(f[0] - sx, f[1] - sy).toFixed(1)} m`]];
  },
};

/* ---------------- step 6: geometry ---------------- */

/** A simple slanted 3D view: x across, y going back and to the right, z up. */
const proj = (p: number[]): [number, number] => [p[0] + 0.5 * p[1], 0.35 * p[1] + 1.2 * p[2]];
VIZ.n2p1_layout = {
  ...STEP,
  title: 'Spread out or in a line',
  eq: 'geometry matrix: one row per hydrophone = direction from the submarine to it, length 1  ·  condition number = how much it can multiply an error',
  note: 'A slanted 3D view: the grey sheet is the hydrophones\' level, the submarine is 2,000 m below its middle. The purple lines are the directions each hydrophone "looks" along. Slide them into a straight line: all the purple lines end up in one upright sheet, and the green arrow, the direction they find hardest to see, swings round to point straight across that sheet.',
  h: 420,
  params: [{ k: 's', label: 'How close to a straight line', min: 0, max: 100, val: 0, step: 1, unit: '%' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const s = Number(P.s) / 100, H = layout(s), G = geomMatrix(H), k = condOf(G), v = svdTall(G).V[2];
    c.resize(); c.bg(); c.view(-6300, 6300, -3500, 1700, true);
    const ctx = c.ctx, sheet = [[-4000, -4000, 0], [4000, -4000, 0], [4000, 4000, 0], [-4000, 4000, 0]].map(proj);
    ctx.save(); ctx.fillStyle = 'rgba(200,210,225,.07)'; ctx.strokeStyle = 'rgba(200,210,225,.25)'; ctx.beginPath();
    sheet.forEach((p, i) => (i ? ctx.lineTo(c.X(p[0]), c.Y(p[1])) : ctx.moveTo(c.X(p[0]), c.Y(p[1])))); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    const sub = proj(TARGET);
    c.path([proj([0, 0, 0]), sub], 'rgba(200,210,225,.25)', 1);
    H.forEach(h => c.path([sub, proj(h)], 'rgba(157,140,255,.8)', 1.8));
    H.forEach((h, i) => { const q = proj(h); c.dot(q[0], q[1], 6, GOLD); tag(c, c.X(q[0]) + 8, c.Y(q[1]) - 22, `H${i + 1}`, GOLD, 12, 'left'); });
    c.dot(sub[0], sub[1], 7, LESSON); tag(c, c.X(sub[0]) + 12, c.Y(sub[1]) + 4, 'submarine, 2,000 m below', LESSON, 12, 'left');
    const sg = v[1] >= 0 ? 1 : -1, tipP = proj([TARGET[0] + sg * v[0] * 1400, TARGET[1] + sg * v[1] * 1400, TARGET[2] + sg * v[2] * 1400]);
    arrow(c, sub[0], sub[1], tipP[0], tipP[1], UP, undefined, 3);
    tag(c, c.X(tipP[0]) + 8, c.Y(tipP[1]) - 18, 'hardest to see', UP, 12, 'left');
    tag(c, 14, 12, `condition number ${condTxt(k)}`, k > 50 ? RED : k > 5 ? GOLD : UP, 16, 'left');
  },
  stats(_S: any, P: any) {
    const G = geomMatrix(layout(Number(P.s) / 100)), { s } = svdTall(G);
    return [['Condition number', condTxt(condOf(G))], ['Stretch factors (step 8)', s.map(v => v.toFixed(3)).join(', ')]];
  },
};

VIZ.n2p1_cloud = {
  ...STEP,
  title: 'Where 300 noisy fixes land',
  eq: 'each dot = one fix made from four slightly wrong times  ·  timing error × 1,500 = range error',
  note: 'The middle is the true position, seen from above. Each dot is one fix with random timing errors. Spread out, the dots make a small round blob. Slide towards a line and the blob stretches into a streak, across the line: the direction the hydrophones cannot see. Watch the scale.',
  h: 440,
  params: [
    { k: 's', label: 'How close to a straight line', min: 0, max: 99, val: 0, step: 1, unit: '%' },
    { k: 'ms', label: 'Timing error σ', min: 0.2, max: 3, val: 1, step: 0.1, unit: ' ms' },
    { k: 'w', label: 'Show the weakest direction (0 no, 1 yes)', min: 0, max: 1, val: 0, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const H = layout(Number(P.s) / 100), G = geomMatrix(H), sr = C_SEA * Number(P.ms) / 1000;
    const pts = noisyFixes(G, sr, 300, 21), rms = rmsOf(pts.map(p => [p[0], p[1]]));
    const half = Math.max(10, 2.6 * rms), raw = half / 2.5, mag = 10 ** Math.floor(Math.log10(raw)), nn = raw / mag, step = (nn < 1.5 ? 1 : nn < 3.5 ? 2 : 5) * mag;
    c.resize(); c.bg(); c.view(-half * 1.15, half * 1.15, -half, half * 1.08, true);
    c.path([[-half * 1.15, 0], [half * 1.15, 0]], 'rgba(200,210,225,.2)', 1); c.path([[0, -half], [0, half]], 'rgba(200,210,225,.2)', 1);
    for (let v = step; v <= half * 1.1; v += step) for (const sg of [-1, 1]) c.txt(c.X(sg * v), c.Y(0) + 4, `${sg < 0 ? '−' : ''}${Math.round(v).toLocaleString('en-US')}`, MUTED, 10, 'center');
    c.txt(c.X(half * 1.15) - 4, c.Y(0) + 18, 'metres', MUTED, 10, 'right');
    pts.forEach(p => c.dot(p[0], p[1], 2.2, 'rgba(240,136,62,.75)'));
    c.dot(0, 0, 5, LESSON);
    if (Number(P.w) > 0) {
      const v = svdTall(G).V[2], L = Math.hypot(v[0], v[1]) || 1, a = half * 0.8;
      arrow(c, -v[0] / L * a, -v[1] / L * a, v[0] / L * a, v[1] / L * a, UP, undefined, 3);
      tag(c, c.X(v[0] / L * a) + 12, c.Y(v[1] / L * a) - 4, 'weakest direction', UP, 13, 'left');
    }
    // small map of the layout, top left
    const ox = 16, oy = 34, sz = 90, sc = sz / 7000; c.txt(ox, 10, `layout, condition ${condTxt(condOf(G))}`, GOLD, 12, 'left');
    c.ctx.save(); c.ctx.strokeStyle = 'rgba(200,210,225,.25)'; c.ctx.strokeRect(ox, oy, sz, sz); c.ctx.restore();
    H.forEach(h => c.sdot(ox + sz / 2 + h[0] * sc, oy + sz / 2 - h[1] * sc, 3.5, GOLD)); c.sdot(ox + sz / 2, oy + sz / 2, 3, LESSON);
  },
  stats(_S: any, P: any) {
    const G = geomMatrix(layout(Number(P.s) / 100)), sr = C_SEA * Number(P.ms) / 1000;
    return [['Range error σ', `${sr.toFixed(2)} m`], ['Typical 3D position error (RMS)', `${rmsOf(noisyFixes(G, sr, 300, 21)).toFixed(1)} m`], ['Condition number', condTxt(condOf(G))]];
  },
};

/* ---------------- step 7: log-log ---------------- */

export const LOGLOG_S = [0, 0.5, 0.75, 0.9, 0.95, 0.98, 0.99, 0.995, 0.998, 0.999];
/** For each layout: its condition number and the RMS position error over 500 noisy fixes. */
export function conditioningStudy(sigmaMs: number, trials = 500) {
  return LOGLOG_S.map((s, i) => { const G = geomMatrix(layout(s)); return { s, cond: condOf(G), err: rmsOf(noisyFixes(G, C_SEA * sigmaMs / 1000, trials, 100 + i)) }; });
}
VIZ.n2p1_loglog = {
  ...STEP,
  title: 'Error against condition number, on log-log axes',
  eq: 'each tick is ten times the last  ·  a straight line at 45° means "ten times one, ten times the other"',
  note: 'Each dot is one layout, from spread out (left) to nearly a line (right): 500 noisy fixes, and their typical error. Both axes go up in steps of ten. The dots fall on a straight line, parallel to the dashed one, which is error = condition number × range error. Change the clock\'s timing error: the whole line moves up or down.',
  h: 400,
  params: [{ k: 'ms', label: 'Timing error σ', min: 0.1, max: 5, val: 1, step: 0.1, unit: ' ms' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const ms = Number(P.ms), data = conditioningStudy(ms), lg = Math.log10;
    c.resize(); c.bg(); c.view(-0.35, 3.3, -1.6, 4.4, false);
    for (let k = 0; k <= 3; k++) { c.path([[k, -1], [k, 4]], 'rgba(200,210,225,.1)', 1); c.txt(c.X(k), c.Y(-1) + 6, (10 ** k).toLocaleString('en-US'), MUTED, 11, 'center'); }
    for (let k = -1; k <= 4; k++) { c.path([[0, k], [3.2, k]], 'rgba(200,210,225,.1)', 1); c.txt(c.X(0) - 8, c.Y(k) - 7, (10 ** k).toLocaleString('en-US'), MUTED, 11, 'right'); }
    c.txt(c.X(3.2), c.Y(-1) + 22, 'condition number', MUTED, 12, 'right');
    c.txt(c.X(0) + 6, c.Y(4.3), 'position error, m', MUTED, 12, 'left');
    const sr = C_SEA * ms / 1000, ln: [number, number][] = [[0, lg(sr)], [3.2, lg(sr) + 3.2]].map(p => [p[0], Math.min(4.4, p[1])]) as [number, number][];
    c.ctx.save(); c.ctx.setLineDash([6, 5]); c.path(ln, 'rgba(227,179,65,.8)', 1.5); c.ctx.restore();
    data.forEach(d => c.dot(lg(d.cond), Math.max(-1.5, Math.min(4.4, lg(d.err))), 6, FORCE));
  },
  stats(_S: any, P: any) {
    const d = conditioningStudy(Number(P.ms));
    return [['Spread layout', `condition ${d[0].cond.toFixed(2)}, error ${d[0].err.toFixed(1)} m`], ['Nearly a line', `condition ${condTxt(d[9].cond)}, error ${Math.round(d[9].err).toLocaleString('en-US')} m`]];
  },
};

/* ---------------- step 8: SVD ---------------- */

VIZ.n2p1_svd2d = {
  ...STEP,
  title: 'A matrix turns a circle into an ellipse',
  eq: 'stretch factors σ1 ≥ σ2 (the singular values)  ·  condition number = σ1 ÷ σ2',
  note: 'The grey circle is every arrow of length 1. The purple ellipse is what the matrix makes of them. The longest stretch is σ1, the shortest σ2. The thin arrows on the circle are the directions that get those stretches. Make the two rows nearly the same and the ellipse flattens: σ2 heads to 0.',
  h: 420,
  params: [
    { k: 'a', label: 'row 1, first', min: -3, max: 3, val: 2, step: 0.1 },
    { k: 'b', label: 'row 1, second', min: -3, max: 3, val: 1, step: 0.1 },
    { k: 'c', label: 'row 2, first', min: -3, max: 3, val: 1, step: 0.1 },
    { k: 'd', label: 'row 2, second', min: -3, max: 3, val: 1.5, step: 0.1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const a = Number(P.a), b = Number(P.b), cc = Number(P.c), d = Number(P.d), { s, V } = svd2(a, b, cc, d), R = Math.max(1.6, s[0] * 1.2);
    c.resize(); c.bg(); c.view(-R * 1.3, R * 1.3, -R, R, true);
    circle(c, 0, 0, 1, 'rgba(200,210,225,.6)', 1.5);
    const el: [number, number][] = []; for (let i = 0; i <= 120; i++) { const t = (i / 120) * 2 * Math.PI, p = matVec([[a, b], [cc, d]], [Math.cos(t), Math.sin(t)]); el.push([p[0], p[1]]); }
    c.path(el, LESSON, 2.5);
    const u = V.map(v => matVec([[a, b], [cc, d]], v));
    arrow(c, 0, 0, u[0][0], u[0][1], FORCE, undefined, 3);
    if (s[1] > 0.02) arrow(c, 0, 0, u[1][0], u[1][1], UP, undefined, 3);
    const tip = (p: number[], t: string, col: string) => { const L = Math.hypot(p[0], p[1]) || 1, sx = c.X(p[0]) + (p[0] / L) * 14, sy = c.Y(p[1]) - (p[1] / L) * 14; tag(c, sx, sy - 8, t, col, 13, p[0] >= 0 ? 'left' : 'right'); };
    tip(u[0], `σ1 = ${s[0].toFixed(2)}`, FORCE); tip(u[1], `σ2 = ${s[1].toFixed(2)}`, UP);
    arrow(c, 0, 0, V[0][0], V[0][1], 'rgba(240,136,62,.6)', undefined, 1.5); arrow(c, 0, 0, V[1][0], V[1][1], 'rgba(63,185,80,.6)', undefined, 1.5);
  },
  stats(_S: any, P: any) {
    const { s } = svd2(Number(P.a), Number(P.b), Number(P.c), Number(P.d)), k = s[1] < 1e-9 * s[0] ? Infinity : s[0] / s[1];
    return [['σ1, σ2', `${s[0].toFixed(3)}, ${s[1].toFixed(3)}`], ['Condition number σ1 ÷ σ2', condTxt(k)]];
  },
};

/* ---------------- step 9: least squares and regularisation ---------------- */

VIZ.n2p1_lsq = {
  ...STEP,
  title: 'The line with the smallest total of squared misses',
  eq: 'miss = data − line  ·  least squares: make  Σ miss²  as small as possible',
  note: 'Six measurements, and no straight line goes through all of them. Each red bar is one miss; its square is drawn as a faint box. Move the slope and the starting height and try to make the total of the squares as small as you can. The stats show the best possible.',
  h: 430,
  params: [
    { k: 'm', label: 'slope m', min: 0, max: 1.5, val: 0.4, step: 0.01 },
    { k: 'c', label: 'starting height c', min: 0, max: 3, val: 2, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const m = Number(P.m), cc = Number(P.c);
    c.resize(); c.bg(); c.view(-0.7, 6.0, -0.3, 6.0, true);
    c.path([[-0.3, 0], [5.8, 0]], MUTED, 1); c.path([[0, -0.2], [0, 5.8]], MUTED, 1);
    for (let k = 1; k <= 5; k++) { c.txt(c.X(k), c.Y(0) + 4, String(k), MUTED, 11, 'center'); c.txt(c.X(0) - 6, c.Y(k) - 7, String(k), MUTED, 11, 'right'); }
    LSQ_X.forEach((x, i) => {
      const y = LSQ_Y[i], yl = m * x + cc, r = y - yl;
      c.ctx.save(); c.ctx.fillStyle = 'rgba(248,81,73,.12)'; c.ctx.fillRect(c.X(x), Math.min(c.Y(y), c.Y(yl)), c.X(x + Math.abs(r)) - c.X(x), Math.abs(c.Y(y) - c.Y(yl))); c.ctx.restore();
      c.path([[x, y], [x, yl]], RED, 2);
    });
    c.path([[-0.3, cc - 0.3 * m], [5.8, cc + 5.8 * m]], LESSON, 2.5);
    LSQ_X.forEach((x, i) => c.dot(x, LSQ_Y[i], 5, BACK));
    c.txt(14, 12, `total of squared misses = ${sse(LSQ_X, LSQ_Y, m, cc).toFixed(3)}`, INK, 14, 'left');
  },
  stats(_S: any, P: any) {
    const b = lsqLine(LSQ_X, LSQ_Y);
    return [['Yours', sse(LSQ_X, LSQ_Y, Number(P.m), Number(P.c)).toFixed(3)], ['Best possible', `${sse(LSQ_X, LSQ_Y, b.m, b.c).toFixed(3)} at m = ${b.m.toFixed(3)}, c = ${b.c.toFixed(3)}`]];
  },
};

export const LAM_LO = -6, LAM_HI = 1;
VIZ.n2p1_lambda = {
  ...STEP,
  title: 'Regularisation helps a bad layout and hurts a good one',
  eq: 'solve (AᵀA + λI) x = Aᵀb  ·  bigger λ: steadier answer, pulled further towards your first guess',
  note: 'Expected position error against λ, for 1 ms timing error. The first guess is 35 m from the truth. Orange is a nearly straight line of hydrophones: a little λ calms the wild sideways guesses, and the error drops to a minimum. Green is the spread layout: it had nothing to calm, so λ only pulls it away from the truth. λ goes up ten times per tick.',
  h: 400,
  params: [{ k: 'l', label: 'λ = 10 to the power', min: LAM_LO, max: LAM_HI, val: -3, step: 0.25 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const Gg = geomMatrix(layout(0)), Gb = geomMatrix(layout(0.99)), sr = 1.5, L = Number(P.l);
    c.resize(); c.bg(); c.view(LAM_LO - 0.5, LAM_HI + 0.3, -10, 118, false);
    for (let k = LAM_LO; k <= LAM_HI; k++) c.txt(c.X(k), c.Y(0) + 6, pow10(k), MUTED, 12, 'center');
    for (let v = 0; v <= 100; v += 25) { c.path([[LAM_LO, v], [LAM_HI, v]], 'rgba(200,210,225,.1)', 1); c.txt(c.X(LAM_LO) - 6, c.Y(v) - 7, `${v} m`, MUTED, 11, 'right'); }
    c.txt(c.X(LAM_HI), c.Y(0) + 22, 'λ', MUTED, 12, 'right');
    const curve = (G: number[][]) => { const p: [number, number][] = []; for (let x = LAM_LO; x <= LAM_HI + 1e-9; x += 0.05) p.push([x, tikhonovRms(G, 10 ** x, sr)]); return p; };
    c.path(curve(Gb), FORCE, 2.5); c.path(curve(Gg), UP, 2.5);
    const eb = tikhonovRms(Gb, 10 ** L, sr), eg = tikhonovRms(Gg, 10 ** L, sr);
    c.dot(L, eb, 7, FORCE); c.dot(L, eg, 7, UP);
    c.txt(c.X(LAM_LO) + 6, c.Y(tikhonovRms(Gb, 10 ** LAM_LO, sr)) - 26, 'nearly a line', FORCE, 13, 'left');
    c.txt(c.X(LAM_LO) + 6, c.Y(tikhonovRms(Gg, 10 ** LAM_LO, sr)) - 22, 'spread out', UP, 13, 'left');
  },
  stats(_S: any, P: any) {
    const l = 10 ** Number(P.l);
    return [['λ', l.toExponential(1)], ['Nearly a line', `${tikhonovRms(geomMatrix(layout(0.99)), l, 1.5).toFixed(1)} m`], ['Spread out', `${tikhonovRms(geomMatrix(layout(0)), l, 1.5).toFixed(1)} m`]];
  },
};

/* ---------------- step 10: tracking ---------------- */

VIZ.n2p1_track = {
  ...STEP,
  title: 'Predict, then correct',
  eq: 'guess = prediction + α × (new fix − prediction)  ·  α = 1: trust each fix completely',
  note: 'Seen from above over two minutes. White is the true track. Orange dots are the raw fixes, one a second, typically about 50 m off. Purple is the smoothed track: each second it predicts where the submarine should be from its speed so far, then moves part of the way, α, towards the new fix. Too small an α and it lags on the bends.',
  h: 380,
  params: [{ k: 'a', label: 'Blend α', min: 0.05, max: 1, val: 0.3, step: 0.05 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const r = trackSim(Number(P.a));
    c.resize(); c.bg(); c.view(-2700, 2700, -1400, 1500, true);
    c.path(r.truth, INK, 2);
    r.fixes.forEach(p => c.dot(p[0], p[1], 2.2, 'rgba(240,136,62,.8)'));
    c.path(r.est, LESSON, 2.5);
    c.txt(14, 12, `raw: mean ${mean(r.rawErr).toFixed(1)} m, 95th ${percentile(r.rawErr, 95).toFixed(1)} m     smoothed: mean ${mean(r.estErr).toFixed(1)} m, 95th ${percentile(r.estErr, 95).toFixed(1)} m`, INK, 13, 'left');
  },
  stats(_S: any, P: any) {
    const r = trackSim(Number(P.a));
    return [['Raw fixes', `mean ${mean(r.rawErr).toFixed(1)} m, 95th percentile ${percentile(r.rawErr, 95).toFixed(1)} m`], ['Smoothed', `mean ${mean(r.estErr).toFixed(1)} m, 95th percentile ${percentile(r.estErr, 95).toFixed(1)} m`]];
  },
};
