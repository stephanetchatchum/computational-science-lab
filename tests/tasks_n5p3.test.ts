/**
 * Numbers in the n5p3 (Teach a Creature to Walk) build task cards, src/content/v3/tasks/n5p3.ts.
 * Deterministic physics (legs, pendulum, energy, floor, ramp, creature with sine motors) is recomputed here with a direct
 * port of the reference Python. Results that depend on NumPy's random numbers or PyTorch (network gradients, evolution,
 * policy gradient, generalisation tables) come from the reference run (NumPy 2.5, PyTorch 2.15, Python 3.13) and are
 * pinned in REF; the tests check the cards quote them and that derived numbers (medians, drops) follow from them.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n5p3';
import { GUIDES_V3 } from '../src/content/v3/index';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(tol);
const has = (i: number, s: string) => expect(JSON.stringify(TASKS[i]), `step ${i + 1} should quote ${s}`).toContain(s);
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[(s.length - 1) / 2]; };

/* ---------- port of the reference src/rigid.py and src/contact.py ---------- */
const G = 9.81, THIGH = 0.4, SHIN = 0.4, HIP_HEIGHT = 0.8, HIP_X = [0.3, 0.3, -0.3, -0.3];
const TOTAL_MASS = 8 + 4 * (1.2 + 0.8), I_TORSO = (TOTAL_MASS * (0.8 ** 2 + 0.1 ** 2)) / 12;
const K = 20000, C = 200, CT = 100, MU = 0.8, DT = 0.005, TAU = 0.05, FALL_HEIGHT = 0.3;

