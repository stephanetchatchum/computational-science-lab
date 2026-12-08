/**
 * Interactive lesson pictures for project n3p2 (Landing on a Comet). Every widget name starts with 'n3p2_'.
 * Every number on screen is computed here with the formula the lesson teaches; the functions are exported and tested
 * in tests/lessons_n3p2.test.ts.
 *
 * The pictures share one toy comet: two spheres ("lobes"), a big one and a small one, overlapping at a neck,
 * with 67P's published mass. Gravity is the pull of the two lobes (or of a cloud of mass elements filling them).
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, rad, LESSON, FORCE, UP, BACK, MUTED, arrow, rng } from '../lessons01.js';

export type { VizCtx };

/* ---------------------------------------------------------------- the numbers */

export const G_SI = 6.674e-11;
export const M67P = 9.982e12, R67P = 1650, PERIOD_H = 12.4, G_EARTH = 9.81;
export const GM67P = G_SI * M67P;
/** Surface gravity GM/R², m/s². */
export const surfaceG = (M: number, R: number) => (G_SI * M) / (R * R);
/** Escape speed √(2GM/R), m/s. */
export const escapeV = (M: number, R: number) => Math.sqrt((2 * G_SI * M) / R);
/** m/s to km/h. */
export const kmh = (v: number) => v * 3.6;
/** Time to fall h metres from rest at constant g, and the speed on arrival. */
export const dropTime = (h: number, g: number) => Math.sqrt((2 * h) / g);
export const dropSpeed = (h: number, g: number) => Math.sqrt(2 * g * h);
/** Height reached (above the surface) by something thrown straight up at v from a sphere: energy kept, gravity falling as 1/r². Infinity if it escapes. */
export function throwHeight(v: number, GM = GM67P, R = R67P) { const inv = 1 / R - (v * v) / (2 * GM); return inv <= 0 ? Infinity : 1 / inv - R; }
/** Bounce: height after k bounces from drop height h with restitution e. */
export const bounceHeight = (h: number, e: number, k = 1) => h * e ** (2 * k);
/** Degrees turned after t hours, and how far a surface point at radius r moves for a turn of deg degrees. */
export const spinDeg = (hours: number, P = PERIOD_H) => (360 * hours) / P;
export const arcFor = (r: number, deg: number) => r * rad(deg);
/** Linear interpolation of the touchdown moment: height h0 before a step, h1 after it, as a fraction of the step. */
export const crossFraction = (h0: number, h1: number) => h0 / (h0 - h1);

/** The toy comet: lobe centres (x, y, z) and radii in metres, and each lobe's share of the mass (by volume). */
export const LOBES = [{ c: [-500, 0, 0], r: 1500 }, { c: [1700, 0, 0], r: 1000 }] as const;
const VOL = LOBES.map(l => l.r ** 3), FRAC = VOL.map(v => v / (VOL[0] + VOL[1]));
export const lobeFrac = (i: number) => FRAC[i];

/** Throw darts at a box, keep those inside either lobe: the mass elements. 3D points; the z = 0 slice is drawn. */
export function makeCloud(tries: number, seed = 3) {
  const r = rng(seed), kept: number[][] = [], lobe: number[] = [];
  for (let i = 0; i < tries; i++) {
    const p = [-2000 + 4700 * r(), -1500 + 3000 * r(), -1500 + 3000 * r()];
    const d = LOBES.map(l => Math.hypot(p[0] - l.c[0], p[1] - l.c[1], p[2] - l.c[2]) - l.r);
    if (d[0] <= 0 || d[1] <= 0) { kept.push(p); lobe.push(d[0] <= 0 ? 0 : 1); }
  }
  return { kept, lobe };
}
/** Sum the pull of every element (each of mass M/N) at point p: a = Σ G m (rᵢ − p) / |rᵢ − p|³. */
export function gravityAt(p: number[], elements: number[][], M = M67P) {
  const m = M / elements.length, a = [0, 0, 0];
  for (const q of elements) {
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], d = Math.hypot(dx, dy, dz), k = (G_SI * m) / (d * d * d);
    a[0] += k * dx; a[1] += k * dy; a[2] += k * dz;
  }
  return a;
}
export const centreOf = (pts: number[][]) => [0, 1, 2].map(i => pts.reduce((s, p) => s + p[i], 0) / pts.length);
export const norm = (v: number[]) => Math.hypot(...v);
/** Angle in degrees between the pull a and the direction from p to the centre of mass. */
export function leanDeg(p: number[], a: number[], com: number[]) {
  const d = com.map((v, i) => v - p[i]), c = (a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) / (norm(a) * norm(d));
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
}
const CLOUD = makeCloud(6000, 3);

