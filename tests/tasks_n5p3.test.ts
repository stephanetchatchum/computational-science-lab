/**
 * Numbers in the n5p3 (Teach a Creature to Walk) build task cards, src/content/v3/tasks/n5p3.ts.
 * Deterministic physics (legs, pendulum, energy, floor, ramp, creature with sine motors) is recomputed here with a direct
 * port of the reference Python. Results that depend on NumPy's random numbers or PyTorch (network gradients, evolution,
 * policy gradient, generalisation tables) come from the reference run (NumPy 2.5, PyTorch 2.15, Python 3.13) and are
 * pinned in REF; the tests check the cards quote them and that derived numbers (medians, drops) follow from them.
 *
 * One week, about ten hours: the main path is guide steps 1 to 6 and 9 (pages 1 to 7); guide steps 7 and 8 are the
 * extras "Go further: policy gradient" and "Go further: unseen worlds".
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n5p3';
import { GUIDES_V3, PROJECTS_V3 } from '../src/content/v3/index';
import { EXTRAS } from '../src/content/v3/extras/n5p3';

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
  // page 7 (guide step 9), recomputed with NumPy 2.5.3 from exactly the cards' code: evolve(seed=k) for k = 0..4
  esSteps: [569349, 503492, 565153, 584514, 520910],
  esFell: [true, false, false, false, false],
  play10: [[4.868, true, 479], [26.03, false, 2000], [29.77, false, 2000], [34.78, false, 2000], [21.37, true, 1785]] as [number, boolean, number][],
  // the median of the five curves on np.interp's 61-point grid, 0 to 600,000 steps
  medGrid: { maxTo320k: 8.97, at330k: 11.07, end: 11.497, bandEnd: [4.868, 16.254] },
  firstPast10: [23, 22, 23, 12, 25],   // the generation at which each seed's centre first went past 10 m
  stepsRange: [503492, 584514],
};

// One week, about ten hours. The page numbers main-path steps by position (guide 9 shows as 7);
// Go further steps are called by name.
const MAIN = [1, 2, 3, 4, 5, 6, 9];
const PAGE: Record<number, number> = Object.fromEntries(MAIN.map((g, i) => [g, i + 1]));
const EXTRA_NAME: Record<number, string> = { 7: 'policy gradient', 8: 'unseen worlds' };
const COMMIT: Record<number, string> = Object.fromEntries(Array.from({ length: 9 }, (_, i) => i + 1).map(n => [n, PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `]));
const GD = GUIDES_V3.n5p3;
const SPEC = PROJECTS_V3.find(p => p.id === 'n5p3')!;
const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' ? undefined : v));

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
      'WORLDS', 'play(', '--watch', '--manual', '--train --seeds 5', '--eval --unseen', 'make test', '--seeds 5', '--play', '--exploit']) expect(all).toContain(n);
    // the guide's commands
    for (const c of ['python py/view.py', 'pytest tests/test_physics.py', 'pytest tests/test_contact.py', 'pytest tests/test_gradients.py',
      'python src/evolve.py --watch', 'python src/policy.py --train --seeds 5', 'python src/policy.py --eval --unseen', 'python src/evolve.py --seeds 5']) expect(all).toContain(c);
    expect(GD.steps[8].run).toBe('python src/evolve.py --seeds 5');
  });
  it('honest test counts: 1 error, 2, 4, 5 passed on the main path; Go further: policy gradient makes it 6', () => {
    has(1, '**1 error**'); has(1, '**2 passed**'); has(2, '**2 passed**'); has(2, '**4 passed**'); has(4, '**1 passed**'); has(4, '**5 passed**');
    has(6, '**2 passed**'); has(6, '**6 passed**'); has(8, '**5 passed**'); has(8, 'After Go further: policy gradient it is 6');
    expect(2 + 2 + 1).toBe(5); expect(5 + 1).toBe(6);
    expect(GD.steps[8].see).toContain('**5 passed**');
    for (const n of MAIN) expect(strip(TASKS[n - 1]), `step ${n}`).not.toContain('**6 passed**');
  });
});

describe('n5p3: the one-week main path', () => {
  it('pages: guide 1 to 6 are pages 1 to 6, guide 9 is page 7', () => {
    expect(PAGE).toEqual({ 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 9: 7 });
  });
  it('guide steps 7 and 8 are extras; the rest are not', () => {
    expect(Object.keys(EXTRAS).map(Number)).toEqual([7, 8]);
    GD.steps.forEach((st, i) => expect(!!st.extra, `step ${i + 1}`).toBe(!!EXTRA_NAME[i + 1]));
    expect(GD.steps.filter(s => !s.extra).length).toBe(7);
  });
  it('main path: 2 to 9 cards a step, 50 cards in all (about ten hours)', () => {
    const counts = MAIN.map(n => TASKS[n - 1].length);
    for (const c of counts) { expect(c).toBeGreaterThanOrEqual(2); expect(c).toBeLessThanOrEqual(9); }
    expect(counts).toEqual([8, 9, 5, 7, 7, 7, 7]);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(50);
    expect(TASKS.flat().length - 50).toBe(6 + 4);
  });
  it('main-path cards: a short task, "What we want", 2 to 5 "How" ideas, names for every non-setup pattern', () => {
    const setup = /^(Save your work to Git|Set up the project folder|Tell pytest|Paste )/;
    for (const n of MAIN) for (const t of TASKS[n - 1]) {
      expect(t.task.length, t.task).toBeLessThanOrEqual(110);
      expect(t.check ?? t.pattern, t.task).toBeTruthy();
      if (setup.test(t.task)) continue;
      expect(t.goal, t.task).toBeTruthy();
      expect(t.how?.length ?? 0, t.task).toBeGreaterThanOrEqual(2);
      expect(t.how!.length, t.task).toBeLessThanOrEqual(5);
      if (t.pattern && !/Pure setup|use it as it is/.test(t.patternNote ?? '')) expect(t.names?.length ?? 0, t.task).toBeGreaterThan(0);
    }
  });
  it('commit messages: "Step N" with the page number on the main path, "Go further, <name>" on extras', () => {
    TASKS.forEach((t, i) => expect(t[t.length - 1].pattern, `guide step ${i + 1}`).toContain(COMMIT[i + 1]));
    expect(TASKS[8].at(-1)!.pattern).toContain('"Step 7: ');
    expect(TASKS[6].at(-1)!.pattern).toContain('"Go further, policy gradient: ');
    expect(TASKS[7].at(-1)!.pattern).toContain('"Go further, unseen worlds: ');
  });
  it('every learner-visible "step N" is a page number (1 to 7); other projects\' steps and code do not count', () => {
    for (const [i, st] of GD.steps.entries()) {
      const text = (strip(TASKS[i]) + strip({ ...st, tasks: undefined })).replace(/Project \d+, steps? \d+/g, '').replace(/steps (1\.02|5 cm)/g, '');
      for (const m of text.matchAll(/[Ss]teps? (\d+)/g)) expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(7);
    }
    // the five seeds and their curves are made on page 7 (guide step 9); the extras point there
    has(6, 'from step 7'); has(6, 'saved in step 7'); has(7, 'from step 7');
    expect(JSON.stringify(TASKS)).not.toMatch(/step 8 loads|result of step 8/);
  });
  it('the main path never leans on an extra: no PyTorch, policy-gradient or unseen-world code', () => {
    for (const n of MAIN) {
      const text = strip(TASKS[n - 1]) + strip({ ...GD.steps[n - 1], tasks: undefined, lessons: undefined });
      expect(text, `step ${n}`).not.toMatch(/noisy_run|train_pg|import torch|pip install torch|WORLDS|random_world|--eval|--unseen|--randomise|--train|pg_seed|dr_seed|compare\.png|generalisation\.txt|slope_deg/);
    }
    expect(GD.pip).not.toContain('torch');
    // what the extras made before is now made on page 7: the five seeds, saved controllers and curves, the median plot
    has(8, "runs/es_seed{k}.npy"); has(8, "runs/es_curve{k}.npy"); has(8, 'figures/es_seeds.png'); has(8, 'np.interp');
    expect(JSON.stringify(TASKS[6])).not.toContain('from src.evolve import evolve');   // the extra loads the curves instead of training again
  });
  it('extras that build on main-path work say so first', () => {
    for (const n of [7, 8]) expect(TASKS[n - 1][0].goal, `step ${n}`).toMatch(/You already have/);
    for (const n of [7, 8]) expect(GD.steps[n - 1].why, `step ${n}`).toContain('You already have');
  });
  it('project-level text promises only what the main path delivers', () => {
    expect(SPEC.time).toBe('1 week, about 10 h'); expect(SPEC.time).toMatch(/week/);
    for (const line of [...(GD.done ?? []), ...SPEC.validation, ...SPEC.concepts.math, ...SPEC.concepts.programming, ...SPEC.milestones]) {
      if (/PyTorch|unseen|never trained|policy gradient|generalisation/i.test(line)) expect(line, line).toMatch(/^Go further/);
    }
    expect(SPEC.tools).not.toContain('PyTorch');
    expect(SPEC.problem).toContain('Go further (optional)');
    expect(SPEC.extensions[0]).toMatch(/^Go further \(optional steps in the build guide\)/);
    for (const v of ['11.50 m', '0.887 m', '34.78 m', '1.41918', '30.97']) expect(SPEC.milestones.join(' '), v).toContain(v);
    expect(SPEC.explain).toContain('34.8 metres'); near(REF.play10[3][0], 34.8, 0.05);
  });
});

describe('step 1: body plan and legs', () => {
  it('mass, feet and the lesson example', () => {
    expect(TOTAL_MASS).toBe(16); has(0, '**16.0**'); expect(8 + 1.2 + 0.8).toBe(10); has(0, '10.0'); has(0, '8 + 4 × (1.2 + 0.8) = 16');
    expect(0.8 - 0.4 - 0.4).toBe(0); has(0, '0.8 − 0.4 − 0.4 = 0');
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
    expect(Math.floor(10 / p5.T)).toBe(7); has(1, '7 times in 10 s');   // the viewer: 7 swings in 10 s
  });
  it('energy and drift for the three steppers', () => {
    near(energy((5 * P) / 180, 0), 0.01866501, 1e-8); has(1, '**0.01866501**');
    const lf = Math.abs(drift(leapfrog)); near(lf, 4.0e-7, 0.05e-7); expect(lf).toBeLessThan(1e-3); has(1, '**4.0e-7**');
    near(lf * 100, 0.00004, 0.000005); has(1, '0.00004%');
    const eu = drift(euler); near(eu, 0.2165, 5e-5); has(1, '**21.65%**');
    const km = drift(kickMove); near(km, -0.00122, 2e-5); expect(Math.abs(km)).toBeGreaterThan(1e-3); has(1, '**−0.12%**');
    const ep = drift(euler, true); near(ep, 8.27e-4, 1e-6); expect(ep).toBeLessThan(1e-3); has(1, '0.08%');
    near(G * 0.5 * Math.cos((5 * P) / 180), 4.89, 0.005); near(eu * energy((5 * P) / 180, 0), 0.004, 0.0005); near(4.886 / 0.018665, 262, 1);
    has(1, 'about 260 times smaller');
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
    for (const s of ['**30.9725**', '**38.6675**', '30.9638', '38.6598', '**21.8125**', '21.8014', '**31.00**', '30.96°', '38.66°']) has(2, s);
    near(slideAngle(0.6, 2, 0.005, 0.5, 0.05), 14.77, 0.01); near(slideAngle(0.8, 2, 0.005, 0.5, 0.05), 14.77, 0.01); has(2, '14.77°');
    near((2 * G * Math.sin(P / 6)) / CT, 0.098, 5e-4); has(2, '0.098 m/s');
  });
});

describe('step 4: the creature', () => {
  it('inertia, start, one step, standing', () => {
    near(I_TORSO, 0.8667, 5e-5); has(3, '**0.8667**'); near((16 * (0.64 + 0.01)) / 12, I_TORSO, 1e-12); has(3, '16 × (0.64 + 0.01) ÷ 12');
    const s0 = startState(); expect(s0.feet.map(f => f.map(v => Math.round(v * 1e9) / 1e9))).toEqual([[0.3, 0], [0.3, 0], [-0.3, 0], [-0.3, 0]]);
    const s1 = stepCreature(s0, new Array(8).fill(0.2)); near(s1.q[0], 0.02, 1e-12); near(s1.y, 0.79975475, 1e-8); near(s1.vy, -0.04905, 1e-9);
    let s = startState(); for (let k = 0; k < 400; k++) s = stepCreature(s, new Array(8).fill(0));
    near(s.y, 0.798038, 1e-6); expect(s.x).toBe(0); expect(s.pitch).toBe(0); near(((TOTAL_MASS * G) / (4 * K)) * 1000, 1.962, 1e-9);
    for (const v of ['**0.02**', '**0.79975475**', '**−0.04905**', '**0.798038**', '**1.962 mm**']) has(3, v);
    near(((TOTAL_MASS * G) / K) * 1000 / 1, 7.848, 0.001); has(3, '7.85 mm');
    expect(Math.round(5.0 / DT)).toBe(1000); near((1 * 180) / P, 57, 0.5); has(3, '1 rad (57°)');
  });
  it('walks with sine motors', () => {
    expect(walk(() => new Array(8).fill(0))).toEqual([0, false, 1000]); has(3, '**(0.0, False, 1000)**');
    const a = walk(sine(0.2, 0, 2.5, [0, 0, 0, 0])); near(a[0], 0.281, 5e-4); expect(a[1]).toBe(false); has(3, '**0.281 m**');
    // the 3 Hz pace is chaotic: the reference Python gave these for hip amplitude 0.6 + k * 1e-12 (this port differs again in the digits)
    const pace = [3.17, -2.53, 1.81, -3.15, -2.73]; near(median(pace), -2.53, 1e-12); has(3, '**3.17, −2.53, 1.81, −3.15, −2.73 m**'); has(3, 'median **−2.53 m**');
    const port = [0, 1, 2].map(k => walk(sine(0.6 + k * 1e-12, 0, 3, [0, P, 0, P]))[0]); expect(Math.max(...port) - Math.min(...port)).toBeGreaterThan(1);
    has(3, '**0.887 m**');
    const b = walk(sine(0.2, 0.2, 1, [0, 0, 0, 0])); expect(b[1]).toBe(true); expect(b[2]).toBe(262); near(b[0], -0.731, 5e-4); has(3, '**262**'); has(3, '−0.731 m');
    near(262 * DT, 1.31, 1e-9); has(3, '(1.31 s)');
    const c = walk(sine(0.3, 0.3, 1, [0, P, P, 0])); near(c[0], 0, 1e-9); has(3, '**0.000 m**');
    expect(5 * 3 * 3 * 4).toBe(180); has(3, '180 slider settings');
    expect(4 * DT).toBeCloseTo(0.02, 12); has(3, '4 × 0.005 s = 20 ms');
  });
  it('Go further: unseen worlds slope creep (same physics)', () => {
    const r = walk(() => new Array(8).fill(0), 5, DT, 10); near(r[0], -0.302, 5e-4); expect(r[1]).toBe(false); has(7, '**0.302 m**');
    near((TOTAL_MASS * G * Math.sin(P / 18)) / (4 * CT), 0.068, 5e-4); has(7, '0.068 m/s'); near((Math.atan(0.8) * 180) / P, 38.7, 0.05);
  });
});

describe('steps 5 and 6, and Go further: policy gradient (pinned)', () => {
  it('network numbers are quoted', () => {
    expect(8 * 16 + 16 + 16 * 4 + 4).toBe(212); has(4, '**212**'); expect(6 * 4).toBe(24); has(4, '6 × 4 = 24');
    for (const v of ['**0.122182**', '**1.340052**', '**−0.07564363**', '**0.05815532**', '**1.5e-10**', '**2.2e-4**', '**2.2e-8**', '**4.4e-12**', '3.2e-8', '**3.7e-5**']) has(4, v);
    near(REF.gW2_00 * 24, 1.3957, 5e-5); has(4, '1.3957'); expect(REF.worstFD).toBeLessThan(1e-6);
    expect(REF.torch64).toBeLessThan(1e-15); expect(REF.torch32).toBeLessThan(1e-6); near(1e-6 / REF.torch32, 5, 0.3); has(6, 'about **1e-16**'); has(6, 'about 2e-7');
  });
  it('sense, targets and the first scores', () => {
    has(5, '[0.3043, −0.1164, −0.3043, 0.1164, −0.1115, −0.0148, 0.1115, 0.0148]');
    near(REF.targets0[2], -REF.targets0[0], 1e-12); near(REF.targets0[3], -REF.targets0[1], 1e-12); near(REF.targets0[6], -REF.targets0[4], 1e-12);
    has(5, '**(−2.296, −2.296, False, 1000)**'); has(5, '0.62 m (fell), −2.72 m (fell), −1.06 m, 2.29 m (fell)');
    near((0.6 * 180) / P, 34.4, 0.05); has(5, 'at most 34°');
  });
  it('evolution: curve, seeds, snapshots', () => {
    has(5, '**0 10718 −1.6 False**'); has(5, '**1 23401 −0.63 True**'); has(5, '**2 38094 −0.64 False**'); has(5, '**569,349**'); has(5, '**4.868 m**');
    expect(REF.es.first[0][0]).toBe(10718); expect(REF.es.steps0).toBe(REF.esSteps[0]);
    has(5, '**11.50, 14.34, 16.25, 11.48 m**'); for (const v of ['**−2.30 m**', '**5.53 m**', '**0.78 m**', '**10.85 m**']) has(5, v);
    near(median(REF.es.final), 11.497, 1e-9); has(6, 'median **11.50 m**'); has(6, '**4.87 to 16.25 m**');
    expect(50 * 300 * 1000).toBe(15_000_000); has(5, '**15 million**');
  });
  it('policy gradient and comparison', () => {
    has(6, '**(2000, 8)**'); has(6, '**(2000, 4)**'); has(6, '**−2.041**'); has(6, '**650,831**'); has(6, '**5.80 m**'); has(6, '**0.38, −0.32, 0.18, 1.73 m**');
    near(median(REF.pg.final), 0.383, 1e-9); has(6, 'median **0.38 m**'); has(6, '**−0.32 to 5.80 m**');
  });
});

describe('Go further: unseen worlds (guide step 8)', () => {
  it('tables, drops and the cost of randomising', () => {
    const [flat, slope, steps, fric] = REF.unseen.es;
    near(median(REF.es.final), flat, 0.005);
    near((100 * (flat - slope)) / flat, 17, 0.5); near((100 * (flat - steps)) / flat, 82, 0.5); expect(fric).toBeGreaterThan(flat);
    for (const v of ['Flat **11.50 m** (1/5 fell)', 'Slope **9.55 m** (2/5 fell), a 17% drop', 'Steps **2.08 m** (**5/5 fell**), an 82% drop', 'Low friction **12.75 m** (0/5 fell)']) has(7, v);
    has(7, 'medians 0.38, 0.01, 0.13 and 0.33 m');
    near((100 * (flat - REF.unseen.dr[0])) / flat, 43, 0.5); has(7, 'flat **6.55 m** (2/5 fell), slope 0.27 m (4/5), steps 1.02 m (5/5), low friction 9.17 m (0/5)'); has(7, '**cost 43%**');
    near((0.8 * 2) / 3, 0.5333, 5e-5);
    expect(REF.esFell.filter(Boolean).length).toBe(REF.unseen.esFalls[0]);   // the flat row is page 7's five seeds
  });
});

describe('page 7 (guide step 9): five seeds, the best walker and the write-up', () => {
  it('five seeds: median, spread, falls and cost', () => {
    const fin = REF.es.final;
    near(median(fin), 11.497, 1e-9); near(Math.min(...fin), 4.868, 1e-9); near(Math.max(...fin), 16.254, 1e-9);
    has(8, '**4.87 (fell), 11.50, 14.34, 16.25, 11.48 m**'); has(8, 'median **11.50 m**'); has(8, 'spread **4.87 to 16.25 m**'); has(8, '1 of 5 fell');
    expect(REF.esFell.filter(Boolean).length).toBe(1);
    const total = REF.esSteps.reduce((a, b) => a + b, 0);
    expect(total).toBe(2_743_418); has(8, '**2,743,418**'); near(total / 1e6, 2.7, 0.05); has(8, 'about 2.7 million');
    near(median(fin) / 0.887, 13, 0.05); has(8, 'about **13 times**');
    expect(Math.min(...REF.esSteps)).toBe(REF.stepsRange[0]); expect(Math.max(...REF.esSteps)).toBe(REF.stepsRange[1]); has(8, '(503,492 to 584,514)');
    expect(Math.max(...REF.esSteps)).toBeLessThan(600_000);   // the 0 to 600,000 grid covers every seed
  });
  it('the median plot', () => {
    expect(REF.medGrid.maxTo320k).toBeLessThan(9); has(8, 'below 9 m up to 320,000 steps');
    has(8, '**11.07 m** at 330,000'); near(REF.medGrid.end, median(REF.es.final), 1e-9); has(8, 'ends at **11.50 m**');
    near(REF.medGrid.bandEnd[0], Math.min(...REF.es.final), 1e-9); near(REF.medGrid.bandEnd[1], Math.max(...REF.es.final), 1e-9);
    expect(Math.min(...REF.firstPast10)).toBe(12); expect(Math.max(...REF.firstPast10)).toBe(25); has(8, 'between generation 12 and 25');
    expect((600_000 - 0) / (61 - 1)).toBe(10_000);
  });
  it('half time step: every gait still walks', () => {
    has(8, '**9.40, 9.68, 12.42, 16.16, 9.65 m**'); REF.halfDt.forEach(v => expect(v).toBeGreaterThan(9));
    has(8, 'At dt 0.005: 4.87 (fell), 11.50, 14.34, 16.25, 11.48 m'); has(8, 'none falling');
  });
  it('the finish: the best walker for 10 s', () => {
    const best = REF.es.final.indexOf(Math.max(...REF.es.final)); expect(best).toBe(3); has(8, 'runs/es_seed3.npy'); has(8, 'seed 3 (16.25 m in 5 s)');
    const [d, fell, n] = REF.play10[3]; expect(fell).toBe(false); expect(n).toBe(Math.round(10 / DT)); has(8, '**(34.78, False, 2000)**');
    expect(d).toBeGreaterThan(2 * REF.es.final[3]); has(8, 'more than twice its 5 s distance');
    near(d / 0.887, 39, 0.5); has(8, 'about **39 times**');
    near(REF.play10[1][0], 26.03, 1e-9); has(8, 'Seed 1 goes 26.03 m');
    expect(REF.play10[4][1]).toBe(true); near(REF.play10[4][2] * DT, 8.9, 0.05); has(8, 'seed 4 falls after 1,785 steps (8.9 s)');
    near(REF.play10[0][0], REF.es.final[0], 1e-9);   // seed 0 falls inside the first 5 s either way
    expect(GD.steps[8].see).toContain('34.78 m in 10 s');
    for (const v of ['4.87 (fell), 11.50, 14.34, 16.25 and 11.48 m', 'median of 11.50 m', '0.887 m']) expect(GD.steps[8].hint).toContain(v);
  });
  it('the short write-up quotes the main-path numbers', () => {
    const w = JSON.stringify(TASKS[8].at(-2));
    expect(TASKS[8].at(-2)!.task).toMatch(/short README/);
    for (const v of ['1.41918 s vs 1.41850 s', '4e-7', '30.97° and 38.67°', '1.5e-10', '**5 passed**', 'figures/es_seeds.png', '**11.50 m**', '4.87 to 16.25 m', '**0.887 m**', '**34.78 m**', 'Limits']) expect(w, v).toContain(v);
    near(slideAngle(0.6), 30.97, 0.005); near(slideAngle(0.8), 38.67, 0.005);
    expect(w).not.toMatch(/policy gradient|PyTorch|unseen/);
  });
});
