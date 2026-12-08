/**
 * Interactive lesson pictures for project n0p3 (Blood Over the Ridge). Every widget name starts with 'n0p3_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; those functions are exported and tested
 * in tests/lessons_n0p3.test.ts.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, rad, LESSON, FORCE, UP, BACK, MUTED, arrow, box, ground, n0, rng, gaussian } from '../lessons01.js';

export type { VizCtx };

const G = 9.81, RED = '#f85149', GOLD = '#e3b341', WHITE = '#e6edf3';
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ------------------------------------------------------------------ maths the lessons teach */

/** Straight-line interpolation: f = 0 gives a, f = 1 gives b. */
export const lerp = (a: number, b: number, f: number) => a + f * (b - a);
/** Which grid cell a position in metres falls in, and how far across it (0 to 1). */
export function cellOf(x: number, spacing: number) { const p = x / spacing, i = Math.floor(p); return { i, f: p - i }; }
/** Bilinear interpolation on grid[row][col], with x along the columns and y along the rows, origin at grid[0][0]. */
export function bilinear(grid: number[][], x: number, y: number, spacing = 1) {
  const cx = cellOf(x, spacing), cy = cellOf(y, spacing);
  const i = clamp(cx.i, 0, grid[0].length - 2), j = clamp(cy.i, 0, grid.length - 2);
  const fx = x / spacing - i, fy = y / spacing - j;
  const top = lerp(grid[j][i], grid[j][i + 1], fx), bottom = lerp(grid[j + 1][i], grid[j + 1][i + 1], fx);
  return { top, bottom, value: lerp(top, bottom, fy) };
}
/** A made-up ridge: a flat base, a tilt, and a bell-shaped bump of height A and width w centred at x = 0. */
export const ridgeHeight = (x: number, A: number, w: number, base = 200, tilt = 0) => base + tilt * x + A * Math.exp(-(x * x) / (2 * w * w));

/** Quadratic drag as an acceleration: it points against the velocity and grows with speed squared. */
export function dragAccel(vx: number, vy: number, k: number): [number, number] {
  const s = Math.hypot(vx, vy); return [-k * s * vx, -G - k * s * vy];
}
/** The exact fall with no air: time and forward distance. */
export function noDrag(h: number, v: number) { const t = Math.sqrt((2 * h) / G); return { t, range: v * t }; }
/**
 * Step a released package forward with a fixed dt, the way the learner's code does: move with the old velocity,
 * then change the velocity. The landing moment inside the last step is found by straight-line interpolation.
 */
export function dropPath(h: number, v: number, k: number, dt: number) {
  let x = 0, y = h, vx = v, vy = 0, t = 0; const pts: [number, number][] = [[0, h]];
  for (let n = 0; n < 200000; n++) {
    const [ax, ay] = dragAccel(vx, vy, k);
    const nx = x + vx * dt, ny = y + vy * dt;
    if (ny <= 0) { const f = y / (y - ny); const X = x + f * (nx - x); pts.push([X, 0]); return { pts, t: t + f * dt, range: X }; }
    x = nx; y = ny; vx += ax * dt; vy += ay * dt; t += dt; pts.push([x, y]);
  }
  return { pts, t, range: x };
}
/** Bisection on the release position: the package must land on the pad. Returns every bracket, first to last. */
export function bisectRelease(pad: number, h: number, v: number, k: number, n: number, dt = 0.01) {
  const range = dropPath(h, v, k, dt).range; // flat calm ground: the landing is the release plus the range
  const landing = (r: number) => r + range;
  let lo = 0, hi = pad; const out: { lo: number; hi: number; mid: number; land: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const mid = (lo + hi) / 2, land = landing(mid); out.push({ lo, hi, mid, land });
    if (land < pad) lo = mid; else hi = mid;
  }
  return { steps: out, exact: pad - range, range };
}
/** Halvings needed to shrink a bracket of width w below tol. */
export const halvingsNeeded = (w: number, tol: number) => Math.ceil(Math.log2(w / tol));

/** Power of a cruising drone: a constant part to stay up plus a drag part that grows with air speed cubed. */
export const powerW = (v: number, P0 = 400, c = 0.1) => P0 + c * v ** 3;
/** Energy per kilometre, in watt-hours, flying at air speed v (no wind). */
export const whPerKm = (v: number, P0 = 400, c = 0.1) => (powerW(v, P0, c) * (1000 / v)) / 3600;
/** The air speed that uses the least energy per kilometre: the bottom of the U. */
export const bestSpeed = (P0 = 400, c = 0.1) => Math.cbrt(P0 / (2 * c));
/** The air velocity you must fly so that air velocity + wind = the ground velocity you want. */
export function airVelocity(ground: [number, number], wind: [number, number]): [number, number] { return [ground[0] - wind[0], ground[1] - wind[1]]; }
/** Energy in Wh for one straight leg of length L metres at ground speed gs along the leg, with a wind vector (x along the leg). */
export function legWh(L: number, gs: number, wind: [number, number], P0 = 400, c = 0.1) {
  const a = airVelocity([gs, 0], wind), va = Math.hypot(a[0], a[1]), t = L / gs;
  return { airSpeed: va, power: powerW(va, P0, c), seconds: t, wh: (powerW(va, P0, c) * t) / 3600 };
}

/* The solar side lab: one week of sunshine, a panel, a battery and three flights a day. */
export const CLOUD = [1, 0.8, 0.25, 0.15, 0.3, 1, 0.7];
/** Sunlight on the panel in W/m² at an hour of the week (0 to 167): a sine arch from 6:00 to 18:00, dimmed by that day's cloud. */
export function irradiance(hour: number) { const h = hour % 24; return 1000 * Math.max(0, Math.sin((Math.PI * (h - 6)) / 12)) * CLOUD[Math.floor(hour / 24) % 7]; }
/** Panel power in watts. */
export const panelW = (area: number, eff: number, irr: number) => area * eff * irr;
export const FLIGHT_HOURS: Record<number, number[]> = { 2: [9, 15], 3: [9, 12, 15], 4: [8, 11, 14, 17] };
/** Hour-by-hour battery over the week. Charging loses (1 − rt) of what goes in; a flight needs flightWh or it is missed. */
export function weekSim(area: number, cap: number, flightWh = 300, perDay = 3, eff = 0.2, rt = 0.9) {
  let charge = cap, missed = 0, low = cap, lowHour = 0; const series: number[] = [], misses: number[] = [];
  const hours = FLIGHT_HOURS[perDay] ?? FLIGHT_HOURS[3];
  for (let hr = 0; hr < 168; hr++) {
    if (hours.includes(hr % 24)) { if (charge >= flightWh) charge -= flightWh; else { missed++; misses.push(hr); } }
    charge = Math.min(cap, charge + panelW(area, eff, irradiance(hr)) * rt);
    if (charge < low) { low = charge; lowHour = hr; }
    series.push(charge);
  }
  return { series, missed, misses, low, lowHour };
}
export const AREAS = Array.from({ length: 19 }, (_, i) => 0.5 + i * 0.25);
export const CAPS = Array.from({ length: 28 }, (_, i) => 200 + i * 100);
/** Example prices: 250 per m² of panel and 0.4 per Wh of battery. */
export const kitCost = (area: number, cap: number) => 250 * area + 0.4 * cap;
/** Try every (panel, battery) pair, keep the ones that never miss a flight, and return the cheapest. */
export function gridSearch(flightWh = 300, perDay = 3) {
  let best: { area: number; cap: number; cost: number } | null = null; const ok: boolean[][] = [];
  for (const a of AREAS) {
    const row: boolean[] = [];
    for (const cap of CAPS) {
      const pass = weekSim(a, cap, flightWh, perDay).missed === 0; row.push(pass);
      if (pass && (!best || kitCost(a, cap) < best.cost)) best = { area: a, cap, cost: kitCost(a, cap) };
    }
    ok.push(row);
  }
  return { ok, best };
}

