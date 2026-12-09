/**
 * Interactive lesson pictures for project n4p3 (Clear the Air). Every widget name starts with 'n4p3_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; the formulas are exported and tested in tests/lessons_n4p3.test.ts.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, LESSON, FORCE, UP, BACK, MUTED, arrow, box, rng, gaussian } from '../lessons01.js';

export type { VizCtx };
const RED = '#f85149', GOLD = '#e3b341', TXT = '#e6edf3';

/* =============================================================== the room */

/** The waiting room used in every lesson: 8 m long, 6 m wide, 3 m high. */
export const ROOM = { L: 8, W: 6, H: 3 };
export const roomVolume = (L = ROOM.L, W = ROOM.W, H = ROOM.H) => L * W * H;
/** Seat positions (x, y) in metres, seen from above. Seat 1 is the one who coughs by default. */
export const SEATS: [number, number][] = [[1.5, 1.2], [3.0, 1.2], [4.5, 1.2], [6.5, 4.6]];
/** Two windows on the north wall (y = 6) and a door on the east wall (x = 8): [from, to] along the wall. */
export const WINDOWS: [number, number][] = [[1.0, 2.2], [5.0, 6.2]];
export const DOOR: [number, number] = [0.6, 1.5];
export const dist2 = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

VIZ.n4p3_room = {
  ...STEP,
  title: 'The waiting room, seen from above',
  eq: 'room 8 m × 6 m × 3 m  ·  volume = 8 × 6 × 3 = 144 m³',
  note: 'Blue lines on the top wall are the two windows; the green gap on the right wall is the door. The orange seat is the person who coughs. Pick a different person and read how far everyone else, and the nearest window, is from them.',
  h: 380,
  params: [{ k: 'who', label: 'Who coughs (seat 1 to 4)', min: 1, max: 4, val: 1, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const w = Number(P.who) - 1, src = SEATS[w];
    c.resize(); c.bg(); c.view(-0.8, 10.6, -0.9, 6.9, true);
    c.path([[0, 0], [8, 0], [8, DOOR[0]]], TXT, 3); c.path([[8, DOOR[1]], [8, 6], [0, 6], [0, 0]], TXT, 3);
    for (const [a, b] of WINDOWS) c.path([[a, 6], [b, 6]], BACK, 7);
    c.path([[8, DOOR[0]], [8, DOOR[1]]], UP, 3);
    c.txt(c.X(8) + 8, c.Y(1.05) - 7, 'door', UP, 12, 'left');
    c.txt(c.X(1.6), c.Y(6) - 24, 'window', BACK, 12, 'center'); c.txt(c.X(5.6), c.Y(6) - 24, 'window', BACK, 12, 'center');
    SEATS.forEach((s, i) => {
      if (i !== w) { c.path([src, s], 'rgba(240,136,62,.35)', 1.5); c.txt(c.X(s[0]), c.Y(s[1]) + 18, `${dist2(src, s).toFixed(1)} m`, FORCE, 12, 'center'); }
    });
    SEATS.forEach((s, i) => { c.dot(s[0], s[1], 13, i === w ? FORCE : LESSON); c.txt(c.X(s[0]), c.Y(s[1]) - 7, String(i + 1), '#1b1640', 13, 'center'); });
  },
  stats(_S: any, P: any) {
    const s = SEATS[Number(P.who) - 1];
    const win = Math.min(...WINDOWS.map(([a, b]) => Math.hypot(Math.min(Math.max(s[0], a), b) - s[0], 6 - s[1])));
    return [['Room volume', `${roomVolume()} m³`], ['Nearest window', `${win.toFixed(1)} m away`], ['Door', `${dist2(s, [8, 1.05]).toFixed(1)} m away`]];
  },
};

/* =============================================================== velocity fields and divergence */

export type FieldKind = 0 | 1 | 2 | 3;
export const FIELD_NAMES = ['steady draught', 'swirl', 'spreading out', 'squeezed corner'];
/** Four example velocity fields, in m/s, on the square −1..1. */
export function fieldAt(kind: number, x: number, y: number): [number, number] {
  if (kind === 0) return [0.5, 0];
  if (kind === 1) return [-0.5 * y, 0.5 * x];
  if (kind === 2) return [0.5 * x, 0.5 * y];
  return [0.5 * x, -0.5 * y];
}
/** Divergence ∂u/∂x + ∂v/∂y from central differences (exact for these straight-line fields). */
export function fieldDiv(kind: number, x: number, y: number, h = 1e-3) {
  return (fieldAt(kind, x + h, y)[0] - fieldAt(kind, x - h, y)[0]) / (2 * h) + (fieldAt(kind, x, y + h)[1] - fieldAt(kind, x, y - h)[1]) / (2 * h);
}

VIZ.n4p3_field = {
  ...STEP,
  title: 'A velocity field: an arrow at every point',
  eq: 'at each point the air has a velocity (u, v)  ·  speed = √(u² + v²)',
  note: 'Each arrow shows which way the air moves at that spot and how fast. Pick a pattern, then move the orange probe to read the two parts u (right) and v (up). Watch the last line of the readout: only "spreading out" has air leaving every point.',
  h: 420,
  params: [
    { k: 'kind', label: 'Pattern (0 draught, 1 swirl, 2 spreading, 3 corner)', min: 0, max: 3, val: 1, step: 1 },
    { k: 'px', label: 'Probe x', min: -0.9, max: 0.9, val: 0.6, step: 0.1, unit: ' m' },
    { k: 'py', label: 'Probe y', min: -0.9, max: 0.9, val: 0.8, step: 0.1, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const kind = Number(P.kind), px = Number(P.px), py = Number(P.py);
    c.resize(); c.bg(); c.view(-1.25, 1.25, -1.15, 1.15, true);
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const x = i * 0.25, y = j * 0.25, [u, v] = fieldAt(kind, x, y);
      arrow(c, x, y, x + u * 0.36, y + v * 0.36, 'rgba(157,140,255,.75)', undefined, 1.6);
    }
    const [u, v] = fieldAt(kind, px, py);
    c.dot(px, py, 6, FORCE); arrow(c, px, py, px + u * 0.36, py + v * 0.36, FORCE, undefined, 3);
    c.txt(c.X(-1.2), c.Y(1.15) - 2, FIELD_NAMES[kind], TXT, 14, 'left');
  },
  stats(_S: any, P: any) {
    const kind = Number(P.kind), px = Number(P.px), py = Number(P.py), [u, v] = fieldAt(kind, px, py);
    const d = fieldDiv(kind, px, py);
    return [['u, v at the probe', `${u.toFixed(2)}, ${v.toFixed(2)} m/s`], ['Speed', `${Math.hypot(u, v).toFixed(2)} m/s`], ['Divergence', `${Math.abs(d) < 1e-9 ? '0' : d.toFixed(2)} per second`]];
  },
};

/** Divergence of one grid cell from the velocities through its four faces (positive u = rightwards, positive v = upwards). */
export function cellDiv(uL: number, uR: number, vB: number, vT: number, dx: number) { return (uR - uL + vT - vB) / dx; }

VIZ.n4p3_divcell = {
  ...STEP,
  title: 'One cell: does more air leave than arrive?',
  eq: 'divergence = (u_right − u_left + v_top − v_bottom) ÷ dx  ·  dx = 0.1 m',
  note: 'The square is one grid cell, 0.1 m across. Each slider sets the air speed through one face; positive means rightwards or upwards. Make the arrows balance so as much leaves as arrives: the divergence becomes 0 and the cell goes grey.',
  h: 380,
  params: [
    { k: 'uL', label: 'u through the left face', min: -1, max: 1, val: 0.2, step: 0.1, unit: ' m/s' },
    { k: 'uR', label: 'u through the right face', min: -1, max: 1, val: 0.5, step: 0.1, unit: ' m/s' },
    { k: 'vB', label: 'v through the bottom face', min: -1, max: 1, val: 0.1, step: 0.1, unit: ' m/s' },
    { k: 'vT', label: 'v through the top face', min: -1, max: 1, val: 0.1, step: 0.1, unit: ' m/s' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const uL = Number(P.uL), uR = Number(P.uR), vB = Number(P.vB), vT = Number(P.vT), d = cellDiv(uL, uR, vB, vT, 0.1);
    c.resize(); c.bg(); c.view(-3.6, 3.6, -2.6, 2.6, true);
    const t = Math.max(-1, Math.min(1, d / 10));
    box(c, -1, -1, 2, 2, Math.abs(d) < 1e-9 ? 'rgba(200,210,225,.15)' : t > 0 ? `rgba(88,166,255,${0.15 + 0.5 * t})` : `rgba(248,81,73,${0.15 - 0.5 * t})`);
    const h = (q: number) => ((0.5 + 1.5 * Math.abs(q)) / 2) * Math.sign(q);
    if (uL) arrow(c, -1 - h(uL), 0, -1 + h(uL), 0, BACK, `u ${uL.toFixed(1)}`, 3, -1);
    if (uR) arrow(c, 1 - h(uR), 0, 1 + h(uR), 0, BACK, `u ${uR.toFixed(1)}`, 3, -1);
    if (vB) arrow(c, 0, -1 - h(vB), 0, -1 + h(vB), UP, `v ${vB.toFixed(1)}`, 3, vB > 0 ? -1 : 1);
    if (vT) arrow(c, 0, 1 - h(vT), 0, 1 + h(vT), UP, `v ${vT.toFixed(1)}`, 3, vT > 0 ? -1 : 1);
    c.txt(c.X(1.15), c.Y(-1.15) + 4, Math.abs(d) < 1e-9 ? 'balanced' : d > 0 ? 'emptying' : 'piling up', TXT, 14, 'left');
  },
  stats(_S: any, P: any) {
    const uL = Number(P.uL), uR = Number(P.uR), vB = Number(P.vB), vT = Number(P.vT), d = cellDiv(uL, uR, vB, vT, 0.1);
    return [['Net out, sideways', `${(uR - uL).toFixed(1)} m/s`], ['Net out, up-down', `${(vT - vB).toFixed(1)} m/s`], ['Divergence', `${(uR - uL + vT - vB).toFixed(1)} ÷ 0.1 = ${Math.abs(d) < 1e-9 ? '0' : d.toFixed(0)} per second`]];
  },
};

/* =============================================================== flat arrays */

export const idx2 = (i: number, j: number, nx: number) => i + nx * j;
export const idx3 = (i: number, j: number, k: number, nx: number, ny: number) => i + nx * (j + ny * k);

VIZ.n4p3_flat = {
  ...STEP,
  title: 'A grid stored as one long row',
  eq: 'index = i + nx × j  ·  i = column, j = row, both counted from 0',
  note: 'Top: the grid as you picture it. Bottom: the same cells as C++ stores them, one row after another in a single line. Move i and j and watch which box lights up in the line. Row j starts at box nx × j.',
  h: 400,
  params: [
    { k: 'nx', label: 'Columns nx', min: 3, max: 8, val: 6, step: 1 },
    { k: 'i', label: 'Column i', min: 0, max: 7, val: 3, step: 1 },
    { k: 'j', label: 'Row j', min: 0, max: 3, val: 2, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const nx = Number(P.nx), ny = 4, i = Math.min(Number(P.i), nx - 1), j = Number(P.j), k = idx2(i, j, nx);
    c.resize(); c.bg(); c.view(0, 34, -3, 14, false);
    const s = 1.6, x0 = 17 - (nx * s) / 2;
    for (let jj = 0; jj < ny; jj++) for (let ii = 0; ii < nx; ii++) {
      const on = ii === i && jj === j;
      box(c, x0 + ii * s, 6 + jj * s, s * 0.92, s * 0.92, on ? FORCE : jj === j ? 'rgba(157,140,255,.35)' : 'rgba(157,140,255,.12)');
      c.txt(c.X(x0 + ii * s + s * 0.46), c.Y(6 + jj * s + s * 0.62), String(idx2(ii, jj, nx)), on ? '#1b1640' : MUTED, 11, 'center');
    }
    c.txt(c.X(x0) - 8, c.Y(6 + j * s + s * 0.62), `row j = ${j}`, LESSON, 12, 'right');
    const w = 33 / (nx * ny);
    for (let q = 0; q < nx * ny; q++) box(c, 0.5 + q * w, 0, w * 0.9, 2, q === k ? FORCE : Math.floor(q / nx) === j ? 'rgba(157,140,255,.35)' : 'rgba(157,140,255,.12)');
    c.txt(c.X(0.5 + k * w + w * 0.45), c.Y(0) + 6, String(k), FORCE, 13, 'center');
    c.txt(c.X(0.5), c.Y(2) - 20, 'in memory: one line of boxes', MUTED, 12, 'left');
  },
  stats(_S: any, P: any) { const nx = Number(P.nx), i = Math.min(Number(P.i), nx - 1), j = Number(P.j); return [['index = i + nx × j', `${i} + ${nx} × ${j} = ${idx2(i, j, nx)}`]]; },
};

/* =============================================================== semi-Lagrangian advection, 1D */

export const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
/** Where the air now at x was dt seconds ago, in a steady flow u. */
export const departure = (x: number, u: number, dt: number) => x - u * dt;
/** One semi-Lagrangian step on a ring of cells: each cell looks back u·dt and reads the value there by straight-line interpolation. */
export function semiLag1D(c: number[], u: number, dt: number, dx: number) {
  const n = c.length, m = (k: number) => ((k % n) + n) % n;
  return c.map((_, i) => { const s = i - (u * dt) / dx, i0 = Math.floor(s), f = s - i0; return lerp(c[m(i0)], c[m(i0 + 1)], f); });
}
const pulse = (n: number, centre: number, w = 3) => Array.from({ length: n }, (_, i) => { const d = Math.min(Math.abs(i - centre), n - Math.abs(i - centre)); return Math.exp(-(d * d) / (2 * w * w)); });

VIZ.n4p3_backtrace = {
  ...STEP,
  title: 'Look back, then read the value there',
  eq: 'new value at x = old value at (x − u × dt)  ·  CFL number = u × dt ÷ dx',
  note: 'A puff of aerosol drifts right at 0.5 m/s through 60 cells of 0.1 m (the line wraps round). Purple bars: the computed puff. White line: the exact puff. The orange arrow shows one cell looking back u × dt. Make dt big, so the arrow jumps more than a cell: the puff never blows up, but it gets lower and wider.',
  h: 330, autoplay: true, resetOnParam: true,
  params: [{ k: 'dt', label: 'Time step dt', min: 0.05, max: 0.8, val: 0.3, step: 0.05, unit: ' s' }],
  init() { return { c: pulse(60, 12), t: 0, acc: 0 }; },
  step(S: any, dt: number, P: any) {
    const h = Number(P.dt); S.acc += Math.min(dt, 0.05);
    while (S.acc >= 0.06) { S.acc -= 0.06; S.c = semiLag1D(S.c, 0.5, h, 0.1); S.t += h; }
    if (S.t > 24) Object.assign(S, { c: pulse(60, 12), t: 0 });
  },
  draw(c: VizCtx, S: any, P: any) {
    const h = Number(P.dt);
    c.resize(); c.bg(); c.view(-1, 61, -0.45, 1.35, false);
    c.path([[0, 0], [60, 0]], MUTED, 1.2);
    S.c.forEach((v: number, i: number) => box(c, i + 0.1, 0, 0.8, v, LESSON, 'rgba(0,0,0,0)'));
    const centre = (12 + (0.5 * S.t) / 0.1) % 60, ex = pulse(60, centre);
    c.path(ex.map((v, i) => [i + 0.5, v] as [number, number]), TXT, 1.5);
    const i0 = Math.floor(centre) + 2, x1 = i0 + 0.5, x0 = x1 - (0.5 * h) / 0.1;
    c.dot(x1, 1.12, 4, FORCE); arrow(c, x1, 1.12, x0, 1.12, FORCE, undefined, 2.5);
    c.txt(c.X((x0 + x1) / 2), c.Y(1.12) - 24, 'looks back u × dt', FORCE, 12, 'center');
    c.txt(c.X(60), c.Y(-0.05), `t = ${S.t.toFixed(1)} s`, MUTED, 12, 'right');
  },
  stats(S: any, P: any) { const h = Number(P.dt); return [['CFL number u·dt/dx', (0.5 * h / 0.1).toFixed(2)], ['Puff height now', `${Math.max(...S.c).toFixed(2)} (exact: 1.00)`]]; },
};

/* =============================================================== diffusion: explicit against implicit (Jacobi) */

/** One explicit diffusion step in 1D, ends held at 0. a = ν·dt/dx². */
export function diffuseExplicit(c: number[], a: number) { return c.map((v, i) => (i === 0 || i === c.length - 1 ? 0 : v + a * (c[i - 1] - 2 * v + c[i + 1]))); }
/** One implicit diffusion step in 1D, solved with Jacobi sweeps: x = (old + a × (left + right)) ÷ (1 + 2a). */
export function diffuseJacobi(c: number[], a: number, sweeps = 30) {
  let x = c.slice();
  for (let s = 0; s < sweeps; s++) x = x.map((_, i) => (i === 0 || i === c.length - 1 ? 0 : (c[i] + a * (x[i - 1] + x[i + 1])) / (1 + 2 * a)));
  return x;
}
/** The 2D version for one cell: (old + a × sum of 4 neighbours) ÷ (1 + 4a). */
export const jacobiDiffuse2D = (old: number, nbSum: number, a: number) => (old + a * nbSum) / (1 + 4 * a);
const spike = (n: number) => Array.from({ length: n }, (_, i) => (Math.abs(i - (n - 1) / 2) < 1.5 ? 1 : 0));

VIZ.n4p3_diffuse = {
  ...STEP,
  title: 'Spreading out: two ways to take a step',
  eq: 'a = ν × dt ÷ dx²  ·  explicit: c + a(left − 2c + right)  ·  implicit: x = (c + a(left + right)) ÷ (1 + 2a)',
  note: 'A spike of aerosol spreads out along a line of cells. Orange takes explicit steps; purple takes implicit steps, solved with 30 Jacobi sweeps. Push a above 0.5: orange starts to zigzag and blows up, purple stays smooth.',
  h: 320, autoplay: true, resetOnParam: true,
  params: [{ k: 'a', label: 'a = ν·dt/dx²', min: 0.1, max: 2, val: 0.4, step: 0.05 }],
  init() { return { e: spike(41), m: spike(41), n: 0, acc: 0 }; },
  step(S: any, dt: number, P: any) {
    const a = Number(P.a); S.acc += Math.min(dt, 0.05);
    while (S.acc >= 0.15) { S.acc -= 0.15; S.e = diffuseExplicit(S.e, a).map(v => Math.max(-9, Math.min(9, v))); S.m = diffuseJacobi(S.m, a); S.n++; }
    if (S.n > 40) Object.assign(S, { e: spike(41), m: spike(41), n: 0 });
  },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg(); c.view(-1, 41, -1.2, 1.3, false);
    c.path([[0, 0], [40, 0]], MUTED, 1.2);
    c.path(S.e.map((v: number, i: number) => [i, Math.max(-1.15, Math.min(1.25, v))] as [number, number]), FORCE, 2.2);
    c.path(S.m.map((v: number, i: number) => [i, v] as [number, number]), LESSON, 2.5);
    c.txt(c.X(0), c.Y(1.25), 'orange: explicit', FORCE, 12, 'left'); c.txt(c.X(0), c.Y(1.25) + 18, 'purple: implicit', LESSON, 12, 'left');
    c.txt(c.X(40), c.Y(1.25), `step ${S.n}`, MUTED, 12, 'right');
  },
  stats(S: any, P: any) { const a = Number(P.a); return [['Explicit', a <= 0.5 ? 'stable' : 'unstable: a is above 0.5'], ['Biggest value, explicit', Math.max(...S.e.map(Math.abs)).toFixed(2)], ['Biggest value, implicit', Math.max(...S.m).toFixed(2)]]; },
};

/* =============================================================== a staggered (MAC) grid fluid in 2D */

/**
 * A small 2D fluid on a staggered grid, cell size 1. Pressure, dye and temperature sit in cell centres.
 * u sits on the left/right faces ((nx+1) × ny of them), v on the bottom/top faces (nx × (ny+1)).
 */
export interface Fluid { nx: number; ny: number; u: Float64Array; v: Float64Array; p: Float64Array; dye: Float64Array; T: Float64Array }
export function makeFluid(nx: number, ny: number): Fluid {
  return { nx, ny, u: new Float64Array((nx + 1) * ny), v: new Float64Array(nx * (ny + 1)), p: new Float64Array(nx * ny), dye: new Float64Array(nx * ny), T: new Float64Array(nx * ny) };
}
export const uI = (F: Fluid, i: number, j: number) => i + (F.nx + 1) * j;
export const vI = (F: Fluid, i: number, j: number) => i + F.nx * j;
export const cI = (F: Fluid, i: number, j: number) => i + F.nx * j;
/** Divergence of every cell: what flows out of its four faces minus what flows in. */
export function divergence(F: Fluid) {
  const d = new Float64Array(F.nx * F.ny);
  for (let j = 0; j < F.ny; j++) for (let i = 0; i < F.nx; i++) d[cI(F, i, j)] = F.u[uI(F, i + 1, j)] - F.u[uI(F, i, j)] + F.v[vI(F, i, j + 1)] - F.v[vI(F, i, j)];
  return d;
}
export const maxAbs = (a: ArrayLike<number>) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); return m; };
/**
 * Pressure projection. Jacobi sweeps solve the Poisson equation (sum of neighbours − n × p) = divergence, where n counts the
 * neighbours that are not walls; then each inside face subtracts the pressure difference across it. Returns max |divergence| after each sweep.
 */
