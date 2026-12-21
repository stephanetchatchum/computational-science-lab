/**
 * Numbers in the n3p2 (Landing on a Comet) build task cards, src/content/v3/tasks/n3p2.ts.
 * Closed-form numbers are recomputed here. Numbers that depend on NumPy's random cloud (make_elements(5000, seed=1))
 * and the adaptive flights come from the Python reference run of the cards' code (numpy 2.5) and are pinned in REF;
 * the tests check the cards quote them and that they agree with each other and with the hand formulas.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n3p2';
import { GUIDES_V3 } from '../src/content/v3/index';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(tol);
const stepText = (i: number) => JSON.stringify(TASKS[i]);
const has = (i: number, s: string) => expect(stepText(i), `step ${i + 1} should quote ${s}`).toContain(s);

const G = 6.674e-11, M = 9.982e12, R = 1650, GM = G * M, g = GM / R ** 2;
const LOBES: [number[], number][] = [[[-500, 0, 0], 1500], [[1700, 0, 0], 1000]];
const dist = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));
const height = (p: number[]) => Math.min(...LOBES.map(([c, r]) => dist(p, c) - r));
const TARGET = [-500, 1500, 0];

/** Python reference run (the cards' code). */
const REF = {
  kept: 2171, com: [-10.05, -3.29, 29.14], gTop: 2.479e-4, gTopY: -2.474e-4,
  roundCloud: -0.00975, farAlong: 0.0107, farSide: -0.0048, leanNeck: 12.17, leanTop500: 9.30,
  drop1: { t: 89.89, v: 0.0223 }, drop10: { t: 286.54, v: 0.0702 },
  hops05: [0.2498, 0.0624], settle05: { n: 5, t: 258.15 }, hop06: 0.3597,
  philae45: { top: 109.0, t: 2603.5, land: [344.3, 1239.8, 6.3], n: 12, rest: [882.7, 547.6, 195.9] },
  philae0: { top: 142.1, t: 2355.8 },
  miss1600: { lo: -33.9, hi: 40.9 }, halvings: [[0, 3.38], [-25, -15.25], [-12.5, -5.94], [-6.25, -1.28]], push1600: -4.526,
  mission: { t1: 757.4, v1: 0.2187, n: 8, settleT: 2540.4, rest: [-484.54, 1499.74, -23.21] },
  arrive: { 3500: 0.658, 2000: 0.4292, 1800: 0.3505, 1700: 0.2956 }, rest1700: 49.0,
  sens1600: { v: 0.745, pos: 0.957, spin: 8.38 }, sens3500: { v: 5.73 }, land1600z: -0.905,
  dropNoLine: { t: 90.72, h: -0.0186 }, adaptive: { y: 0.76751, used: 0.26460, next: 0.25946 }, philaeSettle: 6000.9,
  // page 7 (guide step 8): main.py flies the step 6 answer with fly_bounces(log=path); SPEED_UP = path[-1][0] / 20
  finish: { flights: 15, pathEnd: 2539.67, hop2Top: 24.70, hit1Dist: 0.905 },
  high3500: { push: -22.391, n: 10, rest: 482.6, v1: 0.658, hit1Dist: 11.6, hop2Top: 266.8, pathEnd: 13519.8, t1: 7190.4 },
};

describe('n3p2 tasks: structure', () => {
  it('one list per guide step, 8 steps, each ending with the Git save', () => {
    expect(TASKS.length).toBe(GUIDES_V3.n3p2.steps.length); expect(TASKS.length).toBe(8);
    TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.'));
  });
  it('uses the guide\'s file names and keeps names consistent', () => {
    const all = JSON.stringify(TASKS);
    for (const [f] of (GUIDES_V3.n3p2.files ?? []) as [string, string][]) if (f.endsWith('.py')) expect(all, f).toContain(f.replace('src/', '').replace('tests/', ''));
    for (const n of ['make_elements', 'ELEMENTS', 'height_above', 'TARGET_RADIUS', 'surface_gravity', 'escape_speed', 'gravity_at', 'rk4_step', 'adaptive_step', 'rates', 'fly_bounces', 'normal_at', 'bounce(', 'release_state', 'miss(', 'bisect(', 'success(', 'land(', 'python -m pytest -q tests/test_comet.py', 'python -m src.main', 'python -m src.shoot', 'python -m src.sensitivity']) expect(all, n).toContain(n);
  });
});

