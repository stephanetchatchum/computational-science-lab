/** Numbers used in the n2p4 (Ambulance Rush) lessons, and the maths behind its pictures. */
import { describe, it, expect } from 'vitest';
import {
  gridCounts, latDegToM, dijkstraAfter, heapAfter, HEAP_SCRIPT, travelSeconds, routeMinutes, rushMult,
  chainStep, steady, chainRun, fractionFree, expectedTime, stretch, callTimes, simulateNight,
  stripCovered, pickCrew, policyCost, percentile, responses, summary,
  covered, greedySites, bestSites, choose, TOTAL_PEOPLE,
} from '../src/lab/v3/lessons/n2p4';
import { LESSONS } from '../src/content/v3/lessons/n2p4';
import { VIZ } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';

describe('step 1: graphs', () => {
  it('grid counts', () => {
    expect(gridCounts(3, 4)).toMatchObject({ nodes: 12, roads: 17 });
    const g = gridCounts(50, 50);
    expect(g).toMatchObject({ nodes: 2500, roads: 4900, entries: 6250000, nonzero: 9800 });
    expect(g.percent).toBeCloseTo(0.157, 3);
  });
  it('a hundredth of a degree of latitude', () => {
    expect(latDegToM(1) / 1000).toBeCloseTo(111.19, 2);
    expect(latDegToM(0.01)).toBeCloseTo(1112, 0);
    expect(2 * Math.PI * 6371).toBeCloseTo(40030, 0);
  });
});

describe('step 2: Dijkstra and the heap', () => {
  it('settles S, B, A, C, D, E with the right times', () => {
    const d = dijkstraAfter(6);
    expect(d.settled).toEqual([0, 2, 1, 3, 4, 5]);
    expect(d.dist).toEqual([0, 3, 2, 8, 10, 11]);
    expect(dijkstraAfter(1).dist[1]).toBe(4);   // A first gets 4 ...
    expect(dijkstraAfter(2).dist[1]).toBe(3);   // ... then 3 through B
  });
  it('heap states match Python heapq, and pops come out in order', () => {
    expect(heapAfter(5).heap).toEqual([1, 3, 9, 5, 7]);
    expect(heapAfter(6).heap).toEqual([1, 3, 2, 5, 7, 9]);
    expect(heapAfter(7).heap).toEqual([2, 3, 9, 5, 7]);
    expect(heapAfter(8).heap).toEqual([3, 5, 9, 7]);
    expect(heapAfter(7).popped).toBe(1);
    for (let k = 0; k <= HEAP_SCRIPT.length; k++) { const h = heapAfter(k).heap; for (let i = 1; i < h.length; i++) expect(h[(i - 1) >> 1]).toBeLessThanOrEqual(h[i]); }
    expect((9 - 1) >> 1).toBe(4);
  });
  it('heap height and work', () => {
    expect(Math.floor(Math.log2(2500)) + 1).toBe(12);
    expect(Math.log2(2500)).toBeCloseTo(11.29, 2);
    expect(9800 * Math.log2(2500)).toBeCloseTo(110620, -2);
    expect(2500 ** 2 / (9800 * Math.log2(2500))).toBeCloseTo(56.5, 1);
  });
});

describe('step 3: time', () => {
  it('road times', () => {
    expect(travelSeconds(500, 50)).toBeCloseTo(36, 6);
    expect(36 * 1.8).toBeCloseTo(64.8, 6);
    expect(6 * 24).toBe(144);
  });
  it('the quicker route flips in the morning rush', () => {
    const night = routeMinutes(3), rush = routeMinutes(8);
    expect(night.ring).toBeLessThan(night.town);
    expect(rush.town).toBeLessThan(rush.ring);
    expect(night.town).toBeCloseTo(4.8, 3);
    expect(rushMult(3, 'ring')).toBeCloseTo(1, 3);
  });
});

describe('step 4: Markov chain', () => {
  it('one step and ten steps from free', () => {
    let pi: [number, number] = [1, 0];
    pi = chainStep(pi, 0.05, 0.3); expect(pi[0]).toBeCloseTo(0.95, 10);
    pi = chainStep(pi, 0.05, 0.3); expect(pi[0]).toBeCloseTo(0.9175, 10);
    for (let k = 3; k <= 10; k++) pi = chainStep(pi, 0.05, 0.3);
    expect(pi[0]).toBeCloseTo(0.8591, 4); expect(pi[1]).toBeCloseTo(0.1409, 4);
  });
  it('steady state', () => {
    expect(steady(0.1, 0.4)[1]).toBeCloseTo(0.2, 12);
    expect(steady(0.05, 0.3)[0]).toBeCloseTo(0.857, 3);
    const s = steady(0.05, 0.3); const n = chainStep(s, 0.05, 0.3);
    expect(n[0]).toBeCloseTo(s[0], 12);
  });
  it('eigenvectors of P transpose', () => {
    const a = (Math.atan(1 / 6) * 180) / Math.PI;
    expect(a).toBeCloseTo(9.46, 2);
    expect(stretch(a).len).toBeCloseTo(1, 10); expect(Math.abs(stretch(a).turn)).toBeLessThan(1e-9);
    expect(stretch(135).len).toBeCloseTo(0.65, 10); expect(Math.abs(stretch(135).turn)).toBeLessThan(1e-9);
    expect(Math.abs(stretch(50).turn)).toBeGreaterThan(1);
    expect(stretch(a).v[0]).toBeCloseTo(0.9864, 4); expect(stretch(a).v[1]).toBeCloseTo(0.1644, 4);
    expect(-0.9864 / (-0.9864 - 0.1644)).toBeCloseTo(0.857, 3);
  });
  it('simulation agrees and the expected time', () => {
    expect(Math.abs(fractionFree(chainRun(0.05, 0.3, 200000, 3)) - 6 / 7)).toBeLessThan(0.005);
    expect(expectedTime(60, 150, 6 / 7)).toBeCloseTo(72.86, 2);
  });
});

