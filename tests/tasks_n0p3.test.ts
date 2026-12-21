/** Numbers used in the n0p3 (Blood Over the Ridge) build task cards, recomputed the way the cards tell the learner to. */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n0p3';
import { GUIDES_V3 } from '../src/content/v3/index';
import { weekSim, gridSearch } from '../src/lab/v3/lessons/n0p3';

const G = 9.81;

function heightAt(grid: number[][], x: number, y: number, spacing: number) {
  const rows = grid.length, cols = grid[0].length;
  const px = x / spacing, py = y / spacing;
  const i = Math.min(Math.floor(px), cols - 2), j = Math.min(Math.floor(py), rows - 2);
  const fx = px - i, fy = py - j;
  const top = grid[j][i] + fx * (grid[j][i + 1] - grid[j][i]);
  const bottom = grid[j + 1][i] + fx * (grid[j + 1][i + 1] - grid[j + 1][i]);
  return top + fy * (bottom - top);
}
const ridge = (n = 101, s = 30) => Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) =>
  200 + 0.02 * r * s + 300 * Math.exp(-((c * s - 1500) ** 2) / (2 * 500 ** 2))));

function simulateDrop(h: number, v: number, k: number, dt = 0.001, interp = true): [number, number] {
  let x = 0, y = h, vx = v, vy = 0, t = 0;
  for (;;) {
    const s = Math.hypot(vx, vy), ax = -k * s * vx, ay = -G - k * s * vy;
    const nx = x + vx * dt, ny = y + vy * dt;
    if (ny <= 0) {
      if (!interp) return [t + dt, nx];
      const f = y / (y - ny); return [t + f * dt, x + f * (nx - x)];
    }
    x = nx; y = ny; vx += ax * dt; vy += ay * dt; t += dt;
  }
}
const releasePoint = (h: number, v: number, k: number) => (k === 0 ? v * Math.sqrt((2 * h) / G) : simulateDrop(h, v, k)[1]);

const power = (v: number) => 400 + 0.1 * v ** 3;
function energyWh(L: number, wind: [number, number], dir = 1) {
  const ax = 15 * dir - wind[0], ay = -wind[1];
  return (power(Math.hypot(ax, ay)) * (L / 15)) / 3600;
}
const unit = (d: number): [number, number] => [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)];
const trackDeg = (h: number, va: number, w: [number, number]) => { const a = unit(h); return (Math.atan2(va * a[1] + w[1], va * a[0] + w[0]) * 180) / Math.PI; };
function solveWind(h1: number, t1: number, h2: number, t2: number, va: number) {
  const rows: number[][] = [], rhs: number[] = [];
  for (const [h, t] of [[h1, t1], [h2, t2]]) {
    const a = unit(h).map(c => c * va), u = unit(t);
    rows.push([u[1], -u[0]]); rhs.push(u[0] * a[1] - u[1] * a[0]);
  }
  const det = rows[0][0] * rows[1][1] - rows[0][1] * rows[1][0];
  return [(rhs[0] * rows[1][1] - rows[0][1] * rhs[1]) / det, (rows[0][0] * rhs[1] - rhs[0] * rows[1][0]) / det];
}

