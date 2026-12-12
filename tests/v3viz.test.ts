import { describe, expect, it } from 'vitest';
import { VIZ } from '../src/content/legacy/viz.js';
import { CONCEPTS_01, trimSpeed, sinkRate, cornerLimit, stoppingDistance, tyreTemp, noDragRange, missAfter, overshootFor, dampingFrom } from '../src/lab/v3/concepts01';
import { CONCEPTS_2, SOUND, layoutCondition } from '../src/lab/v3/concepts2';
import { CONCEPTS_3, turnAngle, r0siwr, stepRK4, energy } from '../src/lab/v3/concepts3';
import { CONCEPTS_45, waveSpeed, cflDt, footprint, gsdMm, grassStep, walkSpeed, cubicRoots } from '../src/lab/v3/concepts45';
import { CORE_PATH_V3 } from '../src/content/v3';
import { V3_STEP_VISUALS } from '../src/content/v3/visuals';
import { GUIDES_V3 } from '../src/content/v3';

describe('v3 concept visuals', () => {
  it('every widget is registered', () => {
    for (const n of [...CONCEPTS_01, ...CONCEPTS_2, ...CONCEPTS_3, ...CONCEPTS_45]) expect(VIZ[n], n).toBeTruthy();
  });
  it('every attached visual names a registered widget and a real step', () => {
    for (const [pid, map] of Object.entries(V3_STEP_VISUALS)) {
      const g = GUIDES_V3[pid]; expect(g, pid).toBeTruthy();
      for (const [i, v] of Object.entries(map)) {
        expect(VIZ[v.widget], `${pid}:${v.widget}`).toBeTruthy();
        expect(Number(i), `${pid} step ${i}`).toBeLessThan(g.steps.length);
        expect(v.caption.length).toBeGreaterThan(40);
      }
    }
  });
  it('every core-path project has at least one visual', () => {
    for (const id of CORE_PATH_V3) {
      const m = V3_STEP_VISUALS[id];
      expect(m, id).toBeTruthy();
      expect(Object.keys(m).length, id).toBeGreaterThan(0);
    }
  });

  it('the formulas match the verified numbers in the guides', () => {
    // Sonar: a millisecond of timing error is 1.5 m of range.
    expect(SOUND * 0.001).toBeCloseTo(1.5, 12);
    // Hydrophone geometry: spread out is well conditioned, collinear is singular.
    const target: [number, number, number] = [0, 0, -2000];
    const spread: [number, number, number][] = [[-3000, -3000, 0], [3000, -3000, 0], [0, 3000, 0], [0, 0, 0]];
    const line: [number, number, number][] = [[-3000, 0, 0], [-1000, 0, 0], [1000, 0, 0], [3000, 0, 0]];
    expect(layoutCondition(spread, target)).toBeLessThan(2);
    expect(layoutCondition(line, target)).toBeGreaterThan(1e6);
    // Turn angles from the guide: 92.3, 49.6 and 30.9 degrees.
    expect(turnAngle(0.4, 0.121)).toBeCloseTo(92.3, 0);
    expect(turnAngle(0.6, 0.192)).toBeCloseTo(49.6, 0);
    expect(turnAngle(0.6, 0.382)).toBeCloseTo(30.9, 0);
    // SIWR R0 for the guide's test parameters.
    expect(r0siwr(0.25, 0.5, 0.25, 0.1, 0.2)).toBeCloseTo(2, 12);
    // Long-wave speed and the CFL limit.
    expect(waveSpeed(4000)).toBeCloseTo(198.09, 1);
    expect(cflDt(1000, 4000)).toBeCloseTo(5.048, 2);
  });

  it('RK4 holds the exact circular orbit, as the guide promises', () => {
    const v = Math.sqrt(0.2);
    let y: [number, number, number, number, number, number] = [5, 0, 0, 0, v, 0];
    const e0 = energy(y);
    let worst = 0;
    for (let i = 0; i < 7000; i++) { y = stepRK4(y, 0.01); worst = Math.max(worst, Math.abs(Math.hypot(y[0], y[1], y[2]) - 5)); }
    expect(worst).toBeLessThan(1e-9);
    expect(Math.abs(energy(y) - e0) / Math.abs(e0)).toBeLessThan(1e-9);
  });

  it('the Stage 0 widgets reproduce the guides verified numbers', () => {
    // Aircraft: stall speed, glide ratio and sink rate on a 3-degree slope.
    expect(trimSpeed(2200, 16, 1.6)).toBeCloseTo(37.10, 1);
    expect(sinkRate(70, 3)).toBeCloseTo(3.664, 3);
    // Car: the friction limit, dry and wet, and stopping distances from 30 m/s.
    expect(cornerLimit(1.0, 50)).toBeCloseTo(22.147, 2);
    expect(cornerLimit(0.4, 50)).toBeCloseTo(14.007, 2);
    expect(stoppingDistance(30, 1.0)).toBeCloseTo(45.87, 1);
    expect(stoppingDistance(30, 0.4)).toBeCloseTo(114.68, 1);
    // Tyre temperature follows the analytic exponential.
    const run = (dt: number) => { let T = 20; for (let i = 0; i < Math.round(20 / dt); i++) T = tyreTemp(T, 90, 0.12, dt); return T; };
    const exact = 90 + (20 - 90) * Math.exp(-0.12 * 20);
    expect(exact).toBeCloseTo(83.65, 2);
    expect(run(0.001)).toBeCloseTo(exact, 2);
    // First order: halving the step halves the error.
    expect(Math.abs(run(0.02) - exact) / Math.abs(run(0.01) - exact)).toBeCloseTo(2, 1);
  });
  it('animated widgets advance when the slider value arrives as a string', async () => {
    // Regression: solverrace compared P.dt (a string from the slider) against a stored number,
    // so it reset on every frame and the simulation never progressed.
    const spec = VIZ.solverrace;
    const { makeCtx } = await import('../src/content/legacy/viz.js');
    const canvas = document.createElement('canvas');
    canvas.width = 600; canvas.height = 340;
    const c = makeCtx(canvas);
    const P: Record<string, unknown> = { dt: '0.15' };   // as the engine supplies it
    const S = spec.init(P, c);
    for (let i = 0; i < 120; i++) spec.step!(S, 1 / 60, P, c);
    const rEuler = Math.hypot(S.e[0], S.e[1], S.e[2]);
    const rRk4 = Math.hypot(S.r[0], S.r[1], S.r[2]);
    expect(rEuler, 'Euler must drift outward').toBeGreaterThan(5.001);
    expect(Math.abs(rRk4 - 5), 'RK4 must hold the circle').toBeLessThan(1e-6);
  });

  it('the root locus crosses the axis exactly where Routh says', () => {
    // s^3 + 3s^2 + 2s + K: marginally stable at K = 6 with poles at -3 and +/- j sqrt(2).
    const at6 = cubicRoots(1, 3, 2, 6);
    expect(at6[0][0]).toBeCloseTo(-3, 6);
    expect(Math.abs(at6[1][0])).toBeLessThan(1e-6);
    expect(Math.abs(Math.abs(at6[1][1]) - Math.SQRT2)).toBeLessThan(1e-6);
    // Stable below, unstable above.
    expect(Math.max(...cubicRoots(1, 3, 2, 4).map(r => r[0]))).toBeLessThan(0);
    expect(Math.max(...cubicRoots(1, 3, 2, 8).map(r => r[0]))).toBeGreaterThan(0);
    // The gain margin the guide quotes at the design gain: 6/2 = 3 = 9.54 dB.
    expect(20 * Math.log10(6 / 2)).toBeCloseTo(9.54, 2);
    // Roots must reproduce the polynomial they came from.
    for (const K of [1, 2.5, 6, 11]) {
      const r = cubicRoots(1, 3, 2, K);
      const sum = r.reduce((a, x) => a + x[0], 0);
      const prod = r.reduce((a, x) => a * Math.hypot(x[0], x[1]), 1);
      expect(sum, 'sum of roots is -b/a').toBeCloseTo(-3, 6);
      expect(prod, 'product of root magnitudes is |d/a|').toBeCloseTo(K, 5);
    }
  });

  it('the PID widget agrees with the second-order overshoot formula', async () => {
    // The textbook values the autoland guide quotes as VERIFIED.
    expect(overshootFor(0.5) * 100).toBeCloseTo(16.30, 2);
    expect(overshootFor(0.707) * 100).toBeCloseTo(4.33, 2);
    expect(overshootFor(0.8) * 100).toBeCloseTo(1.52, 2);
    expect(overshootFor(1)).toBe(0);
    expect(dampingFrom(1.2, 1.4)).toBeCloseTo(0.6390, 4);
    // And the simulation itself must reproduce the formula with no integral term,
    // which is the check the guide asks the learner to run.
    const { makeCtx } = await import('../src/content/legacy/viz.js');
    const spec = VIZ.pidtune;
    const canvas = document.createElement('canvas');
    canvas.width = 700; canvas.height = 360;
    const c = makeCtx(canvas);
    const P: Record<string, unknown> = { kp: '1.2', kd: '1.4', ki: '0' };
    const S = spec.init(P, c);
    for (let i = 0; i < 400; i++) spec.step!(S, 1 / 60, P, c);
    const measured = (S.peak / 0.3) * 100;
    const predicted = overshootFor(dampingFrom(1.2, 1.4)) * 100;
    expect(Math.abs(measured - predicted), 'PD overshoot must match the formula').toBeLessThan(1.5);
    // Integral action makes it worse, which is the point of the second step.
    const P2: Record<string, unknown> = { kp: '1.2', kd: '1.4', ki: '0.4' };
    const S2 = spec.init(P2, c);
    for (let i = 0; i < 400; i++) spec.step!(S2, 1 / 60, P2, c);
    expect((S2.peak / 0.3) * 100, 'integral windup must increase the undershoot').toBeGreaterThan(measured * 2);
  });

  it('the drone guide numbers hold, including the gain limit', () => {
    // The no-drag drop range the guide asks the learner to test against.
    expect(noDragRange(25, 30)).toBeCloseTo(61.827, 3);
    expect(Math.sqrt((2 * 30) / 9.81)).toBeCloseTo(2.4731, 4);
    // The correction loop: converging at k = 1, diverging at k = 2.2, with a = 0.8.
    expect(missAfter(10, 1.0, 0.8, 1)).toBeCloseTo(2.0, 9);
    expect(missAfter(10, 1.0, 0.8, 2)).toBeCloseTo(0.4, 9);
    expect(missAfter(10, 1.0, 0.8, 4)).toBeCloseTo(0.016, 9);
    expect(missAfter(10, 2.2, 0.8, 1)).toBeCloseTo(-7.6, 9);
    expect(Math.abs(missAfter(10, 2.2, 0.8, 6))).toBeGreaterThan(1.9);
    // The limit itself: convergence exactly while 0 < k a < 2.
    expect(Math.abs(1 - 1.0 * 0.8)).toBeLessThan(1);
    expect(Math.abs(1 - 2.75 * 0.8)).toBeGreaterThan(1);   // k a = 2.2, past the limit
  });

  it('the Stage 5 widgets reproduce the guides verified numbers', () => {
    // Drone camera: footprint and detail against altitude, 60-degree lens, 1920 pixels.
    expect(footprint(20)).toBeCloseTo(23.094, 3);
    expect(gsdMm(20)).toBeCloseTo(12.028, 3);
    expect(footprint(40)).toBeCloseTo(46.188, 3);
    expect(gsdMm(40)).toBeCloseTo(24.056, 3);
    // Crowd: free walking speed, and a standstill by about 5.4 per square metre.
    expect(walkSpeed(0.2)).toBeCloseTo(1.34, 2);
    expect(walkSpeed(5.4)).toBeCloseTo(0, 6);
    expect(walkSpeed(4)).toBeLessThan(walkSpeed(2));
    // Grass: stepped regrowth must follow the analytic logistic curve.
    const r = 0.3, K = 1, n0 = 0.05, dt = 0.001;
    let n = n0;
    for (let i = 0; i < Math.round(40 / dt); i++) n = grassStep(n, r, K, 0, dt);
    const exact = K / (1 + ((K - n0) / n0) * Math.exp(-r * 40));
    expect(n).toBeCloseTo(exact, 6);
    // Verified in the guide: half capacity at ln(19)/0.3 = 9.8148 weeks.
    let m = n0, week = 0;
    while (m < 0.5 && week < 40 / dt) { m = grassStep(m, r, K, 0, dt); week++; }
    expect(week * dt).toBeCloseTo(9.8148, 2);
  });

  it('the walk guide numbers are the ones the formulas give', () => {
    // Pendulum period and friction angle, both quoted as VERIFIED in the guide.
    expect(2 * Math.PI * Math.sqrt(0.5 / 9.81)).toBeCloseTo(1.4185, 4);
    expect((Math.atan(0.6) * 180) / Math.PI).toBeCloseTo(30.96, 2);
    expect((Math.atan(0.8) * 180) / Math.PI).toBeCloseTo(38.66, 2);
  });

  it('the Stage 5 simulations advance with string slider values', async () => {
    const { makeCtx } = await import('../src/content/legacy/viz.js');
    const run = (name: string, P: Record<string, unknown>) => {
      const spec = VIZ[name];
      const canvas = document.createElement('canvas');
      canvas.width = 600; canvas.height = 340;
      const c = makeCtx(canvas);
      const S = spec.init(P, c);
      for (let i = 0; i < 600; i++) spec.step!(S, 1 / 30, P, c);
      return S;
    };
    // Crowd: people must actually leave through the door.
    const crowd = run('crowdflow', { door: '1.0', n: '120' });
    expect(crowd.cleared, 'people must leave the hall').toBeGreaterThan(0);
    expect(crowd.peak, 'density must be measured').toBeGreaterThan(0);
    // Creature: generations must pass and the gait must not get worse than generation one.
    const walk = run('walklearn', { pop: '16', sigma: '0.18' });
    expect(walk.gen, 'generations must advance').toBeGreaterThan(1);
    expect(walk.best, 'the gait must move it forward').toBeGreaterThan(0);
    // Drone: battery must be spent and sick plants found.
    const drone = run('dronescan', { alt: '20', speed: '10' });
    expect(drone.flown, 'the drone must fly').toBeGreaterThan(0);
    expect(drone.plants.filter((q: { seen: boolean }) => q.seen).length).toBeGreaterThan(0);
    // Rangeland: weeks must pass and grazing must leave a mark.
    const grass = run('grassgraze', { herd: '300', rain: '0.4' });
    expect(grass.week, 'weeks must advance').toBeGreaterThan(1);
    const mean = grass.g.reduce((a: number, b: number) => a + b, 0) / grass.g.length;
    expect(mean, 'heavy grazing in a dry run must reduce the grass').toBeLessThan(0.8);
  });

  it('widgets draw without throwing on a stub canvas', async () => {
    const { makeCtx } = await import('../src/content/legacy/viz.js');
    for (const n of [...CONCEPTS_01, ...CONCEPTS_2, ...CONCEPTS_3, ...CONCEPTS_45]) {
      const spec = VIZ[n];
      const canvas = document.createElement('canvas');
      canvas.width = 600; canvas.height = 320;
      const c = makeCtx(canvas);
      const P: Record<string, number> = {};
      for (const p of spec.params ?? []) P[p.k] = p.val;
      const S = spec.init(P, c);
      if (spec.step) spec.step(S, 0.05, P, c);
      expect(() => spec.draw(c, S, P), n).not.toThrow();
      if (spec.stats) expect(Array.isArray(spec.stats(S, P)), n).toBe(true);
    }
  });
});

