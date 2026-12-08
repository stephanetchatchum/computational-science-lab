/**
 * Numbers in the n2p2 (Radiation Shield) lessons, and the maths behind its pictures.
 */
import { describe, it, expect } from 'vitest';
import { LESSONS } from '../src/content/v3/lessons/n2p2';
import { VIZ } from '../src/content/legacy/viz.js';
import {
  axisDistance, whereIs, sliceFraction, survive, samplePath, meanAndError, fracSE, relErr,
  buildupParts, bestThickness, missionDose, cylinderArea, shieldMass, dayRate, doseForMass, leastMass, logPos, heat,
} from '../src/lab/v3/lessons/n2p2';
import { rng } from '../src/lab/v3/lessons01';

const answers = () => LESSONS.flat().flatMap(l => l.screens).filter(s => s.answer !== undefined).map(s => s.answer!);

describe('n2p2 lesson structure', () => {
  it('has 8 steps and every picture is registered', () => {
    expect(LESSONS.length).toBe(8);
    for (const s of LESSONS.flat().flatMap(l => l.screens)) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
  });
  it('all own pictures start with n2p2_', () => {
    const own = Object.keys(VIZ).filter(k => k.startsWith('n2p2_'));
    expect(own.length).toBe(11);
  });
});

describe('step 1: habitat', () => {
  it('mission length and distance from the axis', () => {
    expect(180 + 500 + 180).toBe(860);
    expect(axisDistance(1.5, 1.0)).toBeCloseTo(1.80, 2);
    expect(whereIs(1.5, 1.0, 2, 0.05)).toBe('inside');
    expect(whereIs(2.02, 0, 2, 0.05)).toBe('in the wall');
    expect(whereIs(2.5, 0, 2, 0.05)).toBe('outside');
    expect(Math.round((2.05 - 2.0) * 1000)).toBe(50);
  });
});

describe('step 2: probability and the exponential', () => {
  it('chances multiply', () => { expect(0.95 ** 3).toBeCloseTo(0.857, 3); expect(0.95 * 0.95).toBeCloseTo(0.9025, 6); });
  it('thin slices tend to e^-1', () => {
    expect(sliceFraction(20, 20, 0.05)).toBeCloseTo(0.3585, 4);
    expect(sliceFraction(200, 20, 0.05)).toBeCloseTo(0.3670, 4);
    expect(sliceFraction(2000, 20, 0.05)).toBeCloseTo(0.3678, 4);
    expect(survive(20, 0.05) * 100).toBeCloseTo(36.8, 1);
  });
  it('mean free path is 1/mu, and the sampled mean agrees', () => {
    expect(1 / 0.05).toBe(20);
    const r = rng(1); let s = 0; const n = 200000; for (let i = 0; i < n; i++) s += samplePath(1 - r(), 0.05);
    expect(Math.abs(s / n - 20)).toBeLessThan(1);
  });
});

describe('step 3: inverse-transform sampling', () => {
  it('ln values and sampled paths', () => {
    expect(-Math.log(0.5) / 0.05).toBeCloseTo(13.86, 2);
    expect(samplePath(0.25, 0.05)).toBeCloseTo(27.73, 2);
    expect(samplePath(Math.exp(-1), 0.05)).toBeCloseTo(20, 9);
    expect(200000 * survive(40, 0.05)).toBeCloseTo(27067, 0);
  });
  it('sampled fraction past 20 mm matches e^-1', () => {
    const r = rng(2); let k = 0; const n = 100000; for (let i = 0; i < n; i++) if (samplePath(1 - r(), 0.05) > 20) k++;
    expect(Math.abs(k / n - Math.exp(-1))).toBeLessThan(4 * fracSE(Math.exp(-1), n));
  });
});

