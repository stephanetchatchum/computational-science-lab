/**
 * Numbers in the n1p1 (Dodge the Debris) build task cards, src/content/v3/tasks/n1p1.ts.
 * Deterministic physics and numerics are recomputed here. Numbers that depend on NumPy's random generator
 * (catalogue pair counts, the warning table) or on a timing run come from the Python reference run and are
 * pinned in REF; the tests check the cards quote them and that the derived numbers are consistent.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n1p1';
import { GUIDES_V3 } from '../src/content/v3/index';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);
const stepText = (i: number) => JSON.stringify(TASKS[i]);
const has = (i: number, s: string) => expect(stepText(i), `step ${i + 1} should quote ${s}`).toContain(s);

type V = [number, number, number];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const norm = (a: V) => Math.hypot(a[0], a[1], a[2]);

const MU = 3.986004418e14, R_EARTH = 6.371e6, R_ST = 6.771e6;
const vc = (r: number) => Math.sqrt(MU / r);
const grav = (r: V): V => mul(r, -MU / norm(r) ** 3);

function run(kind: 'leapfrog' | 'euler' | 'kickdrift', dt: number, n: number) {
  let p: V = [R_ST, 0, 0], v: V = [0, vc(R_ST), 0], worst = 0;
  const first: V[] = [];
  for (let k = 0; k < n; k++) {
    if (kind === 'leapfrog') { v = add(v, mul(grav(p), 0.5 * dt)); p = add(p, mul(v, dt)); v = add(v, mul(grav(p), 0.5 * dt)); }
    else if (kind === 'euler') { const a = grav(p); p = add(p, mul(v, dt)); v = add(v, mul(a, dt)); }
    else { v = add(v, mul(grav(p), dt)); p = add(p, mul(v, dt)); }
    if (k === 0) first.push(p);
    worst = Math.max(worst, Math.abs(norm(p) - R_ST));
  }
  return { worst, last: p, first: first[0] };
}

function circPos(r0: V, v0: V, t: number): V {
  const r = norm(r0), v = norm(v0), ang = (v / r) * t;
  return add(mul(r0, Math.cos(ang)), mul(v0, Math.sin(ang) * r / v));
}

// The hand case of step 9.
const RA = 6.771e6, RB = 6.791e6, TH = 0.01;
const VA = vc(RA), VB = vc(RB);
const A0: [V, V] = [[RA, 0, 0], [0, VA, 0]];
const B0: [V, V] = [mul([Math.cos(TH), Math.sin(TH), 0], RB), mul([-Math.sin(TH), Math.cos(TH), 0], VB)];
const H = 0.01;
const sep = (t: number) => sub(circPos(B0[0], B0[1], t), circPos(A0[0], A0[1], t));
const D = (t: number) => norm(sep(t)) ** 2;
const g = (t: number) => (D(t + H) - D(t - H)) / (2 * H);

const BOLT_KG = 7.8 * (4 / 3) * Math.PI * 0.5 ** 3 / 1000, TNT = 4184;

/** From the Python reference run (numpy 2.5, scipy 1.18): make_catalogue as in the step 6 hint, seed 1. */
const REF = {
  testPairs: 25, ownBoxOnly: 5, faceBoxesOnly: 14, noOrder: 2050, boxes: 1995,
  catPairs: [1, 6, 129, 795], candidates: 174, warnings: 10,
  top: { obj: 5560, missM: 1210.55, tS: 18496.45, vrel: 13831.94, repeats: 5 },
  flashesPerFrame: 0.0927, flashesFirst100: 8,
  speedups: [71, 147, 173], slopes: [1.86, 1.04, 1.07], brute20k: 4.2528, grid20k: 0.1154, tree20k: 0.0105,
  stationScreen: [-0.5675, 0.0802, 0.895],
};

