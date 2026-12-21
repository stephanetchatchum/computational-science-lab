/**
 * Numbers in the n4p1 (Beat the Wave) build task cards, src/content/v3/tasks/n4p1.ts.
 * 1D numbers are recomputed here with the lesson solver (src/lab/v3/lessons/n4p1.ts: Rusanov, mirror walls, the scheme the cards
 * teach). 2D numbers (basin, arrivals, frames, shoaling with a floor) come from a NumPy reference with exactly the same scheme
 * (numpy 2.5) and are pinned in REF; the tests check the cards quote them.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n4p1';
import { GUIDES_V3 } from '../src/content/v3/index';
import * as M from '../src/lab/v3/lessons/n4p1';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);
const has = (i: number, s: string) => expect(JSON.stringify(TASKS[i]), `step ${i + 1} should quote ${s}`).toContain(s);
const G = 9.81;

/** Dam break with the lesson solver, also returning the speed at the dam. */
function dam(n: number) {
  const dx = 1000 / n, x = Array.from({ length: n }, (_, i) => -500 + (i + 0.5) * dx);
  let h: number[] = x.map(v => (v < 0 ? 10 : 0)), q = new Array(n).fill(0), t = 0, k = 0;
  while (t < 10 - 1e-12) { const dt = Math.min((0.45 * dx) / M.fastest(h, q), 10 - t); const r = M.swStep(h, q, dx, dt); h = r.h; q = r.q; t += dt; k++; }
  const a = n / 2 - 1, b = n / 2, hd = 0.5 * (h[a] + h[b]), ud = 0.5 * (q[a] / h[a] + q[b] / h[b]);
  return { k, hd, ud, eh: M.pctErr(hd, 40 / 9), eu: M.pctErr(ud, (2 / 3) * Math.sqrt(G * 10)) };
}

/** From the NumPy reference (same scheme, 2D, hydrostatic reconstruction, land walls). */
const REF = {
  stillFloor: 0, naiveFloor: 3619.5, vol: 0, bumpMax: 1.969, bumpVol: 2.0106e10, dt0: 22.71, steps2h: 317, step1h: 159, peak1h: 0.0669, x1h: 1355,
  arrivals: { steps: 476, first: [113.6, 100.7, 107.1, 123.4], peak: [0.08, 0.092, 0.086, 0.073], peakT: [128.0, 115.5, 121.5, 137.1], first05: 106.4 },
  estimate: [128.88, 115.08, 121.41, 138.67], grid: { first: [98.4, 100.7, 102.0], peakT: [113.6, 115.5, 114.9], peak: [0.051, 0.092, 0.148] },
  map: { quake: 0.4, harbour: 100.7, corner: 74.6, last: 136.3 }, frame20: [0.0036, -0.061], tStep100: 2271.4,
  shoal: { s100: [-0.2261, -0.2441, -0.2529], s400: [-0.1114, -0.1668, -0.2042], s10: -0.0804, steps: 2582, first: 0.515, last: 1.163 },
};

describe('n4p1 tasks: structure', () => {
  it('one list per guide step, 10 steps, each ending with Git', () => {
    expect(TASKS.length).toBe(GUIDES_V3.n4p1.steps.length); expect(TASKS.length).toBe(10);
    TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.'));
  });
  it('names stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['make_basin', 'step_sw', 'face_flux', 'wave_speed', 'cfl_dt', 'dam_break_analytic', 'fastest', 'dam_break_run', 'cfl_history',
      'start_bump', 'run_arrivals', 'shoaling_run', 'compare_arrivals', 'test/test_shallow.jl', 'src/shallow.jl', 'src/bathymetry.jl', 'src/arrival.jl',
      'py/view.py', 'py/compare.py', 'Southend', 'Harbour', 'Bayview', 'Northport', 'abspath(PROGRAM_FILE) == @__FILE__']) expect(all).toContain(n);
  });
});

describe('step 1: the basin', () => {
  it('depths, land count and distances', () => {
    const d = (x: number) => (x < 1500e3 ? 4000 : x < 1800e3 ? 4000 - (3900 * (x - 1500e3)) / 300e3 : 0);
    near(d(165.5 * 10e3), 1985, 1e-9); near(d(179.5 * 10e3), 165, 1e-9);
    let land = 0; for (let i = 0; i < 200; i++) if (d((i + 0.5) * 10e3) === 0) land++;
    expect(land * 200).toBe(4000);
    [['Southend', 300, '1332.7'], ['Harbour', 900, '1190.0'], ['Bayview', 1300, '1255.4'], ['Northport', 1700, '1433.9']].forEach(([n, y, s]) => {
      near(Math.hypot(1190, Number(y) - 900), Number(s), 0.05); has(0, `${n} ${s}`);
    });
    has(0, '1985.0'); has(0, '165.0'); has(0, '**4000**'); expect(2000 / 10 / 4).toBe(50);
  });
});

