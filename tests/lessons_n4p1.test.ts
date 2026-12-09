/**
 * Checks every number in the n4p1 (Beat the Wave) lessons, and the maths behind its pictures.
 */
import { describe, it, expect } from 'vitest';
import * as M from '../src/lab/v3/lessons/n4p1';
import { LESSONS } from '../src/content/v3/lessons/n4p1';
import { GUIDES_V3 } from '../src/content/v3/index';
import { VIZ } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);
const rad = (d: number) => (d * Math.PI) / 180;

describe('n4p1 lessons: structure', () => {
  it('one list per guide step, and every picture registered', () => {
    expect(LESSONS.length).toBe(GUIDES_V3.n4p1.steps.length);
    expect(LESSONS.length).toBe(10);
    for (const s of LESSONS.flat().flatMap(l => l.screens)) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
    const mine = Object.keys(VIZ).filter(k => k.startsWith('n4p1_'));
    expect(mine.length).toBe(12);
    for (const k of mine) expect(VIZ[k].title.length).toBeGreaterThan(5);
  });
  it('every picture draws and gives stats with its default values', () => {
    const ctx: any = new Proxy({}, { get: (_t, p) => (p === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true });
    const c: any = { ctx, W: 700, H: 400, pad: { l: 46, r: 14, t: 24, b: 30 }, _v: [0, 1, 0, 1] };
    Object.assign(c, {
      resize() {}, bg() {}, view(a: number, b: number, d: number, e: number) { c._v = [a, b, d, e]; },
      X: (x: number) => x, Y: (y: number) => y, path() {}, dot() {}, txt() {}, chip() {}, arrow() {},
      pads(l: any, r: any, t: any, b: any) { const o = { ...c.pad }; c.pad = { l: l ?? o.l, r: r ?? o.r, t: t ?? o.t, b: b ?? o.b }; return o; }, unpad(o: any) { c.pad = o; },
    });
    for (const k of Object.keys(VIZ).filter(k => k.startsWith('n4p1_'))) {
      const V = VIZ[k], P: any = {}; for (const p of V.params ?? []) P[p.k] = String(p.val);
      const S = V.init(P, c); if (V.step) V.step(S, 0.1, P, c);
      V.draw(c, S, P); expect(V.stats!(S, P).length, k).toBeGreaterThan(0);
    }
  });
});

describe('n4p1 step 1: the basin', () => {
  it('wavelength ÷ depth, pixels and exaggeration', () => {
    expect(300 / 4).toBe(75);
    near(M.drawnPx(4, 2000, 1, 1000), 2, 1e-12);
    near(M.drawnPx(4, 2000, 50, 1000), 100, 1e-12);
    expect(2000 / 10 / 4).toBe(50);
    expect(10000 / (101 - 1)).toBe(100);
  });
});

describe('n4p1 step 2: Julia', () => {
  it('Python loop time, total(5), maximum(abs.(a .- 1)), the test tolerance', () => {
    near((1e6 * 1e4 * 1e-6) / 3600, 2.78, 0.005);
    expect(1e6 * 1e4 * 1e-8).toBe(100);
    expect([1, 2, 3, 4, 5].reduce((a, b) => a + b, 0)).toBe(15);
    expect(Math.max(...[3, -7, 2].map(v => Math.abs(v - 1)))).toBe(8);
    near(5.048 - 0.01, 5.038, 1e-12);
  });
});

describe('n4p1 step 3: the still lake', () => {
  it('slope, cell update and still-lake momentum flux', () => {
    near((100.5 - 100) / 1000, 0.0005, 1e-12);
    near(100 - (2 / 1000) * (30 - 50), 100.04, 1e-12);
    expect(0.5 * M.G * 100 * 100).toBe(49050);
  });
  it('the Rusanov flux in a still lake is the same at every face, so a still lake stays exactly still', () => {
    const [fh, fq] = M.rusanov(100, 0, 100, 0);
    expect(fh).toBe(0); expect(fq).toBe(49050);
    let h = new Array(64).fill(100), q = new Array(64).fill(0);
    for (let k = 0; k < 1000; k++) { const r = M.swStep(h, q, 1000, 1); h = r.h; q = r.q; }
    expect(Math.max(...h.map(v => Math.abs(v - 100)))).toBeLessThan(1e-13);
    expect(Math.max(...q.map(Math.abs))).toBeLessThan(1e-13);
  });
  it('a sloshing channel keeps its total water', () => {
    let h = Array.from({ length: 24 }, (_, i) => 1 + 0.5 * Math.exp(-(((i - 7.5) / 2) ** 2))), q = new Array(24).fill(0);
    const v0 = M.total(h, 1);
    for (let k = 0; k < 500; k++) { const r = M.swStep(h, q, 1, 0.4 / M.fastest(h, q)); h = r.h; q = r.q; }
    expect(Math.abs(M.total(h, 1) - v0) / v0).toBeLessThan(1e-12);
  });
  it('64 cells have 65 faces', () => expect(M.swStep(new Array(64).fill(1), new Array(64).fill(0), 1, 0.1).Fh.length).toBe(65));
});

describe('n4p1 step 4: speed, CFL and Ritter', () => {
  it('wave speed and the CFL limit (the guide\'s verified numbers)', () => {
    near(M.waveSpeed(4000), 198.09, 0.005);
    near(M.waveSpeed(4000) * 3.6, 713, 0.5);
    near(M.waveSpeed(10), 9.9, 0.01);
    near(M.waveSpeed(1000), 99.05, 0.005);
    near(M.cflDt(1000, 4000), 5.048, 0.0005);
    near(M.cflDt(2000, 1000), 20.19, 0.005);
    near(M.courant(4000, M.cflDt(1000, 4000), 1000), 1, 1e-12);
  });
  it('Ritter: 4.4444 m, 6.6030 m/s, 19.809 m/s for h0 = 10; 1.111 m for h0 = 2.5', () => {
    const r = M.ritter(10);
    near(r.h, 4.4444, 1e-4); near(r.u, 6.603, 1e-3); near(r.front, 19.809, 1e-3); near(r.back, 9.9045, 1e-4);
    near(M.ritter(2.5).h, 1.111, 0.0005);
    near(M.ritterDepth(0, 7, 10), 40 / 9, 1e-12);
    expect(M.ritterDepth(-200, 10, 10)).toBe(10); expect(M.ritterDepth(250, 10, 10)).toBe(0);
  });
  it('the solver at the dam: 6.8%, 4.4%, 1.6% off; front about 164 m with 1,600 cells', () => {
    const e = (n: number) => M.pctErr(M.damRun(n, 10, 10).atDam, 40 / 9);
    near(e(200), 6.8, 0.05); near(e(400), 4.4, 0.05); near(e(1600), 1.6, 0.05);
    near(M.damRun(1600, 10, 10).front, 164, 1);
  });
  it('relative error of 4.36 against 4.4444', () => near(M.pctErr(4.36, 4.4444), 1.9, 0.01));
});

describe('n4p1 step 5: blowing up', () => {
  it('0.9 of the limit stays bounded; 1.1 runs away within 100 steps', () => {
    const a = M.blowupRun(0.9), b = M.blowupRun(1.1);
    expect(a.length).toBe(150); expect(Math.max(...a)).toBeLessThan(1.01);
    expect(b.length).toBeLessThan(100); expect(b[b.length - 1] > 1e6 || !Number.isFinite(b[b.length - 1])).toBe(true);
  });
  it('powers of 1.2', () => {
    near(1.2 ** 10, 6.2, 0.01); near(1.2 ** 50, 9100, 1); near(0.001 * 1.2 ** 50, 9.1, 0.01);
    expect(1.2 ** 37).toBeLessThan(1000); expect(1.2 ** 38).toBeGreaterThan(1000);
    near(1.2 ** 37, 851, 0.5); near(1.2 ** 38, 1021, 0.5);
  });
});

describe('n4p1 step 6: bathymetry', () => {
  it('a flat surface gives no push over any floor; floor push 9.81', () => {
    const p = M.pushes(100, 0.01, -0.01);
    near(p.floor, 9.81, 1e-12); near(p.pressure, -9.81, 1e-12); expect(Math.abs(p.net)).toBeLessThan(1e-12);
  });
  it('degrees to km, and volumes', () => {
    const deg = (2 * Math.PI * 6371) / 360;
    near(deg, 111.19, 0.005); near(deg / 60, 1.853, 0.0005); near(deg * Math.cos(rad(60)), 55.6, 0.005);
    expect(200 * 200 * 2000 * 2000 * 3000).toBe(4.8e14); near(1e-10 * 4.8e14, 48000, 1e-6);
    expect(100 * 100 * 1 * 4).toBe(40000);
  });
});

describe('n4p1 step 7: arrivals', () => {
  it('bump heights', () => { near(M.bumpHeight(2, 1, 1), 1.21, 0.005); near(M.bumpHeight(3, 2, 1), 0.406, 0.0005); });
  it('index to minutes, and the gauge picture', () => {
    expect(M.indexToMinutes(1441, 5)).toBe(120);
    const g = M.gaugeSeries();
    expect(M.indexToMinutes(M.firstAbove(g, 0.02), 5)).toBeLessThan(119);
    const t = M.indexToMinutes(M.firstAbove(g, 0.1), 5); expect(t).toBeGreaterThanOrEqual(120); expect(t).toBeLessThan(121);
  });
  it('1,700 km at 713 km/h, and the RMSE', () => {
    near(1700 / (M.waveSpeed(4000) * 3.6), 2.38, 0.005); near((1700 / (M.waveSpeed(4000) * 3.6)) * 60, 143, 0.5);
    near(M.rmse([12, -6, 9]), 9.33, 0.005);
  });
});

describe('n4p1 step 8: shoaling', () => {
  it('Green\'s law numbers', () => {
    near(M.greens(1, 4000, 100), 2.51, 0.005); near(Math.sqrt(40), 6.3, 0.05); near(M.greens(0.5, 4000, 10), 2.24, 0.005);
    near(Math.log(1.6) / Math.log(0.1), -0.204, 0.0005);
  });
  it('the simulated shelf: gentle slope near −0.25, a 10 km slope near −0.06', () => {
    near(M.shoalRun(800).exponent, -0.25, 0.01);
    near(M.shoalRun(10).exponent, -0.06, 0.01);
  });
  it('fitSlope recovers a power', () => { const x = [1, 2, 4, 8]; near(M.fitSlope(x.map(Math.log), x.map(v => Math.log(3 * v ** -0.25))), -0.25, 1e-12); });
});

describe('n4p1 step 9: frames and the map', () => {
  it('sizes and exaggeration', () => {
    expect(200 * 200 * 8).toBe(320000); expect((200 * 200 * 8 * 500) / 1e6).toBe(160);
    expect((400 * 300 * 8) / 1e6).toBe(0.96); expect((0.01 * 2000e3) / 1).toBe(20000); expect(120 / 20).toBe(6);
  });
  it('Dijkstra arrival times over uniform depth match distance ÷ speed along a row', () => {
    const n = 64, dx = 2000 / n, U = M.arrivalGrid(n, 1000, 1000, () => 4000);
    const i0 = Math.floor(1000 / dx), j0 = Math.floor(1000 / dx), i1 = i0 + 20;
    near(U.T[j0 * n + i1], (20 * dx * 1000) / M.waveSpeed(4000), 1e-6);
  });
  it('the basin map reaches every town, and land has no arrival', () => {
    const A = M.arrivalGrid(64, 400, 1000), dx = 2000 / 64;
    for (const [, x, y] of M.ARR_TOWNS) expect(Number.isFinite(A.T[Math.floor(y / dx) * 64 + Math.floor(x / dx)])).toBe(true);
    expect(A.T[Math.floor(1000 / dx) * 64 + 63]).toBe(Infinity);
  });
});

describe('n4p1 step 10: limits', () => {
  it('dispersion: 20 km in 4,000 m', () => {
    expect(20000 / 4000).toBe(5);
    near(M.dispersionSpeed(20000, 4000), 163, 0.5);
    near(M.dispersionSpeed(1e7, 4000), M.waveSpeed(4000), 0.01);
  });
  it('first-order grid check', () => { expect(143 - 139).toBe(4); expect(144 - (150 - 144) / 2).toBe(141); });
});
