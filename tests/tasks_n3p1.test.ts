/**
 * Numbers in the n3p1 (Voyager) build task cards, src/content/v3/tasks/n3p1.ts.
 * Closed-form and small numerics are recomputed here; numbers from long simulations (adaptive run, drift, flyby,
 * launch grid, mission) come from the Python reference run (numpy 2.5) and are pinned in REF, and the tests check
 * the cards quote them.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n3p1';
import { GUIDES_V3 } from '../src/content/v3/index';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);
const stepText = (i: number) => JSON.stringify(TASKS[i]);
const has = (i: number, s: string) => expect(stepText(i), `step ${i + 1} should quote ${s}`).toContain(s);

type F = (t: number, y: number[]) => number[];
const axpy = (y: number[], h: number, k: number[]) => y.map((v, i) => v + h * k[i]);
const eulerStep = (f: F, t: number, y: number[], dt: number) => axpy(y, dt, f(t, y));
const midStep = (f: F, t: number, y: number[], dt: number) => axpy(y, dt, f(t + dt / 2, axpy(y, dt / 2, f(t, y))));
function rk4Step(f: F, t: number, y: number[], dt: number) {
  const k1 = f(t, y), k2 = f(t + dt / 2, axpy(y, dt / 2, k1)), k3 = f(t + dt / 2, axpy(y, dt / 2, k2)), k4 = f(t + dt, axpy(y, dt, k3));
  return y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
function run(step: typeof eulerStep, f: F, y0: number[], tEnd: number, dt: number) {
  let y = y0, t = 0;
  for (let i = 0; i < Math.round(tEnd / dt); i++) { y = step(f, t, y, dt); t += dt; }
  return y;
}
const decay: F = (_t, y) => y.map(v => -v);
const sunOnly: F = (_t, s) => { const r3 = Math.hypot(s[0], s[1]) ** 3; return [s[2], s[3], -s[0] / r3, -s[1] / r3]; };
const STEPS = [0.1, 0.05, 0.025, 0.0125];
function slope(step: typeof eulerStep) {
  const xs = STEPS.map(Math.log), ys = STEPS.map(d => Math.log(Math.abs(run(step, decay, [1], 1, d)[0] - Math.exp(-1))));
  const mx = xs.reduce((a, b) => a + b) / 4, my = ys.reduce((a, b) => a + b) / 4;
  return xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
}
const turn = (v: number, rp: number, m: number) => (2 * Math.asin(1 / (1 + (rp * v * v) / m)) * 180) / Math.PI;
const hohmann = (r2: number) => Math.sqrt((2 * (1 - 1 / r2)) / (1 - 1 / r2 ** 2));
const period = (v0: number) => 2 * Math.PI * (1 / (2 - v0 * v0)) ** 1.5;

/** From the Python reference run (tmp reference solution, numpy 2.5, scipy 1.18). */
const REF = {
  adaptive: { steps: 150, calls: 1896, endErr: '5.8e-07', minDt: '0.00057', maxDt: '0.126', fixedErr: '5.07e-07', decayErr: '2.9e-08' },
  drift: { euler: '+0.888', eulerL: '+0.756', rk4: '−3.4e-07', rk4L: '−8.1e-08', leapSwing: '2.1e-04' },
  simTurn: ['93.15', '49.94', '31.13'],
  flyby: { sunIn: '0.138', sunOut: '0.647', gain: '0.508', planetOut: '0.308', closest: '0.043', noSun: '0.212', gains: ['0.580', '0.508', '0.349'], endT: '2.83' },
  grid: { reach: '965', hits: '44', arrive130: '168.0', arrive131: '159.3', bisect: 1.29515 },
  mission: { closest: ['0.346', '0.316', '0.071'], when: [9.07, 23.22, 73.42, 157.71], grid: ['236', '25'], gridInOrder: '24', energy: [-0.0524, -0.0327, -0.0206, -0.0186], shifted: ['0.96', '1.86', '9.83', '20.99'], reach133: '7.65' },
};

describe('n3p1 tasks: structure', () => {
  it('one list per guide step, 13 steps', () => { expect(TASKS.length).toBe(GUIDES_V3.n3p1.steps.length); expect(TASKS.length).toBe(13); });
  it('every step ends with the Git save task', () => TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.')));
  it('names stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['euler_step', 'midpoint_step', 'rk4_step', 'adaptive_rk4', 'leapfrog_step', 'order_study', 'kepler', 'acceleration', 'sun_only',
      'circular_speed_toy', 'orbit_drift', 'drift_history', 'turn_angle', 'simulated_turn', 'planet_position', 'planet_velocity', 'pull', 'flyby',
      'launch_states', 'arrival_angles', 'cheapest_speed', 'fly_mission', 'relaunch', 'tests/test_ode.py']) expect(all).toContain(n);
  });
});

