/**
 * Numbers in the n3p3 (Cholera) build task cards, src/content/v3/tasks/n3p3.ts.
 * Deterministic numbers (R0, thresholds, RK4 runs, the network, final sizes, colours) are recomputed here with the same
 * method as the Python reference (RK4, dt = 0.1 day). Numbers from NumPy's random generator or SciPy's optimiser come from
 * the Python reference run (numpy 2.5.3, scipy 1.18.1) and are pinned in REF; the tests check the cards quote them.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n3p3';
import { GUIDES_V3 } from '../src/content/v3/index';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(tol);
const stepText = (i: number) => JSON.stringify(TASKS[i]);
const has = (i: number, s: string) => expect(stepText(i), `step ${i + 1} should quote ${s}`).toContain(s);

type P = { bI: number; bW: number; g: number; xi: number; d: number };
const TEST: P = { bI: 0.25, bW: 0.5, g: 0.25, xi: 0.1, d: 0.2 };
const r0 = (p: P) => p.bI / p.g + (p.bW * p.xi) / (p.g * p.d);
const deriv = (y: number[], p: P) => { const [S, I, W] = y, n = p.bI * S * I + p.bW * S * W; return [-n, n - p.g * I, p.xi * I - p.d * W, p.g * I]; };
function rk4(f: (y: number[]) => number[], y: number[], dt: number) {
  const add = (a: number[], k: number, b: number[]) => a.map((v, i) => v + k * b[i]);
  const k1 = f(y), k2 = f(add(y, dt / 2, k1)), k3 = f(add(y, dt / 2, k2)), k4 = f(add(y, dt, k3));
  return y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
function simulate(p: P, days: number, i0 = 1e-4, y0?: number[]) {
  let y = y0 ?? [1 - i0, i0, 0, 0]; const out = [y];
  for (let d = 0; d < days; d++) { for (let k = 0; k < 10; k++) y = rk4(v => deriv(v, p), y, 0.1); out.push(y); }
  return out;
}
const BASE = { bI: 0.1, g: 0.25, xi: 0.1, d: 0.2 };
const growth = (bW: number) => { const o = simulate({ ...BASE, bW }, 200, 1e-6); return Math.log(o[200][1] / o[100][1]) / 100; };

const PIPES: [number, number][] = [[0, 3], [1, 4], [2, 4], [3, 6], [4, 7], [4, 5], [5, 8], [6, 7], [7, 8]];
function downstream(src: number) {
  const seen = new Set<number>(), todo = [src];
  while (todo.length) { const a = todo.pop()!; for (const [u, v] of PIPES) if (u === a && !seen.has(v)) { seen.add(v); todo.push(v); } }
  return [...seen].sort((a, b) => a - b);
}
/** Network state flattened: [S0..8, I0..8, W0..8, R0..8]. */
function netSim(p: P, k: number, days: number, start: number, i0: number, w0?: number[]) {
  const f = (y: number[]) => {
    const dy = new Array(36).fill(0);
    for (let j = 0; j < 9; j++) {
      const S = y[j], I = y[9 + j], W = y[18 + j], n = p.bI * S * I + p.bW * S * W;
      dy[j] = -n; dy[9 + j] = n - p.g * I; dy[18 + j] = p.xi * I - p.d * W; dy[27 + j] = p.g * I;
    }
    for (const [a, b] of PIPES) { const fl = k * y[18 + a]; dy[18 + a] -= fl; dy[18 + b] += fl; }
    return dy;
  };
  let y = new Array(36).fill(0); for (let j = 0; j < 9; j++) y[j] = 1; y[start] -= i0; y[9 + start] = i0;
  if (w0) w0.forEach((w, j) => { y[18 + j] = w; });
  const hist = [y];
  for (let d = 0; d < days; d++) { for (let s = 0; s < 10; s++) y = rk4(f, y, 0.1); hist.push(y); }
  return hist;
}
const colour = (W: number) => Math.min(1, Math.max(0, (Math.log10(Math.max(W, 1e-12)) + 4) / 4));
const casesYear = (p: P, vac = 0) => { const y = simulate(p, 365, 1e-4, [1 - vac - 1e-4, 1e-4, 0, vac]); return (1 - vac - y[365][0]) * 10000; };
const split = (s: number, g = 0.25, d = 0.2): P => ({ bI: 2 * (1 - s) * g, bW: (2 * s * g * d) / 0.1, g, xi: 0.1, d });