/* 2D flights over the toy comet, in the z = 0 plane, with each lobe pulling as a point at its centre. */
export function acc2(x: number, y: number): [number, number] {
  let ax = 0, ay = 0;
  LOBES.forEach((l, i) => { const dx = l.c[0] - x, dy = l.c[1] - y, d = Math.hypot(dx, dy), k = (GM67P * FRAC[i]) / (d * d * d); ax += k * dx; ay += k * dy; });
  return [ax, ay];
}
/** Height above the surface: negative means inside the comet. */
export const height2 = (x: number, y: number) => Math.min(...LOBES.map(l => Math.hypot(x - l.c[0], y - l.c[1]) - l.r));
const nearestLobe = (x: number, y: number) => (Math.hypot(x - LOBES[0].c[0], y - LOBES[0].c[1]) - LOBES[0].r <= Math.hypot(x - LOBES[1].c[0], y - LOBES[1].c[1]) - LOBES[1].r ? 0 : 1);
function rk4s(s: number[], dt: number) {
  const f = (u: number[]) => { const a = acc2(u[0], u[1]); return [u[2], u[3], a[0], a[1]]; };
  const add = (u: number[], k: number, v: number[]) => u.map((x, i) => x + k * v[i]);
  const k1 = f(s), k2 = f(add(s, dt / 2, k1)), k3 = f(add(s, dt / 2, k2)), k4 = f(add(s, dt, k3));
  return s.map((x, i) => x + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
export interface Flight { hit: boolean; t: number; s: number[]; path: [number, number][] }
/** Fly with RK4 steps of dt seconds until the lander goes below the surface, then interpolate back to the touchdown moment. */
export function fly(x: number, y: number, vx: number, vy: number, dt = 2, tmax = 40000): Flight {
  let s = [x, y, vx, vy], t = 0, h0 = height2(x, y); const path: [number, number][] = [[x, y]];
  while (t < tmax) {
    const n = rk4s(s, dt), h1 = height2(n[0], n[1]);
    if (h1 < 0) { const f = crossFraction(h0, h1); s = s.map((v, i) => v + f * (n[i] - v)); t += f * dt; path.push([s[0], s[1]]); return { hit: true, t, s, path }; }
    s = n; t += dt; h0 = h1; path.push([s[0], s[1]]);
    if (Math.hypot(s[0], s[1]) > 30000) break;
  }
  return { hit: false, t, s, path };
}
/** Bounce: split v into the part along the outward normal n and the rest; reverse the normal part and multiply it by e. */
export function bounceV(vx: number, vy: number, nx: number, ny: number, e: number): [number, number] {
  const vn = vx * nx + vy * ny, tx = vx - vn * nx, ty = vy - vn * ny;
  return [tx - e * vn * nx, ty - e * vn * ny];
}
/** Arrive on top of the big lobe at speed v, tilted ang degrees towards the small lobe, and bounce up to maxb times. */
export function bounceRun(v: number, e: number, ang: number, maxb = 8) {
  let x = -500, y = 1500, vx = v * Math.sin(rad(ang)), vy = -v * Math.cos(rad(ang));
  const hops: Flight[] = [];
  for (let b = 0; b < maxb; b++) {
    const L = LOBES[nearestLobe(x, y)], d = Math.hypot(x - L.c[0], y - L.c[1]), nx = (x - L.c[0]) / d, ny = (y - L.c[1]) / d;
    [vx, vy] = bounceV(vx, vy, nx, ny, e);
    if (Math.hypot(vx, vy) < 0.005 || vx * nx + vy * ny < 0.002) break;
    const r = fly(x + nx * 0.01, y + ny * 0.01, vx, vy, 2, 60000);
    hops.push(r);
    if (!r.hit) break;
    [x, y, vx, vy] = r.s;
  }
  return hops;
}
/** The mission: release at (−500, ry), falling at 0.05 m/s, with a sideways speed vx. Where does it land? */
export const RELEASE_X = -500, TARGET_X = 300;
export const landX = (vxMs: number, ry = 3500) => fly(RELEASE_X, ry, vxMs, -0.05, 2, 200000).s[0];
/** Bisection on the sideways speed, in mm/s, for k halvings of the bracket [0, 200] mm/s. */
export function shootBracket(k: number, ry = 3500, lo = 0, hi = 200) {
  const miss = (mm: number) => landX(mm / 1000, ry) - TARGET_X;
  let a = lo, b = hi, fa = miss(a);
  for (let i = 0; i < k; i++) { const m = (a + b) / 2, fm = miss(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
  return [a, b];
}
const SOL: Record<number, number> = {};
export function solveVx(ry: number) { if (SOL[ry] === undefined) { const [a, b] = shootBracket(30, ry, 0, ry > 4000 ? 120 : 200); SOL[ry] = (a + b) / 2; } return SOL[ry]; }
/** Landing metres per mm/s, by a central difference: (land(v + δ) − land(v − δ)) / 2δ. */
export const sensitivity = (vmm: number, dmm: number, ry = 3500) => (landX((vmm + dmm) / 1000, ry) - landX((vmm - dmm) / 1000, ry)) / (2 * dmm);

/* ---------------------------------------------------------------- drawing helpers */
const WHITE = '#e6edf3', RED = '#f85149', GOLD = '#e3b341';
function disc(c: VizCtx, x: number, y: number, r: number, fill: string, stroke = 'rgba(255,255,255,.25)') {
  const ctx = c.ctx; ctx.save(); ctx.beginPath(); ctx.arc(c.X(x), c.Y(y), Math.abs(c.X(x + r) - c.X(x)), 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
}
function comet2d(c: VizCtx, fill = 'rgba(150,140,130,.45)') { LOBES.forEach(l => disc(c, l.c[0], l.c[1], l.r, fill, 'rgba(0,0,0,0)')); LOBES.forEach(l => { const ctx = c.ctx; ctx.save(); ctx.beginPath(); ctx.arc(c.X(l.c[0]), c.Y(l.c[1]), Math.abs(c.X(l.c[0] + l.r) - c.X(l.c[0])), 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore(); }); }
function legend(c: VizCtx, items: [string, string][]) { items.forEach(([t, col], i) => { c.ctx.save(); c.ctx.fillStyle = col; c.ctx.fillRect(14, 16 + i * 20, 14, 4); c.ctx.restore(); c.txt(34, 9 + i * 20, t, col, 12, 'left'); }); }
const fmtE = (v: number, d = 2) => { const [m, e] = v.toExponential(d).split('e'); return `${m} × 10^${Number(e)}`; };
const sup = (s: string) => s.replace(/\^(-?\d+)/g, (_, n: string) => n.split('').map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(ch)] ?? '⁻').join(''));
export const sci = (v: number, d = 2) => sup(fmtE(v, d));

/* ---------------------------------------------------------------- step 1 */

VIZ.n3p2_lumps = {
  ...STEP,
  title: 'A comet made of darts that landed inside',
  eq: 'throw random points into a box  ·  keep the ones inside a lobe  ·  each kept point gets mass M ÷ N',
  note: 'This is a flat slice so you can see it; your build does the same in 3D. Every dot is a random point in the box. Purple ones landed inside one of the two lobes and are kept; grey ones are thrown away. More tries fill the shape more evenly.',
  h: 340,
  params: [{ k: 'n', label: 'Random tries', min: 100, max: 3000, val: 600, step: 100 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const n = Number(P.n), r = rng(5);
    c.resize(); c.bg(); c.view(-2300, 3000, -1900, 1900, true);
    const ctx = c.ctx; ctx.save(); ctx.strokeStyle = MUTED; ctx.setLineDash([5, 4]); ctx.strokeRect(c.X(-2000), c.Y(1500), c.X(2700) - c.X(-2000), c.Y(-1500) - c.Y(1500)); ctx.restore();
    LOBES.forEach(l => { ctx.save(); ctx.beginPath(); ctx.arc(c.X(l.c[0]), c.Y(0), c.X(l.r) - c.X(0), 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.stroke(); ctx.restore(); });
    for (let i = 0; i < n; i++) {
      const x = -2000 + 4700 * r(), y = -1500 + 3000 * r(), inside = LOBES.some(l => Math.hypot(x - l.c[0], y) <= l.r);
      c.dot(x, y, 2.2, inside ? LESSON : 'rgba(200,210,225,.25)');
    }
    c.txt(c.X(-2000), c.Y(1500) - 20, 'the box', MUTED, 12, 'left');
    c.txt(c.X(-500), c.Y(-1500) + 6, 'big lobe', WHITE, 12, 'center');
    c.txt(c.X(1700), c.Y(-1000) + 6, 'small lobe', WHITE, 12, 'center');
  },
  stats(_S: any, P: any) {
    const n = Number(P.n), r = rng(5); let kept = 0;
    for (let i = 0; i < n; i++) { const x = -2000 + 4700 * r(), y = -1500 + 3000 * r(); if (LOBES.some(l => Math.hypot(x - l.c[0], y) <= l.r)) kept++; }
    return [['Kept (the elements)', `${kept} of ${n}`], ['Mass of each element', `${sci(M67P)} ÷ ${kept} = ${sci(M67P / kept)} kg`]];
  },
};

VIZ.n3p2_spin = {
  ...STEP,
  title: 'The ground turns under you',
  eq: 'angle turned = 360° × time ÷ period  ·  distance moved = r × angle in radians',
  note: 'Seen from above. The comet turns once every 12.4 hours. The orange dot is a landing target on the small lobe. Turn the comet and watch how far the target moves. Far from the centre, each degree moves it further.',
  h: 360,
  params: [{ k: 'deg', label: 'Angle turned', min: 0, max: 360, val: 30, step: 1, unit: '°' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const deg = Number(P.deg), a = rad(deg), rot = (x: number, y: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    c.resize(); c.bg(); c.view(-3300, 3300, -3100, 3100, true);
    LOBES.forEach(l => { const [x, y] = rot(l.c[0], 0); disc(c, x, y, l.r, 'rgba(150,140,130,.45)'); });
    const t0: [number, number] = [2700, 0], t1 = rot(2700, 0);
    const path: [number, number][] = []; for (let i = 0; i <= 40; i++) { const b = a * i / 40; path.push([2700 * Math.cos(b), 2700 * Math.sin(b)]); }
    c.path(path, GOLD, 2); c.dot(t0[0], t0[1], 5, MUTED); c.dot(t1[0], t1[1], 7, FORCE); c.dot(0, 0, 4, WHITE);
    c.txt(c.X(t1[0]) + (t1[0] >= 0 ? 10 : -10), c.Y(t1[1]) - 8, 'target', FORCE, 13, t1[0] >= 0 ? 'left' : 'right');
    c.txt(c.X(0) + 8, c.Y(0) + 6, 'centre', MUTED, 11, 'left');
  },
  stats(_S: any, P: any) {
    const deg = Number(P.deg);
    return [['Time to turn that far', PERIOD_H * deg / 360 < 1 ? `12.4 h × ${deg} ÷ 360 = ${(60 * PERIOD_H * deg / 360).toFixed(1)} min` : `12.4 h × ${deg} ÷ 360 = ${(PERIOD_H * deg / 360).toFixed(2)} h`], ['Target moves (r = 2,700 m)', `${n0s(arcFor(2700, deg))} m along its circle`], ['Per degree', `${arcFor(2700, 1).toFixed(1)} m`]];
  },
};
const n0s = (x: number) => Math.round(x).toLocaleString('en-US');

/* ---------------------------------------------------------------- step 2 */

/** g for a ball of radius R (m) and density rho (kg/m³). */
export const gFromDensity = (R: number, rho: number) => surfaceG(rho * (4 / 3) * Math.PI * R ** 3, R);
export const BODIES: [string, number, number][] = [['Earth', 3.986e14, 6.371e6], ['Moon', 4.9028e12, 1.7374e6], ['Ceres', 6.263e10, 4.697e5], ['67P', GM67P, R67P]];

VIZ.n3p2_gscale = {
  ...STEP,
  title: 'How strong is the pull?',
  eq: 'g = G M ÷ R²  ·  each step on this ruler is 10 times weaker than the one to its right',
  note: 'A ruler where each mark is ten times the one before. Earth, the Moon, the dwarf planet Ceres and comet 67P are fixed. The purple dot is a ball of rock you can change. 67P sits far to the left: about 40,000 times weaker than Earth. Make the ball bigger or denser and watch it move right.',
  h: 300,
  params: [
    { k: 'R', label: 'Radius of your ball', min: 500, max: 5000, val: 1650, step: 50, unit: ' m' },
    { k: 'rho', label: 'Density (kg per m³)', min: 200, max: 3000, val: 530, step: 10 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const g = gFromDensity(Number(P.R), Number(P.rho));
    c.resize(); c.bg(); c.view(-5.6, 1.6, -3, 3, false);
    c.path([[-5, 0], [1.2, 0]], MUTED, 1.5);
    for (let p = -5; p <= 1; p++) { c.path([[p, -0.15], [p, 0.15]], MUTED, 1); c.txt(c.X(p), c.Y(0) + 12, p === 0 ? '1' : p === 1 ? '10' : `10${sup('^' + p)}`, MUTED, 11, 'center'); }
    c.txt(c.X(1.2), c.Y(0) + 34, 'm/s²', MUTED, 11, 'right');
    BODIES.forEach(([name, gm, r], i) => { const v = Math.log10(gm / (r * r)), up = i % 2 === 0 ? 1.4 : 0.7; c.dot(v, 0, 6, i === 3 ? FORCE : WHITE); c.path([[v, 0.2], [v, up - 0.15]], 'rgba(200,210,225,.3)', 1); c.txt(c.X(v), c.Y(up) - 18, `${name} ${(gm / (r * r)).toPrecision(3)}`, i === 3 ? FORCE : WHITE, 12, 'center'); });
    const v = Math.log10(g); c.dot(v, 0, 7, LESSON); c.path([[v, -0.2], [v, -1.1]], LESSON, 1); c.txt(c.X(v), c.Y(-1.2), `your ball ${g.toPrecision(3)}`, LESSON, 13, 'center');
  },
  stats(_S: any, P: any) {
    const R = Number(P.R), rho = Number(P.rho), M = rho * (4 / 3) * Math.PI * R ** 3, g = surfaceG(M, R);
    return [['Mass', `${sci(M)} kg`], ['g = GM ÷ R²', `${sci(g)} m/s²`], ['Earth ÷ this', n0s(G_EARTH / g)]];
  },
};

VIZ.n3p2_escape = {
  ...STEP,
  title: 'Throw it up: does it come back?',
  eq: 'height reached: 1 ÷ (1/R − v² ÷ 2GM) − R  ·  never comes back when v ≥ √(2GM/R)',
  note: 'Throw a stone straight up from 67P. The curve shows how high it climbs for each throwing speed. It climbs slowly at first, then faster and faster, then the curve shoots off the top: past that speed the stone never comes back. That speed is the escape speed.',
  h: 340,
  params: [{ k: 'v', label: 'Throwing speed', min: 0.05, max: 1.1, val: 0.6, step: 0.01, unit: ' m/s' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const v = Number(P.v), ve = escapeV(M67P, R67P), top = 20000;
    c.resize(); c.bg(); c.view(-0.08, 1.15, -2600, 22500, false);
    c.path([[0, 0], [1.12, 0]], MUTED, 1.5); c.path([[0, 0], [0, top]], MUTED, 1.5);
    for (let s = 0.2; s <= 1.01; s += 0.2) c.txt(c.X(s), c.Y(0) + 8, s.toFixed(1), MUTED, 11, 'center');
    c.txt(c.X(1.12), c.Y(0) + 26, 'throwing speed, m/s', MUTED, 11, 'right');
    for (const k of [5000, 10000, 15000, 20000]) c.txt(c.X(0) - 6, c.Y(k) - 7, `${k / 1000} km`, MUTED, 11, 'right');
    const pts: [number, number][] = []; for (let s = 0; s < ve; s += 0.002) { const h = throwHeight(s); if (h > top) break; pts.push([s, h]); }
    c.path(pts, LESSON, 2.5);
    c.path([[ve, 0], [ve, top]], 'rgba(248,81,73,.7)', 1.5); c.txt(c.X(ve) + 6, c.Y(top) + 2, `escape ${ve.toFixed(3)} m/s`, RED, 12, 'left');
    const h = throwHeight(v);
    if (h <= top) { c.dot(v, h, 7, FORCE); c.txt(c.X(v) - 10, c.Y(h) - 22, `${n0s(h)} m`, FORCE, 13, 'right'); }
    else { c.dot(v, top, 7, FORCE); c.txt(c.X(v) - 10, c.Y(top) + 4, h === Infinity ? 'gone for good' : 'off the top', FORCE, 13, 'right'); }
  },
  stats(_S: any, P: any) {
    const v = Number(P.v), h = throwHeight(v), ve = escapeV(M67P, R67P);
    return [['Height reached', h === Infinity ? 'never comes back' : `${n0s(h)} m`], ['Escape speed', `${ve.toFixed(3)} m/s = ${kmh(ve).toFixed(2)} km/h`]];
  },
};

/* ---------------------------------------------------------------- step 3 */

VIZ.n3p2_sumpull = {
  ...STEP,
  title: 'Many small pulls, one total',
  eq: 'a = Σ G m (rᵢ − p) ÷ |rᵢ − p|³  ·  added up over every element',
  note: 'Move the lander around the comet. The blue arrow is the pull of all the elements in the big lobe, the green arrow the pull of the small lobe; the orange arrow is their sum, the real pull. The dashed line points at the centre of mass. Near the neck the orange arrow leans away from it.',
  h: 380,
  params: [
    { k: 'x', label: 'Lander across', min: -2500, max: 3200, val: 800, step: 50, unit: ' m' },
    { k: 'y', label: 'Lander up', min: 600, max: 2600, val: 900, step: 50, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const p = [Number(P.x), Number(P.y), 0], com = centreOf(CLOUD.kept);
    c.resize(); c.bg(); c.view(-2600, 3400, -1700, 3000, true);
    comet2d(c);
    CLOUD.kept.forEach((q, i) => { if (i % 6 === 0 && Math.abs(q[2]) < 400) c.dot(q[0], q[1], 1.6, 'rgba(230,237,243,.35)'); });
    const big = CLOUD.kept.filter((_, i) => CLOUD.lobe[i] === 0), small = CLOUD.kept.filter((_, i) => CLOUD.lobe[i] === 1), N = CLOUD.kept.length;
    const aB = gravityAt(p, big, (M67P * big.length) / N), aS = gravityAt(p, small, (M67P * small.length) / N), aT = aB.map((v, i) => v + aS[i]);
    const s = 1000 / norm(aT);
    const ctx = c.ctx; ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = MUTED; ctx.beginPath(); ctx.moveTo(c.X(p[0]), c.Y(p[1])); ctx.lineTo(c.X(com[0]), c.Y(com[1])); ctx.stroke(); ctx.restore();
    c.dot(com[0], com[1], 4, WHITE); c.txt(c.X(com[0]), c.Y(com[1]) + 8, 'centre of mass', MUTED, 11, 'center');
    arrow(c, p[0], p[1], p[0] + aB[0] * s, p[1] + aB[1] * s, BACK, undefined, 2.5);
    arrow(c, p[0], p[1], p[0] + aS[0] * s, p[1] + aS[1] * s, UP, undefined, 2.5);
    arrow(c, p[0], p[1], p[0] + aT[0] * s, p[1] + aT[1] * s, FORCE, undefined, 4);
    legend(c, [['pull of the big lobe', BACK], ['pull of the small lobe', UP], ['total pull', FORCE], ['towards the centre of mass', MUTED]]);
    c.dot(p[0], p[1], 6, LESSON);
  },
  stats(_S: any, P: any) {
    const p = [Number(P.x), Number(P.y), 0], a = gravityAt(p, CLOUD.kept), com = centreOf(CLOUD.kept);
    return [['Total pull', `${sci(norm(a))} m/s²`], ['Lean away from the centre', `${leanDeg(p, a, com).toFixed(1)}°`], ['Elements', `${CLOUD.kept.length}`]];
  },
};

/** Percentage difference between the shape's pull and a point mass at the centre of mass, at distance k radii along a direction. */
export function farDiff(k: number, dirDeg = 0, elements = CLOUD.kept) {
  const com = centreOf(elements), d = k * R67P, p = [com[0] + d * Math.cos(rad(dirDeg)), com[1] + d * Math.sin(rad(dirDeg)), com[2]];
  const a = norm(gravityAt(p, elements)), ap = GM67P / (d * d);
  return (100 * (a - ap)) / ap;
}

VIZ.n3p2_farpoint = {
  ...STEP,
  title: 'From far away, a lumpy comet pulls like a dot',
  eq: 'shape: add up every element  ·  dot: G M ÷ r²  ·  difference shrinks as you move away',
  note: 'The curve is how different the shape\'s pull is from a single dot holding all the mass, at each distance. Close in, the lumps matter a lot. By ten radii the difference is tiny. Turn the direction: along the long axis (0°) the lumps show most.',
  h: 330,
  params: [
    { k: 'k', label: 'Distance (in radii of 1,650 m)', min: 1.5, max: 12, val: 10, step: 0.5 },
    { k: 'dir', label: 'Direction', min: 0, max: 90, val: 0, step: 15, unit: '°' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const k = Number(P.k), dir = Number(P.dir);
    c.resize(); c.bg(); c.view(0.3, 12.8, -12, 44, false);
    c.path([[1, 0], [12.2, 0]], MUTED, 1.5); c.path([[1, -10], [1, 40]], MUTED, 1.5);
    for (let s = 2; s <= 12; s += 2) c.txt(c.X(s), c.Y(-10) + 6, `${s}`, MUTED, 11, 'center');
    c.txt(c.X(12.2), c.Y(-10) + 22, 'distance, radii', MUTED, 11, 'right');
    for (const v of [-10, 0, 10, 20, 30, 40]) c.txt(c.X(1) - 6, c.Y(v) - 7, `${v}%`, MUTED, 11, 'right');
    const pts: [number, number][] = []; for (let s = 1.5; s <= 12.01; s += 0.25) pts.push([s, Math.max(-10, Math.min(40, farDiff(s, dir)))]);
    c.path(pts, LESSON, 2.5);
    const d = farDiff(k, dir); c.dot(k, Math.max(-10, Math.min(40, d)), 7, FORCE);
    c.txt(c.X(k) + (k > 9 ? -10 : 10), c.Y(Math.max(-10, Math.min(40, d))) - 26, `${d.toFixed(2)}%`, FORCE, 13, k > 9 ? 'right' : 'left');
  },
  stats(_S: any, P: any) {
    const k = Number(P.k), dir = Number(P.dir), d = k * R67P;
    return [['Dot pull G M ÷ r²', `${sci(GM67P / (d * d))} m/s²`], ['Shape differs by', `${farDiff(k, dir).toFixed(2)}%`]];
  },
};

VIZ.n3p2_field = {
  ...STEP,
  title: 'Which way is down?',
  eq: 'each arrow: the summed pull there  ·  colour: how far it leans away from the centre of mass',
  note: 'A slice through the middle of the comet. Each arrow points the way a dropped stone would start to fall, all drawn the same length. White arrows point at the centre of mass; the more orange, the more they lean away. Look at the neck, between the lobes.',
  h: 400,
  params: [{ k: 'n', label: 'Arrows across', min: 10, max: 26, val: 18, step: 2 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const n = Number(P.n), com = centreOf(CLOUD.kept), els = CLOUD.kept.filter((_, i) => i % 3 === 0);
    c.resize(); c.bg(); c.view(-2600, 3300, -2600, 2600, true);
    comet2d(c);
    const step = 5900 / n, L = step * 0.38;
    for (let x = -2600 + step / 2; x < 3300; x += step) for (let y = -2600 + step / 2; y < 2600; y += step) {
      if (height2(x, y) < 60) continue;
      const p = [x, y, 0], a = gravityAt(p, els), lean = leanDeg(p, a, com), u = Math.min(1, lean / 40), A = norm(a);
      const col = `rgb(${Math.round(230 + 10 * u)},${Math.round(237 - 101 * u)},${Math.round(243 - 181 * u)})`;
      arrow(c, x - (a[0] / A) * L, y - (a[1] / A) * L, x + (a[0] / A) * L, y + (a[1] / A) * L, col, undefined, 1.8);
    }
    c.dot(com[0], com[1], 5, LESSON); c.txt(c.X(com[0]), c.Y(com[1]) + 8, 'centre of mass', LESSON, 11, 'center');
  },
  stats() {
    const com = centreOf(CLOUD.kept), p = [800, 900, 0], q = [-500, 2000, 0];
    return [['Above the neck (800, 900)', `leans ${leanDeg(p, gravityAt(p, CLOUD.kept), com).toFixed(0)}°`], ['Above the big lobe (−500, 2000)', `leans ${leanDeg(q, gravityAt(q, CLOUD.kept), com).toFixed(0)}°`]];
  },
};

/* ---------------------------------------------------------------- step 4 */

VIZ.n3p2_drop = {
  ...STEP,
  title: 'The same drop on Earth and on 67P',
  eq: 'time to fall = √(2h ÷ g)  ·  speed on arrival = √(2 g h)',
  note: 'Both stones are dropped at the same moment from the same height. Move the clock. On Earth the stone lands before half a second. On the comet, after a whole minute it has fallen less than half the way.',
  h: 340,
  params: [
    { k: 't', label: 'Clock', min: 0, max: 300, val: 60, step: 1, unit: ' s' },
    { k: 'h', label: 'Drop height', min: 1, max: 10, val: 1, step: 1, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const t = Number(P.t), h = Number(P.h), gC = surfaceG(M67P, R67P);
    const yE = Math.max(0, h - 0.5 * G_EARTH * t * t), yC = Math.max(0, h - 0.5 * gC * t * t);
    c.resize(); c.bg(); c.view(-1, 11, -0.22 * h, 1.3 * h, false);
    c.path([[0, 0], [4, 0]], MUTED, 2); c.path([[6, 0], [10, 0]], MUTED, 2);
    c.path([[2, h], [2.6, h]], 'rgba(200,210,225,.3)', 1); c.path([[8, h], [8.6, h]], 'rgba(200,210,225,.3)', 1);
    c.sdot(c.X(2), c.Y(yE) - 9, 9, BACK); c.sdot(c.X(8), c.Y(yC) - 9, 9, FORCE);
    c.txt(c.X(2), c.Y(0) + 10, 'Earth', BACK, 13, 'center'); c.txt(c.X(8), c.Y(0) + 10, '67P', FORCE, 13, 'center');
    c.txt(c.X(2.7), c.Y(yE) - 16, yE === 0 ? 'landed' : `${yE.toFixed(2)} m`, BACK, 12, 'left');
    c.txt(c.X(8.7), c.Y(yC) - 16, yC === 0 ? 'landed' : `${yC.toFixed(2)} m`, FORCE, 12, 'left');
    c.txt(c.X(5), c.Y(1.22 * h), `clock ${t} s`, WHITE, 14, 'center');
  },
  stats(_S: any, P: any) {
    const h = Number(P.h), gC = surfaceG(M67P, R67P);
    return [['Earth: fall time', `${dropTime(h, G_EARTH).toFixed(2)} s`], ['67P: fall time', `${dropTime(h, gC).toFixed(1)} s`], ['67P: speed on arrival', `${dropSpeed(h, gC).toFixed(4)} m/s`]];
  },
};

VIZ.n3p2_touchdown = {
  ...STEP,
  title: 'Catching the moment it touches',
  eq: 'touchdown when the height changes sign  ·  fraction of the step = h_before ÷ (h_before − h_after)',
  note: 'The curve is the exact 1 m drop on 67P. The dots are the solver\'s steps. One step it is above the ground, the next it is below: it went through. The orange cross is the touchdown found by drawing a straight line between those two dots. Make the steps bigger and watch the dot sink deeper.',
  h: 330,
  params: [{ k: 'dt', label: 'Step', min: 4, max: 40, val: 16, step: 2, unit: ' s' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const dt = Number(P.dt), g = surfaceG(M67P, R67P), y = (t: number) => 1 - 0.5 * g * t * t;
    c.resize(); c.bg(); c.view(-8, 135, -0.55, 1.2, false);
    c.path([[0, 0], [130, 0]], MUTED, 2); c.txt(c.X(130), c.Y(0) - 18, 'ground', MUTED, 11, 'right');
    for (let s = 0; s <= 120; s += 30) c.txt(c.X(s), c.Y(-0.55) - 18, `${s} s`, MUTED, 11, 'center');
    const ex: [number, number][] = []; for (let t = 0; t <= 112; t += 1) ex.push([t, y(t)]); c.path(ex, 'rgba(230,237,243,.6)', 1.5);
    let k = 0; while (y((k + 1) * dt) > 0) k++;
    for (let i = 0; i <= k + 1; i++) c.dot(i * dt, y(i * dt), 4.5, i === k + 1 ? RED : LESSON);
    c.path([[k * dt, y(k * dt)], [(k + 1) * dt, y((k + 1) * dt)]], 'rgba(240,136,62,.6)', 1.5);
    const tc = (k + crossFraction(y(k * dt), y((k + 1) * dt))) * dt;
    c.path([[tc - 2, -0.06], [tc + 2, 0.06]], FORCE, 2.5); c.path([[tc - 2, 0.06], [tc + 2, -0.06]], FORCE, 2.5);
    c.txt(c.X((k + 1) * dt) + 8, c.Y(y((k + 1) * dt)) - 6, `${(-y((k + 1) * dt) * 100).toFixed(0)} cm below`, RED, 12, 'left');
  },
  stats(_S: any, P: any) {
    const dt = Number(P.dt), g = surfaceG(M67P, R67P), y = (t: number) => 1 - 0.5 * g * t * t;
    let k = 0; while (y((k + 1) * dt) > 0) k++;
    const tc = (k + crossFraction(y(k * dt), y((k + 1) * dt))) * dt;
    return [['Straight-line touchdown', `${tc.toFixed(1)} s`], ['Exact', `${dropTime(1, g).toFixed(1)} s`]];
  },
};

/* ---------------------------------------------------------------- step 5 */

VIZ.n3p2_bounce = {
  ...STEP,
  title: 'Each bounce keeps e of the speed',
  eq: 'speed after = e × speed before  ·  height after = e² × height before',
  note: 'A stone dropped from 1 m on 67P, bouncing straight up and down. Each bounce keeps a fraction e of the speed. Height grows with speed squared, so each bounce is e² as high. Notice the time axis: these are minutes, not seconds.',
  h: 320,
  params: [{ k: 'e', label: 'Restitution e', min: 0.1, max: 0.9, val: 0.5, step: 0.05 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const e = Number(P.e), g = surfaceG(M67P, R67P), tEnd = 600;
    c.resize(); c.bg(); c.view(-25, 640, -0.2, 1.2, false);
    c.path([[0, 0], [620, 0]], MUTED, 1.5);
    for (let s = 0; s <= 600; s += 120) c.txt(c.X(s), c.Y(0) + 6, `${s / 60} min`, MUTED, 11, 'center');
    const pts: [number, number][] = []; let t = 0, tb = 0;
    // first fall from rest, then parabolas starting at the ground with speed v
    const T1 = dropTime(1, g); for (; t <= Math.min(T1, tEnd); t += 1) pts.push([t, 1 - 0.5 * g * t * t]);
    let v = e * dropSpeed(1, g); tb = T1; let k = 1;
    while (tb < tEnd && v > 1e-4 && k < 12) {
      const T = (2 * v) / g; for (let s = 0; s <= T && tb + s <= tEnd; s += 1) pts.push([tb + s, v * s - 0.5 * g * s * s]);
      const hk = bounceHeight(1, e, k); if (k <= 3 && hk > 0.03) c.txt(c.X(tb + T / 2), c.Y(hk) - 18, `${hk.toFixed(3)} m`, FORCE, 12, 'center');
      tb += T; v *= e; k++;
    }
    c.path(pts, LESSON, 2.2);
    c.txt(c.X(0) + 6, c.Y(1) - 18, 'dropped from 1 m', MUTED, 11, 'left');
  },
  stats(_S: any, P: any) { const e = Number(P.e); return [['1st bounce', `${e}² × 1 = ${bounceHeight(1, e, 1).toFixed(3)} m`], ['2nd bounce', `${bounceHeight(1, e, 2).toFixed(4)} m`]]; },
};

VIZ.n3p2_split = {
  ...STEP,
  title: 'Only the part into the ground bounces',
  eq: 'v_n = v · n  ·  along = v − v_n n  ·  after = along − e v_n n',
  note: 'The grey line is sloping ground; n is the arrow standing straight out of it. The lander comes in along the purple arrow. Split it: the green part goes into the ground, the blue part slides along it. The bounce flips the green part and shrinks it by e; the blue part is kept. The orange arrow is the result.',
  h: 380,
  params: [
    { k: 'slope', label: 'Ground slope', min: -30, max: 30, val: 15, step: 1, unit: '°' },
    { k: 'ang', label: 'Coming in, tilted', min: -50, max: 50, val: 25, step: 1, unit: '°' },
    { k: 'e', label: 'Restitution e', min: 0, max: 1, val: 0.5, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const sl = rad(Number(P.slope)), an = rad(Number(P.ang)), e = Number(P.e);
    const nx = -Math.sin(sl), ny = Math.cos(sl), vx = Math.sin(an), vy = -Math.cos(an);
    const vn = vx * nx + vy * ny, [ox, oy] = bounceV(vx, vy, nx, ny, e), S = 2.6;
    c.resize(); c.bg(); c.view(-5, 5, -3.4, 3.6, true);
    c.path([[-5 * Math.cos(sl), -5 * Math.sin(sl)], [5 * Math.cos(sl), 5 * Math.sin(sl)]], MUTED, 3);
    arrow(c, 0, 0, nx * 1.4, ny * 1.4, WHITE, undefined, 1.5);
    arrow(c, -vx * S, -vy * S, 0, 0, LESSON, undefined, 3.5);
    arrow(c, 0, 0, vn * nx * S, vn * ny * S, UP, undefined, 2.5);
    arrow(c, 0, 0, (vx - vn * nx) * S, (vy - vn * ny) * S, BACK, undefined, 2.5);
    arrow(c, 0, 0, ox * S, oy * S, FORCE, undefined, 3.5);
    legend(c, [['coming in', LESSON], ['n, straight out of the ground', WHITE], ['part into the ground', UP], ['part along the ground', BACK], ['after the bounce', FORCE]]);
  },
  stats(_S: any, P: any) {
    const sl = rad(Number(P.slope)), an = rad(Number(P.ang)), e = Number(P.e), nx = -Math.sin(sl), ny = Math.cos(sl), vx = Math.sin(an), vy = -Math.cos(an);
    const [ox, oy] = bounceV(vx, vy, nx, ny, e);
    return [['Into the ground, v · n', (vx * nx + vy * ny).toFixed(3)], ['Speed after (came in at 1)', Math.hypot(ox, oy).toFixed(3)]];
  },
};

VIZ.n3p2_philae = {
  ...STEP,
  title: 'Arrive, bounce, and fly away',
  eq: 'between bounces: fly under the two lobes\' pull  ·  at each touch: normal part × −e',
  note: 'The lander arrives on top of the big lobe. Each touch keeps e of the speed into the ground and all of the speed along it, so it hops on, and downhill here is towards the neck. Each hop is drawn in a new colour. Try e = 0 and the bounce stops dead.',
  h: 400,
  params: [
    { k: 'v', label: 'Arrival speed', min: 0.1, max: 0.8, val: 0.5, step: 0.02, unit: ' m/s' },
    { k: 'e', label: 'Restitution e', min: 0, max: 0.8, val: 0.5, step: 0.05 },
    { k: 'ang', label: 'Arrival tilt', min: 0, max: 40, val: 20, step: 5, unit: '°' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const hops = bounceRun(Number(P.v), Number(P.e), Number(P.ang));
    const pts = hops.flatMap(h => h.path).filter(p => Math.hypot(p[0], p[1]) < 8000).concat([[-500, 1500]]);
    let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    const w = Math.max(1400, (x1 - x0) * 1.4, (y1 - y0) * 2.2), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    x0 = cx - w / 2; x1 = cx + w / 2; y0 = cy - w * 0.3; y1 = cy + w * 0.3;
    c.resize(); c.bg(); c.view(x0, x1, y0, y1, true);
    comet2d(c);
    const cols = [FORCE, GOLD, UP, BACK, LESSON, WHITE, FORCE, GOLD];
    hops.forEach((h, i) => { c.path(h.path, cols[i % cols.length], 2); if (h.hit) c.dot(h.s[0], h.s[1], 4, cols[i % cols.length]); });
    c.dot(-500, 1500, 6, RED); c.txt(c.X(-500) - 10, c.Y(1500) - 22, 'first touch', RED, 12, 'right');
  },
  stats(_S: any, P: any) {
    const hops = bounceRun(Number(P.v), Number(P.e), Number(P.ang));
    if (!hops.length) return [['Bounces', 'none: it stays put']];
    const h = hops[0], hi = Math.max(...h.path.map(p => height2(p[0], p[1])));
    return [['First hop', `${(h.t / 60).toFixed(0)} min, up to ${n0s(hi)} m high`], ['Hops drawn', `${hops.length}${hops[hops.length - 1].hit ? '' : ' (the last one escaped)'}`]];
  },
};

/* ---------------------------------------------------------------- steps 6 and 7 */

const FLY_CACHE = new Map<string, Flight>();
const flyMm = (mm: number, ry = 3500) => { const k = `${mm}|${ry}`; if (!FLY_CACHE.has(k)) FLY_CACHE.set(k, fly(RELEASE_X, ry, mm / 1000, -0.05, 2, 200000)); return FLY_CACHE.get(k)!; };

VIZ.n3p2_shoot = {
  ...STEP,
  title: 'Aim, miss, halve, repeat',
  eq: 'miss = where it lands − target  ·  keep the half of the bracket where the miss changes sign',
  note: 'The lander is released 2 km above the big lobe, falling at 5 cm/s, with a sideways push. Blue and green are the two ends of the bracket of sideways speeds: one lands short, one lands long. Purple is the middle. Each halving keeps the half that still holds the target.',
  h: 400,
  params: [{ k: 'k', label: 'Halvings done', min: 0, max: 10, val: 0, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const [a, b] = shootBracket(Number(P.k)), m = (a + b) / 2;
    c.resize(); c.bg(); c.view(-2300, 3000, -1300, 3800, true);
    comet2d(c);
    c.path([[TARGET_X - 40, 1300], [TARGET_X + 40, 1300]], RED, 1);
    const tgt = LOBES[0], ang = Math.acos((TARGET_X - tgt.c[0]) / tgt.r), ty = tgt.r * Math.sin(ang);
    c.dot(TARGET_X, ty, 7, RED); c.txt(c.X(TARGET_X) + 16, c.Y(ty) + 4, 'target', RED, 12, 'left');
    ([[a, BACK], [b, UP], [m, LESSON]] as [number, string][]).forEach(([v, col]) => { const f = flyMm(v); c.path(f.path, col, col === LESSON ? 2.5 : 1.8); c.dot(f.s[0], f.s[1], 4, col); });
    c.dot(RELEASE_X, 3500, 6, WHITE); c.txt(c.X(RELEASE_X) - 10, c.Y(3500) - 8, 'release', WHITE, 12, 'right');
  },
  stats(_S: any, P: any) {
    const [a, b] = shootBracket(Number(P.k)), m = (a + b) / 2;
    return [['Bracket', `${a.toFixed(2)} to ${b.toFixed(2)} mm/s`], ['Middle lands', `${(flyMm(m).s[0] - TARGET_X).toFixed(1)} m from the target`]];
  },
};

VIZ.n3p2_sens = {
  ...STEP,
  title: 'A millimetre per second, a few metres on the ground',
  eq: 'sensitivity = (landing at v + δ − landing at v − δ) ÷ 2δ  ·  metres per mm/s',
  note: 'Purple is the flight that hits the target. Blue and green are the same flight with the sideways push changed by δ either way. Raise the release point: the flight takes longer, and the same small error spreads further on the ground.',
  h: 400,
  params: [
    { k: 'd', label: 'Push error δ', min: 1, max: 10, val: 5, step: 1, unit: ' mm/s' },
    { k: 'ry', label: 'Release height (from the centre)', min: 3500, max: 6000, val: 3500, step: 2500, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const d = Number(P.d), ry = Number(P.ry), v = solveVx(ry);
    c.resize(); c.bg(); c.view(-3800, 3000, -1300, ry + 400, true);
    comet2d(c);
    ([[v - d, BACK], [v + d, UP], [v, LESSON]] as [number, string][]).forEach(([w, col]) => { const f = flyMm(w, ry); c.path(f.path, col, col === LESSON ? 2.5 : 1.6); c.dot(f.s[0], f.s[1], 4.5, col); });
    c.dot(RELEASE_X, ry, 6, WHITE); c.txt(c.X(RELEASE_X) - 10, c.Y(ry) - 8, 'release', WHITE, 12, 'right');
    // a magnified box around the landings
    const fl = [flyMm(v - d, ry), flyMm(v + d, ry), flyMm(v, ry)], cols = [BACK, UP, LESSON];
    const W = Math.max(30, Math.abs(fl[1].s[0] - fl[0].s[0]) * 0.8), xc = fl[2].s[0], yc = fl[2].s[1];
    const bx = c.W - 250, by = c.H - 170, bw = 230, bh = 150, k = bw / (2 * W);
    const sx = (x: number) => bx + bw / 2 + (x - xc) * k, sy = (y: number) => by + bh / 2 - (y - yc) * k;
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = '#0b0f16'; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
    ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
    const L = LOBES[0]; ctx.beginPath(); for (let i = 0; i <= 60; i++) { const x = xc - 1.2 * W + (2.4 * W * i) / 60, y = L.c[1] + Math.sqrt(Math.max(0, L.r * L.r - (x - L.c[0]) ** 2)); if (i) ctx.lineTo(sx(x), sy(y)); else ctx.moveTo(sx(x), sy(y)); }
    ctx.strokeStyle = 'rgba(200,190,180,.8)'; ctx.lineWidth = 2; ctx.stroke();
    fl.forEach((f, i) => { ctx.beginPath(); f.path.forEach((p, j) => (j ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1])))); ctx.strokeStyle = cols[i]; ctx.lineWidth = 1.5; ctx.stroke(); ctx.beginPath(); ctx.arc(sx(f.s[0]), sy(f.s[1]), 4.5, 0, 7); ctx.fillStyle = cols[i]; ctx.fill(); });
    ctx.restore();
    c.txt(bx + 6, by + 4, `magnified: ${n0s(2 * W)} m across`, MUTED, 11, 'left');
  },
  stats(_S: any, P: any) {
    const d = Number(P.d), ry = Number(P.ry), v = solveVx(ry), lo = flyMm(v - d, ry), hi = flyMm(v + d, ry);
    return [['Push that hits', `${v.toFixed(1)} mm/s`], ['Landings spread', `${n0s(hi.s[0] - lo.s[0])} m for ±${d} mm/s`], ['Sensitivity', `${((hi.s[0] - lo.s[0]) / (2 * d)).toFixed(1)} m per mm/s`], ['Flight time', `${(flyMm(v, ry).t / 3600).toFixed(1)} h`]];
  },
};