describe('steps 1 to 3: circles, paper step, Euler and midpoint', () => {
  it('planet positions and lap times', () => {
    const a = 2 * Math.PI * 5.203 ** -1.5;
    near(5.203 * Math.cos(a), 4.49071389, 1e-7); near(5.203 * Math.sin(a), 2.62767916, 1e-7); near((a * 180) / Math.PI, 30.3, 0.05);
    has(0, '[4.49071389 2.62767916]'); has(0, '30.3°');
    [[5.203, '11.9'], [9.537, '29.5'], [19.19, '84'], [30.07, '165']].forEach(([r, s]) => { near(Number(r) ** 1.5, Number(s), 0.5); has(0, `**${s}`); });
  });
  it('one Euler step by hand', () => { near(Math.exp(-0.1), 0.904837, 1e-6); near(Math.exp(-0.1) - 0.9, 0.004837, 1e-6); has(1, '0.904837'); has(1, '0.004837'); has(1, 'ImportError'); });
  it('Euler and midpoint numbers', () => {
    near(eulerStep(decay, 0, [1], 0.1)[0], 0.9, 1e-12); near(midStep(decay, 0, [1], 0.1)[0], 0.905, 1e-12);
    near(run(eulerStep, decay, [1], 1, 0.1)[0], 0.3486784401, 1e-10); near(run(midStep, decay, [1], 1, 0.1)[0], 0.368541, 1e-6);
    has(2, '0.3486784401'); has(2, '0.368541'); has(2, '1 failed, 1 deselected');
    expect(Math.round(0.3 / 0.1)).toBe(3); expect(Math.trunc(0.3 / 0.1)).toBe(2);
  });
});

describe('step 4: RK4 and the orders', () => {
  it('one RK4 step and the fitted slopes', () => {
    near(rk4Step(decay, 0, [1], 0.1)[0], 0.9048375, 1e-7); has(3, '0.9048375');
    near(slope(eulerStep), 1.018, 5e-4); near(slope(midStep), 2.032, 5e-4); near(slope(rk4Step), 4.035, 5e-4);
    ['1.018', '2.032', '4.035', '2 passed'].forEach(s => has(3, s));
    near(run(rk4Step, decay, [1], 1, 0.1)[0], 0.3678798, 5e-8); has(3, '0.3678798');
  });
  it('error table ends', () => {
    near(Math.abs(run(eulerStep, decay, [1], 1, 0.1)[0] - Math.exp(-1)), 1.920e-2, 5e-6);
    near(Math.abs(run(midStep, decay, [1], 1, 0.0125)[0] - Math.exp(-1)), 9.671e-6, 5e-9);
    near(Math.abs(run(rk4Step, decay, [1], 1, 0.0125)[0] - Math.exp(-1)), 7.563e-11, 5e-13);
    ['1.920e-02', '9.671e-06', '7.563e-11'].forEach(s => has(3, s));
  });
});

describe('step 5: adaptive step', () => {
  it('lap time and pinned numbers', () => {
    near(period(0.3), 2.3803, 5e-5); has(4, '2.3803');
    near(REF.adaptive.calls / 12, 158, 0); has(4, `**${REF.adaptive.steps}**`); has(4, '**1896**');
    [REF.adaptive.endErr, REF.adaptive.minDt, REF.adaptive.maxDt, REF.adaptive.fixedErr, REF.adaptive.decayErr, '20,000'].forEach(s => has(4, s));
    near(period(0.3) / 2, 1.19, 0.005); expect(5000 * 4).toBe(20000);
  });
  it('the fixed run at dt = T/5000 matches', () => {
    const T = period(0.3), y = run(rk4Step, sunOnly, [1, 0, 0, 0.3], T, T / 5000);
    near(Math.hypot(y[0] - 1, y[1]), 5.07e-7, 1e-8);
  });
});

