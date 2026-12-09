/**
 * Interactive lesson pictures for project n5p1 (Galaxy Collision). Every widget name starts with 'n5p1_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; those functions are exported and tested.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, LESSON, FORCE, UP, BACK, MUTED, arrow, rng, gaussian } from '../lessons01.js';

export type { VizCtx };
const RED = '#f85149', GOLD = '#e3b341', TEXT = '#e6edf3';
const TAU = 2 * Math.PI;

/* ---------- the maths, exported for tests ---------- */

/** Radius of a random point in a disc of radius R. fix = true uses R × √u (even spread); false uses R × u (bunched in the middle). */
export function discRadius(u: number, R: number, fix: boolean) { return fix ? R * Math.sqrt(u) : R * u; }
/** Angular speed of a disc that turns once every T seconds, and the speed of a point at radius r. */
export function omega(T: number) { return TAU / T; }
export function spinSpeed(T: number, r: number) { return omega(T) * r; }
/** Softened pull (per unit G × m) at distance r: r ÷ (r² + ε²)^1.5. With ε = 0 it is 1 ÷ r². */
export function softPull(r: number, eps: number) { return r / Math.pow(r * r + eps * eps, 1.5); }
/** Two equal masses m, distance d apart, on a circle about their middle (G = 1): speed, period and total energy. */
export function twoBody(m: number, d: number) {
  const v = Math.sqrt(m / (2 * d)), T = (TAU * (d / 2)) / v, E = 2 * 0.5 * m * v * v - (m * m) / d;
  return { v, T, E };
}
/** Plummer sphere: radius from a uniform number u (inverse-transform sampling), and the half-mass radius. */
export function plummerRadius(u: number, a: number) { return a / Math.sqrt(Math.pow(u, -2 / 3) - 1); }
export function plummerHalfMass(a: number) { return a / Math.sqrt(Math.pow(2, 2 / 3) - 1); }
/** Centre of mass of point masses along a line. */
export function centreOfMass(ms: number[], xs: number[]) { let m = 0, mx = 0; ms.forEach((mi, i) => { m += mi; mx += mi * xs[i]; }); return mx / m; }
/** Amdahl's law: speedup when the share s cannot be sped up and the rest runs k times faster (k threads, or a k-times faster part). */
export function amdahl(s: number, k: number) { return 1 / (s + (1 - s) / k); }
/** Exponential disc: fraction of the stars inside R, with x = R ÷ Rd. */
export function expDiscFrac(x: number) { return 1 - (1 + x) * Math.exp(-x); }
/** Invert expDiscFrac by bisection: the radius (in units of Rd) holding the fraction u of the stars. */
export function expDiscRadius(u: number) { let lo = 0, hi = 40; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (expDiscFrac(mid) < u) lo = mid; else hi = mid; } return (lo + hi) / 2; }

/** Galaxy units: G in kpc (km/s)² per solar mass. */
export const G_KPC = 4.30091e-6;
/** Circular speed in km/s from the mass inside R (solar masses) and R (kpc): v = √(G M ÷ R). */
export function vCirc(Minside: number, R: number) { return R > 0 ? Math.sqrt((G_KPC * Minside) / R) : 0; }
/** Disc mass inside R, treating the disc's mass as if it were spread in a ball (a simplification). */
export function discMassInside(R: number, Md: number, Rd: number) { return Md * expDiscFrac(R / Rd); }
/** A halo whose speed levels off at Vh (km/s) beyond its core radius rc (kpc): mass inside R. */
export function haloMassInside(R: number, Vh: number, rc: number) { return R <= 0 ? 0 : ((Vh * Vh) / G_KPC) * (R - rc * Math.atan(R / rc)); }
export const DISC_M = 5e10, DISC_RD = 3;
export function rotationCurve(R: number, Vh: number, rc: number) {
  const md = discMassInside(R, DISC_M, DISC_RD), mh = haloMassInside(R, Vh, rc);
  return { disc: vCirc(md, R), halo: vCirc(mh, R), total: vCirc(md + mh, R) };
}