/** Noise with memory: each second keep a share r = exp(−dt/τ) of the old error and add a fresh nudge, sized so the spread stays σ. */
export const memoryShare = (dt: number, tau: number) => Math.exp(-dt / tau);
export function driftNoise(n: number, sigma: number, tau: number, seed = 3, dt = 1) {
  const r = rng(seed), a = memoryShare(dt, tau), fresh = sigma * Math.sqrt(1 - a * a); let e = gaussian(r, sigma); const out = [e];
  for (let i = 1; i < n; i++) { e = a * e + gaussian(r, fresh); out.push(e); }
  return out;
}
export function jitterNoise(n: number, sigma: number, seed = 5) { const r = rng(seed); return Array.from({ length: n }, () => gaussian(r, sigma)); }

/**
 * Wind from two legs. On each leg the drone knows its own air velocity a (heading and air speed) and measures the
 * direction u of its track over the ground, but not how fast it moves along it. So wind = g·u − a for some unknown
 * ground speed g: a line of possible winds. Two legs, two lines; the wind is where they cross.
 */
export function windFromTracks(a1: [number, number], u1: [number, number], a2: [number, number], u2: [number, number]) {
  // g1·u1 − a1 = g2·u2 − a2  →  g1·u1 − g2·u2 = a1 − a2: two equations, unknowns g1 and g2.
  const det = u1[0] * -u2[1] - -u2[0] * u1[1];
  if (Math.abs(det) < 1e-12) return null;
  const bx = a1[0] - a2[0], by = a1[1] - a2[1];
  const g1 = (bx * -u2[1] - -u2[0] * by) / det;
  return [g1 * u1[0] - a1[0], g1 * u1[1] - a1[1]] as [number, number];
}
export const unitAt = (deg: number): [number, number] => [Math.cos(rad(deg)), Math.sin(rad(deg))];
/** The true track direction (degrees) for heading hdg at air speed va in wind w. */
export function trackDeg(hdg: number, va: number, w: [number, number]) { const a = unitAt(hdg); return (Math.atan2(va * a[1] + w[1], va * a[0] + w[0]) * 180) / Math.PI; }

/** The correction loop: each flight the miss is multiplied by (1 − k a). */
export function missSeq(k: number, a: number, e0: number, n: number) { const out = [e0]; for (let i = 1; i < n; i++) out.push(out[i - 1] * (1 - k * a)); return out; }

/** Percentile the way np.percentile does it by default: sort, then interpolate between neighbours. */
export function percentile(xs: number[], p: number) {
  const s = [...xs].sort((a, b) => a - b), pos = (p / 100) * (s.length - 1), i = Math.floor(pos);
  return i + 1 < s.length ? lerp(s[i], s[i + 1], pos - i) : s[i];
}
/** Miss distances of n flights: the landing is off by a random amount (spread σ) in each of two directions. */
export function missDistances(n: number, sigma: number, seed = 21) { const r = rng(seed); return Array.from({ length: n }, () => Math.hypot(gaussian(r, sigma), gaussian(r, sigma))); }

/** A terrain grid of R rows and C columns as a mesh: vertex count and triangle count. */
export const meshCounts = (R: number, C: number) => ({ vertices: R * C, triangles: 2 * (R - 1) * (C - 1) });
/** Where grid point (row, col) goes in the 3D scene: x along the columns, y up, z along the rows. */
export const scenePos = (row: number, col: number, height: number, spacing: number, exaggerate = 1): [number, number, number] => [col * spacing, height * exaggerate, row * spacing];

/* ------------------------------------------------------------------ pictures */

/** A blue-to-orange colour for a height between lo and hi. */
function shade(v: number, lo: number, hi: number, alpha = 0.55) {
  const t = clamp((v - lo) / (hi - lo || 1), 0, 1);
  const r = Math.round(60 + 180 * t), g = Math.round(110 + 40 * t), b = Math.round(200 - 140 * t);
  return `rgba(${r},${g},${b},${alpha})`;
}

export const HEIGHTS = [
  [120, 180, 260, 190, 130],
  [140, 210, 300, 220, 150],
  [150, 230, 320, 240, 160],
  [130, 200, 280, 210, 140],
];

VIZ.n0p3_grid = {
  ...STEP,
  title: 'A map made of heights',
  eq: 'grid[row, col]  ·  x = col × spacing  ·  y = row × spacing',
  note: 'Each box is one number in the array: the ground height at that spot, in metres. The tall middle column is the ridge. Move the sliders to pick a box. Row comes first, then column, exactly as Python wants it: grid[row, col].',
  h: 360,
  params: [
    { k: 'row', label: 'Row', min: 0, max: 3, val: 1, step: 1 },
    { k: 'col', label: 'Column', min: 0, max: 4, val: 2, step: 1 },
    { k: 'sp', label: 'Spacing', min: 10, max: 90, val: 30, step: 10, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const row = Number(P.row), col = Number(P.col), sp = Number(P.sp);
    c.resize(); c.bg(); c.view(-1.6, 6.2, -4.9, 1.1, true);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
      const sel = j === row && i === col;
      box(c, i, -j - 1, 0.94, 0.94, shade(HEIGHTS[j][i], 120, 320, sel ? 0.95 : 0.45), sel ? GOLD : 'rgba(255,255,255,.2)');
      c.txt(c.X(i + 0.47), c.Y(-j - 0.47) - 8, String(HEIGHTS[j][i]), sel ? '#10131a' : WHITE, 14, 'center');
    }
    for (let i = 0; i < 5; i++) c.txt(c.X(i + 0.47), c.Y(0) - 22, `col ${i}`, i === col ? GOLD : MUTED, 12, 'center');
    for (let j = 0; j < 4; j++) c.txt(c.X(0) - 8, c.Y(-j - 0.47) - 7, `row ${j}`, j === row ? GOLD : MUTED, 12, 'right');
    c.txt(c.X(5.15), c.Y(-0.4), 'x →', BACK, 13, 'left');
    c.txt(c.X(0) - 8, c.Y(0) - 22, 'y ↓', BACK, 13, 'right');
    c.txt(c.X(2.5), c.Y(-4.25), `grid[${row}, ${col}] = ${HEIGHTS[row][col]} m   at x = ${col * sp} m, y = ${row * sp} m`, GOLD, 13, 'center');
  },
  stats(_S: any, P: any) {
    const row = Number(P.row), col = Number(P.col), sp = Number(P.sp);
    return [['grid[row, col]', `grid[${row}, ${col}] = ${HEIGHTS[row][col]} m`], ['x = col × spacing', `${col} × ${sp} = ${col * sp} m`], ['y = row × spacing', `${row} × ${sp} = ${row * sp} m`]];
  },
};

