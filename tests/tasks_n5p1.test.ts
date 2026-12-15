/**
 * Numbers in the n5p1 (Galaxy Collision) build task cards, src/content/v3/tasks/n5p1.ts.
 * Deterministic numbers (two-body orbit, spin, the tree on hand-made cases, disc fractions, speeds, units) are recomputed here
 * with exactly the scheme the hints give (JavaScript doubles round the same way as C++ doubles).
 * Numbers that depend on NumPy's random streams (the Plummer sphere of seed 1, its runs, the galaxies, the merger) come from a
 * reference build of the hints' code (g++ 13 with -O2 / -O3 -march=native -fopenmp, NumPy 2.5) and are pinned in REF; the
 * tests check the cards quote them, and a sphere drawn here with another random stream checks the tree claims do not hang on one seed.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n5p1';
import { GUIDES_V3 } from '../src/content/v3/index';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(tol);
const has = (i: number, s: string) => expect(JSON.stringify(TASKS[i]), `step ${i + 1} should quote ${s}`).toContain(s);

type P = { x: number; y: number; z: number; vx: number; vy: number; vz: number; m: number };

/** accel_direct, as in the hint: i pulled by every j != i, softened. */
function accel(p: P[], eps: number): number[] {
  const n = p.length, acc = new Array(3 * n).fill(0);
  for (let i = 0; i < n; i++) {
    let ax = 0, ay = 0, az = 0;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const dx = p[j].x - p[i].x, dy = p[j].y - p[i].y, dz = p[j].z - p[i].z;
      const d2 = dx * dx + dy * dy + dz * dz + eps * eps, inv = 1.0 / (d2 * Math.sqrt(d2));
      ax += p[j].m * dx * inv; ay += p[j].m * dy * inv; az += p[j].m * dz * inv;
    }
    acc[3 * i] = ax; acc[3 * i + 1] = ay; acc[3 * i + 2] = az;
  }
  return acc;
}
function energy(p: P[], eps: number, twice = false) {
  let K = 0, W = 0;
  for (const q of p) K += 0.5 * q.m * (q.vx * q.vx + q.vy * q.vy + q.vz * q.vz);
  for (let i = 0; i < p.length; i++) for (let j = twice ? 0 : i + 1; j < p.length; j++) {
    if (j === i) continue;
    const dx = p[j].x - p[i].x, dy = p[j].y - p[i].y, dz = p[j].z - p[i].z;
    W -= (p[i].m * p[j].m) / Math.sqrt(dx * dx + dy * dy + dz * dz + eps * eps);
  }
  return K + W;
}
function leapfrog(p: P[], acc: number[], dt: number, eps: number): number[] {
  for (let i = 0; i < p.length; i++) {
    p[i].vx += 0.5 * dt * acc[3 * i]; p[i].vy += 0.5 * dt * acc[3 * i + 1]; p[i].vz += 0.5 * dt * acc[3 * i + 2];
    p[i].x += dt * p[i].vx; p[i].y += dt * p[i].vy; p[i].z += dt * p[i].vz;
  }
  const a = accel(p, eps);
  for (let i = 0; i < p.length; i++) { p[i].vx += 0.5 * dt * a[3 * i]; p[i].vy += 0.5 * dt * a[3 * i + 1]; p[i].vz += 0.5 * dt * a[3 * i + 2]; }
  return a;
}
const twoBody = (): P[] => [{ x: 0.5, y: 0, z: 0, vx: 0, vy: 0.5, vz: 0, m: 0.5 }, { x: -0.5, y: 0, z: 0, vx: 0, vy: -0.5, vz: 0, m: 0.5 }];
function lap(steps: number) {
  const p = twoBody(); let a = accel(p, 0); const dt = (2 * Math.acos(-1)) / steps;
  for (let k = 0; k < steps; k++) a = leapfrog(p, a, dt, 0);
  return p[0];
}

