/**
 * Numbers in the n2p2 (Radiation Shield) build task cards, src/content/v3/tasks/n2p2.ts.
 * Deterministic numbers (geometry, exponentials, standard-error formulas, mission sums, masses) are recomputed here.
 * Numbers that depend on NumPy's random generator or on the Monte Carlo teaching model come from the Python
 * reference run (numpy 2.5.3, scipy 1.18.1) and are pinned in REF; the tests check the cards quote them and that
 * they agree with the exact answers within their own statistical error.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n2p2';
import { GUIDES_V3, PROJECTS_V3 } from '../src/content/v3/index';
import { EXTRAS } from '../src/content/v3/extras/n2p2';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);
const stepText = (i: number) => JSON.stringify(TASKS[i]);
const has = (i: number, s: string) => expect(stepText(i), `step ${i + 1} should quote ${s}`).toContain(s);

const MU = 0.05;
const se = (p: number, n: number) => Math.sqrt(p * (1 - p) / n);
const tubeArea = (r: number, L: number) => 2 * Math.PI * r * L + 2 * Math.PI * r * r;
const HULL = tubeArea(2, 8), SHELTER = tubeArea(1, 2);
const daily = (hull: number, shelter: number, h = 8) => 1.8 * ((24 - h) * hull + h * shelter) / 24;
const mission = (d: number) => (360 * d + 500 * 0.64) / 1000;
const curve = (t: number, p: number[]) => p[0] + p[1] * Math.exp(-t / p[2]);

/** From the Python reference run (see the file header). */
const REF = {
  meanPath: 19.97309659922884, firstThree: [14.34148834, 60.10098941, 3.11342767],
  att: [1.0, 0.367045, 0.134035], worstGap: 0.01645,
  err: [{ n: 20000, p: 0.3673, se: 0.00340874 }, { n: 80000, p: 0.3697875, se: 0.00170677 }, { n: 320000, p: 0.36881875, se: 0.000852920 }],
  rel150: 0.3161487, p150: 0.0005, relMax: 0.70707, tracks: [1893, 1107],
  skeletonAl20: 0.224655, hardOnlyAl20: [0.32039, 0.32958, 0.324255], fullAl20: 0.3329478, fullAl0: 0.43853, soft20Water: 0.11004, soft20WaterSe: 0.000647,
  sweepAl: { t0: 0.439, t20: 0.333, t100: 0.255, t200: 0.257 }, sweepW: { t20: 0.307, t200: 0.213 },
  bare: 0.3382, bareSe: 0.0015, shelterRatio: 0.858, shelterSe: 0.0063, bareSeeds: [0.3382, 0.342, 0.3391, 0.3379],
  pAl: [0.2514, 0.188, 25.2103], pW: [0.2095, 0.2303, 22.6465],
  best: { hull: 32.66, shelter: 0, water: 53.05, mass: 4296.4, massOtherSeeds: [4520, 4558, 4748] },
  direct: { hull: 0.8974591925203821, shelter: 0.6493648779586688, shelterSe: 0.0050 },
  trade: { 0.89: 435, 0.88: 1249, 0.85: 4296, 0.83: 7169, 0.82: 9073, 0.81: 11527 } as Record<number, number>,
  gridPoints: 149769, gridInside: 100845,
};

describe('n2p2 tasks: structure', () => {
  it('one list per guide step, 8 steps', () => { expect(TASKS.length).toBe(GUIDES_V3.n2p2.steps.length); expect(TASKS.length).toBe(8); });
  it('every step ends with the Git save task', () => TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.')));
  it('names stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['HABITAT', 'distance_from_axis', 'is_inside', 'build_viewer', 'sample_path', 'attenuate_only', 'add_tracks', 'error_study', 'add_wall_strip',
      'material_at', 'transport(', 'sweep_thickness', 'daily_dose', 'mission_dose', 'ratio_with_error', 'tube_area', 'layer_mass', 'extra_mass', 'fit_material',
      'make_dose', 'best_arrangement', 'rates(', 'dose_grid', 'add_arrangements', 'tests/test_shield.py']) expect(all).toContain(n);
    for (const f of ['habitat.py', 'transport.py', 'viewer.py', 'dose.py', 'shield.py', 'main.py']) expect(all).toContain(f);
    expect(all).not.toContain('ModuleNotFoundError: No module named \'src.transport\'');
  });
  it('the step 2 card says ImportError, since step 1 made transport.py', () => { has(1, "ImportError: cannot import name 'sample_path' from 'src.transport'"); has(1, '**1 error**'); });
  it('test counts include the test the learner adds in step 5 (page 4)', () => { has(2, '**3 passed**'); has(3, '**3 passed**'); has(4, '**4 passed**'); });
});