function legPoints(cx: number, cy: number, pitch: number, hip: number, knee: number, hipX: number) {
  const hx = cx + hipX * Math.cos(pitch), hy = cy + hipX * Math.sin(pitch), a1 = pitch + hip, a2 = a1 + knee;
  const kx = hx + THIGH * Math.sin(a1), ky = hy - THIGH * Math.cos(a1);
  return { hip: [hx, hy], knee: [kx, ky], foot: [kx + SHIN * Math.sin(a2), ky - SHIN * Math.cos(a2)] };
}
type Stepper = (th: number, om: number, dt: number, L: number, g: number) => [number, number];
const leapfrog: Stepper = (th, om, dt, L, g) => { om -= 0.5 * dt * (g / L) * Math.sin(th); th += dt * om; om -= 0.5 * dt * (g / L) * Math.sin(th); return [th, om]; };
const euler: Stepper = (th, om, dt, L, g) => [th + dt * om, om - dt * (g / L) * Math.sin(th)];
const kickMove: Stepper = (th, om, dt, L, g) => { om -= dt * (g / L) * Math.sin(th); return [th + dt * om, om]; };
function swing(angleDeg = 5, dt = 0.001, steps = 10000, st: Stepper = leapfrog, L = 0.5) {
  let th = (angleDeg * Math.PI) / 180, om = 0; const ths = [th], oms = [om];
  for (let k = 0; k < steps; k++) { [th, om] = st(th, om, dt, L, G); ths.push(th); oms.push(om); }
  return { ths, oms };
}
function period(angleDeg = 5, dt = 0.001) {
  const { ths } = swing(angleDeg, dt); const tc: number[] = [];
  for (let i = 0; i < ths.length - 1; i++) if (ths[i] < 0 && ths[i + 1] >= 0) tc.push(i * dt + (dt * -ths[i]) / (ths[i + 1] - ths[i]));
  return { T: (tc[tc.length - 1] - tc[0]) / (tc.length - 1), n: tc.length };
}
const energy = (th: number, om: number, L = 0.5) => 0.5 * L * L * om * om + G * L * (1 - Math.cos(th));
function drift(st: Stepper, pivot = false) {
  const { ths, oms } = swing(5, 0.001, 10000, st);
  const E = (i: number) => (pivot ? 0.5 * 0.25 * oms[i] ** 2 - G * 0.5 * Math.cos(ths[i]) : energy(ths[i], oms[i]));
  return (E(ths.length - 1) - E(0)) / Math.abs(E(0));
}
function contactForce(y: number, vx: number, vy: number, mu = MU, ground = 0): [number, number] {
  const depth = ground - y; if (depth <= 0) return [0, 0];
  const n = Math.max(K * depth - C * vy, 0); return [Math.min(Math.max(-CT * vx, -mu * n), mu * n), n];
}
function slideAngle(mu: number, mass = 2, dt = 0.005, rate = 0.5, speedTest = 0) {
  let y = (-mass * G) / K, vx = 0, vy = 0, t = 0;
  while (t < 90 / rate) {
    const tilt = (rate * t * Math.PI) / 180; const [f, n] = contactForce(y, vx, vy, mu);
    if (!speedTest && n > 0 && Math.abs(f) >= mu * n) return (tilt * 180) / Math.PI;
    vx += (f / mass + G * Math.sin(tilt)) * dt; vy += (n / mass - G * Math.cos(tilt)) * dt; y += vy * dt; t += dt;
    if (speedTest && vx > speedTest) return (tilt * 180) / Math.PI;
  }
  return NaN;
}
type State = { x: number; y: number; pitch: number; vx: number; vy: number; spin: number; q: number[]; t: number; feet: number[][] };
const feetOf = (s: { x: number; y: number; pitch: number; q: number[] }) => [0, 1, 2, 3].map(i => legPoints(s.x, s.y, s.pitch, s.q[2 * i], s.q[2 * i + 1], HIP_X[i]).foot);
function startState(): State { const s = { x: 0, y: HIP_HEIGHT, pitch: 0, vx: 0, vy: 0, spin: 0, q: new Array(8).fill(0), t: 0, feet: [] as number[][] }; s.feet = feetOf(s); return s; }
function stepCreature(s: State, target: number[], dt = DT, mu = MU, slopeDeg = 0, stepH = 0, stepL = 0.5): State {
  const q = s.q.map((v, j) => v + ((target[j] - v) * dt) / TAU), feet = feetOf({ ...s, q });
  let fxT = 0, fyT = 0, torque = 0;
  for (let i = 0; i < 4; i++) {
    const ground = stepH * Math.floor(Math.max(feet[i][0], 0) / stepL);
    const [fx, fy] = contactForce(feet[i][1], (feet[i][0] - s.feet[i][0]) / dt, (feet[i][1] - s.feet[i][1]) / dt, mu, ground);
    fxT += fx; fyT += fy; torque += (feet[i][0] - s.x) * fy - (feet[i][1] - s.y) * fx;
  }
  const a = (slopeDeg * Math.PI) / 180;
  const vx = s.vx + (fxT / TOTAL_MASS - G * Math.sin(a)) * dt, vy = s.vy + (fyT / TOTAL_MASS - G * Math.cos(a)) * dt, spin = s.spin + (torque / I_TORSO) * dt;
  return { x: s.x + vx * dt, y: s.y + vy * dt, pitch: s.pitch + spin * dt, vx, vy, spin, q, t: s.t + dt, feet };
}
function walk(ctrl: (s: State) => number[], seconds = 5, dt = DT, slopeDeg = 0): [number, boolean, number] {
  let s = startState(); const n = Math.round(seconds / dt);
  for (let k = 0; k < n; k++) { s = stepCreature(s, ctrl(s), dt, MU, slopeDeg); if (s.y < FALL_HEIGHT || Math.abs(s.pitch) > 1) return [s.x, true, k + 1]; }
  return [s.x, false, n];
}
const sine = (ah: number, ak: number, f: number, ph: number[], lag = Math.PI / 2) => (s: State) =>
  [0, 1, 2, 3].flatMap(i => { const p = 2 * Math.PI * f * s.t + ph[i]; return [ah * Math.sin(p), ak * Math.sin(p + lag)]; });
const P = Math.PI;