export function project(F: Fluid, sweeps: number) {
  const { nx, ny } = F, d = divergence(F), hist: number[] = [];
  let p = new Float64Array(nx * ny);
  const lap = (q: Float64Array, i: number, j: number) => {
    let s = 0, n = 0;
    if (i > 0) { s += q[cI(F, i - 1, j)]; n++; } if (i < nx - 1) { s += q[cI(F, i + 1, j)]; n++; }
    if (j > 0) { s += q[cI(F, i, j - 1)]; n++; } if (j < ny - 1) { s += q[cI(F, i, j + 1)]; n++; }
    return [s, n];
  };
  for (let k = 0; k < sweeps; k++) {
    const q = new Float64Array(nx * ny); let r = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [s, n] = lap(p, i, j); q[cI(F, i, j)] = (s - d[cI(F, i, j)]) / n; }
    p = q;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [s, n] = lap(p, i, j); r = Math.max(r, Math.abs(d[cI(F, i, j)] - (s - n * p[cI(F, i, j)]))); }
    hist.push(r);
  }
  for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) F.u[uI(F, i, j)] -= p[cI(F, i, j)] - p[cI(F, i - 1, j)];
  for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) F.v[vI(F, i, j)] -= p[cI(F, i, j)] - p[cI(F, i, j - 1)];
  F.p = p;
  return hist;
}
/** Bilinear reading of a grid of w × h values at a position measured in array indices (clamped to the grid). */
export function bilinear(f: ArrayLike<number>, w: number, h: number, x: number, y: number) {
  x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y));
  const i = Math.min(w - 2, Math.floor(x)), j = Math.min(h - 2, Math.floor(y)), fx = x - i, fy = y - j;
  const a = f[i + w * j], b = f[i + 1 + w * j], c = f[i + w * (j + 1)], d = f[i + 1 + w * (j + 1)];
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}
export const velAt = (F: Fluid, x: number, y: number): [number, number] => [bilinear(F.u, F.nx + 1, F.ny, x, y - 0.5), bilinear(F.v, F.nx, F.ny + 1, x - 0.5, y)];
/** Semi-Lagrangian advection of everything: velocity faces inside the box, dye and temperature. Wall and inlet faces keep their values. */
export function advect(F: Fluid, dt: number) {
  const { nx, ny } = F, u = F.u.slice(), v = F.v.slice(), dye = F.dye.slice(), T = F.T.slice();
  const back = (x: number, y: number): [number, number] => { const [a, b] = velAt(F, x, y); return [x - a * dt, y - b * dt]; };
  for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) { const [x, y] = back(i, j + 0.5); u[uI(F, i, j)] = bilinear(F.u, nx + 1, ny, x, y - 0.5); }
  for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, y] = back(i + 0.5, j); v[vI(F, i, j)] = bilinear(F.v, nx, ny + 1, x - 0.5, y); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, y] = back(i + 0.5, j + 0.5); dye[cI(F, i, j)] = bilinear(F.dye, nx, ny, x - 0.5, y - 0.5); T[cI(F, i, j)] = bilinear(F.T, nx, ny, x - 0.5, y - 0.5); }
  F.u = u; F.v = v; F.dye = dye; F.T = T;
}
/** Buoyancy: each inside v face is pushed up by strength × the average temperature excess of the two cells it separates. */
export function addBuoyancy(F: Fluid, strength: number, dt: number) {
  for (let j = 1; j < F.ny; j++) for (let i = 0; i < F.nx; i++) F.v[vI(F, i, j)] += dt * strength * 0.5 * (F.T[cI(F, i, j)] + F.T[cI(F, i, j - 1)]);
}
export const totalOf = (a: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };

