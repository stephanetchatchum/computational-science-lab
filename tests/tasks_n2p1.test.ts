/**
 * Numbers in the n2p1 (Find the Submarine) build task cards, src/content/v3/tasks/n2p1.ts.
 * Deterministic linear algebra and geometry are recomputed here. Numbers that depend on NumPy's random generator
 * (noise studies, the lambda sweep, the track) come from the Python reference run (numpy 2.5) and are pinned in REF;
 * the tests check the cards quote them and that they are consistent with each other.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n2p1';
import { GUIDES_V3 } from '../src/content/v3/index';
import * as M from '../src/lab/v3/lessons/n2p1';

type Mat = number[][];
type V3 = [number, number, number];
const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(tol);
const stepText = (i: number) => JSON.stringify(TASKS[i]);
const has = (i: number, s: string) => expect(stepText(i), `step ${i + 1} should quote ${s}`).toContain(s);

/** Gaussian elimination, optionally with partial pivoting (the cards' gauss_solve). */
function gauss(A0: Mat, b0: number[], pivot = true): number[] {
  const A = A0.map(r => [...r]), b = [...b0], n = b.length;
  for (let k = 0; k < n - 1; k++) {
    if (pivot) {
      let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
      [A[k], A[p]] = [A[p], A[k]]; [b[k], b[p]] = [b[p], b[k]];
    }
    for (let i = k + 1; i < n; i++) { const m = A[i][k] / A[k][k]; for (let j = k; j < n; j++) A[i][j] -= m * A[k][j]; b[i] -= m * b[k]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
  return x;
}
/** P A = L U with partial pivoting; swapL=false reproduces the "forgot to move the multipliers" bug. */
function lu(A0: Mat, swapL = true) {
  const U = A0.map(r => [...r]), n = U.length;
  const eye = (): Mat => U.map((_, i) => U.map((__, j) => (i === j ? 1 : 0)));
  const L = eye(), P = eye();
  for (let k = 0; k < n - 1; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(U[i][k]) > Math.abs(U[p][k])) p = i;
    if (p !== k) {
      [U[k], U[p]] = [U[p], U[k]]; [P[k], P[p]] = [P[p], P[k]];
      if (swapL) for (let j = 0; j < k; j++) [L[k][j], L[p][j]] = [L[p][j], L[k][j]];
    }
    for (let i = k + 1; i < n; i++) { const m = U[i][k] / U[k][k]; L[i][k] = m; for (let j = k; j < n; j++) U[i][j] -= m * U[k][j]; }
  }
  return { P, L, U };
}
const matmul = (A: Mat, B: Mat) => A.map(r => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
const matvec = (A: Mat, x: number[]) => A.map(r => r.reduce((s, a, k) => s + a * x[k], 0));
function luSolve(A: Mat, b: number[], swapL = true) {
  const { P, L, U } = lu(A, swapL), c = matvec(P, b), n = c.length, y = new Array(n).fill(0), x = new Array(n).fill(0);
  for (let i = 0; i < n; i++) { let s = c[i]; for (let j = 0; j < i; j++) s -= L[i][j] * y[j]; y[i] = s; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let j = i + 1; j < n; j++) s -= U[i][j] * x[j]; x[i] = s / U[i][i]; }
  return x;
}
const sq = (v: number[]) => v.reduce((s, a) => s + a * a, 0);
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const times = (src: number[], H: number[][], c = 1500) => H.map(h => dist(src, h) / c);
function system(t: number[], H: number[][], c = 1500) {
  const r = t.map(v => v * c), h0 = H[0];
  const A = [1, 2].map(i => [2 * (H[i][0] - h0[0]), 2 * (H[i][1] - h0[1])]);
  const b = [1, 2].map(i => sq(H[i]) - sq(h0) - r[i] ** 2 + r[0] ** 2);
  return { A, b, r };
}
function locate(t: number[], H: number[][], above = false, c = 1500): V3 {
  const { A, b, r } = system(t, H, c), [x, y] = luSolve(A, b);
  const dz = Math.sqrt(Math.max(r[0] ** 2 - (x - H[0][0]) ** 2 - (y - H[0][1]) ** 2, 0));
  return [x, y, above ? H[0][2] + dz : H[0][2] - dz];
}
const cond = (H: number[][], target: number[] = M.TARGET) => { const { s } = M.svdTall(M.geomMatrix(H, target)); return s[0] / s[s.length - 1]; };

const FLOOR = -3000;
const PHONES: V3[] = [[-3000, -3000, FLOOR], [3000, -3000, FLOOR], [0, 3000, FLOOR], [0, 0, FLOOR]];
const SUB_START: V3 = [-5000, -2000, -1000], SUB_END: V3 = [5000, 2000, -1000];
const SUB_MID = SUB_START.map((v, i) => (v + SUB_END[i]) / 2);
const TRUE: V3 = [800, -400, -2000];

/** Python reference run: noise.py (seed 0 per call, 500 trials, sigma 1 ms), track.py (seed 7; worst second of the plain run is 1151, 16.07 m). */
const REF = {
  spreadNoisyFix: [800.29, -400.63, -2000.75], spreadMiss: 1.02, nearLineFix: [800.67, -1042.29, -1753.28], nearLineMiss: 688,
  shapes: [0.0, 0.5, 0.8, 0.9, 0.95, 0.98, 0.99, 0.995, 0.998, 0.999],
  errs: [2.77, 2.78, 5.35, 11.86, 26.48, 71.97, 148.6, 303.85, 824.67, 1835.57], slope: 1.02,
  lsq: { spread: [2.77, 2.52], bad: [148.6, 102.26] },
  tik: { badFirst: 102.24, badMin: 7.71, badLast: 7.98, goodFirst: 2.52, goodAt1e6: 8.315, goodLast: 1086.48 },
  track: { mean: 3.40, p95: 7.85, worst: 16.07, worstAt: 1151, refrMean: 38.53, refrP95: 51.17, biasMean: 38.44, max: 70.3 },
};

describe('n2p1 tasks: structure', () => {
  it('one list per guide step, 11 steps', () => { expect(TASKS.length).toBe(GUIDES_V3.n2p1.steps.length); expect(TASKS.length).toBe(11); });
  it('every step ends with the Git save task', () => TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.')));
  it('names stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['build_scene', 'HYDROPHONES', 'SUB_MID', 'gauss_solve', 'lu_decompose', 'lu_solve', 'arrival_times', 'locate', 'unit_vectors', 'layout_condition', 'blend', 'design_matrix', 'rms_error', 'locate_lsq', 'locate_tikhonov', 'true_track', 'sound_speed', 'bent_times', 'run_track', 'tests/test_sub.py', 'python -m src.noise', 'python -m src.svd']) expect(all).toContain(n);
  });
  it('uses the guide\'s file names', () => {
    const files = GUIDES_V3.n2p1.files ?? [];
    const all = JSON.stringify(TASKS);
    for (const [f] of files as [string, string][]) if (f.endsWith('.py')) expect(all, f).toContain(f.replace('src/', '').replace('tests/', ''));
  });
});

describe('step 1: the scene', () => {
  it('sub in the middle, 2 km above the centre hydrophone', () => {
    expect(SUB_MID).toEqual([0, 0, -1000]); near(dist(SUB_MID, PHONES[3]), 2000, 1e-9);
    has(0, '(4, 3)'); has(0, '-1000.]');
  });
});

describe('step 2 and 3: the solver', () => {
  it('hand system and the lesson examples', () => {
    expect(gauss([[3, 1], [6, 4]], [9, 24])).toEqual([2, 3]); has(1, '[2. 3.]'); has(1, 'y = 3'); has(1, 'x = 2');
    expect(gauss([[2, 1], [4, 5]], [7, 23])).toEqual([2, 3]);
    gauss([[2, 1, 1], [4, 3, 3], [8, 7, 9]], [4, 10, 24]).forEach(v => near(v, 1, 1e-12));
    has(2, '[1. 1. 1.]'); has(2, '[2. 3.]'); has(2, '**3 passed**');
  });
  it('elimination leaves the lesson U and 23 − 2 × 7 = 9', () => { expect(23 - 2 * 7).toBe(9); has(2, '[[2. 1.] [0. 3.]]'); has(2, '[7. 9.]'); });
  it('a zero pivot gives nan without swaps and [1, 1] with them; a tiny pivot gives [0, 1]', () => {
    expect(gauss([[0, 1], [1, 1]], [1, 2], false).every(Number.isNaN)).toBe(true);
    expect(gauss([[0, 1], [1, 1]], [1, 2])).toEqual([1, 1]);
    expect(gauss([[1e-20, 1], [1, 1]], [1, 2], false)).toEqual([0, 1]);
    expect(gauss([[1e-20, 1], [1, 1]], [1, 2])).toEqual([1, 1]);
    has(2, '[nan nan]'); has(2, '[0. 1.]');
  });
  it('LU of the 2 × 2, and the multiplier-swap bug on the 3 × 3', () => {
    const { P, L, U } = lu([[2, 1], [4, 5]]);
    expect(P).toEqual([[0, 1], [1, 0]]); expect(L).toEqual([[1, 0], [0.5, 1]]); expect(U).toEqual([[4, 5], [0, -1.5]]);
    has(2, '(0, 1), (1, 0)'); has(2, '(1, 0), (0.5, 1)'); has(2, '(4, 5), (0, −1.5)');
    const A3 = [[2, 1, 1], [4, 3, 3], [8, 7, 9]];
    const ok = lu(A3), bad = lu(A3, false);
    const diff = (X: Mat, Y: Mat) => Math.max(...X.flatMap((r, i) => r.map((v, j) => Math.abs(v - Y[i][j]))));
    near(diff(matmul(ok.P, A3), matmul(ok.L, ok.U)), 0, 1e-12);
    expect(diff(matmul(bad.P, A3), matmul(bad.L, bad.U))).toBeGreaterThan(0.1);
    luSolve(A3, [4, 10, 24]).forEach(v => near(v, 1, 1e-12));
    const wrong = luSolve(A3, [4, 10, 24], false); [-11, 34, -14].forEach((v, i) => near(wrong[i], v, 1e-9));
    has(2, '[-11. 34. -14.]');
  });
  it('the first run gives an ImportError, because linalg.py exists from step 1', () => {
    expect(GUIDES_V3.n2p1.steps[1].see).toContain('ImportError'); has(1, "ImportError: cannot import name 'gauss_solve'");
  });
});

describe('step 4: arrival times', () => {
  it('scene times and frames', () => {
    const t = times(SUB_MID, PHONES);
    [3.12694384, 3.12694384, 2.40370085, 1.33333333].forEach((v, i) => near(t[i], v, 5e-9));
    has(3, '[3.12694384 3.12694384 2.40370085 1.33333333]');
    expect(Math.ceil(t[3] / 0.02)).toBe(67); expect(Math.ceil(t[2] / 0.02)).toBe(121); expect(Math.ceil(t[0] / 0.02)).toBe(157);
    expect(170 * 0.02).toBeGreaterThan(t[0]);
    has(3, 'frame 67'); has(3, 'frame 121'); has(3, '157'); has(3, '**170**');
  });
  it('test counts with placeholders: 3 solver tests + the millisecond test pass', () => { expect(3 + 1).toBe(4); has(3, '**3 failed, 4 passed**'); });
});

describe('step 5: locate on perfect data', () => {
  const SPREAD = M.SPREAD;
  it('the 2 × 2 system and the depth', () => {
    const { A, b, r } = system(times(TRUE, SPREAD), SPREAD);
    expect(A).toEqual([[12000, 0], [6000, 12000]]); near(b[0], 9.6e6, 1e-3); near(b[1], 0, 1e-3);
    near(r[0] ** 2, 25.2e6, 1e-3); expect(25.2e6 - 3800 ** 2 - 2600 ** 2).toBe(4e6);
    const fix = locate(times(TRUE, SPREAD), SPREAD); fix.forEach((v, i) => near(v, TRUE[i], 1e-9));
    has(4, '(12000, 0)'); has(4, '(6000, 12000)'); has(4, '9600000'); has(4, '**4,000,000**'); has(4, '**5 passed, 2 failed**');
  });
  it('the scene fix, and the mirror under the floor', () => {
    const t = times(SUB_MID, PHONES);
    locate(t, PHONES, true).forEach((v, i) => near(v, SUB_MID[i], 1e-9));
    near(locate(t, PHONES, false)[2], -5000, 1e-9);
    has(4, '-1000.]'); has(4, 'z = −5000');
  });
  it('the numbers behind the system: r₀ ≈ 5,020 m, x = 800 and y = −400 by hand', () => {
    const { r } = system(times(TRUE, M.SPREAD), M.SPREAD);
    near(r[0], 5020, 0.5); expect(9.6e6 / 12000).toBe(800); expect(-(6000 * 800) / 12000).toBe(-400);
    expect(800 - -3000).toBe(3800); expect(-400 - -3000).toBe(2600);
    has(4, '5,020 m'); has(4, '**x = 800**'); has(4, '**y = −400**');
  });
});

describe('step 6: conditioning', () => {
  it('blend(0.999) rows', () => {
    const B = M.layout(0.999);
    [[-3000, -3, 0], [-996, -3, 0], [999, 3, 0], [2997, 0, 0]].forEach((row, i) => row.forEach((v, k) => near(B[i][k], v, 1e-9)));
    has(5, '(−996, −3, 0)'); has(5, '(2997, 0, 0)');
    near(0.001 * 3000 + 0.999 * -1000, -996, 1e-9); has(5, '**−996**');
    near(Math.hypot(3000, 3000, 2000), 4690, 0.5); has(5, '4,690 m');
  });
  it('unit vectors and condition numbers', () => {
    const G = M.geomMatrix(M.SPREAD);
    near(G[0][0], -0.6396, 5e-5); near(G[0][2], 0.4264, 5e-5); expect(G[3]).toEqual([0, 0, 1]);
    near(cond(M.SPREAD), 1.4445, 5e-5); expect(M.condOf(M.geomMatrix(M.LINE))).toBe(Infinity);
    M.geomMatrix(M.LINE).forEach(r => expect(Math.abs(r[1])).toBe(0));
    near(cond(M.layout(0.999)), 1005.35, 0.05);
    has(5, '**1.4445**'); has(5, '**inf**'); has(5, '**7 passed**'); has(5, '**1005**');
    expect(GUIDES_V3.n2p1.steps[5].see).toContain('7 passed');
  });
  it('the exact line makes locate\'s 2 × 2 singular (zero y column)', () => {
    const { A } = system(times(TRUE, M.LINE), M.LINE);
    expect(A.map(r => Math.abs(r[1]))).toEqual([0, 0]);
    has(5, '[nan inf nan]');
  });
  it('noisy fixes (pinned from Python, same noise for all three)', () => {
    near(dist(REF.spreadNoisyFix, TRUE), REF.spreadMiss, 0.01);
    near(dist(REF.nearLineFix, TRUE), REF.nearLineMiss, 0.5);
    has(5, '[800.29 -400.63 -2000.75]'); has(5, '**1.02 m**'); has(5, '[800.67 -1042.29 -1753.28]'); has(5, '**688 m**');
    // the near-line miss is mostly in y, the blind direction
    expect(Math.abs(REF.nearLineFix[1] - TRUE[1])).toBeGreaterThan(0.9 * REF.nearLineMiss);
    // the guide now says "about 700 m off"; the card must agree with it, not quote the old "hundreds of kilometres"
    expect(GUIDES_V3.n2p1.steps[5].see).toContain('700 m'); expect(stepText(5)).not.toContain('kilometres away');
  });
});

describe('step 7: error against condition number', () => {
  const conds = REF.shapes.map(s => cond(M.layout(s)));
  it('condition numbers of the ten shapes', () => {
    [1.44, 1.96, 4.65, 9.6, 19.63, 49.79, 100.08, 200.66, 502.42, 1005.35].forEach((v, i) => near(conds[i], v, 0.006));
    has(6, '**9.60**'); has(6, '**100.08**'); has(6, '**502.42**'); has(6, '**1005.35**');
  });
  it('errors follow condition × 1.5 m, slope about 1', () => {
    const ratio = REF.errs.map((e, i) => e / (conds[i] * 1.5));
    near(Math.min(...ratio), 0.77, 0.005); near(Math.max(...ratio), 1.28, 0.005);
    const lx = conds.map(Math.log10), ly = REF.errs.map(Math.log10), mx = lx.reduce((a, b) => a + b) / 10, my = ly.reduce((a, b) => a + b) / 10;
    const slope = lx.reduce((s, x, i) => s + (x - mx) * (ly[i] - my), 0) / lx.reduce((s, x) => s + (x - mx) ** 2, 0);
    near(slope, REF.slope, 0.005);
    for (const s of ['**2.77**', '**11.86 m**', '**148.60 m**', '**824.67 m**', '**1835.57 m**', '**1.02**', '**0.77 and 1.28**']) has(6, s);
  });
  it('the spread error is in line with the lesson (2.4 m from the linearised widget)', () => near(REF.errs[0], 2.4, 0.5));
});

describe('step 8: the SVD', () => {
  it('singular values, the identities, the weak directions', () => {
    const sp = M.svdTall(M.geomMatrix(M.SPREAD)), co = M.svdTall(M.geomMatrix(M.LINE));
    [1.3066, 1.2144, 0.9045].forEach((v, i) => near(sp.s[i], v, 5e-5));
    [1.4884, 1.3359].forEach((v, i) => near(co.s[i], v, 5e-5)); near(co.s[2], 0, 1e-7);
    near((sp.s[0] / sp.s[2]) ** 2, 2.0865, 5e-5);
    const weakSp = sp.V[2].map(Math.abs), weakCo = co.V[2].map(Math.abs);
    near(weakSp[0], 1, 1e-6); near(weakCo[1], 1, 1e-6);
    has(7, '[1.3066 1.2144 0.9045]'); has(7, '[1.4884 1.3359 0.]'); has(7, '**2.0865**'); has(7, '**10 passed**'); has(7, '**[1. 0. 0.]**'); has(7, '**[0. 1. 0.]**');
  });
});

describe('step 9: least squares and Tikhonov', () => {
  it('pinned numbers are quoted and consistent', () => {
    expect(REF.lsq.spread[1]).toBeLessThan(REF.lsq.spread[0]); expect(REF.lsq.bad[1]).toBeLessThan(REF.lsq.bad[0]);
    near(REF.lsq.bad[0], REF.errs[6], 1e-9); near(REF.lsq.spread[0], REF.errs[0], 1e-9);
    near(REF.tik.badFirst, REF.lsq.bad[1], 0.05); near(REF.tik.goodFirst, REF.lsq.spread[1], 0.01);
    expect(REF.tik.badMin).toBeLessThan(REF.tik.badLast); expect(REF.tik.goodLast).toBeGreaterThan(REF.tik.goodAt1e6);
    for (const s of ['**2.77 m → 2.52 m**', '**148.60 m → 102.26 m**', '**102.24 m**', '**7.71 m**', '**8.3 m**', '**1,086 m**', '**102.2 m**']) has(8, s);
  });
  it('the bad layout\'s first guess is 7.5 m from the target', () => {
    const B = M.layout(0.99), gy = B.reduce((s, h) => s + h[1], 0) / 4, gx = B.reduce((s, h) => s + h[0], 0) / 4;
    near(gx, 0, 1e-9); near(gy, -7.5, 1e-9); has(8, '(0, −7.5)');
  });
  it('41 values from 1 to 1e10: 1e6 is the 25th', () => { near(10 ** (24 * 10 / 40), 1e6, 1e-6); });
});

describe('step 10 (Go further: refraction) and step 11 (page 8): tracking', () => {
  it('track, sound speeds', () => {
    const at = (k: number) => SUB_START.map((v, i) => v + (k / 1200) * (SUB_END[i] - v));
    at(600).forEach((v, i) => near(v, SUB_MID[i], 1e-9));
    near(dist(SUB_START, SUB_END) / 1200, 8.975, 0.001);
    const c = (z: number) => 1520 + (z * 40) / 3000;
    expect(c(0)).toBe(1520); near(c(-1000), 1506.67, 0.005); expect(c(-3000)).toBe(1480);
    has(10, '**(1201, 3)**'); has(9, '**1506.67**'); has(10, '**9 m/s**'); has(10, '10,770 m');
  });
  it('bent_times at SUB_MID: average speed 1,493.33 m/s, about 21 m longer on the far paths', () => {
    const c = (z: number) => 1520 + (z * 40) / 3000;
    const bent = PHONES.map(h => dist(SUB_MID, h) / ((c(SUB_MID[2]) + c(h[2])) / 2));
    [3.14090341, 3.14090341, 2.41443166, 1.33928571].forEach((v, i) => near(bent[i], v, 5e-9));
    near((c(-1000) + c(-3000)) / 2, 1493.33, 0.005);
    near((bent[0] - times(SUB_MID, PHONES)[0]) * 1500, 21, 0.1);
    near(dist(SUB_START, SUB_END), 10770, 0.5);
    has(9, '[3.14090341 3.14090341 2.41443166 1.33928571]'); has(9, '**1,493.33 m/s**'); has(9, '**21 m**');
  });
  it('pinned track errors: the plain run on the main path, the bent run in the extra', () => {
    expect(REF.track.p95).toBeGreaterThan(REF.track.mean); expect(REF.track.refrMean - REF.track.biasMean).toBeLessThan(0.5);
    expect(REF.track.worst).toBeGreaterThan(REF.track.p95); expect(REF.track.worstAt).toBeGreaterThan(600);   // the far end of the path
    for (const s of ['**3.40 m**', '**7.85 m**', '**16.07 m**', 'second 1151']) has(10, s);
    for (const s of ['**38.53 m**', '**51.17 m**', '**38.44 m**', '**70.3 m**', '**3.40 / 7.85 m**', '**38.53 / 51.17 m**']) has(9, s);
    expect(stepText(10)).not.toMatch(/38\.5|51\.17|refraction|bent_times|sound_speed/);
  });
  it('with no timing noise every fix along the track is exact (below 1e-9 m)', () => {
    let worst = 0;
    for (let k = 0; k <= 1200; k++) {
      const p = SUB_START.map((v, i) => v + (k / 1200) * (SUB_END[i] - v));
      worst = Math.max(worst, dist(locate(times(p, PHONES), PHONES, true), p));
    }
    expect(worst).toBeLessThan(1e-9); has(10, '**1e-9**');
    near(dist(locate(times(SUB_MID, PHONES), PHONES, false), SUB_MID), 4000, 1e-6);   // the "about 4,000 m off" mistake
    expect((GUIDES_V3.n2p1.stuck ?? []).map(s => s[0]).join(' ')).toContain('4,000 m');
  });
});

describe('step 11 (page 8): the write-up', () => {
  it('clock needed for 5 m', () => {
    near(5 / REF.errs[0], 1.8, 0.01); near(5 / REF.errs[6], 0.034, 0.0005); near(5 / 1.44 / 1500 * 1000, 2.3, 0.02);
    has(10, '**1.8 ms**'); has(10, '5 ÷ 2.77');
    for (const s of ['**3.40 m**', '**7.85 m**', '**7 passed**', '**1.44**', '**inf**', '**1.02**']) has(10, s);
    expect(stepText(10)).not.toContain('10 passed');
  });
});

/* ------------------------------------------------------------------ the one-week main path */
// Main path: guide steps 1 to 7 and 11, shown as pages 1 to 8. Guide steps 8, 9, 10 are Go further extras, called by name.
const MAIN = [1, 2, 3, 4, 5, 6, 7, 11];
const PAGE: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 11: 8 };
const EXTRA_NAME: Record<number, string> = { 8: 'SVD', 9: 'rescue', 10: 'refraction' };
const COMMIT = (n: number) => (PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `);
const steps = () => GUIDES_V3.n2p1.steps;

describe('n2p1 is one week: the main path', () => {
  it('main steps and extras are marked, and the main path is 50 to 75 cards', () => {
    for (const n of MAIN) expect(steps()[n - 1].extra, `step ${n}`).toBeFalsy();
    for (const n of [8, 9, 10]) expect(steps()[n - 1].extra, `step ${n}`).toBeTruthy();
    expect(steps().filter(s => !s.extra).length).toBe(8);
    const cards = MAIN.reduce((sum, n) => sum + TASKS[n - 1].length, 0);
    expect(cards).toBe(58); expect(cards).toBeGreaterThanOrEqual(50); expect(cards).toBeLessThanOrEqual(75);
    expect(9 + 6 + 8 + 7 + 6 + 8 + 7 + 7).toBe(58);
  });
  it('every main step has 2 to 9 cards and ends with a page-numbered Git commit; extras commit by name', () => {
    for (let n = 1; n <= 11; n++) {
      const t = TASKS[n - 1];
      expect(t.length, `step ${n}`).toBeGreaterThanOrEqual(2); expect(t.length, `step ${n}`).toBeLessThanOrEqual(9);
      expect(t[t.length - 1].pattern, `step ${n}`).toContain(COMMIT(n));
    }
    expect(TASKS[10].at(-1)!.pattern).toContain('"Step 8: ');
    expect(TASKS[7].at(-1)!.pattern).toContain('"Go further, SVD: ');
  });
  it('the main path never leans on an extra: no SVD, least-squares, Tikhonov or refraction names', () => {
    for (const n of MAIN) {
      const text = JSON.stringify(TASKS[n - 1]) + JSON.stringify(steps()[n - 1]);
      expect(text, `step ${n}`).not.toMatch(/design_matrix|locate_lsq|locate_tikhonov|lstsq|sound_speed|bent_times|refraction|python -m src\.svd|svd\.png|lambda\.png|track_error|10 passed/);
    }
  });
  it('every learner-visible "step N" is a page number (1 to 8); extras are called by name', () => {
    const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' ? undefined : v));
    for (const [i, st] of steps().entries()) {
      for (const m of (strip(TASKS[i]) + strip({ ...st, tasks: undefined, lessons: undefined })).matchAll(/[Ss]teps? (\d+)/g)) expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(8);
    }
    expect(stepText(5)).toContain('Go further: SVD'); expect(stepText(6)).toContain('Go further: rescue');
  });
  it('extras that build on main-path work say so first', () => {
    for (const n of [8, 10]) expect(TASKS[n - 1][0].goal, `step ${n}`).toMatch(/You already have/);
    expect(TASKS[9][0].goal).toContain('step 8');
    expect(steps()[9].do[0]).toMatch(/You already have/);
  });
  it('test counts: 7 on the main path, 10 after Go further: SVD', () => {
    expect(3 + 4).toBe(7); expect(7 + 3).toBe(10);
    has(5, '**7 passed**'); has(7, '**10 passed**'); has(7, '**7 passed** from step 6');
  });
  it('the finish: the guide\'s last main step ends on the track', () => {
    const last = steps()[10];
    expect(last.t).toMatch(/Track the submarine/);
    expect(last.see).toContain('**3.40 m**'); expect(last.see).toContain('**7.85 m**');
    expect(last.hint).toContain('16.07 m'); expect(last.hint).toContain('1.8 ms');
    expect(TASKS[10].at(-2)!.task).toMatch(/README/);
  });
});