// One week, about ten hours. The page numbers main-path steps by position (guide 5, 6, 7, 9, 10, 11 show as 4 to 9);
// Go further steps are called by name.
const MAIN = [1, 2, 3, 5, 6, 7, 9, 10, 11];
const PAGE: Record<number, number> = Object.fromEntries(MAIN.map((g, i) => [g, i + 1]));
const EXTRA_NAME: Record<number, string> = { 4: 'step size', 8: 'timing study', 12: 'full write-up' };
const COMMIT: Record<number, string> = Object.fromEntries(Array.from({ length: 12 }, (_, i) => i + 1).map(n => [n, PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `]));
const G = GUIDES_V3.n1p1;
const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' ? undefined : v));

describe('n1p1: the one-week main path', () => {
  it('pages: guide 1, 2, 3, 5, 6, 7, 9, 10, 11 are pages 1 to 9', () => {
    expect(PAGE).toEqual({ 1: 1, 2: 2, 3: 3, 5: 4, 6: 5, 7: 6, 9: 7, 10: 8, 11: 9 });
  });
  it('guide steps 4, 8 and 12 are extras; the rest are not', () => {
    G.steps.forEach((st, i) => expect(!!st.extra, `step ${i + 1}`).toBe(!!EXTRA_NAME[i + 1]));
    expect(G.steps.filter(s => !s.extra).length).toBe(9);
  });
  it('main path: 2 to 9 cards a step, 69 cards in all (about ten hours, like Project 1\'s 75)', () => {
    const counts = MAIN.map(n => TASKS[n - 1].length);
    for (const c of counts) { expect(c).toBeGreaterThanOrEqual(2); expect(c).toBeLessThanOrEqual(9); }
    expect(counts).toEqual([8, 6, 7, 8, 9, 7, 9, 7, 8]);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(69);
    expect(TASKS.flat().length - 69).toBe(8 + 7 + 5);
  });
  it('commit messages: "Step N" with the page number on the main path, "Go further, <name>" on extras', () => {
    TASKS.forEach((t, i) => {
      expect(t[t.length - 1].task).toBe('Save your work to Git.');
      expect(t[t.length - 1].pattern, `guide step ${i + 1}`).toContain(COMMIT[i + 1]);
    });
  });
  it('every learner-visible "step N" is a page number (1 to 9); other projects\' steps and code do not count', () => {
    for (const [i, st] of G.steps.entries()) {
      const text = (strip(TASKS[i]) + strip({ ...st, tasks: undefined })).replace(/Project \d+, steps? \d+/g, '');
      for (const m of text.matchAll(/[Ss]teps? (\d+)/g)) expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(9);
      for (const m of text.matchAll(/step-(\d+) test/g)) expect(Number(m[1])).toBe(5);
    }
    // Project 1 references use Project 1's page numbers (it has 10 main steps).
    for (const st of G.steps) for (const m of strip(st.lessons).matchAll(/Project 1, step (\d+)/g)) expect(Number(m[1])).toBeLessThanOrEqual(10);
    // Specific references that moved: Newton's failure is used in step 7, the extra test was added in step 5.
    has(2, 'why step 7 brackets'); has(4, 'which step 5 needs'); has(6, 'your step-5 test');
    expect(G.steps[6].see).toContain('added in step 5');
  });
  it('the main path never leans on an extra: no step-size or timing names', () => {
    for (const n of MAIN) {
      const text = strip(TASKS[n - 1]) + strip({ ...G.steps[n - 1], tasks: undefined });
      expect(text, `step ${n}`).not.toMatch(/forward_diff|central_diff|step_size_study|timing_study|SIZES|RADIUS|stepsize\.png|timing\.png|polyfit|from step 4|step 12/);
    }
    // What the extras made before is now made on the main path: the README and the __main__ block of screen.py (page 8).
    expect(JSON.stringify(TASKS[9])).toContain('Start **README.md**');
    expect(JSON.stringify(TASKS[9])).toContain("add {{if __name__ == '__main__':}} and call {{warning_table()}}");
    expect(JSON.stringify(TASKS[9])).toContain('Import {{make_catalogue}} from **src.orbit**');
  });
  it('extras that repeat main-path work say so first', () => {
    for (const n of [4, 8, 12]) expect(TASKS[n - 1][0].goal, `step ${n}`).toMatch(/You already (have|use)/);
    expect(G.steps[3].why).toContain('from step 7');
    expect(G.steps[7].why).toContain('You already have');
  });
  it('test counts: 3, 5, 6, 8 then 10 passed on the main path; the extras add no tests', () => {
    has(2, '**3 passed**'); has(4, '**5 passed**'); has(5, '**6 passed**'); has(6, '**8 passed**'); has(8, '**10 passed**');
    expect(3 + 2).toBe(5); expect(5 + 1).toBe(6); expect(6 + 2).toBe(8); expect(8 + 2).toBe(10);
    expect(G.steps[8].see).toContain('**10 passed**'); expect(G.steps[6].see).toContain('**8 passed**');
    for (const n of [4, 8]) expect(strip(TASKS[n - 1]) + (G.steps[n - 1].see ?? '')).not.toMatch(/\d+ passed/);
  });
  it('the finish (page 9): the moving viewer and a short write-up with the headline warning', () => {
    const last = TASKS[10];
    expect(last.at(-2)!.task).toMatch(/write-up/);
    for (const s of ['**10**', '**5560**', '**1.211 km**', '**5.14 h**', '**13.83 km/s**', `**${REF.speedups[2]}**`, '**10 passed**', 'figures/viewer.png']) has(10, s);
    expect(REF.top.missM / 1e3).toBeCloseTo(1.211, 3); expect(REF.top.tS / 3600).toBeCloseTo(5.14, 2); expect(REF.top.vrel / 1e3).toBeCloseTo(13.83, 2);
    expect(REF.warnings).toBe(10);
    for (const s of ['5560', '1.211 km', '5.14 h', '13.83 km/s']) expect(G.steps[10].see).toContain(s);
    expect(G.steps[10].see).not.toMatch(/UNVERIFIED/);
    expect(G.steps[9].see).toContain('174 candidates and 10 warnings'); expect(G.steps[9].see).toContain('93.4 g');
  });
  it('page 7: the rate card teaches the central difference itself, and its bracket mistake', () => {
    const g0 = -4600091, Hs = 0.01, change = g0 * 2 * Hs;
    expect(change / 2 * Hs).toBeCloseTo(-460.0, 1);    // "/ 2 * H" without brackets
    has(8, '**About −460 instead of −4600091**'); has(8, '/ (2 * H)');
  });
});

describe('n1p1 tasks: structure', () => {
  it('one list per guide step, 12 steps', () => { expect(TASKS.length).toBe(GUIDES_V3.n1p1.steps.length); expect(TASKS.length).toBe(12); });
  it('every step ends with the Git save task', () => TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.')));
  it('names stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['shell_positions', 'build_viewer', 'make_catalogue', 'step_all', 'step_loop', 'best_time', 'brute_force_pairs', 'grid_pairs', 'kdtree_pairs', 'closest_approaches', 'circular_position', 'warning_table', 'timing_study']) expect(all).toContain(n);
    expect(all).not.toMatch(/scene\s*=\s*build/);
  });
  it('every card except pure setup says what we want and how, one idea at a time', () => {
    const setup = /^(Save your work to Git|Paste |Set up the project folder|Make the files)/;
    for (const t of TASKS.flat()) {
      if (setup.test(t.task)) continue;
      expect(t.goal, t.task).toBeTruthy();
      expect(t.how?.length ?? 0, t.task).toBeGreaterThanOrEqual(1);
      expect(t.how!.length, t.task).toBeLessThanOrEqual(5);
    }
  });
  it('task lines are one short sentence, and patterns with placeholders explain their names', () => {
    for (const t of TASKS.flat()) {
      expect(t.task.length, t.task).toBeLessThanOrEqual(110);
      expect(t.task, t.task).not.toMatch(/, and (then )?(add|make|start|keep|write)/);
    }
  });
});

describe('step 1: units and placing', () => {
  it('screen radii', () => {
    near((R_EARTH + 300e3) / R_EARTH, 1.047, 5e-4); near((R_EARTH + 1500e3) / R_EARTH, 1.235, 5e-4); near(R_ST / R_EARTH, 1.063, 5e-4);
    has(0, '1.047'); has(0, '1.235'); has(0, '1.063'); has(0, '6771000.0');
    near(Math.hypot(...REF.stationScreen), R_ST / R_EARTH, 1e-3);
  });
});

describe('steps 2 and 3: roots', () => {
  const f = (x: number) => x * x - 2, df = (x: number) => 2 * x;
  const newton = (x0: number, tol: number) => { let x = x0; for (let it = 1; it <= 50; it++) { const xn = x - f(x) / df(x); if (!isFinite(xn)) return { x: xn, it: -1 }; if (Math.abs(xn - x) < tol) return { x: xn, it }; x = xn; } return { x, it: 99 }; };
  it('paper values', () => { expect([f(0), f(2), f(1), f(1.5)]).toEqual([-2, 2, -1, 0.25]); expect([0 * 0 + 1, 2 * 2 + 1]).toEqual([1, 5]); });
  it('41 halvings', () => { let a = 0, b = 2, n = 0; while (b - a > 1e-12) { const m = (a + b) / 2; n++; if (f(a) * f(m) <= 0) b = m; else a = m; } expect(n).toBe(41); has(2, '**41**'); });
  it('Newton: 6 steps from 1, 11 from 100, divides by zero from 0', () => {
    const r = newton(1, 1e-12); expect(r.it).toBe(6); near(r.x, Math.SQRT2, 1e-15); has(2, '(1.414213562373095, 6)');
    expect(newton(100, 1e-12).it).toBe(11); has(2, '**11**');
    expect(df(0)).toBe(0);
  });
});

describe('step 4: step size', () => {
  const fd = (h: number) => (Math.sin(1 + h) - Math.sin(1)) / h, cd = (h: number) => (Math.sin(1 + h) - Math.sin(1 - h)) / (2 * h);
  const hs = Array.from({ length: 16 }, (_, k) => 10 ** -(k + 1));
  const ef = hs.map(h => Math.abs(fd(h) - Math.cos(1))), ec = hs.map(h => Math.abs(cd(h) - Math.cos(1)));
  it('h = 0.1 values', () => { near(fd(0.1), 0.4973637, 1e-7); near(cd(0.1), 0.5394022, 1e-7); near(ef[0], 0.0429, 5e-5); near(ec[0], 0.0009, 5e-6); has(3, '0.4973637'); has(3, '0.5394022'); });
  it('best h and its error', () => {
    const i = ef.indexOf(Math.min(...ef)), j = ec.indexOf(Math.min(...ec));
    expect(hs[i]).toBe(1e-8); expect(hs[j]).toBeCloseTo(1e-5, 20);
    near(ef[i], 2.97e-9, 0.01e-9); near(ec[j], 1.11e-11, 0.01e-11);
    has(3, '2.97e-09'); has(3, '1.11e-11');
  });
  it('the two wrong central formulas', () => {
    const d = Math.sin(1.1) - Math.sin(0.9);
    near(d / 0.1, 1.08, 0.005); near(d / 2 * 0.1, 0.0054, 0.00005); has(3, 'about 1.08'); has(3, 'about 0.0054');
  });
  it('h = 1e-16 loses everything', () => { expect(fd(1e-16)).toBe(0); near(ef[15], 0.540, 1e-3); has(3, '5.40e-01'); });
  it('theory', () => { const e = 2 ** -52; near(Math.sqrt(e), 1.49e-8, 0.005e-8); near(Math.cbrt(e), 6.06e-6, 0.005e-6); has(3, '1.49e-08'); has(3, '6.06e-06'); });
});

describe('step 1: explanations', () => {
  it('station marker size', () => { near(0.02 * 6371, 127, 0.5); has(0, '127 km'); has(0, '400000.0 True True'); });
});

describe('step 5: one object', () => {
  it('circular speed, period, gravity', () => {
    near(vc(R_ST), 7672.598, 1e-3); const T = 2 * Math.PI * R_ST / vc(R_ST); near(T, 5544.9, 0.05); near(T / 60, 92.4, 0.05);
    near(MU / R_ST ** 2, 8.694, 5e-4); has(4, '7672.598'); has(4, '5544.9'); has(4, '8.694');
  });
  it('one leapfrog step, and the drifts', () => {
    const lf = run('leapfrog', 1, 5400);
    near(lf.first[0], 6770995.65, 0.01); near(lf.first[1], 7672.60, 0.01); near(R_ST - lf.first[0], 4.35, 0.005);
    near(lf.worst, 4.35, 0.01); expect(lf.worst).toBeLessThan(1000);
    near(run('euler', 1, 5400).worst, 95271, 5); near(run('kickdrift', 1, 5400).worst, 3840, 5);
    has(4, '6770995.65'); has(4, '4.35'); has(4, '95271'); has(4, '3,800'); has(4, '(5401, 3)');
  });
});

describe('step 6: arrays', () => {
  it('gravity of two rows', () => { near(MU / 7.171e6 ** 2, 7.751, 5e-4); has(5, '-7.751'); has(5, '-8.694'); });
  it('timings quoted from the reference run', () => { for (const s of REF.speedups) has(5, `**${s}**`); has(5, '**6 passed**'); });
  it('default rtol on 7 million metres', () => { near(1e-5 * R_ST, 70, 3); has(5, '70 m'); });
});

describe('step 7: pairs', () => {
  it('pair counts from the reference run', () => {
    has(6, `**${REF.testPairs}**`); has(6, `**${REF.ownBoxOnly} pairs`); has(6, `**${REF.faceBoxesOnly} pairs`); has(6, `**${REF.noOrder} pairs`); has(6, `**${REF.boxes}**`);
    expect(REF.noOrder).toBe(2000 + 2 * REF.testPairs);
    expect(2000 * 1999 / 2).toBe(1999000); has(6, '1,999,000');
    has(6, '**8 passed**');
  });
});

describe('step 8: timing', () => {
  it('catalogue pair counts and slopes', () => { for (const n of REF.catPairs) has(7, `**${n}**`); for (const s of REF.slopes) has(7, `**${s}**`); has(7, '4.3 s'); });
  it('brute force at 50,000', () => { expect((50000 / 20000) ** 2).toBe(6.25); has(7, '6.25'); });
});

describe('step 9: closest approach', () => {
  it('hand case on paper', () => {
    const tHand = TH / (VA / RA - VB / RB);
    near(tHand, 1999.1, 0.05); near(VA - VB, 11.31, 0.005); near(RB - RA, 20000, 1e-6);
    has(8, '1999.1'); has(8, '20,000 m'); has(8, '11.31');
  });
  it('quarter lap and agreement with leapfrog', () => {
    const quarter = Math.PI / 2 / (VA / RA); near(quarter, 1386.2, 0.05);
    const q = circPos(A0[0], A0[1], quarter); near(q[0], 0, 1e-6); near(q[1], RA, 1e-6);
    near(norm(sub(circPos(A0[0], A0[1], 5400), run('leapfrog', 1, 5400).last)), 18.4, 0.05);
    has(8, '1386.2'); has(8, '18.4 m');
  });
  it('separation at t = 0', () => { const s0 = sep(0); near(s0[0], 19660, 1); near(s0[1], 67909, 1); has(8, '[19660, 67909, 0]'); });
  it('the bracket from sampling every 60 s', () => {
    const ts = Array.from({ length: Math.floor(4000 / 60) + 1 }, (_, k) => k * 60);
    const br = ts.slice(0, -1).filter((t, k) => g(t) < 0 && g(ts[k + 1]) >= 0);
    expect(br).toEqual([1980]); has(8, '**1980.0**'); has(8, '**2040.0**');
  });
  it('start distance and rate', () => { near(Math.sqrt(D(0)), 70697.6, 0.05); near(g(0), -4600091, 2); has(8, '70697.6'); has(8, '−4600091'); });
  it('the recipe finds the hand answer', () => {
    let lo = 0;
    while (!(g(lo) < 0 && g(lo + 60) >= 0)) lo += 60;
    let a = lo, b = lo + 60; while (b - a > 1) { const m = (a + b) / 2; if (g(a) * g(m) <= 0) b = m; else a = m; }
    let t = (a + b) / 2;
    for (let i = 0; i < 50; i++) { const dg = (g(t + H) - g(t - H)) / (2 * H); const tn = t - g(t) / dg; if (Math.abs(tn - t) < 1e-3) { t = tn; break; } t = tn; }
    near(t, TH / (VA / RA - VB / RB), 0.01); near(Math.sqrt(D(t)), 20000, 1);
    near(norm(mul(sub(sep(t + H), sep(t - H)), 1 / (2 * H))), 11.31, 0.005);
    has(8, '(20000.0, 1999.14, 11.31)'); has(8, '**10 passed**');
  });
});

describe('step 10: warnings', () => {
  it('bolt anchor', () => {
    near(BOLT_KG * 1000, 4.08, 0.005); near(0.5 * BOLT_KG * 1e8, 204203.5, 0.1); near(0.5 * BOLT_KG * 1e8 / TNT, 48.8, 0.05);
    expect(7 * 24 * 3600).toBe(604800); has(9, '4.08'); has(9, '204203.5'); has(9, '48.8');
  });
  it('top row of the table is consistent', () => {
    const e = 0.5 * BOLT_KG * REF.top.vrel ** 2;
    near(e / 1e3, 390.7, 0.05); near(e / TNT, 93.4, 0.05); near(REF.top.tS / 3600, 5.14, 0.005); near(REF.top.missM / 1e3, 1.211, 0.0005);
    near((REF.top.vrel / 1e4) ** 2, 1.91, 0.005); has(9, '1.383² ≈ 1.91'); expect(604800 / 60).toBe(10080); has(9, '10,080');
    for (const s of ['5560', '1.211 km', '5.14 h', '13.83 km/s', '390.7 kJ', '93.4 g', `**${REF.candidates}**`, `**${REF.warnings}**`, '**175 candidates**']) has(9, s);
  });
});

describe('step 11: viewer', () => {
  it('lap time on screen and flash rate', () => {
    const lap = 2 * Math.PI * R_ST / vc(R_ST);
    near(lap / (60 * 30), 3.08, 0.005); near(lap / (60 * 60), 1.54, 0.01); has(10, '3.08 s');
    near(1 / REF.flashesPerFrame, 11, 0.5); has(10, '**11**'); has(10, `(${REF.flashesFirst100} in the first 100`);
  });
});

describe('step 12: write-up', () => {
  it('speedups from the timing run', () => {
    near(REF.brute20k / REF.grid20k, 37, 0.5); near(REF.brute20k / REF.tree20k, 405, 1);
    has(11, '**37**'); has(11, '**405**'); has(11, '1.49e-8'); has(11, '6.06e-6'); has(11, '**10 passed**');
  });
});