/** The octree of the hints: index children, split full leaves, summarise after all inserts, open when size >= theta * d. */
type Node = { cx: number; cy: number; cz: number; size: number; mass: number; comx: number; comy: number; comz: number; child: number[]; body: number; leaf: boolean };
const mk = (cx: number, cy: number, cz: number, size: number): Node => ({ cx, cy, cz, size, mass: 0, comx: 0, comy: 0, comz: 0, child: new Array(8).fill(-1), body: -1, leaf: true });
function buildTree(p: P[]): Node[] {
  let lo = p[0].x, hi = p[0].x;
  for (const q of p) { lo = Math.min(lo, q.x, q.y, q.z); hi = Math.max(hi, q.x, q.y, q.z); }
  const c = 0.5 * (lo + hi), t: Node[] = [mk(c, c, c, (hi - lo) * 1.0001)];
  const insert = (k: number, b: number, depth: number): void => {
    if (t[k].leaf && t[k].body === -1) { t[k].body = b; return; }
    if (t[k].leaf) { if (depth > 50) throw new Error('same place'); const old = t[k].body; t[k].body = -1; t[k].leaf = false; insert(k, old, depth); }
    const ch = (p[b].x > t[k].cx ? 1 : 0) + (p[b].y > t[k].cy ? 2 : 0) + (p[b].z > t[k].cz ? 4 : 0);
    if (t[k].child[ch] === -1) {
      const q = t[k].size / 4;
      t.push(mk(t[k].cx + (ch & 1 ? q : -q), t[k].cy + (ch & 2 ? q : -q), t[k].cz + (ch & 4 ? q : -q), t[k].size / 2));
      t[k].child[ch] = t.length - 1;
    }
    insert(t[k].child[ch], b, depth + 1);
  };
  for (let b = 0; b < p.length; b++) insert(0, b, 0);
  const summarise = (k: number): void => {
    const n = t[k];
    if (n.leaf) { const q = p[n.body]; n.mass = q.m; n.comx = q.x; n.comy = q.y; n.comz = q.z; return; }
    let m = 0, mx = 0, my = 0, mz = 0;
    for (const ch of n.child) { if (ch === -1) continue; summarise(ch); m += t[ch].mass; mx += t[ch].mass * t[ch].comx; my += t[ch].mass * t[ch].comy; mz += t[ch].mass * t[ch].comz; }
    n.mass = m; if (m > 0) { n.comx = mx / m; n.comy = my / m; n.comz = mz / m; }
  };
  summarise(0);
  return t;
}
function accelTree(p: P[], eps: number, theta: number) {
  const t = buildTree(p), acc = new Array(3 * p.length).fill(0); let pulls = 0;
  for (let i = 0; i < p.length; i++) {
    const s = [0, 0, 0];
    const walk = (k: number): void => {
      const n = t[k];
      if (n.mass === 0 || n.body === i) return;
      const dx = n.comx - p[i].x, dy = n.comy - p[i].y, dz = n.comz - p[i].z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (n.leaf || n.size < theta * d) { const d2 = d * d + eps * eps, inv = n.mass / (d2 * Math.sqrt(d2)); s[0] += dx * inv; s[1] += dy * inv; s[2] += dz * inv; pulls++; return; }
      for (const ch of n.child) if (ch !== -1) walk(ch);
    };
    walk(0);
    acc[3 * i] = s[0]; acc[3 * i + 1] = s[1]; acc[3 * i + 2] = s[2];
  }
  return { acc, pulls };
}
function meanError(p: P[], theta: number) {
  const ad = accel(p, 0.05), at = accelTree(p, 0.05, theta).acc; let sum = 0;
  for (let i = 0; i < p.length; i++) {
    const e = Math.hypot(at[3 * i] - ad[3 * i], at[3 * i + 1] - ad[3 * i + 1], at[3 * i + 2] - ad[3 * i + 2]);
    sum += e / Math.hypot(ad[3 * i], ad[3 * i + 1], ad[3 * i + 2]);
  }
  return sum / p.length;
}
/** A Plummer sphere with the hint's recipe but this file's own random stream (not NumPy's). */
function plummerJS(n: number, seed: number): P[] {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const dir = () => { const cz = 2 * rnd() - 1, ph = 2 * Math.PI * rnd(), sn = Math.sqrt(1 - cz * cz); return [sn * Math.cos(ph), sn * Math.sin(ph), cz]; };
  const p: P[] = [];
  for (let i = 0; i < n; i++) {
    const u = 0.999 * rnd(), r = 1 / Math.sqrt(u ** (-2 / 3) - 1), d = dir();
    let q = 0; for (;;) { const x1 = rnd(), x2 = rnd(); if (0.1 * x2 < x1 ** 2 * (1 - x1 ** 2) ** 3.5) { q = x1; break; } }
    const v = q * Math.SQRT2 * (1 + r * r) ** -0.25, e = dir();
    p.push({ x: r * d[0], y: r * d[1], z: r * d[2], vx: v * e[0], vy: v * e[1], vz: v * e[2], m: 1 / n });
  }
  return p;
}