describe('step 1: geometry', () => {
  it('crew distance and the wrong-axis mistake', () => {
    near(Math.hypot(1.5, 1.0), 1.8027756377319946, 1e-15); has(0, '1.8027756377319946');
    near(Math.hypot(4.0, 1.5), 4.272, 5e-4); has(0, '4.272');
    const crew = [[1.5, 0, -1], [3, 1, 0.5], [4, 1.5, 1], [7, 0, 0]];
    for (const c of crew) { expect(c[0] >= 0 && c[0] <= 8).toBe(true); expect(Math.hypot(c[1], c[2])).toBeLessThan(2); }
    expect(crew[3][0] >= 6 && Math.hypot(crew[3][1], crew[3][2]) < 1).toBe(true);
  });
});

describe('step 2: the two exact facts', () => {
  it('mean free path and survival', () => {
    expect(1 / MU).toBe(20); near(Math.exp(-MU * 20), 0.36787944117144233, 1e-16); near(0.95 ** 20, 0.358, 5e-4);
    has(1, '**20 mm**'); has(1, '0.36787944117144233'); has(1, '36.8%'); has(1, '0.358');
  });
});

describe('step 3: sampling', () => {
  it('sample_path mean is within the test tolerance and quoted', () => {
    near(REF.meanPath, 20, 1); near(REF.meanPath, 20, 3 * 20 / Math.sqrt(200000)); has(2, '19.97309659922884');
    has(2, '14.34, 60.10, 3.11'); near(REF.firstThree[0], 14.34, 0.005);
  });
  it('wrong versions', () => { has(2, '−19.97'); near(REF.meanPath * MU * MU, 0.0499, 5e-4); has(2, '0.0499'); });
  it('attenuate_only against e^(-mu x)', () => {
    near(REF.att[1], Math.exp(-1), 3 * se(Math.exp(-1), 200000)); near(REF.att[2], Math.exp(-2), 3 * se(Math.exp(-2), 200000));
    has(2, '[1.       0.367045 0.134035]'); has(2, '0.3679'); has(2, '0.1353');
    expect(REF.worstGap).toBeLessThan(0.05); has(2, '1.6%');
  });
  it('the standard error formula reproduces the reference', () => {
    for (const r of REF.err) near(se(r.p, r.n), r.se, 1e-8);
    has(2, '**0.3673**'); has(2, '**0.003409**'); has(2, '**0.3698**'); has(2, '**0.001707**');
  });
  it('tracks: about e^-1 got through', () => {
    const [stopped, through] = REF.tracks; expect(stopped + through).toBe(3000);
    near(through / 3000, Math.exp(-1), 3 * se(Math.exp(-1), 3000)); near(through / 3000, 0.369, 5e-4);
    has(2, '**(1893, 1107)**'); has(2, '**36.9%**');
  });
});

describe('step 4 (Go further: error map): uncertainty', () => {
  it('error study halves', () => {
    near(REF.err[0].se / REF.err[1].se, 2.0, 0.005); near(REF.err[1].se / REF.err[2].se, 2.0, 0.005);
    has(3, '**0.003409**'); has(3, '**0.001707**'); has(3, '**0.000853**'); has(3, '**2.00**');
  });
  it('relative errors', () => {
    near(REF.err[0].se / REF.err[0].p, 0.0093, 5e-5); has(3, '**0.93%**');
    near(REF.rel150, se(REF.p150, 20000) / REF.p150, 1e-6); near(REF.rel150, 0.316, 5e-4); has(3, '**31.6%**');
    near(REF.p150 * 20000, 10, 1e-9); has(3, 'only 10 particles');
    near(Math.sqrt((1 - Math.exp(-7.5)) / (Math.exp(-7.5) * 20000)), 0.30, 0.005);
    near(se(2 / 20000, 20000) / (2 / 20000), REF.relMax, 1e-4); has(3, '**71%**');
  });
});

