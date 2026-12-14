/**
 * Numbers in the n4p2 (How Many Seconds Can You Buy?) build task cards, src/content/v3/tasks/n4p2.ts.
 * Closed-form and small numerics are recomputed here. Numbers from 3D runs (travel time, dispersion, sponge,
 * the quake picks, the location) come from a NumPy reference of exactly the same scheme and are pinned in REF;
 * the tests check the cards quote them and that the arithmetic built on them is right.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n4p2';
import { GUIDES_V3 } from '../src/content/v3/index';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);
const stepText = (i: number) => JSON.stringify(TASKS[i]);
const has = (i: number, s: string) => expect(stepText(i), `step ${i + 1} should quote ${s}`).toContain(s);

const ricker = (t: number, f: number) => { const a = (Math.PI * f * t) ** 2; return (1 - 2 * a) * Math.exp(-a); };
const maxDt = (dx: number, c: number) => dx / (c * Math.sqrt(3));
type P3 = [number, number, number];
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const travel = (s: number[], st: number[], v: number) => dist(s, st) / v;

/** Solve a small square system by Gaussian elimination. */
function solve(A: number[][], b: number[]) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const k = M[r][c] / M[c][c]; for (let q = c; q <= n; q++) M[r][q] -= k * M[c][q]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let q = r + 1; q < n; q++) s -= M[r][q] * x[q]; x[r] = s / M[r][r]; }
  return x;
}
/** Gauss-Newton as in the cards (least squares through the normal equations). */
function locate(sts: P3[], obs: number[], v: number, guess: number[]) {
  const m = [...guess];
  for (let it = 1; it <= 20; it++) {
    const J = sts.map(s => { const d = dist(m, s); return [(m[0] - s[0]) / (v * d), (m[1] - s[1]) / (v * d), (m[2] - s[2]) / (v * d), 1]; });
    const r = sts.map((s, i) => obs[i] - (m[3] + dist(m, s) / v));
    const JtJ = [0, 1, 2, 3].map(a => [0, 1, 2, 3].map(b => J.reduce((acc, row) => acc + row[a] * row[b], 0)));
    const Jtr = [0, 1, 2, 3].map(a => J.reduce((acc, row, i) => acc + row[a] * r[i], 0));
    const step = solve(JtJ, Jtr);
    for (let k = 0; k < 4; k++) m[k] += step[k];
    m[2] = Math.abs(m[2]);
    if (Math.hypot(...step) < 1e-6) return { m, it };
  }
  return { m, it: 20 };
}

/** From the NumPy reference run (numpy 2.5) of the same scheme. */
const REF = {
  travelPeak: 13.0067, travelArrival: 10.0067, peakValue: 2.345e-6,
  dispersion: { 4: 3.1644, 8: 1.9339, 16: 0.9783, 32: 0.2992 } as Record<number, number>,
  speed8: 5883.97, speed16: 5941.3,
  sponge: { good: 39.89, off: 10.53, thin: 23.72, strong: 23.79 },
  picks: [3.06, 3.45, 4.35, 4.98, 5.64, 5.91, 7.56],
  offsets: [1.132, 1.137, 1.152, 1.125, 1.131, 1.107, 1.109],
  location: [29.996, 40.059, 10.216, 1.109], locIters: 6,
};
const STATIONS: [string, number, number][] = [['A', 34, 43], ['B', 22, 36], ['C', 40, 28], ['D', 18, 56], ['E', 52, 50], ['F', 30, 66], ['G', 60, 20]];
const QUAKE = [30, 40, 10];

describe('n4p2 tasks: structure', () => {
  it('one list per guide step, 9 steps, each ends with Git', () => {
    expect(TASKS.length).toBe(GUIDES_V3.n4p2.steps.length); expect(TASKS.length).toBe(9);
    TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.'));
  });
  it('names and files stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['ricker', 'max_dt', 'step_wave!', 'run_wave', 'peak_time', 'apparent_speed', 'sponge_profile', 'apply_sponge!', 'reflection_db',
      'layer_speed', 'layered_c', 'sta_lta', 'pick(', 'travel(', 'locate(', 'snap_every', 'test/test_wave.jl', 'src/stations.jl', 'src/invert.jl',
      'py/timeline.py', 'py/view.py', 'data/picks.csv', 'data/location.csv']) expect(all).toContain(n);
  });
  it('honest test counts: 2 errors, then 1 passed + 1 errored, then 3, then 4', () => {
    has(1, '0 passed, 0 failed, 2 errored'); has(2, '1 passed, 0 failed, 1 errored'); has(3, '**3 passed**'); has(4, '**4 passed**');
  });
});