/** The test field for the projection pictures: a swirl plus a source in the middle, walls all round. */
export function swirlAndSource(n: number) {
  const F = makeFluid(n, n), c = n / 2;
  for (let j = 0; j < n; j++) for (let i = 1; i < n; i++) { const x = (i - c) / c, y = (j + 0.5 - c) / c; F.u[uI(F, i, j)] = -y * 0.4 + x * 1.0 * Math.exp(-3 * (x * x + y * y)); }
  for (let j = 1; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5 - c) / c, y = (j - c) / c; F.v[vI(F, i, j)] = x * 0.4 + y * 1.0 * Math.exp(-3 * (x * x + y * y)); }
  return F;
}
const cellCentreVel = (F: Fluid, i: number, j: number): [number, number] => [0.5 * (F.u[uI(F, i, j)] + F.u[uI(F, i + 1, j)]), 0.5 * (F.v[vI(F, i, j)] + F.v[vI(F, i, j + 1)])];
const diverge = (t: number) => (t > 0 ? `rgba(248,81,73,${Math.min(0.85, t)})` : `rgba(88,166,255,${Math.min(0.85, -t)})`);

VIZ.n4p3_project = {
  ...STEP,
  title: 'Projection: removing the squeeze',
  eq: 'solve for pressure p  ·  then  u = u − (p_right − p_left)  ·  v = v − (p_top − p_bottom)',
  note: 'A 20 × 20 box with walls all round. The air swirls, and also pours out of the middle, which air in a room cannot do. With 0 sweeps you see the field as it is. Add Jacobi sweeps: the pressure (red high, blue low) drops in the middle, where air was leaving, and rises in the corners, where it was piling up. Subtracting its push leaves only the swirl.',
  h: 420,
  params: [{ k: 'sw', label: 'Jacobi sweeps', min: 0, max: 400, val: 0, step: 10 }],
  init() { return {}; },
  calc(sw: number) {
    const key = String(sw); const cache = VIZ.n4p3_project._c ?? (VIZ.n4p3_project._c = {});
    if (!cache[key]) { const F = swirlAndSource(20), d0 = maxAbs(divergence(F)); const h = sw > 0 ? project(F, sw) : []; cache[key] = { F, d0, d1: sw > 0 ? h[h.length - 1] : d0 }; }
    return cache[key];
  },
  draw(c: VizCtx, _S: any, P: any) {
    const { F } = VIZ.n4p3_project.calc(Number(P.sw)) as { F: Fluid }, n = 20, pm = maxAbs(F.p) || 1;
    c.resize(); c.bg(); c.view(-0.5, 20.5, -0.5, 20.5, true);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) box(c, i, j, 1, 1, Number(P.sw) > 0 ? diverge(F.p[cI(F, i, j)] / pm) : 'rgba(200,210,225,.04)', 'rgba(0,0,0,0)');
    for (let j = 1; j < n; j += 2) for (let i = 1; i < n; i += 2) { const [a, b] = cellCentreVel(F, i, j); arrow(c, i + 0.5, j + 0.5, i + 0.5 + a * 2.2, j + 0.5 + b * 2.2, TXT, undefined, 1.5); }
    c.path([[0, 0], [20, 0], [20, 20], [0, 20], [0, 0]], MUTED, 2);
  },
  stats(_S: any, P: any) {
    const r = VIZ.n4p3_project.calc(Number(P.sw));
    return [['Biggest divergence before', r.d0.toFixed(3)], ['After projection', Number(P.sw) > 0 ? r.d1.toExponential(1) : 'not projected yet']];
  },
};

