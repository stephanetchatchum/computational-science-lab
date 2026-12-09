/** Checks every number taught in the n5p3 lessons and the maths behind its pictures. */
import { describe, it, expect } from 'vitest';
import { VIZ } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';
import {
  boxMass, legPoints, gravTorque, pendulumPeriod, physicalPeriod, swing, drift, measuredPeriod, sinkDepth, maxStableDt, dropOnSpring,
  slipAngle, sineCmd, centreOfMass, insideConvex, neuron, paramCount, oneLoss, oneGrad, centralDiff, chainExample, rankAverage, simSteps,
  reward, descend, median, pushDist, smoothedPush, percentDrop, walkScore, curve,
} from '../src/lab/v3/lessons/n5p3';
import { LESSONS, GEN_ROWS } from '../src/content/v3/lessons/n5p3';

const NAMES = ['n5p3_leg', 'n5p3_torque', 'n5p3_pendulum', 'n5p3_energy', 'n5p3_contact', 'n5p3_ramp', 'n5p3_sine', 'n5p3_balance',
  'n5p3_neuron', 'n5p3_network', 'n5p3_slope', 'n5p3_es', 'n5p3_descent', 'n5p3_kink', 'n5p3_seeds'];

describe('n5p3 lessons', () => {
  it('has 9 steps and every picture it uses is registered', () => {
    expect(LESSONS.length).toBe(9);
    for (const n of NAMES) expect(VIZ[n], n).toBeTruthy();
    for (const s of LESSONS.flat().flatMap(l => l.screens)) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
  });

  it('step 1: masses, counts and the leg', () => {
    expect(boxMass(0.4, 0.08, 0.08)).toBeCloseTo(2.56, 10);
    expect(boxMass(0.4, 0.05, 0.05)).toBeCloseTo(1, 10);
    expect(1 + 4 * 2).toBe(9);
    expect(legPoints(0.8, 0.4, 0.4, 0, 0).fy).toBeCloseTo(0, 12);
    const p = legPoints(0.8, 0.4, 0.4, 30, -30);
    expect(p.ky).toBeCloseTo(0.4536, 4);
    expect(p.fy * 100).toBeCloseTo(5.36, 2);
  });

  it('step 2: torque, inertia, period, drift', () => {
    expect(gravTorque(2, 0.5, 30)).toBeCloseTo(4.905, 10);
    expect(gravTorque(2, 0.5, 0)).toBe(0);
    expect(gravTorque(2, 0.5, 30) / (2 * 0.5 ** 2)).toBeCloseTo(9.81, 10);
    expect((2 * 0.25) / 3).toBeCloseTo(0.1667, 4);
    expect(3 * 0.4 ** 2).toBeCloseTo(0.48, 12);
    expect(pendulumPeriod(0.5)).toBeCloseTo(1.4185, 4);
    expect(pendulumPeriod(2)).toBeCloseTo(2.837, 3);
    expect(physicalPeriod((1 * 0.25) / 3, 1, 0.25)).toBeCloseTo(1.158, 3);
    // the measured period matches the formula for a small swing, and is longer by about 0.7 ms at 5° and 11 ms at 20°
    expect((measuredPeriod(0.5, 2, 0.5, 5) - pendulumPeriod(0.5)) * 1000).toBeCloseTo(0.7, 1);
    expect(Math.round((measuredPeriod(0.5, 2, 0.5, 20) - pendulumPeriod(0.5)) * 1000)).toBe(11);
    expect(measuredPeriod(0.25 / 3, 1, 0.25, 2)).toBeCloseTo(1.158, 2);
    // energy drift board at dt = 0.001 over 10,000 steps
    const e = drift(swing(0.5, 2, 0.5, 20, 0.001, 10000, 'euler').es);
    expect(Math.round(e * 100)).toBe(21);
    const semi = swing(0.5, 2, 0.5, 20, 0.001, 10000, 'semi').es;
    expect(drift(semi) * 100).toBeCloseTo(0.01, 2);
    expect(Math.max(...semi.map(v => Math.abs(v / semi[0] - 1))) * 100).toBeCloseTo(0.2, 1);
    expect(drift(swing(0.5, 2, 0.5, 20, 0.001, 10000, 'leapfrog').es) * 100).toBeCloseTo(0.0000003, 7);
    expect(((2.0016 - 2) / 2) * 100).toBeCloseTo(0.08, 10);
  });

  it('step 3: contact and friction', () => {
    expect(sinkDepth(2, 20000) * 1000).toBeCloseTo(0.981, 6);
    expect(Math.sqrt(20000 / 2)).toBeCloseTo(100, 10);
    expect(maxStableDt(20000, 2)).toBeCloseTo(0.02, 10);
    expect(maxStableDt(80000, 2)).toBeCloseTo(0.01, 10);
    const ys = dropOnSpring(2, 20000, 0.5, 0.002, 1.5);
    expect(ys[ys.length - 1]).toBeCloseTo(-sinkDepth(2, 20000), 5);
    expect(slipAngle(0.6)).toBeCloseTo(30.96, 2);
    expect(slipAngle(0.8)).toBeCloseTo(38.66, 2);
    expect(slipAngle(1)).toBeCloseTo(45, 10);
  });

  it('step 4: sine commands, centre of mass, baseline', () => {
    expect(sineCmd(30, 2, 0, 0.125)).toBeCloseTo(30, 10);
    expect(sineCmd(30, 2, 0, 0.1)).toBeCloseTo(28.53, 2);
    expect(centreOfMass([8, 3, 3], [0, 0.5, -0.5])).toBeCloseTo(0, 12);
    expect(centreOfMass([8, 3, 3, 2], [0, 0.5, -0.5, 0.7]) * 100).toBeCloseTo(8.75, 10);
    const sq: [number, number][] = [[0.5, 0.3], [0.5, -0.3], [-0.5, -0.3], [-0.5, 0.3]];
    expect(insideConvex([0.1, 0.05], sq)).toBe(true);
    expect(insideConvex([0.6, 0], sq)).toBe(false);
    expect(insideConvex([0, 0], [[0.5, 0.3], [-0.5, -0.3]])).toBe(false);
    expect(2.15 - 0.4).toBeCloseTo(1.75, 12);
  });

  it('step 5: neurons, networks and gradients', () => {
    const n = neuron([0.5, -1], [2, 0.5], 0.1);
    expect(n.s).toBeCloseTo(0.6, 12); expect(n.out).toBeCloseTo(0.537, 3);
    const t = neuron([0.8, 0.3], [1, -2], 0);
    expect(t.s).toBeCloseTo(0.2, 12); expect(t.out).toBeCloseTo(0.197, 3);
    expect(paramCount([8, 16, 4])).toBe(212);
    expect(8 * 16 + 16).toBe(144); expect(16 * 4 + 4).toBe(68);
    expect(Math.tanh(0.5)).toBeCloseTo(0.4621, 4);
    expect(1 - Math.tanh(0.5) ** 2).toBeCloseTo(0.7864, 4);
    expect(oneGrad(0.5, 1, 0)).toBeCloseTo(0.7269, 4);
    expect(oneGrad(0.5, 1, 0.5)).toBeCloseTo(-0.0596, 4);
    for (const w of [-1.3, 0.2, 0.5, 1.7]) expect(Math.abs(centralDiff(v => oneLoss(v, 1, 0.3), w, 1e-6) - oneGrad(w, 1, 0.3))).toBeLessThan(1e-8);
    const c = chainExample(1, 0.5, 2, 1);
    expect(c.y).toBeCloseTo(0.9242, 4); expect(c.dy).toBeCloseTo(-0.1515, 4); expect(c.dw2).toBeCloseTo(-0.07, 4);
    expect(c.dh).toBeCloseTo(-0.3031, 4); expect(c.dw1).toBeCloseTo(-0.2383, 4);
    const L = (w2: number) => (w2 * Math.tanh(0.5) - 1) ** 2;
    expect(L(2.00001)).toBeCloseTo(0.0057397, 7); expect(L(1.99999)).toBeCloseTo(0.0057411, 7);
    expect((0.0057397 - 0.0057411) / 0.00002).toBeCloseTo(-0.07, 6);
    expect(centralDiff(L, 2, 1e-5)).toBeCloseTo(c.dw2, 8);
    expect(centralDiff(w1 => (2 * Math.tanh(w1) - 1) ** 2, 0.5, 1e-5)).toBeCloseTo(c.dw1, 8);
    // the gradcheck picture's best step sits between 1e-7 and 1e-6
    const x = 0.7, y = 0.3, w = 0.45, Lg = (v: number) => (Math.tanh(v * x) - y) ** 2, an = 2 * (Math.tanh(w * x) - y) * (1 - Math.tanh(w * x) ** 2) * x;
    let best = [0, 1e9]; for (let k = 1; k <= 14; k += 0.25) { const e = Math.abs(centralDiff(Lg, w, 10 ** -k) - an); if (e < best[1]) best = [k, e]; }
    expect(best[0]).toBeGreaterThanOrEqual(6); expect(best[0]).toBeLessThanOrEqual(7);
  });

  it('step 6: evolution, reward, cost', () => {
    expect(rankAverage([[1.3], [0.9], [1.1], [0.8]], [2.4, 1.1, 2.0, 0.7], 2)[0]).toBeCloseTo(1.2333, 4);
    expect(rankAverage([[0.5], [0.2]], [3, 1], 2)[0]).toBeCloseTo(0.4, 12);
    expect(1 + 0.2 * 1.5).toBeCloseTo(1.3, 12);
    expect(reward(4, false, 120)).toBeCloseTo(2.8, 12);
    expect(reward(6.5, true, 150)).toBeCloseTo(0, 12);
    expect(simSteps(50, 300, 10, 0.005)).toBe(30_000_000);
    expect(simSteps(40, 500, 10, 0.005)).toBe(40_000_000);
    expect(walkScore(1.2, 0.8)).toBeCloseTo(3, 2);
  });

  it('step 7: descent, pytorch example, median, contact slope', () => {
    const ws = descend(0, 0.1, 3);
    expect(ws[1]).toBeCloseTo(0.6, 12); expect(ws[2]).toBeCloseTo(1.08, 12); expect(ws[3]).toBeCloseTo(1.464, 12);
    expect(descend(1, 0.25, 1)[1]).toBeCloseTo(2, 12);
    expect(descend(0, 0.5, 1)[1]).toBeCloseTo(3, 12);
    expect(Math.abs(descend(0, 1.05, 20)[20] - 3)).toBeGreaterThan(3);
    expect(2 * 3 * 2).toBe(12);
    expect(median([4.1, 6.3, 2.2, 5.0, 5.8])).toBe(5.0);
    expect(centralDiff(pushDist, 1.5, 1e-3)).toBe(0);
    expect(centralDiff(v => smoothedPush(v, 1), 1.5, 1e-3)).toBeGreaterThan(0.005);
    for (let s = 1; s <= 5; s++) expect(curve('es', s, 40)).toBeGreaterThan(0);
  });

  it('steps 8 and 9: generalisation and delay', () => {
    expect(16 * 9.81 * Math.sin(Math.PI / 18)).toBeCloseTo(27.3, 1);
    expect(0.8 * 2 / 3).toBeCloseTo(0.533, 3);
    expect(slipAngle(0.8 * 2 / 3)).toBeCloseTo(28.1, 1);
    expect(slipAngle(0.4)).toBeCloseTo(21.8, 1);
    expect(percentDrop(8, 5.2)).toBeCloseTo(35, 10);
    expect(GEN_ROWS.slice(1).map(([, d]) => Math.round(percentDrop(GEN_ROWS[0][1], d)))).toEqual([20, 50, 35]);
    expect(1.5 * 0.04 * 100).toBeCloseTo(6, 10);
  });
});
