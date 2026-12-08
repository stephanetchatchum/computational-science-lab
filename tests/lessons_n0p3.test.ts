/**
 * Numbers used in the n0p3 (Blood Over the Ridge) lessons, and the maths behind its pictures.
 */
import { describe, it, expect } from 'vitest';
import { VIZ } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';
import '../src/lab/v3/lessons/n0p3';
import {
  lerp, cellOf, bilinear, ridgeHeight, dragAccel, noDrag, dropPath, bisectRelease, halvingsNeeded,
  powerW, whPerKm, bestSpeed, airVelocity, legWh, irradiance, panelW, weekSim, gridSearch, kitCost,
  memoryShare, driftNoise, jitterNoise, windFromTracks, unitAt, trackDeg, missSeq, percentile, missDistances,
  meshCounts, scenePos, HEIGHTS,
} from '../src/lab/v3/lessons/n0p3';
import { LESSONS } from '../src/content/v3/lessons/n0p3';

const G = 9.81;
const sd = (xs: number[]) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); };

describe('n0p3 lessons', () => {
  it('has 12 steps and every picture is registered', () => {
    expect(LESSONS.length).toBe(12);
    for (const s of LESSONS.flat().flatMap(l => l.screens)) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
    for (const n of Object.keys(VIZ).filter(k => k.startsWith('n0p3_'))) expect(typeof VIZ[n].draw).toBe('function');
  });

  it('step 1: arrays, grid positions and interpolation', () => {
    const g = [[0, 10], [20, 30]];
    expect(g[1][1]).toBe(30);
    expect(4 * 30).toBe(120);
    expect(lerp(20, 30, 0.3)).toBeCloseTo(23, 12);
    expect(lerp(20, 30, 0.5)).toBe(25);
    expect(bilinear(g, 0.25, 0.5).top).toBeCloseTo(2.5, 12);
    expect(bilinear(g, 0.25, 0.5).bottom).toBeCloseTo(22.5, 12);
    expect(bilinear(g, 0.25, 0.5).value).toBeCloseTo(12.5, 12);
    expect(bilinear(g, 0.5, 0.5).value).toBeCloseTo(15, 12);
    // exact at the grid points, as the guide's test demands: x picks the column, y the row
    expect(bilinear(g, 1, 0).value).toBeCloseTo(10, 12);
    expect(bilinear(g, 0, 1).value).toBeCloseTo(20, 12);
    expect(bilinear(g, 1, 1).value).toBeCloseTo(30, 12);
    expect(bilinear(HEIGHTS, 60, 30, 30).value).toBe(HEIGHTS[1][2]);
  });

  it('step 2: cells, tiles, the made-up ridge and feet', () => {
    const c = cellOf(100, 30); expect(c.i).toBe(3); expect(c.f).toBeCloseTo(0.333, 3);
    const d = cellOf(75, 30); expect(d.i).toBe(2); expect(d.f).toBeCloseTo(0.5, 12);
    expect(3600 * 30).toBe(108000);
    expect(Math.exp(-0.5)).toBeCloseTo(0.607, 3);
    expect(Math.exp(-2)).toBeCloseTo(0.14, 2);
    expect(ridgeHeight(500, 300, 500, 0)).toBeCloseTo(181.96, 2);
    expect(9843 * 0.3048).toBeCloseTo(3000, 0);
  });

  it('step 3: the no-drag drop', () => {
    expect(noDrag(100, 20).t).toBeCloseTo(4.5152, 4);
    expect(noDrag(100, 20).range).toBeCloseTo(90.305, 3);
    expect((2 * 45) / G).toBeCloseTo(9.174, 3);
    expect(noDrag(45, 10).t).toBeCloseTo(3.029, 3);
    expect(noDrag(45, 10).range).toBeCloseTo(30.29, 2);
    expect(20 * ((2 * 100) / G)).toBeCloseTo(407.7, 1); // forgetting the square root
  });

  it('step 4: drag, stepping and bisection', () => {
    expect(0.01 * 20 ** 2).toBeCloseTo(4, 12);
    const [ax, ay] = dragAccel(20, -15, 0.01); expect(ax).toBeCloseTo(-5, 12); expect(ay).toBeCloseTo(-6.06, 12);
    expect(dragAccel(12, -16, 0.02)[0]).toBeCloseTo(-4.8, 12);
    // stepped no-drag range at dt = 0.001 is about 1 cm long, and halving dt halves it
    const r1 = dropPath(100, 20, 0, 0.001).range, r2 = dropPath(100, 20, 0, 0.0005).range, ex = noDrag(100, 20).range;
    expect(r1).toBeCloseTo(90.315, 3);
    expect(r1 - ex).toBeCloseTo(0.01, 3);
    expect((r2 - ex) / (r1 - ex)).toBeCloseTo(0.5, 1);
    expect(Math.abs(r1 - ex)).toBeLessThan(0.05);
    // drag shortens the range (the guide's second test)
    expect(dropPath(100, 20, 0.05, 0.001).range).toBeLessThan(ex);
    // bisection
    expect(200 / 2 ** 10).toBeCloseTo(0.195, 3);
    expect(halvingsNeeded(100, 0.01)).toBe(14);
    expect(100 / 2 ** 13).toBeGreaterThan(0.01); expect(100 / 2 ** 14).toBeLessThan(0.01);
    const b = bisectRelease(200, 100, 20, 0.01, 30); const last = b.steps[b.steps.length - 1];
    expect(last.mid).toBeCloseTo(b.exact, 6);
    expect(b.steps[10].hi - b.steps[10].lo).toBeCloseTo(200 / 1024, 9);
  });

  it('step 5: energy, power, wind and reserve', () => {
    expect((200 / 400) * 60).toBe(30);
    expect(200 * 3600).toBe(720000);
    expect(powerW(15)).toBeCloseTo(737.5, 9);
    expect(2 ** 3).toBe(8);
    const a = airVelocity([15, 0], [0, 8]); expect(Math.hypot(a[0], a[1])).toBeCloseTo(17, 12);
    const head = legWh(5000, 15, [-8, 0]), tail = legWh(5000, 15, [8, 0]), calm = legWh(5000, 15, [0, 0]);
    expect(head.airSpeed).toBeCloseTo(23, 12); expect(tail.airSpeed).toBeCloseTo(7, 12);
    expect(head.seconds).toBeCloseTo(333.3, 1);
    expect(head.power).toBeCloseTo(1616.7, 1); expect(tail.power).toBeCloseTo(434.3, 1);
    expect(head.wh).toBeCloseTo(149.7, 1); expect(tail.wh).toBeCloseTo(40.2, 1); expect(calm.wh).toBeCloseTo(68.3, 1);
    expect(head.wh + tail.wh).toBeCloseTo(189.9, 1); expect(2 * calm.wh).toBeCloseTo(136.6, 1);
    expect(200 * (1 - 0.2)).toBeCloseTo(160, 12);
    // the U-shaped energy-per-km curve has its bottom at bestSpeed
    const vb = bestSpeed(); expect(whPerKm(vb)).toBeLessThan(whPerKm(vb - 0.5)); expect(whPerKm(vb)).toBeLessThan(whPerKm(vb + 0.5));
  });

  it('step 6: solar, battery and grid search', () => {
    expect(panelW(2, 0.2, 800)).toBeCloseTo(320, 9);
    expect(panelW(1.5, 0.2, 900)).toBeCloseTo(270, 9);
    expect(500 + 200 * 0.9).toBeCloseTo(680, 9);
    expect(20 * 15).toBe(300);
    expect(irradiance(12)).toBeCloseTo(1000, 9); expect(irradiance(3)).toBe(0); expect(irradiance(24 * 3 + 12)).toBeCloseTo(150, 9);
    // the default slider setting misses flights, so the picture has something to fix
    expect(weekSim(1.5, 1200).missed).toBeGreaterThan(0);
    const r = gridSearch(300, 3);
    expect(r.best).not.toBeNull();
    expect(weekSim(r.best!.area, r.best!.cap).missed).toBe(0);
    expect(r.best!.cost).toBeCloseTo(kitCost(r.best!.area, r.best!.cap), 9);
    expect(r.best).toEqual({ area: 2.25, cap: 900, cost: 922.5 });
  });

  it('step 7: noise and averaging', () => {
    expect(memoryShare(1, 10)).toBeCloseTo(0.905, 3);
    expect(4 / Math.sqrt(16)).toBe(1);
    // drift keeps the same spread as jitter, but neighbouring errors are close
    const d = driftNoise(20000, 3, 30, 9), j = jitterNoise(20000, 3, 9);
    expect(sd(d)).toBeGreaterThan(2.4); expect(sd(d)).toBeLessThan(3.6);
    expect(sd(j)).toBeCloseTo(3, 0);
    const step = (xs: number[]) => sd(xs.slice(1).map((v, i) => v - xs[i]));
    expect(step(d)).toBeLessThan(step(j) / 3);
  });

  it('step 8: the wind from two legs', () => {
    const W: [number, number] = [-5, 5];
    // the board's tracks: leg 1 ground (10, 5), leg 2 ground (−5, 20)
    expect(15 + W[0]).toBe(10); expect(2 * W[1]).toBe(15 + W[0]);
    expect(4 * W[0]).toBe(-(15 + W[1]));
    expect(-W[0] + 2 * W[1]).toBe(15); expect(4 * W[0] + W[1]).toBe(-15);
    expect(Math.hypot(...W)).toBeCloseTo(7.07, 2);
    const est = windFromTracks([15, 0], unitAt(trackDeg(0, 15, W)), [0, 15], unitAt(trackDeg(90, 15, W)))!;
    expect(est[0]).toBeCloseTo(-5, 9); expect(est[1]).toBeCloseTo(5, 9);
    expect(windFromTracks([15, 0], [1, 0], [15, 0], [1, 0])).toBeNull();
  });

  it('step 9: the correction loop', () => {
    expect(2 / 0.8).toBeCloseTo(2.5, 12);
    const k1 = missSeq(1, 0.8, 10, 4), k22 = missSeq(2.2, 0.8, 10, 5), k3 = missSeq(3, 0.8, 10, 4);
    [2, 0.4, 0.08].forEach((v, i) => expect(k1[i + 1]).toBeCloseTo(v, 9));
    [-7.6, 5.776, -4.39, 3.336].forEach((v, i) => expect(k22[i + 1]).toBeCloseTo(v, 2));
    [-14, 19.6, -27.44].forEach((v, i) => expect(k3[i + 1]).toBeCloseTo(v, 9));
    expect(Math.abs(k22[4])).toBeLessThan(Math.abs(k22[1])); // k = 2.2 flips side but shrinks
  });

  it('step 10: Monte Carlo, percentiles and 1/√N', () => {
    expect(Math.sqrt((0.037 * 0.963) / 1000)).toBeCloseTo(0.006, 3);
    expect(Math.sqrt(Math.PI / 2)).toBeCloseTo(1.25, 2);
    expect(Math.sqrt(-2 * Math.log(0.05))).toBeCloseTo(2.448, 3);
    expect(2 * Math.sqrt(Math.PI / 2)).toBeCloseTo(2.51, 2);
    expect(2 * Math.sqrt(-2 * Math.log(0.05))).toBeCloseTo(4.9, 1);
    expect(percentile([1, 2, 3, 4, 5], 50)).toBe(3);
    expect(percentile([0, 10], 95)).toBeCloseTo(9.5, 12);
    const xs = missDistances(20000, 2);
    expect(percentile(xs, 95)).toBeGreaterThan(4.6); expect(percentile(xs, 95)).toBeLessThan(5.2);
    expect(0.08 / Math.sqrt(4)).toBeCloseTo(0.04, 12);
  });

  it('step 11 and 12: mesh, scene position, write-up', () => {
    expect(meshCounts(100, 100).triangles).toBe(19602);
    expect(scenePos(4, 10, 250, 30, 3)).toEqual([300, 750, 120]);
    expect((6.2 - 3.1) / 6.2).toBeCloseTo(0.5, 12);
  });
});
