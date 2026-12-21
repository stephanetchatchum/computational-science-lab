/**
 * Numbers in the n4p3 (Clear the Air) build task cards, src/content/v3/tasks/n4p3.ts.
 * The 2D projection test (field, sweep counts) and every closed-form number are recomputed here with a TypeScript port of
 * the cards' scheme. Numbers from long C++ runs (Poiseuille, cavity, the 3D room, the five layouts) and from numpy's random
 * draws come from the C++ reference solver (g++ 13 -O2, the code in the last hints) and numpy 2.5, are pinned in REF,
 * and the tests check that the cards quote them; quantities derivable from REF (Wells-Riley risks, flows, sizes) are recomputed.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n4p3';
import { EXTRAS } from '../src/content/v3/extras/n4p3';
import { GUIDES_V3, PROJECTS_V3 } from '../src/content/v3/index';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);
const stepText = (i: number) => JSON.stringify(TASKS[i]);
const has = (i: number, s: string) => expect(stepText(i), `step ${i + 1} should quote ${s}`).toContain(s);

/* ---------- a port of the cards' 2D grid and pressure sweeps ---------- */
const AIR = 0, WALL = 1;
type G = { nx: number; ny: number; dx: number; u: Float64Array; v: Float64Array; p: Float64Array; type: Int8Array };
function makeGrid(nx: number, ny: number, dx: number): G {
  const g: G = { nx, ny, dx, u: new Float64Array((nx + 1) * ny), v: new Float64Array(nx * (ny + 1)), p: new Float64Array(nx * ny), type: new Int8Array(nx * ny) };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (i === 0 || i === nx - 1 || j === 0 || j === ny - 1) g.type[i + nx * j] = WALL;
  return g;
}
const idx = (g: G, i: number, j: number) => i + g.nx * j;
const iu = (g: G, i: number, j: number) => i + (g.nx + 1) * j;
const iv = (g: G, i: number, j: number) => i + g.nx * j;
const div = (g: G, i: number, j: number) => (g.u[iu(g, i + 1, j)] - g.u[iu(g, i, j)] + g.v[iv(g, i, j + 1)] - g.v[iv(g, i, j)]) / g.dx;
function maxDiv(g: G) { let m = 0; for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) if (g.type[idx(g, i, j)] === AIR) m = Math.max(m, Math.abs(div(g, i, j))); return m; }
function swirl(g: G) {
  const h = g.dx, mid = 0.5 * g.nx * h, air = (i: number, j: number) => g.type[idx(g, i, j)] === AIR;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
    if (i > 0 && air(i - 1, j) && air(i, j)) { const x = (i * h - mid) / mid, y = ((j + 0.5) * h - mid) / mid; g.u[iu(g, i, j)] = -0.4 * y + x * Math.exp(-3 * (x * x + y * y)); }
    if (j > 0 && air(i, j - 1) && air(i, j)) { const x = ((i + 0.5) * h - mid) / mid, y = (j * h - mid) / mid; g.v[iv(g, i, j)] = 0.4 * x + y * Math.exp(-3 * (x * x + y * y)); }
  }
}
/** The cards' project(): in place (omega = 1 is Gauss-Seidel) or, with jacobi = true, the lesson's new-array update. */
function project(g: G, tol: number, maxSweeps: number, omega: number, jacobi = false) {
  const { nx, ny } = g, h2 = g.dx * g.dx, d = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (g.type[idx(g, i, j)] === AIR) d[idx(g, i, j)] = div(g, i, j);
  const nb = (p: Float64Array, i: number, j: number): [number, number] => {
    let s = 0, n = 0;
    for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) if (g.type[idx(g, a, b)] === AIR) { s += p[idx(g, a, b)]; n++; }
    return [s, n];
  };
  let sweep = 0, worst = Infinity;
  while (sweep < maxSweeps) {
    sweep++;
    const src = jacobi ? g.p.slice() : g.p;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const c = idx(g, i, j); if (g.type[c] !== AIR) continue;
      const [s, n] = nb(src, i, j); if (n > 0) g.p[c] += omega * ((s - h2 * d[c]) / n - g.p[c]);
    }
    worst = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const c = idx(g, i, j); if (g.type[c] !== AIR) continue;
      const [s, n] = nb(g.p, i, j); worst = Math.max(worst, Math.abs(d[c] - (s - n * g.p[c]) / h2));
    }
    if (worst < tol) break;
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = idx(g, i, j); if (g.type[c] !== AIR) continue;
    if (g.type[idx(g, i - 1, j)] === AIR) g.u[iu(g, i, j)] -= (g.p[c] - g.p[idx(g, i - 1, j)]) / g.dx;
    if (g.type[idx(g, i, j - 1)] === AIR) g.v[iv(g, i, j)] -= (g.p[c] - g.p[idx(g, i, j - 1)]) / g.dx;
  }
  return { sweep, worst };
}
const sweepsFor = (omega: number, jacobi = false) => { const g = makeGrid(32, 32, 0.1); swirl(g); return { ...project(g, 1e-6, 20000, omega, jacobi), g }; };