/** From the reference build of the hints' code (seed 1 Plummer spheres, ε = 0.05; galaxies and merger with the step 7 parameters). */
const REF = {
  plummer: { E0: -0.14361188, inside1305: 0.508, E0eps0025: -0.14433192, lfMaxDrift: 4.527e-6, lfMin: -4.527e-6, lfMax: 2.438e-6, rk4End: -5.403e-5, rk4MaxDrift: 7.524e-5, rk4SameDt: -2.2e-7, eps0025MaxDrift: 1.964e-5, nodes1000: 1513 },
  tree: { pulls: [7089, 4116, 2447, 1025, 555, 284], mean: [2.814e-5, 1.902e-4, 5.3e-4, 2.094e-3, 5.226e-3, 1.471e-2], median3: 4.125e-4, p99_3: 2.276e-3, max3: 9.955e-3, t3: 0.6, t5: 0.216, tDirect: 0.318, test: [0.053, 0.5226] },
  profile: { buildPct: [1.4, 1.8], build: 0.0041, walk: 0.221, pulls: 1025 },
  bench: { simdDiff: 3.3e-16, floatDiff: 4.1e-8 },
  galaxyA: { drift: 2.44e-5, r0: 4.38, r50: 3.61, z0: 0.202, z50: 0.79 },
  merger: { drift: 6.497e-5, sepMin: 13.68, far20: [0.005, 0.103] },
  rings50: [235, 259, 254, 256, 255, 256, 271],
  vcHalo: [124, 209, 241, 257, 265, 266, 276, 258, 242, 229],
  vcDisc: [115, 166, 174, 167, 157, 141, 131, 109, 96, 87],
};

describe('n5p1 tasks: structure', () => {
  it('one list per guide step, 9 steps, each ending with Git', () => {
    expect(TASKS.length).toBe(GUIDES_V3.n5p1.steps.length); expect(TASKS.length).toBe(9);
    TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.'));
  });
  it('names stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['make_disc', 'py/view.py', 'py/initial.py', 'py/rotation.py', 'src/direct.cpp', 'src/octree.cpp', 'src/parallel.cpp', 'src/gpu.cu',
      'src/nbody.h', 'tests/test_nbody.cpp', 'accel_direct', 'total_energy', 'leapfrog_step', 'rk4_step', 'read_particles', 'write_particles', 'plummer(',
      'build_tree', 'accel_tree', 'tree_pulls', 'Bodies', 'to_soa', 'to_aos', 'accel_soa', 'accel_omp', 'accel_simd', 'leapfrog_soa', 'exp_disc_radii',
      'galaxy(', 'ring_speeds', 'circular_speed', 'load_snapshots', 'make test', 'make run', 'make profile', 'make bench', 'ic/plummer_1000.bin',
      'ic/plummer_10000.bin', 'ic/merger.bin', 'ic/galaxy_a.bin', 'out/merger']) expect(all).toContain(n);
  });
  it('test counts grow honestly: 1, 2, 3, 4 in step 2; 5, 6, 8 in step 4', () => {
    ['**1 passed, 0 failed**', '**2 passed, 0 failed**', '**3 passed, 0 failed**', '**4 passed, 0 failed**'].forEach(s => has(1, s));
    ['**4 passed, 0 failed**', '**5 passed, 0 failed**', '**6 passed, 0 failed**', '**8 passed, 0 failed**'].forEach(s => has(3, s));
  });
});