describe('n0p3 build tasks', () => {
  it('one list per guide step', () => {
    expect(TASKS.length).toBe(GUIDES_V3.n0p3.steps.length);
    expect(TASKS.length).toBe(12);
    expect(TASKS.map(t => t.length)).toEqual([6, 8, 5, 8, 8, 7, 7, 8, 9, 7, 9, 5]);
  });

  it('every card but pure setup and Git explains its goal and how', () => {
    const setup = /^(Check the project folder|Paste the guide|Add the guide|Put the sensor|Make \{\{make test|Save your work)/;
    for (const t of TASKS.flat()) {
      if (setup.test(t.task)) continue;
      expect(t.goal, t.task).toBeTruthy();
    }
  });

  it('numbers in the goal and how text', () => {
    expect(1515 / 30).toBe(50.5);
    expect(300 * Math.exp(-4.5)).toBeCloseTo(3.33, 2);
    expect(20 * 0.001).toBeCloseTo(0.02, 12);
    expect(simulateDrop(100, 20, 0)[0] - Math.sqrt(200 / G)).toBeCloseTo(0.0005, 4);
    expect(5000 / 15).toBeCloseTo(333.3, 1);
    expect(1 * 0.2 * 1000 * 0.9).toBeCloseTo(180, 9);
    let panels = 0; for (let a = 0.5; a < 5.01; a += 0.25) panels++;
    expect(panels).toBe(19);
    expect((3000 - 200) / 100).toBe(28);
    expect(panels * 28).toBe(532);
    expect([Math.floor(81 / 24), 81 % 24]).toEqual([3, 9]);
    expect([Math.floor(105 / 24), 105 % 24]).toEqual([4, 9]);
    expect(250 * 2.25 + 0.4 * 900).toBeCloseTo(922.5, 9);
    expect(2700 / (15 * 5)).toBe(36);
    expect(2700 / 15).toBe(180);
    expect((560 - 200) * 3).toBe(1080);
    expect(energyWh(5000, [-8, 0])).toBeCloseTo(149.7, 1);
    expect(energyWh(5000, [-8, 0], -1)).toBeCloseTo(40.2, 1);
    expect(15 - 5).toBe(10);
    expect((Math.atan2(5, 10) * 180) / Math.PI).toBeCloseTo(26.565, 3);
    expect((Math.atan2(20, -5) * 180) / Math.PI).toBeCloseTo(104.036, 3);
    expect(1 - 2.2 * 0.8).toBeCloseTo(-0.76, 12);
    expect(1 - 3 * 0.8).toBeCloseTo(-1.4, 12);
    expect(2.571 * 1.5 ** 19).toBeCloseTo(5700, -2);
    expect(2.32 / Math.sqrt(87)).toBeCloseTo(0.25, 2);
    expect(48.59 - 51.16).toBeCloseTo(-2.57, 2);
  });

  it('steps 1-2: terrain', () => {
    const g = [[0, 10], [20, 30]];
    expect(heightAt(g, 1, 0, 1)).toBe(10);
    expect(heightAt(g, 0, 1, 1)).toBe(20);
    expect(heightAt(g, 1, 1, 1)).toBe(30);
    expect(heightAt(g, 0.5, 0.5, 1)).toBe(15);
    expect(heightAt(g, 0.5, 0.25, 1)).toBe(10);
    const R = ridge(), flat = R.flat();
    expect(R[50][50]).toBeCloseTo(530, 9);
    expect(Math.min(...flat)).toBeCloseTo(203.33, 2);
    expect(Math.max(...flat)).toBeCloseTo(560, 9);
    expect(flat.reduce((a, b) => a + b, 0) / flat.length).toBeCloseTo(353.79, 2);
    expect(heightAt(R, 1515, 1515, 30)).toBeCloseTo(530.03, 2);
    expect(heightAt(R, 2500, 1500, 30)).toBeCloseTo(270.65, 2);
    expect(30.9 * Math.cos((50 * Math.PI) / 180)).toBeCloseTo(19.9, 1);
  });

  it('steps 3-4: the drop', () => {
    expect(Math.sqrt(200 / G)).toBeCloseTo(4.5152, 4);
    expect(20 * Math.sqrt(200 / G)).toBeCloseTo(90.305, 3);
    expect((20 * 200) / G).toBeCloseTo(407.7, 1);
    const raw = simulateDrop(100, 20, 0, 0.001, false);
    expect(raw[0]).toBeCloseTo(4.516, 3); expect(raw[1]).toBeCloseTo(90.32, 2);
    const s0 = simulateDrop(100, 20, 0);
    expect(s0[0]).toBeCloseTo(4.5157, 4); expect(s0[1]).toBeCloseTo(90.3147, 4);
    expect(s0[1] - 20 * Math.sqrt(200 / G)).toBeLessThan(0.05);
    const s5 = simulateDrop(100, 20, 0.05);
    expect(s5[0]).toBeCloseTo(8.358, 3); expect(s5[1]).toBeCloseTo(28.85, 2);
    expect(releasePoint(100, 15, 0.01)).toBeCloseTo(51.16, 2);
    // bisection on [pad - 500, pad] to 0.01 m
    let lo = 0, hi = 500, n = 0;
    const r = releasePoint(100, 15, 0.01);
    while (hi - lo > 0.01) { const mid = (lo + hi) / 2; if (mid + r < 500) lo = mid; else hi = mid; n++; }
    expect(n).toBe(16);
    expect((lo + hi) / 2).toBeCloseTo(448.84, 1);
    expect(500 - r).toBeCloseTo(448.84, 2);
  });

  it('step 5: energy', () => {
    expect(power(15)).toBe(737.5);
    expect(power(23)).toBeCloseTo(1616.7, 1);
    expect(power(7)).toBeCloseTo(434.3, 1);
    expect(Math.hypot(15, -8)).toBe(17);
    expect(energyWh(5000, [-8, 0])).toBeCloseTo(149.69, 2);
    expect(energyWh(5000, [8, 0])).toBeCloseTo(40.21, 2);
    expect(energyWh(5000, [0, 0])).toBeCloseTo(68.29, 2);
    expect(energyWh(5000, [-8, 0]) + energyWh(5000, [-8, 0], -1)).toBeCloseTo(189.91, 2);
    expect(2 * energyWh(5000, [0, 0])).toBeCloseTo(136.57, 2);
    expect(200 * 0.8).toBe(160);
    expect((power(23) * 5000) / 15).toBeCloseTo(538900, -2);
  });

  it('step 6: the week', () => {
    expect(weekSim(1, 1000).missed).toBe(4);
    expect(weekSim(1, 1000).low).toBeCloseTo(92.48, 2);
    expect(weekSim(1, 1000).lowHour).toBe(81);
    expect(weekSim(2, 1500).missed).toBe(0);
    expect(weekSim(2, 1500).low).toBeCloseTo(563.88, 2);
    expect(weekSim(2, 1500).lowHour).toBe(111);
    const best = gridSearch().best!;
    expect(best.area).toBe(2.25); expect(best.cap).toBe(900); expect(best.cost).toBeCloseTo(922.5, 9);
    expect(weekSim(2.25, 900).low).toBeCloseTo(131.79, 2);
    expect(weekSim(2.25, 900).lowHour).toBe(105);
    let total = 0; const CLOUD = [1, 0.8, 0.25, 0.15, 0.3, 1, 0.7];
    for (let h = 0; h < 168; h++) total += 1000 * Math.max(0, Math.sin((Math.PI * ((h % 24) - 6)) / 12)) * CLOUD[Math.floor(h / 24)];
    expect(total).toBeCloseTo(31902, 0);
    expect(1000 * Math.sin(Math.PI * 3 / 12)).toBeCloseTo(707.1, 1);
  });

  it('steps 7 and 9: sensors and the correction loop', () => {
    expect(Math.exp(-0.1 / 10)).toBeCloseTo(0.990, 3);
    expect(15 * 0.05).toBe(0.75);
    expect(releasePoint(105, 15, 0) - releasePoint(100, 15, 0)).toBeCloseTo(1.67, 2);
    const b = releasePoint(100, 15, 0.012) - releasePoint(100, 15, 0.01);
    expect(b).toBeCloseTo(-2.571, 3);
    expect(releasePoint(100, 15, 0.012)).toBeCloseTo(48.59, 2);
    // spread of a noise-on miss: GPS 3 m and the barometer through dR/dh
    const dRdh = 15 / Math.sqrt(2 * G * 100);
    expect(1.96 * Math.hypot(3, 2 * dRdh)).toBeCloseTo(6, 0);
    const seq = (k: number, a: number, e: number, n: number) => { const o = [e]; for (let i = 1; i < n; i++) o.push(o[i - 1] * (1 - k * a)); return o; };
    expect(seq(1, 0.8, 10, 5).map(x => +x.toFixed(4))).toEqual([10, 2, 0.4, 0.08, 0.016]);
    expect(seq(2.2, 0.8, 10, 5).map(x => +x.toFixed(2))).toEqual([10, -7.6, 5.78, -4.39, 3.34]);
    expect(seq(3, 0.8, 10, 4).map(x => +x.toFixed(2))).toEqual([10, -14, 19.6, -27.44]);
    expect(2 / 0.8).toBe(2.5);
    expect(seq(1, 0.8, 10, 20)[19]).toBeLessThan(1e-12);
    // in the flight simulator a = 1: the miss is the bias times (1 - k)^n
    expect(seq(0.5, 1, b, 4).map(x => +x.toFixed(3))).toEqual([-2.571, -1.286, -0.643, -0.321]);
    expect(seq(1.5, 1, b, 4).map(x => +x.toFixed(3))).toEqual([-2.571, 1.286, -0.643, 0.321]);
    expect(seq(2.5, 1, b, 4).map(x => +x.toFixed(3))).toEqual([-2.571, 3.857, -5.785, 8.677]);
    expect(Math.abs(seq(1.5, 1, b, 20)[19])).toBeCloseTo(4.9e-6, 7);
    expect(Math.abs(seq(2.5, 1, b, 20)[19])).toBeGreaterThan(5000);
  });

  it('step 8: wind', () => {
    expect(trackDeg(0, 15, [-5, 5])).toBeCloseTo(26.565, 3);
    expect(trackDeg(90, 15, [-5, 5])).toBeCloseTo(104.036, 3);
    const w = solveWind(0, 26.56505117707799, 90, 104.03624346792648, 15);
    expect(w[0]).toBeCloseTo(-5, 10); expect(w[1]).toBeCloseTo(5, 10);
    expect(trackDeg(0, 15, [3, -4])).toBeCloseTo(-12.529, 3);
    expect(trackDeg(90, 15, [3, -4])).toBeCloseTo(74.745, 3);
    const w2 = solveWind(0, trackDeg(0, 15, [3, -4]), 90, trackDeg(90, 15, [3, -4]), 15);
    expect(Math.abs(w2[0] - 3) + Math.abs(w2[1] + 4)).toBeLessThan(1e-12);
  });

  it('step 10: what the Monte Carlo should land near', () => {
    // refusal: P(round trip > 160 Wh) for wind ~ N(0, 3) in each direction, by integration on a grid
    let p = 0; const d = 0.05;
    for (let x = -15; x <= 15; x += d) for (let y = -15; y <= 15; y += d) {
      const pdf = Math.exp(-(x * x + y * y) / 18) / (2 * Math.PI * 9);
      if (energyWh(5000, [x, y]) + energyWh(5000, [x, y], -1) > 160) p += pdf * d * d;
    }
    expect(p).toBeGreaterThan(0.12); expect(p).toBeLessThan(0.14);
    // folded normal: off N(b, s), on N(0, s*sqrt(2/(2-K))) with K = 0.3
    const s = Math.hypot(3, 2 * 0.3345), b = 2.571, K = 0.3, so = s * Math.sqrt(2 / (2 - K));
    const Phi = (z: number) => { let t = 0; const n = 4000, lo = -10; for (let i = 0; i < n; i++) { const u = lo + ((z - lo) * (i + 0.5)) / n; t += Math.exp(-u * u / 2); } return (t * (z - lo)) / n / Math.sqrt(2 * Math.PI); };
    const meanFold = (m: number, sd: number) => sd * Math.sqrt(2 / Math.PI) * Math.exp(-(m * m) / (2 * sd * sd)) + m * (1 - 2 * Phi(-m / sd));
    const p95Fold = (m: number, sd: number) => { let lo = 0, hi = 30; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; const c = Phi((mid - m) / sd) - Phi((-mid - m) / sd); if (c < 0.95) lo = mid; else hi = mid; } return lo; };
    expect(meanFold(b, s)).toBeCloseTo(3.26, 1);
    expect(p95Fold(b, s)).toBeCloseTo(7.64, 1);
    expect(meanFold(0, so)).toBeCloseTo(2.66, 1);
    expect(p95Fold(0, so)).toBeCloseTo(6.53, 1);
    // error of the mean miss: std of |miss| about 2.32, about 87% of flights flown
    for (const [n, e] of [[100, 0.25], [400, 0.12], [1600, 0.06]]) expect(2.32 / Math.sqrt(n * 0.87)).toBeCloseTo(e, 2);
    expect((7.5 - 6.3) / 7.5).toBeCloseTo(0.16, 2);
  });

  it('step 11: the 3D view', () => {
    expect(101 * 101).toBe(10201);
    expect(2 * 100 * 100).toBe(20000);
    const R = ridge(), pad = heightAt(R, 2500, 1500, 30);
    expect(pad * 3).toBeCloseTo(811.9, 1);
    expect(650 - heightAt(R, 1500, 1500, 30)).toBeCloseTo(120, 9);
    const h = 650 - pad;
    expect(h).toBeCloseTo(379.35, 2);
    expect(releasePoint(h, 15, 0.01)).toBeCloseTo(65.16, 2);
    expect(2500 - releasePoint(h, 15, 0.01)).toBeCloseTo(2434.8, 1);
    expect(Math.sqrt(G / 0.01)).toBeCloseTo(31.3, 1);
    const va = Math.hypot(15 - 3, 4);
    expect(va).toBeCloseTo(12.65, 2);
    expect(power(va)).toBeCloseTo(602.4, 1);
    expect(200 - (power(va) * (2500 / 15)) / 3600).toBeCloseTo(172.1, 1);
    expect(10 * 1.5 ** 19 * 0.2571).toBeGreaterThan(5000);
  });
});

// One week, about ten hours: guide steps 6, 8 and 10 are optional "Go further" extras.
// The page numbers main-path steps by position (guide 7, 9, 11, 12 show as 6, 7, 8, 9); extras go by name.
const PAGE: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 7: 6, 9: 7, 11: 8, 12: 9 };
const EXTRA_NAME: Record<number, string> = { 6: 'power budget', 8: 'wind', 10: 'thousand flights' };
const MAIN = Object.keys(PAGE).map(Number);
const STEPS = () => GUIDES_V3.n0p3.steps;