describe('step 5 (page 4): scattering and secondaries', () => {
  it('paper values', () => {
    const skel = 0.2 * Math.exp(-0.02 * 20) + 0.8 * 0.3 * Math.exp(-1);
    near(skel, 0.2224, 5e-5); has(4, '**0.2224**'); near(REF.skeletonAl20, skel, 3 * 0.0024); expect(REF.skeletonAl20).toBeGreaterThan(0.217); expect(REF.skeletonAl20).toBeLessThan(0.229);
    near(0.2 * 1 + 0.8 * 0.3, 0.44, 1e-12); has(4, '**0.44**'); near(REF.fullAl0, 0.44, 3 * 0.00198); has(4, '**0.4385**');
    near(0.3 * Math.exp(-1), 0.1104, 5e-5); has(4, '**0.1104**'); near(REF.soft20Water, 0.3 * Math.exp(-1), 4 * REF.soft20WaterSe);
    near(Math.sqrt(0.09 * Math.exp(-1) * (1 - Math.exp(-1)) / 50000), REF.soft20WaterSe, 2e-6);
  });
  it('intermediate and full values sit in the quoted ranges', () => {
    for (const v of REF.hardOnlyAl20) { expect(v).toBeGreaterThan(0.31); expect(v).toBeLessThan(0.34); }
    has(4, '**0.32** (0.31 to 0.34)');
    expect(REF.fullAl20).toBeGreaterThan(0.32); expect(REF.fullAl20).toBeLessThan(0.345); has(4, '**0.333**');
    has(4, '**4 passed**');
  });
  it('sweep shape', () => {
    near(REF.sweepAl.t100, 0.25, 0.01); near(REF.sweepAl.t200, 0.25, 0.01); near(REF.sweepW.t200, 0.21, 0.005);
    expect(REF.sweepAl.t200).toBeGreaterThan(REF.sweepW.t200); expect(REF.sweepW.t200).toBeGreaterThan(0.2);
    has(4, '**0.25**'); has(4, '**0.21**');
  });
});

describe('step 6 (page 5): mission dose', () => {
  it('mission sums', () => {
    expect(180 + 500 + 180).toBe(860); has(5, '**860**');
    near(daily(1, 0.5), 1.5, 1e-12); has(5, '**1.5**');
    near(mission(daily(1, 1)), 0.968, 1e-12); has(5, '**0.968**');
  });
  it('ratio error', () => {
    const r = 0.30 / 0.40, e = r * Math.hypot(0.01, 0.01);
    near(r, 0.75, 1e-12); near(e, 0.0106, 5e-5); has(5, '**0.75**'); has(5, '**0.0106**');
  });
  it('reference run', () => {
    near(1.8 / REF.bare, 5.32, 0.005); has(5, '**5.32 mSv/day**');
    for (const b of REF.bareSeeds) { expect(1.8 / b).toBeGreaterThan(5.25); expect(1.8 / b).toBeLessThan(5.35); }
    near(REF.shelterRatio * 1.8, 1.544, 0.001); has(5, '**0.858 ± 0.006**'); has(5, '**1.54**');
    const d = daily(1, REF.shelterRatio), dErr = 1.8 * 8 / 24 * REF.shelterSe;
    near(d, 1.715, 0.0005); near(dErr, 0.004, 0.0005); has(5, '**1.715 ± 0.004**');
    const m = mission(d); near(m, 0.937, 0.0005); near(360 * dErr / 1000, 0.001, 0.0005); has(5, '**0.937 ± 0.001**');
    near(m / 1.0 * 100, 94, 0.5); has(5, '**94%**'); near(m / 1.01, 0.93, 0.005); has(5, '**0.93** times');
  });
});