VIZ.n0p3_lerp = {
  ...STEP,
  title: 'Reading between two dots',
  eq: 'value = a + f × (b − a)  ·  f = how far across, from 0 to 1',
  note: 'You know the height at two grid points, a and b. In between you assume the ground runs in a straight line. f says how far across you are: 0 is at a, 1 is at b, 0.5 is halfway. Move f and check the answer in your head first.',
  h: 300,
  params: [
    { k: 'a', label: 'Height a', min: 0, max: 100, val: 20, step: 5, unit: ' m' },
    { k: 'b', label: 'Height b', min: 0, max: 100, val: 30, step: 5, unit: ' m' },
    { k: 'f', label: 'How far across f', min: 0, max: 1, val: 0.3, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const a = Number(P.a), b = Number(P.b), f = Number(P.f), v = lerp(a, b, f);
    c.resize(); c.bg(); c.view(-0.25, 1.3, -16, 118, false);
    ground(c, -0.1, 1.1);
    c.path([[0, 0], [0, a]], MUTED, 1.5); c.path([[1, 0], [1, b]], MUTED, 1.5);
    c.path([[0, a], [1, b]], LESSON, 2.5);
    c.dot(0, a, 6, BACK); c.dot(1, b, 6, BACK);
    c.txt(c.X(0) - 10, c.Y(a) - 8, `a = ${a}`, BACK, 13, 'right');
    c.txt(c.X(1) + 10, c.Y(b) - 8, `b = ${b}`, BACK, 13, 'left');
    c.path([[f, 0], [f, v]], 'rgba(240,136,62,.6)', 1.5); c.dot(f, v, 7, FORCE);
    c.txt(c.X(f), c.Y(v) - 26, `${v.toFixed(1)} m`, FORCE, 14, 'center');
    c.txt(c.X(0), c.Y(0) + 8, 'f = 0', MUTED, 12, 'center'); c.txt(c.X(1), c.Y(0) + 8, 'f = 1', MUTED, 12, 'center');
    if (f > 0.12 && f < 0.88) c.txt(c.X(f), c.Y(0) + 8, `f = ${f.toFixed(2)}`, FORCE, 12, 'center');
  },
  stats(_S: any, P: any) {
    const a = Number(P.a), b = Number(P.b), f = Number(P.f);
    return [['a + f × (b − a)', `${a} + ${f.toFixed(2)} × (${b} − ${a}) = ${lerp(a, b, f).toFixed(2)} m`]];
  },
};

VIZ.n0p3_bilinear = {
  ...STEP,
  title: 'Two directions: across, then down',
  eq: 'top = across the top row  ·  bottom = across the bottom row  ·  value = between top and bottom',
  note: 'The square is one grid cell with a height at each corner (the grid from your test). First go across the top row and across the bottom row by the same amount, x. That gives the two purple dots. Then go down between them by y. At a corner you get that corner\'s value exactly.',
  h: 380,
  params: [
    { k: 'x', label: 'x across', min: 0, max: 1, val: 0.25, step: 0.05 },
    { k: 'y', label: 'y down', min: 0, max: 1, val: 0.5, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const x = Number(P.x), y = Number(P.y), grd = [[0, 10], [20, 30]], r = bilinear(grd, x, y);
    c.resize(); c.bg(); c.view(-0.75, 1.75, -1.3, 0.3, true);
    const ctx = c.ctx, N = 24;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const v = bilinear(grd, (i + 0.5) / N, (j + 0.5) / N).value;
      ctx.fillStyle = shade(v, 0, 30, 0.45); ctx.fillRect(c.X(i / N), c.Y(-j / N), c.X((i + 1) / N) - c.X(i / N) + 0.5, c.Y(-(j + 1) / N) - c.Y(-j / N) + 0.5);
    }
    c.path([[0, 0], [1, 0], [1, -1], [0, -1], [0, 0]], 'rgba(255,255,255,.4)', 1.5);
    const corner = (cx: number, cy: number, v: number, al: CanvasTextAlign) => { c.dot(cx, -cy, 5, WHITE); c.txt(c.X(cx) + (al === 'left' ? 10 : -10), c.Y(-cy) - 8, String(v), WHITE, 14, al); };
    corner(0, 0, 0, 'right'); corner(1, 0, 10, 'left'); corner(0, 1, 20, 'right'); corner(1, 1, 30, 'left');
    c.path([[x, 0], [x, -1]], 'rgba(157,140,255,.55)', 1.5);
    c.dot(x, 0, 6, LESSON); c.dot(x, -1, 6, LESSON);
    c.txt(c.X(x), c.Y(0) - 24, `top ${r.top.toFixed(1)}`, LESSON, 13, 'center');
    c.txt(c.X(x), c.Y(-1) + 10, `bottom ${r.bottom.toFixed(1)}`, LESSON, 13, 'center');
    c.dot(x, -y, 8, FORCE);
    const right = x < 0.5;
    c.txt(c.X(x) + (right ? 14 : -14), c.Y(-y) - 8, `${r.value.toFixed(2)}`, FORCE, 15, right ? 'left' : 'right');
  },
  stats(_S: any, P: any) {
    const x = Number(P.x), y = Number(P.y), r = bilinear([[0, 10], [20, 30]], x, y);
    return [['Top row: 0 → 10', `0 + ${x.toFixed(2)} × 10 = ${r.top.toFixed(2)}`], ['Bottom row: 20 → 30', `20 + ${x.toFixed(2)} × 10 = ${r.bottom.toFixed(2)}`], ['Down between them', `${r.top.toFixed(2)} + ${y.toFixed(2)} × ${(r.bottom - r.top).toFixed(2)} = ${r.value.toFixed(2)}`]];
  },
};

VIZ.n0p3_cell = {
  ...STEP,
  title: 'From metres to a grid cell',
  eq: 'p = x ÷ spacing  ·  cell i = the whole part of p  ·  f = p − i',
  note: 'The posts are grid points, one every "spacing" metres. Divide your position by the spacing. The whole-number part says which cell you are in (the post on your left); what is left over is f, how far across that cell you are. f is the number interpolation needs.',
  h: 250,
  params: [
    { k: 'x', label: 'Position x', min: 0, max: 175, val: 100, step: 1, unit: ' m' },
    { k: 'sp', label: 'Spacing', min: 15, max: 50, val: 30, step: 5, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const x = Number(P.x), sp = Number(P.sp), { i, f } = cellOf(x, sp);
    c.resize(); c.bg(); c.view(-8, 190, -3, 3, false);
    ground(c, 0, 182);
    box(c, i * sp, -0.5, sp, 1, 'rgba(157,140,255,.2)', 'rgba(0,0,0,0)');
    for (let k = 0; k * sp <= 182; k++) { c.path([[k * sp, -0.6], [k * sp, 0.6]], k === i ? LESSON : MUTED, k === i ? 2.5 : 1.5); c.txt(c.X(k * sp), c.Y(-0.8), `${k}`, k === i ? LESSON : MUTED, 12, 'center'); }
    c.txt(c.X(-6), c.Y(-0.8), 'point', MUTED, 11, 'right');
    c.dot(x, 0, 7, FORCE); c.txt(c.X(x), c.Y(0.9) - 16, `x = ${x} m`, FORCE, 13, 'center');
    c.txt(c.X(95), c.Y(2.6), `${x} ÷ ${sp} = ${(x / sp).toFixed(3)}  →  cell ${i}, f = ${f.toFixed(3)}`, WHITE, 14, 'center');
  },
  stats(_S: any, P: any) {
    const x = Number(P.x), sp = Number(P.sp), { i, f } = cellOf(x, sp);
    return [['p = x ÷ spacing', (x / sp).toFixed(3)], ['Cell i', `${i} (between points ${i} and ${i + 1})`], ['f', f.toFixed(3)]];
  },
};

VIZ.n0p3_ridge = {
  ...STEP,
  title: 'Make your own ridge',
  eq: 'height = base + tilt × x + A × exp(−x² ÷ (2w²))',
  note: 'A slice through a made-up ridge. The bump is the bell curve shape you met with random nudges: A is how tall it is and w how wide. The tilt makes one side of the valley higher than the other. Move the probe and read the height. One width from the crest, the bump is 0.61 of its full height.',
  h: 320,
  params: [
    { k: 'A', label: 'Ridge height A', min: 0, max: 500, val: 300, step: 10, unit: ' m' },
    { k: 'w', label: 'Width w', min: 150, max: 1200, val: 500, step: 50, unit: ' m' },
    { k: 't', label: 'Tilt', min: -0.05, max: 0.05, val: 0, step: 0.01 },
    { k: 'p', label: 'Probe x', min: -2000, max: 2000, val: 500, step: 50, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const A = Number(P.A), w = Number(P.w), t = Number(P.t), p = Number(P.p);
    c.resize(); c.bg(); c.view(-2200, 2200, -80, 820, false);
    const pts: [number, number][] = []; for (let x = -2000; x <= 2000; x += 20) pts.push([x, ridgeHeight(x, A, w, 200, t)]);
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(63,185,80,.12)'; ctx.beginPath(); ctx.moveTo(c.X(-2000), c.Y(0));
    for (const q of pts) ctx.lineTo(c.X(q[0]), c.Y(q[1])); ctx.lineTo(c.X(2000), c.Y(0)); ctx.closePath(); ctx.fill(); ctx.restore();
    c.path(pts, UP, 2.5); ground(c, -2200, 2200);
    c.path([[-2000, 200], [2000, 200]], 'rgba(200,210,225,.25)', 1);
    c.txt(c.X(-2000), c.Y(200) + 4, 'base 200 m', MUTED, 11, 'left');
    for (const x of [-2000, -1000, 0, 1000, 2000]) c.txt(c.X(x), c.Y(0) + 6, `${x}`, MUTED, 11, 'center');
    const hp = ridgeHeight(p, A, w, 200, t);
    c.path([[p, 0], [p, hp]], 'rgba(240,136,62,.6)', 1.5); c.dot(p, hp, 7, FORCE);
    c.txt(c.X(p) + (p < 1200 ? 10 : -10), c.Y(hp) - 26, `${hp.toFixed(0)} m`, FORCE, 13, p < 1200 ? 'left' : 'right');
  },
  stats(_S: any, P: any) {
    const A = Number(P.A), w = Number(P.w), t = Number(P.t), p = Number(P.p);
    return [['Bump at the probe', `${A} × exp(−${p}² ÷ (2 × ${w}²)) = ${(A * Math.exp(-(p * p) / (2 * w * w))).toFixed(1)} m`], ['Height at the probe', `${ridgeHeight(p, A, w, 200, t).toFixed(1)} m`]];
  },
};

VIZ.n0p3_dragvec = {
  ...STEP,
  title: 'Drag always points against the motion',
  eq: 'speed s = √(vx² + vy²)  ·  drag x = −k × s × vx  ·  drag y = −k × s × vy',
  note: 'Green is the package\'s velocity. Orange is the drag, always pointing straight back against it, and longer at higher speed. The thin arrows split the drag into a sideways part and an up part. Notice both parts use the whole speed s, not just their own direction.',
  h: 360,
  params: [
    { k: 'vx', label: 'Forward vx', min: 0, max: 30, val: 20, step: 1, unit: ' m/s' },
    { k: 'vy', label: 'Up vy', min: -30, max: 5, val: -15, step: 1, unit: ' m/s' },
    { k: 'k', label: 'Drag k', min: 0, max: 0.03, val: 0.01, step: 0.002 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const vx = Number(P.vx), vy = Number(P.vy), k = Number(P.k), s = Math.hypot(vx, vy), dx = -k * s * vx, dy = -k * s * vy;
    c.resize(); c.bg(); c.view(-14, 34, -34, 14, true);
    c.dot(0, 0, 7, WHITE);
    arrow(c, 0, 0, vx, vy, UP, `velocity ${s.toFixed(1)} m/s`, 3, 1);
    const sc = Math.min(2.5, 14 / Math.max(Math.hypot(dx, dy), 1e-9));
    if (Math.hypot(dx, dy) > 0.05) {
      arrow(c, 0, 0, dx * sc, dy * sc, FORCE, `drag ${Math.hypot(dx, dy).toFixed(2)} m/s²`, 3.5, -1);
      arrow(c, 0, 0, dx * sc, 0, 'rgba(240,136,62,.6)', undefined, 1.5);
      arrow(c, dx * sc, 0, dx * sc, dy * sc, 'rgba(240,136,62,.6)', undefined, 1.5);
    }
    arrow(c, 0, -0.5, 0, -0.5 - G, RED, 'gravity 9.81', 2, -1);
  },
  stats(_S: any, P: any) {
    const vx = Number(P.vx), vy = Number(P.vy), k = Number(P.k), [ax, ay] = dragAccel(vx, vy, k), s = Math.hypot(vx, vy);
    return [['Speed s', `√(${vx}² + ${vy}²) = ${s.toFixed(2)} m/s`], ['ax = −k s vx', `${ax.toFixed(2)} m/s²`], ['ay = −g − k s vy', `${ay.toFixed(2)} m/s²`]];
  },
};

VIZ.n0p3_dropstep = {
  ...STEP,
  title: 'Stepping the fall',
  eq: 'each step:  x += vx dt,  y += vy dt,  then  vx += ax dt,  vy += ay dt',
  note: 'From 100 m up. The grey curve is the exact fall with no air. The orange dots are your stepped fall, one dot per step. With drag at 0 the dots should sit on the grey curve; with big steps they drift off. Turn drag on and the package lands much shorter.',
  h: 340,
  params: [
    { k: 'v', label: 'Forward speed', min: 5, max: 30, val: 20, step: 1, unit: ' m/s' },
    { k: 'k', label: 'Drag k', min: 0, max: 0.05, val: 0, step: 0.005 },
    { k: 'dt', label: 'Step dt', min: 0.05, max: 1, val: 0.5, step: 0.05, unit: ' s' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const v = Number(P.v), k = Number(P.k), dt = Number(P.dt), ex = noDrag(100, v), run = dropPath(100, v, k, dt);
    c.resize(); c.bg(); c.view(-8, 150, -14, 118, false);
    ground(c, -8, 150);
    for (let m = 0; m <= 140; m += 20) c.txt(c.X(m), c.Y(0) + 6, `${m}`, MUTED, 11, 'center');
    const e: [number, number][] = []; for (let t = 0; t <= ex.t; t += 0.02) e.push([v * t, 100 - 0.5 * G * t * t]); e.push([ex.range, 0]);
    c.path(e, 'rgba(200,210,225,.6)', 2);
    run.pts.forEach(p => c.dot(p[0], p[1], 3.5, FORCE));
    c.dot(0, 100, 6, WHITE); c.txt(c.X(0) + 10, c.Y(100) - 20, 'release, 100 m up', WHITE, 12, 'left');
    c.txt(c.X(ex.range), c.Y(0) - 22, `exact ${ex.range.toFixed(1)} m`, MUTED, 12, 'center');
    if (Math.abs(run.range - ex.range) > 6) c.txt(c.X(run.range), c.Y(0) - 22, `${run.range.toFixed(1)} m`, FORCE, 12, 'center');
  },
  stats(_S: any, P: any) {
    const v = Number(P.v), k = Number(P.k), dt = Number(P.dt), ex = noDrag(100, v), run = dropPath(100, v, k, dt);
    return [['Exact, no drag', `${ex.range.toFixed(3)} m in ${ex.t.toFixed(3)} s`], ['Your steps', `${run.range.toFixed(3)} m in ${run.t.toFixed(3)} s`], ['Difference', `${(run.range - ex.range).toFixed(3)} m`]];
  },
};

VIZ.n0p3_bisect = {
  ...STEP,
  title: 'Halving the guess',
  eq: 'try the middle  ·  landed short → release later  ·  landed long → release earlier',
  note: 'The pad is at 200 m. The release point is somewhere between 0 and 200 m. Each halving tries the middle of what is left, simulates the drop, and throws away the half that cannot be right. Add halvings and watch the purple bracket shrink around the answer.',
  h: 320,
  params: [{ k: 'n', label: 'Halvings', min: 0, max: 12, val: 2, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const n = Number(P.n), b = bisectRelease(200, 100, 20, 0.01, n), last = b.steps[b.steps.length - 1];
    c.resize(); c.bg(); c.view(-10, 230, -30, 125, false);
    ground(c, -10, 230); c.path([[194, 0], [206, 0]], UP, 6); c.txt(c.X(200), c.Y(0) + 8, 'pad', UP, 12, 'center');
    b.steps.forEach((s, i) => { if (i < b.steps.length - 1) c.dot(s.mid, 100, 3, 'rgba(200,210,225,.45)'); });
    box(c, last.lo, -14, last.hi - last.lo, 6, 'rgba(157,140,255,.5)', LESSON);
    c.txt(c.X((last.lo + last.hi) / 2), c.Y(-14) + 4, `bracket ${(last.hi - last.lo).toFixed(2)} m wide`, LESSON, 12, 'center');
    const path = dropPath(100, 20, 0.01, 0.05).pts.map(p => [p[0] + last.mid, p[1]] as [number, number]);
    c.path(path, FORCE, 2); c.dot(last.mid, 100, 6, WHITE);
    c.txt(c.X(last.mid), c.Y(100) - 24, `try ${last.mid.toFixed(2)} m`, WHITE, 12, 'center');
    const off = last.land - 200;
    c.txt(c.X(-8), c.Y(124), `lands ${Math.abs(off).toFixed(2)} m ${off < 0 ? 'short' : 'long'}`, off < 0 ? GOLD : BACK, 13, 'left');
  },
  stats(_S: any, P: any) {
    const b = bisectRelease(200, 100, 20, 0.01, Number(P.n)), last = b.steps[b.steps.length - 1];
    return [['Bracket', `${last.lo.toFixed(2)} to ${last.hi.toFixed(2)} m`], ['Width', `200 ÷ 2^${Number(P.n)} = ${(last.hi - last.lo).toFixed(3)} m`], ['True answer', `${b.exact.toFixed(2)} m`]];
  },
};

VIZ.n0p3_power = {
  ...STEP,
  title: 'Too slow wastes energy, too fast wastes more',
  eq: 'power P = P0 + c × v³  ·  energy per km = P × (1000 ÷ v) ÷ 3600  Wh',
  note: 'Top: power climbs with speed cubed. Bottom: energy for each kilometre. Fly slowly and you spend a long time paying P0 just to stay up; fly fast and drag eats you. The bottom of the U is the cheapest speed. Move the dot.',
  h: 420,
  params: [
    { k: 'v', label: 'Air speed v', min: 4, max: 30, val: 15, step: 1, unit: ' m/s' },
    { k: 'P0', label: 'Staying-up power P0', min: 100, max: 800, val: 400, step: 50, unit: ' W' },
    { k: 'cc', label: 'Drag factor c', min: 0.05, max: 0.3, val: 0.1, step: 0.01 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const v = Number(P.v), P0 = Number(P.P0), cc = Number(P.cc), vb = bestSpeed(P0, cc);
    c.resize(); c.bg();
    const H = c.H, half = H / 2;
    const top = c.pads(56, 20, 26, half + 14);
    c.view(0, 31, 0, 4000, false);
    c.path([[0, 0], [31, 0]], MUTED, 1.2); c.path([[0, 0], [0, 4000]], MUTED, 1.2);
    for (const p of [1000, 2000, 3000, 4000]) c.txt(c.X(0) - 6, c.Y(p) - 6, `${p}`, MUTED, 10, 'right');
    c.txt(c.X(0) + 6, c.Y(4000) - 4, 'power, W', MUTED, 11, 'left');
    const pp: [number, number][] = []; for (let s = 0; s <= 31; s += 0.25) pp.push([s, Math.min(powerW(s, P0, cc), 4000)]);
    c.path(pp, FORCE, 2.5); c.dot(v, Math.min(powerW(v, P0, cc), 4000), 6, WHITE);
    c.txt(c.X(v) + 10, c.Y(Math.min(powerW(v, P0, cc), 4000)) - 4, `${powerW(v, P0, cc).toFixed(0)} W`, WHITE, 12, 'left');
    c.unpad(top);
    const bot = c.pads(56, 20, half + 14, 30);
    c.view(0, 31, 0, 80, false);
    c.path([[0, 0], [31, 0]], MUTED, 1.2); c.path([[0, 0], [0, 80]], MUTED, 1.2);
    for (const p of [20, 40, 60]) c.txt(c.X(0) - 6, c.Y(p) - 6, `${p}`, MUTED, 10, 'right');
    for (let s = 5; s <= 30; s += 5) c.txt(c.X(s), c.Y(0) + 5, `${s}`, MUTED, 10, 'center');
    c.txt(c.X(0) + 6, c.Y(80) - 4, 'energy per km, Wh', MUTED, 11, 'left');
    c.txt(c.X(31), c.Y(0) - 16, 'air speed, m/s', MUTED, 11, 'right');
    const ep: [number, number][] = []; for (let s = 2; s <= 31; s += 0.25) ep.push([s, Math.min(whPerKm(s, P0, cc), 80)]);
    c.path(ep, LESSON, 2.5);
    c.path([[vb, 0], [vb, whPerKm(vb, P0, cc)]], 'rgba(63,185,80,.6)', 1.2);
    c.txt(c.X(vb), c.Y(whPerKm(vb, P0, cc)) + 8, `best ${vb.toFixed(1)}`, UP, 11, 'center');
    c.dot(v, Math.min(whPerKm(v, P0, cc), 80), 6, WHITE);
    c.txt(c.X(v) + 10, c.Y(Math.min(whPerKm(v, P0, cc), 80)) - 18, `${whPerKm(v, P0, cc).toFixed(1)} Wh/km`, WHITE, 12, 'left');
    c.unpad(bot);
  },
  stats(_S: any, P: any) {
    const v = Number(P.v), P0 = Number(P.P0), cc = Number(P.cc);
    return [['Power', `${P0} + ${cc} × ${v}³ = ${powerW(v, P0, cc).toFixed(1)} W`], ['Energy per km', `${whPerKm(v, P0, cc).toFixed(2)} Wh`], ['Cheapest speed', `${bestSpeed(P0, cc).toFixed(1)} m/s`]];
  },
};

VIZ.n0p3_windtri = {
  ...STEP,
  title: 'What the drone must fly to hold its track',
  eq: 'ground velocity = air velocity + wind  →  air velocity = ground velocity − wind',
  note: 'White is where you want to go over the ground: east along the route. Blue is the wind. Purple is what the drone must fly through the air so that purple + blue = white. A headwind (180°) makes purple longer; a crosswind (90°) makes the drone point partly into it. Power uses the purple length.',
  h: 380,
  params: [
    { k: 'g', label: 'Ground speed wanted', min: 5, max: 25, val: 15, step: 1, unit: ' m/s' },
    { k: 'w', label: 'Wind speed', min: 0, max: 12, val: 8, step: 1, unit: ' m/s' },
    { k: 'd', label: 'Wind blows towards', min: 0, max: 180, val: 90, step: 15, unit: '°' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const gs = Number(P.g), w = Number(P.w), d = Number(P.d), wind: [number, number] = [w * Math.cos(rad(d)), w * Math.sin(rad(d))], a = airVelocity([gs, 0], wind);
    c.resize(); c.bg(); c.view(-4, 40, -16, 16, true);
    c.dot(0, 0, 5, WHITE);
    arrow(c, 0, 0, gs, 0, WHITE, `ground ${gs} m/s`, 3, a[1] < 0 ? 1 : -1);
    arrow(c, 0, 0, a[0], a[1], LESSON, `air ${Math.hypot(a[0], a[1]).toFixed(1)} m/s`, 3.5, a[1] >= 0 ? 1 : -1);
    if (w > 0) arrow(c, a[0], a[1], gs, 0, BACK, `wind ${w} m/s`, 2.5, a[1] >= 0 ? 1 : -1);
  },
  stats(_S: any, P: any) {
    const gs = Number(P.g), w = Number(P.w), d = Number(P.d), wind: [number, number] = [w * Math.cos(rad(d)), w * Math.sin(rad(d))], a = airVelocity([gs, 0], wind), va = Math.hypot(a[0], a[1]);
    return [['Air speed', `${va.toFixed(2)} m/s`], ['Power at P0 = 400, c = 0.1', `${powerW(va).toFixed(0)} W`], ['Energy for 5 km', `${legWh(5000, gs, wind).wh.toFixed(1)} Wh`]];
  },
};

VIZ.n0p3_battery = {
  ...STEP,
  title: 'A week of sun, a battery and three flights a day',
  eq: 'every hour: charge += panel W × 0.9, capped at the battery size  ·  each flight takes 300 Wh',
  note: 'The yellow hills are the sunshine each day; days 3 to 5 are cloudy. The purple line is the battery charge. Each flight at 9:00, 12:00 and 15:00 takes 300 Wh; a red mark is a flight the drone could not fly. Find a panel and battery that never show red.',
  h: 340,
  params: [
    { k: 'area', label: 'Panel area', min: 0.5, max: 5, val: 1.5, step: 0.25, unit: ' m²' },
    { k: 'cap', label: 'Battery size', min: 200, max: 3000, val: 1200, step: 100, unit: ' Wh' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const area = Number(P.area), cap = Number(P.cap), r = weekSim(area, cap);
    c.resize(); c.bg(); c.view(-4, 172, -260, 3300, false);
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(227,179,65,.18)'; ctx.beginPath(); ctx.moveTo(c.X(0), c.Y(0));
    for (let h = 0; h <= 168; h += 0.5) ctx.lineTo(c.X(h), c.Y(irradiance(h) * 2.4)); ctx.lineTo(c.X(168), c.Y(0)); ctx.closePath(); ctx.fill(); ctx.restore();
    ground(c, 0, 168);
    for (let d = 0; d < 7; d++) c.txt(c.X(d * 24 + 12), c.Y(0) + 6, `day ${d + 1}`, MUTED, 11, 'center');
    c.path([[0, cap], [168, cap]], 'rgba(157,140,255,.35)', 1);
    c.path(r.series.map((v, i) => [i + 1, v] as [number, number]), LESSON, 2.5);
    for (const m of r.misses) c.dot(m, 60, 5, RED);
    c.txt(c.X(168), c.Y(cap) - 18, `battery ${cap} Wh`, LESSON, 11, 'right');
    c.txt(c.X(2), c.Y(3250), r.missed ? `${r.missed} flight${r.missed > 1 ? 's' : ''} missed` : 'no flights missed', r.missed ? RED : UP, 13, 'left');
  },
  stats(_S: any, P: any) {
    const area = Number(P.area), cap = Number(P.cap), r = weekSim(area, cap);
    return [['Panel at full sun', `${area} × 0.2 × 1000 = ${panelW(area, 0.2, 1000).toFixed(0)} W`], ['Missed flights', `${r.missed} of 21`], ['Lowest charge', `${r.low.toFixed(0)} Wh, day ${Math.floor(r.lowHour / 24) + 1}`], ['Price', n0(kitCost(area, cap))]];
  },
};

VIZ.n0p3_gridsearch = {
  ...STEP,
  title: 'Try every pair, keep the cheapest that works',
  eq: 'for each panel size, for each battery size: simulate the week  ·  keep it if no flight is missed  ·  pick the cheapest',
  note: 'Every square is one full week simulated. Green squares never miss a flight; grey ones do. The gold ring is the cheapest green square, using example prices of 250 per m² of panel and 0.4 per Wh of battery. Ask for more flights or bigger flights and the green region shrinks.',
  h: 380,
  params: [
    { k: 'e', label: 'Energy per flight', min: 200, max: 400, val: 300, step: 20, unit: ' Wh' },
    { k: 'n', label: 'Flights per day', min: 2, max: 4, val: 3, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const e = Number(P.e), n = Number(P.n), r = gridSearch(e, n);
    c.pads(64, 16, 16, 40);
    c.resize(); c.bg(); c.view(0.375, 5.125, 150, 3050, false);
    const dw = 0.25, dc = 100;
    AREAS.forEach((a, i) => CAPS.forEach((cap, j) => {
      const sx = c.X(a - dw / 2) + 1, sy = c.Y(cap + dc / 2) + 1;
      c.ctx.fillStyle = r.ok[i][j] ? 'rgba(63,185,80,.55)' : 'rgba(120,130,145,.25)';
      c.ctx.fillRect(sx, sy, c.X(a + dw / 2) - sx - 1, c.Y(cap - dc / 2) - sy - 1);
    }));
    for (const a of [1, 2, 3, 4, 5]) c.txt(c.X(a), c.Y(150) + 5, `${a}`, MUTED, 11, 'center');
    c.txt(c.X(5.125), c.Y(150) + 20, 'panel area, m²', MUTED, 11, 'right');
    for (const cap of [500, 1000, 1500, 2000, 2500]) c.txt(c.X(0.375) - 6, c.Y(cap) - 6, `${cap}`, MUTED, 10, 'right');
    c.txt(c.X(0.375) - 6, c.Y(3000) - 6, 'Wh', MUTED, 10, 'right');
    if (r.best) {
      c.ctx.save(); c.ctx.strokeStyle = GOLD; c.ctx.lineWidth = 3; c.ctx.beginPath(); c.ctx.arc(c.X(r.best.area), c.Y(r.best.cap), 11, 0, 7); c.ctx.stroke(); c.ctx.restore();
    }
  },
  stats(_S: any, P: any) {
    const r = gridSearch(Number(P.e), Number(P.n)), tried = AREAS.length * CAPS.length, good = r.ok.flat().filter(Boolean).length;
    return [['Pairs tried', `${AREAS.length} × ${CAPS.length} = ${tried}`], ['Pairs that work', `${good}`], ['Cheapest', r.best ? `${r.best.area} m², ${r.best.cap} Wh, price ${n0(r.best.cost)}` : 'none works']];
  },
};

VIZ.n0p3_drift = {
  ...STEP,
  title: 'Jitter and drift',
  eq: 'jitter: a fresh error every second  ·  drift: error = r × old error + small nudge,  r = exp(−dt ÷ τ)',
  note: 'Both lines are GPS errors over 200 seconds with the same spread σ. The blue one is fresh every second: it jitters. The orange one remembers its last value: it wanders slowly and stays off to one side for a while. Raise the correlation time τ and the wander gets slower. Real GPS behaves like the orange line.',
  h: 340,
  params: [
    { k: 's', label: 'Spread σ', min: 1, max: 6, val: 3, step: 0.5, unit: ' m' },
    { k: 'tau', label: 'Correlation time τ', min: 2, max: 120, val: 30, step: 2, unit: ' s' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const s = Number(P.s), tau = Number(P.tau), j = jitterNoise(200, s), d = driftNoise(200, s, tau);
    const top = 3.6 * s;
    c.resize(); c.bg(); c.view(-6, 214, -top, top, false);
    c.path([[0, 0], [200, 0]], MUTED, 1.2);
    c.path([[0, s], [200, s]], 'rgba(227,179,65,.35)', 1); c.path([[0, -s], [200, -s]], 'rgba(227,179,65,.35)', 1);
    c.txt(c.X(202), c.Y(s) - 7, '+σ', GOLD, 11, 'left'); c.txt(c.X(202), c.Y(-s) - 7, '−σ', GOLD, 11, 'left');
    c.path(j.map((v, i) => [i, v + 0] as [number, number]), 'rgba(88,166,255,.75)', 1.2);
    c.path(d.map((v, i) => [i, v] as [number, number]), FORCE, 2.5);
    for (const t of [0, 50, 100, 150, 200]) c.txt(c.X(t), c.Y(-top) - 14, `${t} s`, MUTED, 11, 'center');
    c.legend([['jitter', BACK], ['drift', FORCE]]);
  },
  stats(_S: any, P: any) {
    const tau = Number(P.tau);
    return [['Share kept each second r', `exp(−1 ÷ ${tau}) = ${memoryShare(1, tau).toFixed(3)}`], ['Fresh nudge each second', `${(Number(P.s) * Math.sqrt(1 - memoryShare(1, tau) ** 2)).toFixed(2)} m`]];
  },
};

VIZ.n0p3_windlines = {
  ...STEP,
  title: 'Each leg draws a line; the wind is where they cross',
  eq: 'wind = ground velocity − air velocity  ·  you know the air velocity and the track direction, not the ground speed',
  note: 'This is a map of possible winds: the centre is no wind. Each leg says "the wind lies somewhere on this line". Two legs on different headings give two lines, and they cross at the wind (white ring is the true wind). Bring the headings together and the lines turn parallel. Add track error and see how far the crossing moves.',
  h: 400,
  params: [
    { k: 'h2', label: 'Second heading', min: 5, max: 180, val: 90, step: 5, unit: '°' },
    { k: 'err', label: 'Track error', min: 0, max: 5, val: 0, step: 0.5, unit: '°' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const h2 = Number(P.h2), err = Number(P.err), va = 15, W: [number, number] = [-5, 5];
    const t1 = trackDeg(0, va, W) + err, t2 = trackDeg(h2, va, W) - err;
    const a1 = unitAt(0).map(q => q * va) as [number, number], a2 = unitAt(h2).map(q => q * va) as [number, number];
    const u1 = unitAt(t1), u2 = unitAt(t2), est = windFromTracks(a1, u1, a2, u2);
    c.resize(); c.bg(); c.view(-15, 15, -12, 14, true);
    c.path([[-15, 0], [15, 0]], 'rgba(200,210,225,.2)', 1); c.path([[0, -12], [0, 14]], 'rgba(200,210,225,.2)', 1);
    c.txt(c.X(15), c.Y(0) + 4, 'wind east', MUTED, 11, 'right'); c.txt(c.X(0) + 6, c.Y(14), 'wind north', MUTED, 11, 'left');
    const line = (a: [number, number], u: [number, number], col: string) => c.path([[-40 * u[0] - a[0], -40 * u[1] - a[1]], [40 * u[0] - a[0], 40 * u[1] - a[1]]], col, 2.5);
    c.clip(c.pad.l, c.pad.t, c.W - c.pad.l - c.pad.r, c.H - c.pad.t - c.pad.b, () => { line(a1, u1, BACK); line(a2, u2, FORCE); });
    c.ctx.save(); c.ctx.strokeStyle = WHITE; c.ctx.lineWidth = 2; c.ctx.beginPath(); c.ctx.arc(c.X(W[0]), c.Y(W[1]), 9, 0, 7); c.ctx.stroke(); c.ctx.restore();
    if (est && Math.hypot(est[0], est[1]) < 40) { c.dot(est[0], est[1], 5, GOLD); if (Math.abs(est[0]) < 15 && Math.abs(est[1]) < 13) c.txt(c.X(est[0]) + 12, c.Y(est[1]) + 4, `found (${est[0].toFixed(1)}, ${est[1].toFixed(1)})`, GOLD, 12, 'left'); }
    c.txt(c.W - c.pad.r - 4, c.H - c.pad.b - 40, 'leg 1, heading 0°', BACK, 12, 'right');
    c.txt(c.W - c.pad.r - 4, c.H - c.pad.b - 22, `leg 2, heading ${h2}°`, FORCE, 12, 'right');
  },
  stats(_S: any, P: any) {
    const h2 = Number(P.h2), err = Number(P.err), va = 15, W: [number, number] = [-5, 5];
    const a1 = unitAt(0).map(q => q * va) as [number, number], a2 = unitAt(h2).map(q => q * va) as [number, number];
    const est = windFromTracks(a1, unitAt(trackDeg(0, va, W) + err), a2, unitAt(trackDeg(h2, va, W) - err));
    return [['True wind', '(−5.0, 5.0) m/s'], ['Found', est ? `(${est[0].toFixed(2)}, ${est[1].toFixed(2)}) m/s` : 'lines parallel: no answer'], ['Error', est ? `${Math.hypot(est[0] - W[0], est[1] - W[1]).toFixed(2)} m/s` : '—']];
  },
};

VIZ.n0p3_misschart = {
  ...STEP,
  title: 'Miss against flight number',
  eq: 'next miss = (1 − k a) × this miss  ·  shrinks only while 0 < k a < 2',
  note: 'Each bar is one flight\'s miss, above the line for long and below for short. a is how much the landing moves for each metre you move the release (0.8 means your fall model is 20% off). k is your correction gain. Between k a = 1 and 2 the bars flip side but still shrink; past 2 they flip and grow.',
  h: 320,
  params: [
    { k: 'k', label: 'Gain k', min: 0.1, max: 3.2, val: 1, step: 0.1 },
    { k: 'a', label: 'Model factor a', min: 0.4, max: 1.2, val: 0.8, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const k = Number(P.k), a = Number(P.a), m = missSeq(k, a, 10, 12), top = clamp(Math.max(...m.map(Math.abs)) * 1.25, 12.5, 45);
    c.resize(); c.bg(); c.view(0.2, 12.8, -top, top, false);
    c.path([[0.4, 0], [12.6, 0]], MUTED, 1.2);
    m.forEach((v, i) => {
      const vv = clamp(v, -top, top), grow = Math.abs(1 - k * a) > 1;
      box(c, i + 0.7, Math.min(0, vv), 0.6, Math.abs(vv), grow ? RED : Math.abs(1 - k * a) < 1e-9 ? UP : LESSON, 'rgba(0,0,0,0)');
      c.txt(c.X(i + 1), c.Y(0) + (v >= 0 ? 4 : -16), `${i + 1}`, MUTED, 10, 'center');
    });
    c.txt(c.X(0.4), c.Y(top) + 4, `k a = ${(k * a).toFixed(2)}   multiplier ${(1 - k * a).toFixed(2)}`, WHITE, 13, 'left');
  },
  stats(_S: any, P: any) {
    const k = Number(P.k), a = Number(P.a), m = missSeq(k, a, 10, 5);
    return [['First misses, m', m.map(v => v.toFixed(2)).join(', ')], ['Loop', Math.abs(1 - k * a) < 1 ? 'converges' : 'diverges'], ['Largest safe k', `2 ÷ ${a} = ${(2 / a).toFixed(2)}`]];
  },
};

VIZ.n0p3_histogram = {
  ...STEP,
  title: '1,000 landings in one picture',
  eq: 'bar height = how many flights missed by that much  ·  95th percentile = the miss that 95% of flights beat',
  note: 'Each bar counts flights whose miss distance fell in that bin. Most land close, a few land far out: the shape leans to the right. The white line is the mean, the gold line the 95th percentile. Plan the pad for the gold line, not the white one. Change the bin width: the data stay the same, only the picture changes.',
  h: 340,
  params: [
    { k: 's', label: 'Spread σ in each direction', min: 0.5, max: 4, val: 2, step: 0.5, unit: ' m' },
    { k: 'bw', label: 'Bin width', min: 0.25, max: 2, val: 0.5, step: 0.25, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const s = Number(P.s), bw = Number(P.bw), xs = missDistances(1000, s), xmax = 4.5 * s;
    const nb = Math.ceil(xmax / bw), bins = new Array(nb).fill(0);
    for (const x of xs) { const b = Math.floor(x / bw); if (b < nb) bins[b]++; }
    const top = Math.max(...bins) * 1.3;
    c.resize(); c.bg(); c.view(-0.03 * xmax, xmax, -top * 0.08, top, false);
    bins.forEach((n, i) => box(c, i * bw, 0, bw * 0.94, n, 'rgba(157,140,255,.6)', 'rgba(0,0,0,0)'));
    ground(c, 0, xmax);
    const step = xmax > 12 ? 4 : 2;
    for (let t = 0; t <= xmax; t += step) c.txt(c.X(t), c.Y(0) + 5, `${t} m`, MUTED, 11, 'center');
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length, p95 = percentile(xs, 95);
    c.path([[mean, 0], [mean, top * 0.86]], WHITE, 2); c.path([[p95, 0], [p95, top * 0.86]], GOLD, 2);
    c.txt(c.X(mean) - 6, c.Y(top * 0.86) - 4, `mean ${mean.toFixed(2)}`, WHITE, 12, 'right');
    c.txt(c.X(p95) + 6, c.Y(top * 0.86) - 4, `95th ${p95.toFixed(2)}`, GOLD, 12, 'left');
  },
  stats(_S: any, P: any) {
    const s = Number(P.s), xs = missDistances(1000, s), mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    return [['Mean miss', `${mean.toFixed(2)} m`], ['95th percentile', `${percentile(xs, 95).toFixed(2)} m`], ['Flights beyond the 95th', `${xs.filter(x => x > percentile(xs, 95)).length} of 1,000`]];
  },
};

VIZ.n0p3_exaggerate = {
  ...STEP,
  title: 'Stretching the hills upwards',
  eq: 'drawn height = real height × exaggeration',
  note: 'A slice through a real-sized ridge: 4 km across and 300 m tall, drawn with the same scale both ways at ×1. It looks almost flat, and a drone 20 m above it would look like it is touching. Stretch the heights to see the clearance. Only the picture changes, never the physics.',
  h: 380,
  params: [{ k: 'ex', label: 'Exaggeration', min: 1, max: 5, val: 1, step: 1, unit: '×' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const ex = Number(P.ex);
    c.resize(); c.bg(); c.view(-2100, 2100, -150, 3600, false);
    // keep the same metres-per-pixel both ways at ×1
    const pw = c.W - c.pad.l - c.pad.r, ph = c.H - c.pad.t - c.pad.b, yspan = (4200 * ph) / pw;
    c.view(-2100, 2100, -yspan * 0.08, yspan * 0.92, false);
    const pts: [number, number][] = []; for (let x = -2000; x <= 2000; x += 20) pts.push([x, ridgeHeight(x, 300, 500, 0) * ex]);
    c.path(pts, UP, 2.5); ground(c, -2100, 2100);
    const alt = 320;
    c.path([[-2000, alt * ex], [2000, alt * ex]], 'rgba(88,166,255,.8)', 2);
    c.dot(-1200, alt * ex, 5, BACK);
    c.txt(c.X(-2000), c.Y(alt * ex) - 18, 'drone at 320 m', BACK, 12, 'left');
    c.txt(c.X(2000), c.Y(0) + 6, `crest 300 m, drawn ${300 * ex} tall`, UP, 12, 'right');
  },
  stats(_S: any, P: any) { const ex = Number(P.ex); return [['Clearance', '20 m (real)'], ['Drawn clearance', `${20 * ex} units`]]; },
};