/* ---------- pinned from the reference run (NumPy RNG / PyTorch) ---------- */
const REF = {
  W1_00: 0.122182, loss: 1.340052, gW1_00: -0.07564363, gW2_00: 0.05815532, worstFD: 1.48e-10, V: { h1: 2.15e-4, h3: 2.16e-8, bottom: 4.39e-12, h9: 3.19e-8, h12: 3.74e-5 },
  torch64: 5.6e-17, torch32: 2.1e-7,
  targets0: [0.3043, -0.1164, -0.3043, 0.1164, -0.1115, -0.0148, 0.1115, 0.0148], initDist: [-2.296, 0.62, -2.72, -1.06, 2.29],
  es: { steps0: 569349, first: [[10718, -1.6], [23401, -0.63], [38094, -0.64]], final: [4.868, 11.497, 14.336, 16.254, 11.481], snaps: [-2.296, 5.53, 0.785, 10.847] },
  noisy: -2.041,
  pg: { steps0: 650831, final: [5.802, 0.383, -0.316, 0.178, 1.726] },
  unseen: { es: [11.5, 9.55, 2.08, 12.75], esFalls: [1, 2, 5, 0], dr: [6.55, 0.27, 1.02, 9.17], drFalls: [2, 4, 5, 0], pg: [0.38, 0.01, 0.13, 0.33] },
  halfDt: [9.4, 9.68, 12.42, 16.16, 9.65],
};

describe('n5p3 tasks: structure', () => {
  it('one list per guide step, 9 steps, each ending with Git', () => {
    expect(TASKS.length).toBe(GUIDES_V3.n5p3.steps.length); expect(TASKS.length).toBe(9);
    TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.'));
  });
  it('names stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['src/rigid.py', 'src/contact.py', 'src/policy.py', 'src/evolve.py', 'py/view.py', 'tests/test_physics.py', 'tests/test_contact.py',
      'tests/test_gradients.py', 'leg_points', 'pendulum_period', 'energy_series', 'slide_angle', 'contact_force', 'step_creature', 'start_state', 'feet_of',
      'sine_controller', 'Policy', 'backward', 'bias_grads', 'sense', 'targets', 'score', 'set_flat', 'evolve(', 'noisy_run', 'train_pg', 'random_world',
      'WORLDS', 'play(', '--watch', '--manual', '--train --seeds 5', '--eval --unseen', 'make test']) expect(all).toContain(n);
    // the guide's commands
    for (const c of ['python py/view.py', 'pytest tests/test_physics.py', 'pytest tests/test_contact.py', 'pytest tests/test_gradients.py',
      'python src/evolve.py --watch', 'python src/policy.py --train --seeds 5', 'python src/policy.py --eval --unseen']) expect(all).toContain(c);
  });
  it('honest test counts: 1 error, 2, 4, 5, 6 passed', () => {
    has(1, '**1 error**'); has(1, '**2 passed**'); has(2, '**2 passed**'); has(2, '**4 passed**'); has(4, '**1 passed**'); has(4, '**5 passed**');
    has(6, '**2 passed**'); has(6, '**6 passed**'); has(8, '**6 passed**');
  });
});

describe('step 1: body plan and legs', () => {
  it('mass, feet and the lesson example', () => {
    expect(TOTAL_MASS).toBe(16); has(0, '**16.0**'); expect(8 + 1.2 + 0.8).toBe(10); has(0, '10.0');
    const a = legPoints(0, 0.8, 0, 0, 0, 0.3).foot; near(a[0], 0.3, 1e-12); near(a[1], 0, 1e-12);
    const b = legPoints(0, 0.8, 0, P / 6, -P / 6, 0).foot; near(b[0], 0.2, 1e-12); near(b[1], 0.0536, 5e-5); has(0, '(0.2, 0.0536)');
    const h = legPoints(0, 0.8, 0.1, 0, 0, 0.3).hip; near(h[0], 0.2985, 5e-5); near(h[1], 0.83, 5e-5); has(0, '(0.2985, 0.8300)');
    const d = legPoints(0, 0.8, 0, 30, -30, 0).foot; near(d[0], -0.395, 5e-4); near(d[1], 0.338, 5e-4); has(0, '(−0.395, 0.338)');
    const r = legPoints(0, 0.8, 0, 0.5, -0.6, 0.3).foot; near(r[0], 0.452, 5e-4); near(r[1], 0.051, 5e-5); has(0, '**0.0510 m**'); has(0, '**0.452**');
    near(legPoints(0, 0.8, 0.3, 0, 0, 0.3).foot[1], 0.124, 5e-4); near(legPoints(0, 0.8, 0.3, 0, 0, -0.3).foot[1], -0.053, 5e-4);
    has(0, '**0.124 m**'); has(0, '**−0.053 m**'); expect(2 + 4 * 5).toBe(22); has(0, '22 meshes');
  });
});

