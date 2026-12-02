import { describe, expect, it } from 'vitest';
import { VIZ } from '../src/content/legacy/viz.js';
import { CONCEPTS_01, trimSpeed, sinkRate, cornerLimit, stoppingDistance, tyreTemp } from '../src/lab/v3/concepts01';
import { CONCEPTS_2, SOUND, layoutCondition } from '../src/lab/v3/concepts2';
import { CONCEPTS_3, turnAngle, r0siwr, stepRK4, energy } from '../src/lab/v3/concepts3';
import { CONCEPTS_45, waveSpeed, cflDt } from '../src/lab/v3/concepts45';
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
