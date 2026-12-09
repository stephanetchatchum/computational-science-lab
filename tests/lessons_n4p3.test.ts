/**
 * Numbers in the n4p3 (Clear the Air) lessons, and the maths behind its pictures.
 */
import { describe, it, expect } from 'vitest';
import { LESSONS } from '../src/content/v3/lessons/n4p3';
import { VIZ } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';
import {
  roomVolume, SEATS, dist2, fieldAt, fieldDiv, cellDiv, idx2, idx3, departure, lerp, semiLag1D, diffuseExplicit, diffuseJacobi, jacobiDiffuse2D,
  makeFluid, divergence, project, maxAbs, swirlAndSource, jacobiHistory, sweepsToReach, smokeStep, totalOf, cI, bilinear, SMOKE,
  reynolds, NU_AIR, poiseuille, GHIA_RE100, pctOf, ach, leftAfter, concWellMixed, doseWellMixed, wellsRiley, wrSteady,
  riskDraws, percentile, reductionDraws, transmitted, cellAlpha,
} from '../src/lab/v3/lessons/n4p3';

const answers = () => LESSONS.flat().flatMap(l => l.screens).filter(s => s.answer !== undefined).map(s => s.answer!);
const close = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

describe('n4p3 structure', () => {
  it('has 10 steps, every picture registered, 18 own pictures', () => {
    expect(LESSONS.length).toBe(10);
    for (const s of LESSONS.flat().flatMap(l => l.screens)) if (s.figure) expect(VIZ[s.figure], s.figure).toBeTruthy();
    expect(Object.keys(VIZ).filter(k => k.startsWith('n4p3_')).length).toBe(18);
  });
  it('every own picture draws its stats without throwing', () => {
    for (const k of Object.keys(VIZ).filter(n => n.startsWith('n4p3_'))) {
      const v = VIZ[k], P: any = {}; for (const p of v.params ?? []) P[p.k] = p.val;
      const S = v.init(P, null as any); if (v.stats) expect(v.stats(S, P).length, k).toBeGreaterThan(0);
    }
  });
});

describe('step 1 and 2: room, fields, divergence, flat index', () => {
  it('room', () => { expect(roomVolume()).toBe(144); close(dist2(SEATS[0], SEATS[1]), 1.5, 1e-9); });
  it('velocity fields', () => {
    close(Math.hypot(0.3, 0.4), 0.5, 1e-12);
    close(fieldDiv(1, 0.3, 0.2), 0, 1e-9); close(fieldDiv(3, 0.3, 0.2), 0, 1e-9); close(fieldDiv(2, 0.3, 0.2), 1, 1e-6);
    expect(fieldAt(0, 0, 0)).toEqual([0.5, 0]);
  });
  it('cell divergence', () => { close(cellDiv(0.2, 0.5, 0.1, 0.1, 0.1), 3, 1e-9); close(cellDiv(0.6, 0.2, 0, 0.1, 0.1), -3, 1e-9); });
  it('flat index', () => { expect(idx3(3, 2, 1, 10, 8)).toBe(103); expect(idx2(2, 1, 4)).toBe(6); });
});