describe('step 2: pendulum', () => {
  it('one step, swing, period', () => {
    const [th, om] = leapfrog((5 * P) / 180, 0, 0.001, 0.5, G); near(th, 0.0872656076, 1e-10); near(om, -0.0017099873, 1e-10);
    has(1, '0.0872656076'); has(1, '−0.0017099873');
    const s = swing(); expect(s.ths.length).toBe(10001); near(s.ths[10000], 0.083595, 1e-6); near(s.oms[10000], -0.110866, 1e-6); has(1, '0.083595'); has(1, '−0.110866');
    const p5 = period(); near(p5.T, 1.41918, 5e-6); expect(p5.n).toBe(7); near(2 * P * Math.sqrt(0.5 / G), 1.4185, 5e-5);
    near((p5.T - 2 * P * Math.sqrt(0.5 / G)) * 1000, 0.67, 0.005); has(1, '**1.41918**'); has(1, '**1.41850**'); has(1, '**0.67 ms**');
    expect(Math.abs(p5.T - 1.4185)).toBeLessThan(2e-3);
    const p10 = period(10); near(p10.T, 1.42121, 5e-6); expect(Math.abs(p10.T - 1.4185)).toBeGreaterThan(2e-3); has(1, '1.42121');
    near(p5.T / 2, 0.7096, 5e-5); has(1, '0.7096');
    near(2 * P * Math.sqrt((2 * 0.5) / 3 / G), 1.158, 5e-4);
  });
  it('energy and drift for the three steppers', () => {
    near(energy((5 * P) / 180, 0), 0.01866501, 1e-8); has(1, '**0.01866501**');
    const lf = Math.abs(drift(leapfrog)); near(lf, 4.0e-7, 0.05e-7); expect(lf).toBeLessThan(1e-3); has(1, '**4.0e-7**');
    const eu = drift(euler); near(eu, 0.2165, 5e-5); has(1, '**21.65%**');
    const km = drift(kickMove); near(km, -0.00122, 2e-5); expect(Math.abs(km)).toBeGreaterThan(1e-3); has(1, '**−0.12%**');
    const ep = drift(euler, true); near(ep, 8.27e-4, 1e-6); expect(ep).toBeLessThan(1e-3); has(1, '0.08%');
    near(G * 0.5 * Math.cos((5 * P) / 180), 4.89, 0.005); near(eu * energy((5 * P) / 180, 0), 0.004, 0.0005); near(4.886 / 0.018665, 262, 1);
  });
});

describe('step 3: floor and ramp', () => {
  it('contact forces', () => {
    const a = contactForce(-0.001, 0, 0); near(a[0], 0, 1e-12); near(a[1], 20, 1e-9);
    const b = contactForce(-0.001, 0.1, -0.2); near(b[0], -10, 1e-9); near(b[1], 60, 1e-9);
    const c = contactForce(-0.001, 1, 0); near(c[0], -16, 1e-9); near(c[1], 20, 1e-9);
    expect(contactForce(0.01, 0, 0)).toEqual([0, 0]);
    for (const s of ['**(0.0, 20.0)**', '**(−10.0, 60.0)**', '**(−16.0, 20.0)**', '**(0.0, 0.0)**']) has(2, s);
  });
  it('slide angles, arctan, tilt rate and the speed-test trap', () => {
    const deg = (m: number) => (Math.atan(m) * 180) / P;
    near(slideAngle(0.6), 30.9725, 1e-3); near(slideAngle(0.8), 38.6675, 1e-3); near(slideAngle(0.4), 21.8125, 1e-3);
    near(deg(0.6), 30.9638, 1e-4); near(deg(0.8), 38.6598, 1e-4); near(deg(0.4), 21.8014, 1e-4);
    near(slideAngle(0.6) - deg(0.6), 0.009, 0.0006); near(slideAngle(0.8) - deg(0.8), 0.008, 0.0006); near(slideAngle(0.4) - deg(0.4), 0.011, 0.0006);
    near(slideAngle(0.6, 2, 0.005, 2), 31.0, 0.005);
    for (const s of ['**30.9725**', '**38.6675**', '30.9638', '38.6598', '**21.8125**', '21.8014', '**31.00**']) has(2, s);
    near(slideAngle(0.6, 2, 0.005, 0.5, 0.05), 14.77, 0.01); near(slideAngle(0.8, 2, 0.005, 0.5, 0.05), 14.77, 0.01); has(2, '14.77°');
    near((2 * G * Math.sin(P / 6)) / CT, 0.098, 5e-4); has(2, '0.098 m/s');
  });
});