describe('step 5: a night', () => {
  it('gaps average 60 / rate', () => {
    const t = callTimes(12, 60 * 2000, 3), gaps = t.map((x, i) => x - (i ? t[i - 1] : 0));
    expect(gaps.reduce((a, b) => a + b, 0) / gaps.length).toBeCloseTo(5, 0);
    expect(60 / 12).toBe(5);
    expect((3000 / 20000) * 80).toBeCloseTo(12, 10);
    expect(6 + 20 + 9 + 11).toBe(46);
  });
  it('busy share', () => {
    expect((5 * 50) / 60 / 6).toBeCloseTo(0.694, 3);
    expect((6 * 50) / 60 / 6).toBeCloseTo(0.8333, 4);
    const long = simulateNight(3, 6, 2, 60 * 2000);
    expect(long.busy).toBeCloseTo((3 * 50) / 60 / 6, 1);
  });
  it('a crew never does two jobs at once, and calls wait only when all crews are busy', () => {
    const sim = simulateNight(6, 4, 7);
    for (let k = 0; k < 4; k++) { const js = sim.jobs.filter(j => j.crew === k); for (let i = 1; i < js.length; i++) expect(js[i].start).toBeGreaterThanOrEqual(js[i - 1].end - 1e-9); }
    for (const j of sim.jobs) expect(j.start).toBeGreaterThanOrEqual(j.call);
    expect(simulateNight(1, 8, 7).waited).toBe(0);
  });
});

describe('step 6: policies and tails', () => {
  it('coverage on the strip and the three policies at 8.5 km', () => {
    expect(stripCovered([4, 14, 20])).toBe(24);
    expect(stripCovered([14, 20]) / 24).toBeCloseTo(0.6667, 4);
    expect(stripCovered([4, 20]) / 24).toBeCloseTo(0.8333, 4);
    expect(pickCrew(1, 8.5)).toBe(0); expect(pickCrew(2, 8.5)).toBe(1); expect(pickCrew(3, 8.5)).toBe(1);
    expect(policyCost(8.5, 0).mins).toBeCloseTo(6, 10); expect(policyCost(8.5, 1).mins).toBeCloseTo(7.333, 3);
    expect(policyCost(8.5, 0).cost).toBeCloseTo(9.333, 3); expect(policyCost(8.5, 1).cost).toBeCloseTo(9, 10);
    expect(policyCost(8.5, 1, 3).cost).toBeCloseTo(7.83, 2); expect(policyCost(8.5, 0, 3).cost).toBeCloseTo(7, 10);
    expect(pickCrew(3, 8.5)).toBe(1);
  });
  it('percentile matches NumPy linear and the tail numbers', () => {
    expect(percentile([1, 2, 3, 4], 50)).toBeCloseTo(2.5, 12);
    expect(percentile([10, 20, 30, 40, 50], 95)).toBeCloseTo(48, 12);
    const a = summary(responses(0.05)), b = summary(responses(0.1));
    expect(a.mean).toBeCloseTo(6.94, 2); expect(a.p95).toBeCloseTo(9.41, 2);
    expect(b.mean).toBeCloseTo(7.55, 2); expect(b.p95).toBeCloseTo(15.04, 2);
    expect(b.mean - a.mean).toBeCloseTo(0.6, 1); expect(b.p95 - a.p95).toBeCloseTo(5.6, 1);
    expect(0.95 * 2000).toBe(1900);
  });
  it('confidence interval', () => {
    expect(6 / Math.sqrt(500)).toBeCloseTo(0.268, 3);
    expect((1.96 * 6) / Math.sqrt(500)).toBeCloseTo(0.526, 3);
  });
});

describe('step 7: placement', () => {
  it('greedy against exhaustive', () => {
    expect(TOTAL_PEOPLE).toBe(60);
    expect(covered(greedySites(1))).toBe(27);
    expect(greedySites(3)).toEqual([4, 2, 8]);
    expect(covered(greedySites(3))).toBe(49);
    const b = bestSites(3);
    expect(covered(b.sites)).toBe(56); expect(b.tried).toBe(220);
    expect(choose(12, 3)).toBe(220);
    expect(choose(200, 6)).toBe(82408626300);
    expect(100 * (56 - 49) / 60).toBeCloseTo(11.7, 1);
  });
});

describe('step 8: write-up', () => {
  it('fraction', () => { expect(1640 / 2000).toBe(0.82); });
});

describe('lesson file', () => {
  it('every picture used is an n2p4 picture or an existing one', () => {
    for (const s of LESSONS.flat().flatMap(l => l.screens)) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
  });
});