describe('step 1: layout', () => {
  it('distances along the ground from the epicentre', () => {
    const d = STATIONS.map(([n, x, y]) => [n, Math.hypot(x - 30, y - 40)] as [string, number]).sort((a, b) => a[1] - b[1]);
    expect(d.map(r => r[0]).join('')).toBe('ABCDEFG');
    [5.0, 8.9, 15.6, 20.0, 24.2, 26.0, 36.1].forEach((v, i) => near(d[i][1], v, 0.05));
    near(Math.hypot(80 - 30, 0), 50, 1e-12);
    has(0, '**5.0**'); has(0, '**36.1**'); has(0, '**50.0**');
  });
});

describe('steps 2 to 4: solver numbers', () => {
  it('hand numbers and grid', () => {
    expect(150 * 400).toBe(60000); has(1, '**150 cells**'); has(1, '**9.9 to 10.1 s**');
    expect(176 - 26).toBe(150);
  });
  it('ricker, max_dt, one stencil step, memory', () => {
    near(ricker(0, 4), 1, 1e-12); near(ricker(0.1, 5), -0.33369, 1e-5); has(2, '−0.33369');
    near(maxDt(100, 6000), 0.009623, 1e-6); near(maxDt(400, 6000), 0.03849, 1e-5); near((6000 * 0.03) / 400, 0.45, 1e-12);
    has(2, '**0.009623**'); has(2, '**0.03849**'); has(2, '**0.45**');
    near(2 * 1 - 0 + 0.25 * (0 - 6), 0.5, 1e-12); has(2, 'gives **0.5**');
    near((201 * 151 * 151 * 8) / 1e6, 37, 0.5); has(2, '**37 MB**');
  });
  it('travel-time run (reference) passes the 1% test', () => {
    near(REF.travelPeak - 3, REF.travelArrival, 1e-9); expect(Math.abs(REF.travelArrival - 10) / 10).toBeLessThan(0.01);
    has(2, '**13.0067 s**'); has(2, '**10.0067 s**'); has(2, '0.07%');
  });
  it('dispersion numbers (reference) and the test thresholds', () => {
    near(6000 * (1 - REF.dispersion[8] / 100), REF.speed8, 0.05); near(6000 * (1 - REF.dispersion[16] / 100), REF.speed16, 0.05);
    expect(REF.dispersion[16] / 100).toBeLessThan(REF.dispersion[8] / 100 / 1.5); expect(REF.dispersion[16] / 100).toBeLessThan(0.02);
    has(3, '**5884 m/s**'); has(3, '**5941 m/s**'); has(3, '**1.93%**'); has(3, '**0.98%**'); has(3, '**0.30%**'); has(3, '**3.2%**');
    near(REF.dispersion[8] / REF.dispersion[16], 2, 0.05); near(REF.dispersion[16] / REF.dispersion[32], 3.3, 0.05);
    expect([12 * 32 + 1, 6 * 32 + 1]).toEqual([385, 193]); near((385 * 193 * 193 * 8 * 3) / 1e6, 350, 10);
  });
  it('choice of resolution', () => {
    near(5800 / 0.5 / 500, 23.2, 1e-9); near(5800 / 1.25 / 500, 9.28, 1e-9); near(maxDt(500, 8040), 0.0359, 1e-4);
    near(Math.hypot(36.1, 10) / 5.8 * 0.01, 0.065, 0.001); has(3, '**23**'); has(3, '**9.3**');
  });
});

describe('step 5: sponge', () => {
  it('profile values and the 3-cell product', () => {
    near(Math.exp(-(0.3 ** 2)), 0.9139, 1e-4); near(Math.exp(-((0.3 / 30) ** 2)), 0.9999, 1e-4); near(0.5 ** 3, 0.125, 1e-12);
    has(4, '**0.9139**'); has(4, '**0.9999**'); has(4, '**0.125**');
  });
  it('reflection numbers (reference)', () => {
    expect(REF.sponge.good).toBeGreaterThanOrEqual(30); expect(REF.sponge.thin).toBeLessThan(30); expect(REF.sponge.strong).toBeLessThan(30);
    has(4, '**39.9 dB**'); has(4, '**10.5 dB**'); has(4, '**23.7 dB**'); has(4, '**23.8 dB**');
    expect(41 + 2 * 30).toBe(101); expect(Math.floor(101 / 2) + 1).toBe(51); near(133 * 0.03, 4, 0.02); near(400 * 0.03, 12, 1e-9);
  });
});