describe('step 1 and 2: the comet and its weak gravity', () => {
  it('element mass, spin rate, heights', () => {
    near(M / REF.kept, 4.598e9, 0.001e9); has(0, '**2171**'); has(0, '**4.598e9**');
    near(360 / (12.4 * 3600) * 1000, 8.06, 0.005); near(12.4 * 3600 / 1000, 44.6, 0.05); has(0, '**8.06°**');
    expect(height([-500, 1600, 0])).toBe(100); expect(height([1700, 0, 0])).toBe(-1000); expect(height(TARGET)).toBe(0);
    has(0, '**100.0**'); has(0, '**−1000.0**');
    near(12.4 * 3600, 44640, 0); has(0, '**44,640 s**'); near(2700 - -2000, 4700, 0); has(0, '**4.7 km**'); has(0, '**100 m**');
  });
  it('hand numbers', () => {
    near(g, 2.447e-4, 5e-8); near(9.81 / g, 40090, 10); near(Math.sqrt(2 * GM / R), 0.899, 0.0005); near(Math.sqrt(2 * GM / R) * 3.6, 3.24, 0.005);
    near(100 * g, 0.0245, 0.00005); near(100 * g / 9.81 * 1000, 2.5, 0.01);
    for (const s of ['**2.447e-4 m/s²**', '**0.899 m/s**', '**3.24 km/h**', '**0.0245 N**', '**2.5 g**', '**0.8986...**']) has(1, s);
  });
  it('the first run is an ImportError (body.py exists), naming surface_gravity, then gravity_at', () => {
    has(1, 'ImportError: cannot import name \'surface_gravity\''); has(1, 'cannot import name \'gravity_at\''); has(1, '**1 error**');
  });
});

describe('step 3: shape gravity', () => {
  it('pull at the top and the ten-radii checks', () => {
    near(REF.gTop / g, 1.013, 0.002); has(2, '**2.48e-4**'); has(2, '**3 passed**'); has(2, '**0.97%**');
    expect(Math.abs(REF.roundCloud)).toBeLessThan(0.01);
    near(GM / 16500 ** 2, 2.447e-6, 1e-9);
    has(2, '**+1.07%**'); has(2, '**−0.48%**'); has(2, '(−10, −3, 29)');
    has(2, '**12.2°**'); has(2, '**9.3°**');
  });
});

describe('step 4: the drop', () => {
  it('hand and simulated drops agree within 1%', () => {
    near(Math.sqrt(2 / g), 90.4, 0.05); near(Math.sqrt(2 * g), 0.0221, 0.00005); near(Math.sqrt(20 / g), 285.9, 0.05);
    expect(Math.abs(REF.drop1.t / Math.sqrt(2 / g) - 1)).toBeLessThan(0.01); expect(Math.abs(REF.drop10.t / Math.sqrt(20 / g) - 1)).toBeLessThan(0.01);
    near(REF.drop10.v / REF.drop1.v, Math.sqrt(10), 0.05);
    has(3, '**89.9 s**'); has(3, '**0.0223 m/s**'); has(3, '**286.5 s**'); has(3, '**0.0702 m/s**');
  });
  it('one RK4 step on y\' = -y, and the rates', () => {
    const f = (y: number) => -y, h = 0.1, k1 = f(1), k2 = f(1 + h / 2 * k1), k3 = f(1 + h / 2 * k2), k4 = f(1 + h * k3);
    near(1 + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), 0.9048375, 5e-8); has(3, '**[0.9048375]**');
    has(3, '**−2.47e-4**'); near(REF.gTopY, -2.47e-4, 0.005e-4);
  });
});

describe('step 4: the split cards', () => {
  it('adaptive step on y\' = -y, and the first point under the ground', () => {
    near(Math.exp(-REF.adaptive.used), REF.adaptive.y, 5e-6); has(3, '**[0.7675]**'); has(3, '**0.2646**'); has(3, '**0.259**');
    expect(REF.dropNoLine.t).toBeGreaterThan(REF.drop1.t); has(3, '**90.7 s**'); has(3, '**−0.019**'); has(3, '**2 cm**');
    near(1 / 0.04 * 0.03, 0.75, 1e-12);
  });
});

