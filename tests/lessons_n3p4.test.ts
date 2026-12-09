/** Numbers in the n3p4 lessons (The Drug Is Losing), and the maths behind its pictures. */
import { describe, it, expect } from 'vitest';
import {
  doubled, logisticExact, halfKTime, decayRate, killRate, sawtooth, timeAbove, explicitMultiplier, implicitMultiplier, explicitLimit,
  twoStrains, lvRate, lvRK4, lvV, lvBalance, lvDrift, scheduleRun, colonyDots,
} from '../src/lab/v3/lessons/n3p4';
import { LESSONS } from '../src/content/v3/lessons/n3p4';
import { VIZ } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';

const close = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

describe('n3p4 lesson numbers', () => {
  it('has 11 steps and every picture exists', () => {
    expect(LESSONS.length).toBe(11);
    for (const s of LESSONS.flat().flatMap(l => l.screens)) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
  });
  it('step 1: doubling', () => {
    expect(doubled(1, 10, 20)).toBe(1073741824);
    expect(doubled(1, 6, 30)).toBe(4096);
    expect(10 * 2 ** 12).toBe(40960);
  });
  it('step 2: the exact logistic curve and the half-full time', () => {
    expect(logisticExact(0.8, 1e9, 1e6, 0)).toBeCloseTo(1e6, 3);
    close(logisticExact(0.8, 1e9, 1e6, 200), 1e9, 1);
    close(halfKTime(0.8, 1e9, 1e6), 8.63, 0.005);
    close(logisticExact(0.8, 1e9, 1e6, halfKTime(0.8, 1e9, 1e6)), 5e8, 1e-3);
    close(Math.log(999), 6.907, 0.0005);
    close(logisticExact(0.8, 1e9, 1e6, 10), 748992325, 1);
    close(1e-6 * 2e6, 2, 1e-12);
  });
  it('step 2: plain Euler at dt = 1e-4 misses rtol = 1e-6, RK4 meets it', () => {
    const r = 0.8, K = 1e9, f = (n: number) => r * n * (1 - n / K), dt = 1e-4, ex = logisticExact(r, K, 1e6, 10);
    let e = 1e6, k = 1e6;
    for (let i = 0; i < 100000; i++) {
      e += dt * f(e);
      const k1 = f(k), k2 = f(k + dt / 2 * k1), k3 = f(k + dt / 2 * k2), k4 = f(k + dt * k3); k += dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4);
    }
    const errE = Math.abs(e - ex) / ex, errK = Math.abs(k - ex) / ex;
    expect(errE).toBeGreaterThan(4e-5); expect(errE).toBeLessThan(6e-5); expect(errE / 1e-6).toBeGreaterThan(50);
    expect(errK).toBeLessThan(1e-12);
  });
  it('step 3: shared room and mutation', () => {
    close(1 - (6e8 + 2e8) / 1e9, 0.2, 1e-12);
    close(0.8 * 6e8 * 0.2, 9.6e7, 1); close(0.7 * 2e8 * 0.2, 2.8e7, 1);
    close(0.8 * 3e8 * (1 - 4e8 / 1e9), 144e6, 1);
    close(5e8 * 1e-6, 500, 1e-9); close(5e8 * 1e-6 * 0.01, 5, 1e-9); close(2e8 * 1e-7 * 0.5, 10, 1e-9);
  });
  it('step 3 picture: shared room stays under K, the bug does not', () => {
    const ok = twoStrains(0.1, true).at(-1)!, bug = twoStrains(0.1, false).at(-1)!;
    expect(ok[1] + ok[2]).toBeLessThanOrEqual(1e9 * 1.0001);
    expect(bug[1] + bug[2]).toBeGreaterThan(1.5e9);
  });
  it('step 4: half-life, kill rate, sawtooth and time above MIC', () => {
    close(decayRate(4), 0.173, 0.0005); close(decayRate(6), 0.1155, 0.0001);
    close(8 * Math.exp(-decayRate(4) * 12), 1, 1e-9);
    close(killRate(3, 1), 1.2, 1e-12); close(killRate(1, 1), 0.8, 1e-12); close(killRate(16, 16), 0.8, 1e-12);
    const s = sawtooth(8, 8, 4, 24, 0.01), at = (t: number) => s[Math.round(t / 0.01)][1];
    close(at(7.99), 2, 0.01); close(at(8), 10, 1e-6); close(at(15.99), 2.5, 0.01); close(at(16), 10.5, 1e-6);
    close(timeAbove(sawtooth(10, 100, 4, 24, 0.001), 1.25), 12, 0.01);
    close(timeAbove(sawtooth(12, 100, 3, 24, 0.001), 1.5), 9, 0.01);
    expect(timeAbove(s, 16)).toBe(0);
  });
  it('step 5: stiffness and the explicit limit', () => {
    close(3600 / 1000, 3.6, 1e-12);
    close(explicitLimit(1000), 0.002, 1e-15);
    close(explicitMultiplier(1000 * 0.0022), -1.2, 1e-12);
    close(1.2 ** 200 / 6.9e15, 1, 0.01);
    let y = 1; for (let i = 0; i < 200; i++) y *= explicitMultiplier(1000 * explicitLimit(1000) * 1.1); expect(Math.abs(y)).toBeGreaterThan(1e6);
    let lo = 0, hi = 0.004, n = 0; while (hi - lo >= 1e-5) { hi = (lo + hi) / 2; n++; } expect(n).toBe(9);
  });
  it('step 6: backward Euler and one Newton jump', () => {
    close(6 * implicitMultiplier(4 * 0.5), 2, 1e-12); close(implicitMultiplier(1000), 1 / 1001, 1e-15);
    let y = 1; for (let i = 0; i < 200; i++) y *= implicitMultiplier(1000); expect(Math.abs(y)).toBeLessThan(1e-6);
    const f = (z: number) => 0.8 * z * (1 - z), fp = (z: number) => 0.8 * (1 - 2 * z), g = (z: number) => z - 0.5 - f(z), dg = (z: number) => 1 - fp(z);
    const z0 = 0.5 + f(0.5); close(z0, 0.7, 1e-12); close(g(z0), 0.032, 1e-12); close(dg(z0), 1.32, 1e-12);
    const z1 = z0 - g(z0) / dg(z0); close(z1, 0.676, 0.0005);
    let z = z1; for (let i = 0; i < 5; i++) z -= g(z) / dg(z); close(z, 0.67539, 5e-6);
    expect(720 / 0.002).toBeCloseTo(360000, 6);
  });
  it('step 7: Lotka-Volterra balance points and V', () => {
    expect(lvBalance()).toEqual([20, 10]);
    const [x, y] = lvBalance(); const [fx, fy] = lvRate(x, y); close(fx, 0, 1e-12); close(fy, 0, 1e-12);
    close(lvBalance(100)[1], 8, 1e-12); close(lvBalance(50)[1], 6, 1e-12);
    close(lvV(20, 10), -4.30, 0.005); close(1.5 * Math.log(20), 4.494, 0.0005);
    // V is smallest at the balance point
    expect(lvV(22, 10)).toBeGreaterThan(lvV(20, 10)); expect(lvV(20, 12)).toBeGreaterThan(lvV(20, 10));
    // RK4 keeps V far better than Euler
    const e = lvDrift('euler', 0.05), r = lvDrift('rk4', 0.05);
    expect(Math.abs(e.end)).toBeGreaterThan(1000 * Math.abs(r.end));
    // with a prey ceiling the run settles on the balance point
    let p: [number, number] = [30, 6]; for (let i = 0; i < 20000; i++) p = lvRK4(p[0], p[1], 0.01, 100); close(p[0], 20, 0.05); close(p[1], 8, 0.05);
  });
  it('step 8: schedules', () => {
    expect(30 / 3 - 1).toBe(9); close(3e6 / 4e6, 0.75, 1e-12); close(30 * 24 / 0.01, 72000, 1e-6);
    const mono = scheduleRun(0, 72, 0.1);
    expect(mono.resistantFraction).toBeGreaterThan(0.99); // drug A alone breeds the A-resistant strain
    expect(mono.total).toBeLessThan(1e9);
    for (const m of [0, 1, 2]) { const r = scheduleRun(m, 72, 0.1); expect(r.total).toBeGreaterThanOrEqual(0); expect(r.resistantFraction).toBeLessThanOrEqual(1); }
  });
  it('steps 9 and 10: grid size and the colony scale', () => {
    expect(9 * 7 * 3).toBe(189);
    expect(colonyDots(1e9, 0.03, 5e5)).toEqual({ dots: 2000, resistant: 60 });
  });
});
