/**
 * Checks every number in the n3p3 (Cholera) lessons, and the maths behind its pictures.
 */
import { describe, it, expect } from 'vitest';
import * as M from '../src/lab/v3/lessons/n3p3';
import { LESSONS } from '../src/content/v3/lessons/n3p3';
import { GUIDES_V3 } from '../src/content/v3/index';
import { VIZ } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

describe('n3p3 lessons: structure', () => {
  it('one list per guide step, and every picture registered', () => {
    expect(LESSONS.length).toBe(GUIDES_V3.n3p3.steps.length);
    expect(LESSONS.length).toBe(11);
    for (const s of LESSONS.flat().flatMap(l => l.screens)) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
    for (const k of Object.keys(VIZ).filter(k => k.startsWith('n3p3_'))) expect(VIZ[k].title.length).toBeGreaterThan(5);
  });
});

describe('n3p3 step 1: the town network', () => {
  it('well 2 reaches 4 settlements; well 1 also 4; well 5 reaches 3; bottom-right none', () => {
    expect(M.downstreamOf(2)).toEqual([5, 6, 8, 9]);
    expect(M.downstreamOf(1)).toEqual([4, 7, 8, 9]);
    expect(M.downstreamOf(5)).toEqual([6, 8, 9]);
    expect(M.downstreamOf(9)).toEqual([]);
  });
  it('third settlement at 400 m spacing', () => expect(2 * 400).toBe(800));
});

describe('n3p3 step 2: SIR, SIWR and R0', () => {
  it('S + I + R = 1 and the SIR picture conserves people', () => {
    near(1 - 0.7 - 0.1, 0.2, 1e-12);
    const run = M.simSIR(0.5, 0.25, 160, 1e-3);
    for (const y of run) near(y[0] + y[1] + y[3], 1, 1e-9);
  });
  it('average durations: 1/γ = 4 days, 1/δ = 5 days', () => { expect(1 / 0.25).toBe(4); near(1 / 0.2, 5, 1e-12); });
  it('R0 for the test parameters is exactly 2, one from each route', () => {
    near(M.r0(M.TEST_P), 2, 1e-12); near(M.r0Person(M.TEST_P), 1, 1e-12); near(M.r0Water(M.TEST_P), 1, 1e-12);
  });
  it('the guide test cases: R0 = 2 grows within 60 days, R0 = 0.4 never rises', () => {
    const up = M.simSIWR(M.TEST_P, 60, 1e-4, 0.1), down = M.simSIWR({ ...M.TEST_P, bI: 0, bW: 0.2 }, 60, 1e-4, 0.1);
    near(M.r0({ ...M.TEST_P, bI: 0, bW: 0.2 }), 0.4, 1e-12);
    expect(Math.max(...up.map(y => y[1]))).toBeGreaterThan(1e-4);
    expect(Math.max(...down.map(y => y[1]))).toBeLessThanOrEqual(1e-4 * 1.001);
  });
});

describe('n3p3 step 3: the model in code', () => {
  it('dI/dt = 0.004 at S = 0.9, I = 0.02, W = 0.01 (new cases 0.009)', () => {
    const d = M.siwrDeriv([0.9, 0.02, 0.01, 0.07], M.TEST_P);
    near(d[1], 0.004, 1e-12); near(d[1] + 0.25 * 0.02, 0.009, 1e-12);
  });
  it('with the water off SIWR equals SIR exactly; with water it differs', () => {
    const sir = M.simSIR(0.5, 0.25, 120);
    for (const [bW, xi] of [[0, 0], [0, 0.1], [0.3, 0]]) {
      const w = M.simSIWR({ bI: 0.5, bW, g: 0.25, xi, d: 0.2 }, 120);
      expect(Math.max(...w.map((y, t) => Math.abs(y[1] - sir[t][1])))).toBeLessThan(1e-12);
    }
    const w = M.simSIWR({ bI: 0.5, bW: 0.3, g: 0.25, xi: 0.1, d: 0.2 }, 120);
    expect(Math.max(...w.map((y, t) => Math.abs(y[1] - sir[t][1])))).toBeGreaterThan(1e-3);
    near(0.5 / 0.25, 2, 1e-12);
  });
});