describe('step 7 (page 6): mass budget', () => {
  it('areas and masses', () => {
    near(HULL, 125.66, 0.005); near(SHELTER, 18.85, 0.005); near(2 * Math.PI * 2 * 8, 100.53, 0.005);
    near(HULL * 10 / 1000 * 2700, 3392.9, 0.05); near(SHELTER * 50 / 1000 * 1000, 942.5, 0.05); near(SHELTER * 20 / 1000 * 2700, 1017.9, 0.05);
    near(1000 / (SHELTER * 1000) * 1000, 53.05, 0.005);
    for (const s of ['**125.66**', '**18.85**', '**3,392.9**', '**942.5**', '**53.05**', '**1017.9**', '**3392.9**', '100.53']) has(6, s);
  });
  it('the smooth model', () => {
    const base = curve(20, REF.pAl);
    const dose = (h: number, s: number, w: number) => {
      const swap = (REF.pAl[0] - REF.pW[0]) * (1 - Math.exp(-w / REF.pW[2]));
      return mission(daily(curve(h, REF.pAl) / base, (curve(h + s + w, REF.pAl) - swap) / base));
    };
    near(dose(20, 0, 0), 0.968, 1e-12); near(dose(20, 20, 0), 0.938, 0.0005); near(dose(20, 0, 53.05), 0.896, 0.0005);
    has(6, '**0.938**'); has(6, '**0.896**');
    const b = REF.best; near(dose(b.hull, b.shelter, b.water), 0.85, 0.0005);
    const mass = HULL * (b.hull - 20) / 1000 * 2700; near(mass, b.mass, 1);
    has(6, '**32.7**'); has(6, '**4,300**'); for (const m of b.massOtherSeeds) { expect(m).toBeGreaterThanOrEqual(4290); expect(m).toBeLessThanOrEqual(4750); }
    near(curve(b.hull, REF.pAl) / base, 0.900, 0.0005); has(6, '**0.900**');
    const swap = (REF.pAl[0] - REF.pW[0]) * (1 - Math.exp(-b.water / REF.pW[2]));
    near((curve(b.hull + b.water, REF.pAl) - swap) / base, 0.653, 0.0005); has(6, '**0.653**');
    has(6, '**0.251**'); has(6, '**0.188**'); has(6, '**25.2**'); has(6, '**22.6**');
  });
  it('direct check of the recommended arrangement', () => {
    near(REF.direct.hull, 0.897, 0.0005); near(REF.direct.shelter, 0.649, 0.0005);
    near(mission(daily(REF.direct.hull, REF.direct.shelter)), 0.848, 0.0005);
    has(6, '**0.897**'); has(6, '**0.649 ± 0.005**'); has(6, '**0.848**');
  });
  it('trade curve', () => {
    const t = REF.trade;
    near(0.01 / ((t[0.88] - t[0.89]) / 1000), 0.012, 0.0005); near(0.01 / ((t[0.81] - t[0.82]) / 1000), 0.004, 0.0005);
    has(6, '**435**'); has(6, '**4,296**'); has(6, '**11,527**'); has(6, '**0.012 Sv**'); has(6, '**0.004 Sv**');
    const masses = [0.89, 0.88, 0.85, 0.83, 0.82, 0.81].map(l => t[l]);
    masses.slice(1).forEach((m, i) => expect(m).toBeGreaterThan(masses[i]));
  });
});

describe('step 8 (page 7): the picture', () => {
  it('rates and grid', () => {
    const base = curve(20, REF.pAl), b = REF.best;
    const swap = (REF.pAl[0] - REF.pW[0]) * (1 - Math.exp(-b.water / REF.pW[2]));
    near(1.8 * curve(b.hull, REF.pAl) / base, 1.62, 0.005); near(1.8 * (curve(b.hull + b.water, REF.pAl) - swap) / base, 1.18, 0.005);
    has(7, '**(1.8, 1.8)**'); has(7, '**(1.62, 1.18)**'); has(7, '**1.18**'); has(7, '**1.62**');
    expect(81 * 43 * 43).toBe(REF.gridPoints); has(7, '**149,769**'); near(REF.gridInside, 100800, 100);
    near(Math.PI * 2 * 2 * 8 / 0.001, REF.gridInside, 0.01 * REF.gridInside);
  });
  it('README numbers match the earlier steps', () => {
    has(7, '**19.97**'); has(7, '**1.6%**'); has(7, '**2.00**'); has(7, '**0.937 ± 0.001**'); has(7, '**1.01**');
  });
});

/* ------------------------------------------------------------------ the one-week main path */
// Main path: guide steps 1, 2, 3, 5, 6, 7, 8, shown as pages 1 to 7. Guide step 4 is "Go further: error map", called by name.