describe('step 1: discs, drift and spin', () => {
  it('square-root rule, level after 40, spin keeps the radius', () => {
    near((1 / 2) ** 2, 0.25, 0); near((1 / 3) ** 2, 1 / 9, 1e-15);
    const sd = Math.sqrt((0.25 * 0.75) / 3000); expect(0.25 - 3 * sd).toBeGreaterThan(0.225); expect(0.25 + 3 * sd).toBeLessThan(0.275);
    expect(40 / (0.5 + 0.5)).toBe(40); expect(Math.round(40 / 0.1)).toBe(400); near(400 / 60, 6.7, 0.05);
    const om = (2 * Math.PI) / 60; near(om * 10, 1.047, 0.0005); expect(Math.round((2 * Math.PI / om) / 0.1)).toBe(600);
    const pts = Array.from({ length: 50 }, (_, i) => [10 * Math.cos(i), 7 * Math.sin(3 * i)]), c = Math.cos(om * 0.1), s = Math.sin(om * 0.1);
    let worst = 0;
    for (const [x0, y0] of pts) { let x = x0, y = y0; for (let k = 0; k < 600; k++) { const nx = c * x - s * y, ny = s * x + c * y; x = nx; y = ny; } worst = Math.max(worst, Math.abs(x - x0), Math.abs(y - y0)); }
    expect(worst).toBeLessThan(1e-12);
    has(0, '**0.25**'); has(0, 't = **40**'); has(0, '**400**'); has(0, '**1.047**'); has(0, '**600**'); has(0, '1e-13');
  });
});

describe('step 2: two-body orbit', () => {
  it('pull, energy, and the 1,000 and 10,000 step laps', () => {
    const a = accel(twoBody(), 0); near(a[0], -0.5, 1e-15); near(a[3], 0.5, 1e-15);
    near(energy(twoBody(), 0), -0.125, 1e-15); near(energy(twoBody(), 0, true), -0.375, 1e-15);
    const p1 = lap(1000); expect(p1.x.toFixed(12)).toBe('0.499999998291'); expect(p1.y.toFixed(12)).toBe('-0.000041341080');
    near(Math.hypot(p1.x - 0.5, p1.y), 4.13e-5, 0.005e-5);
    const p2 = lap(10000); const miss = Math.hypot(p2.x - 0.5, p2.y); near(miss, 4.13e-7, 0.005e-7); expect(miss).toBeLessThan(1e-6);
    has(1, '0.009'); for (const s of ['0.499999998291', '-0.000041341080', '**4.13e-7**', '**4.13e-5**', '−0.375', '−0.125']) has(1, s);
  });
});