/** max |divergence| after each Jacobi sweep, for the swirl-and-source field on an n × n grid. */
export function jacobiHistory(n: number, sweeps: number) { return project(swirlAndSource(n), sweeps); }
/** The first sweep count at which the history falls below tol (or −1 if it never does). */
export const sweepsToReach = (hist: number[], tol: number) => { const k = hist.findIndex(r => r < tol); return k < 0 ? -1 : k + 1; };

VIZ.n4p3_jacobi = {
  ...STEP,
  title: 'How many sweeps? Measure it',
  eq: 'up axis: log₁₀ of the biggest divergence left  ·  along: sweeps  ·  dashed line: the test\'s 1e-6',
  note: 'The same swirl-and-source field on three grid sizes. After a quick start, each Jacobi sweep shrinks the leftover divergence by about the same factor, so the lines turn straight on this log scale; the flat floor near 1e-15 is rounding error. Bigger grids shrink much more slowly: the news from each wall needs one sweep per cell to travel across.',
  h: 340,
  params: [{ k: 'k', label: 'Read at sweep', min: 20, max: 3000, val: 20, step: 20 }],
  init() { return {}; },
  hist() { return VIZ.n4p3_jacobi._h ?? (VIZ.n4p3_jacobi._h = [8, 16, 32].map(n => jacobiHistory(n, 3000))); },
  draw(c: VizCtx, _S: any, P: any) {
    const H = VIZ.n4p3_jacobi.hist() as number[][], k = Number(P.k), cols = [UP, LESSON, FORCE];
    c.resize(); c.bg(); c.view(-250, 3150, -16.5, 1.5, false);
    c.path([[0, -16], [0, 1]], MUTED, 1.2); c.path([[0, -16], [3000, -16]], MUTED, 1.2);
    for (let e = 0; e >= -15; e -= 3) c.txt(c.X(0) - 6, c.Y(e) - 7, `1e${e}`, MUTED, 11, 'right');
    for (let s = 1000; s <= 3000; s += 1000) c.txt(c.X(s), c.Y(-16) + 6, String(s), MUTED, 11, 'center');
    c.ctx.save(); c.ctx.setLineDash([6, 5]); c.path([[0, -6], [3000, -6]], GOLD, 1.5); c.ctx.restore();
    c.path([[k, -16], [k, 1]], 'rgba(230,237,243,.35)', 1);
    H.forEach((h, q) => { c.path(h.map((r, i) => [i + 1, Math.max(-16, Math.log10(r))] as [number, number]), cols[q], 2.2); });
    ['8 × 8', '16 × 16', '32 × 32'].forEach((t, q) => c.txt(c.X(3000), c.Y(1.2) + q * 17, t, cols[q], 12, 'right'));
  },
  stats(_S: any, P: any) {
    const H = VIZ.n4p3_jacobi.hist() as number[][], k = Number(P.k);
    return ['8 × 8', '16 × 16', '32 × 32'].map((t, q) => [t, `${H[q][k - 1].toExponential(1)} after ${k}`] as [string, string]);
  },
};