/** From the C++ reference run (the code in the last hints) and numpy 2.5 (seed 1). */
const REF = {
  poiseuille: { first: 5354, err: 0.8695, peak: 0.148673, mean: 0.1 },
  cavity: { err32: 2.0845, at: '0.7344', rmse: 0.009425, low: -0.19374, err64: 1.0486 },
  room: { air: 17868, airSpacing: 17880, window: 15, door: 50, left: '0.098115', inRoom: '0.401885', before: '0.401563', leftFan: '0.170885' },
  test3d: { before: '5.0000', sweeps: 135, cons: '45.182660', consErr: '2.5e-01', fixed: '1.3e-15', step: 160 },
  unitDose: { window: [0.03041, 1.535e-4, 8.69e-5, 3.077e-5], closed3: 4.7e-6 },
  mc: { seats: ['**0.38%** (0.10 to 1.46)', '**0.21%** (0.06 to 0.83)', '**0.08%** (0.02 to 0.29)', '**0.22%** (0.06 to 0.86)'] },
  layouts: { avg: ['closed **0.06%**', 'window **0.22%**', 'spacing **0.23%**', 'cross **0.29%**', 'fan **0.36%**'], change: ['**−288%**', '**−303%**', '**−412%**', '**−534%**'] },
  render: { max: 0.1376, over1pct: 10406 },
};
const GHIA: [number, number][] = [[1.0, 1.0], [0.9766, 0.84123], [0.9688, 0.78871], [0.9609, 0.73722], [0.9531, 0.68717], [0.8516, 0.23151], [0.7344, 0.00332], [0.6172, -0.13641],
  [0.5, -0.20581], [0.4531, -0.2109], [0.2813, -0.15662], [0.1719, -0.1015], [0.1016, -0.06434], [0.0703, -0.04775], [0.0625, -0.04192], [0.0547, -0.03717], [0.0, 0.0]];

describe('n4p3 tasks: structure', () => {
  it('one list per guide step, 10 steps, each ending with the Git save', () => {
    expect(TASKS.length).toBe(GUIDES_V3.n4p3.steps.length); expect(TASKS.length).toBe(10);
    TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.'));
  });
  it('names stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['make_grid', 'idx', 'iu', 'iv', 'iw', 'divergence', 'max_divergence', 'neighbours', 'project', 'OMEGA', 'u_free', 'sample', 'velocity_at',
      'advect', 'diffuse', 'step', 'add_buoyancy', 'advect_scalar', 'diffuse_scalar', 'total', 'drain_outlets', 'rescale', 'poiseuille', 'cavity', 'room',
      'flow_in', 'flow_out', 'room_meshes', 'show_aerosol', 'tests/test_fluid.cpp', 'py/validate.py', 'py/risk.py', 'src/compare_fluent.py', 'make test']) expect(all).toContain(n);
  });
  it('honest test counts, step by step', () => {
    has(1, '2 passed, 1 failed'); has(2, '3 passed, 0 failed'); has(2, '4 passed, 0 failed'); has(2, '5 passed, 0 failed');
    has(4, '6 passed, 0 failed'); has(4, '7 passed, 0 failed'); has(5, '7 passed, 1 failed'); has(5, '8 passed, 0 failed');
  });
});

describe('step 1: the room', () => {
  it('volume, distances, geometry on 0.2 m cells', () => {
    expect(8 * 6 * 3).toBe(144); has(0, '**144.0**');
    near(Math.hypot(1.5, 0), 1.5, 1e-12); near(Math.hypot(5.0, 3.4), 6.05, 0.005); has(0, '**6.05 m**');
    near(6 - 1.2, 4.8, 1e-12); near(Math.hypot(8 - 1.5, 1.1 - 1.2), 6.5, 0.01); has(0, '**4.8 m**'); has(0, '**6.5 m**');
    for (const e of [1.2, 2.2, 5.2, 6.2, 0.6, 1.6, 1.8]) near(Math.round(e / 0.2) * 0.2, e, 1e-9);
  });
});