describe('step 4: the creature', () => {
  it('inertia, start, one step, standing', () => {
    near(I_TORSO, 0.8667, 5e-5); has(3, '**0.8667**');
    const s0 = startState(); expect(s0.feet.map(f => f.map(v => Math.round(v * 1e9) / 1e9))).toEqual([[0.3, 0], [0.3, 0], [-0.3, 0], [-0.3, 0]]);
    const s1 = stepCreature(s0, new Array(8).fill(0.2)); near(s1.q[0], 0.02, 1e-12); near(s1.y, 0.79975475, 1e-8); near(s1.vy, -0.04905, 1e-9);
    let s = startState(); for (let k = 0; k < 400; k++) s = stepCreature(s, new Array(8).fill(0));
    near(s.y, 0.798038, 1e-6); expect(s.x).toBe(0); expect(s.pitch).toBe(0); near(((TOTAL_MASS * G) / (4 * K)) * 1000, 1.962, 1e-9);
    for (const v of ['**0.02**', '**0.79975475**', '**−0.04905**', '**0.798038**', '**1.962 mm**']) has(3, v);
    near(((TOTAL_MASS * G) / K) * 1000 / 1, 7.848, 0.001); has(3, '7.85 mm');
  });
  it('walks with sine motors', () => {
    expect(walk(() => new Array(8).fill(0))).toEqual([0, false, 1000]); has(3, '**(0.0, False, 1000)**');
    const a = walk(sine(0.2, 0, 2.5, [0, 0, 0, 0])); near(a[0], 0.281, 5e-4); expect(a[1]).toBe(false); has(3, '**0.281 m**');
    // the 3 Hz pace is chaotic: the reference Python gave these for hip amplitude 0.6 + k * 1e-12 (this port differs again in the digits)
    const pace = [3.17, -2.53, 1.81, -3.15, -2.73]; near(median(pace), -2.53, 1e-12); has(3, '**3.17, −2.53, 1.81, −3.15, −2.73 m**'); has(3, 'median **−2.53 m**');
    const port = [0, 1, 2].map(k => walk(sine(0.6 + k * 1e-12, 0, 3, [0, P, 0, P]))[0]); expect(Math.max(...port) - Math.min(...port)).toBeGreaterThan(1);
    has(3, '**0.887 m**');
    const b = walk(sine(0.2, 0.2, 1, [0, 0, 0, 0])); expect(b[1]).toBe(true); expect(b[2]).toBe(262); near(b[0], -0.731, 5e-4); has(3, '**262**'); has(3, '−0.731 m');
    const c = walk(sine(0.3, 0.3, 1, [0, P, P, 0])); near(c[0], 0, 1e-9); has(3, '**0.000 m**');
    expect(5 * 3 * 3 * 4).toBe(180); has(3, '180 slider settings');
  });
  it('step 8 slope creep (same physics)', () => {
    const r = walk(() => new Array(8).fill(0), 5, DT, 10); near(r[0], -0.302, 5e-4); expect(r[1]).toBe(false); has(7, '**0.302 m**');
    near((TOTAL_MASS * G * Math.sin(P / 18)) / (4 * CT), 0.068, 5e-4); has(7, '0.068 m/s'); near((Math.atan(0.8) * 180) / P, 38.7, 0.05);
  });
});