/* =============================================================== the whole 2D solver, with a room, buoyancy and a cough */

export const SMOKE = { nx: 48, ny: 18, win: [11, 15] as [number, number], door: [0, 11] as [number, number], people: [8, 20, 32], cough: 0 };
/** One full step of the 2D room: inflow at the window, forces, advect, project, then the sources. */
export function smokeStep(F: Fluid, P: { buoy: number; draught: number; proj: number }, dt = 0.5, sweeps = 60) {
  const { win, door, people, cough } = SMOKE, nIn = win[1] - win[0], nOut = door[1] - door[0];
  for (let j = 0; j < F.ny; j++) { F.u[uI(F, 0, j)] = j >= win[0] && j < win[1] ? P.draught : 0; F.u[uI(F, F.nx, j)] = j >= door[0] && j < door[1] ? (P.draught * nIn) / nOut : 0; }
  addBuoyancy(F, P.buoy * 0.25, dt);
  advect(F, dt);
  const r = P.proj ? project(F, sweeps) : [maxAbs(divergence(F))];
  for (let k = 0; k < F.v.length; k++) F.v[k] = Math.max(-3, Math.min(3, F.v[k]));
  for (const x of people) for (let j = 0; j < 4; j++) { F.T[cI(F, x, j)] = 1; F.T[cI(F, x + 1, j)] = 1; }
  for (let k = 0; k < F.T.length; k++) F.T[k] *= 0.99;
  F.dye[cI(F, people[cough], 5)] += 1; F.dye[cI(F, people[cough] + 1, 5)] += 1;
  if (P.draught > 0) for (let j = win[0]; j < win[1]; j++) F.dye[cI(F, 0, j)] = 0;
  return r[r.length - 1];
}

VIZ.n4p3_smoke = {
  ...STEP,
  title: 'Stable Fluids: the room from the side',
  eq: 'every step:  add forces  →  advect  →  project  ·  48 × 18 cells',
  note: 'The waiting room cut down the middle. Three seated people warm the air above them (faint red); the first one coughs, and the orange cloud is the aerosol. The window is high on the left, the door low on the right. Turn projection off and the air stops behaving like air. Turn buoyancy off and the warm plumes stop rising.',
  h: 340, autoplay: true, resetOnParam: true,
  params: [
    { k: 'buoy', label: 'Buoyancy', min: 0, max: 1, val: 0.6, step: 0.1 },
    { k: 'draught', label: 'Draught through the window', min: 0, max: 1, val: 0.3, step: 0.1 },
    { k: 'proj', label: 'Projection (0 off, 1 on)', min: 0, max: 1, val: 1, step: 1 },
  ],
  init() { return { F: makeFluid(SMOKE.nx, SMOKE.ny), n: 0, div: 0, acc: 0 }; },
  step(S: any, dt: number, P: any) {
    S.acc += Math.min(dt, 0.05);
    while (S.acc >= 0.04) { S.acc -= 0.04; S.div = smokeStep(S.F, { buoy: Number(P.buoy), draught: Number(P.draught), proj: Number(P.proj) }); S.n++; }
    if (S.n > 700) Object.assign(S, { F: makeFluid(SMOKE.nx, SMOKE.ny), n: 0 });
  },
  draw(c: VizCtx, S: any) {
    const F = S.F as Fluid, { nx, ny } = F;
    c.resize(); c.bg(); c.view(-1.5, nx + 1.5, -1.5, ny + 2.5, true);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const d = Math.min(1, Math.sqrt(F.dye[cI(F, i, j)] / 4)), t = Math.min(1, F.T[cI(F, i, j)]);
      if (t > 0.02) box(c, i, j, 1, 1, `rgba(248,81,73,${(0.45 * t).toFixed(3)})`, 'rgba(0,0,0,0)');
      if (d > 0.02) box(c, i, j, 1, 1, `rgba(240,136,62,${d.toFixed(3)})`, 'rgba(0,0,0,0)');
    }
    for (let j = 1; j < ny; j += 3) for (let i = 1; i < nx; i += 3) { const [a, b] = cellCentreVel(F, i, j); arrow(c, i + 0.5, j + 0.5, i + 0.5 + a * 3, j + 0.5 + b * 3, 'rgba(230,237,243,.55)', undefined, 1.2); }
    c.path([[0, 0], [nx, 0], [nx, ny], [0, ny], [0, 0]], MUTED, 2);
    c.path([[0, SMOKE.win[0]], [0, SMOKE.win[1]]], BACK, 6); c.path([[nx, SMOKE.door[0]], [nx, SMOKE.door[1]]], UP, 6);
    SMOKE.people.forEach((x, q) => box(c, x, 0, 2, 4, q === SMOKE.cough ? FORCE : LESSON));
    c.txt(c.X(0), c.Y(ny) - 20, 'window', BACK, 12, 'left'); c.txt(c.X(nx), c.Y(ny) - 20, 'door below', UP, 12, 'right');
  },
  stats(S: any) { return [['Biggest divergence', S.div.toExponential(1)], ['Aerosol in the room', totalOf(S.F.dye).toFixed(0)]]; },
};

/* =============================================================== validation: Reynolds number, Poiseuille, the cavity */

export const reynolds = (U: number, L: number, nu: number) => (U * L) / nu;
export const NU_AIR = 1.5e-5, NU_WATER = 1.0e-6;

