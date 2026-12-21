/**
 * Numbers in the n3p4 (The Drug Is Losing) build task cards, src/content/v3/tasks/n3p4.ts.
 * The logistic runs, the drug, the stiff "drip" model (explicit and implicit), Lotka-Volterra and the
 * schedule runs are recomputed here with the same methods as the cards' Python reference (numpy 2.5, scipy 1.18).
 * The sensitivity map (125 runs) and SciPy's Radau reference come from the Python run and are pinned in REF;
 * the Radau value is cross-checked here against a small-step RK4, and two map squares are recomputed.
 *
 * One week, about ten hours: the main path is guide steps 1, 2, 3, 4, 5, 6, 8, 10 (pages 1 to 8);
 * guide steps 7, 9 and 11 are "Go further" extras, called by name. The last describe block checks that cut.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n3p4';
import { GUIDES_V3, PROJECTS_V3 } from '../src/content/v3/index';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(tol);
const rel = (a: number, b: number, tol: number) => expect(Math.abs(a - b) / Math.abs(b), `${a} vs ${b}`).toBeLessThanOrEqual(tol);
const stepText = (i: number) => JSON.stringify(TASKS[i]);
const has = (i: number, s: string) => expect(stepText(i), `step ${i + 1} should quote ${s}`).toContain(s);

type Vec = number[];
type F = (t: number, y: Vec) => Vec;
const add = (a: Vec, b: Vec, s = 1) => a.map((v, i) => v + s * b[i]);
function rk4(f: F, t: number, y: Vec, dt: number): Vec {
  const k1 = f(t, y), k2 = f(t + dt / 2, add(y, k1, dt / 2)), k3 = f(t + dt / 2, add(y, k2, dt / 2)), k4 = f(t + dt, add(y, k3, dt));
  return y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
const eulerStep = (f: F, t: number, y: Vec, dt: number) => add(y, f(t, y), dt);

// ---- step 3: growth
const logisticExact = (r: number, K: number, n0: number, t: number) => { const e = Math.exp(r * t); return (K * n0 * e) / (K + n0 * (e - 1)); };
const strainRates = (n: Vec, r: Vec, K: number, mu: number, kill: Vec | null) => {
  const tot = n.reduce((a, b) => a + b, 0), room = 1 - tot / K;
  return n.map((v, i) => r[i] * v * room - (kill ? kill[i] : 0) * v + mu * (tot - n.length * v));
};
function simulate(r: Vec, K: number, n0: Vec, mu: number, drug: ((t: number) => Vec) | null, tEnd: number, dt: number, keep = false) {
  let n = n0.slice(); const rows: Vec[] = keep ? [n] : [];
  const f: F = (t, y) => strainRates(y, r, K, mu, drug ? drug(t) : null);
  const steps = Math.round(tEnd / dt);
  for (let i = 0; i < steps; i++) { n = rk4(f, i * dt, n, dt); if (keep) rows.push(n); }
  return { end: n, rows, count: steps + 1 };
}

// ---- step 4: the drug
const HALF_LIFE = 4, K_ELIM = Math.LN2 / HALF_LIFE, DOSE = 2, EVERY = 8, KMAX = 1.6;
const doseTimes = (tEnd: number) => { const out: number[] = []; for (let t = 0; t < tEnd; t += EVERY) out.push(t); return out; };
const conc = (t: number, times: number[], dose = DOSE) => times.filter(g => g <= t + 1e-9).reduce((s, g) => s + dose * Math.exp(-K_ELIM * (t - g)), 0);
const kill = (c: number, mic: number) => { const x = c / mic; return (KMAX * x) / (1 + x); };

// ---- step 5 and 6: the stiff drip model
const K_FAST = 1000, DRIP = 2000, MU = 1e-6, Y0 = [1e6, 1e3, 0];
const fullRates = (y: Vec): Vec => {
  const [s, q, c] = y, room = 1 - (s + q) / 1e9;
  return [0.8 * s * room - kill(c, 1) * s + MU * (q - s), 0.7 * q * room - kill(c, 16) * q + MU * (s - q), DRIP - K_FAST * c];
};
function eulerRun(dt: number, tEnd = 24): Vec | null {
  let y = Y0.slice();
  for (let i = 0; i < Math.round(tEnd / dt); i++) { y = add(y, fullRates(y), dt); if (y.some(v => !Number.isFinite(v) || v < 0)) return null; }
  return y;
}
function largestStableStep(lo = 0, hi = 0.004) {
  while (hi - lo > 1e-6) { const mid = (lo + hi) / 2; if (eulerRun(mid) === null) hi = mid; else lo = mid; }
  return lo;
}
function jacobian(f: (y: Vec) => Vec, y: Vec, h = 1e-7) {
  const f0 = f(y), J = y.map(() => y.map(() => 0));
  for (let j = 0; j < y.length; j++) {
    const st = h * Math.max(Math.abs(y[j]), 1), yj = y.slice(); yj[j] += st;
    const fj = f(yj); for (let i = 0; i < y.length; i++) J[i][j] = (fj[i] - f0[i]) / st;
  }
  return J;
}
function solve(A: number[][], b: Vec): Vec {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const m = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= m * M[c][k]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}
function backwardEulerStep(y: Vec, dt: number, tol = 1e-10): Vec {
  let z = add(y, fullRates(y), dt);
  for (let it = 0; it < 20; it++) {
    const fz = fullRates(z), g = z.map((v, i) => v - y[i] - dt * fz[i]);
    const J = jacobian(fullRates, z).map((row, i) => row.map((v, j) => (i === j ? 1 : 0) - dt * v));
    const jump = solve(J, g); z = z.map((v, i) => v - jump[i]);
    if (jump.every((d, i) => Math.abs(d) <= tol * Math.max(Math.abs(z[i]), 1))) return z;
  }
  throw new Error('Newton did not converge');
}
const implicitRun = (dt: number, tEnd = 24) => { let y = Y0.slice(); for (let i = 0; i < Math.round(tEnd / dt); i++) y = backwardEulerStep(y, dt); return y; };

// ---- step 7: Lotka-Volterra
const [AL, BE, GA, DE] = [1.0, 0.1, 1.5, 0.075];
const lv = (K = Infinity): F => (_t, [x, y]) => [AL * x * (1 - x / K) - BE * x * y, DE * x * y - GA * y];
const V = (x: number, y: number) => DE * x - GA * Math.log(x) + BE * y - AL * Math.log(y);
function runLV(step: (f: F, t: number, y: Vec, dt: number) => Vec, dt: number, tEnd: number, K = Infinity) {
  let s = [30, 6]; const path = [s]; const f = lv(K);
  for (let i = 0; i < Math.round(tEnd / dt); i++) { s = step(f, i * dt, s, dt); path.push(s); }
  return path;
}

// ---- step 8: schedules
type Plan = (tEnd: number) => [number[], number, number[], number];
const mono: Plan = t => [doseTimes(t), DOSE, [], 0];
const cyc = (period: number): Plan => t => { const ts = doseTimes(t); return [ts.filter(x => Math.floor(x / period) % 2 === 0), DOSE, ts.filter(x => Math.floor(x / period) % 2 !== 0), DOSE]; };
const combo: Plan = t => [doseTimes(t), DOSE / 2, doseTimes(t), DOSE / 2];
const MIC_A = [1, 16, 1], MIC_B = [1, 1, 16];
function runSchedule(plan: Plan, cost = 0.1, mu = 1e-6, days = 30, dt = 0.1, keep = false) {
  const tEnd = days * 24, [ta, da, tb, db] = plan(tEnd);
  const drug = (t: number) => { const ca = conc(t, ta, da), cb = conc(t, tb, db); return MIC_A.map((m, i) => kill(ca, m) + kill(cb, MIC_B[i])); };
  return simulate([0.8, 0.8 - cost, 0.8 - cost], 1e9, [1e8, 1e4, 1e4], mu, drug, tEnd, dt, keep);
}
const colonyDots = (total: number, frac: number, perDot = 5e5) => { const d = Math.round(total / perDot); return [d, Math.round(d * frac)]; };

const REF = {
  radau24: [1407.16681, 2.02050482e8],
  map: { cycle1: 6, combination: 19 },
};

describe('n3p4 tasks: structure', () => {
  it('one list per guide step, 11 steps, each ending with Git', () => {
    expect(TASKS.length).toBe(GUIDES_V3.n3p4.steps.length); expect(TASKS.length).toBe(11);
    TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.'));
  });
  it('names and commands stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['add_dish', 'grow_unbounded', 'logistic_exact', 'rk4_step', 'strain_rates', 'simulate_strains', 'dose_times', 'concentration', 'kill_rate', 'time_above',
      'explicit_stability_limit', 'implicit_step', 'full_rates', 'euler_run', 'largest_stable_step', 'jacobian', 'backward_euler_step', 'implicit_run',
      'lotka_volterra', 'euler_step', 'run_lv', 'conserved', 'monotherapy', 'cycling', 'combination', 'SCHEDULES', 'run_schedule', 'final_numbers',
      'RATES', 'COSTS', 'winner_map', 'colony_dots', 'dome_points', 'colony_viewer']) expect(all).toContain(n);
    for (const cmd of ['python -m src.main', 'python -m pytest -q tests/test_bug.py', 'python -m pytest -q tests/test_bug.py -k \\"logistic or costs\\"', 'python -m src.pk', 'python -m src.stiff', 'python -m src.growth', 'python -m src.schedule', 'python -m src.sensitivity', 'python -m src.viewer']) expect(all).toContain(cmd);
  });
  it('the guide still has the test file the cards are built on', () => {
    const t1 = GUIDES_V3.n3p4.steps[1].code ?? '';
    expect(t1).toContain('from src.stiff import explicit_stability_limit, implicit_step');
    expect(t1).toContain('dt=1e-4');
  });
});

describe('step 1 and 2: doubling, the exact curve', () => {
  it('doubling and paper numbers', () => {
    expect(20 * 2 ** 12).toBe(81920); has(0, '81920');
    near(Math.log(999) / 0.8, 8.63, 0.005); has(1, '8.63 hours');
    near(logisticExact(0.8, 1e9, 1e6, 10), 748992325.23, 0.01); has(1, '748,992,325');
    near(1e-6 * 748992325, 749, 0.5); has(1, '**749**');
  });
});

describe('step 3: growth with RK4', () => {
  it('formula and one RK4 step', () => {
    near(logisticExact(0.8, 1e9, 1e6, 0), 1e6, 1e-6); near(logisticExact(0.8, 1e9, 1e6, Math.log(999) / 0.8), 5e8, 1e-3);
    near(rk4((_t, y) => [-y[0]], 0, [1], 0.1)[0], 0.9048375, 1e-7); has(2, '[0.9048375]');
  });
  it('strain rates', () => {
    const a = strainRates([6e8, 2e8], [0.8, 0.7], 1e9, 0, null); near(a[0], 9.6e7, 1); near(a[1], 2.8e7, 1);
    const b = strainRates([5e8, 0], [0.8, 0.7], 1e9, 1e-6, null); near(b[0], 199999500, 1e-3); near(b[1], 500, 1e-9);
    has(2, '[199999500, 500]');
  });
  it('the test runs: RK4 passes, Euler is about 53 times too far off', () => {
    const ex = logisticExact(0.8, 1e9, 1e6, 10);
    const s = simulate([0.8], 1e9, [1e6], 0, null, 10, 0.01); expect(s.count).toBe(1001); near(s.end[0], 748992325.20, 0.01);
    expect(Math.abs(s.end[0] - ex) / ex).toBeLessThan(5e-11);
    const fine = simulate([0.8], 1e9, [1e6], 0, null, 10, 1e-4); expect(Math.abs(fine.end[0] - ex) / ex).toBeLessThan(1e-13);
    let n = 1e6; for (let i = 0; i < 100000; i++) n += 1e-4 * 0.8 * n * (1 - n / 1e9);
    near(n, 748952936.47, 1); near(ex - n, 39389, 1); near((ex - n) / (1e-6 * ex), 52.6, 0.1);
    has(2, '748952936'); has(2, '39,389'); has(2, '53 times');
    const c = simulate([0.8, 0.7], 1e9, [1e6, 1e6], 0, null, 5, 1e-3).end; expect(c[0]).toBeGreaterThan(c[1]);
  });
  it('shared room and mutation', () => {
    const a = simulate([0.8, 0.7], 1e9, [1e6, 1e6], 0, null, 40, 0.01).end;
    rel(a[0], 6.94e8, 0.002); rel(a[1], 3.06e8, 0.002); near(a[0] + a[1], 999999999.98, 0.01); has(2, '999,999,999.98');
    const b = simulate([0.8, 0.7], 1e9, [1e6, 0], 1e-6, null, 10, 0.01).end; near(b[1], 5406, 1); has(2, '5,406');
  });
});

describe('step 4: the drug', () => {
  it('constants, doses, concentration, kill', () => {
    near(K_ELIM, 0.1733, 1e-4);
    expect(doseTimes(24)).toEqual([0, 8, 16]);
    const ts = doseTimes(24);
    near(conc(4, ts), 1, 1e-12); near(conc(7.99, ts), 0.501, 0.0005); near(conc(8, ts), 2.5, 1e-12); near(conc(24, ts), 0.65625, 1e-12);
    near(kill(3, 1), 1.2, 1e-12); near(kill(1, 1), 0.8, 1e-12); near(kill(2, 1), 1.0667, 1e-4); near(kill(2, 16), 0.1778, 1e-4);
    has(3, '0.65625'); has(3, '[1.0667, 0.1778]');
  });
  it('a day of three doses', () => {
    const times = doseTimes(24), ts = Array.from({ length: 2401 }, (_, i) => i * 0.01), cs = ts.map(t => conc(t, times));
    near(Math.max(...cs), 2.625, 1e-9);
    const above = (lvl: number) => cs.slice(0, -1).filter(c => c > lvl).length * 0.01;
    near(above(1), 14.86, 0.005); expect(above(16)).toBe(0);
    near(4 + 4 * Math.log2(2.5) + 4 * Math.log2(2.625), 14.857, 0.001);
    has(3, '2.625 mg/L'); has(3, '14.86 h');
    // the lesson's dose of 8 never drops below 2 mg/L, so it is above MIC 1 all day
    expect(Math.min(...ts.slice(0, -1).map(t => conc(t, times, 8)))).toBeGreaterThan(1.99);
  });
});

describe('step 5: stiffness', () => {
  it('the test problem', () => {
    near(0.002 * 3600, 7.2, 1e-9); near(1 - 1000 * 0.0022, -1.2, 1e-12);
    let a = 1, b = 1; for (let i = 0; i < 200; i++) { a += 0.0018 * (-1000 * a); b += 0.0022 * (-1000 * b); }
    near(a / 4.15e-20, 1, 0.002); near(b / 6.86e15, 1, 0.001); has(4, '4.15e-20'); has(4, '6.86e+15');
  });
  it('the drip model', () => {
    const r = fullRates(Y0); near(r[0], 799198, 1); near(r[1], 700.3, 0.05); near(r[2], 2000, 1e-9);
    const e = eulerRun(0.0019)!; near(e[0], 1409.6, 0.1); rel(e[1], 2.0127e8, 1e-4); near(e[2], 2, 1e-9);
    expect(eulerRun(0.0021)).toBeNull();
    near(largestStableStep(), 0.002, 1e-6);
    const edge = eulerRun(0.002)!; rel(edge[0], 2.44e7, 0.01);
    has(4, '[1409.6, 2.0127e8, 2.0]'); has(4, '**24 million**');
  });
});

describe('step 6: the implicit solver', () => {
  it('linear step and the test', () => {
    near(6 / (1 + 4 * 0.5), 2, 1e-12);
    let y = 1; for (let i = 0; i < 200; i++) y = y / (1 + 1000 * 1); expect(y).toBe(0);
  });
  it('Jacobian and one backward Euler step', () => {
    const J = jacobian(fullRates, Y0); near(J[2][2], -1000, 1e-6); near(J[2][0], 0, 1e-12); near(J[0][0], 0.798, 0.001);
    const z = backwardEulerStep(Y0, 1); rel(z[0], 789300, 1e-5); near(z[1], 2092.9, 0.1); near(z[2], 2000 / 1001, 1e-9);
    has(5, '[789300, 2092.9, 1.998]');
  });
  it('stable at dt = 1 but wrong; matched accuracy', () => {
    const big = implicitRun(1); near(big[0], 1198, 1); rel(big[1], 6.74e8, 0.001);
    // REF from SciPy Radau (rtol 1e-10), cross-checked with small-step RK4
    let y = Y0.slice(); const f: F = (_t, v) => fullRates(v); for (let i = 0; i < 48000; i++) y = rk4(f, 0, y, 0.0005);
    rel(y[0], REF.radau24[0], 1e-5); rel(y[1], REF.radau24[1], 1e-5);
    expect(big[1] / REF.radau24[1]).toBeGreaterThan(3);
    const err = (v: Vec) => Math.max(Math.abs(v[0] - REF.radau24[0]) / REF.radau24[0], Math.abs(v[1] - REF.radau24[1]) / REF.radau24[1]);
    near(100 * err(eulerRun(0.0019)!), 0.39, 0.005); expect(Math.round(24 / 0.0019)).toBe(12632);
    near(100 * err(implicitRun(0.0016)), 0.36, 0.005); expect(Math.round(24 / 0.0016)).toBe(15000);
    near(100 * err(implicitRun(0.04)), 9.4, 0.05); expect(Math.round(24 / 0.04)).toBe(600);
    has(5, '12,632 steps, 0.39%'); has(5, '15,000 steps, 0.36%'); has(5, '600 steps, 9.4%');
  }, 30000);
  it('the two solvers agree at a tiny step', () => {
    const a = eulerRun(1e-6, 0.1)!, b = implicitRun(1e-6, 0.1);
    const d = Math.max(...a.map((v, i) => Math.abs(v - b[i]) / Math.abs(b[i])));
    near(d, 4.7e-7, 0.05e-7); expect(d).toBeLessThan(1e-6);
    const a5 = eulerRun(1e-5, 0.1)!, b5 = implicitRun(1e-5, 0.1);
    near(Math.max(...a5.map((v, i) => Math.abs(v - b5[i]) / Math.abs(b5[i]))), 4.7e-6, 0.05e-6);
    has(5, '4.7e-07'); has(5, '4.7e-6');
  }, 30000);
});

describe('step 7: predator and prey', () => {
  it('rates, fixed points and V', () => {
    expect(lv()(0, [30, 6])).toEqual([12, 4.5]);
    lv()(0, [20, 10]).forEach(v => near(v, 0, 1e-12)); lv(100)(0, [20, 8]).forEach(v => near(v, 0, 1e-12));
    near(V(20, 10), -4.296, 0.0005); near(V(30, 6), -4.044, 0.0005);
  });
  it('runs and drift', () => {
    const p = runLV(rk4, 0.01, 20); expect(p.length).toBe(2001);
    near(p[2000][0], 15.71, 0.005); near(p[2000][1], 4.82, 0.005);
    near(Math.min(...p.map(s => s[0])), 10.5, 0.05); near(Math.max(...p.map(s => s[0])), 34.0, 0.1);
    near(Math.min(...p.map(s => s[1])), 4.5, 0.05); near(Math.max(...p.map(s => s[1])), 18.9, 0.05);
    const V0 = V(30, 6), drift = (q: Vec[]) => Math.max(...q.map(s => Math.abs(V(s[0], s[1]) - V0)));
    near(drift(runLV(eulerStep, 0.01, 20)), 0.0883, 0.0001); rel(drift(p), 1.9e-10, 0.03);
    near(drift(runLV(eulerStep, 0.05, 20)), 0.875, 0.001); rel(drift(runLV(rk4, 0.05, 20)), 1.3e-7, 0.03);
    const sp = runLV(rk4, 0.01, 100, 100); near(sp[sp.length - 1][0], 20, 0.005); near(sp[sp.length - 1][1], 8, 0.005);
    const q = runLV(rk4, 0.001, 8); let best = 1, at = 0;
    q.forEach((s, i) => { const d = Math.hypot(s[0] - 30, s[1] - 6); if (i > 1000 && d < best) { best = d; at = i * 0.001; } });
    near(at, 5.31, 0.005);
    has(6, '0.0883'); has(6, '1.9e-10'); has(6, '[20.00, 8.00]'); has(6, '5.31');
  });
});

describe('numbers added when the cards were rewritten (goal and how)', () => {
  it('step 2 to 5: paper numbers, toy checks and the drip model', () => {
    near(Math.exp(8), 2981, 0.5); has(1, '2,981');
    // time_above on a toy series: samples 3, 3, 0 (last left out) above 1, gaps of 0.5 h
    const ts = [0, 0.5, 1, 1.5], cs = [3, 3, 0, 0];
    expect(cs.slice(0, -1).filter(c => c > 1).length * (ts[1] - ts[0])).toBe(1); has(3, 'is **1.0**: two gaps');
    near(4 * Math.log2(2.5), 5.29, 0.005); near(4 * Math.log2(2.625), 5.57, 0.005); has(3, '(5.29 h)'); has(3, '(5.57 h)');
    expect(doseTimes(720).length).toBe(90); has(3, '**90** doses');
    near(0.8 ** 200, 4.15e-20, 0.005e-20); near(1 - 1000 * 0.0018, -0.8, 1e-12);
    // euler_run(0.0021): the drug goes 0, 4.2, -0.42
    let c = 0; c += 0.0021 * (2000 - 1000 * c); near(c, 4.2, 1e-12); c += 0.0021 * (2000 - 1000 * c); near(c, -0.42, 1e-12); has(4, '**−0.42**');
    let n = 0, gap = 0.004; while (gap > 1e-6) { gap /= 2; n++; } expect(n).toBe(12); has(4, '**12** halvings');
  });
  it('step 6 to 8: implicit drug level, Euler step, plans and final numbers', () => {
    near(2000 / 1001, 1.998, 0.0005); has(5, '2,000 ÷ 1,001 = 1.998');
    expect(Math.round(0.1 / 1e-6)).toBe(100000);
    near(eulerStep((_t, y) => [-y[0]], 0, [1], 0.1)[0], 0.9, 1e-12); has(6, '**[0.9]**');
    near(V(20, 10), -4.30, 0.005);
    expect(DE * 20 - GA * Math.log10(20) + BE * 10 - AL * Math.log10(10)).toBeCloseTo(-0.45, 2); has(6, 'about −0.45');
    expect(mono(24)[0]).toEqual([0, 8, 16]); expect(mono(24)[2]).toEqual([]);
    const end = [1, 2, 1], tot = end.reduce((a, b) => a + b, 0); expect(tot).toBe(4); expect((end[1] + end[2]) / tot).toBe(0.75); has(7, '**4.0** and **0.75**');
  });
});

describe('step 8 to 10: schedules, map and viewer', () => {
  const res: Record<string, { end: Vec; rows: Vec[] }> = {};
  const plans: [string, Plan][] = [['monotherapy', mono], ['cycle 1 day', cyc(24)], ['cycle 3 days', cyc(72)], ['cycle 7 days', cyc(168)], ['combination', combo]];
  it('the plans', () => {
    const c = cyc(24)(72); expect(c[0]).toEqual([0, 8, 16, 48, 56, 64]); expect(c[2]).toEqual([24, 32, 40]);
    expect(combo(24)[1]).toBe(1);
  });
  it('the 30-day table', () => {
    for (const [n, p] of plans) res[n] = runSchedule(p, 0.1, 1e-6, 30, 0.1, n === 'monotherapy');
    const tot = (n: string) => res[n].end.reduce((a, b) => a + b, 0);
    rel(tot('monotherapy'), 8.77e8, 0.001); rel(tot('cycle 1 day'), 1.53e8, 0.003); rel(tot('cycle 3 days'), 8.77e8, 0.001);
    rel(tot('cycle 7 days'), 8.76e8, 0.001); near(tot('combination'), 0.764, 0.002);
    for (const [n] of plans) { const e = res[n].end; expect(((e[1] + e[2]) / tot(n)) * 100).toBeGreaterThan(99.995); }
    const m = res.monotherapy.end; near(m[0], 1373, 1); rel(m[1], 8.767e8, 1e-4); near(m[2], 1344, 1);
    expect(res.monotherapy.rows.length).toBe(7201);
    has(7, '[1373, 8.767e8, 1344]'); has(7, '**0.764**'); has(7, '1.53e+08');
    const fine = runSchedule(combo, 0.1, 1e-6, 30, 0.05).end.reduce((a, b) => a + b, 0); near(fine, 1.2, 0.01);
    const k0 = MIC_A.map((mm, i) => kill(2, mm) + kill(0, MIC_B[i])); near(k0[0], 1.0667, 1e-4); near(k0[1], 0.1778, 1e-4);
  }, 30000);
  it('the viewer frames, from the monotherapy run', () => {
    expect(colonyDots(1e9, 0.03)).toEqual([2000, 60]);
    const frame = (h: number) => { const r = res.monotherapy.rows[h * 10], t = r[0] + r[1] + r[2]; return { t, f: (r[1] + r[2]) / t, d: colonyDots(t, (r[1] + r[2]) / t) }; };
    expect(frame(0).d).toEqual([200, 0]); expect(frame(6).d).toEqual([101, 1]); expect(frame(12).d).toEqual([63, 14]);
    expect(frame(18).d).toEqual([339, 316]); expect(frame(24).d).toEqual([1551, 1549]);
    expect(frame(24).t.toExponential(2)).toBe('7.76e+8'); expect((100 * frame(24).f).toFixed(1)).toBe('99.9');
    near(conc(24, doseTimes(720)), 2.65625, 1e-12);
    has(9, '(1551, 1549)'); has(9, '7.76e+08'); has(9, '2.66 mg/L');
  });
  it('the sensitivity map (pinned from the Python run, two squares recomputed)', () => {
    expect(REF.map.cycle1 + REF.map.combination).toBe(25);
    has(8, '**6** squares'); has(8, 'other **19**'); has(10, '**19** of 25'); has(10, 'daily cycling in **6**');
    const tot = (p: Plan, c: number, m: number) => runSchedule(p, c, m).end.reduce((a, b) => a + b, 0);
    expect(tot(cyc(24), 0.05, 1e-7)).toBeLessThan(tot(combo, 0.05, 1e-7));
    expect(tot(combo, 0.05, 1e-6)).toBeLessThan(tot(cyc(24), 0.05, 1e-6));
  }, 30000);
});

// ---- the one-week main path
const G = GUIDES_V3.n3p4;
const MAIN = [1, 2, 3, 4, 5, 6, 8, 10];
const PAGE: Record<number, number> = Object.fromEntries(MAIN.map((g, i) => [g, i + 1]));
const EXTRA_NAME: Record<number, string> = { 7: 'predator and prey', 9: 'sensitivity map', 11: 'full write-up' };
const COMMIT: Record<number, string> = Object.fromEntries(Array.from({ length: 11 }, (_, i) => i + 1).map(n => [n, PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `]));
const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' ? undefined : v));

describe('n3p4: the one-week main path', () => {
  it('pages: guide steps 1 to 6, 8 and 10 show as 1 to 8', () => {
    expect(PAGE).toEqual({ 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 8: 7, 10: 8 });
  });
  it('guide steps 7, 9 and 11 are extras; the rest are not', () => {
    G.steps.forEach((st, i) => expect(!!st.extra, `step ${i + 1}`).toBe(!!EXTRA_NAME[i + 1]));
    expect(G.steps.filter(s => !s.extra).length).toBe(8);
  });
  it('main path: 2 to 9 cards a step, last card Git, 61 cards in all (about ten hours)', () => {
    let total = 0;
    for (const n of MAIN) {
      const t = TASKS[n - 1];
      expect(t.length, `step ${n}`).toBeGreaterThanOrEqual(2);
      expect(t.length, `step ${n}`).toBeLessThanOrEqual(9);
      expect(t[t.length - 1].task).toMatch(/^Save your work to Git/);
      total += t.length;
    }
    expect(total).toBe(7 + 4 + 9 + 8 + 7 + 8 + 9 + 9); expect(total).toBe(61);
    expect(total).toBeGreaterThanOrEqual(50); expect(total).toBeLessThanOrEqual(75);
  });
  it('commit messages: "Step N" with the page number on the main path, "Go further, <name>" on extras', () => {
    TASKS.forEach((t, i) => expect(t[t.length - 1].pattern, `guide step ${i + 1}`).toContain(COMMIT[i + 1]));
    expect(TASKS[7].at(-1)!.pattern).toContain('"Step 7: ');
    expect(TASKS[9].at(-1)!.pattern).toContain('"Step 8: ');
    expect(TASKS[6].at(-1)!.pattern).toContain('"Go further, predator and prey: ');
    expect(TASKS[10].at(-1)!.pattern).toContain('"Go further, full write-up: ');
  });
  it('every learner-visible "step N" of this project is a page number; extras are called by name', () => {
    // References to other projects ("Project 1, Nobody Is Flying It, step 10") use their own page numbers and are left out here.
    const other = /Project \d+, [^,`'"]+, (steps? [\d and]+|Go further: [a-z ]+)/g;
    for (const [i, st] of G.steps.entries()) {
      const text = (strip(st.tasks) + strip({ ...st, tasks: undefined })).replace(other, '');
      for (const m of text.matchAll(/[Ss]teps? (\d+)/g)) expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(8);
      expect(text, `guide step ${i + 1}`).not.toMatch(/[Ss]tep (9|10|11)\b/);
    }
    // Pages that used to be guide numbers: the schedules (guide 8) are step 7, the viewer (guide 10) is step 8.
    has(0, 'step 8 uses the same size'); has(3, 'schedules in step 7'); has(7, 'the viewer in step 8');
    has(7, 'Go further: sensitivity map numbers the plans');
  });
  it('the main path never leans on an extra: no predator-prey or sensitivity names', () => {
    for (const n of MAIN) {
      const text = strip(TASKS[n - 1]) + strip({ ...G.steps[n - 1], tasks: undefined, lessons: undefined });
      expect(text, `step ${n}`).not.toMatch(/lotka_volterra|run_lv|\beuler_step|\{\{conserved|winner_map|RATES|COSTS|python -m src\.sensitivity|python -m src\.growth|phase\.png|sensitivity\.png/);
    }
  });
  it('extras that repeat main-path work say so first', () => {
    expect(TASKS[10][0].goal).toMatch(/^You already have a one-screen summary at the top of your README from step 8/);
    expect(TASKS[10][1].goal).toMatch(/^You already have the schedule table/);
    expect(G.steps[10].why).toMatch(/^You already have a one-screen summary from step 8/);
    // the not-clinical-advice card moved to the main path (page 8); the extra no longer repeats it
    expect(strip(TASKS[10])).not.toMatch(/not clinical advice/);
    has(9, '**not clinical advice**');
  });
  it('test counts: 2, then 3, then 4 passed on the main path; the extras add no tests', () => {
    has(2, '**2 passed, 2 deselected**'); has(4, '**1 failed, 3 passed**'); has(5, '**4 passed**');
    expect(G.steps[5].see).toContain('**4 passed**');
    expect(2 + 1 + 1).toBe(4);
    for (const n of [7, 9, 11]) expect(strip(TASKS[n - 1]) + (G.steps[n - 1].see ?? '')).not.toMatch(/\d+ passed/);
  });
  it('no unfinished placeholders', () => {
    expect(JSON.stringify(TASKS) + JSON.stringify(G)).not.toMatch(/UNVERIFIED|_CHECK|TODO/);
  });
});

describe('page 8 (guide step 10): the finish, combination clears the dish', () => {
  it('the viewer frames for combination, against drug A alone', () => {
    const combo30 = runSchedule(combo, 0.1, 1e-6, 30, 0.1, true), mono30 = runSchedule(mono, 0.1, 1e-6, 30, 0.1, true);
    const frame = (rows: Vec[], h: number) => { const r = rows[h * 10], t = r[0] + r[1] + r[2]; return { t, f: (r[1] + r[2]) / t, d: colonyDots(t, (r[1] + r[2]) / t) }; };
    expect(frame(combo30.rows, 0).d).toEqual([200, 0]); expect(frame(combo30.rows, 6).d[0]).toBe(16); expect(frame(combo30.rows, 12).d[0]).toBe(1);
    for (let h = 13; h <= 16; h++) expect(frame(combo30.rows, h).d[0], `hour ${h}`).toBe(1);
    for (let h = 17; h <= 72; h++) { expect(frame(combo30.rows, h).d[0], `hour ${h}`).toBe(0); expect(frame(combo30.rows, h).t).toBeLessThan(2.5e5); }
    expect(frame(combo30.rows, 24).t.toExponential(2)).toBe('4.76e+4'); expect(frame(combo30.rows, 72).t.toExponential(2)).toBe('2.03e+4');
    near(combo30.end.reduce((a, b) => a + b, 0), 0.764, 0.002);
    expect(frame(mono30.rows, 24).t.toExponential(2)).toBe('7.76e+8'); expect((100 * frame(mono30.rows, 24).f).toFixed(1)).toBe('99.9');
    near(conc(0, doseTimes(720), 1) * 2, 2, 1e-12); expect(5e5).toBe(500000);
    for (const s of ['from hour **17**', '**16** dots', 'just **1**', '**2.00 mg/L**', '**2.03e+04**', '**0.764**', '**7.76e+08**', '**99.9%**', '**4.76e+04**', '**200** blue dots']) has(9, s);
    expect(G.steps[9].see).toContain('7.76e+08'); expect(G.steps[9].see).toContain('hour 17'); expect(G.steps[9].see).toContain('16 by hour 6');
  }, 30000);
  it('the short write-up quotes the checked numbers', () => {
    const ex = logisticExact(0.8, 1e9, 1e6, 10), fine = simulate([0.8], 1e9, [1e6], 0, null, 10, 1e-4);
    near(Math.abs(fine.end[0] - ex) / ex / 5e-15, 1, 0.5);
    near(2 / 1000, 0.002, 1e-15); near(1.0 / 0.002, 500, 1e-9);
    for (const s of ['**5e-15**', '**0.002 h**', 'dt = **1.0**', '**4.7e-7**', '**8.77e+08**', '**1.53e+08**', 'about **0.764**', '**100%**']) has(9, s);
  }, 30000);
  it('the done list and the spec promise only what the main path delivers', () => {
    expect(G.done!.at(-1)).toMatch(/^Go further \(optional\)/);
    expect(G.done!.join(' ')).not.toMatch(/^The sensitivity map/m);
    const p = PROJECTS_V3.find(x => x.id === 'n3p4')!;
    expect(p.time).toBe('1 week, about 10 h'); expect(p.time).toMatch(/week/);
    for (const line of [...p.validation, ...p.milestones]) if (/sensitivity|map|ranges/i.test(line)) expect(line).toMatch(/^Go further/);
    expect(p.validation.join(' ')).not.toMatch(/100x faster/);
    expect(p.extensions[0]).toMatch(/^Go further/);
    expect(p.problem).toMatch(/Go further \(optional\): a predator and prey side lab, the sensitivity/);
    for (const s of ['14.86 h', '0.002 h', '7.76e+08', '99.9%', 'hour 17']) expect(p.milestones.join(' ')).toContain(s);
    for (const s of ['1e-6', '5e-15', '6.86e+15', '4.7e-7', '500 times']) expect(p.validation.join(' ')).toContain(s);
  });
});