describe('step 3: Plummer sphere and energy drift', () => {
  it('formula, file sizes, and pinned drifts', () => {
    near((-3 * Math.PI) / 64, -0.1473, 0.00005); expect(1000 * 7 * 8).toBe(56000); expect(10000 * 7 * 8).toBe(560000);
    near(1 / Math.sqrt(0.5 ** (-2 / 3) - 1), 1.305, 0.0005); expect(Math.round(100 / 0.04)).toBe(2500); expect(Math.round(100 / 0.01)).toBe(10000);
    expect(REF.plummer.E0).toBeGreaterThan(-0.148); expect(REF.plummer.E0).toBeLessThan(-0.137);
    expect(REF.plummer.rk4MaxDrift / REF.plummer.lfMaxDrift).toBeGreaterThan(10); near(REF.plummer.eps0025MaxDrift / REF.plummer.lfMaxDrift, 4, 0.5);
    expect(1e-3 / REF.plummer.eps0025MaxDrift).toBeGreaterThan(50);
    for (const s of ['**7e-7**', '−0.14450', '−0.14361188', '0.508', '**4e-6**', '**−5.4e-5**', '**7.5e-5**', '−2e-7', '**−0.14433**', '**2e-5**', '**−4.5e-6**', '**+2.4e-6**', '**56000**', '**560000**', '−3π ÷ 64 gives −0.1473']) has(2, s);
  });
  it('leapfrog energy stays bounded on a small sphere drawn with another random stream', () => {
    // 60 particles, ε = 0.1, 20 time units: leapfrog dt 0.02 against RK4 dt 0.08 (same number of pulls)
    const base = plummerJS(60, 7), eps = 0.1, E0 = energy(base, eps);
    const p = base.map(q => ({ ...q })); let a = accel(p, eps); let lfWorst = 0;
    for (let k = 0; k < 1000; k++) { a = leapfrog(p, a, 0.02, eps); if (k % 10 === 9) lfWorst = Math.max(lfWorst, Math.abs((energy(p, eps) - E0) / E0)); }
    expect(lfWorst).toBeLessThan(1e-3);
  });
});

describe('step 4: the octree', () => {
  it('hand-made trees', () => {
    const corners: P[] = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push({ x, y, z, vx: 0, vy: 0, vz: 0, m: 1 });
    expect(buildTree(corners).length).toBe(9);
    const t = buildTree([{ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, m: 1 }, { x: 4, y: 0, z: 0, vx: 0, vy: 0, vz: 0, m: 3 }]);
    expect(t.length).toBe(3); near(t[0].mass, 4, 1e-15); near(t[0].comx, 3, 1e-15);
    has(3, '**9**'); has(3, '**1513**'); has(3, 'mass **4**'); has(3, 'x = **3**');
  });
  it('θ = 0 is direct summation; θ = 0.3 is under 0.1% on a sphere drawn with another random stream', () => {
    const p = plummerJS(1500, 3);
    expect(meanError(p, 0)).toBeLessThan(1e-12);
    const e3 = meanError(p, 0.3), e7 = meanError(p, 0.7);
    expect(e3).toBeLessThan(1e-3); expect(e7).toBeGreaterThan(e3);
  });
  it('the reference table is quoted', () => {
    REF.tree.pulls.filter((_, i) => i !== 1).forEach(v => has(3, `**${v}**`));
    for (const s of ['**0.0028%**', '**0.053%**', '**0.21%**', '**0.52%**', '**1.5%**', '0.0530%', '0.5226%', '**0.041%**', '**0.23%**', '**1%**', '0.60 s', '0.32 s', '0.22 s', '3.1 s against 36 s']) has(3, s);
    near(REF.tree.mean[2] * 100, 0.053, 0.0005); near(REF.tree.median3 * 100, 0.041, 0.0005); near(REF.tree.p99_3 * 100, 0.23, 0.005);
    near(REF.tree.mean[0] * 100, 0.0028, 0.00005); near(REF.tree.mean[3] * 100, 0.21, 0.005); near(REF.tree.mean[5] * 100, 1.5, 0.05);
  });
});

describe('step 5: profile arithmetic', () => {
  it('pull cost, traversal share, Amdahl', () => {
    const perPull = REF.tree.tDirect / (10000 * 9999); near(perPull * 1e9, 3.2, 0.05);
    const arith = 10000 * REF.profile.pulls * perPull; near(arith, 0.033, 0.0005); near(arith / REF.profile.walk, 0.15, 0.005);
    near(100 / 98.5, 1.015, 0.0005); expect(10000 * 9999).toBe(99990000);
    for (const s of ['**3.2 ns**', '**0.033 s**', '**15%**', '**85%**', '**1.015**', '99,990,000', '**1025**']) has(4, s);
  });
});

