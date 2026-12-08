/**
 * Numbers used in the n2p1 (Find the Submarine) lessons, and the maths behind its pictures.
 * Reference values were computed independently with NumPy.
 */
import { describe, it, expect } from 'vitest';
import * as M from '../src/lab/v3/lessons/n2p1';
import { LESSONS } from '../src/content/v3/lessons/n2p1';
import { VIZ } from '../src/content/legacy/viz.js';

const close = (a: number, b: number, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

describe('n2p1 pictures exist', () => {
  it('every n2p1 widget used by a lesson is registered and has a draw function', () => {
    const used = LESSONS.flat().flatMap(l => l.screens).map(s => s.figure).filter(Boolean) as string[];
    expect(used.length).toBeGreaterThan(10);
    for (const f of used) { expect(f.startsWith('n2p1_')).toBe(true); expect(typeof VIZ[f].draw).toBe('function'); }
  });
  it('there are 11 steps of lessons', () => expect(LESSONS.length).toBe(11));
});

describe('step 1 and 2: coordinates, systems, matrices', () => {
  it('hydrophone distances', () => {
    close(Math.hypot(3000, 6000), 6708.2039, 1e-3);
    close(M.dist3([-3000, -3000, 0], [3000, -3000, 0]), 6000);
  });
  it('two lines cross where both equations hold', () => {
    expect(M.cross2(2, 1, 7, 4, 5, 23)).toEqual([2, 3]);
    expect(M.cross2(2, 1, 7, 1, 1, 4)).toEqual([3, 1]);
    expect(M.cross2(2, 1, 7, 4, 2, 10)).toBeNull();
    expect(M.cross2(1, 1, 10, 2, 3, 26)).toEqual([4, 6]);
  });
  it('matrix times vector', () => {
    expect(M.matVec([[2, 1], [4, 5]], [2, 3])).toEqual([7, 23]);
    expect(M.matVec([[1, 2], [3, 4]], [5, 6])).toEqual([17, 39]);
    expect(M.matVec([[3, 0], [0, 3]], [1, 2])).toEqual([3, 6]);
  });
});

describe('step 3: elimination, pivoting, LU', () => {
  it('elimination stages on the worked 3×3 system', () => {
    const st = M.elimStages();
    expect(st.length).toBe(7);
    expect(st[2].M[2]).toEqual([0, 3, 5, 8]);
    expect(st[1].M[1]).toEqual([0, 1, 1, 2]);
    expect(st[3].M[2]).toEqual([0, 0, 2, 2]);
    expect(st[3].L).toEqual([[1, 0, 0], [2, 1, 0], [4, 3, 1]]);
    expect(st[6].x).toEqual([1, 1, 1]);
  });
  it('a tiny pivot destroys the answer without a row swap, and not with one', () => {
    const bad = M.pivotDemo(1e-17, false), good = M.pivotDemo(1e-17, true);
    expect(bad[0]).toBe(0);
    close(good[0], 1, 1e-12); close(good[1], 1, 1e-12);
  });
  it('LU numbers in the lesson', () => {
    const st = M.elimStages([[2, 1], [4, 5]], [7, 23]);
    expect(st[1].M[1].slice(0, 2)).toEqual([0, 3]);
    expect(st[1].L[1][0]).toBe(2);
    expect(st[st.length - 1].x).toEqual([2, 3]);
    const st2 = M.elimStages([[2, 1], [6, 8]], [0, 0]);
    expect(st2[1].M[1][1]).toBe(5);
  });
});

describe('step 4 and 5: sound and inversion', () => {
  it('arrival times at 1500 m/s', () => {
    const t = M.arrivalTimes([800, -400, -2000], M.SPREAD);
    close(t[3], 1.4605934867, 1e-9);
    close(M.dist3([800, -400, -2000], [0, 0, 0]), 2190.890230, 1e-5);
    close(1500 * 0.004, 6); close(3000 / 1500, 2);
  });
  it('subtraction trick on the flat map', () => {
    const f = M.trilat2(Math.sqrt(5e6), Math.sqrt(13e6), Math.sqrt(2e6));
    close(f[0], 1000, 1e-9); close(f[1], 2000, 1e-9);
  });
  it('depth from one sphere', () => {
    const r = M.dist3([800, -400, -2000], [0, 0, 0]);
    close(Math.sqrt(r * r - 800 ** 2 - 400 ** 2), 2000, 1e-9);
  });
});

describe('step 6 to 8: geometry, conditioning, SVD', () => {
  it('unit vector', () => { close(-1200 / Math.hypot(-1200, 0, 1600), -0.6); });
  it('spread layout: condition number 1.4445 and singular values from NumPy', () => {
    const G = M.geomMatrix(M.SPREAD), { s } = M.svdTall(G);
    close(M.condOf(G), 1.4444730212, 1e-8);
    close(s[0], 1.30657501, 1e-7); close(s[1], 1.214364, 1e-6); close(s[2], 0.90453403, 1e-7);
  });
  it('line layout is singular and blind sideways (y)', () => {
    const G = M.geomMatrix(M.LINE);
    expect(M.condOf(G)).toBe(Infinity);
    for (const row of G) close(row[1], 0);
    const v = M.svdTall(G).V[2]; close(Math.abs(v[1]), 1, 1e-9);
  });
  it('layouts in between, as NumPy gives them', () => {
    close(M.condOf(M.geomMatrix(M.layout(0.9))), 9.601, 1e-3);
    close(M.condOf(M.geomMatrix(M.layout(0.99))), 100.079, 1e-3);
    close(M.rmsError(M.geomMatrix(M.layout(0.99)), 1.5), 100.414, 1e-3);
    close(M.rmsError(M.geomMatrix(M.SPREAD), 1.5), 2.365, 1e-3);
  });
  it('the noisy-fix cloud matches the expected RMS', () => {
    const G = M.geomMatrix(M.layout(0.9)), e = M.rmsOf(M.noisyFixes(G, 1.5, 4000, 3));
    expect(Math.abs(e / M.rmsError(G, 1.5) - 1)).toBeLessThan(0.05);
  });
  it('the log-log board numbers', () => {
    const d = M.conditioningStudy(1);
    expect(d[0].err.toFixed(1)).toBe('2.4');
    expect(d[4].cond.toFixed(1)).toBe('19.6'); expect(d[4].err.toFixed(1)).toBe('18.9');
    expect(Math.round(d[7].cond)).toBe(201); expect(Math.round(d[7].err)).toBe(203);
    // straight line of slope about 1 on log-log axes
    const slope = (Math.log10(d[9].err) - Math.log10(d[5].err)) / (Math.log10(d[9].cond) - Math.log10(d[5].cond));
    expect(Math.abs(slope - 1)).toBeLessThan(0.05);
  });
  it('2×2 SVD example', () => {
    const { s } = M.svd2(2, 1, 1, 1.5);
    close(s[0], 2.78077641, 1e-7); close(s[1], 0.71922359, 1e-7);
    expect((s[0] / s[1]).toFixed(2)).toBe('3.87');
    expect((1.307 / 0.905).toFixed(2)).toBe('1.44');
  });
  it('normal equations square the condition number', () => {
    const G = M.geomMatrix(M.layout(0.9)), k = M.condOf(G);
    const GtG = [0, 1, 2].map(i => [0, 1, 2].map(j => G.reduce((a, r) => a + r[i] * r[j], 0)));
    const ev = M.symEig(GtG).vals; close(ev[0] / ev[2], k * k, 1e-6 * k * k);
    close(1 + 9 + 25, 35);
  });
});

describe('step 9 to 11: least squares, regularisation, tracking, write-up', () => {
  it('least-squares line through the six points', () => {
    const b = M.lsqLine(M.LSQ_X, M.LSQ_Y);
    close(b.m, 0.745714286, 1e-8); close(b.c, 1.319047619, 1e-8);
    expect(M.sse(M.LSQ_X, M.LSQ_Y, b.m, b.c)).toBeLessThan(M.sse(M.LSQ_X, M.LSQ_Y, b.m + 0.01, b.c));
    close((9.8 + 10.1 + 10.4) / 3, 10.1, 1e-12);
  });
  it('one-unknown Tikhonov examples', () => {
    close(0.01 * 0.3 / (0.01 ** 2 + 0.0003), 7.5, 1e-9);
    close(0.01 * 0.3 / (0.01 ** 2 + 0.0001), 15, 1e-9);
  });
  it('regularisation: a minimum for the bad layout, only worse for the good one', () => {
    const Gb = M.geomMatrix(M.layout(0.99)), Gg = M.geomMatrix(M.SPREAD);
    close(M.tikhonovRms(Gb, 0, 1.5), M.rmsError(Gb, 1.5), 1e-9);
    expect(M.tikhonovRms(Gb, 1e-2, 1.5)).toBeLessThan(0.25 * M.tikhonovRms(Gb, 0, 1.5));
    expect(M.tikhonovRms(Gb, 10, 1.5)).toBeGreaterThan(M.tikhonovRms(Gb, 1e-2, 1.5));
    expect(M.tikhonovRms(Gg, 1, 1.5)).toBeGreaterThan(5 * M.tikhonovRms(Gg, 0, 1.5));
    close(Math.hypot(...M.TIK_X0), 34.64, 0.01);
  });
  it('refraction bias, filter step, percentile count', () => {
    close(M.rangeBias(3000, 1490), 20.1342, 1e-4);
    close(3000 / 1490, 2.0134, 1e-4);
    close(1000 + 0.3 * 40, 1012); close(2000 + 0.4 * 50, 2020);
    close(M.percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95), 9.55, 1e-12);
  });
  it('tracking: smoothing beats raw fixes at α = 0.3, and α = 1 is the raw fixes', () => {
    const r = M.trackSim(0.3), raw = M.trackSim(1);
    expect(M.mean(r.estErr)).toBeLessThan(M.mean(r.rawErr));
    close(M.mean(raw.estErr), M.mean(raw.rawErr), 1e-9);
    expect(M.mean(r.rawErr)).toBeGreaterThan(45); expect(M.mean(r.rawErr)).toBeLessThan(60);
  });
  it('clock needed for 5 m', () => {
    close(5 / 1.4444730212 / 1500 * 1000, 2.3076, 1e-4);
    close(5 / 10 / 1500 * 1000, 0.3333, 1e-4);
    close(300 ** 2, 90000); close(2.0 / 0.004, 500, 1e-9);
  });
});
