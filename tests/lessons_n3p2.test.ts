/**
 * Numbers used in the n3p2 (Landing on a Comet) lessons, and the maths behind its pictures.
 */
import { describe, it, expect } from 'vitest';
import { VIZ } from '../src/content/legacy/viz.js';
import { LESSONS } from '../src/content/v3/lessons/n3p2';
import * as m from '../src/lab/v3/lessons/n3p2';

const close = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

describe('n3p2 lesson numbers', () => {
  it('step 1: elements and spin', () => {
    close(m.M67P / 2000 / 1e9, 4.991, 1e-9);
    close(360 / m.PERIOD_H, 29.03, 0.005);
    close((m.PERIOD_H * 3600) / 1000, 44.64, 1e-9);
    close(360 / 44.64, 8.06, 0.005);
    close(m.spinDeg(1), 29.03, 0.005);
  });
  it('step 2: gravity, weight and escape speed', () => {
    close(m.GM67P, 666.2, 0.05);
    close(m.surfaceG(m.M67P, m.R67P) * 1e4, 2.447, 0.0005);
    close(9.81 / m.surfaceG(m.M67P, m.R67P), 40090, 1);
    close(100 * m.surfaceG(m.M67P, m.R67P), 0.0245, 0.0001);
    close((100 * m.surfaceG(m.M67P, m.R67P)) / 9.81 * 1000, 2.5, 0.01);
    close(m.escapeV(m.M67P, m.R67P), 0.899, 0.0005);
    close(m.kmh(m.escapeV(m.M67P, m.R67P)), 3.24, 0.005);
    expect(m.throwHeight(0.9)).toBe(Infinity);
    expect(Number.isFinite(m.throwHeight(0.89))).toBe(true);
  });
  it('step 3: summing pulls, the far check and the lean', () => {
    // the two-element worked example, and the third element
    const pull = (gm: number, d: number[]) => d.map(v => (gm * v) / Math.hypot(...d) ** 3);
    const a = pull(100, [10, 0]), b = pull(100, [0, 5]), c = pull(100, [0, -10]);
    close(Math.hypot(a[0] + b[0], a[1] + b[1]), Math.sqrt(17), 1e-12);
    close(Math.hypot(a[0] + b[0] + c[0], a[1] + b[1] + c[1]), 3.162, 0.0005);
    close(m.GM67P / (10 * m.R67P) ** 2 * 1e6, 2.447, 0.0005);
    // the lobe cloud is about 1% off a dot at ten radii along the long axis, under half a percent sideways
    close(m.farDiff(10, 0), 1.0, 0.1);
    expect(Math.abs(m.farDiff(10, 90))).toBeLessThan(0.5);
    const els = m.makeCloud(6000, 3).kept, com = m.centreOf(els);
    close(m.leanDeg([800, 900, 0], m.gravityAt([800, 900, 0], els), com), 12, 0.5);
    expect(m.leanDeg([-500, 2000, 0], m.gravityAt([-500, 2000, 0], els), com)).toBeLessThan(9);
  });
  it('step 4: drops and touchdown interpolation', () => {
    const g = m.surfaceG(m.M67P, m.R67P);
    close(m.dropTime(1, g), 90.4, 0.05);
    close(m.dropTime(1, 9.81), 0.45, 0.005);
    close(m.dropSpeed(1, g), 0.0221, 0.00005);
    close(g * m.dropTime(1, g), 0.0221, 0.00005);
    close(m.dropTime(10, g), 285.9, 0.05);
    close(m.crossFraction(0.03, -0.01) * 4, 3, 1e-12);
    close(m.crossFraction(0.02, -0.06) * 8, 2, 1e-12);
  });
  it('step 5: bounces', () => {
    close(m.bounceHeight(1, 0.6), 0.36, 1e-12);
    const [x, y] = m.bounceV(0.3, -0.4, 0, 1, 0.5); close(x, 0.3, 1e-12); close(y, 0.2, 1e-12);
    const [p, q] = m.bounceV(0.2, -0.6, 0, 1, 0.5); close(Math.hypot(p, q), 0.3606, 0.0001);
    const g = m.surfaceG(m.M67P, m.R67P);
    close(0.25 / g, 1022, 1); close((2 * 0.25) / g, 2043, 1); close((2 * 0.25) / g / 60, 34.06, 0.01);
    close(0.25 ** 2 / (2 * g), 128, 0.5); close(m.throwHeight(0.25), 138, 0.5);
    const hops = m.bounceRun(0.5, 0.5, 20);
    expect(hops.length).toBeGreaterThan(3);
    close(hops[0].t, 2397, 5);
    expect(m.bounceRun(0.5, 0, 20).length).toBe(0);
  });
  it('step 6: the shooting numbers', () => {
    close(m.landX(0) - m.TARGET_X, -658.5, 0.5);
    close(m.landX(0.2) - m.TARGET_X, 625.1, 0.5);
    close(m.landX(0.1) - m.TARGET_X, -61, 0.5);
    close(m.landX(0.15) - m.TARGET_X, 265.4, 0.5);
    close(m.landX(0.125) - m.TARGET_X, 98.9, 0.5);
    close(m.landX(0.1125) - m.TARGET_X, 18.3, 0.5);
    expect(m.shootBracket(4)).toEqual([100, 112.5]);
    close((100 + 112.5) / 2, 106.25, 1e-12);
    close(50 / 6.4, 7.8, 0.02); close(30 / 6.4, 4.69, 0.005);
  });
  it('step 7: sensitivity and spin phase', () => {
    const v = m.solveVx(3500);
    close(v, 109.6, 0.05);
    close(m.landX(v / 1000), 300, 0.1);
    close(m.landX((v + 1) / 1000), 306.4, 0.1);
    close(m.landX((v - 1) / 1000), 293.6, 0.1);
    close(m.sensitivity(v, 1), 6.4, 0.05);
    close(m.sensitivity(m.solveVx(6000), 1, 6000), 11.4, 0.05);
    close(m.fly(m.RELEASE_X, 3500, v / 1000, -0.05, 2, 2e5).t / 3600, 2.1, 0.05);
    close(m.fly(m.RELEASE_X, 6000, m.solveVx(6000) / 1000, -0.05, 2, 2e5).t / 3600, 4.8, 0.05);
    close((412 - 338) / 2, 37, 0);
    close(m.arcFor(2700, 1), 47.1, 0.05);
    close(((360 / 12.4) / 60) * m.arcFor(2700, 1), 22.8, 0.05);
    close(m.arcFor(1650, 1), 28.8, 0.05);
    close(25 / 37, 0.68, 0.005); close(40 / 20, 2, 0); close(37 * 2, 74, 0);
  });
  it('step 8 (page 7): the write-up headline is the landing that stays', () => {
    close(50 - 27.9, 22.1, 1e-9);
    const text = JSON.stringify(LESSONS[7]);
    expect(text).toContain('**22.1 m**'); expect(text).toContain('the release that lands and stays');
    expect(text).not.toContain('per mm/s');
  });
  it('step 7: release 10 km out is more sensitive still', () => {
    const v = m.shootBracket(40, 10000, 0, 120).reduce((a, b) => a + b) / 2;
    close(m.sensitivity(v, 1, 10000), 19.5, 0.05);
    close(m.fly(m.RELEASE_X, 10000, v / 1000, -0.05, 2, 2e5).t / 3600, 10, 0.1);
  });
});

describe('n3p2 pictures', () => {
  const names = Object.keys(VIZ).filter(k => k.startsWith('n3p2_'));
  it('every picture used by a lesson exists and is named n3p2_', () => {
    const used = LESSONS.flat().flatMap(l => l.screens).map(s => s.figure).filter(Boolean) as string[];
    for (const f of used) expect(names, f).toContain(f);
    expect(names.length).toBeGreaterThanOrEqual(10);
  });
  it('stats run without errors at the default settings', () => {
    for (const n of names) {
      const spec = VIZ[n], P = Object.fromEntries((spec.params ?? []).map(p => [p.k, String(p.val)]));
      const rows = spec.stats?.(spec.init(P, {} as any), P) ?? [];
      for (const r of rows) expect(String(r[1]), n).not.toMatch(/NaN|undefined/);
    }
  });
});