describe('steps 5 to 7: network, evolution, policy gradient (pinned)', () => {
  it('network numbers are quoted', () => {
    expect(8 * 16 + 16 + 16 * 4 + 4).toBe(212); has(4, '**212**');
    for (const v of ['**0.122182**', '**1.340052**', '**−0.07564363**', '**0.05815532**', '**1.5e-10**', '**2.2e-4**', '**2.2e-8**', '**4.4e-12**', '3.2e-8', '**3.7e-5**']) has(4, v);
    near(REF.gW2_00 * 24, 1.3957, 5e-5); has(4, '1.3957'); expect(REF.worstFD).toBeLessThan(1e-6);
    expect(REF.torch64).toBeLessThan(1e-15); expect(REF.torch32).toBeLessThan(1e-6); near(1e-6 / REF.torch32, 5, 0.3); has(6, 'about **1e-16**'); has(6, 'about 2e-7');
  });
  it('sense, targets and the first scores', () => {
    has(5, '[0.3043, −0.1164, −0.3043, 0.1164, −0.1115, −0.0148, 0.1115, 0.0148]');
    near(REF.targets0[2], -REF.targets0[0], 1e-12); near(REF.targets0[3], -REF.targets0[1], 1e-12); near(REF.targets0[6], -REF.targets0[4], 1e-12);
    has(5, '**(−2.296, −2.296, False, 1000)**'); has(5, '0.62 m (fell), −2.72 m (fell), −1.06 m, 2.29 m (fell)');
  });
  it('evolution: curve, seeds, snapshots', () => {
    has(5, '**0 10718 −1.6 False**'); has(5, '**1 23401 −0.63 True**'); has(5, '**2 38094 −0.64 False**'); has(5, '**569,349**'); has(5, '**4.868 m**');
    has(5, '**11.50, 14.34, 16.25, 11.48 m**'); for (const v of ['**−2.30 m**', '**5.53 m**', '**0.78 m**', '**10.85 m**']) has(5, v);
    near(median(REF.es.final), 11.497, 1e-9); has(6, 'median **11.50 m**'); has(6, '**4.87 to 16.25 m**');
    expect(50 * 300 * 1000).toBe(15_000_000); has(5, '**15 million**');
  });
  it('policy gradient and comparison', () => {
    has(6, '**(2000, 8)**'); has(6, '**(2000, 4)**'); has(6, '**−2.041**'); has(6, '**650,831**'); has(6, '**5.80 m**'); has(6, '**0.38, −0.32, 0.18, 1.73 m**');
    near(median(REF.pg.final), 0.383, 1e-9); has(6, 'median **0.38 m**'); has(6, '**−0.32 to 5.80 m**');
  });
});

describe('steps 8 and 9: unseen worlds, randomised training, halved step', () => {
  it('tables, drops and the cost of randomising', () => {
    const [flat, slope, steps, fric] = REF.unseen.es;
    near(median(REF.es.final), flat, 0.005);
    near((100 * (flat - slope)) / flat, 17, 0.5); near((100 * (flat - steps)) / flat, 82, 0.5); expect(fric).toBeGreaterThan(flat);
    for (const v of ['Flat **11.50 m** (1/5 fell)', 'Slope **9.55 m** (2/5 fell), a 17% drop', 'Steps **2.08 m** (**5/5 fell**), an 82% drop', 'Low friction **12.75 m** (0/5 fell)']) has(7, v);
    has(7, 'medians 0.38, 0.01, 0.13 and 0.33 m');
    near((100 * (flat - REF.unseen.dr[0])) / flat, 43, 0.5); has(7, 'flat **6.55 m** (2/5 fell), slope 0.27 m (4/5), steps 1.02 m (5/5), low friction 9.17 m (0/5)'); has(7, '**cost 43%**');
    near((0.8 * 2) / 3, 0.5333, 5e-5);
  });
  it('half time step and the write-up numbers', () => {
    has(8, '**9.40, 9.68, 12.42, 16.16, 9.65 m**'); REF.halfDt.forEach(v => expect(v).toBeGreaterThan(9));
    for (const v of ['1.41918 s vs 1.41850 s', '30.97° and 38.67°', '11.50 m (evolution) and 0.38 m (policy gradient)']) has(8, v);
  });
});
