/** Every number in the n3p1 lessons (Voyager), recomputed, plus the maths behind its pictures. */
import { describe, it, expect } from 'vitest';
import { VIZ } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';
import { LESSONS } from '../src/content/v3/lessons/n3p1';
import {
  circlePos, circSpeed, periodToy, periodYears, eulerStep, midpointStep, rk4Step, errorAtOne, fittedOrder,
  accel, rk4Orbit, energyOf, angMom, periDistance, orbitDrift, adaptiveOrbit, stepFactor, pullTowards,
  turnAngleDeg, simulateFlyby, slingshot, launchToRadius, minLaunchSpeed, planetAngle, lineUpYears,
} from '../src/lab/v3/lessons/n3p1';

const f = (_t: number, y: number) => -y;
const close = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

describe('n3p1 lesson numbers', () => {
  it('step 1: circles and planets', () => {
    close(circlePos(5.2, 60).x, 2.6, 1e-9);
    close(circlePos(5.2, 90).x, 0, 1e-9); close(circlePos(5.2, 90).y, 5.2, 1e-9);
    close(circSpeed(5.203), 0.438, 0.0005);
    close(periodToy(1), 6.28, 0.005);
    close(periodYears(30.07), 164.9, 0.05);
    close(Math.sqrt(30.07), 5.484, 0.0005);
  });
  it('step 2: the test problem and one Euler step', () => {
    close(Math.exp(-1), 0.367879, 1e-6);
    close(eulerStep(f, 0, 1, 0.1), 0.9, 1e-12);
    close(Math.exp(-0.1), 0.904837, 1e-6);
    close(Math.exp(-0.1) - 0.9, 0.0048, 0.00005);
    expect(1e-6).toBe(0.000001);
  });
  it('step 3: state vector, midpoint, step count', () => {
    close(5 + 0.5 * -3, 3.5, 1e-12);
    close(midpointStep(f, 0, 1, 0.1), 0.905, 1e-12);
    close(midpointStep(f, 0, 1, 0.1) - Math.exp(-0.1), 0.000163, 5e-7);
    close((Math.exp(-0.1) - 0.9) / (midpointStep(f, 0, 1, 0.1) - Math.exp(-0.1)), 30, 0.5);
    close(midpointStep(f, 0, 1, 0.2), 0.82, 1e-12);
    expect(0.3 / 0.1).toBe(2.9999999999999996);
    expect(Math.trunc(0.3 / 0.1)).toBe(2); expect(Math.round(0.3 / 0.1)).toBe(3);
    expect(Math.round(1 / 1e-4)).toBe(10000);
  });
  it('step 4: RK4, orders, slopes', () => {
    close(rk4Step(f, 0, 1, 0.1), 0.9048375, 1e-7);
    close(Math.abs(rk4Step(f, 0, 1, 0.1) - Math.exp(-0.1)), 0.00000008, 0.000000005);
    close(-(1 + 0.1 * -0.9), -0.91, 1e-12);
    close(errorAtOne(0, 0.1) / errorAtOne(0, 0.05), 2.04, 0.005);
    close(errorAtOne(1, 0.1) / errorAtOne(1, 0.05), 4.16, 0.005);
    close(errorAtOne(2, 0.1) / errorAtOne(2, 0.05), 16.7, 0.05);
    close(fittedOrder(0), 1.02, 0.005); close(fittedOrder(1), 2.03, 0.005); close(fittedOrder(2), 4.03, 0.005);
    close(errorAtOne(2, 0.0125), 7.6e-11, 0.05e-11);
    close(errorAtOne(1, 0.1), 6.6e-4, 0.05e-4); close(errorAtOne(1, 0.05), 1.6e-4, 0.05e-4);
    close(Math.log(6.6 / 1.6) / Math.log(2), 2.04, 0.005);
  });
  it('step 5: eccentric orbit and adaptive steps', () => {
    close(periDistance(1, 0.3), 0.047, 0.0005); close(periDistance(1, 0.3), 0.0471, 0.00005);
    close(0.3 / periDistance(1, 0.3), 6.37, 0.005);
    close(6.37 / 0.3, 21, 0.3);
    expect(adaptiveOrbit(0.4, 1e-7).hist.length).toBe(53);
    const a = adaptiveOrbit(0.5, 1e-7); expect(a.maxDt / a.minDt).toBeGreaterThan(5);
    close(stepFactor(32, 1), 0.45, 1e-9);
    expect(2 ** 4 - 1).toBe(15);
  });
  it('step 6: gravity and the rounded speed', () => {
    close(1 / 9, 0.111, 0.0005); close(1 / 5.2 ** 2, 0.037, 0.0005); close(5.2 ** 2, 27.04, 1e-9);
    close(1 / 9.537 ** 2, 0.011, 0.00005); close(9.537 ** 2, 90.95, 0.005);
    const a = pullTowards(3, 4, 0, 0, 1); close(a[0], -0.024, 1e-12); close(a[1], -0.032, 1e-12); close(Math.hypot(...a), 0.04, 1e-12);
    close(pullTowards(0, 2, 0, 0, 1)[1], -0.25, 1e-12);
    const b = accel(3, 4); close(b[0], -0.024, 1e-12);
    close(Math.sqrt(0.2), 0.4472136, 1e-7);
    close((Math.sqrt(0.2) - 0.447) / Math.sqrt(0.2) * 100, 0.048, 0.0005);
    close(periDistance(5, 0.447), 4.9905, 0.00005);
    close(orbitDrift(5, 0.447, 0.01, 7000), 0.0095, 0.00005);
    expect(orbitDrift(5, Math.sqrt(0.2), 0.01, 7000)).toBeLessThan(1e-9);
  });
  it('step 7: energy, angular momentum, drift, leapfrog', () => {
    close(energyOf([5, 0, 0, Math.sqrt(0.2)]), -0.1, 1e-12);
    close(energyOf([1, 0, 0, 0.5]), -0.875, 1e-12);
    close(angMom([5, 0, 0, Math.sqrt(0.2)]), 2.236, 0.0005);
    close(angMom([1, 0, 0, 0.3]), 0.3, 1e-12);
    // L and E really are kept by the orbit
    let s: [number, number, number, number] = [1, 0, 0, 0.3]; for (let i = 0; i < 2000; i++) s = rk4Orbit(s, 0.0002);
    close(angMom(s), 0.3, 1e-6);
    close((-0.098 + 0.1) / 0.1, 0.02, 1e-12);
    close((-0.866 + 0.875) / 0.875 * 100, 1.03, 0.005);
    const lf = (x: number, v: number, dt: number) => { const vh = v + dt / 2 * -x, x2 = x + dt * vh; return [vh, x2, vh + dt / 2 * -x2]; };
    const [vh, x2, v2] = lf(1, 0, 0.1); close(vh, -0.05, 1e-12); close(x2, 0.995, 1e-12); close(v2, -0.09975, 1e-12);
    close(lf(1, 0, 0.2)[1], 0.98, 1e-12);
  });
  it('step 8: turn angles, formula and simulation', () => {
    close(0.121 * 0.16 / 0.05, 0.3872, 1e-9); close(1 / 1.3872, 0.7209, 0.00005);
    close(Math.asin(1 / 1.3872) * 180 / Math.PI, 46.13, 0.005);
    close(turnAngleDeg(0.4, 0.121), 92.3, 0.05); close(turnAngleDeg(0.6, 0.192), 49.6, 0.05); close(turnAngleDeg(0.6, 0.382), 30.9, 0.05);
    close(1 / 3.7504, 0.2666, 0.00005);
    for (const [v, rp] of [[0.4, 0.121], [0.6, 0.192], [0.6, 0.382]]) {
      const sim = simulateFlyby(v, rp);
      close(sim.turn, turnAngleDeg(v, rp), 1); close(sim.rmin, rp, 0.005);
    }
  });
  it('step 9: frames and the slingshot limit', () => {
    const lorry = slingshot(20, 30, 180, 180); close(lorry.speedInSun, 10, 1e-9); close(lorry.speedOutSun, 50, 1e-9); close(lorry.gain, 40, 1e-9);
    close(slingshot(15, 25, 180, 180).speedOutSun, 40, 1e-9);
    close(1 / Math.sqrt(5.203), 0.438, 0.0005); close(2 / Math.sqrt(5.203), 0.877, 0.0005);
    close(1 / Math.sqrt(9.537), 0.3238, 0.00005); close(2 / Math.sqrt(9.537), 0.648, 0.0005);
    for (const t of [0, 45, 90, 135, 180]) expect(slingshot(0.44, 0.5, 180, -t).gain).toBeLessThanOrEqual(2 * 0.44 + 1e-12);
  });
  it('step 10: shooting and the cheapest launch', () => {
    close(minLaunchSpeed(1, 5.2) ** 2, 1.6774, 0.00005);
    close(minLaunchSpeed(1, 5.2), 1.2952, 0.00005);
    close(minLaunchSpeed(1, 5.2) - 1, 0.295, 0.0005);
    const h = launchToRadius(minLaunchSpeed(1, 5.2), 0, 5.2); close(h.rmax, 5.2, 1e-6); close(h.angle!, 180, 0.01);
    expect(launchToRadius(1.2, 0, 5.2).rmax).toBeLessThan(5.2);
    expect(launchToRadius(1.4, 0, 5.2).rmax).toBeGreaterThan(5.2);
    // the analytic crossing angle matches a direct RK4 flight
    let s: [number, number, number, number] = [1, 0, 1.4 * Math.sin(0.2), 1.4 * Math.cos(0.2)];
    while (Math.hypot(s[0], s[1]) < 5.2) s = rk4Orbit(s, 0.001);
    let ang = Math.atan2(s[1], s[0]) * 180 / Math.PI; if (ang < 0) ang += 360;
    close(launchToRadius(1.4, 0.2 * 180 / Math.PI, 5.2).angle!, ang, 0.2);
  });
  it('step 11: phases and line-ups', () => {
    close(periodYears(5.203), 11.87, 0.005); close(periodYears(9.537), 29.45, 0.005);
    close(360 * 2 / 11.87, 60.7, 0.05); close(planetAngle(5.203, 0, 2), 60.7, 0.05);
    close(360 * 3 / 29.45, 36.7, 0.05);
    close(lineUpYears(5.203, 9.537), 19.9, 0.05); close(lineUpYears(19.19, 30.07), 171.5, 0.05);
    close(lineUpYears(1, 5.203), 1.092, 0.0005); close(1 - 1 / 11.87, 0.9158, 0.00005);
    close(360 * 0.25 / 11.87, 7.6, 0.05); close(360 * 0.25 / 11.87 * Math.PI / 180, 0.132, 0.0005); close(5.2 * 360 * 0.25 / 11.87 * Math.PI / 180, 0.69, 0.005);
    close(360 / 11.87 / 12, 2.53, 0.005); close(360 / 11.87 / 12 * Math.PI / 180, 0.0441, 0.00005); close(5.2 * 0.0441, 0.23, 0.005);
  });
  it('steps 12 and 13: trail, keys, speeds, units', () => {
    expect(60 * 3).toBe(180); expect(15 * 2).toBe(30);
    close(Math.hypot(0.9, 0.3), 0.949, 0.0005); close(Math.hypot(0.5, 0.3), 0.583, 0.0005); close(Math.hypot(0.2, 0.8), 0.825, 0.0005);
    const vEarth = 2 * Math.PI * 1.496e8 / (365.25 * 86400); close(vEarth, 29.78, 0.01);
    close(365.25 / (2 * Math.PI), 58.1, 0.05); close(0.3 * 29.78, 8.93, 0.005);
  });
});

describe('n3p1 lesson pictures', () => {
  it('every n3p1 picture is registered and draws its stats without error', () => {
    const names = Object.keys(VIZ).filter(k => k.startsWith('n3p1_'));
    expect(names.length).toBeGreaterThanOrEqual(14);
    for (const n of names) {
      const spec = VIZ[n]; const P: Record<string, number> = {}; (spec.params ?? []).forEach(p => (P[p.k] = p.val));
      const S = spec.init(P, null as any); if (spec.step) spec.step(S, 0.016, P, null as any);
      if (spec.stats) expect(spec.stats(S, P).length, n).toBeGreaterThan(0);
    }
  });
  it('every picture used by the lessons exists', () => {
    for (const l of LESSONS.flat()) for (const s of l.screens) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
  });
});