describe('steps 2 and 3: index, divergence, the pressure sweeps', () => {
  it('index and the one cell', () => {
    const g = makeGrid(4, 3, 0.1); expect(idx(g, 2, 1)).toBe(6);
    const h = makeGrid(3, 3, 0.1); h.u[iu(h, 1, 1)] = 0.2; h.u[iu(h, 2, 1)] = 0.5; h.v[iv(h, 1, 1)] = 0.1; h.v[iv(h, 1, 2)] = 0.1; near(div(h, 1, 1), 3, 1e-12);
    expect(3 + 10 * (2 + 8 * 1)).toBe(103);
  });
  it('the test field before projection', () => { const g = makeGrid(32, 32, 0.1); swirl(g); near(maxDiv(g), 3.4995, 5e-5); has(1, '3.4995'); has(1, '3.50e+00'); });
  it('in-place sweeps: 1630, and over-relaxed counts', () => {
    const r1 = sweepsFor(1.0); expect(r1.sweep).toBe(1630); expect(maxDiv(r1.g)).toBeLessThan(1e-6); has(2, 'after 1630 sweeps');
    const r19 = sweepsFor(1.9); expect(r19.sweep).toBe(162); expect(maxDiv(r19.g)).toBeLessThan(1e-6); has(2, '**after 162 sweeps**');
    for (const [w, n] of [[1.5, 651], [1.7, 377], [1.8, 242]] as const) { expect(sweepsFor(w).sweep).toBe(n); has(2, w === 1.5 ? '1.5}}: 651' : `${w}: ${n}`); }
  });
  it('plain Jacobi converges on the symmetric test field but stalls on a noisy one', () => {
    expect(sweepsFor(1.0, true).sweep).toBe(1235); has(2, '1235');
    const g = makeGrid(32, 32, 0.1); swirl(g);
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
    for (let j = 1; j < 31; j++) for (let i = 2; i < 31; i++) g.u[iu(g, i, j)] += 0.2 * rnd();
    const r = project(g, 1e-6, 4000, 1.0, true); expect(r.sweep).toBe(4000); expect(r.worst).toBeGreaterThan(1e-3);
  });
  it('diffusion number and buoyancy', () => { near(0.01 * 0.1 / 0.01, 0.1, 1e-12); near(9.81 * 3 / 293, 0.1, 0.0005); has(2, '**0.1**'); has(5, '**0.100 m/s²**'); });
});

describe('step 4: validation', () => {
  it('Poiseuille', () => {
    near(1.5 * 0.1, 0.15, 1e-12); expect(REF.poiseuille.err).toBeLessThan(2); near(100 * (0.15 - REF.poiseuille.peak) / 0.15, 0.885, 0.01);
    has(3, '**0.87%**'); has(3, '**0.1487 m/s**'); has(3, '**5354**'); expect(Math.round((4.0 / 0.05) + 1)).toBe(81); has(3, '{{i = 81}}');
  });
  it('cavity', () => {
    expect(GHIA.length).toBe(17); expect(REF.cavity.err32).toBeLessThan(5);
    has(3, '**2.08%**'); has(3, `**${REF.cavity.at}**`); has(3, '**0.0094**'); has(3, '**−0.194**'); has(3, '**1.05%**'); has(8, '**0.0094**');
    expect(1000 * 0.02).toBe(20);
  });
});

describe('steps 5 and 6: the room', () => {
  it('cells, areas, flows', () => {
    expect(40 * 30 * 15 - REF.room.air).toBe(132); has(4, '**17868**'); has(4, '**15**'); has(4, '**50**');
    near(15 * 0.04, 0.6, 1e-12); near(50 * 0.04, 2.0, 1e-12); near(0.6 * 0.25, 0.15, 1e-12); has(4, '**0.6 m²**'); has(4, '**2.0 m²**');
    near(0.15 * 3600 / 144, 3.75, 1e-12); near(4 * 0.06 * 3600 / 144, 6, 1e-12); has(4, '**3.75**'); has(4, '**6.0**');
    has(4, '**3D before: max divergence 5.0000**'); has(4, `**3D after ${REF.test3d.sweeps} sweeps**`);
  });
  it('conservation and the room books', () => {
    near(2 * 30, 60, 0); near(1 - 45.18266 / 60, 0.2470, 0.0005); has(5, REF.test3d.cons); has(5, REF.test3d.consErr); has(5, REF.test3d.fixed);
    near(0.5 - 0.098115, 0.401885, 1e-9); near(1800 / 3600, 0.5, 0); has(5, REF.room.left); has(5, REF.room.inRoom); has(5, REF.room.before);
    expect(1800 / 20).toBe(90); expect(42 * 32 * 17 * 8).toBe(182784); has(5, '**90**'); has(5, '**182784**');
    has(2, `**one step: ${REF.test3d.step} sweeps`);
  });
});