describe('n3p3 step 4: the threshold', () => {
  it('algebra: β_W = 0.3 for β_I = 0.1', () => near(M.thresholdBW(0.1, 0.25, 0.1, 0.2), 0.3, 1e-12));
  it('simulation: dies at 0.29, grows at 0.31', () => {
    expect(M.growthRate({ ...M.SCAN_P, bW: 0.29 })).toBeLessThan(0);
    expect(M.growthRate({ ...M.SCAN_P, bW: 0.31 })).toBeGreaterThan(0);
    expect(Math.abs(M.growthRate({ ...M.SCAN_P, bW: 0.3 }))).toBeLessThan(1e-5);
  });
  it('scan board: 0.35 (16.7%) at step 0.05, 0.31 (3.3%) at step 0.01, interpolated 0.3000', () => {
    const a = M.scanThreshold(M.scanBW(0.05)), b = M.scanThreshold(M.scanBW(0.01));
    near(a.first, 0.35, 1e-9); near(b.first, 0.31, 1e-9);
    near(100 * (a.first - 0.3) / 0.3, 16.7, 0.05); near(100 * (b.first - 0.3) / 0.3, 3.3, 0.05);
    near(a.interp, 0.3, 5e-5); near(b.interp, 0.3, 5e-5);
  });
  it('growth rate from 1e-6 to 1e-5 over 100 days is 0.023; 0.303 vs 0.300 is 1%', () => {
    near(Math.log(1e-5 / 1e-6) / 100, 0.023, 0.0005);
    near(100 * Math.abs(0.303 - 0.3) / 0.3, 1, 1e-9);
  });
});

describe('n3p3 step 5: the network', () => {
  it('one 1-day step of k = 0.2 moves 2 from A to C', () => expect(M.transportStep([10, 0, 0, 0], M.FLOW_EDGES, 0.2, 1)).toEqual([8, 0, 2, 0]));
  it('transport conserves the total to 1e-10; decay lowers it', () => {
    let W = [10, 0, 0, 0]; for (let i = 0; i < 3000; i++) W = M.transportStep(W, M.FLOW_EDGES, 0.5, 0.1);
    near(W.reduce((s, v) => s + v, 0), 10, 1e-10);
    let V = [10, 0, 0, 0]; for (let i = 0; i < 100; i++) V = M.transportStep(V, M.FLOW_EDGES, 0.5, 0.1, 0.1);
    expect(V.reduce((s, v) => s + v, 0)).toBeLessThan(9.5);
  });
  it('onsets at k = 0.02 are days 36, 47, 57: C is 21 days after A; fast flow bunches them', () => {
    expect(M.onsetDays(M.simChain(0.02, 160))).toEqual([36, 47, 57]);
    const fast = M.onsetDays(M.simChain(0.1, 160)); expect(Math.max(...fast) - Math.min(...fast)).toBeLessThanOrEqual(2);
  });
});

describe('n3p3 step 6: fitting', () => {
  it('daily from cumulative, sum of squares, two thirds of 120', () => {
    expect(70 - 45).toBe(25);
    expect(M.sse([2, 6, 8], [3, 5, 8])).toBe(2);
    expect((2 / 3) * 120).toBe(80);
    near(Math.sqrt(0.0009), 0.03, 1e-12);
  });
  it('the practice outbreak: true parameters fit well, the starting dials do not', () => {
    const d = M.outbreakData(), t = M.dailyCases(M.TEST_P, M.OUTBREAK_DAYS);
    expect(d.length).toBe(120);
    expect(M.rmse(t, d)).toBeLessThan(12);
    const m = M.dailyCases(M.modelFromR0(1.6, 4), M.OUTBREAK_DAYS);
    expect(M.rmse(m.slice(0, 80), d.slice(0, 80))).toBeGreaterThan(50);
    const back = M.modelFromR0(2, 4); near(back.bI, 0.25, 1e-12); near(back.bW, 0.5, 1e-12);
  });
});

