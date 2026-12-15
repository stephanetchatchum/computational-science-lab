/**
 * Numbers in the n1p2 (Locust War) build task cards, recomputed here from the same formulas the cards teach.
 * RNG-based counts (414 and 1240 neighbour pairs, the 5.4 to 5.8 spread band) come from NumPy's default_rng and were
 * checked with a Python reference implementation; here we only check that the cards quote them consistently.
 */
import { describe, it, expect } from 'vitest';
import { TASKS } from '../src/content/v3/tasks/n1p2';

type V = [number, number, number];
const text = (step: number) => JSON.stringify(TASKS[step - 1]);
const has = (step: number, s: string) => expect(text(step), s).toContain(s);

/* ---------- rules (step 3) ---------- */
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const d2 = (a: V) => a[0] ** 2 + a[1] ** 2 + a[2] ** 2;
const mean = (xs: V[]): V => mul(xs.reduce(add, [0, 0, 0] as V), 1 / xs.length);
const separation = (me: V, others: V[], r: number): V => others.map(o => sub(me, o)).filter(g => d2(g) < r * r && d2(g) > 0).map(g => mul(g, 1 / d2(g))).reduce(add, [0, 0, 0] as V);
const alignment = (mine: V, vs: V[]): V => (vs.length ? sub(mean(vs), mine) : [0, 0, 0]);
const cohesion = (me: V, ps: V[]): V => (ps.length ? sub(mean(ps), me) : [0, 0, 0]);
const W = { sep: 0.5, ali: 1.0, coh: 0.5 }, NR = 5.0, SR = 0.5, CAP = 3.0;
const cap = (v: V): V => { const s = Math.sqrt(d2(v)); return s > CAP ? mul(v, CAP / s) : v; };
function stepAgents(pos: V[], vel: V[], dt: number, countSelf = false): [V[], V[]] {
  const nv = pos.map((p, i) => {
    const near = pos.map((_, j) => j).filter(j => (countSelf || j !== i) && Math.sqrt(d2(sub(pos[j], p))) < NR);
    const steer = add(add(mul(separation(p, near.map(j => pos[j]), SR), W.sep), mul(alignment(vel[i], near.map(j => vel[j])), W.ali)), mul(cohesion(p, near.map(j => pos[j])), W.coh));
    return cap(add(vel[i], mul(steer, dt)));
  });
  return [pos.map((p, i) => add(p, mul(nv[i], dt))), nv];
}

/* ---------- wind (step 6) ---------- */
const LAT0 = 15, LON0 = 40, KM = 111;
const toLatLon = (x: number, y: number) => [LAT0 + y / KM, LON0 + x / (KM * Math.cos((LAT0 * Math.PI) / 180))];
const uAt = (day: number, lat: number) => 1 + 3 * Math.sin((2 * Math.PI * day) / 6) + 0.1 * (lat - LAT0);
const vAt = (day: number, lon: number) => 2 * Math.cos((2 * Math.PI * day) / 9) - 0.05 * (lon - LON0);
/** Trilinear interpolation of the 6-hourly, 1-degree grid, as xarray's interp does; km/h. */
function windAt(hours: number, x: number, y: number): [number, number] {
  let [lat, lon] = toLatLon(x, y);
  lat = Math.min(35, Math.max(-5, lat)); lon = Math.min(70, Math.max(10, lon));
  const ti = Math.min(Math.floor(hours / 6), 159), fa = Math.floor(lat), fo = Math.floor(lon);
  const ft = hours / 6 - ti, fl = lat - fa, fn = lon - fo;
  let u = 0, v = 0;
  for (const [a, wa] of [[ti, 1 - ft], [ti + 1, ft]]) for (const [b, wb] of [[fa, 1 - fl], [fa + 1, fl]]) for (const [c, wc] of [[fo, 1 - fn], [fo + 1, fn]]) {
    const w = wa * wb * wc; u += w * uAt(a * 0.25, b); v += w * vAt(a * 0.25, c);
  }
  return [u * 3.6, v * 3.6];
}