VIZ.n4p3_reynolds = {
  ...STEP,
  title: 'The Reynolds number on a log scale',
  eq: 'Re = U × L ÷ ν  ·  air ν = 1.5e-5 m²/s  ·  water ν = 1.0e-6 m²/s',
  note: 'The orange dot is your flow. In a pipe, flow is smooth below an Re of about 2,000 and turbulent above about 4,000; other shapes change over at other values, but the order of size is what matters. The cavity benchmark sits far down at 100. A room\'s air sits far up.',
  h: 260,
  params: [
    { k: 'U', label: 'Speed U', min: 0.01, max: 2, val: 0.2, step: 0.01, unit: ' m/s' },
    { k: 'L', label: 'Size L', min: 0.01, max: 5, val: 3, step: 0.01, unit: ' m' },
    { k: 'f', label: 'Fluid (0 air, 1 water)', min: 0, max: 1, val: 0, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const re = reynolds(Number(P.U), Number(P.L), Number(P.f) ? NU_WATER : NU_AIR), lg = Math.log10(Math.max(1, re));
    c.resize(); c.bg(); c.view(-0.4, 7.4, -2.5, 2.5, false);
    box(c, 0, -0.3, Math.log10(2000), 0.6, 'rgba(63,185,80,.35)', 'rgba(0,0,0,0)');
    box(c, Math.log10(2000), -0.3, Math.log10(4000) - Math.log10(2000), 0.6, 'rgba(227,179,65,.35)', 'rgba(0,0,0,0)');
    box(c, Math.log10(4000), -0.3, 7 - Math.log10(4000), 0.6, 'rgba(248,81,73,.3)', 'rgba(0,0,0,0)');
    for (let e = 0; e <= 7; e++) c.txt(c.X(e), c.Y(-0.3) + 6, e === 0 ? '1' : `1e${e}`, MUTED, 11, 'center');
    c.txt(c.X(1.5), c.Y(0.3) - 20, 'smooth (laminar)', UP, 12, 'center'); c.txt(c.X(5.6), c.Y(0.3) - 20, 'turbulent', RED, 12, 'center');
    c.path([[2, 0.3], [2, 1.2]], TXT, 1.5); c.txt(c.X(2), c.Y(1.2) - 18, 'cavity test: 100', TXT, 12, 'center');
    c.dot(Math.min(7, lg), 0, 9, FORCE); c.txt(c.X(Math.min(7, lg)), c.Y(-1.2), `Re = ${Math.round(re).toLocaleString('en-US')}`, FORCE, 14, 'center');
  },
  stats(_S: any, P: any) { const nu = Number(P.f) ? NU_WATER : NU_AIR; return [['Re = U × L ÷ ν', `${Number(P.U)} × ${Number(P.L)} ÷ ${nu} = ${Math.round(reynolds(Number(P.U), Number(P.L), nu)).toLocaleString('en-US')}`]]; },
};

/** The exact Poiseuille profile between two plates H apart, with centre speed umax. */
export const poiseuille = (y: number, H: number, umax: number) => (4 * umax * y * (H - y)) / (H * H);

VIZ.n4p3_poiseuille = {
  ...STEP,
  title: 'Flow between two plates: a parabola',
  eq: 'u(y) = 4 × u_max × y × (H − y) ÷ H²  ·  zero at both walls, u_max in the middle',
  note: 'Air pushed along a channel. It sticks to both walls, so the speed there is zero, and it is fastest in the middle. The arrows are the speed at each height; the curve through their tips is the parabola your solver must match. The orange arrow is at a quarter of the height.',
  h: 340,
  params: [
    { k: 'um', label: 'Centre speed u_max', min: 0.1, max: 1, val: 0.4, step: 0.05, unit: ' m/s' },
    { k: 'H', label: 'Gap H', min: 0.5, max: 2, val: 1, step: 0.1, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const um = Number(P.um), H = Number(P.H), s = 3;
    c.resize(); c.bg(); c.view(-0.6, 4.6, -0.35, 2.3, true);
    c.path([[-0.5, 0], [4.5, 0]], TXT, 4); c.path([[-0.5, H], [4.5, H]], TXT, 4);
    for (let q = 1; q < 10; q++) { const y = (q / 10) * H, u = poiseuille(y, H, um); arrow(c, 0.3, y, 0.3 + u * s, y, 'rgba(157,140,255,.85)', undefined, 2); }
    const yq = H / 4; arrow(c, 0.3, yq, 0.3 + poiseuille(yq, H, um) * s, yq, FORCE, undefined, 3);
    c.txt(c.X(0.3 + um * s) + 14, c.Y(yq) - 7, `${poiseuille(yq, H, um).toFixed(2)} m/s at H/4`, FORCE, 12, 'left');
    const pts: [number, number][] = []; for (let q = 0; q <= 40; q++) { const y = (q / 40) * H; pts.push([0.3 + poiseuille(y, H, um) * s, y]); } c.path(pts, LESSON, 2);
    c.txt(c.X(4.5), c.Y(H) - 22, 'wall', MUTED, 12, 'right'); c.txt(c.X(4.5), c.Y(0) + 8, 'wall', MUTED, 12, 'right');
  },
  stats(_S: any, P: any) { const um = Number(P.um), H = Number(P.H); return [['At a quarter height', `${poiseuille(H / 4, H, um).toFixed(3)} m/s`], ['Average speed (2/3 of u_max)', `${((2 / 3) * um).toFixed(3)} m/s`]]; },
};

/** Ghia, Ghia and Shin (1982), Table I: u along the vertical centreline of the lid-driven cavity at Re = 100. */
export const GHIA_RE100: [number, number][] = [
  [1.0, 1.0], [0.9766, 0.84123], [0.9688, 0.78871], [0.9609, 0.73722], [0.9531, 0.68717], [0.8516, 0.23151], [0.7344, 0.00332], [0.6172, -0.13641],
  [0.5, -0.20581], [0.4531, -0.2109], [0.2813, -0.15662], [0.1719, -0.1015], [0.1016, -0.06434], [0.0703, -0.04775], [0.0625, -0.04192], [0.0547, -0.03717], [0.0, 0.0],
];
export const pctOf = (mine: number, ref: number, scale: number) => (100 * Math.abs(mine - ref)) / scale;

VIZ.n4p3_cavity = {
  ...STEP,
  title: 'The lid-driven cavity at Re = 100',
  eq: 'left: the box, lid sliding right at speed 1  ·  right: published u along the vertical centre line',
  note: 'The dots are the published benchmark values. The band is how far your solver may stray and still pass "within 5%". Switch between 5% of each value and 5% of the lid speed: near the middle of the box the true speed crosses zero, and 5% of almost nothing is a band nobody can hit.',
  h: 380,
  params: [{ k: 'mode', label: 'Band: 0 = 5% of each value, 1 = 5% of the lid speed', min: 0, max: 1, val: 1, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const mode = Number(P.mode);
    c.resize(); c.bg(); c.view(-0.3, 3.4, -0.2, 1.25, true);
    c.path([[0, 1], [0, 0], [1, 0], [1, 1]], TXT, 2.5); arrow(c, 0.1, 1.06, 0.9, 1.06, FORCE, 'lid', 3, 1);
    const sw: [number, number][] = []; for (let q = 0; q <= 60; q++) { const a = (q / 60) * 2 * Math.PI; sw.push([0.55 + 0.25 * Math.cos(a), 0.62 + 0.25 * Math.sin(a)]); } c.path(sw, 'rgba(157,140,255,.5)', 1.5);
    c.ctx.save(); c.ctx.setLineDash([4, 4]); c.path([[0.5, 0], [0.5, 1]], MUTED, 1.2); c.ctx.restore();
    const ox = 2.0, sx = 1.1;
    c.path([[ox - 0.3 * sx, 0], [ox - 0.3 * sx, 1]], MUTED, 1); c.path([[ox, 0], [ox, 1]], 'rgba(200,210,225,.25)', 1);
    const band = GHIA_RE100.map(([y, u]) => [y, mode ? 0.05 : 0.05 * Math.abs(u), u]);
    const L = band.map(([y, b, u]) => [ox + (u - b) * sx, y] as [number, number]), R = band.map(([y, b, u]) => [ox + (u + b) * sx, y] as [number, number]).reverse();
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(63,185,80,.25)'; ctx.beginPath(); [...L, ...R].forEach(([x, y], q) => (q ? ctx.lineTo(c.X(x), c.Y(y)) : ctx.moveTo(c.X(x), c.Y(y)))); ctx.fill(); ctx.restore();
    for (const [y, u] of GHIA_RE100) c.dot(ox + u * sx, y, 4, GOLD);
    c.txt(c.X(ox), c.Y(0) + 6, 'u = 0', MUTED, 11, 'center'); c.txt(c.X(ox + sx), c.Y(0) + 6, 'u = 1', MUTED, 11, 'center');
    c.txt(c.X(ox - 0.3 * sx) - 6, c.Y(1) - 7, 'top', MUTED, 11, 'right'); c.txt(c.X(ox - 0.3 * sx) - 6, c.Y(0) - 7, 'bottom', MUTED, 11, 'right');
  },
  stats(_S: any, P: any) { return [['Fastest backwards flow', '−0.2109 at height 0.4531'], ['Allowed miss there', Number(P.mode) ? '± 0.050' : `± ${(0.05 * 0.2109).toFixed(4)}`], ['Allowed miss at height 0.7344', Number(P.mode) ? '± 0.050' : `± ${(0.05 * 0.00332).toFixed(5)}`]]; },
};

/* =============================================================== ventilation, dose and risk */

/** Air changes per hour from a flow rate Q in m³/s and a room volume V in m³. */
export const ach = (Q: number, V: number) => (Q * 3600) / V;
/** Fraction of the original aerosol left after t hours in a well-mixed room with this many air changes per hour. */
export const leftAfter = (achv: number, t: number) => Math.exp(-achv * t);

VIZ.n4p3_flush = {
  ...STEP,
  title: 'Flushing a well-mixed room',
  eq: 'fraction left after t hours = e^(−ACH × t)',
  note: 'The room starts full of aerosol and nobody adds more. Fresh air in, mixed air out: the amount left falls the same way as particles through a shield. Read the fraction left after one hour, and how long until only 5% is left.',
  h: 320,
  params: [{ k: 'a', label: 'Air changes per hour', min: 0.5, max: 12, val: 3.75, step: 0.25 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const a = Number(P.a);
    c.resize(); c.bg(); c.view(-0.25, 3.1, -0.14, 1.12, false);
    c.path([[0, 0], [3, 0]], MUTED, 1.2); c.path([[0, 0], [0, 1.05]], MUTED, 1.2);
    for (let t = 0; t <= 3; t++) c.txt(c.X(t), c.Y(0) + 6, `${t} h`, MUTED, 11, 'center');
    c.txt(c.X(0) - 6, c.Y(1) - 7, '100%', MUTED, 11, 'right'); c.txt(c.X(0) - 6, c.Y(0.05) - 7, '5%', GOLD, 11, 'right');
    c.ctx.save(); c.ctx.setLineDash([5, 4]); c.path([[0, 0.05], [3, 0.05]], GOLD, 1.2); c.ctx.restore();
    const pts: [number, number][] = []; for (let t = 0; t <= 3.0001; t += 0.02) pts.push([t, leftAfter(a, t)]); c.path(pts, LESSON, 2.5);
    c.dot(1, leftAfter(a, 1), 6, FORCE); c.path([[1, leftAfter(a, 1)], [1.15, 0.45]], FORCE, 1); c.txt(c.X(1.15) + 4, c.Y(0.45) - 18, `${(100 * leftAfter(a, 1)).toFixed(1)}% left after 1 h`, FORCE, 13, 'left');
  },
  stats(_S: any, P: any) { const a = Number(P.a); return [['Left after 1 hour', `e^(−${a}) = ${(100 * leftAfter(a, 1)).toFixed(1)}%`], ['Time to 5% left', `${((Math.log(20) / a) * 60).toFixed(0)} minutes`]]; },
};

/** Aerosol (quanta per m³) at time t hours in a well-mixed room of volume V, source E quanta/h, ventilation Q m³/h, starting clean. */
export const concWellMixed = (E: number, Q: number, V: number, t: number) => (E / Q) * (1 - Math.exp(-(Q / V) * t));
/** Dose = breathing rate × the area under the concentration curve from 0 to T hours. */
export const doseWellMixed = (E: number, Q: number, V: number, p: number, T: number) => { const lam = Q / V; return p * (E / Q) * (T - (1 - Math.exp(-lam * T)) / lam); };
/** Wells-Riley: chance of infection from a dose of n quanta. */
export const wellsRiley = (n: number) => 1 - Math.exp(-n);
/** The steady-state Wells-Riley formula for I infectors each emitting q quanta/h, breathing p m³/h, t hours, ventilation Q m³/h. */
export const wrSteady = (I: number, q: number, p: number, t: number, Q: number) => 1 - Math.exp(-(I * q * p * t) / Q);

VIZ.n4p3_dose = {
  ...STEP,
  title: 'Dose: the area under the curve',
  eq: 'dose = breathing rate × area under the concentration curve  ·  E = 25 quanta/h, breathing 0.5 m³/h, room 144 m³',
  note: 'One infectious person arrives at time 0 in a clean, well-mixed room. The curve is the aerosol at your seat; it climbs, then levels off where what comes in equals what the ventilation takes out. The shaded area grows as you stay. Stay longer, or ventilate less, and the area grows.',
  h: 330,
  params: [
    { k: 'a', label: 'Air changes per hour', min: 0.5, max: 12, val: 3.75, step: 0.25 },
    { k: 'T', label: 'Time in the room', min: 0.25, max: 3, val: 1, step: 0.25, unit: ' h' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const a = Number(P.a), T = Number(P.T), V = 144, Q = a * V, top = (25 / Q) * 1.25;
    c.resize(); c.bg(); c.view(-0.35, 3.15, -top * 0.15, top * 1.15, false);
    c.path([[0, 0], [3, 0]], MUTED, 1.2); c.path([[0, 0], [0, top * 1.05]], MUTED, 1.2);
    for (let t = 0; t <= 3; t++) c.txt(c.X(t), c.Y(0) + 6, `${t} h`, MUTED, 11, 'center');
    c.txt(c.X(T / 2), c.Y(25 / Q / 3) - 7, 'dose area', FORCE, 12, 'center');
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(240,136,62,.3)'; ctx.beginPath(); ctx.moveTo(c.X(0), c.Y(0));
    for (let t = 0; t <= T + 1e-9; t += 0.01) ctx.lineTo(c.X(t), c.Y(concWellMixed(25, Q, V, t))); ctx.lineTo(c.X(T), c.Y(0)); ctx.closePath(); ctx.fill(); ctx.restore();
    const pts: [number, number][] = []; for (let t = 0; t <= 3.0001; t += 0.02) pts.push([t, concWellMixed(25, Q, V, t)]); c.path(pts, LESSON, 2.5);
    c.txt(c.X(0) + 8, c.Y(top * 1.12), `levels off at ${(25 / Q).toFixed(3)} quanta/m³`, LESSON, 12, 'left');
  },
  stats(_S: any, P: any) {
    const a = Number(P.a), T = Number(P.T), n = doseWellMixed(25, a * 144, 144, 0.5, T);
    return [['Dose', `${n.toFixed(3)} quanta`], ['Chance of infection', `${(100 * wellsRiley(n)).toFixed(1)}%`]];
  },
};

VIZ.n4p3_wr = {
  ...STEP,
  title: 'From dose to chance: Wells-Riley',
  eq: 'chance of infection = 1 − e^(−dose)  ·  dose in quanta',
  note: 'The purple curve turns a dose into a chance. At small doses it hugs the dashed line "chance = dose": a dose of 0.05 is about a 5% chance. At big doses it bends over, because nobody can be more than 100% infected. One quantum gives 63%.',
  h: 320,
  params: [{ k: 'n', label: 'Dose', min: 0, max: 3, val: 0.125, step: 0.025, unit: ' quanta' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const n = Number(P.n);
    c.resize(); c.bg(); c.view(-0.35, 3.15, -0.13, 1.12, false);
    c.path([[0, 0], [3, 0]], MUTED, 1.2); c.path([[0, 0], [0, 1.05]], MUTED, 1.2);
    for (let q = 0; q <= 3; q++) c.txt(c.X(q), c.Y(0) + 6, String(q), MUTED, 11, 'center');
    c.txt(c.X(3), c.Y(0) + 22, 'dose, quanta', MUTED, 11, 'right'); c.txt(c.X(0) - 6, c.Y(1) - 7, '100%', MUTED, 11, 'right');
    c.ctx.save(); c.ctx.setLineDash([5, 4]); c.path([[0, 0], [1.05, 1.05]], MUTED, 1.2); c.ctx.restore();
    const pts: [number, number][] = []; for (let x = 0; x <= 3.0001; x += 0.02) pts.push([x, wellsRiley(x)]); c.path(pts, LESSON, 2.5);
    c.dot(n, wellsRiley(n), 6, FORCE); c.txt(c.X(n) + 10, c.Y(wellsRiley(n)) + 4, `${(100 * wellsRiley(n)).toFixed(1)}%`, FORCE, 13, 'left');
  },
  stats(_S: any, P: any) { const n = Number(P.n); return [['1 − e^(−dose)', `1 − e^(−${n}) = ${(100 * wellsRiley(n)).toFixed(1)}%`]]; },
};

/** Monte Carlo over the uncertain emission rate q: ln q is normal around ln(qMid) with spread sigma. Returns the chances, one per draw. */
export function riskDraws(seed: number, n: number, qMid: number, sigma: number, achv: number, V = 144, p = 0.5, t = 1) {
  const r = rng(seed), out: number[] = [];
  for (let k = 0; k < n; k++) out.push(wrSteady(1, qMid * Math.exp(gaussian(r, sigma)), p, t, achv * V));
  return out;
}
/** The value below which a fraction f of the numbers fall (nearest rank). */
export function percentile(xs: number[], f: number) { const s = xs.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.round(f * (s.length - 1))))]; }
function hist(c: VizCtx, xs: number[], lo: number, hi: number, bins: number, y0: number, hmax: number, col: string) {
  const counts = new Array(bins).fill(0); for (const x of xs) { const b = Math.floor(((x - lo) / (hi - lo)) * bins); if (b >= 0 && b < bins) counts[b]++; else if (b >= bins) counts[bins - 1]++; }
  const m = Math.max(...counts) || 1, w = (hi - lo) / bins;
  counts.forEach((k, i) => box(c, lo + i * w, y0, w * 0.9, (k / m) * hmax, col, 'rgba(0,0,0,0)'));
}

VIZ.n4p3_riskmc = {
  ...STEP,
  title: 'One risk, 2,000 guesses at the emission rate',
  eq: 'chance = 1 − e^(−q × 0.5 × 1 ÷ Q)  ·  q drawn at random around 25 quanta/h  ·  Q = ACH × 144 m³',
  note: 'Nobody knows q, the infectious aerosol a person gives off, to better than a factor of a few. So draw 2,000 values of q, work out the chance for each, and look at the spread. Widen the uncertainty and the answer widens with it. The gold lines are the 5th, 50th and 95th percentiles.',
  h: 320,
  params: [
    { k: 'a', label: 'Air changes per hour', min: 0.5, max: 12, val: 3.75, step: 0.25 },
    { k: 's', label: 'Uncertainty in ln q (σ)', min: 0.1, max: 1.5, val: 0.8, step: 0.1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const xs = riskDraws(5, 2000, 25, Number(P.s), Number(P.a)).map(x => 100 * x), hi = 30;
    c.resize(); c.bg(); c.view(-1.5, hi + 1.5, -0.25, 1.15, false);
    hist(c, xs, 0, hi, 60, 0, 1, 'rgba(157,140,255,.8)');
    c.path([[0, 0], [hi, 0]], MUTED, 1.2);
    for (let v = 0; v <= hi; v += 5) c.txt(c.X(v), c.Y(0) + 6, `${v}%`, MUTED, 11, 'center');
    [0.05, 0.5, 0.95].forEach(f => { const v = Math.min(hi, percentile(xs, f)); c.path([[v, 0], [v, 1.05]], GOLD, 1.5); });
    c.txt(c.X(hi), c.Y(1.12), 'chance of infection, 1 hour, one infectious person', MUTED, 11, 'right');
  },
  stats(_S: any, P: any) {
    const xs = riskDraws(5, 2000, 25, Number(P.s), Number(P.a)).map(x => 100 * x);
    return [['Median', `${percentile(xs, 0.5).toFixed(1)}%`], ['5% to 95%', `${percentile(xs, 0.05).toFixed(1)}% to ${percentile(xs, 0.95).toFixed(1)}%`]];
  },
};

/** Paired comparison: the same q draws under the closed room (0.5 ACH) and a layout; returns the risk reductions in %, one per draw. */
export function reductionDraws(seed: number, n: number, sigma: number, achLayout: number, achClosed = 0.5) {
  const a = riskDraws(seed, n, 25, sigma, achClosed), b = riskDraws(seed, n, 25, sigma, achLayout);
  return a.map((pa, k) => (100 * (pa - b[k])) / pa);
}

VIZ.n4p3_paired = {
  ...STEP,
  title: 'Absolute risk is fuzzy; the reduction is sharp',
  eq: 'reduction = (risk closed − risk with the change) ÷ risk closed  ·  the same 2,000 values of q for both',
  note: 'Top: the chance of infection in the closed room (red, 0.5 air changes per hour) and with your change (green), both very spread out because q is unknown. Bottom: the reduction, worked out draw by draw with the same q. It is far narrower: q affects both rooms almost equally, so it mostly cancels.',
  h: 400,
  params: [{ k: 'a', label: 'Air changes per hour with the change', min: 1, max: 12, val: 6, step: 0.5 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const a = Number(P.a), cl = riskDraws(5, 2000, 25, 0.8, 0.5).map(x => 100 * x), lo = riskDraws(5, 2000, 25, 0.8, a).map(x => 100 * x), red = reductionDraws(5, 2000, 0.8, a);
    c.resize(); c.bg(); c.view(-6, 106, -0.35, 2.5, false);
    hist(c, cl, 0, 100, 50, 1.35, 0.95, 'rgba(248,81,73,.6)'); hist(c, lo, 0, 100, 50, 1.35, 0.95, 'rgba(63,185,80,.6)');
    c.path([[0, 1.35], [100, 1.35]], MUTED, 1.2); for (let v = 0; v <= 100; v += 20) c.txt(c.X(v), c.Y(1.35) + 4, `${v}%`, MUTED, 11, 'center');
    c.txt(c.X(100), c.Y(2.45), 'chance of infection', MUTED, 11, 'right');
    hist(c, red, 0, 100, 100, 0, 0.95, 'rgba(157,140,255,.85)');
    c.path([[0, 0], [100, 0]], MUTED, 1.2); for (let v = 0; v <= 100; v += 20) c.txt(c.X(v), c.Y(0) + 4, `${v}%`, MUTED, 11, 'center');
    c.txt(c.X(0), c.Y(1.05), 'risk reduction', LESSON, 11, 'left');
  },
  stats(_S: any, P: any) {
    const red = reductionDraws(5, 2000, 0.8, Number(P.a));
    return [['Reduction, median', `${percentile(red, 0.5).toFixed(1)}%`], ['5% to 95%', `${percentile(red, 0.05).toFixed(1)}% to ${percentile(red, 0.95).toFixed(1)}%`]];
  },
};

/* =============================================================== volume rendering: light through fog */

/** Light left after passing cells with these opacities, front to back: multiply by (1 − α) for each cell. */
export const transmitted = (alphas: number[]) => alphas.reduce((t, a) => t * (1 - a), 1);
/** Opacity of one cell from its concentration: α = 1 − e^(−k × c). */
export const cellAlpha = (conc: number, k: number) => 1 - Math.exp(-k * conc);
export const RAY_CONC = Array.from({ length: 16 }, (_, i) => +Math.exp(-((i - 8) ** 2) / 8).toFixed(3));

VIZ.n4p3_ray = {
  ...STEP,
  title: 'One ray through the aerosol cloud',
  eq: 'α = 1 − e^(−k × concentration)  ·  light left = (1 − α₁) × (1 − α₂) × ...',
  note: 'One line of sight through 16 cells of the room, from your eye on the left. Darker orange cells hold more aerosol. Each cell blocks a share α of the light reaching it; the white line is how much light is left. Turn the opacity scale k up and the cloud turns solid; down and it vanishes. Choosing k is choosing what the viewer sees.',
  h: 300,
  params: [{ k: 'k', label: 'Opacity scale k', min: 0, max: 2, val: 0.4, step: 0.05 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const k = Number(P.k), al = RAY_CONC.map(v => cellAlpha(v, k));
    c.resize(); c.bg(); c.view(-2.2, 17.5, -0.9, 1.5, false);
    RAY_CONC.forEach((v, i) => box(c, i, -0.75, 0.95, 0.5, `rgba(240,136,62,${(0.1 + 0.9 * v).toFixed(2)})`));
    let t = 1; const pts: [number, number][] = [[0, 1]];
    al.forEach((a, i) => { t *= 1 - a; pts.push([i + 1, t]); });
    c.path(pts, TXT, 2.5); c.dot(-1, -0.5, 7, BACK); c.txt(c.X(-1), c.Y(-0.75) + 6, 'eye', BACK, 12, 'center'); c.path([[0, 0], [16, 0]], MUTED, 1); c.txt(c.X(0) - 6, c.Y(1) - 7, '100%', MUTED, 11, 'right'); c.txt(c.X(0) - 6, c.Y(0) - 7, '0%', MUTED, 11, 'right');
    c.txt(c.X(16.2), c.Y(t) - 7, `${(100 * t).toFixed(0)}%`, TXT, 13, 'left');
    c.txt(c.X(0), c.Y(1.45), 'light left along the ray', TXT, 12, 'left');
  },
  stats(_S: any, P: any) { const k = Number(P.k); return [['Light reaching the back', `${(100 * transmitted(RAY_CONC.map(v => cellAlpha(v, k)))).toFixed(1)}%`]]; },
};