describe('steps 6 to 8: gravity, drift, turn angle', () => {
  it('acceleration and drift', () => {
    near(-3 / 125, -0.024, 1e-12); has(5, '[−0.024 −0.032]'); has(5, '−0.04'); has(5, '5 passed, 1 failed');
    let s = [5, 0, 0, 0.447], t = 0, worst = 0;
    for (let i = 0; i < 7000; i++) { s = rk4Step(sunOnly, t, s, 0.01); t += 0.01; worst = Math.max(worst, Math.abs(Math.hypot(s[0], s[1]) - 5)); }
    near(worst, 0.00954, 1e-5); has(5, '0.00954');
    expect(Math.sqrt(1 / 5)).toBe(0.4472135954999579); has(5, '0.4472135954999579');
  });
  it('energy and drift numbers', () => {
    near(0.5 * 0.2 - 1 / 5, -0.1, 1e-12); near(0.5 * 0.64 - 1, -0.68, 1e-12); near(period(0.8), 3.9616, 5e-5);
    expect(Math.round((100 * period(0.8)) / 0.01)).toBe(39616);
    ['−0.68', '3.9616', '39,616', '[0.995, −0.09975]', ...Object.values(REF.drift)].forEach(x => has(6, x));
    near(0.5 * 0.1 * -0.995 - 0.05, -0.09975, 1e-12);
  });
  it('turn angles', () => {
    near(turn(0.4, 0.121, 0.05), 92.25, 0.005); near(turn(0.6, 0.192, 0.05), 49.64, 0.005); near(turn(0.6, 0.382, 0.05), 30.93, 0.005);
    ['92.25', '49.64', '30.93', '6 passed', ...REF.simTurn].forEach(x => has(7, x));
    near(Number(REF.simTurn[0]) - turn(0.4, 0.121, 0.05), 0.9, 0.01);
    near(0.121 * Math.sqrt(1 + (2 * 0.05) / (0.121 * 0.4 ** 2)), 0.3004, 5e-5); has(7, '0.3004');
  });
});

describe('steps 9 to 11: flyby, window, mission', () => {
  it('flyby', () => {
    near(5.203 ** -0.5, 0.4384, 5e-5); near(2 * 5.203 ** -0.5, 0.877, 5e-4); has(8, '0.4384'); has(8, '0.877');
    near(-1 / 5.703 ** 2 - 0.01 * 0.5 / 0.125, -0.07075, 5e-6); has(8, '−0.07075');
    near(5.203 ** -0.5 - 0.3, 0.138, 5e-4);
    Object.values(REF.flyby).flat().forEach(x => has(8, x)); has(8, '8 passed');
    has(8, `t = **${REF.flyby.endT}**`);
  });
  it('launch window', () => {
    near(hohmann(5.2), 1.2952, 5e-5); near(REF.grid.bisect, hohmann(5.2), 1e-4); has(9, '1.2952');
    expect(41 * 31).toBe(1271); has(9, '1271');
    [REF.grid.reach, REF.grid.hits, REF.grid.arrive130, REF.grid.arrive131].forEach(x => has(9, x));
  });
  it('mission', () => {
    REF.mission.closest.forEach(x => has(10, x)); REF.mission.when.forEach(x => has(10, String(x)));
    near(REF.mission.when[3] / (2 * Math.PI), 25.1, 0.05); has(10, '25.1 years');
    near(hohmann(30.07), 1.391, 5e-4); has(10, '1.391');
    near(0.5 * 1.33 ** 2 - 1, -0.1155, 5e-5); has(10, '−0.1155');
    const eq = REF.mission.energy.map(E => Math.sqrt(2 * (E + 1)));
    [1.3766, 1.3909, 1.3996, 1.401].forEach((v, i) => near(eq[i], v, 1e-4));
    near(eq[3] - 1.33, 0.071, 5e-4); near(0.071 * 29.78, 2.1, 0.05);
    has(10, `to ${REF.mission.gridInOrder}`);
    [...REF.mission.grid, ...REF.mission.shifted, REF.mission.reach133, '1.4010'].forEach(x => has(10, x));
    near(0.25 * 2 * Math.PI * 58.1, 91.3, 0.5); // three months of toy time is a quarter year
  });
});

describe('steps 12 and 13: viewer and write-up', () => {
  it('viewer numbers repeat the tested flyby', () => { [REF.flyby.sunIn, REF.flyby.sunOut, REF.flyby.planetOut, '30°'].forEach(x => has(11, x)); expect(15 * 2).toBe(30); });
  it('README numbers in real units', () => {
    near(hohmann(5.2) * 29.78, 38.6, 0.05); near((hohmann(5.2) - 1) * 29.78, 8.8, 0.05);
    ['1.018', '2.032', '4.035', '38.6 km/s', '8.8 km/s', '2.1 km/s', '25.1 years', '+0.888'].forEach(x => has(12, x));
  });
});