describe('step 5: bouncing', () => {
  const bounce = (v: number[], n: number[], e: number) => { const vn = v.reduce((s, x, i) => s + x * n[i], 0); return v.map((x, i) => x - vn * n[i] - e * vn * n[i]); };
  it('the lesson example and the card check', () => {
    bounce([0.3, -0.4], [0, 1], 0.5).forEach((v, i) => near(v, [0.3, 0.2][i], 1e-12));
    const b = bounce([0.2, -0.6, 0], [0, 1, 0], 0.5); b.forEach((v, i) => near(v, [0.2, 0.3, 0][i], 1e-12));
    near(Math.hypot(...b), 0.361, 0.0005); has(4, '**0.361 m/s**');
  });
  it('hop heights follow e²', () => {
    near(REF.hops05[0], 0.25, 0.001); near(REF.hops05[1], 0.0625, 0.001); near(REF.hop06, 0.36, 0.001);
    has(4, '**0.2498 m**'); has(4, '**0.0624 m**'); has(4, '**0.3597 m**'); has(4, '**258 s**');
  });
  it('Philae-like runs', () => {
    const v = 0.25, tUp = 2 * v / g, hUp = v * v / (2 * g);
    expect(REF.philae0.t).toBeGreaterThan(tUp); expect(REF.philae0.top).toBeGreaterThan(hUp); // gravity weakens with height
    near(dist(REF.philae45.land, TARGET), 883.5, 0.5); near(REF.philae45.t / 60, 43, 0.5);
    expect(height(REF.philae45.land)).toBeGreaterThan(-1); expect(dist(REF.philae45.land, LOBES[0][0])).toBeLessThan(1501);
    const vin = 0.5 * Math.SQRT1_2, vOutN = 0.5 * vin; near(vOutN, 0.177, 0.0005); near(Math.hypot(vin, vOutN), 0.395, 0.0005);
    has(4, '**0.177 m/s**'); has(4, '0.395 m/s'); expect(stepText(4)).not.toContain('leaves at 0.25 m/s along the normal');
    near(REF.philaeSettle / 1000, 6, 0.05); has(4, '**6,000 s**');
    // normal_at check: (400, 1200, 0) is on the big lobe, nearer it than the small one
    near(dist([400, 1200, 0], [-500, 0, 0]), 1500, 1e-9); expect(dist([400, 1200, 0], [1700, 0, 0]) - 1000).toBeGreaterThan(0); has(4, '**[0.6, 0.8, 0]**');
    for (const s of ['**109 m**', '**2,604 s (43 min)**', '**884 m**', '**12**', '(883, 548, 196)', '**142 m**', '**2,356 s**']) has(4, s);
  });
});

describe('step 6: the shooting method', () => {
  it('bracket, halvings and the answer', () => {
    expect(REF.miss1600.lo * REF.miss1600.hi).toBeLessThan(0);
    has(5, '**−33.9**'); has(5, '**+40.9**');
    // each halving keeps the half where the sign changes, and the answer lies in the last bracket
    expect(REF.push1600).toBeGreaterThan(-6.25); expect(REF.push1600).toBeLessThan(0);
    for (const s of ['(miss **+3.38**)', '(**−15.25**)', '(**−5.94**)', '(**−1.28**)', '**−4.53 mm/s**']) has(5, s);
  });
  it('the forward check and the height scan', () => {
    near(dist(REF.mission.rest, TARGET), 27.9, 0.05); expect(REF.mission.v1).toBeLessThan(0.3);
    has(5, '**757 s**'); has(5, '**0.219 m/s**'); has(5, '**2,540 s**'); has(5, '**27.9 m**'); has(5, '7 more times'); expect(REF.mission.n - 1).toBe(7);
    expect(REF.arrive[1800]).toBeGreaterThan(0.3); expect(REF.arrive[1700]).toBeLessThan(0.3);
    near(REF.arrive[1700] / REF.mission.v1, Math.sqrt(200 / 100), 0.2); // roughly √height above the surface
    // bisect on x² − 2 over [0, 2] with tol 0.01: 8 halvings, width 2/256
    let lo = 0, hi = 2; const f = (x: number) => x * x - 2; let flo = f(lo);
    while (hi - lo > 0.01) { const mid = (lo + hi) / 2, fm = f(mid); if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; } }
    expect((lo + hi) / 2).toBe(1.41796875); has(5, '**1.41796875**'); has(5, '**1.418**');
    near(Math.abs(REF.miss1600.lo), 34, 0.2); has(5, '**34 m**'); has(5, '**41 m**');
    for (const s of ['0.658 m/s', '(0.429 m/s)', '(0.351 m/s)', '(0.296 m/s)', '**49.0 m**', '**200 m**']) has(5, s);
    expect(REF.rest1700).toBeLessThan(50);
  });
});

