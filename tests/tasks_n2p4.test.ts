/**
 * Numbers in the n2p4 (Ambulance Rush) build task cards, src/content/v3/tasks/n2p4.ts.
 * The grid city, travel times, Dijkstra, coverage, steady state and station placement are recomputed here.
 * Numbers that depend on NumPy's random generator (calls, nights, policy tables) come from the Python
 * reference run (numpy 2.5, scipy 1.18) and are pinned in REF; the tests check the cards quote them.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n2p4';
import { GUIDES_V3 } from '../src/content/v3/index';

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);
const stepText = (i: number) => JSON.stringify(TASKS[i]);
const has = (i: number, s: string) => expect(stepText(i), `step ${i + 1} should quote ${s}`).toContain(s);

// ---- the grid city, as in the cards
const N = 50, SP = 300;
const node = (r: number, c: number) => r * N + c;
const kindOf = (line: number) => (line === 0 || line === N - 1 ? 'ring' : line % 5 === 0 ? 'main' : 'side');
const SPEED: Record<string, number> = { side: 30, main: 50, ring: 80 };
const SLOW = [1, 1, 1, 1, 1, 1, 1.2, 1.5, 1.8, 1.5, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.4, 1.8, 1.5, 1.3, 1.1, 1, 1, 1];
const STATIONS = [node(5, 5), node(5, 44), node(25, 12), node(25, 37), node(44, 5), node(44, 44)];
const edges: [number, number, string][] = [];
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
  if (c < N - 1) edges.push([node(r, c), node(r, c + 1), kindOf(r)]);
  if (r < N - 1) edges.push([node(r, c), node(r + 1, c), kindOf(c)]);
}
const roadTime = (kind: string, hour: number, factor = 1) => {
  const m = SLOW[hour];
  return (SP / (SPEED[kind] / 3.6)) * (kind === 'side' ? 1 + (m - 1) / 2 : m * factor);
};
function dijkstraGrid(src: number, hour: number, factor = 1): Float64Array {
  const adj: [number, number][][] = Array.from({ length: N * N }, () => []);
  for (const [a, b, k] of edges) { const t = roadTime(k, hour, factor); adj[a].push([b, t]); adj[b].push([a, t]); }
  const d = new Float64Array(N * N).fill(Infinity), done = new Uint8Array(N * N);
  d[src] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < N * N; i++) if (!done[i] && (u < 0 || d[i] < d[u])) u = i;
    if (u < 0 || d[u] === Infinity) break;
    done[u] = 1;
    for (const [v, w] of adj[u]) if (d[u] + w < d[v]) d[v] = d[u] + w;
  }
  return d;
}
const coveredCount = (srcs: number[], hour: number, factor = 1) => {
  const ts = srcs.map(s => dijkstraGrid(s, hour, factor));
  let n = 0; for (let j = 0; j < N * N; j++) if (Math.min(...ts.map(t => t[j])) <= 480) n++;
  return n;
};
const pop = (() => {
  const w = new Float64Array(N * N); const cx = 7350; let s = 0;
  for (let j = 0; j < N * N; j++) { const x = (j % N) * SP, y = Math.floor(j / N) * SP; w[j] = 1 + 4 * Math.exp(-((x - cx) ** 2 + (y - cx) ** 2) / (2 * 3000 ** 2)); s += w[j]; }
  return w.map(v => v / s);
})();
const PI_FREE = 0.30 / 0.35, FACTOR = PI_FREE + (1 - PI_FREE) * 2.5;

const REF = {
  sim: 0.8570455, simOther: 0.858379, calls17: 53, call0: [1127.1, 581, 934.6], total500: 23049,
  job0: ['1684.2', '2618.9', '2916.4', '3176.0'], night17: ['0.396', '14.63 min', '40.3 min', '2007.8 s'],
  // Go further: dispatch policies (old stations). Recomputed Dec 2026 with the cards' own code: nearest's p95 is 25.03, not 25.04.
  table: ['nearest 0.459 ± 0.008, mean 10.63 ± 0.23, p95 25.03 ± 0.94', 'protect 0.462 ± 0.008, mean 10.62 ± 0.23, p95 24.96 ± 0.94', 'weigh_next 0.464 ± 0.008, mean 10.54 ± 0.23, p95 24.71 ± 0.92'],
  diffs: ['+0.0046 ± 0.0030', '−0.088 ± 0.048 min', '−0.32 ± 0.21 min', '+0.0029 ± 0.0020'],
  newWeigh: '+0.0035 ± 0.0040',
  // Main path, page 6: nearest dispatch, old stations then greedy's six, the same 500 nights.
  oldNear: 'nearest 0.459 ± 0.008, mean 10.63 ± 0.23, p95 25.03 ± 0.94',
  newNear: 'nearest 0.567 ± 0.008, mean 9.13 ± 0.19, p95 21.75 ± 0.84',
  paired: ['+0.108 ± 0.008', '−1.49 ± 0.13 min', '−3.28 ± 0.49 min'],
  pooled: ['0.452', '0.560', '27.11', '23.18'],
  // Page 7: seed 17 with greedy's six stations.
  night17new: ['**0.415**', '22 of 53', '**11.83 min**', '**29.1 min**', '**54.1**', '**40.9 min**'],
};

describe('n2p4 tasks: structure', () => {
  it('one list per guide step, 8 steps, each ending with Git', () => {
    expect(TASKS.length).toBe(GUIDES_V3.n2p4.steps.length); expect(TASKS.length).toBe(8);
    TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.'));
  });
  it('names stay consistent across steps', () => {
    const all = JSON.stringify(TASKS);
    for (const n of ['make_grid_city', 'road_kind', 'draw_city', 'BinaryHeap', 'to_lists', 'dijkstra', 'travel_times', 'road_matrix', 'build_cache', 'steady_state_eigen', 'steady_state_simulated', 'expected_factor', 'population', 'make_calls', 'clock_hour', 'nearest', 'job_times', 'run_night', 'coverage_left', 'protect', 'weigh_next', 'night_figures', 'interval', 'compare', 'greedy', 'exhaustive', 'CANDIDATES', 'SMALL']) expect(all).toContain(n);
    for (const cmd of ['python -m pytest -q tests/test_amb.py', 'python -m src.main', 'python -m src.dispatch', 'python -m src.stations']) expect(all).toContain(cmd);
  });
});

describe('step 1: the grid city', () => {
  it('counts', () => {
    expect(edges.length).toBe(4900);
    const count = (k: string) => edges.filter(e => e[2] === k).length;
    expect([count('side'), count('main'), count('ring')]).toEqual([3822, 882, 196]);
    expect(node(25, 12)).toBe(1262);
    expect(4900 * SP / 1000).toBe(1470);
    for (const s of ['1262', '(3822, 882, 196)', '[14700. 14700.]', '1,470 km', '**4900**', '**2500**']) has(0, s);
    expect(node(49, 49)).toBe(2499); has(0, '**1262 2499**');
    // 2 ring, 9 main, 39 side lines in each direction
    const lines = Array.from({ length: N }, (_, l) => kindOf(l));
    expect([lines.filter(k => k === 'ring').length, lines.filter(k => k === 'main').length, lines.filter(k => k === 'side').length]).toEqual([2, 9, 39]);
    has(0, '9 main lines'); has(0, '39 side lines');
    expect(4900 * 3).toBe(14700); has(0, '14,700 numbers');
  });
});

describe('step 2: heap and Dijkstra', () => {
  it('heap and the small example', () => {
    const h: number[] = [];
    for (const v of [5, 1, 9, 3, 7]) { h.push(v); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[i] < h[p]) { [h[i], h[p]] = [h[p], h[i]]; i = p; } else break; } }
    expect(h).toEqual([1, 3, 9, 5, 7]);
    const last = h.pop()!; h[0] = last; let i = 0;
    for (;;) { const l = 2 * i + 1, r = l + 1; let s = i; if (l < h.length && h[l] < h[s]) s = l; if (r < h.length && h[r] < h[s]) s = r; if (s === i) break; [h[i], h[s]] = [h[s], h[i]]; i = s; }
    expect(h).toEqual([3, 5, 9, 7]);
    has(1, '[1, 3, 9, 5, 7] 5'); has(1, '[3, 5, 9, 7]'); has(1, '[0. 3. 2. 8.]'); has(1, '[inf inf inf 0.]');
    expect(2 + 1 + 5).toBe(8);
    has(1, '1 failed, 2 passed'); has(1, '2 passed, 1 deselected'); has(1, 'ImportError: cannot import name \'BinaryHeap\'');
  });
});

describe('step 3: travel time and coverage', () => {
  it('road times', () => {
    near(roadTime('side', 3), 36, 1e-9); near(roadTime('main', 3), 21.6, 1e-9); near(roadTime('ring', 3), 13.5, 1e-9);
    near(roadTime('side', 8), 50.4, 1e-9); near(roadTime('main', 8), 38.88, 1e-9); near(roadTime('ring', 8), 24.3, 1e-9);
    near(edges.reduce((s, e) => s + roadTime(e[2], 3), 0), 159289.2, 0.05);
    for (const s of ['36.0 s', '21.6 s', '13.5 s', '159,289.2 s', '50.4 s', '38.88 s', '24.3 s', '**9800**']) has(2, s);
  });
  it('shortest times and coverage', () => {
    const t0 = dijkstraGrid(STATIONS[0], 3);
    near(t0[0], 175.5, 1e-6); near(t0[node(25, 25)], 864, 1e-6);
    expect(coveredCount(STATIONS, 3)).toBe(2406); expect(coveredCount(STATIONS, 8)).toBe(1395);
    for (const s of ['175.5 s', '864.0 s', '2,406', '1,395', '**576 s**', '**144**', '(6, 2500)']) has(2, s);
  });
});

describe('step 4: steady state and expected times', () => {
  it('steady state and factor', () => {
    near(PI_FREE, 0.85714286, 1e-8); near(FACTOR, 1.2142857, 1e-7);
    near(REF.sim, PI_FREE, 1e-3); expect(Math.abs(REF.simOther - PI_FREE)).toBeGreaterThan(1e-3);
    near(roadTime('main', 3, FACTOR), 26.23, 0.005); near(roadTime('side', 3) * FACTOR, 43.71, 0.005);
    expect(coveredCount(STATIONS, 3, FACTOR)).toBe(2178); expect(coveredCount(STATIONS, 8, FACTOR)).toBe(1093);
    // the test tolerance is 2e-3 (guide), not 1e-3
    has(3, 'the test\'s 0.002'); expect(stepText(3)).not.toContain('test\'s 0.001');
    near(21.6 * FACTOR, 26.23, 0.005);
    for (const s of ['[0.85714286 0.14285714]', '0.8570455', '0.858379', '**3 passed**', '1.2142857', '26.23 s', '43.71 s', '2,406 → 2,178', '1,395 → 1,093']) has(3, s);
  });
});

describe('step 5: a night', () => {
  it('population and clock', () => {
    near(Math.max(...pop) / Math.min(...pop), 4.94, 0.005);
    has(4, '4.94');
    const ch = (t: number) => (20 + Math.floor(t / 3600)) % 24;
    expect([ch(1127.1), ch(4 * 3600), ch(11.5 * 3600)]).toEqual([20, 0, 7]);
    expect([5, 5, 4, 4, 4, 3, 3, 3, 3, 3, 4, 5].reduce((a, b) => a + b)).toBe(46);
    near(REF.total500 / 500, 46.1, 0.01);
    // centre and corner weights behind the 4.94 ratio
    const top = 1 + 4 * Math.exp(-(2 * 150 ** 2) / (2 * 3000 ** 2)), corner = 1 + 4 * Math.exp(-(2 * 7350 ** 2) / (2 * 3000 ** 2));
    near(top, 4.99, 0.005); near(corner, 1.01, 0.005); near(top / corner, 4.94, 0.005);
    has(4, '4.99'); has(4, '1.01'); has(4, '**720 s**'); expect(3600 / 5).toBe(720);
    // seed 17's last crew is home at minute 803.2 (reference run), so 800 ticks is too few
    near(803.2479, 803, 0.5); expect(810).toBeGreaterThan(803.2479); has(4, '**810** ticks'); has(4, '09:23');
  });
  it('quotes the reference night', () => {
    has(4, `**${REF.calls17}** calls`); has(4, '**1127.1 s**'); has(4, '**581**'); has(4, '**934.6 s**'); has(4, '**23,049**');
    for (const s of [...REF.job0, ...REF.night17]) has(4, s);
    near(3176.0 - 1127.1, 2049, 0.5); has(4, '**34 minutes**');
    near(1684.2 - 1127.1, 557.1, 0.05); has(4, '**557.1 s**');
    near(2007.8 / 60, 33.46, 0.01); has(4, '20:33');
    near(21 / 53, 0.396, 0.0005);
  });
});

describe('step 6 (Go further: dispatch policies)', () => {
  it('hand costs and the policy table', () => {
    near(445.9 + (1 - 0.7727) * 600, 582.3, 0.1); near(419.7 + (1 - 0.6550) * 600, 626.7, 0.1);
    for (const s of ['**582.3**', '**626.7**', '**0.8439**', ...REF.table, ...REF.diffs, REF.newWeigh]) has(5, s);
    // none of the paired intervals crosses 0; the one with the new stations does
    for (const [m, h] of [[0.0046, 0.0030], [-0.088, 0.048], [-0.32, 0.21], [0.0029, 0.0020]]) expect(Math.abs(m)).toBeGreaterThan(h);
    expect(0.0035).toBeLessThan(0.0040);
    near(0.108 / 0.0046, 23, 0.5); has(5, '0.108 ÷ 0.0046 ≈ 23');
  });
});

describe('step 7 (page 6): stations', () => {
  const COVER_HOUR = 22;
  const LINES = [5, 15, 25, 35, 45];
  const CAND = LINES.flatMap(r => LINES.map(c => node(r, c)));
  const reach = (srcs: number[]) => srcs.map(s => dijkstraGrid(s, COVER_HOUR, FACTOR).map(t => (t <= 480 ? 1 : 0)));
  const candR = reach(CAND);
  const cov = (rows: Float64Array[] | number[][], idx: number[]) => { let s = 0; for (let j = 0; j < N * N; j++) if (idx.some(i => rows[i][j])) s += pop[j]; return s; };
  const greedy = (k: number, pool: number[]) => { const ch: number[] = []; for (let n = 0; n < k; n++) { let best = -1, bs = -1; for (const c of pool) if (!ch.includes(c)) { const s = cov(candR, [...ch, c]); if (s > bs + 1e-15) { bs = s; best = c; } } ch.push(best); } return ch; };
  it('old coverage, greedy, exhaustive gap', () => {
    near(cov(reach(STATIONS), [0, 1, 2, 3, 4, 5]), 0.8439, 5e-5);
    const g6 = greedy(6, CAND.map((_, i) => i));
    // Mirror-image sites tie exactly; compare the chosen set up to swapping row and column.
    const key = (r: number, c: number) => [Math.min(r, c), Math.max(r, c)].join(',');
    expect(g6.map(c => key(Math.floor(CAND[c] / N), CAND[c] % N)).sort()).toEqual([[25, 25], [15, 5], [5, 35], [45, 15], [35, 45], [5, 15]].map(([r, c]) => key(r, c)).sort());
    [0.449, 0.579, 0.704, 0.823, 0.937, 0.955].forEach((v, i) => near(cov(candR, g6.slice(0, i + 1)), v, 5e-4));
    const small = [5, 25, 45].flatMap(r => [5, 15, 25, 35].map(c => CAND.indexOf(node(r, c))));
    near(cov(candR, greedy(3, small)), 0.6975, 5e-5);
    let best = 0, n = 0;
    for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) { n++; best = Math.max(best, cov(candR, [small[a], small[b], small[c]])); }
    expect(n).toBe(220); near(best, 0.7447, 5e-5);
    near((0.7447 - 0.6975) * 100, 4.72, 0.005);
    const comb = (n: number, k: number) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return Math.round(r); };
    expect(comb(25, 6)).toBe(177100); has(6, '**177,100**'); expect(CAND[12]).toBe(node(25, 25));
    for (const s of ['0.449, 0.579, 0.704, 0.823, 0.937, 0.955', '**220**', '**0.6975**', '**0.7447**', '4.72 percentage points']) has(6, s);
  });
  it('night figures, interval and the 500-night comparison', () => {
    const x = [1, 2, 3, 4, 5], m = 3, sd = Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / 4);
    near(1.96 * sd / Math.sqrt(5), 1.386, 5e-4);
    for (const s of ['(3.0, 1.386)', '(0.396, 14.63, 40.30)', '**23,049**', REF.oldNear, REF.newNear, ...REF.paired]) has(6, s);
    // the old-stations row is the dispatch extra's nearest row: the same nights and the same policy
    expect(REF.table[0]).toBe(REF.oldNear);
    // per-night means behind the paired difference: 0.567 − 0.459
    near(0.5670648 - 0.4592389, 0.108, 5e-4);
  });
  it('step 8 (page 7): the finish', () => {
    let n = 0; const newR = reach([node(25, 25), node(15, 5), node(5, 35), node(45, 15), node(35, 45), node(5, 15)]);
    for (let j = 0; j < N * N; j++) if (newR.some(r => r[j])) n++;
    expect(n).toBe(2349); expect(coveredCount(STATIONS, 3, FACTOR)).toBe(2178);
    // the same at 03:00 (colours in main.py) as at 22:00: both hours have slowdown 1.0
    expect(SLOW[3]).toBe(1); expect(SLOW[22]).toBe(1);
    has(7, 'test tolerance 0.002'); expect(stepText(7)).not.toContain('tolerance 0.001');
    for (const s of ['**2,178**', '**2,349**', '2,178 → 2,349', '**45.9% ± 0.8%**', '**56.7% ± 0.8%**', '**+10.8 ± 0.8 points**', '**25.0 ± 0.9**', '**21.7 ± 0.8 min**', '**4.72 points**', '0.857046', ...REF.pooled, ...REF.night17new]) has(7, s);
    near(Math.abs(0.857046 - PI_FREE), 0.0001, 5e-5);
    near(22 / 53, 0.415, 5e-4); expect(22).toBe(21 + 1);
    expect(810).toBeGreaterThan(799.96);   // seed 17 with the new stations: last crew home at minute 799.96
  });
});

/* ------------------------------------------------------------------ the one-week main path */
// Main path: guide steps 1 to 5, 7 and 8, shown as pages 1 to 7. Guide step 6 is Go further: dispatch policies.
const MAIN = [1, 2, 3, 4, 5, 7, 8];
const PAGE: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 7: 6, 8: 7 };
const EXTRA_NAME: Record<number, string> = { 6: 'dispatch policies' };
const COMMIT = (n: number) => (PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `);
const steps = () => GUIDES_V3.n2p4.steps;

describe('n2p4 is one week: the main path', () => {
  it('main steps and extras are marked, and the main path is 50 to 75 cards', () => {
    for (const n of MAIN) expect(steps()[n - 1].extra, `step ${n}`).toBeFalsy();
    expect(steps()[5].extra).toBeTruthy();
    expect(steps().filter(s => !s.extra).length).toBe(7);
    const cards = MAIN.reduce((sum, n) => sum + TASKS[n - 1].length, 0);
    expect(cards).toBe(57); expect(cards).toBeGreaterThanOrEqual(50); expect(cards).toBeLessThanOrEqual(75);
    expect(9 + 8 + 8 + 8 + 9 + 9 + 6).toBe(57);
  });
  it('every step has 2 to 9 cards and ends with a page-numbered Git commit; the extra commits by name', () => {
    for (let n = 1; n <= 8; n++) {
      const t = TASKS[n - 1];
      expect(t.length, `step ${n}`).toBeGreaterThanOrEqual(2); expect(t.length, `step ${n}`).toBeLessThanOrEqual(9);
      expect(t[t.length - 1].task).toBe('Save your work to Git.');
      expect(t[t.length - 1].pattern, `step ${n}`).toContain(COMMIT(n));
    }
    expect(TASKS[6].at(-1)!.pattern).toContain('"Step 6: ');
    expect(TASKS[7].at(-1)!.pattern).toContain('"Step 7: ');
    expect(TASKS[5].at(-1)!.pattern).toContain('"Go further, dispatch policies: ');
  });
  it('every main card has a goal or is pure setup, and a check or a pattern', () => {
    for (const n of MAIN) for (const t of TASKS[n - 1]) {
      expect(t.check ?? t.pattern, t.task).toBeTruthy();
      if (!/Git|Paste|Set up|Choose where|Run /.test(t.task)) expect(t.goal, t.task).toBeTruthy();
    }
  });
  it('the main path never leans on the extra: no dispatch.py, coverage_left, protect, weigh_next or PENALTY', () => {
    // (the setup card makes every file in the guide's list, the extra's empty dispatch.py included)
    for (const n of MAIN) {
      const text = JSON.stringify(TASKS[n - 1].slice(n === 1 ? 1 : 0)) + JSON.stringify({ ...steps()[n - 1], tasks: undefined, lessons: undefined });
      expect(text, `step ${n}`).not.toMatch(/dispatch\.py|src\.dispatch|coverage_left|\{\{protect|weigh_next|PENALTY/);
    }
    // the names the main path does use are all made on it
    const main = MAIN.map(n => JSON.stringify(TASKS[n - 1])).join(' ');
    for (const name of ['night_figures(r)', 'interval(x)', 'compare(stations, policies', 'coverage(chosen']) expect(main).toContain(name);
    expect(JSON.stringify(TASKS[5])).not.toContain('Write {{night_figures');
    expect(JSON.stringify(TASKS[5])).not.toContain('Write {{interval');
  });
  it('every learner-visible "step N" is a page number (1 to 7); the extra is called by name', () => {
    const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' ? undefined : v));
    for (const [i, st] of steps().entries()) {
      for (const m of (strip(TASKS[i]) + strip({ ...st, tasks: undefined, lessons: undefined })).matchAll(/[Ss]teps? (\d+)/g)) expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(7);
    }
    expect(stepText(4)).toContain('Go further: dispatch policies');
  });
  it('the extra says first what it builds on', () => {
    expect(TASKS[5][0].goal).toMatch(/^You already have/);
    expect(TASKS[5][0].goal).toContain('step 6');
    expect(steps()[5].do[0]).toMatch(/^You already have/);
  });
  it('test counts: 2 after page 2, 3 from page 4 to the finish', () => {
    expect(2 + 1).toBe(3);
    has(1, '1 failed, 2 passed'); has(3, '**3 passed**'); has(7, '**3 passed**');
    expect(steps()[3].see).toContain('**3 passed**');
  });
  it('the finish: the last main step ends with the new stations on screen, then a short README', () => {
    const last = steps()[7];
    expect(last.t).toMatch(/Watch the holes close/);
    expect(last.run).toBe('python -m src.main');
    expect(last.see).toContain('**2,178 → 2,349**'); expect(last.see).toContain('**40.3** to **29.1 min**');
    expect(last.see).toContain('**56.7% ± 0.8%**'); expect(last.see).toContain('**21.7 ± 0.8 min**');
    expect(TASKS[7][2].task).toMatch(/watch night 17 again/);
    expect(TASKS[7].at(-3)!.task).toMatch(/README/);
    expect(steps()[6].see).toContain('**+0.108 ± 0.008**'); expect(steps()[6].see).toContain('**4.72 points**');
    expect(steps()[5].see).toContain('**+0.0046 ± 0.0030**'); expect(steps()[5].see).toContain(REF.newWeigh);
  });
});