/* ---------- terrain (steps 1 and 10) ---------- */
const hills = (X: number, Y: number) => 300 + 600 * Math.exp(-((X - 30) ** 2 + (Y - 20) ** 2) / (2 * 25 ** 2)) + 250 * Math.exp(-((X + 50) ** 2 + (Y + 40) ** 2) / (2 * 35 ** 2)) + 1.0 * X;
function stats(xs: number[], ys: number[], k = 1) {
  const h = ys.flatMap(y => xs.map(x => hills(x / k, y / k)));
  return [Math.min(...h), Math.max(...h), h.reduce((a, b) => a + b, 0) / h.length];
}
const lin = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

describe('n1p2 build tasks', () => {
  it('11 steps, each ending with exactly "Save your work to Git."', () => {
    expect(TASKS.length).toBe(11);
    TASKS.forEach(t => expect(t[t.length - 1].task).toBe('Save your work to Git.'));
  });

  it('step 1: terrain and random-walk spread', () => {
    const [mn, mx, av] = stats(lin(-100, 100, 101), lin(-100, 100, 101));
    expect(mn).toBeCloseTo(200.0, 1); expect(mx).toBeCloseTo(934.2, 1); expect(av).toBeCloseTo(399.5, 1);
    ['**200.0**', '**934.2**', '**399.5**', '**(101, 101)**', '**(2000, 3)**'].forEach(s => has(1, s));
    expect(Math.sqrt(2 ** 2 + 0.3 ** 2 * 300)).toBeCloseTo(5.57, 2);
    has(1, '5.57'); has(1, 'about **5.6**');
    expect(hills(30, 20)).toBeCloseTo(934.2, 1); expect(hills(0, 0)).toBeCloseTo(559.0, 1);
    expect(hills(30, 20) - 30).toBeCloseTo(904.2, 1);
    expect((hills(30, 20) / 1000) * 10).toBeCloseTo(9.3, 1);
    ['about **934.2**', 'about **559.0**', 'about 904.2', '9.3'].forEach(s => has(1, s));
  });

  it('step 2: the arrows the tests expect', () => {
    expect(separation([0, 0, 0], [[1, 0, 0]], 2)).toEqual([-1, 0, 0]);
    expect(alignment([0, 0, 0], [[0, 2, 0]])).toEqual([0, 2, 0]);
    expect(cohesion([0, 0, 0], [[4, 0, 0], [6, 0, 0]])).toEqual([5, 0, 0]);
    has(2, '**3 failed, 1 passed**');
  });

  it('step 3: rules, cap and the two-locust step', () => {
    expect(alignment([1, 0, 0], [[0, 2, 0], [2, 0, 0]])).toEqual([0, 1, 0]);
    expect(separation([0, 0, 0], [[0.25, 0, 0]], 0.5)).toEqual([-4, 0, 0]);
    expect(separation([0, 0, 0], [[0.6, 0, 0]], 0.5)).toEqual([0, 0, 0]);
    expect(cap([6, 8, 0]).map(x => +x.toFixed(10))).toEqual([1.8, 2.4, 0]);
    const [p, v] = stepAgents([[0, 0, 0], [0.25, 0, 0]], [[0, 0, 0], [0, 0, 0]], 0.5);
    expect([p[0][0], p[1][0], v[0][0], v[1][0]]).toEqual([-0.46875, 0.71875, -0.9375, 0.9375]);
    const [ps] = stepAgents([[0, 0, 0], [0.25, 0, 0]], [[0, 0, 0], [0, 0, 0]], 0.5, true);
    expect(ps[0][0]).toBe(-0.484375);
    const [, vs] = stepAgents([[0, 0, 0], [0.25, 0, 0]], [[0, 0, 0], [0, 0, 0]], 0.5, true);
    expect(vs[0][0]).toBe(-0.96875);
    has(3, '−0.96875');
    ['**−0.46875**', '**0.71875**', '**−0.9375**', '**[-4. 0. 0.]**', '**[1.8 2.4 0. ]**', '−0.484375', '**[0. 1. 0.]**', '**[5. 0. 0.]**'].forEach(s => has(3, s));
  });

  it('step 4: steer of the two-locust case', () => {
    const steer0 = W.sep * separation([0, 0, 0], [[0.25, 0, 0]], SR)[0] + W.coh * cohesion([0, 0, 0], [[0.25, 0, 0]])[0];
    expect(steer0).toBe(-1.875);
    expect(cohesion([0, 0, 0], [[0.25, 0, 0]])[0]).toBe(0.25);
    expect(W.coh * cohesion([0, 0, 0], [[0.25, 0, 0]])[0]).toBe(0.125);
    ['**[[0.25, 0, 0], [−0.25, 0, 0]]**', '+0.125'].forEach(s => has(4, s));
    ['**−1.875**', '**+1.875**', '**414**', '**6 passed**'].forEach(s => has(4, s));
  });

  it('step 5: swarm spread and memory wall', () => {
    expect(10 * (500 / 200) ** (1 / 3)).toBeCloseTo(13.57, 2);
    expect((50000 ** 2 * 3 * 8) / 1e9).toBeCloseTo(60, 6);
    ['**13.57**', '**1240**', '**60 GB**'].forEach(s => has(5, s));
  });

  it('step 6: wind file, interpolation and one day of drift', () => {
    expect(windAt(0, 0, 0).map(x => +x.toFixed(6))).toEqual([3.6, 7.2]);
    const w3 = windAt(3, 0, 0);
    expect(w3[0]).toBeCloseTo(4.998, 3); expect(w3[1]).toBeCloseTo(7.145, 3);
    expect(uAt(0.5, 16) * 3.6).toBeCloseTo(9.36, 10);
    const [la, lo] = toLatLon(100, -50);
    expect(la).toBeCloseTo(14.5495, 4); expect(lo).toBeCloseTo(40.9327, 4);
    let x = 0, y = 0;
    for (let t = 0; t < 24; t++) { const [u, v] = windAt(t, x, y); x += u; y += v; }
    expect(x).toBeCloseTo(210.9, 1); expect(y).toBeCloseTo(156.3, 1); expect(Math.hypot(x, y)).toBeCloseTo(262.5, 1);
    expect(uAt(4.5, -5)).toBeCloseTo(-4.0, 10);
    expect(uAt(1.5, 35)).toBeCloseTo(6.0, 10);
    expect(uAt(0.5, 16)).toBeCloseTo(2.6, 10);
    expect(KM * Math.cos((LAT0 * Math.PI) / 180)).toBeCloseTo(107.2, 1);
    expect(3 * 86400 / 1000).toBeCloseTo(259.2, 6);
    ['**2.6 m/s**', '**107.2 km**', '259.2 km'].forEach(s => has(6, s));
    ['**[[3.6 7.2 0. ]]**', '**[[4.998 7.145 0. ]]**', '**9.36 km/h**', '**(14.5495, 40.9327)**', '**(210.9, 156.3, 0)**', '**262.5 km**', '**7 passed**', 'time: 161, lat: 41, lon: 61'].forEach(s => has(6, s));
  });

  it('step 7: rain, vegetation and growth', () => {
    const weeks = Array.from({ length: 26 }, (_, i) => i);
    const rain = weeks.map(w => 40 * Math.exp(-(((w - 8) / 2.5) ** 2)));
    expect(rain.reduce((a, b) => a + b, 0)).toBeCloseTo(177.2, 1);
    const veg = weeks.map(w => (w >= 3 ? rain[w - 3] / 40 : 0));
    expect(veg.indexOf(Math.max(...veg))).toBe(11);
    const R = (g: number) => 0.5 + 19.5 * g;
    expect(20 ** (1 / 13)).toBeCloseTo(1.2592, 4); expect(0.5 ** (1 / 13)).toBeCloseTo(0.9481, 4);
    const sizes = [1e6];
    for (const g of veg) { const r = R(g) ** (1 / 13), n = sizes[sizes.length - 1]; sizes.push((r * n) / (1 + ((r - 1) * n) / 1e9)); }
    expect(sizes.length).toBe(27);
    const lo = Math.min(...sizes), hi = Math.max(...sizes);
    expect(sizes.indexOf(lo)).toBe(7); expect(Math.round(lo)).toBe(725205);
    expect(sizes.indexOf(hi)).toBe(16); expect(Math.round(hi)).toBe(2910081);
    expect(Math.round(sizes[26])).toBe(1799967);
    expect(R(0.5)).toBe(10.25); expect(rain[8]).toBe(40);
    has(7, '10.25');
    ['**177.2**', '**725,205**', '**2,910,081**', '**1,799,967**', '**1.2592**', '**0.9481**', 'week **11**', '**8 weeks**'].forEach(s => has(7, s));
  });

  it('step 8: baseline drift equals the step 6 ride; skill example', () => {
    expect(1 - 45 / 60).toBeCloseTo(0.25, 12);
    has(8, '**(210.9, 156.3, 0)**'); has(8, '**0.25**');
  });

  it('step 9: strips, greedy planes and the interval', () => {
    const inStrip = (p: number[], c: number[]) => Math.abs(p[0] - c[0]) <= 20 && Math.abs(p[1] - c[1]) <= 2;
    expect([[12, 1.5], [12, 2.5], [-18, 1.9]].map(p => inStrip(p, [0, 0]))).toEqual([true, false, true]);
    let left = [[0, 0], [12, 1.5], [12, 2.5], [-18, 1.9], [25, 0], [30, 0.5], [31, -1]];
    const picks: [number[], number][] = [];
    for (let k = 0; k < 3 && left.length; k++) {
      const counts = left.map(c => left.filter(p => inStrip(p, c)).length);
      const b = counts.indexOf(Math.max(...counts)), c = left[b];
      picks.push([c, counts[b]]); left = left.filter(p => !inStrip(p, c));
    }
    expect(picks).toEqual([[[12, 1.5], 5], [[-18, 1.9], 1], [[31, -1], 1]]);
    expect(1.96 * 15 / Math.sqrt(100)).toBeCloseTo(2.94, 10);
    expect(40 * 3 * 0.002).toBeCloseTo(0.24, 12);
    has(9, '**0.24 ha**');
    ['**[ True False  True]**', '**(12, 1.5)**', '**5**', '**2.94**'].forEach(s => has(9, s));
  });

  it('step 10: big terrain, data per frame, arrows, colour and date', () => {
    const [mn, mx, av] = stats(lin(-500, 2500, 301), lin(-2000, 1000, 301), 15);
    expect(mn).toBeCloseTo(273.0, 1); expect(mx).toBeCloseTo(934.5, 1); expect(av).toBeCloseTo(438.3, 1);
    expect((100000 * 3 * 4) / 1e6).toBe(1.2);
    expect(Math.hypot(3.6, 7.2) * 2).toBeCloseTo(16.1, 1);
    expect((6 - 2) / (12 - 2)).toBe(0.4);
    const d = new Date(Date.UTC(2026, 2, 1) + 100 * 3600e3);
    expect([d.getUTCDate(), d.getUTCMonth(), d.getUTCHours()]).toEqual([5, 2, 4]);
    const d45 = new Date(Date.UTC(2026, 2, 1) + 45 * 86400e3);
    expect([d45.getUTCDate(), d45.getUTCMonth()]).toEqual([15, 3]);
    ['**273.0**', '**934.5**', '**438.3**', '**(100000, 3)**', '**1.2 MB**', '**16.1 km**', '**0.4**', '**05 March 2026 04:00**', '**15 April**'].forEach(s => has(10, s));
  });
});