describe('n3p3 step 7: identifiability', () => {
  it('β_W and ξ only matter as a product: (0.5, 0.1) and (0.25, 0.2) give identical cases', () => {
    const a = M.dailyCases(M.TEST_P, 120), b = M.dailyCases({ ...M.TEST_P, bW: 0.25, xi: 0.2 }, 120);
    expect(Math.max(...a.map((v, i) => Math.abs(v - b[i])))).toBeLessThan(1e-9);
  });
  it('the split profile is flat: every share fits to about 8.5 to 9.3 cases a day', () => {
    const ys = M.splitProfile().map(p => p[1]);
    expect(Math.min(...ys)).toBeGreaterThan(8.4); expect(Math.max(...ys)).toBeLessThan(9.4);
    for (const f of M.SPLIT_FIT) near(M.r0(M.splitParams(f.s, f.g, f.d)), 2, 1e-9);
  });
  it('correlation −0.95 from the covariance; sample correlation of the cloud is close to the slider', () => {
    near(-0.00057 / (0.02 * 0.03), -0.95, 1e-9);
    near(M.sampleCorr(M.correlatedCloud(-0.95)), -0.95, 0.03);
    near(M.sampleCorr(M.correlatedCloud(0)), 0, 0.12);
  });
});

describe('n3p3 step 8: interventions', () => {
  it('doubling δ gives R0 = 1.5', () => near(M.r0({ ...M.TEST_P, d: 0.4 }), 1.5, 1e-12));
  it('final size: 0.7968 at R0 = 2 (7,968 of 10,000), matching a long simulation', () => {
    near(M.finalSize(2), 0.7968, 5e-5); expect(Math.round(M.finalSize(2) * 10000)).toBe(7968);
    const run = M.simSIWR(M.TEST_P, 800, 1e-6, 0.25); near(run[800][3], M.finalSize(2), 2e-3);
    expect(M.finalSize(0.9)).toBe(0);
  });
  it('budget 30,000 at 10 a dose vaccinates 30% of 10,000', () => expect((30000 / 10 / 10000) * 100).toBe(30));
  it('rank board numbers and the swap point near 0.57', () => {
    const a = M.interventionCases(0.3), b = M.interventionCases(0.8), c = M.interventionCases(0.5);
    expect(Math.round(a.chlorine)).toBe(6420); expect(Math.round(a.vaccine)).toBe(3577); expect(Math.round(a.sanitation)).toBe(7168);
    expect(Math.round(b.chlorine)).toBe(0); expect(Math.round(b.sanitation)).toBe(4780);
    expect(Math.round(c.none) - Math.round(c.vaccine)).toBe(4391);
    expect(M.interventionCases(0.56).chlorine).toBeGreaterThan(M.interventionCases(0.56).vaccine);
    expect(M.interventionCases(0.58).chlorine).toBeLessThan(M.interventionCases(0.58).vaccine);
  });
});

describe('n3p3 step 9: a fair comparison', () => {
  it('paired board: 1,401 ± 83, 1,239 ± 74, difference 163 ± 13, upstream wins all 200', () => {
    const { a, b } = M.pairedOutbreaks(), A = M.meanCI(a), B = M.meanCI(b), D = M.meanCI(a.map((v, i) => v - b[i]));
    expect(Math.round(A.mean)).toBe(1401); expect(Math.round(A.half)).toBe(83);
    expect(Math.round(B.mean)).toBe(1239); expect(Math.round(B.half)).toBe(74);
    expect(Math.round(D.mean)).toBe(163); expect(Math.round(D.half)).toBe(13);
    expect(a.filter((v, i) => v > b[i]).length).toBe(200);
  });
  it('σ = 400, n = 200: half-width 55.4', () => near((1.96 * 400) / Math.sqrt(200), 55.4, 0.05));
});

describe('n3p3 step 10: the viewer', () => {
  it('W = 0.01 sits halfway on a log bar from 1e-4 to 1; 120 days at 4 a second is 30 s', () => {
    near((Math.log10(0.01) + 4) / 4, 0.5, 1e-12); expect(120 / 4).toBe(30);
  });
});