describe('step 3: Stable Fluids', () => {
  it('back-trace and interpolation', () => {
    close(departure(2.0, 0.5, 0.4), 1.8, 1e-12); close(lerp(10, 20, (1.8 - 1.5) / 0.5), 16, 1e-9);
    close(lerp(10, 20, (departure(2.0, 0.25, 0.4) - 1.5) / 0.5), 18, 1e-9);
  });
  it('semi-Lagrangian is bounded even past CFL 1, and shifts exactly by whole cells', () => {
    const c = Array.from({ length: 20 }, (_, i): number => (i === 5 ? 1 : 0));
    expect(semiLag1D(c, 1, 2, 1)[7]).toBeCloseTo(1, 12);
    let d = c; for (let k = 0; k < 50; k++) d = semiLag1D(d, 0.5, 3.3, 1); expect(Math.max(...d)).toBeLessThanOrEqual(1 + 1e-12);
  });
  it('diffusion: explicit blows up above a = 0.5, implicit does not', () => {
    let e = Array.from({ length: 21 }, (_, i): number => (i === 10 ? 1 : 0)), m = e.slice();
    for (let k = 0; k < 30; k++) { e = diffuseExplicit(e, 1); m = diffuseJacobi(m, 1); }
    expect(Math.max(...e.map(Math.abs))).toBeGreaterThan(10); expect(Math.max(...m)).toBeLessThan(1);
    close(jacobiDiffuse2D(10, 8, 1), 3.6, 1e-12);
  });
  it('Poisson Jacobi numbers', () => { close((1 + 2 + 3 + 4 - 0.01 * 20) / 4, 2.45, 1e-12); close((12 - 0.01 * 30) / 6, 1.95, 1e-12); });
  it('projection removes divergence to 1e-6 on a staggered grid', () => {
    const F = swirlAndSource(16); close(maxAbs(divergence(F)), 0.5, 0.2);
    const h = project(F, 600); expect(maxAbs(divergence(F))).toBeLessThan(1e-6); close(h[h.length - 1], maxAbs(divergence(F)), 1e-9);
  });
  it('sweeps needed grow with grid size; about 1,000 on 32 x 32', () => {
    const s = [8, 16, 32].map(n => sweepsToReach(jacobiHistory(n, 3000), 1e-6));
    expect(s[0]).toBeLessThan(s[1]); expect(s[1]).toBeLessThan(s[2]); close(s[2], 1080, 60);
    expect(sweepsToReach([1, 0.1], 1e-6)).toBe(-1);
  });
  it('bilinear returns grid values at grid points', () => { expect(bilinear([1, 2, 3, 4], 2, 2, 1, 1)).toBe(4); close(bilinear([1, 2, 3, 4], 2, 2, 0.5, 0.5), 2.5, 1e-12); });
  it('the 2D room: projection keeps divergence small, buoyancy lifts the aerosol', () => {
    const run = (buoy: number, proj: number) => { const F = makeFluid(SMOKE.nx, SMOKE.ny); let d = 0; for (let k = 0; k < 150; k++) d = smokeStep(F, { buoy, draught: 0, proj }); return { F, d }; };
    const on = run(0.6, 1), off = run(0.6, 0), still = run(0, 1);
    expect(on.d).toBeLessThan(0.05); expect(off.d).toBeGreaterThan(on.d * 10);
    const meanY = (F: any) => { let s = 0, w = 0; for (let j = 0; j < F.ny; j++) for (let i = 0; i < F.nx; i++) { s += j * F.dye[cI(F, i, j)]; w += F.dye[cI(F, i, j)]; } return s / w; };
    expect(meanY(on.F)).toBeGreaterThan(meanY(still.F) + 1);
    expect(totalOf(on.F.dye)).toBeGreaterThan(0);
  });
});

describe('step 4: validation', () => {
  it('Reynolds', () => { close(reynolds(0.2, 3, NU_AIR), 40000, 1e-6); close(1 * 1 / 100, 0.01, 0); });
  it('Poiseuille', () => { close(poiseuille(0.25, 1, 0.4), 0.3, 1e-12); expect(poiseuille(0, 1, 0.4)).toBe(0); close(poiseuille(0.5, 1, 0.4), 0.4, 1e-12); });
  it('Ghia table and the 5% comparison', () => {
    expect(GHIA_RE100.length).toBe(17); expect(Math.min(...GHIA_RE100.map(r => r[1]))).toBe(-0.2109);
    close(pctOf(-0.2, -0.2109, 1), 1.09, 1e-9); close(pctOf(-0.2, -0.2109, 0.2109), 5.17, 0.01);
  });
});