describe('step 6: layers, cells and picks', () => {
  const layer = (d: number) => (d < 20000 ? 5800 : d < 35000 ? 6500 : 8040);
  const cell = (km: number) => Math.round(km / 0.5) + 1;
  it('layer speeds and grid cells', () => {
    expect([layer(10000), layer(25000), layer(40000)]).toEqual([5800, 6500, 8040]);
    expect([layer(39 * 500), layer(40 * 500), layer(70 * 500)]).toEqual([5800, 6500, 8040]);
    expect([cell(30), cell(40), cell(10)]).toEqual([61, 81, 21]); expect([cell(34), cell(43)]).toEqual([69, 87]);
    has(5, '**(61, 81, 21)**'); has(5, '**(69, 87)**');
  });
  it('the picker on a made-up step trace', () => {
    const x = [...new Array(200).fill(0), ...new Array(100).fill(1)], fl = 1e-3;
    let first = -1;
    for (let n = 100; n <= x.length && first < 0; n++) {
      const sta = x.slice(n - 10, n).reduce((a, b) => a + b) / 10, lta = x.slice(n - 100, n).reduce((a, b) => a + b) / 100;
      if (sta / Math.max(lta, fl) > 4) first = n;
    }
    expect(first).toBe(201); near(first * 0.03, 6.03, 1e-9); has(5, '**6.03**');
  });
  it('picks minus straight-line time are one constant (reference)', () => {
    STATIONS.forEach(([, x, y], i) => near(REF.picks[i] - Math.hypot(x - 30, y - 40, 10) / 5.8, REF.offsets[i], 0.006));
    expect(Math.max(...REF.offsets) - Math.min(...REF.offsets)).toBeLessThan(0.05);
    has(5, '**3.06, 3.45, 4.35, 4.98, 5.64, 5.91, 7.56 s**'); has(5, '**1.11 to 1.15 s**');
  });
});

describe('step 7: location', () => {
  it('lesson numbers', () => { near(2 + travel([0, 0, 10], [24, 0, 0], 6), 6.3333, 1e-4); has(6, '**6.333**'); });
  it('Gauss-Newton recovers the lesson quake in 5 rounds', () => {
    const sts: P3[] = [[-30, -20, 0], [25, -28, 0], [32, 18, 0], [-22, 30, 0], [5, 5, 0], [-40, 5, 0]];
    const obs = sts.map(s => 2 + travel([8, -6, 10], s, 6));
    const { m, it } = locate(sts, obs, 6, [0, 0, 5, 0]);
    [8, -6, 10, 2].forEach((v, k) => near(m[k], v, 1e-6)); expect(it).toBe(5);
    has(6, '**(8.0, −6.0, 10.0, 2.0)**'); has(6, 'after **5** rounds');
  });
  it('locating the simulated picks (reference picks, rounded) lands within 0.3 km', () => {
    const sts = STATIONS.map(([, x, y]) => [x, y, 0] as P3);
    const { m } = locate(sts, REF.picks, 5.8, [40, 43, 10, Math.min(...REF.picks) - 2]);
    expect(dist(m, QUAKE)).toBeLessThan(0.35); near(m[3], REF.location[3], 0.02);
    near(dist(REF.location, QUAKE), 0.224, 0.001);
    has(6, '**(30.00, 40.06, 10.22)**'); has(6, '**1.11 s**'); has(6, '**0.22 km**');
  });
});

describe('step 8: timeline', () => {
  const [x, y, z, t0] = REF.location;
  const alert = [...REF.picks].map(p => p - t0).sort((a, b) => a - b)[3] + 2;
  it('alert time and warnings', () => {
    near(alert, 5.871, 0.002); has(7, '**5.87 s**'); has(7, '**1.95, 2.34, 3.24, 3.87**');
    const warn = (cx: number, cy: number) => Math.hypot(cx - x, cy - y, z) / 3.5 - alert;
    near(warn(33, 44), -2.63, 0.01); near(warn(55, 40), 1.85, 0.01); near(warn(80, 40), 8.71, 0.01); near(warn(150, 40), 28.54, 0.01);
    has(7, '**−2.6 s**'); has(7, '**1.9 s**'); has(7, '**8.7 s**'); has(7, '**28.5 s**');
    expect(warn(130, 40)).toBeGreaterThan(2 * warn(80, 40));
  });
  it('blind zone', () => { near(Math.sqrt((3.5 * alert) ** 2 - z ** 2), 17.83, 0.01); has(7, '**17.8 km**'); });
});

describe('step 9: snapshots', () => {
  it('frame count and sizes', () => {
    expect(Math.floor(834 / 20)).toBe(41); expect(Math.floor(834 / 20) * 20).toBe(820); near(820 * 0.03, 24.6, 1e-9);
    expect([Math.ceil(161 / 2), Math.ceil(101 / 2)]).toEqual([81, 51]);
    near((81 * 81 * 51 * 4) / 1e6, 1.34, 0.005); near((41 * 81 * 81 * 51 * 4) / 1e6, 55, 0.5); near((41 * 161 * 161 * 101 * 4) / 1e6, 430, 5);
    near((9 - 3) * 5.8, 35, 0.5); has(8, '**41**'); has(8, '**1.34 MB**'); has(8, '**24.6 s**'); has(8, '**35 km**');
  });
});
