/**
 * Numbers used in the n1p1 (Dodge the Debris) lessons, and the maths behind its lesson pictures.
 * Each value here appears in src/content/v3/lessons/n1p1.ts; if one changes, both must change.
 */
import { describe, it, expect } from 'vitest';
import {
  MU, R_EARTH, circularSpeed, periodS, gravityAt, bisectBrackets, halvingsNeeded, newtonIterates, newtonCount,
  forwardDiff, centralDiff, diffErrors, EPS, bestStep, orbitRun, pairCount, cellIndex, fitSlope, loglogTimes,
  closest, approachSetup, relSpeed, kineticJ, steelBallG, TNT_J_PER_G, kdSplits,
} from '../src/lab/v3/lessons/n1p1';
import { LESSONS } from '../src/content/v3/lessons/n1p1';
import { GUIDES_V3 } from '../src/content/v3/index';
import { VIZ } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';

const sq2 = (x: number) => x * x - 2;
const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

describe('n1p1 lessons: structure', () => {
  it('one list per guide step', () => { expect(LESSONS.length).toBe(GUIDES_V3.n1p1.steps.length); expect(LESSONS.length).toBe(12); });
  it('every n1p1 picture is registered and draws without throwing', () => {
    const names = Object.keys(VIZ).filter(k => k.startsWith('n1p1_'));
    expect(names.length).toBeGreaterThanOrEqual(13);
    for (const s of LESSONS.flat().flatMap(l => l.screens)) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
    for (const n of names) {
      const spec = VIZ[n], P: Record<string, number> = {};
      (spec.params ?? []).forEach(p => { P[p.k] = p.val; });
      const st = spec.stats?.(spec.init(P, {} as any), P);
      if (st) expect(st.length, n).toBeGreaterThan(0);
    }
  });
});

describe('step 1: units and vectors', () => {
  it('800 km in Earth units', () => near((R_EARTH + 800e3) / R_EARTH, 1.1256, 1e-4));
  it('400 km in Earth units', () => near((R_EARTH + 400e3) / R_EARTH, 1.063, 1e-3));
  it('length of (2, 3, 6)', () => expect(Math.hypot(2, 3, 6)).toBe(7));
});

describe('steps 2 and 3: root finding', () => {
  it('f(1.5) = 0.25', () => near(sq2(1.5), 0.25, 1e-12));
  it('two bisection steps give [1, 2] then [1, 1.5]', () => {
    const b = bisectBrackets(sq2, 0, 2, 2); expect(b[1]).toEqual([1, 2]); expect(b[2]).toEqual([1, 1.5]);
  });
  it('41 halvings from width 2 to under 1e-12; 9 from width 4 to under 0.01', () => {
    expect(halvingsNeeded(2, 1e-12)).toBe(41); expect(halvingsNeeded(4, 0.01)).toBe(9);
  });
  it('the halving example in the code screen takes 7 steps', () => expect(halvingsNeeded(100, 1.0000001)).toBe(7));
  it('lambda example and Counter example', () => { expect(((x: number) => 3 * x + 1)(4)).toBe(13); expect(3 + 4 + 4).toBe(11); });
  it('Newton from 1: 1.5, 1.41667, and full accuracy within 6 steps', () => {
    const xs = newtonIterates(sq2, x => 2 * x, 1, 4);
    expect(xs[1]).toBe(1.5); near(xs[2], 1.4167, 5e-5); near(xs[2] - Math.SQRT2, 0.00245, 1e-5);
    near(Math.abs(xs[3] - Math.SQRT2), 2.1e-6, 1e-7); expect(Math.abs(xs[4] - Math.SQRT2)).toBeLessThan(2e-12);
    const r = newtonCount(sq2, x => 2 * x, 1, 1e-12); expect(r.iters).toBeLessThan(10); near(r.root, Math.SQRT2, 1e-12);
  });
  it('Newton from 2.8: not yet at 4 steps, full accuracy at 5', () => {
    const xs = newtonIterates(sq2, x => 2 * x, 2.8, 5);
    expect(Math.abs(xs[4] - Math.SQRT2)).toBeGreaterThan(1e-9); expect(Math.abs(xs[5] - Math.SQRT2)).toBeLessThan(1e-14);
  });
  it('Newton stops at a flat tangent', () => expect(newtonIterates(sq2, x => 2 * x, 0, 3)).toEqual([0]));
});

describe('step 4: derivatives and step size', () => {
  it('h = 0.1 values', () => {
    near(forwardDiff(Math.sin, 1, 0.1), 0.4974, 5e-5); near(centralDiff(Math.sin, 1, 0.1), 0.5394, 5e-5);
    near(diffErrors(0.1).fw, 0.0429, 5e-5); near(diffErrors(0.1).ce, 0.0009, 5e-6);
  });
  it('halving h: forward halves, central quarters; h = 0.01 central about 0.000009', () => {
    near(diffErrors(0.05).fw, 0.0213, 5e-5); near(diffErrors(0.05).ce, 0.00023, 5e-6); near(diffErrors(0.01).ce, 0.000009, 1e-7);
  });
  it('machine epsilon and the theory for the best h', () => {
    expect(EPS).toBe(Number.EPSILON); expect(1 + 1e-17 === 1).toBe(true);
    near(Math.sqrt(EPS), 1.5e-8, 1e-9); near(Math.cbrt(EPS), 6e-6, 1e-7);
    expect(Math.floor(Math.log10(Math.sqrt(EPS)))).toBe(-8);
  });
  it('measured best h: forward 1e-8 (error 3.0e-9), central 1e-5 (error 1.1e-11)', () => {
    const b = bestStep(); expect(b.fw.k).toBe(-8); expect(b.ce.k).toBe(-5); near(b.fw.e, 3.0e-9, 1e-10); near(b.ce.e, 1.1e-11, 1e-12);
  });
});

