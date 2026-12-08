/** Numbers taught in the n1p2 (Locust War) lessons, and the maths behind its pictures. */
import { describe, it, expect } from 'vitest';
import { VIZ, makeCtx } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';
import { LESSONS } from '../src/content/v3/lessons/n1p2';
import { GUIDES_V3 } from '../src/content/v3/index';
import * as L from '../src/lab/v3/lessons/n1p2';

const turns = () => LESSONS.flat().flatMap(l => l.screens).filter(s => s.kind === 'turn');
const answerOf = (start: string) => turns().find(t => (t.ask ?? '').startsWith(start))!.answer;

describe('n1p2 lessons', () => {
  it('one lesson list per build step', () => {
    expect(LESSONS.length).toBe(11);
    expect(GUIDES_V3.n1p2.steps.length).toBe(11);
  });

  it('step 1: random-walk spread and array size', () => {
    expect(L.spreadAfter(1, 100)).toBe(10);
    expect(L.spreadAfter(1, 400)).toBe(20);
    expect(L.spreadAfter(0.5, 400)).toBe(answerOf('Random steps'));
    expect(2000 * 3).toBe(answerOf('An array of positions'));
    expect(L.centre([[0, 0, 0], [2, 4, 0], [4, 2, 0]])).toEqual([2, 2, 0]);
    // The simulated cloud agrees with σ√n to within sampling error.
    const pts = L.walkCloud(400, 100, 1);
    expect(L.stdDev(pts.map(p => p[0]))).toBeGreaterThan(8.5);
    expect(L.stdDev(pts.map(p => p[0]))).toBeLessThan(11.5);
  });

  it('step 2: the three rules', () => {
    expect(L.cohesion([0, 0, 0], [[4, 0, 0], [6, 0, 0]])).toEqual([5, 0, 0]);
    expect(L.alignment([1, 0, 0], [[0, 2, 0], [2, 0, 0]])).toEqual([0, 1, 0]);
    expect(L.separation([0, 0, 0], [[1, 0, 0]], 2)).toEqual([-1, 0, 0]);
    expect(L.separation([0, 0, 0], [[0.5, 0, 0]], 2)).toEqual([-2, 0, 0]);
    const coh = L.cohesion([2, 0, 0], [[4, 0, 0], [6, 3, 0], [8, 0, 0]]);
    expect(coh[0]).toBeCloseTo(answerOf('Me at')!, 12);
    expect(coh[1]).toBeCloseTo(1, 12);
    // Empty neighbours give the zero arrow, never NaN.
    expect(L.separation([0, 0, 0], [], 2)).toEqual([0, 0, 0]);
    expect(L.alignment([1, 2, 3], [])).toEqual([0, 0, 0]);
    expect(L.cohesion([1, 2, 3], [])).toEqual([0, 0, 0]);
    // The guide's own test cases.
    expect(L.separation([0, 0, 0], [[1, 0, 0]], 2)[0]).toBeLessThan(0);
    expect(L.alignment([0, 0, 0], [[0, 2, 0]])[1]).toBe(2);
  });

  it('step 3: distance, weights, speed cap', () => {
    expect(L.dist([0, 0, 0], [2, 3, 6])).toBe(answerOf('How far apart'));
    expect(L.dist([1, 1, 1], [4, 5, 1])).toBe(5);
    expect(2000 * 1999).toBe(3998000);
    const w = { sep: 1.5, ali: 1, coh: 0.5 };
    const s = L.steer([-2], [0], [4], w)[0];
    expect(s).toBe(-1);
    expect(3 + s * 0.5).toBe(2.5);
    expect(10 + 2.5 * 0.5).toBe(11.25);
    expect(L.steer([-1], [0.5], [6], { sep: 2, ali: 1, coh: 0.5 })[0]).toBeCloseTo(answerOf('Weights')!, 12);
    expect(L.capSpeed([6, 8, 0], 5)).toEqual([3, 4, 0]);
    expect(L.capSpeed([9, 12, 0], 5)[0]).toBeCloseTo(answerOf('Velocity')!, 12);
    expect(L.capSpeed([1, 1, 0], 5)).toEqual([1, 1, 0]);
  });

  it('step 4: pairs, rounding, update order', () => {
    expect(200 * 200).toBe(answerOf('The test uses'));
    expect((0.1 + 0.2) + 0.3).toBe(0.6000000000000001);
    expect(0.1 + (0.2 + 0.3)).toBe(0.6);
    expect((2 + 0.1) * 0.1).toBeCloseTo(0.21, 12);
    expect(L.orderGap(2, 1, 0.1, 1)).toBeCloseTo(0.01, 12);
    expect(L.orderGap(2, 1, 0.1, 100)).toBeCloseTo(answerOf('With that bug')!, 9);
  });

  it('step 5: grid saving, memory, speedup', () => {
    expect(3 * 3 * 3).toBe(27);
    expect(L.gridChecks(5000, 30).speedup).toBeCloseTo(answerOf('The swarm is')!, -1);
    expect(30 ** 3 / 27).toBe(1000);
    expect(L.gridChecks(5000, 3).speedup).toBe(1);
    expect(L.pairBytes(5000) / 1e9).toBeCloseTo(0.6, 9);
    expect(L.pairBytes(50000) / 1e9).toBeCloseTo(60, 9);
    expect(12 / 0.3).toBeCloseTo(answerOf('The loop version')!, 9);
  });

  it('step 6: wind distance, time interpolation, advection', () => {
    expect(L.windKm(1, 24)).toBeCloseTo(86.4, 9);
    expect(L.windKm(3, 24)).toBeCloseTo(answerOf('A steady wind')!, 9);
    expect(L.lerpTime(6, 4, 12, 10, 8)).toBeCloseTo(6, 12);
    expect(L.lerpTime(6, 4, 12, 10, 10)).toBeCloseTo(answerOf('Wind is **4')!, 12);
    // At a data time the stored value comes back exactly.
    L.WIND6H.forEach((v, i) => expect(L.windAtHour(i * 6)).toBe(v));
    expect(L.advectCentre(50, 10, 3, 0)).toBeCloseTo(answerOf('Rules off')!, 9);
    expect(Math.abs(L.advectCentre(300, 60, 3, 1) - 180)).toBeLessThan(1.5);
  });

  it('step 7: growth and lag', () => {
    expect(L.expGrowth(1000, 20, 3)).toBe(8000000);
    expect(L.expGrowth(500, 10, 3)).toBe(answerOf('**500**'));
    expect(L.logisticNext(100000, 20, 1e6)).toBeCloseTo(689655.17, 1);
    expect(Math.abs(L.logisticNext(100000, 20, 1e6) - answerOf('**R = 20**')!)).toBeLessThan(1);
    expect(L.logisticNext(1e6, 20, 1e6)).toBeCloseTo(1e6, 6);
    expect(L.logisticNext(1, 20, 1e9)).toBeCloseTo(20, 6);
    const rain = L.rainWeeks();
    expect(L.argmax(L.lagShift(rain, 3))).toBe(L.argmax(rain) + 3);
    expect(10 + 3).toBe(answerOf('Rain peaks'));
  });

  it('step 8: MAE, RMSE, skill, standard error', () => {
    const e = [10, 20, 30, 40, 100];
    expect(L.mae(e)).toBe(40);
    expect(L.rmse(e)).toBeCloseTo(50.99, 2);
    expect(L.skill(60, 80)).toBeCloseTo(0.25, 12);
    expect(L.skill(45, 60)).toBeCloseTo(answerOf('Model MAE')!, 12);
    expect(L.stdErrMean(40, 20)).toBeCloseTo(8.94, 2);
    expect(L.stdErrMean(30, 20)).toBeCloseTo(answerOf('**20** withheld')!, 2);
    // In the picture the model beats the baseline, and both errors grow with lead time.
    const s = [7, 14, 30].map(L.leadScores);
    s.forEach(x => expect(x.model).toBeLessThan(x.base));
    expect(s[2].base).toBeGreaterThan(s[0].base);
  });

  it('step 9: strips, greedy allocation, confidence interval', () => {
    const inside = (x: number, y: number) => Math.abs(x) <= 20 && Math.abs(y) <= 2 ? 1 : 0;
    expect(inside(12, 1.5)).toBe(1);
    expect(inside(12, 2.5)).toBe(0);
    expect(inside(-18, 1.9)).toBe(answerOf('A strip is'));
    expect(L.greedyStrips([40, 90, 70, 20, 60, 10], 3).total).toBe(answerOf('Forecast counts'));
    expect(L.greedyStrips(L.CELLS, 4).total - L.greedyStrips(L.CELLS, 3).total).toBe(50);
    expect(L.ci95Half(15, 100)).toBeCloseTo(2.94, 2);
    expect(L.ci95Half(20, 100)).toBeCloseTo(answerOf('100 seasons')!, 9);
    // The picture: the model policy kills most, "where it is now" least.
    const k = [0, 1, 2].map(p => L.sprayKill(p, 4));
    expect(k[2]).toBeGreaterThan(k[1]);
    expect(k[1]).toBeGreaterThan(k[0]);
  });

  it('step 10 and 11: frame data, colour, date, skill', () => {
    expect(L.frameBytes(100000)).toBe(1200000);
    expect(1.2 * 30).toBeCloseTo(answerOf('At **30 frames')!, 9);
    expect(L.normalise(350, 200, 800)).toBe(0.25);
    expect(L.normalise(6, 2, 12)).toBe(answerOf('Speeds range'));
    const d = new Date(Date.UTC(2026, 2, 1) + 45 * 86400000);
    expect([d.getUTCDate(), d.getUTCMonth()]).toEqual([15, 3]);
    const d2 = new Date(Date.UTC(2026, 0, 1) + 40 * 86400000);
    expect([d2.getUTCDate(), d2.getUTCMonth()]).toEqual([10, 1]);
    expect(L.skill(210, 240)).toBeCloseTo(answerOf('At **30 days**')!, 12);
    expect(L.skill(35, 40)).toBeCloseTo(0.125, 9);
    expect(L.skill(80, 110)).toBeCloseTo(0.27, 2);
  });

  it('every n1p2 picture draws without errors, with string slider values', () => {
    const names = Object.keys(VIZ).filter(n => n.startsWith('n1p2_'));
    expect(names.length).toBeGreaterThanOrEqual(15);
    for (const n of names) {
      const spec = VIZ[n], canvas = document.createElement('canvas'); canvas.width = 700; canvas.height = spec.h ?? 300;
      const c = makeCtx(canvas), P: Record<string, unknown> = {};
      (spec.params ?? []).forEach(p => { P[p.k] = String(p.val); });
      (spec.toggles ?? []).forEach(t => { P[t.k] = !!t.on; });
      const S = spec.init(P, c);
      for (let i = 0; i < 30; i++) spec.step?.(S, 1 / 30, P, c);
      expect(() => spec.draw(c, S, P), n).not.toThrow();
      const st = spec.stats?.(S, P) ?? [];
      for (const row of st) expect(String(row[1]), n).not.toMatch(/NaN|undefined/);
    }
  });
});
