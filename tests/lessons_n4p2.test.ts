/**
 * Numbers used in the n4p2 (How Many Seconds Can You Buy?) lessons, and the maths behind its pictures.
 * Reference values were computed independently in Python while writing the lessons.
 */
import { describe, it, expect } from 'vitest';
import * as M from '../src/lab/v3/lessons/n4p2';
import { LESSONS } from '../src/content/v3/lessons/n4p2';
import { VIZ } from '../src/content/legacy/viz.js';

const close = (a: number, b: number, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

describe('n4p2 pictures', () => {
  it('9 steps of lessons, and every n4p2 picture used is registered', () => {
    expect(LESSONS.length).toBe(9);
    const used = LESSONS.flat().flatMap(l => l.screens).map(s => s.figure).filter(Boolean) as string[];
    expect(used.length).toBeGreaterThanOrEqual(14);
    for (const f of used) { expect(f.startsWith('n4p2_')).toBe(true); expect(typeof VIZ[f].draw).toBe('function'); }
  });
});

describe('step 1: geometry, P and S', () => {
  it('slanted distances', () => { close(M.slant(30, 40), 50); close(M.slant(24, 10), 26); });
  it('travel times and gaps', () => {
    close(M.travel(60, 6), 10); close(M.travel(60, 3.5), 17.142857, 1e-6); close(M.psGap(60, 6, 3.5), 7.142857, 1e-6);
    close(M.psGap(120, 6, 3.5), 14.285714, 1e-6);
  });
});

describe('step 2: tests, wavelength', () => {
  it('travel-time anchors', () => { close(M.travel(45, 6), 7.5); expect(Math.abs(10.08 - 10) / 10).toBeLessThan(0.01); });
  it('wavelength and points per wavelength', () => {
    close(M.wavelength(6000, 5), 1200); close(M.pointsPerWavelength(6000, 5, 100), 12); close(M.pointsPerWavelength(6000, 3, 250), 8);
  });
});

describe('step 3: the solver', () => {
  it('second differences', () => { close(M.secondDiff(1, 3, 2), -3); close(M.secondDiff(2, 5, 4), -4); close(6 * 1 - 6 * 2, -6); });
  it('one leapfrog point', () => { close(2 * 0.1 - 0 - 0.05, 0.15, 1e-12); });
  it('memory', () => { close(M.levelMB(200), 64); close(M.levelMB(200) * 1000 / 1000, 64); close(M.levelMB(300), 216); });
  it('3D stability limit', () => { close(M.dtLimit3d(100, 6000), 0.0096225, 1e-6); close(M.dtLimit3d(50, 6000), 0.0048113, 1e-6); });
  it('Ricker: peak at 0, about 3.3% left at 2.5 × f', () => {
    close(M.ricker(0, 4), 1); close(M.ricker(0.1, 5), -0.33369, 1e-5);
    close(M.rickerSpectrum(1), 1); close(M.rickerSpectrum(2.5), 0.0328, 1e-4);
    close(6000 / (2.5 * 4), 600); close(6000 / (2.5 * 5), 480);
  });
  it('the 1D scheme is stable at C = 1 and blows up above it', () => {
    const run = (C: number) => { const n = 200; let now = new Float64Array(n); for (let i = 0; i < n; i++) now[i] = Math.exp(-(((i - 100) / 6) ** 2)); let old = Float64Array.from(now);
      for (let k = 0; k < 250; k++) { const nx = M.leapfrog1d(now, old, C); old = now; now = nx; } return Math.max(...Array.from(now, Math.abs)); };
    expect(run(0.8)).toBeLessThan(1.01); expect(run(1.1)).toBeGreaterThan(1e3);
  });
});

describe('step 4: dispersion', () => {
  it('phase error at C = 0.5', () => {
    close(M.phaseError(4, 0.5) * 100, 7.9786, 1e-3); close(M.phaseError(8, 0.5) * 100, 1.9458, 1e-3);
    close(M.phaseError(16, 0.5) * 100, 0.4831, 1e-3); close(M.phaseError(32, 0.5) * 100, 0.1206, 1e-3);
    close(M.phaseError(8, 0.5) / M.phaseError(16, 0.5), 4.03, 0.01);
  });
  it('a finer grid keeps the pulse closer to the exact one', () => {
    const err = (G: number) => { const r = M.runPulse(G, 0.5, 12); return Math.max(...r.num.map((v, i) => Math.abs(v - r.exact[i]))); };
    expect(err(16)).toBeLessThan(err(8)); expect(err(8)).toBeLessThan(err(4));
  });
  it('measured speed and arrival errors', () => {
    close(3000 / 0.505, 5940.594, 1e-3); close((6000 - 3000 / 0.505) / 6000, 0.0099, 1e-4);
    close(100 / 6 * 0.01, 0.1667, 1e-4); close(120 / 6 * 0.005, 0.1, 1e-12);
  });
});

describe('step 5: boundaries', () => {
  it('decibels', () => { close(M.dB(1, 0.0005), 33.0103, 1e-4); close(M.dB(1000, 1), 30); close(1 / Math.sqrt(1000), 0.0316, 1e-4); });
  it('repeated shrinking', () => { close(0.98 ** 100, 0.1326, 1e-4); close(0.98 ** 2, 0.9604, 1e-12); close(Math.exp(-4), 0.0183, 1e-4); });
  it('a hard wall reflects everything; the default sponge reaches 30 dB', () => {
    expect(Math.abs(M.spongeRun(0, 0).dB)).toBeLessThan(0.1);
    expect(M.spongeRun(30, 0.3).dB).toBeGreaterThan(30);
    expect(M.spongeRun(60, 0.3).dB).toBeGreaterThan(M.spongeRun(30, 0.3).dB);
  });
});

describe('step 6: layers, Snell, seismograms, picker', () => {
  it('layer travel time', () => { close(20 / 5.8 + 15 / 6.5, 5.756, 1e-3); });
  it('Snell', () => {
    close(M.snellOut(30, 5.8, 6.5)!, 34.080, 1e-3); close(M.criticalAngle(5.8, 6.5)!, 63.165, 1e-3);
    close(M.snellOut(20, 6.5, 8.04)!, 25.027, 1e-3); expect(M.snellOut(70, 5.8, 6.5)).toBeNull();
  });
  it('samples', () => { close(60 / 0.005, 12000, 1e-6); close(40 / 0.004, 10000, 1e-6); });
  it('the picker finds the arrival at threshold 4 and is fooled by noise at 1.3', () => {
    const tr = M.makeTrace(600, 300, 0.08);
    const p4 = M.firstTrigger(M.staLta(tr, 10, 100), 4); expect(p4).toBeGreaterThanOrEqual(300); expect(p4).toBeLessThan(315);
    expect(M.firstTrigger(M.staLta(tr, 10, 100), 1.3)).toBeLessThan(300);
    close(0.36 / 0.06, 6, 1e-12);
  });
});

describe('step 7: inversion', () => {
  it('forward arrivals', () => { close(M.arrival([0, 0, 10], [24, 0, 0], 2, 6), 6.3333, 1e-4); close(1.5 + 30 / 6, 6.5); });
  it('best origin time and misfit', () => {
    const f = M.fitOrigin([0, 0, 0], [[0, 0, 0]], [0], 6); close(f.misfit, 0);
    close([1.1, 1.1, 1.0].reduce((a, b) => a + b) / 3, 1.0667, 1e-4);
    close([0.2, -0.1, 0.3, -0.2].reduce((a, r) => a + r * r, 0), 0.18, 1e-12);
  });
  it('the misfit map has its minimum at the true source, with origin time 2 s', () => {
    let best = [0, 0, Infinity];
    for (let x = -40; x <= 40; x++) for (let y = -40; y <= 40; y++) { const m = M.fitOrigin([x, y, 10], M.LOC_STATIONS, M.LOC_OBS, 6).misfit; if (m < best[2]) best = [x, y, m]; }
    expect(best.slice(0, 2)).toEqual([8, -6]); close(M.fitOrigin(M.LOC_TRUE, M.LOC_STATIONS, M.LOC_OBS, 6).t0, 2, 1e-9);
  });
  it('sensitivities', () => { close(M.dtdx([0, 0, 10], [24, 0, 0], 6), -0.15385, 1e-5); close(M.dtdx([0, 0, 6], [0, 8, 0], 6, 1), -0.13333, 1e-5); });
  it('depth trade-off', () => {
    const f = M.depthFit(M.DEPTH_DS, 10, 14); close(f.t0, -0.1812, 1e-4); close(f.rms, 0.0438, 1e-4);
    close(M.depthFit([3, ...M.DEPTH_DS], 10, 14).rms, 0.190, 1e-3);
  });
  it('median', () => { const s = [1.2, 0.8, 3.5, 2.1, 0.6, 1.9, 4.8, 1.4, 2.6].sort((a, b) => a - b); close(s[4], 1.9); });
});

describe('step 8 and 9: warning and film', () => {
  it('alert, warnings, blind zone', () => {
    const T = M.alertTime(20, 10, 6, 2); close(T, 5.7268, 1e-4);
    close(M.warningAt(100, 10, 3.5, T), 22.987, 1e-3); close(M.warningAt(60, 10, 3.5, T), 11.6525, 1e-4);
    close(M.blindRadius(T, 10, 3.5), 17.371, 1e-3); close(M.blindRadius(8, 10, 3.5), 26.1534, 1e-4);
    close(M.warningAt(M.blindRadius(T, 10, 3.5), 10, 3.5, T), 0, 1e-9);
  });
  it('frames', () => { close(20 / 0.1 / 25, 8, 1e-9); close(30 / 0.05 / 30, 20, 1e-9); });
});