describe('step 5: orbits', () => {
  it('circular speed and period at 400 km', () => { near(circularSpeed(R_EARTH + 400e3), 7672.6, 0.05); near(periodS(R_EARTH + 400e3) / 60, 92.4, 0.05); near(periodS(R_EARTH + 400e3), 5545, 1); });
  it('circular speed at 800 km', () => near(circularSpeed(R_EARTH + 800e3), 7455.5, 0.1));
  it('gravity at the station', () => near(gravityAt(6.771e6), 8.69, 0.005));
  it('dt = 1 s over 5,400 s: Euler drifts about 95 km, leapfrog about 4 m', () => {
    near(orbitRun('euler', 1, 5400).worst / 1000, 95, 0.5);
    const lf = orbitRun('leapfrog', 1, 5400).worst; expect(lf).toBeLessThan(1000); near(lf, 4, 1);
  });
  it('MU is the guide value', () => expect(MU).toBe(3.986004418e14));
});

describe('steps 6 to 8: arrays, pairs and cost', () => {
  it('array size and speedups', () => { expect(20000 * 3).toBe(60000); near(2.4 / 0.016, 150, 1e-9); near(18 / 0.12, 150, 1e-9); });
  it('pair counts', () => { expect(pairCount(4)).toBe(6); expect(pairCount(40)).toBe(780); expect(pairCount(2000)).toBe(1999000); expect(pairCount(20000)).toBe(199990000); });
  it('grid cell index, including negatives', () => { expect(cellIndex(125000, 50000)).toBe(2); expect(Math.floor(-0.3)).toBe(-1); expect(Math.trunc(-0.3) === 0).toBe(true); });
  it('3D neighbourhood is 27 boxes; set keeps one copy', () => { expect(3 ** 3).toBe(27); expect(new Set(['1,2', '1,2', '3,4']).size).toBe(2); });
  it('k-d tree: 10 levels for 1,024; the picture makes 2^d - 1 cuts', () => {
    expect(Math.log2(1024)).toBe(10);
    const pts = Array.from({ length: 64 }, (_, i) => [(i * 37) % 64 / 64, (i * 11) % 64 / 64] as [number, number]);
    expect(kdSplits(pts, 6).length).toBe(63);
  });
  it('big-O: 2 s at 5,000 becomes 32 s at 20,000', () => near(2 * (20000 / 5000) ** 2, 32, 1e-9));
  it('log-log slope from two timings, and the picture fit recovers p', () => {
    near(Math.log10(4.8 / 0.3) / Math.log10(4), 2, 1e-12);
    near(fitSlope([1000, 2000, 4000], [0.5, 1, 2]), 1, 1e-12);
    for (const p of [1, 1.5, 2]) near(fitSlope([1000, 2000, 5000, 10000, 20000, 50000], loglogTimes(p)), p, 0.03);
  });
});

describe('steps 9 to 12: approach, energy, viewer', () => {
  it('hand case: 20 km miss, lower orbit 11.3 m/s faster', () => {
    near((6.791e6 - 6.771e6), 20000, 1e-6);
    near(circularSpeed(6.771e6) - circularSpeed(6.791e6), 11.3, 0.01); near(circularSpeed(6.791e6), 7661.3, 0.05);
  });
  it('the approach picture: closest time and miss distance', () => {
    const { A0, vA, B0, vB } = approachSetup(25);
    const c = closest([B0[0] - A0[0], B0[1] - A0[1]], [vB[0] - vA[0], vB[1] - vA[1]]);
    near(c.miss, 25, 1e-9); near(c.t, 50 + (25 * Math.SQRT2) / 16, 1e-9);
  });
  it('bisection midpoint 210 s', () => expect((180 + 240) / 2).toBe(210));
  it('relative speeds', () => { near(relSpeed(7.67, 60), 7.67, 1e-9); near(relSpeed(7.67, 90), 10.85, 0.005); near(relSpeed(7.67, 180), 15.34, 0.005); near(relSpeed(7672.6, 180) / 1000, 15.35, 0.005); });
  it('the 1 cm bolt: 0.524 cm³, 4.08 g, 204 kJ, 48.8 g TNT', () => {
    near((4 / 3) * Math.PI * 0.5 ** 3, 0.524, 5e-4); near(steelBallG(1), 4.08, 0.005);
    const E = kineticJ(steelBallG(1) / 1000, 10000); near(E, 204000, 300); near(204000 / TNT_J_PER_G, 48.8, 0.05);
  });
  it('7 days in seconds; time-lapse and flash', () => {
    expect(7 * 24 * 3600).toBe(604800); expect(60 * 30).toBe(1800);
    near(5545 / 1800, 3.08, 0.005); expect(0.5 * 60).toBe(30);
  });
});