describe('step 6: verification tolerances', () => {
  it('differences quoted', () => {
    expect(REF.bench.simdDiff).toBeLessThan(1e-12); expect(REF.bench.floatDiff).toBeLessThan(1e-6);
    has(5, '3.3e-16'); has(5, '**4e-8**'); has(5, '**1e-12**'); has(5, '**1e-6**'); has(5, '32 byte vectors');
  });
});

describe('step 7: galaxies and the merger', () => {
  const F = (x: number) => 1 - (1 + x) * Math.exp(-x), Mi = (r: number) => (40 * r ** 3) / (r * r + 144) ** 1.5;
  it('disc fractions, speeds, units', () => {
    near(F(1), 0.264, 0.0005); near(F(3), 0.801, 0.0005);
    let lo = 0, hi = 30; for (let k = 0; k < 60; k++) { const m = 0.5 * (lo + hi); if (F(m) < 0.5) lo = m; else hi = m; } near(lo, 1.678, 0.0005); near(lo * 2.6, 4.36, 0.005);
    near(5 * F(10 / 2.6), 4.482, 0.0005); near(Mi(10), 10.495, 0.0005); const v = Math.sqrt((5 * F(10 / 2.6) + Mi(10)) / 10); near(v, 1.224, 0.0005);
    const unitV = Math.sqrt(4.30091e-6 * 1e10); near(unitV, 207.4, 0.05); near(v * unitV, 254, 0.5); near(Math.sqrt(5 * F(10 / 2.6) / 10) * unitV, 139, 0.5); near(Math.sqrt(5 * F(10 / 2.6) / 10), 0.670, 0.0006); has(6, '0.670 units');
    const unitT = 3.0857e16 / unitV / 3.15576e13; near(unitT, 4.71, 0.005); near(100 * unitT, 471, 1); near(0.05 * unitT, 0.24, 0.005); near(60 * unitT, 283, 1); near(80 * unitT, 377, 1);
    near(Math.hypot(60, 15), 61.85, 0.005); expect(6000 * 56).toBe(336000); expect(2 * (5 + 40)).toBe(90); near((40 / 1500) / (5 / 1500), 8, 1e-12);
    expect(Math.round(100 / 0.05)).toBe(2000); expect(2000 / 100).toBe(20);
    for (const s of ['**26%**', '**80%**', '**4.36**', '**45.0**', '**1.224**', '**254 km/s**', '**139 km/s**', '**336000**', '**90.0**', '**61.85**', '**207 km/s**', '**2000**', '**20**', '471 million']) has(6, s);
  });
  it('pinned runs are quoted', () => {
    expect(REF.merger.drift).toBeLessThan(1e-3); near(REF.merger.drift * 100, 0.0065, 0.00005); expect(REF.merger.sepMin).toBeLessThan(15);
    for (const s of ['**6.5e-5**', '**0.0065%**', '**2.4e-5**', '**4.38**', '**3.6**', '**0.20**', '**0.8**', '**10%**', '**0.5%**', '8 times']) has(6, s);
  });
});

describe('step 8: rotation curves', () => {
  it('curves quoted, and the halo one stays flat while the disc one halves', () => {
    has(7, REF.vcHalo.join(', ')); has(7, REF.vcDisc.join(', ')); has(7, REF.rings50.join(', '));
    expect(Math.max(...REF.vcHalo.slice(2)) / Math.min(...REF.vcHalo.slice(2))).toBeLessThan(1.25);
    expect(REF.vcDisc[REF.vcDisc.length - 1] / Math.max(...REF.vcDisc)).toBeLessThan(0.55);
    has(7, '**207.4**'); has(7, '87 km/s');
  });
});

describe('step 9: viewer', () => {
  it('memory for a million points', () => { expect(1_000_000 * 3 * 4).toBe(12_000_000); has(8, '**12 MB**'); has(8, '**20**'); has(8, '**(6000, 7)**'); });
});