/** From the Python reference run (see the file header). */
const REF = {
  first12: '1, 0, 0, 0, 0, 0, 0, 0, 2, 3, 1, 1', total: '7,866', peak: '276',
  rates: ['0.232', '0.796', '0.319'], R0fit: '1.974', fitErr: '9.00', heldErr: '4.15', trueErr: ['9.20', '4.21'], se: '0.17, 0.81, 0.46',
  profileRange: ['8.96', '9.58'], refitHalf: ['0.252', '0.194', '9.03'], corr: ['−0.993', '−0.988', '+0.999'],
  unc: ['780 to 8,660', '3,780 to 4,430', '400 to 2,900'],
  policies: ['4,614 ± 202', '178 ± 34', '125 ± 22', '4,213 ± 238'], dynamic: '736',
};

describe('n3p3 tasks: structure', () => {
  it('one list per guide step, 11 steps', () => { expect(TASKS.length).toBe(GUIDES_V3.n3p3.steps.length); expect(TASKS.length).toBe(11); });
  it('every step ends with the Git save task', () => TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.')));
  it('names stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['PIPES', 'downstream(', 'position(', 'build_town', 'r0(', 'deriv(', 'rk4_step', 'simulate(', 'simulate_sir', 'reduces_to_sir',
      'threshold_beta_W', 'growth_rate', 'scan(', 'first_growing', 'network_deriv', 'simulate_network', 'conservation_error', 'onset_days',
      'daily_cases', 'make_synthetic', 'load_cases', 'fit(', 'split_params', 'refit_at_share', 'profile(', 'all_actions', 'with_uncertainty',
      'simulate_town', 'score_policies', 'colour_position', 'play_town', 'tests/test_siwr.py', 'data/outbreak.csv']) expect(all).toContain(n);
    for (const c of ['python -m src.main', 'python -m pytest -q tests/test_siwr.py', 'python -m src.phase', 'python -m src.network', 'python -m src.fit',
      'python -m src.ident', 'python -m src.intervene', 'python -m src.viewer']) expect(all).toContain(c);
  });
  it('step 2 says ImportError, since step 1 made siwr.py', () => { has(1, "ImportError: cannot import name 'r0' from 'src.siwr'"); has(1, '**1 error**'); });
  it('test counts include the conservation test added in step 5', () => { has(2, '**3 passed**'); has(4, '**4 passed**'); });
  it('the threshold step uses beta_I = 0.1', () => { has(3, 'beta_I=0.1'); has(3, '**beta_I = 0.1**'); });
});

describe('steps 1 to 3: town, R0, model', () => {
  it('pipes and positions', () => {
    expect(downstream(1)).toEqual([4, 5, 7, 8]); expect(downstream(8)).toEqual([]); has(0, '**[4, 5, 7, 8] []**');
    const pos = (n: number) => [(n % 3) * 400, -Math.floor(n / 3) * 400, (2 - Math.floor(n / 3)) * 40];
    expect(pos(4)).toEqual([400, -400, 40]); expect(pos(8)).toEqual([800, -800, 0]); has(0, '(400.0, -400.0, 40.0)');
    expect(PIPES.length).toBe(9); has(0, '**54** houses');
  });
  it('R0 and its routes', () => {
    near(r0(TEST), 2, 1e-12); near(0.5 * 0.1 / 0.25, 0.2, 1e-12); has(1, 'R0 = **2.0**');
    near(0.25 / 0.25 + 0.5 * 0.1 / 0.25 * 0.2, 1.04, 1e-12); has(2, '**It prints 1.04**');
    near(0.25 / 0.25 + 0.5 * 0.1 / 0.25, 1.2, 1e-12); has(1, '**You got 1.2 for R0**');
    near(r0({ bI: 0, bW: 0.2, g: 0.25, xi: 0.1, d: 0.2 }), 0.4, 1e-12); has(1, 'R0 = 0.4');
  });
  it('the derivative and the run', () => {
    const d = deriv([0.9, 0.02, 0.01, 0.07], TEST);
    [-0.009, 0.004, 0, 0.005].forEach((v, i) => near(d[i], v, 1e-15));
    const o = simulate(TEST, 60);
    expect(o.length).toBe(61); near(o[1][1], 0.000102, 1e-6); near(o[60][1], 0.0985, 5e-5); has(2, '**0.0985**');
    const down = simulate({ bI: 0, bW: 0.2, g: 0.25, xi: 0.1, d: 0.2 }, 60);
    expect(Math.max(...down.map(y => y[1]))).toBeLessThanOrEqual(1e-4 * 1.001);
  });
  it('SIR reduction gap is exactly 0', () => {
    const a = simulate({ bI: 0.5, bW: 0, g: 0.25, xi: 0, d: 0.2 }, 120);
    const sir = (y: number[]) => { const n = 0.5 * y[0] * y[1]; return [-n, n - 0.25 * y[1], 0.25 * y[1]]; };
    let y = [1 - 1e-4, 1e-4, 0]; let gap = 0;
    for (let d = 1; d <= 120; d++) { for (let k = 0; k < 10; k++) y = rk4(sir, y, 0.1); gap = Math.max(gap, Math.abs(y[0] - a[d][0]), Math.abs(y[1] - a[d][1]), Math.abs(y[2] - a[d][3])); }
    expect(gap).toBe(0); has(2, '**0.0** exactly');
  });
});

describe('step 4: the threshold', () => {
  it('algebra', () => { near((1 - 0.1 / 0.25) * 0.25 * 0.2 / 0.1, 0.3, 1e-12); has(3, 'is **0.3**'); });
  it('growth rates and the early dip', () => {
    near(growth(0.35), 0.0137, 5e-5); near(growth(0.29), -0.0029, 5e-5); near(growth(0.3), -0.000003, 1e-6);
    const o = simulate({ ...BASE, bW: 0.35 }, 30, 1e-6); const I = o.map(y => y[1]);
    expect(I.indexOf(Math.min(...I))).toBe(8); has(3, '**day 8**');
  });
  it('scan at 0.01: first growing 0.31, crossing 0.30001', () => {
    const xs = Array.from({ length: 21 }, (_, i) => 0.2 + 0.01 * i), ys = xs.map(growth);
    const k = ys.findIndex(v => v > 0); near(xs[k], 0.31, 1e-12);
    const cross = xs[k - 1] - ys[k - 1] * (xs[k] - xs[k - 1]) / (ys[k] - ys[k - 1]);
    near(cross, 0.30001, 5e-6); near(100 * Math.abs(cross - 0.3) / 0.3, 0.0038, 3e-4);
    near(100 * 0.01 / 0.3, 3.3, 0.04); near(100 * 0.005 / 0.3, 1.67, 0.01); near(100 * 0.001 / 0.3, 0.33, 0.01);
    has(3, '**0.30001**'); has(3, '**0.0038%**');
  });
});

describe('step 5: the network', () => {
  it('conservation', () => {
    const w0 = [1, 0, 0.5, 0, 0, 0, 0, 0, 0];
    const h = netSim({ bI: 0, bW: 0, g: 0.25, xi: 0, d: 0 }, 0.3, 50, 1, 0, w0);
    const tot = h.map(y => y.slice(18, 27).reduce((a, b) => a + b, 0));
    expect(Math.max(...tot.map(t => Math.abs(t - 1.5)))).toBeLessThan(1e-13);
    near(h[50][26], 1.4998, 1e-4); has(4, '**1.4998**');
  });
  it('onsets, and the W colours used in step 10', () => {
    const h = netSim(TEST, 0.02, 160, 1, 1e-4);
    const on = Array.from({ length: 9 }, (_, j) => { const d = h.findIndex(y => y[9 + j] > 0.01); return d < 0 ? null : d; });
    expect(on).toEqual([null, 36, null, null, 48, 58, null, 58, 65]); has(4, '[None, 36, None, None, 48, 58, None, 58, 65]');
    const first = (j: number) => h.findIndex(y => y[18 + j] > 1e-3);
    expect([first(1), first(4), first(8)]).toEqual([29, 40, 57]);
    let max = 0, at = [0, 0]; h.forEach((y, d) => y.slice(18, 27).forEach((w, j) => { if (w > max) { max = w; at = [d, j]; } }));
    near(max, 0.063, 5e-4); expect(at).toEqual([92, 8]); near(colour(max), 0.70, 0.005);
    const c40 = h[40].slice(18, 27).map(colour); [0, 0.42, 0, 0, 0.26, 0.05, 0, 0.05, 0].forEach((v, j) => near(c40[j], v, 0.006));
    near(colour(0.01), 0.5, 1e-12); expect(colour(0)).toBe(0);
    has(9, '**0.70**'); has(9, 'Day 29'); has(9, 'Day 40'); has(9, 'Day 57');
  });
});

describe('steps 6 to 8: fit, identifiability, interventions', () => {
  it('daily cases from the true model', () => {
    const o = simulate(TEST, 120); const daily = o.slice(1).map((y, i) => (o[i][0] - y[0]) * 10000);
    expect(daily.length).toBe(120); expect(daily.indexOf(Math.max(...daily)) + 1).toBe(58);
    near(Math.max(...daily), 262, 0.5); near(daily.reduce((a, b) => a + b, 0), 7956, 1); has(5, '**7,956**');
  });
  it('reference fit numbers are quoted', () => {
    has(5, REF.first12); has(5, REF.total); has(5, REF.peak); REF.rates.forEach(r => has(5, r)); has(5, REF.R0fit);
    has(5, REF.fitErr); has(5, REF.heldErr); REF.trueErr.forEach(e => has(5, e)); has(5, REF.se);
    near(0.232 / 0.319 + 0.796 * 0.5 / 0.319, 1.974, 0.003);
    REF.profileRange.forEach(e => has(6, e)); REF.refitHalf.forEach(e => has(6, e)); REF.corr.forEach(c => has(6, c));
  });
  it('split_params gives back the test town', () => { const p = split(0.5); near(p.bI, 0.25, 1e-12); near(p.bW, 0.5, 1e-12); near(r0(split(0.8)), 2, 1e-12); });
  it('interventions on the test town', () => {
    near(casesYear(TEST), 7968, 1); near(casesYear(TEST, 0.3), 3579, 1);
    near(casesYear({ ...TEST, d: 0.6 }), 4546, 1); near(casesYear({ ...TEST, xi: 0.06 }), 6421, 1);
    const at = (s: number) => { const p = split(s); return { c: casesYear({ ...p, d: p.d * 3 }), v: casesYear(p, 0.3), s: casesYear({ ...p, xi: 0.06 }) }; };
    const a3 = at(0.3), a8 = at(0.8);
    near(a3.c, 6421, 1); near(a3.s, 7168, 1); near(a8.c, 15, 1); near(a8.s, 4781, 1);
    let lo = 0.3, hi = 0.8; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2, r = at(m); if (r.c > r.v) lo = m; else hi = m; }
    near((lo + hi) / 2, 0.57, 0.005);
    for (const n of ['**7,968**', '**3,579**', '**4,546**', '**6,421**', '**7,168**', '**15**', '**4,781**', '**0.57**']) expect(stepText(7)).toContain(n);
    REF.unc.forEach(u => has(7, u));
  });
});

describe('step 9: chlorine policies', () => {
  it('people downstream and the day-0 upstream choice', () => {
    const POP = [400, 400, 400, 800, 1200, 800, 1000, 2000, 3000];
    const down = Array.from({ length: 9 }, (_, j) => downstream(j).reduce((s, k) => s + POP[k], 0));
    expect(down).toEqual([6800, 7000, 7000, 6000, 5800, 3000, 5000, 3000, 0]); has(8, '[6800, 7000, 7000, 6000, 5800, 3000, 5000, 3000, 0]');
    const top2 = down.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 2).map(x => x[1]);
    expect(top2).toEqual([1, 2]); has(8, '**[1, 2]**');
    expect(0.1 * (0.2 + 2.0 + 2 * 0.02)).toBeLessThan(1);
  });
  it('reference policy scores are quoted, and the card does not claim upstream wins', () => {
    REF.policies.forEach(p => has(8, p)); has(8, REF.dynamic); has(8, 'it does **not**');
  });
});