describe('steps 3 and 4: flux, bump, dry step, dam break', () => {
  it('face flux values', () => {
    expect(M.rusanov(100, 0, 100, 0).slice(0, 2)).toEqual([0, 49050]);
    const [fh, fq] = M.rusanov(2, 1, 1, 0); near(fh, 2.96472, 1e-5); near(fq, 14.97722, 1e-5); has(2, '2.96472'); has(2, '14.97722');
    const a = M.rusanov(2, 1, 1, 0)[2]; near(0.5 - 0.5 * a, -1.96, 0.005);
  });
  it('a 5-cell bump keeps its water', () => {
    let h: number[] = Array.from({ length: 64 }, (_, i) => (i >= 29 && i <= 33 ? 101 : 100)), q = new Array(64).fill(0);
    for (let k = 0; k < 100; k++) { const r = M.swStep(h, q, 1000, 1); h = r.h; q = r.q; }
    near(h.reduce((s, v) => s + v, 0), 6405, 1e-9); near(h[31], 100.38922, 1e-5); near(Math.max(...h), 100.43111, 1e-5);
    has(2, '100.38922'); has(2, '100.43111');
  });
  it('one dry step', () => {
    const r = M.swStep([10, 10, 0, 0], [0, 0, 0, 0], 1, 0.01);
    near(r.h[1], 9.50477, 1e-5); near(r.h[2], 0.49523, 1e-5); near(r.q[1], 2.4525, 1e-9); near(r.q[2], 2.4525, 1e-9);
    has(3, '9.50477'); has(3, '2.4525');
  });
  it('speeds, limits and Ritter', () => {
    near(Math.sqrt(G * 4000), 198.09088823063013, 1e-10); near(1000 / Math.sqrt(G * 4000), 5.048187773461523, 1e-12);
    near(Math.sqrt(9.80665 * 4000), 198.057, 0.0005); near(0.9 * 5.048187773461523, 4.543, 0.0005);
    near((2 / 3) * Math.sqrt(G * 10), 6.603029607687671, 1e-12); near(2 * Math.sqrt(G * 10), 19.809088823063014, 1e-12);
  });
  it('dam break: 200 and 1,600 cells, and 800 failing', () => {
    const a = dam(200), b = dam(1600), c = dam(800), e = dam(3200);
    expect(a.k).toBe(61); near(a.hd, 4.7456, 1e-4); near(a.eh, 6.77, 0.005); near(a.ud, 6.0368, 1e-4); near(a.eu, 8.58, 0.005);
    expect(b.k).toBe(580); near(b.hd, 4.5153, 1e-4); near(b.eh, 1.6, 0.005); near(b.ud, 6.4776, 1e-4); near(b.eu, 1.9, 0.005);
    near(c.eh, 2.68, 0.005); near(c.eu, 3.25, 0.005); near(e.eh, 0.93, 0.005); near(e.eu, 1.09, 0.005);
    near(M.damRun(1600, 10, 10).front, 164, 0.5);
    for (const s of ['4.7456', '6.77%', '6.0368', '8.58%', '4.5153', '1.60%', '6.4776', '1.90%', '2.68%', '3.25%', '0.93%', '1.09%', '**164 m**']) has(3, s);
  });
});

describe('step 5: CFL histories', () => {
  it('0.9 bounded, 1.1 gone at step 83', () => {
    const a = M.blowupRun(0.9), b = M.blowupRun(1.1);
    expect(a.length).toBe(150); near(a[0], 0.8009, 1e-4); near(a[149], 0.179, 1e-3);
    expect(b.length).toBe(83); expect(b[82]).toBeGreaterThan(1e6); near(b[82], 1.73e6, 0.01e6);
    expect(b.findIndex(v => v > 10) + 1).toBe(52); expect(b.findIndex(v => v > 1000) + 1).toBe(77);
    for (const s of ['0.8009', '0.1790', '**83**', '**52**', '**77**']) has(4, s);
  });
});