/* ---- Kepler orbit (G M = 1): leapfrog and RK4, with the energy error over time ---- */
type St = [number, number, number, number];
const kAcc = (x: number, y: number): [number, number] => { const r3 = Math.pow(x * x + y * y, 1.5); return [-x / r3, -y / r3]; };
export const kEnergy = (s: St) => 0.5 * (s[2] * s[2] + s[3] * s[3]) - 1 / Math.hypot(s[0], s[1]);
export function leapfrogStep(s: St, dt: number): St {
  let [x, y, vx, vy] = s; let [ax, ay] = kAcc(x, y);
  vx += 0.5 * dt * ax; vy += 0.5 * dt * ay; x += dt * vx; y += dt * vy; [ax, ay] = kAcc(x, y); vx += 0.5 * dt * ax; vy += 0.5 * dt * ay;
  return [x, y, vx, vy];
}
export function rk4Step(s: St, dt: number): St {
  const f = (q: St): St => { const [ax, ay] = kAcc(q[0], q[1]); return [q[2], q[3], ax, ay]; };
  const add = (q: St, k: St, h: number): St => [q[0] + h * k[0], q[1] + h * k[1], q[2] + h * k[2], q[3] + h * k[3]];
  const k1 = f(s), k2 = f(add(s, k1, dt / 2)), k3 = f(add(s, k2, dt / 2)), k4 = f(add(s, k3, dt));
  return [0, 1, 2, 3].map(i => s[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as St;
}
/** Energy error, as a fraction of |E₀|, sampled along the run: an eccentric orbit from (1, 0) at speed 0.7. */
export function energyDrift(method: 'lf' | 'rk4', dt: number, tEnd: number, samples = 200) {
  let s: St = [1, 0, 0, 0.7]; const E0 = kEnergy(s), n = Math.round(tEnd / dt), every = Math.max(1, Math.floor(n / samples)), out: [number, number][] = [[0, 0]];
  for (let i = 1; i <= n; i++) { s = method === 'lf' ? leapfrogStep(s, dt) : rk4Step(s, dt); if (i % every === 0) out.push([i * dt, (kEnergy(s) - E0) / Math.abs(E0)]); }
  return out;
}
/** A spring (a = −x): n steps forward, flip the speed, n steps back. Returns where it ends (it started at x = 1). */
export function reverseTrip(method: 'lf' | 'rk4' | 'euler', dt: number, n: number) {
  const st = (x: number, v: number): [number, number] => {
    if (method === 'lf') { v += 0.5 * dt * -x; x += dt * v; v += 0.5 * dt * -x; return [x, v]; }
    if (method === 'euler') return [x + dt * v, v - dt * x];
    const f = (a: number, b: number) => [b, -a], k1 = f(x, v), k2 = f(x + dt / 2 * k1[0], v + dt / 2 * k1[1]), k3 = f(x + dt / 2 * k2[0], v + dt / 2 * k2[1]), k4 = f(x + dt * k3[0], v + dt * k3[1]);
    return [x + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), v + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
  };
  let x = 1, v = 0; for (let i = 0; i < n; i++) [x, v] = st(x, v); v = -v; for (let i = 0; i < n; i++) [x, v] = st(x, v);
  return x;
}

/* ---- Barnes-Hut in 2D: a quadtree (the octree's flat cousin) ---- */
export type QNode = { cx: number; cy: number; s: number; m: number; mx: number; my: number; kids: QNode[] | null; body: number; depth: number };
const mkNode = (cx: number, cy: number, s: number, depth: number): QNode => ({ cx, cy, s, m: 0, mx: 0, my: 0, kids: null, body: -1, depth });
/** Build the tree: split any box holding two stars into four, then fill in each box's mass and centre of mass from the bottom up. */
export function buildTree(pts: [number, number][], ms: number[]) {
  let lo = Infinity, hi = -Infinity; for (const [x, y] of pts) { lo = Math.min(lo, x, y); hi = Math.max(hi, x, y); }
  const root = mkNode((lo + hi) / 2, (lo + hi) / 2, (hi - lo) * 1.0001 + 1e-9, 0);
  const quad = (nd: QNode, i: number) => (pts[i][0] >= nd.cx ? 1 : 0) + (pts[i][1] >= nd.cy ? 2 : 0);
  const split = (nd: QNode) => { const q = nd.s / 4; nd.kids = [0, 1, 2, 3].map(k => mkNode(nd.cx + (k & 1 ? q : -q), nd.cy + (k & 2 ? q : -q), nd.s / 2, nd.depth + 1)); };
  const insert = (nd: QNode, i: number) => {
    if (!nd.kids && nd.body < 0) { nd.body = i; return; }
    if (!nd.kids) { if (nd.depth > 40) return; split(nd); const o = nd.body; nd.body = -1; insert(nd.kids![quad(nd, o)], o); }
    insert(nd.kids![quad(nd, i)], i);
  };
  pts.forEach((_, i) => insert(root, i));
  const finish = (nd: QNode) => {
    if (nd.kids) { for (const k of nd.kids) { finish(k); nd.m += k.m; nd.mx += k.m * k.mx; nd.my += k.m * k.my; } if (nd.m > 0) { nd.mx /= nd.m; nd.my /= nd.m; } }
    else if (nd.body >= 0) { nd.m = ms[nd.body]; nd.mx = pts[nd.body][0]; nd.my = pts[nd.body][1]; }
  };
  finish(root);
  return root;
}
/** Pull on star i from the tree. A box is used as one mass when size ÷ distance < θ, and never if star i is inside it. */
export function treeAccel(root: QNode, pts: [number, number][], i: number, theta: number, eps = 0.01, used?: QNode[]) {
  const [px, py] = pts[i]; let ax = 0, ay = 0, n = 0;
  const walk = (nd: QNode) => {
    if (nd.m === 0 || nd.body === i) return;
    const inside = Math.abs(px - nd.cx) <= nd.s / 2 && Math.abs(py - nd.cy) <= nd.s / 2;
    const dx = nd.mx - px, dy = nd.my - py, d = Math.hypot(dx, dy);
    if (!nd.kids || (!inside && nd.s / d < theta)) {
      const f = nd.m / Math.pow(d * d + eps * eps, 1.5); ax += f * dx; ay += f * dy; n++; used?.push(nd); return;
    }
    nd.kids.forEach(walk);
  };
  walk(root);
  return { ax, ay, n };
}
export function directAccel(pts: [number, number][], ms: number[], i: number, eps = 0.01) {
  let ax = 0, ay = 0; const [px, py] = pts[i];
  pts.forEach(([x, y], j) => { if (j === i) return; const dx = x - px, dy = y - py, f = ms[j] / Math.pow(dx * dx + dy * dy + eps * eps, 1.5); ax += f * dx; ay += f * dy; });
  return { ax, ay };
}
/** A flat cluster of n stars: a Plummer sphere seen from above (x and y of each star). */
export function clusterPoints(n: number, seed = 5): [number, number][] {
  const r = rng(seed), out: [number, number][] = [];
  while (out.length < n) { const rad = plummerRadius(Math.max(r(), 1e-9), 1); if (rad > 6) continue; const z = 2 * r() - 1, ph = TAU * r(), q = Math.sqrt(1 - z * z); out.push([rad * q * Math.cos(ph), rad * q * Math.sin(ph)]); }
  return out;
}
/** Median relative force error and mean number of interactions per star, for one opening angle. */
export function treeTradeoff(pts: [number, number][], theta: number, targets = 60) {
  const ms = pts.map(() => 1 / pts.length), root = buildTree(pts, ms), errs: number[] = []; let inter = 0;
  for (let k = 0; k < targets; k++) {
    const i = Math.floor((k * pts.length) / targets), t = treeAccel(root, pts, i, theta), d = directAccel(pts, ms, i);
    errs.push(Math.hypot(t.ax - d.ax, t.ay - d.ay) / Math.hypot(d.ax, d.ay)); inter += t.n;
  }
  errs.sort((a, b) => a - b);
  return { err: errs[Math.floor(errs.length / 2)], inter: inter / targets };
}

/* ---------- small drawing helpers ---------- */
function dashed(c: VizCtx, pts: [number, number][], col: string, w = 1.2) { c.ctx.save(); c.ctx.setLineDash([5, 4]); c.path(pts, col, w); c.ctx.restore(); }
function circle(c: VizCtx, x: number, y: number, r: number, col: string, dash = false, w = 1.4) {
  const pts: [number, number][] = []; for (let i = 0; i <= 64; i++) pts.push([x + r * Math.cos((TAU * i) / 64), y + r * Math.sin((TAU * i) / 64)]);
  if (dash) dashed(c, pts, col, w); else c.path(pts, col, w);
}
function rectW(c: VizCtx, x0: number, y0: number, x1: number, y1: number, stroke: string, fill?: string) {
  const ctx = c.ctx, sx = c.X(x0), sy = c.Y(y1), w = c.X(x1) - sx, h = c.Y(y0) - sy;
  ctx.save(); if (fill) { ctx.fillStyle = fill; ctx.fillRect(sx, sy, w, h); } ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.strokeRect(sx, sy, w, h); ctx.restore();
}
function xTicks(c: VizCtx, vals: number[], f: (v: number) => string, y: number) { for (const v of vals) c.txt(c.X(v), c.Y(y) + 6, f(v), MUTED, 11, 'center'); }
function yTicks(c: VizCtx, vals: number[], f: (v: number) => string, x: number) { for (const v of vals) c.txt(c.X(x) - 6, c.Y(v) - 7, f(v), MUTED, 11, 'right'); }

/* ---------- Step 1: a disc of dots, spinning ---------- */

VIZ.n5p1_disc = {
  ...STEP,
  title: 'A galaxy as a disc of dots',
  eq: 'radius = R × u  or  R × √u  ·  u = a uniform random number from 0 to 1  ·  height = a small random nudge',
  note: 'Left: the disc seen from above. Right: the same dots seen from the side. With r = R × u the dots crowd the middle; with r = R × √u they spread evenly, so the dashed circle at half the radius holds a quarter of them. Turn the thickness up and the side view stops looking like a disc.',
  h: 340,
  params: [
    { k: 'fix', label: 'Radius rule', min: 0, max: 1, val: 0, step: 1, fmt: (v: number) => (v ? 'R × √u' : 'R × u') },
    { k: 'thick', label: 'Thickness', min: 0.02, max: 1, val: 0.05, step: 0.01 },
    { k: 'n', label: 'Dots', min: 500, max: 3000, val: 2000, step: 100 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const fix = Number(P.fix) > 0, th = Number(P.thick), n = Number(P.n), r = rng(3);
    c.resize(); c.bg(); c.view(-1.2, 3.75, -1.35, 1.3, true);
    let inside = 0;
    for (let i = 0; i < n; i++) {
      const rad = discRadius(r(), 1, fix), a = TAU * r(), z = gaussian(r, th / 2);
      if (rad < 0.5) inside++;
      const x = rad * Math.cos(a), y = rad * Math.sin(a);
      c.dot(x, y, 1.3, 'rgba(157,140,255,.8)'); c.dot(2.55 + x, z, 1.3, 'rgba(157,140,255,.8)');
    }
    circle(c, 0, 0, 0.5, GOLD, true); circle(c, 0, 0, 1, MUTED);
    c.txt(c.X(0), c.Y(1.27), 'from above', TEXT, 13, 'center'); c.txt(c.X(2.55), c.Y(1.27), 'from the side', TEXT, 13, 'center');
    c.txt(c.X(0), c.Y(-1.05), `${((100 * inside) / n).toFixed(0)}% inside the dashed circle`, GOLD, 12, 'center');
  },
  stats(_S: any, P: any) {
    const fix = Number(P.fix) > 0;
    return [['Rule', fix ? 'R × √u' : 'R × u'], ['Expected inside R/2', fix ? '25% (a quarter of the area)' : '50%: too crowded']];
  },
};

VIZ.n5p1_spin = {
  ...STEP,
  title: 'Spinning like a record',
  eq: 'ω = 2π ÷ T  ·  each angle grows by ω × dt  ·  speed = ω × r',
  note: 'The whole disc turns together, like a record, so every dot takes the same time T for one lap. The outer dot covers a bigger circle in that time, so it moves faster: speed = ω × r. The arrows are the two speeds, drawn to the same scale. Real galaxies do not turn like this; gravity will change it later.',
  h: 340, autoplay: true, resetOnParam: true,
  params: [{ k: 'T', label: 'Time for one lap T', min: 6, max: 20, val: 10, step: 1, unit: ' s' }],
  init() { return { t: 0 }; },
  step(S: any, dt: number) { S.t += Math.min(dt, 0.05); },
  draw(c: VizCtx, S: any, P: any) {
    const T = Number(P.T), w = omega(T), ang = w * S.t, r = rng(8);
    c.resize(); c.bg(); c.view(-8, 8, -8.6, 7.4, true);
    for (let i = 0; i < 500; i++) { const rad = discRadius(r(), 5, true), a = TAU * r() + ang; c.dot(rad * Math.cos(a), rad * Math.sin(a), 1.3, 'rgba(157,140,255,.55)'); }
    circle(c, 0, 0, 2, 'rgba(200,210,225,.2)'); circle(c, 0, 0, 5, 'rgba(200,210,225,.2)');
    for (const [rad, col] of [[2, UP], [5, FORCE]] as [number, string][]) {
      const x = rad * Math.cos(ang), y = rad * Math.sin(ang), v = w * rad;
      c.dot(x, y, 6, col); arrow(c, x, y, x - 0.8 * v * Math.sin(ang), y + 0.8 * v * Math.cos(ang), col, undefined, 2.5);
    }
    c.txt(c.X(0), c.Y(7.3), `t = ${S.t.toFixed(1)} s`, TEXT, 13, 'center');
    c.txt(c.X(0), c.Y(-7.4), 'green: r = 2     orange: r = 5', MUTED, 12, 'center');
  },
  stats(_S: any, P: any) {
    const T = Number(P.T);
    return [['ω = 2π ÷ T', `${omega(T).toFixed(3)} rad/s`], ['Speed at r = 2', `${spinSpeed(T, 2).toFixed(2)} per s`], ['Speed at r = 5', `${spinSpeed(T, 5).toFixed(2)} per s`]];
  },
};

/* ---------- Step 2: softening ---------- */

VIZ.n5p1_soften = {
  ...STEP,
  title: 'Softening: a pull that cannot blow up',
  eq: 'plain: 1 ÷ r²  ·  softened: r ÷ (r² + ε²)^1.5  ·  ε = the softening length',
  note: 'The red curve is plain gravity: as two stars get close it shoots up without limit. The purple curve is softened: far away (r much bigger than ε) the two agree, but close in it bends over and falls back to zero. The dashed line marks r = ε. Change ε and watch where the curves part.',
  h: 340,
  params: [{ k: 'eps', label: 'Softening ε', min: 0.02, max: 0.1, val: 0.05, step: 0.005 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const eps = Number(P.eps), top = 2.6 * softPull(eps / Math.SQRT2, eps), xm = 0.3;
    c.resize(); c.bg(); c.view(-0.02, xm, -top * 0.08, top, false);
    c.path([[0, 0], [xm, 0]], MUTED, 1.2); c.path([[0, 0], [0, top]], MUTED, 1.2);
    xTicks(c, [0.1, 0.2, 0.3], v => v.toFixed(1), 0); c.txt(c.X(xm), c.Y(0) + 22, 'distance r', MUTED, 11, 'right');
    const plain: [number, number][] = [], soft: [number, number][] = [];
    for (let r = 0.001; r <= xm; r += 0.001) { soft.push([r, softPull(r, eps)]); const p = 1 / (r * r); if (p < top) plain.push([r, p]); }
    c.path(plain, RED, 2.2); c.path(soft, LESSON, 2.5);
    dashed(c, [[eps, 0], [eps, top * 0.9]], GOLD);
    c.txt(c.X(eps) + 6, c.Y(top * 0.9), 'r = ε', GOLD, 12, 'left');
    c.txt(c.X(Math.sqrt(1 / top)) + 10, c.Y(top) + 4, '1 ÷ r²: up to infinity', RED, 12, 'left');
    const pk = eps / Math.SQRT2; c.dot(pk, softPull(pk, eps), 5, LESSON);
    c.txt(c.X(pk) - 8, c.Y(softPull(pk, eps)) - 20, 'softened: a top', LESSON, 12, 'right');
  },
  stats(_S: any, P: any) {
    const eps = Number(P.eps);
    return [['At r = ε, softened ÷ plain', (softPull(eps, eps) * eps * eps).toFixed(3)], ['Biggest softened pull', `${softPull(eps / Math.SQRT2, eps).toFixed(0)}, at r = ${(eps / Math.SQRT2).toFixed(3)}`], ['At r = 0.3 the two differ by', `${(100 * (1 - softPull(0.3, eps) * 0.09)).toFixed(1)}%`]];
  },
};

/* ---------- Step 3: Plummer sphere and energy drift ---------- */

VIZ.n5p1_plummer = {
  ...STEP,
  title: 'A Plummer sphere: a ball of stars',
  eq: 'r = a ÷ √(u^(−2/3) − 1)  ·  half the mass lies within 1.305 a',
  note: 'Each dot is one star, made by putting a uniform random number u into the formula above (inverse-transform sampling), then pointing it in a random direction. Seen from the side here. The dashed circle is the half-mass radius, 1.305 a: half the stars are closer than that to the centre in 3D. Change a and the whole ball grows or shrinks, same shape.',
  h: 340,
  params: [
    { k: 'a', label: 'Scale a', min: 0.5, max: 2, val: 1, step: 0.1 },
    { k: 'n', label: 'Stars', min: 500, max: 4000, val: 2000, step: 100 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const a = Number(P.a), n = Number(P.n), r = rng(12); let inside = 0;
    c.resize(); c.bg(); c.view(-5.5, 5.5, -5, 5.6, true);
    for (let i = 0; i < n; i++) {
      const rad = plummerRadius(Math.max(r(), 1e-9), a), z = 2 * r() - 1, ph = TAU * r(), q = Math.sqrt(1 - z * z);
      if (rad < plummerHalfMass(a)) inside++;
      const X = rad * q * Math.cos(ph), Z = rad * z; if (Math.abs(X) < 5.4 && Math.abs(Z) < 4.9) c.dot(X, Z, 1.2, 'rgba(240,200,140,.6)');
    }
    circle(c, 0, 0, plummerHalfMass(a), '#0b0f16', false, 5); circle(c, 0, 0, plummerHalfMass(a), GOLD, true, 2.5);
    c.chip(c.X(-5.3), c.Y(5.5), `${((100 * inside) / n).toFixed(1)}% of these stars are within 1.305 a of the centre (dashed circle)`, GOLD);
  },
  stats(_S: any, P: any) { const a = Number(P.a); return [['Half-mass radius', `1.305 × ${a.toFixed(1)} = ${plummerHalfMass(a).toFixed(2)}`]]; },
};

VIZ.n5p1_drift = {
  ...STEP,
  title: 'Energy error: leapfrog swings, RK4 slides',
  eq: 'drift = (E − E₀) ÷ |E₀|  ·  leapfrog: 1 force per step  ·  RK4: 4 forces per step',
  note: 'An oval orbit, 400 time units (about 120 laps). Green is leapfrog, orange is RK4. With "same cost", RK4 takes steps 4 times longer, so both do the same number of force calculations. Leapfrog\'s error swings up and down but never grows. RK4\'s error slides one way, and keeps sliding the longer you run.',
  h: 330, resetOnParam: true,
  params: [
    { k: 'dt', label: 'Leapfrog step dt', min: 0.005, max: 0.02, val: 0.01, step: 0.005 },
    { k: 'cost', label: 'Compare at', min: 0, max: 1, val: 1, step: 1, fmt: (v: number) => (v ? 'same cost' : 'same step') },
  ],
  init(P: any) {
    const dt = Number(P.dt), rdt = Number(P.cost) > 0 ? 4 * dt : dt;
    return { lf: energyDrift('lf', dt, 400, 400), rk: energyDrift('rk4', rdt, 400, 400), rdt };
  },
  draw(c: VizCtx, S: any) {
    const all = [...S.lf, ...S.rk].map((p: [number, number]) => Math.abs(p[1] * 100)), m = Math.max(...all, 1e-6) * 1.15;
    c.resize(); c.bg(); c.view(-15, 410, -m, m, false);
    c.path([[0, 0], [400, 0]], MUTED, 1.2); c.path([[0, -m], [0, m]], MUTED, 1.2);
    xTicks(c, [100, 200, 300, 400], v => `${v}`, -m); c.txt(c.X(400), c.Y(-m) + 22, 'time', MUTED, 11, 'right');
    yTicks(c, [-m / 1.15, m / 1.15], v => `${v.toFixed(m > 1 ? 1 : m > 0.1 ? 2 : 3)}%`, 0);
    c.path(S.lf.map((p: [number, number]) => [p[0], p[1] * 100]), UP, 1.6);
    c.path(S.rk.map((p: [number, number]) => [p[0], p[1] * 100]), FORCE, 2.4);
    c.txt(c.X(10), c.Y(m) + 2, 'green: leapfrog   orange: RK4', MUTED, 12, 'left');
  },
  stats(S: any) {
    const mx = (a: [number, number][]) => Math.max(...a.map(p => Math.abs(p[1])));
    return [['Leapfrog, biggest error', `${(mx(S.lf) * 100).toFixed(3)}%`], ['Leapfrog, at the end', `${(S.lf.at(-1)[1] * 100).toFixed(4)}%`], [`RK4 (dt ${S.rdt.toFixed(3)}), at the end`, `${(S.rk.at(-1)[1] * 100).toFixed(4)}%`]];
  },
};

/* ---------- Step 4: centre of mass, the tree, the opening angle ---------- */

VIZ.n5p1_com = {
  ...STEP,
  title: 'The balance point',
  eq: 'centre of mass = (m₁x₁ + m₂x₂) ÷ (m₁ + m₂)',
  note: 'A plank with two weights. The triangle sits at the centre of mass, the one point where the plank balances. Make the right weight heavier and the balance point slides towards it. From far away, the pair pulls like one mass of m₁ + m₂ sitting at that point.',
  h: 260,
  params: [
    { k: 'm2', label: 'Right mass m₂', min: 1, max: 6, val: 3, step: 1 },
    { k: 'x2', label: 'Right position x₂', min: 2, max: 8, val: 4, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const m2 = Number(P.m2), x2 = Number(P.x2), xc = centreOfMass([1, m2], [0, x2]);
    c.resize(); c.bg(); c.view(-1.5, 9.5, -2.4, 3.4, false);
    c.path([[-0.6, 0], [8.6, 0]], '#d0d7e2', 5);
    for (let x = 0; x <= 8; x += 1) c.txt(c.X(x), c.Y(0) + 26, `${x}`, MUTED, 11, 'center');
    const blk = (x: number, m: number, col: string) => { const s = 0.25 + 0.12 * m; rectW(c, x - s, 0.1, x + s, 0.1 + 2 * s * 0.8, col, col); c.txt(c.X(x), c.Y(0.1 + 1.6 * s) - 18, `${m} kg`, col, 12, 'center'); };
    blk(0, 1, BACK); blk(x2, m2, FORCE);
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(c.X(xc), c.Y(-0.1)); ctx.lineTo(c.X(xc) - 12, c.Y(-0.1) + 20); ctx.lineTo(c.X(xc) + 12, c.Y(-0.1) + 20); ctx.closePath(); ctx.fill(); ctx.restore();
    c.txt(c.X(xc), c.Y(-0.1) + 42, `balance at x = ${xc.toFixed(2)}`, GOLD, 13, 'center');
  },
  stats(_S: any, P: any) { const m2 = Number(P.m2), x2 = Number(P.x2); return [['(1 × 0 + m₂ × x₂) ÷ (1 + m₂)', `(0 + ${m2 * x2}) ÷ ${1 + m2} = ${centreOfMass([1, m2], [0, x2]).toFixed(2)}`]]; },
};

VIZ.n5p1_tree = {
  ...STEP,
  title: 'Boxes inside boxes',
  eq: 'any box with more than one star splits into 4 (in 3D: 8)  ·  repeat until every box has 0 or 1',
  note: 'Seen flat, so each box splits into four: a quadtree. In 3D each box splits into eight: an octree. Slide the level up to watch the splitting happen. Crowded places need many levels; empty places stop early. The dots in gold are each box\'s centre of mass at the deepest level shown.',
  h: 380,
  params: [
    { k: 'lvl', label: 'Levels shown', min: 0, max: 8, val: 3, step: 1 },
    { k: 'n', label: 'Stars', min: 10, max: 200, val: 60, step: 10 },
  ],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    const lvl = Number(P.lvl), n = Number(P.n), pts = clusterPoints(n, 9).map(([x, y]) => [Math.max(-3, Math.min(3, x)), Math.max(-3, Math.min(3, y))] as [number, number]);
    const root = buildTree(pts, pts.map(() => 1));
    c.resize(); c.bg(); const h = root.s / 2; c.view(root.cx - h * 1.05, root.cx + h * 1.05, root.cy - h * 1.05, root.cy + h * 1.05, true);
    let boxes = 0, deepest = 0;
    const walk = (nd: QNode) => {
      deepest = Math.max(deepest, nd.depth);
      if (nd.depth <= lvl) { boxes++; rectW(c, nd.cx - nd.s / 2, nd.cy - nd.s / 2, nd.cx + nd.s / 2, nd.cy + nd.s / 2, nd.depth === lvl ? 'rgba(157,140,255,.85)' : 'rgba(157,140,255,.3)'); }
      if (nd.depth === lvl && nd.m > 1) c.dot(nd.mx, nd.my, 3 + Math.sqrt(nd.m), GOLD);
      nd.kids?.forEach(walk);
    };
    walk(root);
    for (const [x, y] of pts) c.dot(x, y, 2.2, TEXT);
    S.boxes = boxes; S.deepest = deepest;
  },
  stats(S: any) { return [['Boxes drawn', `${S.boxes ?? 0}`], ['Levels this cluster needs', `${S.deepest ?? 0}`]]; },
};

VIZ.n5p1_bh = {
  ...STEP,
  title: 'Barnes-Hut: open a box, or use it whole',
  eq: 'use a box as one mass if  size ÷ distance < θ  ·  otherwise open it and look inside',
  note: 'The orange star is the one whose pull we are adding up. Green boxes were far enough away to be used whole, as one mass at their gold centre of mass. White dots were near, so they were used one by one. θ = 0 opens everything: that is direct summation. A bigger θ means fewer interactions and a bigger force error.',
  h: 400,
  params: [
    { k: 'theta', label: 'Opening angle θ', min: 0, max: 1.2, val: 0.5, step: 0.05 },
    { k: 'who', label: 'Which star', min: 0, max: 9, val: 0, step: 1 },
  ],
  init() { const pts = clusterPoints(400, 5); return { pts, ms: pts.map(() => 1 / 400), root: null }; },
  draw(c: VizCtx, S: any, P: any) {
    const th = Number(P.theta), i = 7 + 37 * Number(P.who);
    if (!S.root) S.root = buildTree(S.pts, S.ms);
    c.resize(); c.bg(); c.view(-3.6, 3.6, -3.6, 3.6, true);
    const used: QNode[] = []; const t = treeAccel(S.root, S.pts, i, th, 0.01, used), d = directAccel(S.pts, S.ms, i);
    for (const [x, y] of S.pts) c.dot(x, y, 1.3, 'rgba(200,210,225,.35)');
    for (const nd of used) {
      if (nd.kids) { rectW(c, nd.cx - nd.s / 2, nd.cy - nd.s / 2, nd.cx + nd.s / 2, nd.cy + nd.s / 2, 'rgba(63,185,80,.7)', 'rgba(63,185,80,.13)'); c.dot(nd.mx, nd.my, 2.8, GOLD); }
      else c.dot(nd.mx, nd.my, 2.2, TEXT);
    }
    c.dot(S.pts[i][0], S.pts[i][1], 6, FORCE);
    S.n = t.n; S.err = (100 * Math.hypot(t.ax - d.ax, t.ay - d.ay)) / Math.hypot(d.ax, d.ay);
  },
  stats(S: any) { return [['Interactions used', `${S.n ?? 0}`], ['Direct summation needs', '399'], ['Force error', `${(S.err ?? 0).toFixed(3)}%`]]; },
};

const THETAS = Array.from({ length: 23 }, (_, k) => 0.1 + 0.05 * k);
VIZ.n5p1_tradeoff = {
  ...STEP,
  title: 'Accuracy against speed',
  eq: 'top: median force error  ·  bottom: interactions per star  ·  1,000 stars, measured against direct summation',
  note: 'Each point was measured: the tree\'s pull on 60 stars compared with direct summation. Top: the error, on a log scale where each grid line is ten times bigger. Bottom: the work. Slide θ along. There is no free lunch: less work always costs accuracy. The curve itself is the result to report, not one number from it.',
  h: 420,
  params: [{ k: 'theta', label: 'Opening angle θ', min: 0.1, max: 1.2, val: 0.3, step: 0.05 }],
  init() { const pts = clusterPoints(1000, 21); return { rows: THETAS.map(th => ({ th, ...treeTradeoff(pts, th) })) }; },
  draw(c: VizCtx, S: any, P: any) {
    const th = Number(P.theta), rows = S.rows as { th: number; err: number; inter: number }[], H = 420;
    const near = rows.reduce((b, r) => (Math.abs(r.th - th) < Math.abs(b.th - th) ? r : b), rows[0]);
    c.resize(); c.bg();
    const o = c.pads(64, 18, 28, H / 2 + 14);
    c.view(0.05, 1.25, -4, -0.6, false);
    const elab = ['0.01%', '0.1%', '1%', '10%'];
    [-4, -3, -2, -1].forEach((e, k) => { c.path([[0.05, e], [1.25, e]], 'rgba(120,140,170,.15)', 1); c.txt(c.X(0.05) - 6, c.Y(e) - 7, elab[k], MUTED, 11, 'right'); });
    c.path(rows.map(r => [r.th, Math.log10(Math.max(r.err, 1e-6))] as [number, number]), RED, 2.4);
    c.dot(near.th, Math.log10(Math.max(near.err, 1e-6)), 6, RED);
    c.txt(c.X(0.1), c.Y(-0.6) + 2, 'force error', RED, 12, 'left');
    c.unpad(o); const o2 = c.pads(64, 18, H / 2 + 22, 34);
    const top = Math.max(...rows.map(r => r.inter)) * 1.1;
    c.view(0.05, 1.25, 0, top, false);
    c.path([[0.05, 0], [1.25, 0]], MUTED, 1.2);
    yTicks(c, [0, Math.round(top / 2.2 / 10) * 10, Math.round(top / 1.1 / 10) * 10], v => `${v}`, 0.05);
    c.path(rows.map(r => [r.th, r.inter] as [number, number]), BACK, 2.4); c.dot(near.th, near.inter, 6, BACK);
    xTicks(c, [0.2, 0.4, 0.6, 0.8, 1.0, 1.2], v => v.toFixed(1), 0); c.txt(c.X(1.25), c.Y(0) + 22, 'opening angle θ', MUTED, 11, 'right');
    c.txt(c.X(0.1), c.Y(top) + 2, 'interactions per star (direct: 999)', BACK, 12, 'left');
    c.unpad(o2);
  },
  stats(S: any, P: any) {
    const th = Number(P.theta), r = (S.rows as any[]).reduce((b, x) => (Math.abs(x.th - th) < Math.abs(b.th - th) ? x : b));
    return [['θ', r.th.toFixed(2)], ['Median force error', `${(100 * r.err).toFixed(3)}%`], ['Interactions per star', `${r.inter.toFixed(0)} of 999`]];
  },
};

/* ---------- Step 5: profile, and Amdahl ---------- */

export const PROFILE_EXAMPLE: [string, number][] = [['build the tree', 8], ['walk the tree', 68], ['force maths', 19], ['write output', 5]];
VIZ.n5p1_profile = {
  ...STEP,
  title: 'Speed up one part: what does the whole gain?',
  eq: 'new total = untouched part + sped-up part ÷ k  ·  overall speedup = old total ÷ new total',
  note: 'An example profile of one step of a tree code: the share of the time spent in each part (made-up but typical numbers). Pick a part and make it k times faster. The top bar is before, the bottom bar is after. Speeding up a small part barely moves the total, however clever the change.',
  h: 250,
  params: [
    { k: 'part', label: 'Part to speed up', min: 0, max: 3, val: 0, step: 1, fmt: (v: number) => PROFILE_EXAMPLE[v][0] },
    { k: 'k', label: 'Make it k times faster', min: 1, max: 20, val: 10, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const part = Number(P.part), k = Number(P.k), cols = [BACK, FORCE, LESSON, MUTED];
    c.resize(); c.bg(); c.view(-2, 104, 0, 4, false);
    const row = (y: number, label: string, scale: (i: number) => number) => {
      let x = 0; c.txt(c.X(0), c.Y(y + 0.95) - 2, label, TEXT, 12, 'left');
      PROFILE_EXAMPLE.forEach(([, s], i) => { const w = s * scale(i); rectW(c, x, y, x + w, y + 0.6, 'rgba(0,0,0,.4)', cols[i]); x += w; });
      return x;
    };
    row(2.4, 'before: 100%', () => 1);
    const after = row(0.6, '', i => (i === part ? 1 / k : 1));
    c.txt(c.X(0), c.Y(1.55) - 2, `after: ${after.toFixed(1)}%`, TEXT, 12, 'left');
    let x = 0; PROFILE_EXAMPLE.forEach(([n, s], i) => { if (s >= 8) c.txt(c.X(x + s / 2), c.Y(2.4) + 4, n, cols[i], 11, 'center'); x += s; });
  },
  stats(_S: any, P: any) {
    const part = Number(P.part), k = Number(P.k), s = 1 - PROFILE_EXAMPLE[part][1] / 100;
    return [['Overall speedup', `${amdahl(s, k).toFixed(2)}×`], ['Best possible, k → ∞', `${(1 / s).toFixed(2)}×`]];
  },
};

VIZ.n5p1_threads = {
  ...STEP,
  title: 'More threads, less than more speed',
  eq: 'speedup = 1 ÷ (s + (1 − s) ÷ p)  ·  efficiency = speedup ÷ p  ·  s = the share that stays on one thread',
  note: 'The dashed line is the dream: p threads, p times faster. The purple curve is what you get when a share s of the work cannot be split. Even s = 0.05 caps the speedup at 20, however many threads you add. Real machines lose a little more, to memory and to threads waiting for each other.',
  h: 320,
  params: [
    { k: 's', label: 'Serial share s', min: 0, max: 0.3, val: 0.05, step: 0.01 },
    { k: 'p', label: 'Threads p', min: 1, max: 32, val: 8, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const s = Number(P.s), p = Number(P.p);
    c.resize(); c.bg(); c.view(-1, 33, -1.5, 33, false);
    c.path([[0, 0], [32, 0]], MUTED, 1.2); c.path([[0, 0], [0, 32]], MUTED, 1.2);
    xTicks(c, [1, 8, 16, 24, 32], v => `${v}`, 0); c.txt(c.X(32), c.Y(0) + 22, 'threads p', MUTED, 11, 'right');
    yTicks(c, [8, 16, 24, 32], v => `${v}×`, 0);
    dashed(c, [[1, 1], [32, 32]], 'rgba(230,237,243,.5)');
    const pts: [number, number][] = []; for (let q = 1; q <= 32; q += 0.25) pts.push([q, amdahl(s, q)]); c.path(pts, LESSON, 2.6);
    const sp = amdahl(s, p); c.dot(p, sp, 6, FORCE); c.txt(c.X(p) + 10, c.Y(sp) + 4, `${sp.toFixed(2)}×`, FORCE, 13, 'left');
  },
  stats(_S: any, P: any) {
    const s = Number(P.s), p = Number(P.p), sp = amdahl(s, p);
    return [['Speedup', `${sp.toFixed(2)}×`], ['Efficiency', `${((100 * sp) / p).toFixed(0)}%`], ['Limit with endless threads', s > 0 ? `${(1 / s).toFixed(1)}×` : 'none']];
  },
};

/* ---------- Step 7: an exponential disc ---------- */

VIZ.n5p1_expdisc = {
  ...STEP,
  title: 'An exponential disc: crowded middle, thin edge',
  eq: 'stars inside R: 1 − (1 + R/R_d) e^(−R/R_d)  ·  R_d = the scale length',
  note: 'Left: 1,500 stars seen from above, each radius made by running the formula backwards with bisection. Right: how many stars sit at each radius (bars) against the formula (line). Few stars at the very centre (a small circle has little room), a crowd near one scale length, then a long thin tail. The circles mark R_d and 3 R_d.',
  h: 330,
  params: [{ k: 'rd', label: 'Scale length R_d', min: 1, max: 5, val: 3, step: 0.5, unit: ' kpc' }],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    const rd = Number(P.rd), r = rng(4), n = 1500, Rmax = 20, rs: number[] = [];
    c.resize(); c.bg();
    const o = c.pads(14, null, 24, 18);
    const W = c.W; c.W = W * 0.48; c.view(-Rmax, Rmax, -Rmax, Rmax, true);
    for (let i = 0; i < n; i++) { const R = rd * expDiscRadius(r()), a = TAU * r(); rs.push(R); if (R < Rmax * 1.3) c.dot(R * Math.cos(a), R * Math.sin(a), 1.2, 'rgba(157,140,255,.7)'); }
    circle(c, 0, 0, rd, GOLD, true); circle(c, 0, 0, 3 * rd, GOLD, true);
    c.txt(c.X(0), c.Y(Rmax) - 4, 'from above (20 kpc each way)', MUTED, 11, 'center');
    c.unpad(o); c.W = W;
    const o2 = c.pads(c.W * 0.55, 16, 30, 36), bw = 1, nb = 20, bins = new Array(nb).fill(0);
    for (const R of rs) { const b = Math.floor(R / bw); if (b < nb) bins[b]++; }
    const pk = (n * bw / rd) * Math.exp(-1), top = Math.max(pk, ...bins) * 1.15;
    c.view(0, 20, 0, top, false);
    bins.forEach((k, b) => rectW(c, b * bw + 0.08, 0, (b + 1) * bw - 0.08, k, 'rgba(0,0,0,0)', 'rgba(157,140,255,.45)'));
    const line: [number, number][] = []; for (let R = 0; R <= 20; R += 0.2) line.push([R, ((n * bw * R) / (rd * rd)) * Math.exp(-R / rd)]);
    c.path(line, FORCE, 2.2); c.path([[0, 0], [20, 0]], MUTED, 1.2);
    xTicks(c, [0, 5, 10, 15, 20], v => `${v}`, 0); c.txt(c.X(20), c.Y(0) + 20, 'radius, kpc', MUTED, 11, 'right');
    c.txt(c.X(20), c.Y(top) - 4, 'stars per 1 kpc ring', MUTED, 11, 'right');
    c.unpad(o2);
    const meas = rs.filter(R => R < rd).length / n;
    S.meas = meas;
  },
  stats(S: any) { const m = S.meas ?? 0; return [['Inside R_d (formula)', `${(100 * expDiscFrac(1)).toFixed(1)}%`], ['Inside R_d (these dots)', `${(100 * m).toFixed(1)}%`], ['Inside 3 R_d (formula)', `${(100 * expDiscFrac(3)).toFixed(1)}%`]]; },
};

/* ---------- Step 8: rotation curves ---------- */

VIZ.n5p1_rotcurve = {
  ...STEP,
  title: 'Rotation curve: with and without a halo',
  eq: 'v = √(G × mass inside R ÷ R)  ·  G = 4.30 × 10⁻⁶ kpc (km/s)² per solar mass',
  note: 'A disc of 5 × 10¹⁰ suns with R_d = 3 kpc (its mass treated as if spread in a ball: a simplification). Blue: the disc alone. Its speed peaks and then falls, like planets round the Sun. Grey: a dark halo whose speed levels off at V_h. Purple: both together. Set V_h to 0 and the curve falls; turn it up and the curve stays flat far out, like real galaxies.',
  h: 330,
  params: [
    { k: 'vh', label: 'Halo speed V_h', min: 0, max: 250, val: 170, step: 10, unit: ' km/s' },
    { k: 'rc', label: 'Halo core radius', min: 1, max: 15, val: 5, step: 1, unit: ' kpc' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const vh = Number(P.vh), rc = Number(P.rc);
    c.resize(); c.bg(); c.view(-1, 41, -12, 320, false);
    c.path([[0, 0], [40, 0]], MUTED, 1.2); c.path([[0, 0], [0, 300]], MUTED, 1.2);
    xTicks(c, [0, 10, 20, 30, 40], v => `${v}`, 0); c.txt(c.X(40), c.Y(0) + 22, 'radius, kpc', MUTED, 11, 'right');
    yTicks(c, [100, 200, 300], v => `${v}`, 0); c.txt(c.X(0) + 6, c.Y(318), 'speed, km/s', MUTED, 11, 'left');
    const d: [number, number][] = [], h: [number, number][] = [], t: [number, number][] = [];
    for (let R = 0.2; R <= 40; R += 0.2) { const v = rotationCurve(R, vh, rc); d.push([R, v.disc]); h.push([R, v.halo]); t.push([R, v.total]); }
    if (vh > 0) c.path(h, 'rgba(200,210,225,.6)', 2);
    c.path(d, BACK, 2.4); if (vh > 0) c.path(t, LESSON, 3);
    c.txt(c.X(40), c.Y(d.at(-1)![1]) + 6, 'disc alone', BACK, 12, 'right');
    if (vh > 0) { c.txt(c.X(40), c.Y(t.at(-1)![1]) - 20, 'disc + halo', LESSON, 12, 'right'); c.txt(c.X(40), c.Y(h.at(-1)![1]) + 6, 'halo', MUTED, 12, 'right'); }
  },
  stats(_S: any, P: any) {
    const vh = Number(P.vh), rc = Number(P.rc), a = rotationCurve(10, vh, rc), b = rotationCurve(30, vh, rc);
    return [['At 10 kpc: disc / total', `${a.disc.toFixed(0)} / ${a.total.toFixed(0)} km/s`], ['At 30 kpc: disc / total', `${b.disc.toFixed(0)} / ${b.total.toFixed(0)} km/s`], ['Halo mass inside 30 kpc', `${(haloMassInside(30, vh, rc) / 1e10).toFixed(1)} × 10¹⁰ suns`]];
  },
};

/* ---------- Step 7: two discs meet (top-down, cores plus test stars, leapfrog) ---------- */

/** Pull from a softened core of mass M at (cx, cy) on a point (x, y). */
function corePull(x: number, y: number, cx: number, cy: number, M: number, b: number): [number, number] {
  const dx = cx - x, dy = cy - y, f = M / Math.pow(dx * dx + dy * dy + b * b, 1.5); return [f * dx, f * dy];
}
export const MERGE_B = 0.3;
/** Circular speed round one softened core of mass 1 at radius r. */
export function coreCircSpeed(r: number, b = MERGE_B) { return Math.sqrt((r * r) / Math.pow(r * r + b * b, 1.5)); }
export function mergerStart(seed = 4, n = 320) {
  const d = Math.hypot(6, 6.4), vrel = 0.75 * Math.sqrt((2 * 2) / d);
  const cores = [{ x: -3, y: -3.2, vx: vrel / 2, vy: 0 }, { x: 3, y: 3.2, vx: -vrel / 2, vy: 0 }];
  const r = rng(seed), stars: { x: number; y: number; vx: number; vy: number; g: number }[] = [];
  cores.forEach((c, g) => { for (let i = 0; i < n; i++) { const rad = 0.3 + 1.2 * Math.sqrt(r()), a = TAU * r(), v = coreCircSpeed(rad); stars.push({ x: c.x + rad * Math.cos(a), y: c.y + rad * Math.sin(a), vx: c.vx - v * Math.sin(a), vy: c.vy + v * Math.cos(a), g }); } });
  return { cores, stars, t: 0 };
}
/** One leapfrog step (half kick, drift, half kick) for the two cores and every star. */
export function mergerStep(S: ReturnType<typeof mergerStart>, dt: number) {
  const acc = (x: number, y: number, skip = -1): [number, number] => { let ax = 0, ay = 0; S.cores.forEach((c, k) => { if (k === skip) return; const [px, py] = corePull(x, y, c.x, c.y, 1, MERGE_B); ax += px; ay += py; }); return [ax, ay]; };
  const kick = (h: number) => {
    const ac = S.cores.map((c, k) => acc(c.x, c.y, k));
    S.cores.forEach((c, k) => { c.vx += h * ac[k][0]; c.vy += h * ac[k][1]; });
    for (const s of S.stars) { const [ax, ay] = acc(s.x, s.y); s.vx += h * ax; s.vy += h * ay; }
  };
  kick(dt / 2);
  for (const o of [...S.cores, ...S.stars]) { o.x += dt * o.vx; o.y += dt * o.vy; }
  kick(dt / 2);
  S.t += dt;
}

VIZ.n5p1_merger = {
  ...STEP,
  title: 'Two discs meet',
  eq: 'every star feels both galaxies\' pull  ·  leapfrog: half kick, drift, half kick  ·  seen from above',
  note: 'Two galaxies, each a heavy core with a disc of stars turning the same way as the pass. Nobody draws the tails: on each pass, the near side of a disc is pulled harder than the far side, and stars are flung out into long curved streams. Blue stars started in one galaxy, orange in the other. A small model: the stars only feel the two cores. Real galaxies also drag on each other through their halos, sink together and merge; these two cores just swing past.',
  h: 400, autoplay: true, resetOnParam: true,
  params: [{ k: 'speed', label: 'Playback speed', min: 1, max: 4, val: 2, step: 1, fmt: (v: number) => `${v}×` }],
  init() { return mergerStart(); },
  step(S: any, dt: number, P: any) {
    const n = Number(P.speed) * Math.max(1, Math.round(Math.min(dt, 0.05) / 0.0167));
    for (let i = 0; i < n * 2; i++) mergerStep(S, 0.01);
    if (S.t > 32) Object.assign(S, mergerStart());
  },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg(); c.view(-7, 7, -5.6, 5.6, true);
    for (const s of S.stars) c.dot(s.x, s.y, 1.4, s.g ? 'rgba(240,136,62,.85)' : 'rgba(88,166,255,.85)');
    for (const k of S.cores) c.dot(k.x, k.y, 5, TEXT, 8);
    c.txt(c.X(-6.9), c.Y(5.5), `time ${S.t.toFixed(1)}`, MUTED, 12, 'left');
  },
  stats(S: any) {
    const sep = Math.hypot(S.cores[0].x - S.cores[1].x, S.cores[0].y - S.cores[1].y);
    return [['Core separation', sep.toFixed(2)], ['Stars', `${S.stars.length}`]];
  },
};