describe('step 4: uncertainty', () => {
  it('standard error halves with four times the particles', () => {
    const p = Math.exp(-1);
    expect(fracSE(p, 20000)).toBeCloseTo(0.0034, 4);
    expect(fracSE(p, 80000)).toBeCloseTo(0.0017, 4);
    expect(fracSE(p, 20000) / fracSE(p, 80000)).toBeCloseTo(2, 9);
    expect(0.8 / 4).toBeCloseTo(0.2, 9);
  });
  it('sum and sum of squares', () => {
    const a = meanAndError([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(a.mean).toBe(5); expect(a.sigma).toBe(2); expect(a.se).toBeCloseTo(0.707, 3);
    expect(meanAndError([1, 3, 3, 5]).sigma).toBeCloseTo(1.414, 3);
  });
  it('relative errors front and back', () => {
    expect(20000 * survive(20, 0.05)).toBeCloseTo(7358, 0);
    expect(relErr(survive(20, 0.05), 20000) * 100).toBeCloseTo(0.93, 2);
    expect(survive(150, 0.05)).toBeCloseTo(0.00055, 5);
    expect(20000 * survive(150, 0.05)).toBeCloseTo(11, 0);
    expect(relErr(survive(150, 0.05), 20000) * 100).toBeCloseTo(30, 0);
  });
});

describe('step 5: scattering and secondaries', () => {
  it('steps in 2D and 3D', () => {
    expect(10 + 20 * Math.cos(Math.PI / 3)).toBeCloseTo(20, 9);
    expect(Math.hypot(0.6, 0, 0.8)).toBeCloseTo(1, 12);
    expect(10 + 20 * 0.8).toBeCloseTo(26, 9);
  });
  it('energy falls below 0.1 after 5 scatters', () => {
    expect(0.6 ** 4).toBeGreaterThan(0.1); expect(0.6 ** 5).toBeLessThan(0.1);
    expect(0.6 ** 4).toBeCloseTo(0.130, 3); expect(0.6 ** 5).toBeCloseTo(0.078, 3);
  });
  it('the build-up model has its best thickness at 61.4 mm', () => {
    const bt = bestThickness(0.3);
    expect(bt).toBeCloseTo(61.4, 1);
    expect(buildupParts(bt - 1, 0.3).total).toBeGreaterThan(buildupParts(bt, 0.3).total);
    expect(buildupParts(bt + 1, 0.3).total).toBeGreaterThan(buildupParts(bt, 0.3).total);
    expect(buildupParts(0, 0.3).total).toBeCloseTo(1, 12);
    expect(bestThickness(0)).toBe(Infinity);
    expect(bestThickness(4)).toBe(0);
  });
  it('stack count', () => { expect(1 + 3 + 3 * 2).toBe(10); });
});

describe('step 6: dose', () => {
  it('gray, sievert and the mission', () => {
    expect(0.7 / 70 * 1000).toBeCloseTo(10, 9);
    expect(3.5 / 70 * 1000).toBeCloseTo(50, 9);
    expect(0.481 * 3.82).toBeCloseTo(1.84, 2);
    expect(2 * 2 + 1 * 20).toBe(24);
    expect(0.6 * 1.8).toBeCloseTo(1.08, 9); expect(0.02 * 1.8).toBeCloseTo(0.036, 9);
    expect(missionDose(180, 500, 180)).toBeCloseTo(968, 9);
    expect(360 * 1.8).toBeCloseTo(648, 9); expect(500 * 0.64).toBeCloseTo(320, 9);
    const r = missionDose(180, 500, 180) / 1000 / 1.01; expect(r).toBeGreaterThan(0.5); expect(r).toBeLessThan(2);
  });
});

describe('step 7: mass budget', () => {
  it('areas and masses', () => {
    expect(cylinderArea(2, 8)).toBeCloseTo(100.5, 1);
    expect(shieldMass(cylinderArea(2, 8), 0.01, 2700)).toBeCloseTo(2714, 0);
    expect(cylinderArea(1, 2, true)).toBeCloseTo(18.85, 2);
    expect(cylinderArea(2, 8, true)).toBeCloseTo(125.7, 1);
    expect(shieldMass(18.85, 0.05, 1000)).toBeCloseTo(942.5, 6);
    expect(shieldMass(cylinderArea(1, 2, true), 0.05, 1000)).toBeCloseTo(942, 0);
    expect(shieldMass(cylinderArea(2, 8, true), 0.05, 1000)).toBeCloseTo(6283, 0);
  });
  it('time-weighted rate', () => { expect(dayRate(1.8, 0.9, 8)).toBeCloseTo(1.5, 12); });
  it('the optimiser example and the knee', () => {
    expect(4 + 2 * 2).toBe(8); expect(4 * 2).toBe(8);
    const saves = [0, 1, 2, 3].map(k => 100 * Math.exp(-k));
    expect(saves[1]).toBeCloseTo(36.8, 1); expect(saves[2]).toBeCloseTo(13.5, 1); expect(saves[3]).toBeCloseTo(5.0, 1);
    expect(saves[0] - saves[1]).toBeCloseTo(63.2, 1); expect(saves[1] - saves[2]).toBeCloseTo(23.3, 1); expect(saves[2] - saves[3]).toBeCloseTo(8.6, 1);
    expect(doseForMass(0)).toBeCloseTo(0.968, 9);
    expect(leastMass(0.6)).toBeCloseTo(2008, 0);
    expect(doseForMass(leastMass(0.6))).toBeCloseTo(0.6, 9);
  });
});

describe('step 8: rendering', () => {
  it('cell count, log scale and colour', () => {
    expect(40 * 40 * 80).toBe(128000);
    expect(Math.log10(0.001)).toBeCloseTo(-3, 12);
    expect(logPos(1)).toBeCloseTo(1, 12); expect(logPos(1e-4)).toBeCloseTo(0, 12);
    expect(heat(0)).toBe('rgb(12,8,40)'); expect(heat(1)).toBe('rgb(252,230,120)');
  });
});

describe('every numeric answer is tested above', () => {
  it('answers list', () => {
    expect(answers()).toEqual([860, 1.8, 0.857, 36.8, 20, 13.9, 27.7, 27067, 0.2, 1.414, 30, 20, 26, 61.4, 10, 50, 24, 0.968, 942.5, 1.5, 8, 2008, 128000, -3]);
  });
});