describe('steps 6 to 10: pinned 2D reference', () => {
  it('basin run, volume and still lake', () => {
    near(2 * Math.exp(-(2 * 5e3 ** 2) / (2 * 40e3 ** 2)), REF.bumpMax, 5e-4); near(2 * Math.PI * 40e3 ** 2 * 2, REF.bumpVol, 1e6);
    near((0.45 * 10e3) / (Math.abs(0) + Math.sqrt(G * (4000 + REF.bumpMax))), REF.dt0, 0.01);
    has(5, '22.71'); has(5, '**317**'); has(5, '**159**'); has(5, '0.067'); has(5, '1,355'); has(5, '3,620'); has(5, '**11**'); has(6, '1.969'); has(6, '2.0106e10');
  });
  it('arrivals, estimates and maps are quoted', () => {
    REF.arrivals.first.forEach(v => has(6, v.toFixed(1))); REF.arrivals.peakT.forEach(v => has(6, v.toFixed(1)));
    REF.estimate.forEach(v => has(6, v.toFixed(1)));
    REF.arrivals.peakT.forEach((v, i) => near(v - REF.estimate[i], [-0.9, 0.4, 0.1, -1.6][i], 0.051));
    expect(Math.floor(1790e3 / 10e3) + 1).toBe(180); expect(Math.floor(900e3 / 10e3) + 1).toBe(91);
    has(6, '**476**'); has(8, '**95**'); expect(Math.floor(476 / 5)).toBe(95); expect((200 * 200 * 4) / 1000).toBe(160);
    for (const s of ['0.0036', '−0.0610', '2,271']) has(8, s);
    for (const v of Object.values(REF.map)) has(8, v.toFixed(1));
    REF.grid.first.forEach(v => has(9, v.toFixed(1)));
  });
  it('shoaling numbers', () => {
    has(7, '−0.226'); has(7, '−0.244'); has(7, '−0.253'); has(7, '−0.111'); has(7, '−0.167'); has(7, '−0.204'); has(7, '−0.080'); has(7, '2,582');
    near(-0.2441, -0.244, 0.0005); expect(Math.round((300e3 + 100e3 + 150e3 - 40e3) / 500) + 1).toBe(1021);
  });
  it('limits paragraph: dispersion speed', () => { near(M.dispersionSpeed(20000, 4000), 163, 0.5); has(9, '163 m/s'); });
});