describe('step 5 to 6: room flow, buoyancy, aerosol', () => {
  it('flows and air changes', () => {
    close(1.0 * 0.6 * 0.25, 0.15, 1e-12); close(0.15 / 1.8, 0.0833, 1e-4); close(0.15 / 0.9, 0.1667, 1e-4);
    close(ach(0.15, 144), 3.75, 1e-12); close(ach(4 * 0.06, 144), 6, 1e-12);
    close(leftAfter(3.75, 1), 0.0235, 1e-4);
  });
  it('cell counts', () => { expect(80 * 60 * 30).toBe(144000); expect(160 * 120 * 60).toBe(1152000); expect(40 * 30 * 15).toBe(18000); });
  it('buoyancy', () => { close(9.81 * 3 / 293, 0.100, 0.0005); close(9.81 * 2 / 293, 0.0670, 0.0001); });
  it('source and conservation', () => { close(0.002 / 0.001, 2, 1e-12); close(0.00003 / 60, 5e-7, 1e-12); close((50 - 49.9999) / 50, 2e-6, 1e-12); });
});

describe('step 7 to 8: dose and risk', () => {
  it('dose', () => {
    close(0.5 * 0.05 * 1, 0.025, 1e-12); close(0.5 * 0.1 * 2.5, 0.125, 1e-12);
    close(concWellMixed(25, 540, 144, 50), 25 / 540, 1e-9);
    close(doseWellMixed(25, 540, 144, 0.5, 100), 0.5 * (25 / 540) * 100, 0.01);
  });
  it('Wells-Riley', () => {
    close(100 * wellsRiley(0.125), 11.75, 0.01); close(wellsRiley(1), 0.632, 0.001);
    close(100 * wrSteady(1, 25, 0.5, 1, 540), 2.29, 0.01); close(100 * wrSteady(1, 100, 0.5, 1, 540), 8.85, 0.01);
  });
  it('layouts', () => {
    close((12 - 3) / 12, 0.75, 1e-12); close((16 - 4) / 16, 0.75, 1e-12);
    const a = wrSteady(1, 25, 0.5, 1, 72), b = wrSteady(1, 25, 0.5, 1, 864);
    close(100 * a, 15.9, 0.05); close(100 * b, 1.44, 0.01); close(100 * (a - b) / a, 91, 0.5);
  });
  it('Monte Carlo numbers quoted on the board', () => {
    const cl = riskDraws(5, 2000, 25, 0.8, 0.5).map(x => 100 * x);
    close(percentile(cl, 0.05), 4.5, 0.05); close(percentile(cl, 0.5), 16.0, 0.05); close(percentile(cl, 0.95), 48.3, 0.05);
    const r = reductionDraws(5, 2000, 0.8, 6);
    close(percentile(r, 0.05), 88.9, 0.05); close(percentile(r, 0.5), 91.0, 0.05); close(percentile(r, 0.95), 91.5, 0.05);
  });
});

describe('step 9 to 10: Fluent, rendering, limits', () => {
  it('Fluent sizes and RMSE', () => {
    expect(129 * 129).toBe(16641); close(Math.cbrt(144 / 1e6), 0.052, 0.001);
    close(Math.sqrt((0.01 ** 2 + 0.02 ** 2 + 0.02 ** 2) / 3), 0.0173, 1e-4);
    close(Math.sqrt((0.03 ** 2 + 0.01 ** 2 + 0.01 ** 2 + 0.03 ** 2) / 4), 0.0224, 1e-4);
  });
  it('light through fog', () => { close(100 * transmitted(new Array(10).fill(0.1)), 34.9, 0.05); expect(cellAlpha(0, 1)).toBe(0); });
  it('Stokes settling', () => { const v = 1000 * 9.81 * (10e-6) ** 2 / (18 * 1.81e-5); close(v, 0.003, 0.0001); close(1.5 / 0.003, 500, 1e-9); });
  it('every numeric answer above is one of the turns', () => {
    for (const x of [144, 0.5, -3, 103, 18, 3.6, 1.95, 0.01, 0.3, 1.09, 0.1667, 3.75, 18000, 0.067, 2, 0.000002, 0.125, 11.8, 8.8, 75, 91, 144000, 0.0224, 34.9])
      expect(answers().some(a => Math.abs(a - x) < 1e-6), String(x)).toBe(true);
  });
});