describe('n0p3: the one-week main path', () => {
  it('extras are exactly steps 6, 8 and 10, and the main path is 9 steps of 2 to 9 cards, 50 to 75 in all', () => {
    STEPS().forEach((st, i) => expect(Boolean(st.extra), `step ${i + 1}`).toBe(Boolean(EXTRA_NAME[i + 1])));
    let total = 0;
    for (const n of MAIN) {
      const t = TASKS[n - 1];
      expect(t.length, `step ${n}`).toBeGreaterThanOrEqual(2);
      expect(t.length, `step ${n}`).toBeLessThanOrEqual(9);
      total += t.length;
    }
    expect(MAIN.length).toBe(9);
    expect(total).toBe(65);
    expect(total).toBeGreaterThanOrEqual(50); expect(total).toBeLessThanOrEqual(75);
  });

  it('every step ends with Git: "Step N" with the page number on the main path, "Go further, <name>" on extras', () => {
    TASKS.forEach((t, i) => {
      const n = i + 1, last = t[t.length - 1];
      expect(last.task).toMatch(/^Save your work to Git/);
      expect(last.pattern, `step ${n}`).toContain(PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `);
    });
  });

  it('every learner-visible "step N" is a page number (1 to 9); extras are called by name', () => {
    const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' || k === 'lessons' ? undefined : v));
    for (const [i, st] of STEPS().entries()) {
      const text = strip(st.tasks) + strip({ ...st, tasks: undefined });
      for (const m of text.matchAll(/[Ss]teps? (\d+)/g)) expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(9);
    }
    const g = GUIDES_V3.n0p3;
    expect(JSON.stringify(g.done) + JSON.stringify(g.stuck)).not.toMatch(/[Ss]tep 1[0-2]/);
  });

  it('the main path never leans on an extra: no names that only the extras create', () => {
    const extraOnly = /make_week|simulate_week|size_system|kit_cost|CLOUD|load_sun|\{\{unit\(|track_deg|solve_wind|src\.wind|run_study|src\.study|miss_hist|hist\.png|percentile|LinAlgError/;
    for (const n of MAIN) {
      const text = JSON.stringify(TASKS[n - 1]) + JSON.stringify({ ...STEPS()[n - 1], tasks: undefined, lessons: undefined, code: undefined });
      expect(text, `step ${n}`).not.toMatch(extraOnly);
    }
  });

  it('extras that build on the main path say so in their first card', () => {
    expect(TASKS[7][0].goal).toMatch(/You already have a wind in the 3D view from step 8/);
    expect(TASKS[9][0].goal).toMatch(/You already have .*\{\{can_return\}\} from step 5.*\{\{fly_drop\}\} with its \{\{offset\}\} from step 7/);
  });

  it('test counts: 9 on the main path; Go further: wind adds 2', () => {
    // 2 terrain (step 1) + 2 drop (step 3) + 1 stepper (step 4) + 2 mission (step 5) + 2 correction (page 7)
    expect(2 + 2 + 1 + 2 + 2).toBe(9);
    const checks = (n: number) => TASKS[n - 1].map(t => t.check ?? '').join(' ');
    expect(STEPS()[3].see).toContain('**5 passed**');
    expect(STEPS()[4].see).toContain('**7 passed**');
    expect(checks(9)).toContain('**9 passed** (11 if you have done Go further: wind)');
    expect(checks(12)).toContain('**9 passed**');
    expect(STEPS()[11].see).toContain('**9 passed**');
    expect(checks(8)).toContain('**10 passed**'); expect(checks(8)).toContain('**11 passed**');
    for (const n of [7, 11]) expect(checks(n) + (STEPS()[n - 1].see ?? '')).not.toMatch(/\d+ passed/);
  });

  it('the finish (page 9): the aim corrects itself in the 3D view', () => {
    const R = ridge(), h = 650 - heightAt(R, 2500, 1500, 30);
    const model = releasePoint(h, 15, 0.01), truth = releasePoint(h, 15, 0.012), bias = truth - model;
    expect(model).toBeCloseTo(65.16, 2);
    expect(truth).toBeCloseTo(58.96, 2);
    expect(bias).toBeCloseTo(-6.20, 2);
    expect(2500 - model).toBeCloseTo(2434.84, 2);
    expect(2500 - model + truth).toBeCloseTo(2493.80, 2);
    // fly_drop with the noise off misses by offset + truth - model; K = 0.5 halves it each pass
    const misses: number[] = []; let offset = 0;
    for (let i = 0; i < 11; i++) { const m = offset + bias; misses.push(m); offset -= 0.5 * m; }
    expect(misses.slice(0, 10).map(m => +m.toFixed(2))).toEqual([-6.2, -3.1, -1.55, -0.78, -0.39, -0.19, -0.1, -0.05, -0.02, -0.01]);
    expect(misses[10]).toBeCloseTo(-0.006, 3);
    expect(misses.findIndex(m => Math.abs(m) < 0.01) + 1).toBe(11);
    expect((6.2 - 3.1) / 6.2).toBeCloseTo(0.5, 12);
    // noise on: GPS spread 3 m, widened by the loop to 3 √(2 ÷ (2 − K)); 95 in 100 within about 7 m
    expect(1.96 * 3 * Math.sqrt(2 / (2 - 0.5))).toBeCloseTo(7, 0);
    // clearance and the round trip quoted in the README card
    expect(650 - R[50][50]).toBeCloseTo(120, 9);
    expect(energyWh(5000, [-8, 0]) + energyWh(5000, [-8, 0], -1)).toBeCloseTo(189.91, 2);
    const text = JSON.stringify(TASKS[11]);
    for (const s of ['**6.20 m**', '**−6.20**', '**−3.10**', '**2,434.84 m**', '**2,493.80**', '**−0.006 m**', '**7 m**', '189.91 Wh', '**9 passed**']) expect(text).toContain(s);
  });
});