// One week, about ten hours. The page numbers main-path steps by position (guide 9 shows as page 8);
// Go further steps are called by name.
const MAIN = [1, 2, 3, 4, 5, 6, 7, 9];
const PAGE: Record<number, number> = Object.fromEntries(MAIN.map((g, i) => [g, i + 1]));
const EXTRA_NAME: Record<number, string> = { 8: 'shoaling', 10: 'full report' };
const COMMIT: Record<number, string> = Object.fromEntries(Array.from({ length: 10 }, (_, i) => i + 1).map(n => [n, PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `]));
const GD = GUIDES_V3.n4p1;
const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' ? undefined : v));
const mainText = (n: number) => strip(TASKS[n - 1]) + strip({ ...GD.steps[n - 1], tasks: undefined, lessons: undefined });

describe('n4p1: the one-week main path', () => {
  it('pages: guide 1 to 7 and 9 are pages 1 to 8', () => {
    expect(PAGE).toEqual({ 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 9: 8 });
  });
  it('guide steps 8 and 10 are extras; the rest are not', () => {
    GD.steps.forEach((st, i) => expect(!!st.extra, `step ${i + 1}`).toBe(!!EXTRA_NAME[i + 1]));
    expect(GD.steps.filter(s => !s.extra).length).toBe(8);
  });
  it('main path: 2 to 9 cards a step, 59 cards in all (about ten hours)', () => {
    const counts = MAIN.map(n => TASKS[n - 1].length);
    for (const c of counts) { expect(c).toBeGreaterThanOrEqual(2); expect(c).toBeLessThanOrEqual(9); }
    expect(counts).toEqual([8, 6, 6, 9, 6, 8, 8, 8]);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(59);
    expect(TASKS.flat().length - 59).toBe(6 + 4);
  });
  it('main-path cards: "What we want", 1 to 5 "How" ideas, a place, and every pattern explained', () => {
    const setup = /^(Save your work to Git|Paste |Make the folders|Set up the Python environment)/;
    for (const n of MAIN) for (const t of TASKS[n - 1]) {
      expect(t.task.length, t.task).toBeLessThanOrEqual(110);
      if (setup.test(t.task)) continue;
      expect(t.goal, t.task).toBeTruthy();
      expect(t.how?.length ?? 0, t.task).toBeGreaterThanOrEqual(1);
      expect(t.how!.length, t.task).toBeLessThanOrEqual(5);
      expect(t.where, t.task).toBeTruthy();
      expect(t.check ?? t.pattern, t.task).toBeTruthy();
      if (t.pattern) expect(!!t.names?.length || /^Pure /.test(t.patternNote ?? ''), `${t.task}: names, or a "Pure ..." note`).toBe(true);
    }
  });
  it('commit messages: "Step N" with the page number on the main path, "Go further, <name>" on extras', () => {
    TASKS.forEach((t, i) => expect(t[t.length - 1].pattern, `guide step ${i + 1}`).toContain(COMMIT[i + 1]));
  });
  it('every learner-visible "step N" is a page number (1 to 8); solver time steps and other projects do not count', () => {
    const SOLVER_STEPS = [83, 100]; // "at step 83" (CFL blow-up), "Step 100 times" and "after step 100" (time steps)
    for (const [i, st] of GD.steps.entries()) {
      const lessons = JSON.stringify(st.lessons ?? []).replace(/From Project \d+[^"]*?, step \d+/g, '');
      const text = strip(TASKS[i]) + strip({ ...st, tasks: undefined, lessons: undefined }) + lessons;
      for (const m of text.matchAll(/[Ss]teps? (\d+)/g)) {
        const k = Number(m[1]);
        if (SOLVER_STEPS.includes(k)) continue;
        expect(k, `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(8);
      }
    }
    // References that moved: the town names and NPZ are used by page 8 (guide step 9).
    has(0, 'Steps 7 and 8 use these exact names'); has(1, 'Step 8 needs one package, **NPZ**');
  });
  it('the main path never leans on an extra: no shoaling, Green, grid-study or Limits names', () => {
    for (const n of MAIN) expect(mainText(n), `step ${n}`).not.toMatch(/shoaling_run|Green|grid study|run_arrivals\((100|400)\)|Limits\*\*|figures\/shoaling/);
  });
  it('extras that repeat or build on main-path work say so first, and call main steps by page', () => {
    for (const n of [8, 10]) expect(TASKS[n - 1][0].goal, `step ${n}`).toMatch(/^You already have/);
    for (const n of [8, 10]) expect(GD.steps[n - 1].why, `step ${n}`).toContain('You already have');
    has(7, 'from step 6'); has(9, 'short README from step 8');
    // The headline table and the pictures moved to the main path (page 8); the full report no longer repeats them.
    expect(JSON.stringify(TASKS[9])).not.toContain('Write the README headline');
    expect(JSON.stringify(TASKS[9])).not.toContain('Add the pictures');
  });
  it('test counts on the main path: 2, then 9 in five sets, then 10 and 11; extras add no tests', () => {
    has(2, '| 2 2**'); has(3, '**9** passes in all (2 + 1 + 1 + 3 + 2)'); has(5, '**six** test sets, **10** passes'); has(5, '**seven** test sets, **11** passes');
    expect(2 + 1 + 1 + 3 + 2).toBe(9); expect(9 + 1).toBe(10); expect(10 + 1).toBe(11);
    expect(GD.steps[3].see).toContain('Five test sets');
    for (const n of [8, 10]) expect(strip(TASKS[n - 1])).not.toMatch(/test sets|\d+ passes/);
  });
  it('the finish (page 8): the film, the arrival map, then a short README with the headline numbers', () => {
    const last = TASKS[8];
    expect(last.map(t => t.task).slice(-4, -1)).toEqual([
      'In {{run_arrivals}}, keep the first arrival time of every sea cell.',
      'Draw the arrival-time map, with a line every 20 minutes.',
      'Write a short README: the arrival table first, then the evidence in one line each.',
    ]);
    const w = JSON.stringify(last.at(-2));
    for (const s of ['**100.7 / 115.5 / 115.1 / +0.4**', '**0.02 m**', '**10 km**', '**0.0** after 10,000 steps', '**1.60%**', '**1.90%**', 'figures/ocean.mp4', 'figures/arrival_map.png', 'figures/cfl.png', 'figures/dam_break.png']) expect(w, s).toContain(s);
    near(REF.arrivals.peakT[1] - REF.estimate[1], 0.4, 0.05); expect(REF.estimate[1].toFixed(1)).toBe('115.1');
    expect(REF.arrivals.first[1].toFixed(1)).toBe('100.7'); expect(REF.arrivals.peakT[1].toFixed(1)).toBe('115.5');
    for (const s of ['100.7', '115.5', '115.1']) expect(GD.steps[8].see).toContain(s);
    has(8, 'figures/ocean.mp4');
  });
});