describe('Project 1 teaches before it builds', () => {
  it('all nineteen build steps open with lessons, every lesson has screens, and every screen has a kind and a title', async () => {
    const { LAND_GUIDE } = await import('../src/content/v3/guides0');
    const { VIZ } = await import('../src/content/legacy/viz.js');
    await import('../src/lab/v3/lessons01'); await import('../src/lab/v3/concepts01');
    for (const st of LAND_GUIDE.steps.slice(0, 19)) {
      expect(st.lessons?.length).toBeGreaterThan(0);
      for (const l of st.lessons!) {
        expect(l.screens.length).toBeGreaterThan(2);
        for (const s of l.screens) {
          expect(s.title.length).toBeGreaterThan(2);
          if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
          if (s.kind === 'board') expect(s.board?.length).toBeGreaterThan(0);
          if (s.answer !== undefined) expect(s.reveal).toBeTruthy();
        }
      }
    }
  });
  it('the numbers the lessons ask for are the physics', async () => {
    const { fallExact, fallStepped, liftN, WEIGHT } = await import('../src/lab/v3/lessons01');
    expect(600 / Math.tan(3 * Math.PI / 180)).toBeCloseTo(11448.7, 1);
    expect(11449 / 70).toBeCloseTo(163.6, 1);
    expect(9.81 * 3).toBeCloseTo(29.43, 2);
    expect(Math.hypot(60, -80)).toBe(100);
    expect((25582 - 21582) / 2200).toBeCloseTo(1.818, 3);
    expect(WEIGHT).toBeCloseTo(21582, 0);
    expect(liftN(74.2, 1.6) / liftN(37.1, 1.6)).toBeCloseTo(4, 6);
    expect(Math.sqrt(2 * WEIGHT / (1.225 * 16 * 1.6))).toBeCloseTo(37.1, 1);
    expect(1000 * Math.sin(Math.PI / 3)).toBeCloseTo(866, 0);
    expect(70 * Math.sin(3 * Math.PI / 180)).toBeCloseTo(3.664, 3);
    expect(fallStepped(600, 10, 0.1) - fallExact(600, 10)).toBeCloseTo(4.905, 2);
    expect(fallStepped(600, 10, 0.05) - fallExact(600, 10)).toBeCloseTo(2.45, 2);
    expect(fallStepped(600, 10, 0.025) - fallExact(600, 10)).toBeCloseTo(1.23, 2);
  });
  it('every numeric answer in the lessons matches the worked answer it reveals', async () => {
    const { LAND_LESSONS } = await import('../src/content/v3/lessons0');
    const turns = LAND_LESSONS.flat().flatMap(l => l.screens).filter(s => s.answer !== undefined);
    expect(turns.length).toBeGreaterThan(15);
    for (const t of turns) {
      const shown = (t.reveal!.match(/\*\*([−+-]?\d[\d.,]*)/) ?? [])[1];
      expect(shown, t.ask).toBeTruthy();
      expect(Math.abs(Number(shown!.replace(/,/g, '').replace('−', '-').replace(/\.$/, '')) - t.answer!), t.ask).toBeLessThanOrEqual(Math.max(t.tol ?? 0, 0.5));
    }
  });
});

