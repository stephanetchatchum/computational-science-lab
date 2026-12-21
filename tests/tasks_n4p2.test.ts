/**
 * Numbers in the n4p2 (How Many Seconds Can You Buy?) build task cards, src/content/v3/tasks/n4p2.ts.
 * Closed-form and small numerics are recomputed here. Numbers from 3D runs (travel time, dispersion, sponge,
 * the quake picks, the location) come from a NumPy reference of exactly the same scheme and are pinned in REF;
 * the tests check the cards quote them and that the arithmetic built on them is right.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n4p2';
import { GUIDES_V3, PROJECTS_V3 } from '../src/content/v3/index';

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
  it('honest test counts on the main path: 1 errored, then 1 passed, then 2 with the sponge; Go further: dispersion adds 2', () => {
    has(1, '0 passed, 0 failed, 1 errored'); has(2, '**1 passed**'); has(4, 'still gives **1 passed**'); has(4, '**2 passed**');
    has(3, '**4 passed**'); has(3, '**3 passed**'); has(8, '**2 passed**');
    expect(1 + 1).toBe(2); expect(2 + 2).toBe(4); expect(1 + 2).toBe(3);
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

// One week, about ten hours. The page numbers main-path steps by position (guide 5 to 9 show as pages 4 to 8);
// the one Go further step (guide 4, the dispersion study) is called by name.
const MAIN = [1, 2, 3, 5, 6, 7, 8, 9];
const PAGE: Record<number, number> = Object.fromEntries(MAIN.map((g, i) => [g, i + 1]));
const EXTRA_NAME: Record<number, string> = { 4: 'dispersion' };
const COMMIT: Record<number, string> = Object.fromEntries(Array.from({ length: 9 }, (_, i) => i + 1).map(n => [n, PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `]));
const G = GUIDES_V3.n4p2;
const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' || k === 'lessons' ? undefined : v));

describe('n4p2: the one-week main path', () => {
  it('pages: guide 1, 2, 3, 5, 6, 7, 8, 9 are pages 1 to 8', () => {
    expect(PAGE).toEqual({ 1: 1, 2: 2, 3: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8 });
  });
  it('guide step 4 is the only extra', () => {
    G.steps.forEach((st, i) => expect(!!st.extra, `step ${i + 1}`).toBe(!!EXTRA_NAME[i + 1]));
    expect(G.steps.filter(s => !s.extra).length).toBe(8);
  });
  it('main path: 2 to 9 cards a step, 54 cards in all (about ten hours)', () => {
    const counts = MAIN.map(n => TASKS[n - 1].length);
    for (const c of counts) { expect(c).toBeGreaterThanOrEqual(2); expect(c).toBeLessThanOrEqual(9); }
    expect(counts).toEqual([8, 5, 7, 7, 9, 7, 5, 6]);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(54);
    expect(TASKS.flat().length - 54).toBe(7);
  });
  it('main-path cards: "What we want" and 1 to 5 "How" ideas, except pure setup; one short task line', () => {
    const setup = /^(Save your work to Git|Paste |Make the project folders|Install the Python packages|Start \*\*test)/;
    for (const n of MAIN) for (const t of TASKS[n - 1]) {
      expect(t.task.length, t.task).toBeLessThanOrEqual(110);
      if (setup.test(t.task)) continue;
      expect(t.goal, t.task).toBeTruthy();
      expect(t.how?.length ?? 0, t.task).toBeGreaterThanOrEqual(1);
      expect(t.how!.length, t.task).toBeLessThanOrEqual(5);
      expect(t.check ?? t.pattern, t.task).toBeTruthy();
      if (t.pattern && !t.patternNote && !/^(julia|python) \S+$/.test(t.pattern)) expect(t.names?.length ?? 0, t.task).toBeGreaterThan(0);
    }
  });
  it('commit messages: "Step N" with the page number on the main path, "Go further, dispersion" on the extra', () => {
    TASKS.forEach((t, i) => expect(t[t.length - 1].pattern, `guide step ${i + 1}`).toContain(COMMIT[i + 1]));
  });
  it('every learner-visible "step N" is a page number (1 to 8); other projects\' steps do not count', () => {
    for (const [i, st] of G.steps.entries()) {
      const text = (strip(TASKS[i]) + strip({ ...st, tasks: undefined })).replace(/Project \d+, steps? \d+/g, '');
      for (const m of text.matchAll(/[Ss]teps? (\d+)/g)) expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(8);
    }
    // References that moved: the sponge is page 4, the layered quake page 5, the location page 6, the timeline page 7.
    has(1, 'step 4 deals with those'); has(0, 'repeats them in step 5'); has(5, 'step 6 absorbs it'); has(6, 'measured in step 5');
    has(8, 'warning table from step 7'); has(3, 'quake grid in step 5');
  });
  it('the main path never leans on the extra: no dispersion test or apparent_speed, and its own figures.py and DelimitedFiles', () => {
    for (const n of MAIN) {
      const text = strip(TASKS[n - 1]) + strip({ ...G.steps[n - 1], tasks: undefined });
      expect(text, `step ${n}`).not.toMatch(/apparent_speed|dispersion\.csv|dispersion\.png|speed error shrinks|points per wavelength increases/);
    }
    // wave.jl's `using DelimitedFiles` came from the dispersion step; the main path adds it where it writes or reads.
    has(5, '{{using DelimitedFiles}} at the top of **stations.jl**'); has(6, '{{using LinearAlgebra, DelimitedFiles}}');
    // figures.py is started on the main path (page 5), with its own imports.
    expect(TASKS[5][7].pattern).toContain('import numpy as np, matplotlib.pyplot as plt');
    expect(TASKS[1].some(t => t.pattern?.includes('apparent_speed'))).toBe(false);
  });
  it('the extra says first what the learner already has, and brings the dispersion test with it', () => {
    expect(TASKS[3][0].goal).toMatch(/^You already have \{\{run_wave\}\} and \{\{peak_time\}\} from step 3/);
    expect(G.steps[3].why).toContain('You already have');
    expect(TASKS[3][0].pattern).toContain('speed error shrinks with points per wavelength');
    expect(G.steps[3].see).toContain('**4 passed**');
  });
  it('guide and spec promise only what the main path delivers', () => {
    expect(G.steps[1].t).toBe('Write the travel-time check'); expect(G.steps[1].see).toContain('**1 errored**');
    expect(G.steps[2].see).toContain('**1 passed**'); expect(G.steps[4].see).toContain('**2 passed**');
    expect(G.done!.filter(d => /dispersion/i.test(d)).every(d => d.startsWith('Go further'))).toBe(true);
    for (const s of ['10.0067 s', '39.9 dB', '0.22 km', '8.7 s', '17.8 km']) expect(G.done!.join(' '), s).toContain(s);
    const p = PROJECTS_V3.find(x => x.id === 'n4p2')!;
    expect(p.time).toBe('1 week, about 10 h'); expect(p.time).toContain('week');
    for (const list of [p.concepts.math, p.concepts.physics, p.concepts.programming, p.milestones, p.validation])
      for (const item of list) if (/dispersion|magnitude/i.test(item)) expect(item, item).toMatch(/^Go further/);
    expect(p.problem).toMatch(/Go further \(optional\): quantify numerical dispersion/);
    expect(p.problem).not.toMatch(/magnitude/i); expect(p.deliverableWhy).not.toMatch(/dispersion/);
  });
});

describe('n4p2: numbers new on the main path', () => {
  const [x, y, z, t0] = REF.location;
  const alert = [...REF.picks].map(p => p - t0).sort((a, b) => a - b)[3] + 2;
  const sKelby = Math.hypot(80 - x, 40 - y, z) / 3.5;
  const frames = Array.from({ length: 41 }, (_, i) => (i + 1) * 20 * 0.03);
  const firstFrame = (t: number) => frames.find(f => f >= t - 1e-9)!;
  it('page 1: Kelby is 50 km out; page 2: 60 km at 6 km/s', () => {
    near(Math.hypot(80 - 30, 40 - 40), 50, 1e-12); near(60 / 6, 10, 1e-12); near(60000 / 400, 150, 1e-12);
    near(1.5 / 0.5 + 10, 13, 1e-12); has(1, '**13 s**');
  });
  it('page 3: grid size and wavelength', () => {
    near((201 * 151 * 151) / 1e6, 4.6, 0.05); has(2, '4.6 million cells');
    near(1 / Math.sqrt(3), 0.577, 5e-4); has(2, '0.577');
  });
  it('page 4: a 0.5 Hz wave at 6 km/s is 30 cells of 400 m; 30 dB is a thousand times', () => {
    near(6000 / 0.5 / 400, 30, 1e-12); has(4, '**30** cells of 400 m'); near(10 ** (30 / 10), 1000, 1e-9);
    near(133 * 0.03, 4, 0.02);
  });
  it('page 5: grid, trace size, picker ratio', () => {
    expect([80 / 0.5 + 1, 50 / 0.5 + 1]).toEqual([161, 101]); has(5, '**(834, 7)**');
    near(834 * 0.03, 25, 0.05); near(0.1 / 0.01, 10, 1e-12); has(5, 'is **10.0**');
    near(Math.hypot(60 - 30, 20 - 40), 36.06, 0.01); has(5, '37 km');
  });
  it('page 7: blind-zone arithmetic and Hollin', () => {
    near(3.5 * alert, 20.5, 0.05); has(7, '3.5 × 5.87 = 20.5 km'); near(Math.hypot(33 - 30, 44 - 40), 5, 1e-12);
    near(Math.hypot(130 - 30, 0), 100, 1e-12);
  });
  it('page 8: the animation clock, the alert and Kelby', () => {
    near(t0, 1.11, 0.005); near(sKelby, 14.58, 0.005); near(t0 + alert, 6.98, 0.005); near(t0 + sKelby, 15.69, 0.005);
    has(8, '1.11 + 5.87 = **6.98 s**'); has(8, '1.11 + 14.58 = **15.69 s**');
    near(firstFrame(t0 + alert), 7.2, 1e-9); near(firstFrame(t0 + sKelby), 16.2, 1e-9); has(8, '**7.2 s** frame'); has(8, '**16.2 s** frame');
    near(sKelby - alert, 8.71, 0.005); has(8, '**8.7 s**');
    near(firstFrame(REF.picks[0]), 3.6, 1e-9); near(firstFrame(REF.picks[1]), 3.6, 1e-9); near(firstFrame(REF.picks[6]), 7.8, 1e-9);
    has(8, '**3.6 s** frame'); has(8, '**7.8 s** frame');
    expect('data/snaps/snap_0300.bin'.slice(-8, -4)).toBe('0300');
    near(5800 / 1.25 / 500, 9.28, 1e-9); has(8, '5,800 ÷ 1.25 ÷ 500 = **9.3**');
    for (const s of ['10.0067 s', '8.7 s', '16.2 s', '7.2 s', '17.8 km']) expect(G.steps[8].see + G.done!.join(' '), s).toContain(s);
  });
  it('the finish: the last main step ends with the animation, then a short write-up, then Git', () => {
    const last = TASKS[8];
    expect(last.at(-3)!.task).toMatch(/alert and Kelby/);
    expect(last.at(-2)!.task).toMatch(/short README/);
    const w = JSON.stringify(last.at(-2));
    for (const s of ['**8.7 s**', '**28.5 s**', '**17.8 km**', '**10.007 s**', '**39.9 dB**', '**0.22 km**', 'figures/wave.gif', 'figures/stations.png']) expect(w, s).toContain(s);
    expect(last.at(-1)!.pattern).toContain('README.md');
  });
});
