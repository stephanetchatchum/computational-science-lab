/**
 * Numbers in the n5p1 (Galaxy Collision) lessons, and the maths behind its pictures.
 */
import { describe, it, expect } from 'vitest';
import { VIZ } from '../src/content/legacy/viz.js';
import { LESSONS } from '../src/content/v3/lessons/n5p1';
import {
  discRadius, omega, spinSpeed, softPull, twoBody, plummerRadius, plummerHalfMass, centreOfMass, amdahl, expDiscFrac, expDiscRadius,
  vCirc, rotationCurve, G_KPC, energyDrift, reverseTrip, leapfrogStep, kEnergy, buildTree, treeAccel, directAccel, clusterPoints, treeTradeoff, PROFILE_EXAMPLE, mergerStart, mergerStep, coreCircSpeed,
} from '../src/lab/v3/lessons/n5p1';
import '../src/lab/v3/lessons/index';
import '../src/lab/v3/concepts45';

const turns = LESSONS.flat().flatMap(l => l.screens).filter(s => s.kind === 'turn' && s.answer !== undefined);
const answerFor = (fragment: string) => { const t = turns.find(s => s.ask!.includes(fragment)); expect(t, fragment).toBeTruthy(); return t!.answer!; };

describe('n5p1 lessons', () => {
  it('has 9 steps and every picture exists', () => {
    expect(LESSONS.length).toBe(9);
    for (const s of LESSONS.flat().flatMap(l => l.screens)) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
  });

  it('step 1: disc sampling, spin and the collision time', () => {
    // R × √u puts a quarter of the dots inside R/2, and a ninth inside R/3.
    expect(discRadius(0.25, 1, true)).toBeCloseTo(0.5, 12);
    expect(discRadius(0.5, 1, false)).toBeCloseTo(0.5, 12);
    expect(answerFor('R/3')).toBeCloseTo(100 / 9, 1);
    expect(omega(10)).toBeCloseTo(0.6283, 4);
    expect(spinSpeed(10, 5)).toBeCloseTo(answerFor('10 s'), 2);
    expect(answerFor('−20')).toBe(40 / (0.5 + 0.5));
  });

  it('step 2: pairs, softening, two-body orbit, C++ index', () => {
    expect(answerFor('10,000')).toBe((10000 * 9999) / 2);
    expect(softPull(0.01, 0.05)).toBeCloseTo(75.43, 2);
    expect(softPull(0.01, 0)).toBeCloseTo(10000, 6);
    expect(softPull(1, 1)).toBeCloseTo(answerFor('d = ε'), 3);
    // Far away the softened and plain pulls agree; the softened pull peaks at ε/√2.
    expect(softPull(10, 0.05) * 100).toBeCloseTo(1, 4);
    expect(softPull(0.05 / Math.SQRT2, 0.05)).toBeGreaterThan(softPull(0.03, 0.05));
    expect(softPull(0.05 / Math.SQRT2, 0.05)).toBeGreaterThan(softPull(0.04, 0.05));
    const tb = twoBody(0.5, 1);
    expect(tb.v).toBeCloseTo(0.5, 12); expect(tb.T).toBeCloseTo(2 * Math.PI, 12); expect(tb.E).toBeCloseTo(-0.125, 12);
    expect(twoBody(0.5, 2).T).toBeCloseTo(answerFor('d = 2'), 2);
    expect(answerFor('particle **7**')).toBe(3 * 7 + 2);
  });

  it('step 2: the two-body leapfrog orbit stays on its circle', () => {
    // One body circling a fixed unit mass at r = 1 (the reduced problem): radius held to 1e-4 over a lap at dt = 0.001.
    let s: [number, number, number, number] = [1, 0, 0, 1]; let worst = 0;
    for (let i = 0; i < Math.round(2 * Math.PI / 0.001); i++) { s = leapfrogStep(s, 0.001); worst = Math.max(worst, Math.abs(Math.hypot(s[0], s[1]) - 1)); }
    expect(worst).toBeLessThan(1e-4);
  });

  it('step 3: Plummer sphere, dynamical times, energy and drift', () => {
    expect(plummerRadius(0.5, 1)).toBeCloseTo(1.305, 3);
    expect(plummerHalfMass(1)).toBeCloseTo(plummerRadius(0.5, 1), 12);
    expect(Math.pow(0.5, -2 / 3)).toBeCloseTo(1.587, 3);
    // Mass fraction inside the sampled radius comes back to u.
    for (const u of [0.1, 0.5, 0.9]) { const r = plummerRadius(u, 1.7); expect(r ** 3 / (r * r + 1.7 * 1.7) ** 1.5).toBeCloseTo(u, 10); }
    expect(answerFor('100** dynamical')).toBe(Math.round(100 / 0.01));
    expect(((-0.2498 + 0.25) / 0.25) * 100).toBeCloseTo(answerFor('−0.2500'), 6);
    expect(answerFor('dt = **0.01**. What step')).toBeCloseTo(4 * 0.01, 12);
  });

  it('step 3: leapfrog retraces its steps; RK4 and Euler do not', () => {
    expect(reverseTrip('lf', 0.5, 10)).toBeCloseTo(1, 12);
    expect(reverseTrip('rk4', 0.5, 10)).toBeCloseTo(0.9979, 4);
    expect(reverseTrip('euler', 0.5, 10)).toBeCloseTo(9.31, 2);
  });

  it('step 3: leapfrog energy error stays bounded; RK4 at the same cost slides', () => {
    const lf = energyDrift('lf', 0.01, 400, 400), rk = energyDrift('rk4', 0.04, 400, 400);
    const maxLf = Math.max(...lf.map(p => Math.abs(p[1])));
    expect(maxLf).toBeLessThan(0.002);
    expect(Math.abs(lf.at(-1)![1])).toBeLessThan(1e-5);
    expect(rk.at(-1)![1]).toBeLessThan(-0.005);
    // RK4's error keeps growing: it is bigger at the end than half way.
    expect(Math.abs(rk.at(-1)![1])).toBeGreaterThan(1.8 * Math.abs(rk[Math.floor(rk.length / 2)][1]));
    expect(kEnergy([1, 0, 0, 0.7])).toBeCloseTo(-0.755, 12);
  });

  it('step 4: centre of mass, box widths, opening angle, N log N', () => {
    expect(centreOfMass([1, 3], [0, 4])).toBe(3);
    expect(centreOfMass([2, 6], [1, 5])).toBe(answerFor('2 kg'));
    expect(100 / 2 ** 5).toBe(answerFor('**100** wide'));
    expect(2 / 0.3).toBeCloseTo(answerFor('**2** wide'), 2);
    expect(1e8 / (1e4 * Math.log2(1e4))).toBeCloseTo(answerFor('log₂'), -1);
  });

  it('step 4: the tree matches direct summation at θ = 0, and the trade-off board numbers', () => {
    const pts = clusterPoints(300, 3), ms = pts.map(() => 1 / 300), root = buildTree(pts, ms);
    // Total mass and centre of mass of the root equal those of all the stars.
    expect(root.m).toBeCloseTo(1, 12);
    expect(root.mx).toBeCloseTo(pts.reduce((a, p) => a + p[0], 0) / 300, 12);
    for (const i of [0, 50, 299]) {
      const t = treeAccel(root, pts, i, 0), d = directAccel(pts, ms, i);
      expect(t.n).toBe(299); expect(t.ax).toBeCloseTo(d.ax, 9); expect(t.ay).toBeCloseTo(d.ay, 9);
    }
    const p1000 = clusterPoints(1000, 21), r1 = treeTradeoff(p1000, 0.1), r3 = treeTradeoff(p1000, 0.3), r7 = treeTradeoff(p1000, 0.7);
    expect(Math.round(r1.inter)).toBe(681); expect(100 * r1.err).toBeCloseTo(0.018, 3);
    expect(Math.round(r3.inter)).toBe(279); expect(100 * r3.err).toBeCloseTo(0.41, 2);
    expect(Math.round(r7.inter)).toBe(95); expect(100 * r7.err).toBeCloseTo(2.7, 1);
  });

  it('step 5 and 6: Amdahl, profiles, efficiency, lanes, speedup table', () => {
    expect(amdahl(0.95, 1e12)).toBeCloseTo(1.05, 2);
    expect(amdahl(0.3, 4)).toBeCloseTo(answerFor('**70%** of the time'), 2);
    expect(PROFILE_EXAMPLE.reduce((a, p) => a + p[1], 0)).toBe(100);
    expect((1400 / 2000) * 100).toBe(answerFor('2,000'));
    expect(64 / 8).toBe(answerFor('cache line'));
    expect((5.6 / 8) * 100).toBeCloseTo(answerFor('5.6'), 9);
    expect(512 / 64).toBe(answerFor('AVX-512'));
    expect((1e16 + 1) - 1e16).toBe(0); expect((1e16 - 1e16) + 1).toBe(1);
    expect([120 / 80, 80 / 14, 14 / 6, 6 / 1.5].map(x => x.toFixed(1))).toEqual(['1.5', '5.7', '2.3', '4.0']);
    expect(120 / 1.5).toBe(answerFor('total speedup from the reference'));
  });

  it('step 7: exponential disc, circular speeds, drift', () => {
    expect(expDiscFrac(1)).toBeCloseTo(0.264, 3);
    expect(expDiscFrac(3)).toBeCloseTo(0.801, 3);
    expect(expDiscFrac(2)).toBeCloseTo(answerFor('2 R_d'), 3);
    expect(expDiscFrac(expDiscRadius(0.37))).toBeCloseTo(0.37, 10);
    expect(Math.sqrt((0.4 + 1.6) / 4)).toBeCloseTo(answerFor('R = **4**'), 3);
    expect(((-2.4985 + 2.5) / 2.5) * 100).toBeCloseTo(answerFor('−2.5000'), 6);
  });

  it('step 7: the merger picture keeps the two cores\' energy (leapfrog)', () => {
    const S = mergerStart();
    const E = () => { const [a, b] = S.cores; return 0.5 * (a.vx ** 2 + a.vy ** 2 + b.vx ** 2 + b.vy ** 2) - 1 / Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + 0.09); };
    const e0 = E(); let worst = 0;
    for (let i = 0; i < 3200; i++) { mergerStep(S, 0.01); worst = Math.max(worst, Math.abs((E() - e0) / e0)); }
    expect(e0).toBeLessThan(0);   // bound: they will come back
    expect(worst).toBeLessThan(0.01);
    expect(coreCircSpeed(1)).toBeCloseTo(Math.sqrt(1 / 1.09 ** 1.5), 12);
  });

  it('step 8: planets, Kepler fall-off, units, flat curves', () => {
    const GM = 1.32712e20, AU = 1.495979e11;
    expect(Math.sqrt(GM / AU) / 1000).toBeCloseTo(29.8, 1);
    expect(Math.sqrt(GM / (30.07 * AU)) / 1000).toBeCloseTo(5.4, 1);
    expect(200 * Math.sqrt(10 / 40)).toBe(answerFor('200 km/s'));
    const vUnit = Math.sqrt(G_KPC * 1e10), tUnitMyr = 3.0857e16 / vUnit / 3.15576e13;
    expect(vUnit).toBeCloseTo(207.4, 1);
    expect(tUnitMyr).toBeCloseTo(4.71, 2);
    expect(1000 / tUnitMyr).toBeCloseTo(212, 0);
    expect(0.85 * 207.4).toBeCloseTo(answerFor('0.85'), 1);
    // Disc alone falls; disc plus halo stays flat far out.
    const a = rotationCurve(10, 170, 5), b = rotationCurve(40, 170, 5), d = rotationCurve(40, 0, 5);
    expect(d.total).toBeLessThan(0.6 * a.disc);
    expect(Math.abs(b.total - a.total) / a.total).toBeLessThan(0.05);
    expect(vCirc(1 / G_KPC, 1)).toBeCloseTo(1, 12);
  });

  it('step 9: snapshot size', () => {
    expect((1e6 * 3 * 4) / 1e6).toBe(answerFor('million particles'));
  });
});