describe('lesson pictures', () => {
  it('the triangle widget gives the sides the lesson works out', async () => {
    const { triangleSides } = await import('../src/lab/v3/lessons01');
    expect(triangleSides(10, 30).opp).toBeCloseTo(5, 10);
    expect(triangleSides(10, 30).adj).toBeCloseTo(8.660, 3);
  });
});

describe('Project 1 build tasks', () => {
  it('steps 1 to 5 are split into small tasks, each with a check or a pattern', async () => {
    const { LAND_GUIDE } = await import('../src/content/v3/guides0');
    for (const st of LAND_GUIDE.steps.slice(0, 5)) {
      expect(st.tasks?.length).toBeGreaterThan(2);
      for (const t of st.tasks!) expect(t.check || t.pattern || t.hints?.length, t.task).toBeTruthy();
    }
  });
  it('the numbers the tasks quote are right', () => {
    expect(600 / Math.tan(3)).toBeCloseTo(-4209.15, 1);           // the degrees-as-radians mistake
    expect(600 / Math.tan(3 * Math.PI / 180)).toBeCloseTo(11448.68, 1);
    expect(11449 / 70).toBeCloseTo(163.6, 1);
    expect(70 * 60).toBe(4200);                                     // forgetting dt at 60 frames a second
    expect(Math.sqrt(2 * 600 / 9.81)).toBeCloseTo(11.06, 2);
    expect(Math.sqrt(2 * 9.81 * 600)).toBeCloseTo(108.5, 1);
    expect(2200 * 9.81).toBeCloseTo(21582, 0);
    expect(21582 / 7000).toBeCloseTo(3.08, 2);
  });
});