describe('step 7: sensitivity', () => {
  it('quoted numbers and the arc rule for spin', () => {
    near(500 * Math.PI / 180, 8.73, 0.005); near(REF.sens1600.spin, 8.73, 0.5);
    expect(REF.sens3500.v).toBeGreaterThan(REF.sens1600.v);
    has(6, '**0.75 m per mm/s**'); has(6, '**5.7 m per mm/s**'); has(6, '**0.96 m per m**'); has(6, '**8.4 m per degree**'); has(6, '8.7 m'); has(6, '**0.9 m**'); near(Math.abs(REF.land1600z), 0.9, 0.01);
  });
});

describe('step 8 (page 7): the finish, the landing that stays', () => {
  it('the mission run, the 20-second replay and the green target', () => {
    // bisection over [-50, 50] to a gap under 0.01: 14 halvings plus f(lo)
    let w = 100, k = 0; while (w > 0.01) { w /= 2; k++; } expect(k + 1).toBe(REF.finish.flights);
    has(7, '**15**'); has(7, '**−4.526**'); has(7, '**−4.53 mm/s**'); near(REF.push1600, -4.526, 0.0005);
    expect(REF.mission.n).toBe(8); has(7, '**8**');
    near(dist(REF.mission.rest, TARGET), 27.9, 0.05); expect(dist(REF.mission.rest, TARGET)).toBeLessThan(50); has(7, '**27.9 m**'); has(7, '**27.9**');
    near(REF.finish.pathEnd, REF.mission.settleT, 1); has(7, '**2,540 s**');
    const su = REF.finish.pathEnd / 20; near(su, 127, 0.5); has(7, '**127**'); has(7, '**20 s**');
    near(REF.mission.t1 / su, 6, 0.1); has(7, '**6 s**'); near(REF.finish.hop2Top, 25, 0.5); has(7, '**25 m**');
    near(REF.finish.pathEnd / 1000, 2.5, 0.05); has(7, 'about 2.5 s');
    has(7, '**0.219 m/s**'); near(REF.mission.v1, 0.219, 0.0005); expect(REF.finish.hit1Dist).toBeLessThan(50);
  });
  it('the same aim from 2 km up bounces away', () => {
    has(7, '**−22.39 mm/s**'); has(7, '**−22.39**'); near(REF.high3500.push, -22.39, 0.005);
    near(REF.high3500.v1, REF.arrive[3500], 0.001); has(7, '**0.658 m/s**');
    expect(REF.high3500.hit1Dist).toBeLessThan(50); expect(REF.high3500.rest).toBeGreaterThan(50);
    has(7, '**267 m**'); near(REF.high3500.hop2Top, 267, 0.5); has(7, '**483 m**'); has(7, '**483**'); near(REF.high3500.rest, 483, 0.5);
    has(7, '**10** touchdowns'); has(7, '**10**');
    has(7, '**13,520 s**'); near(REF.high3500.pathEnd, 13520, 0.5); has(7, '**676**'); near(REF.high3500.pathEnd / 20, 676, 0.5);
    near(REF.high3500.t1 / (REF.high3500.pathEnd / 20), 11, 0.4); has(7, '**11 s**');
    near(3500 - 1500, 2000, 0); has(7, '**2,000 m**');
  });
  it('the write-up quotes the main-path numbers only', () => {
    for (const s of ['**3 passed**', '89.9 s', '90.4 s', '0.2498 m', '0.0624 m', '2.447e-4', '0.899 m/s', '**200 m**', 'qualitative reference, not a validation']) has(7, s);
    expect(TASKS[7].at(-3)!.task).toMatch(/README/);
  });
});