describe('steps 7 and 8: risk', () => {
  it('Wells-Riley from the pinned unit doses', () => {
    const [d2, d3, d4] = REF.unitDose.window.slice(1).map(x => 100 * (1 - Math.exp(-25 * x)));
    near(d2, 0.383, 0.001); near(d3, 0.217, 0.001); near(d4, 0.077, 0.001);
    has(6, '**0.383%**'); has(6, '**0.217%**'); has(6, '**0.077%**'); has(6, '**1.535e-04**'); has(6, '**0.0304**');
    REF.mc.seats.forEach(s => has(6, s));
  });
  it('layouts', () => {
    REF.layouts.avg.forEach(s => has(7, s)); REF.layouts.change.forEach(s => has(7, s));
    has(7, '**17880**'); has(7, '**0.30000**'); near(0.3 * 3600 / 144, 7.5, 1e-12); has(7, REF.room.leftFan); has(7, '**4.7e-06**');
  });
});

describe('steps 9 and 10', () => {
  it('Fluent sizes and the render', () => {
    expect(129 * 129).toBe(16641); has(8, '**16641**');
    expect(42 * 32 * 17).toBe(22848); has(9, '**22848**'); has(9, `**${REF.render.over1pct}**`); near(REF.render.max, 0.138, 0.001);
    const i = 8 + 42 * (7 + 32 * 7); expect([i % 42, Math.floor(i / 42) % 32, Math.floor(i / (42 * 32))]).toEqual([8, 7, 7]);
    near(1000 * 9.81 * 10e-6 ** 2 / (18 * 1.81e-5), 0.003, 0.0001);
  });
});

/* ------------------------------------------------------------------ the one-week main path */
// Main path: guide steps 1, 2, 3, 5, 6, 7, 8, 10, shown as pages 1 to 8.
// Guide step 4 is "Go further: validation" and guide step 9 "Go further: Fluent", both called by name.