const PAGE: Record<number, number> = { 1: 1, 2: 2, 3: 3, 5: 4, 6: 5, 7: 6, 8: 7 };
const EXTRA_NAME: Record<number, string> = { 4: 'error map' };
const MAIN = Object.keys(PAGE).map(Number);
const COMMIT = (n: number) => (PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `);
const steps = () => GUIDES_V3.n2p2.steps;
const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' || k === 'lessons' ? undefined : v));

describe('n2p2 is one week: the main path', () => {
  it('the guide marks guide step 4 as Go further, and nothing else', () => {
    expect(Object.keys(EXTRAS).map(Number)).toEqual([4]);
    steps().forEach((st, i) => expect(!!st.extra, `guide step ${i + 1}`).toBe(!!EXTRA_NAME[i + 1]));
    expect(steps().filter(st => !st.extra).length).toBe(7);
  });
  it('main steps have 2 to 9 cards, 57 in all, and page-numbered commits; the extra commits by name', () => {
    for (let n = 1; n <= 8; n++) {
      const t = TASKS[n - 1];
      expect(t.length, `step ${n}`).toBeGreaterThanOrEqual(2); expect(t.length, `step ${n}`).toBeLessThanOrEqual(9);
      expect(t[t.length - 1].task, `step ${n}`).toBe('Save your work to Git.');
      expect(t[t.length - 1].pattern, `step ${n}`).toContain(COMMIT(n));
    }
    const total = MAIN.reduce((a, n) => a + TASKS[n - 1].length, 0);
    expect(total).toBe(57); expect(8 + 6 + 9 + 9 + 8 + 9 + 8).toBe(57);
    expect(total).toBeGreaterThanOrEqual(50); expect(total).toBeLessThanOrEqual(75);
    expect(TASKS[7].at(-1)!.pattern).toContain('"Step 7: ');
    expect(TASKS[3].at(-1)!.pattern).toContain('"Go further, error map: ');
  });
  it('the main path never leans on the extra: no error_study, add_wall_strip or relative-error map', () => {
    for (const n of MAIN) {
      const all = strip(TASKS[n - 1]) + strip({ ...steps()[n - 1], tasks: undefined, extra: undefined });
      expect(all, `guide step ${n}`).not.toMatch(/error_study|add_wall_strip|wall strip|relative error strip|for every cell|per cell|0\.000853|31\.6%|71%|16N/);
    }
    // the two totals S1 and S2 are explained where transport() first uses them, not left to the extra's lesson
    expect(strip(TASKS[4])).not.toMatch(/lesson\\'s (S1|totals)/);
    expect(strip(TASKS[4])).toContain('√((S2 ÷ N − mean²) ÷ N)');
  });
  it('every learner-visible "step N" is a page number (1 to 7); the extra is called by name', () => {
    for (const [i, st] of steps().entries()) {
      for (const m of (strip(TASKS[i]) + strip({ ...st, tasks: undefined })).matchAll(/[Ss]teps? (\d+)/g)) {
        expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(7);
      }
    }
    expect(TASKS[3][0].goal).toMatch(/^You already have the standard error from step 3/);
    expect(steps()[3].do[0]).toMatch(/^You already have/);
    has(3, 'Go further step');
  });
  it('test counts: 3 on page 3, 4 from page 4 on; the extra adds none', () => {
    expect(3 + 1).toBe(4);
    has(2, '**3 passed**'); has(4, '**4 passed**'); has(3, '**3 passed**');
    expect(steps()[2].see).toContain('**3 passed**');
  });
  it('the finish: page 7 ends on the dose cloud, then a short write-up', () => {
    const last = TASKS[7];
    expect(last.at(-4)!.task).toMatch(/Draw the final picture/);
    expect(last.at(-2)!.task).toMatch(/README/);
    expect(last.filter(t => /README/.test(t.task)).length).toBe(1);
    has(7, '**4.3 t**'); has(7, '**1.18**'); has(7, '**1.62**');
    const see = steps()[7].see;
    for (const s of ['1.8 mSv/day', '4.3 t', '0.85 Sv', '1.62', '1.18']) expect(see).toContain(s);
    near(1.18 / 1.8, 2 / 3, 0.02); near(1.8 / 1.18, 1.5, 0.03);
  });
  it('the spec promises one week and marks extra-only items', () => {
    const p = PROJECTS_V3.find(x => x.id === 'n2p2')!;
    expect(p.time).toBe('1 week, about 10 h'); expect(p.time).toMatch(/week/);
    const s = JSON.stringify(p);
    expect(s).not.toMatch(/"Per-cell standard error/);
    for (const k of ['milestones', 'validation'] as const) expect((p as any)[k].filter((x: string) => /per-cell/i.test(x)).every((x: string) => x.startsWith('Go further'))).toBe(true);
    expect(p.concepts.math.filter(x => /per cell/.test(x)).every(x => x.startsWith('Go further'))).toBe(true);
    expect(GUIDES_V3.n2p2.done?.at(-1)).toMatch(/^Go further/);
  });
});