/* ------------------------------------------------------------------ the one-week main path */
// Main path: guide steps 1 to 6 and 8, shown as pages 1 to 7. Guide step 7 is the Go further extra "sensitivity", called by name.
const MAIN = [1, 2, 3, 4, 5, 6, 8];
const PAGE: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 8: 7 };
const EXTRA_NAME: Record<number, string> = { 7: 'sensitivity' };
const COMMIT = (n: number) => (PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `);
const steps = () => GUIDES_V3.n3p2.steps;

describe('n3p2 is one week: the main path', () => {
  it('main steps and the extra are marked, and the main path is 50 to 75 cards', () => {
    for (const n of MAIN) expect(steps()[n - 1].extra, `step ${n}`).toBeFalsy();
    expect(steps()[6].extra).toBeTruthy();
    expect(steps().filter(s => !s.extra).length).toBe(7);
    const cards = MAIN.reduce((sum, n) => sum + TASKS[n - 1].length, 0);
    expect(cards).toBe(51); expect(cards).toBeGreaterThanOrEqual(50); expect(cards).toBeLessThanOrEqual(75);
    expect(9 + 8 + 5 + 8 + 7 + 7 + 7).toBe(51); expect(TASKS[7].length).toBe(7);
  });
  it('every step has 2 to 9 cards and ends with a page-numbered Git commit; the extra commits by name', () => {
    for (let n = 1; n <= 8; n++) {
      const t = TASKS[n - 1];
      expect(t.length, `step ${n}`).toBeGreaterThanOrEqual(2); expect(t.length, `step ${n}`).toBeLessThanOrEqual(9);
      expect(t[t.length - 1].pattern, `step ${n}`).toContain(COMMIT(n));
    }
    expect(TASKS[7].at(-1)!.pattern).toContain('"Step 7: ');
    expect(TASKS[6].at(-1)!.pattern).toContain('"Go further, sensitivity: ');
    expect(JSON.stringify(TASKS)).not.toContain('"Step 8: ');
  });
  it('the main path never leans on the extra: no sensitivity functions, numbers or commands', () => {
    for (const n of MAIN) {
      const text = JSON.stringify(TASKS[n - 1]) + JSON.stringify({ ...steps()[n - 1], tasks: undefined, lessons: undefined });
      expect(text, `step ${n}`).not.toMatch(/\bland\(|\bper\(|\bspin\(|python -m src\.sensitivity|m per mm\/s|per degree|0\.75 m|0\.96 m|8\.4 m|5\.7 m|sensitivity table/);
    }
  });
  it('every learner-visible "step N" is a page number (1 to 7); the extra is called by name', () => {
    const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' ? undefined : v));
    for (const [i, st] of steps().entries()) {
      for (const m of (strip(TASKS[i]) + strip({ ...st, tasks: undefined, lessons: undefined })).matchAll(/[Ss]teps? (\d+)/g)) expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(7);
    }
    expect(JSON.stringify(steps()[7])).toContain('Go further: sensitivity');
  });
  it('the extra that builds on main-path work says so first', () => {
    expect(TASKS[6][0].goal).toMatch(/^You already have/); expect(TASKS[6][0].goal).toContain('step 6'); expect(TASKS[6][0].goal).toContain('step 7');
    expect(steps()[6].do[0]).toMatch(/^You already have/);
  });
  it('test counts: 3 on the main path, and the extra adds none', () => {
    has(2, '**3 passed**'); has(7, '**3 passed**');
    expect(JSON.stringify(TASKS)).not.toMatch(/[4-9] passed/);
    expect((GUIDES_V3.n3p2.steps[2].see ?? '')).toContain('**3 passed**');
  });
  it('the finish: the guide\'s last main step ends on the landing that stays', () => {
    const last = steps()[7];
    expect(last.t).toMatch(/Land on the target/);
    expect(last.run).toBe('python -m src.main');
    for (const s of ['−4.53 mm/s', '757 s', '0.219 m/s', '27.9 m', 'turns green', '0.658 m/s', '483 m']) expect(last.see).toContain(s);
    const done = (GUIDES_V3.n3p2.done ?? []).join(' ');
    expect(done).toContain('27.9 m'); expect(done).toContain('Go further (optional): sensitivity');
    expect(TASKS[7][2].task).toMatch(/green/);
  });
});

describe('n3p2 spec: one week', () => {
  it('time, and extra-only promises marked Go further', async () => {
    const { PROJECTS_V3 } = await import('../src/content/v3/index');
    const p = PROJECTS_V3.find(x => x.id === 'n3p2')!;
    expect(p.time).toBe('1 week, about 10 h'); expect(p.time).toContain('week');
    for (const m of p.milestones ?? []) if (/[Ss]ensitivity/.test(m)) expect(m).toMatch(/^Go further/);
    for (const c of p.concepts.math) if (/[Ss]ensitivity/.test(c)) expect(c).toMatch(/^Go further/);
    for (const v of p.validation ?? []) expect(v).not.toMatch(/[Ss]ensitivity|per mm\/s/);
    expect(p.problem).toContain('Go further (optional): report sensitivity');
    expect(p.deliverableType).not.toMatch(/sensitivity/);
    for (const s of ['27.9 m', '0.219 m/s', '0.658 m/s', '483 m']) expect(p.problem).toContain(s);
  });
});