const PAGE: Record<number, number> = { 1: 1, 2: 2, 3: 3, 5: 4, 6: 5, 7: 6, 8: 7, 10: 8 };
const EXTRA_NAME: Record<number, string> = { 4: 'validation', 9: 'Fluent' };
const MAIN = Object.keys(PAGE).map(Number);
const COMMIT = (n: number) => (PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `);
const steps = () => GUIDES_V3.n4p3.steps;
const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' || k === 'lessons' ? undefined : v));

describe('n4p3 is one week: the main path', () => {
  it('the guide marks guide steps 4 and 9 as Go further, and nothing else', () => {
    expect(Object.keys(EXTRAS).map(Number)).toEqual([4, 9]);
    steps().forEach((st, i) => expect(!!st.extra, `guide step ${i + 1}`).toBe(!!EXTRA_NAME[i + 1]));
    expect(steps().filter(st => !st.extra).length).toBe(8);
  });
  it('main steps have 2 to 9 cards, 51 in all, and page-numbered commits; the extras commit by name', () => {
    for (let n = 1; n <= 10; n++) {
      const t = TASKS[n - 1];
      expect(t.length, `step ${n}`).toBeGreaterThanOrEqual(2); expect(t.length, `step ${n}`).toBeLessThanOrEqual(9);
      expect(t[t.length - 1].task, `step ${n}`).toBe('Save your work to Git.');
      expect(t[t.length - 1].pattern, `step ${n}`).toContain(COMMIT(n));
    }
    const total = MAIN.reduce((a, n) => a + TASKS[n - 1].length, 0);
    expect(total).toBe(51); expect(7 + 8 + 7 + 8 + 7 + 4 + 5 + 5).toBe(51);
    expect(total).toBeGreaterThanOrEqual(50); expect(total).toBeLessThanOrEqual(75);
    expect(TASKS[9].at(-1)!.pattern).toContain('"Step 8: ');
    expect(TASKS[3].at(-1)!.pattern).toContain('"Go further, validation: ');
    expect(TASKS[8].at(-1)!.pattern).toContain('"Go further, Fluent: ');
  });
  it('the main path never leans on an extra: no poiseuille, cavity(), Ghia, Fluent or their numbers', () => {
    for (const n of MAIN) {
      // naming an extra ("Go further: Fluent") is allowed; leaning on what it builds is not
      const all = (strip(TASKS[n - 1]) + strip({ ...steps()[n - 1], tasks: undefined, extra: undefined }))
        .replace(/Go further[:,] (validation|Fluent)/g, 'Go further');
      expect(all, `guide step ${n}`).not.toMatch(/poiseuille|cavity\(|out\/cavity|GHIA|Ghia|Ansys|\bFluent\b|fluent_cavity|0\.87%|2\.08%|1\.05%|16641|figures\/cavity/);
    }
    // main.cpp, its main() and the Makefile's fluid target are made on the main path, in step 4 (guide step 5)
    const page4 = strip(TASKS[4]);
    expect(page4).toContain('int main(int argc, char** argv)');
    expect(page4).toContain('-o fluid src/main.cpp');
    // and no-slip is explained where diffuse() needs it, not left to the extra's lesson
    expect(strip(TASKS[2])).toContain('**no-slip**');
  });
  it('every learner-visible "step N" is a page number (1 to 8); the extras are called by name', () => {
    for (const [i, st] of steps().entries()) {
      for (const m of (strip(TASKS[i]) + strip({ ...st, tasks: undefined })).matchAll(/[Ss]teps? (\d+)/g)) {
        expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(8);
      }
    }
    // an extra that repeats main-path work says so in its first card, and the guide says so in its first line
    expect(TASKS[3][0].goal).toMatch(/^You already have \*\*src\/main\.cpp\*\*/);
    expect(TASKS[8][0].goal).toMatch(/^You already have/);
    expect(steps()[3].do[0]).toMatch(/^You already have/);
    expect(steps()[8].do[0]).toMatch(/Go further: validation/);
    for (const n of MAIN) expect(strip(TASKS[n - 1]), `guide step ${n}`).not.toMatch(/Go further step \d|Go further \d/);
  });
  it('test counts: all eight C++ tests are made on the main path, and the extras add none', () => {
    has(1, '2 passed, 1 failed'); has(2, '5 passed, 0 failed'); has(4, '7 passed, 0 failed'); has(5, '8 passed, 0 failed');
    expect(2 + 1 + 1 + 1 + 1 + 1 + 1).toBe(8);
    for (const n of [4, 9]) expect(strip(TASKS[n - 1]) + (steps()[n - 1].see ?? ''), `guide step ${n}`).not.toMatch(/\d passed/);
    // the regression check on page 4 quotes the 2D sweep counts instead of the extra's validation numbers
    has(4, 'the ones from step 3: **after 162 sweeps**');
  });
  it('the finish: page 8 ends on both aerosol pictures, then a short write-up', () => {
    const last = TASKS[9];
    expect(last.at(-3)!.task).toMatch(/Render the closed room/);
    expect(last.at(-2)!.task).toMatch(/README/);
    expect(last.filter(t => /README/.test(t.task)).length).toBe(1);
    has(9, 'figures/aerosol_closed.png'); has(9, '**4.7e-06**'); has(9, '**8.69e-05**');
    const readme = last.at(-2)!.check!;
    for (const s of ['step 7', '**1e-6**', '**8 passed**', '**0.15000**', '**3.75**', 'not a clinical risk assessment']) expect(readme).toContain(s);
    expect(readme).toMatch(/Go further: validation/);
  });
  it('the guide and the spec promise one week and mark the extra-only items', () => {
    const p = PROJECTS_V3.find(x => x.id === 'n4p3')!;
    expect(p.time).toBe('1 week, about 10 h'); expect(p.time).toMatch(/week/);
    for (const k of ['milestones', 'validation'] as const) {
      const list = p[k] as string[];
      expect(list.filter(x => /Poiseuille|cavity|Fluent/i.test(x)).every(x => x.startsWith('Go further')), k).toBe(true);
    }
    expect(p.concepts.physics.filter(x => /Reynolds/.test(x)).every(x => x.startsWith('Go further'))).toBe(true);
    expect(JSON.stringify(p.problem)).toMatch(/Go further \(optional\)/);
    expect(p.deliverableType).not.toMatch(/validated/);
    const done = GUIDES_V3.n4p3.done!;
    expect(done.at(-1)).toMatch(/^Go further/);
    expect(done.filter(x => /Poiseuille|benchmark|Fluent/.test(x)).every(x => x.startsWith('Go further'))).toBe(true);
    expect(done.some(x => x.includes('3.75 air changes per hour'))).toBe(true);
  });
});
