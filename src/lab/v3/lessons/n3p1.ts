/**
 * Interactive lesson pictures for project n3p1 (Voyager: Reach Neptune on One Tank).
 * Every widget name starts with 'n3p1_'. Toy units throughout: G = 1, Sun mass 1, Earth's distance 1.
 * Every number on screen is computed here with the formula the lesson teaches; the functions are exported and tested.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, rad, LESSON, FORCE, UP, BACK, MUTED, arrow } from '../lessons01.js';

const RED = '#f85149', SUN = '#e3b341', TXT = '#e6edf3';
const deg = (r: number) => (r * 180) / Math.PI;

/* ---------------------------------------------------------------- step 1: circles and planets */

/** Position on a circle of radius r at angle a (degrees), measured anticlockwise from the x axis. */
export function circlePos(r: number, a: number) { return { x: r * Math.cos(rad(a)), y: r * Math.sin(rad(a)) }; }
/** Circular orbit speed in toy units (G = M = 1). */
export const circSpeed = (r: number) => 1 / Math.sqrt(r);
/** Period in toy time units: 2πr / v = 2π r^1.5. */
export const periodToy = (r: number) => 2 * Math.PI * r ** 1.5;
/** Period in Earth years: r^1.5 (one Earth year is 2π toy units). */
export const periodYears = (r: number) => r ** 1.5;
export const PLANETS: { name: string; r: number; col: string }[] = [
  { name: 'Earth', r: 1, col: BACK }, { name: 'Jupiter', r: 5.203, col: FORCE },
  { name: 'Saturn', r: 9.537, col: '#d2a8ff' }, { name: 'Uranus', r: 19.19, col: '#56d4dd' }, { name: 'Neptune', r: 30.07, col: LESSON },
];

VIZ.n3p1_circle = {
  ...STEP,
  title: 'A point going round a circle',
  eq: 'x = r × cos θ  ·  y = r × sin θ  ·  θ grows a little every frame',
  note: 'The dot sits at angle θ on a circle of radius r. Its x is the adjacent side of a right triangle, its y the opposite side. Change θ and watch both numbers. Every frame your planet does exactly this with a slightly bigger θ.',
  h: 360,
  params: [
    { k: 'a', label: 'Angle θ', min: 0, max: 360, val: 60, step: 5, unit: '°' },
    { k: 'r', label: 'Radius r', min: 1, max: 6, val: 5.2, step: 0.1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const a = Number(P.a), r = Number(P.r), { x, y } = circlePos(r, a);
    c.resize(); c.bg(); c.view(-7.5, 7.5, -7, 7, true);
    c.path([[-7, 0], [7, 0]], 'rgba(200,210,225,.2)', 1); c.path([[0, -6.8], [0, 6.8]], 'rgba(200,210,225,.2)', 1);
    const ring: [number, number][] = []; for (let i = 0; i <= 90; i++) ring.push([r * Math.cos(i / 90 * 2 * Math.PI), r * Math.sin(i / 90 * 2 * Math.PI)]);
    c.path(ring, MUTED, 1.5);
    c.path([[0, 0], [x, 0]], UP, 3); c.path([[x, 0], [x, y]], FORCE, 3); c.path([[0, 0], [x, y]], BACK, 2);
    c.dot(0, 0, 9, SUN); c.dot(x, y, 8, LESSON);
    const arc: [number, number][] = []; for (let i = 0; i <= 20; i++) arc.push([1.1 * Math.cos(rad(a) * i / 20), 1.1 * Math.sin(rad(a) * i / 20)]);
    c.path(arc, SUN, 2);
    c.txt(c.X(x / 2), c.Y(0) + (y >= 0 ? 8 : -24), `x = ${x.toFixed(2)}`, UP, 13, 'center');
    c.txt(c.X(x) + (x >= 0 ? 8 : -8), c.Y(y / 2) - 7, `y = ${y.toFixed(2)}`, FORCE, 13, x >= 0 ? 'left' : 'right');
  },
  stats(_S: any, P: any) {
    const a = Number(P.a), r = Number(P.r), { x, y } = circlePos(r, a);
    return [['x = r cos θ', `${r} × ${Math.cos(rad(a)).toFixed(3)} = ${x.toFixed(2)}`], ['y = r sin θ', `${r} × ${Math.sin(rad(a)).toFixed(3)} = ${y.toFixed(2)}`]];
  },
};

VIZ.n3p1_solarsys = {
  ...STEP,
  title: 'Four planets, four speeds',
  eq: 'speed = 1 / √r  ·  one lap = 2π r^1.5 toy time units = r^1.5 Earth years',
  note: 'Seen from above. Distances are to scale, with Earth at 1. Each planet moves at the circular speed for its distance, so the outer ones crawl. Speed up time and count Earth laps against Jupiter laps.',
  h: 400, autoplay: true, resetOnParam: false,
  params: [{ k: 'rate', label: 'Time speed', min: 0.2, max: 5, val: 1, step: 0.2, unit: ' years/s' }],
  init() { return { t: 0 }; },
  step(S: any, dt: number, P: any) { S.t += Math.min(dt, 0.05) * Number(P.rate); },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg(); c.view(-10.5, 10.5, -10.5, 10.5, true);
    c.dot(0, 0, 8, SUN);
    for (const p of PLANETS.slice(0, 3)) {
      const ring: [number, number][] = []; for (let i = 0; i <= 120; i++) ring.push([p.r * Math.cos(i / 60 * Math.PI), p.r * Math.sin(i / 60 * Math.PI)]);
      c.path(ring, 'rgba(200,210,225,.18)', 1);
      const a = 360 * S.t / periodYears(p.r), q = circlePos(p.r, a);
      c.dot(q.x, q.y, p.name === 'Earth' ? 5 : 7, p.col);
      c.txt(c.X(q.x) + 9, c.Y(q.y) - 7, p.name, p.col, 12, 'left');
    }
    c.txt(c.X(-10.3), c.Y(10.3), `${S.t.toFixed(1)} years`, TXT, 14, 'left');
    c.txt(c.X(10.3), c.Y(-9.6), 'Uranus (19.2) and Neptune (30.1) are off this view', MUTED, 11, 'right');
  },
  stats() {
    return PLANETS.slice(1).map(p => [`${p.name}, r = ${p.r}`, `speed ${circSpeed(p.r).toFixed(3)}, lap ${periodYears(p.r).toFixed(1)} yr`] as [string, string]);
  },
};

/* ---------------------------------------------------------------- steps 2-4: one step of three methods */

/** The test problem y' = −y. */
const fTest = (_t: number, y: number) => -y;
export function eulerStep(f: (t: number, y: number) => number, t: number, y: number, dt: number) { return y + dt * f(t, y); }
export function midpointStep(f: (t: number, y: number) => number, t: number, y: number, dt: number) {
  const k1 = f(t, y), k2 = f(t + dt / 2, y + (dt / 2) * k1); return y + dt * k2;
}
export function rk4Step(f: (t: number, y: number) => number, t: number, y: number, dt: number) {
  const k1 = f(t, y), k2 = f(t + dt / 2, y + (dt / 2) * k1), k3 = f(t + dt / 2, y + (dt / 2) * k2), k4 = f(t + dt, y + dt * k3);
  return y + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
}
const STEPPERS = [eulerStep, midpointStep, rk4Step];
/** Solve y' = −y from y(0) = 1 to t = 1 with method m (0 Euler, 1 midpoint, 2 RK4); returns |error|. */
export function errorAtOne(m: number, dt: number) {
  let y = 1, t = 0; const n = Math.round(1 / dt);
  for (let i = 0; i < n; i++) { y = STEPPERS[m](fTest, t, y, dt); t += dt; }
  return Math.abs(y - Math.exp(-1));
}
/** Least-squares slope of log(error) against log(dt): the measured order. */
export function fittedOrder(m: number, steps = [0.1, 0.05, 0.025, 0.0125]) {
  const xs = steps.map(Math.log), ys = steps.map(d => Math.log(errorAtOne(m, d)));
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  return xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
}

VIZ.n3p1_slopes = {
  ...STEP,
  title: 'The rule gives a slope everywhere',
  eq: "dy/dt = −y  ·  the short lines show the slope the rule gives at each point",
  note: 'Each short grey line is the slope the rule dy/dt = −y gives at that spot: steep where y is big, flat where y is 0. The purple curve follows the slopes from your starting value. Move the dot along it and read the slope.',
  h: 340,
  params: [
    { k: 'y0', label: 'Start y(0)', min: 0.2, max: 2, val: 1, step: 0.1 },
    { k: 't', label: 'Point at time t', min: 0, max: 3, val: 0.5, step: 0.1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const y0 = Number(P.y0), t = Number(P.t);
    c.resize(); c.bg(); c.view(-0.1, 3.3, -0.15, 2.2, false);
    c.grid(6, 4); c.axes('t', 'y'); c.ticks(v => v.toFixed(1), v => v.toFixed(1));
    for (let ti = 0.15; ti < 3.2; ti += 0.3) for (let yi = 0.1; yi < 2.15; yi += 0.2) {
      const s = -yi, L = 0.1 / Math.hypot(1, s * 1.4);
      c.path([[ti - L, yi - s * L], [ti + L, yi + s * L]], 'rgba(200,210,225,.35)', 1.4);
    }
    const curve: [number, number][] = []; for (let i = 0; i <= 100; i++) { const tt = i * 0.032; curve.push([tt, y0 * Math.exp(-tt)]); }
    c.path(curve, LESSON, 2.5);
    const y = y0 * Math.exp(-t), s = -y;
    c.path([[t - 0.35, y - s * 0.35], [t + 0.35, y + s * 0.35]], FORCE, 2.5);
    c.dot(t, y, 6, FORCE);
    c.txt(c.X(t) + 10, c.Y(y) - 30, `y = ${y.toFixed(3)}, slope = ${s.toFixed(3)}`, FORCE, 13, 'left');
  },
  stats(_S: any, P: any) { const y = Number(P.y0) * Math.exp(-Number(P.t)); return [['y here', y.toFixed(3)], ['slope = −y', (-y).toFixed(3)]]; },
};

VIZ.n3p1_onestep = {
  ...STEP,
  title: 'One step, three ways',
  eq: 'Euler: y + dt·k₁  ·  midpoint: y + dt·k₂  ·  RK4: y + dt/6·(k₁ + 2k₂ + 2k₃ + k₄)',
  note: 'The white curve is the exact answer e^(−t). Every method starts at y = 1 and takes one step of size dt. Euler follows the starting slope; midpoint uses the slope found half way; RK4 blends four slopes. The gap at the end of the step is the error.',
  h: 360,
  params: [
    { k: 'dt', label: 'Step dt', min: 0.1, max: 1.5, val: 1, step: 0.1 },
    { k: 'm', label: 'Method (1 Euler, 2 midpoint, 3 RK4)', min: 1, max: 3, val: 1, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const dt = Number(P.dt), m = Number(P.m) - 1;
    c.resize(); c.bg(); c.view(-0.05, 1.65, -0.6, 1.12, false);
    c.grid(6, 4); c.axes('t', 'y'); c.ticks(v => v.toFixed(1), v => v.toFixed(2));
    const ex: [number, number][] = []; for (let i = 0; i <= 80; i++) ex.push([i * 0.02, Math.exp(-i * 0.02)]);
    c.path(ex, TXT, 2);
    const k1 = -1, yh = 1 + dt / 2 * k1, k2 = -yh;
    if (m === 0) c.path([[0, 1], [dt, 1 + dt * k1]], FORCE, 2.5);
    if (m === 1) {
      c.path([[0, 1], [dt / 2, yh]], 'rgba(240,136,62,.5)', 1.5); c.dot(dt / 2, yh, 4, 'rgba(240,136,62,.8)');
      c.path([[0, 1], [dt, 1 + dt * k2]], FORCE, 2.5);
      c.txt(c.X(dt / 2) - 8, c.Y(yh) + 6, 'half way: slope k₂', 'rgba(240,136,62,.9)', 11, 'right');
    }
    const yNew = STEPPERS[m](fTest, 0, 1, dt);
    if (m === 2) c.path([[0, 1], [dt, yNew]], FORCE, 2.5);
    c.dot(0, 1, 5, LESSON); c.dot(dt, yNew, 6, FORCE); c.dot(dt, Math.exp(-dt), 5, TXT);
    c.txt(c.X(dt) + 10, c.Y(yNew) - 6, `${['Euler', 'midpoint', 'RK4'][m]}: ${yNew.toFixed(4)}`, FORCE, 13, 'left');
    if (yNew < Math.exp(-dt)) c.txt(c.X(dt) + 10, c.Y(Math.exp(-dt)) - 24, `exact: ${Math.exp(-dt).toFixed(4)}`, TXT, 12, 'left');
    else c.txt(c.X(dt) - 10, c.Y(Math.exp(-dt)) + 10, `exact: ${Math.exp(-dt).toFixed(4)}`, TXT, 12, 'right');
  },
  stats(_S: any, P: any) {
    const dt = Number(P.dt), m = Number(P.m) - 1, yNew = STEPPERS[m](fTest, 0, 1, dt);
    return [['After one step', yNew.toFixed(6)], ['Exact e^(−dt)', Math.exp(-dt).toFixed(6)], ['Error', Math.abs(yNew - Math.exp(-dt)).toExponential(2)]];
  },
};

VIZ.n3p1_orders = {
  ...STEP,
  title: 'The error against the step, measured',
  eq: 'error ≈ C × dtᵖ  ·  on log-log axes that is a straight line of slope p',
  note: 'Each dot is a real run of y′ = −y to t = 1 at dt = 0.1, 0.05, 0.025 and 0.0125. On ordinary axes RK4 and midpoint hug zero and you can read nothing. Switch to log axes: three straight lines, and their slopes are the orders.',
  h: 360,
  params: [{ k: 'log', label: 'Axes (0 ordinary, 1 log-log)', min: 0, max: 1, val: 1, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const lg = Number(P.log) > 0, steps = [0.1, 0.05, 0.025, 0.0125], cols = [RED, FORCE, UP], names = ['Euler', 'midpoint', 'RK4'];
    c.resize(); c.bg();
    if (lg) { c.view(-2.05, -0.85, -11, -1); c.grid(6, 5); c.ticks(v => `1e${v.toFixed(1)}`, v => `1e${v.toFixed(0)}`); }
    else { c.view(0, 0.11, -0.001, 0.021); c.grid(5, 4); c.ticks(v => v.toFixed(3), v => v.toFixed(3)); }
    c.axes(lg ? 'log₁₀ dt' : 'dt', lg ? 'log₁₀ error' : 'error');
    for (let m = 0; m < 3; m++) {
      const pts = steps.map(d => (lg ? [Math.log10(d), Math.log10(errorAtOne(m, d))] : [d, errorAtOne(m, d)]) as [number, number]);
      c.path(pts, cols[m], 2); pts.forEach(p => c.dot(p[0], p[1], 4, cols[m]));
      const last = pts[0];
      if (lg) c.txt(c.X(last[0]) - 8, c.Y(last[1]) - 8, `${names[m]}, slope ${fittedOrder(m).toFixed(2)}`, cols[m], 12, 'right');
    }
    if (!lg) c.legend(names.map((n, i) => [n, cols[i]] as [string, string]));
  },
  stats() { return [0, 1, 2].map(m => [`${['Euler', 'Midpoint', 'RK4'][m]} slope`, fittedOrder(m).toFixed(3)] as [string, string]); },
};

/* ---------------------------------------------------------------- orbits: shared maths */

type St = [number, number, number, number];
/** Acceleration towards a mass m at the origin (toy units): a = −m r / |r|³. */
export function accel(x: number, y: number, m = 1): [number, number] { const r3 = Math.hypot(x, y) ** 3; return [-m * x / r3, -m * y / r3]; }
const deriv = (s: St, m = 1): St => { const a = accel(s[0], s[1], m); return [s[2], s[3], a[0], a[1]]; };
export function rk4Orbit(s: St, dt: number, m = 1): St {
  const add = (q: St, k: St, h: number): St => [q[0] + h * k[0], q[1] + h * k[1], q[2] + h * k[2], q[3] + h * k[3]];
  const k1 = deriv(s, m), k2 = deriv(add(s, k1, dt / 2), m), k3 = deriv(add(s, k2, dt / 2), m), k4 = deriv(add(s, k3, dt), m);
  return [0, 1, 2, 3].map(i => s[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as St;
}
/** Energy per unit mass and angular momentum per unit mass about the Sun. */
export const energyOf = (s: St) => 0.5 * (s[2] ** 2 + s[3] ** 2) - 1 / Math.hypot(s[0], s[1]);
export const angMom = (s: St) => s[0] * s[3] - s[1] * s[2];
/** Closest distance of a bound orbit started at radius r1 moving sideways at speed v (energy and angular momentum). */
export function periDistance(r1: number, v: number) { const E = 0.5 * v * v - 1 / r1, a = -1 / (2 * E); return 2 * a - r1; }
/** The largest change of radius over a run of RK4 steps, from (r, 0) moving sideways at v. */
export function orbitDrift(r: number, v: number, dt: number, steps: number) {
  let s: St = [r, 0, 0, v], mx = 0;
  for (let i = 0; i < steps; i++) { s = rk4Orbit(s, dt); mx = Math.max(mx, Math.abs(Math.hypot(s[0], s[1]) - r)); }
  return mx;
}

/* ---------------------------------------------------------------- step 5: adaptive steps */

/**
 * Step-doubling adaptive RK4 on the orbit from (1, 0) moving sideways at v0, for one lap.
 * Error estimate = |two half steps − one full step| / 15. Accept if ≤ tol; new dt = dt × clamp(0.9 (tol/err)^(1/5)).
 */
export function adaptiveOrbit(v0: number, tol: number) {
  const E = 0.5 * v0 * v0 - 1, a = -1 / (2 * E), T = 2 * Math.PI * a ** 1.5;
  let s: St = [1, 0, 0, v0], t = 0, dt = 0.1, evals = 0;
  const pts: [number, number][] = [[1, 0]], hist: [number, number][] = [];
  while (t < T - 1e-12 && pts.length < 20000) {
    dt = Math.min(dt, T - t);
    const big = rk4Orbit(s, dt), small = rk4Orbit(rk4Orbit(s, dt / 2), dt / 2); evals += 11;
    const err = Math.hypot(small[0] - big[0], small[1] - big[1]) / 15;
    if (err <= tol) { s = small; t += dt; pts.push([s[0], s[1]]); hist.push([t, dt]); }
    dt *= Math.min(2, Math.max(0.2, 0.9 * (tol / (err + 1e-30)) ** 0.2));
  }
  const dts = hist.map(h => h[1]);
  return { pts, hist, evals, T, minDt: Math.min(...dts), maxDt: Math.max(...dts), endErr: Math.hypot(s[0] - 1, s[1]) };
}
/** The step-size rule: how much the next step is multiplied by when the error is err and the tolerance tol. */
export const stepFactor = (err: number, tol: number) => 0.9 * (tol / err) ** 0.2;

VIZ.n3p1_adaptive = {
  ...STEP,
  title: 'Small steps only where the orbit is fast',
  eq: 'error estimate = |two half steps − one step| ÷ 15  ·  next dt = 0.9 × dt × (tol ÷ error)^(1/5)',
  note: 'One lap of a stretched orbit. Each dot is one accepted step. Far from the Sun the probe crawls and the dots are far apart; near the Sun it whips round and the steps shrink on their own. The bars below show the step size over time. Loosen the tolerance and the dots spread out.',
  h: 420,
  params: [
    { k: 'v0', label: 'Speed at the far end', min: 0.3, max: 0.8, val: 0.4, step: 0.05 },
    { k: 'tol', label: 'Tolerance 10^−x', min: 4, max: 10, val: 7, step: 1, fmt: (v: number) => `1e-${v}` },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const r = adaptiveOrbit(Number(P.v0), 10 ** -Number(P.tol));
    c.resize(); c.bg();
    const split = Math.round(c.H * 0.68);
    const o = c.pads(20, 20, 16, c.H - split + 6);
    const rp = periDistance(1, Number(P.v0));
    const bb = Math.sqrt(rp) + 0.08; c.view(-rp - 0.1, 1.5, -bb, bb, true);
    c.dot(0, 0, 7, SUN);
    c.path(r.pts, 'rgba(157,140,255,.45)', 1.2);
    r.pts.forEach(p => c.dot(p[0], p[1], 2.6, LESSON));
    c.txt(c.X(1) + 10, c.Y(0) - 7, 'start: far end', MUTED, 11, 'left');
    c.unpad(o);
    const o2 = c.pads(56, 20, split + 22, 26);
    c.view(0, r.T, 0, r.maxDt * 1.1);
    c.axes('time', ''); c.ticks(v => v.toFixed(1), v => v.toFixed(3));
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(227,179,65,.6)';
    let prev = 0; for (const [t, d] of r.hist) { ctx.fillRect(c.X(prev), c.Y(d), Math.max(1, c.X(t) - c.X(prev) - 0.5), c.Y(0) - c.Y(d)); prev = t; }
    ctx.restore();
    c.txt(c.pad.l + 4, split, 'step size dt over one lap', SUN, 11, 'left');
    c.unpad(o2);
  },
  stats(_S: any, P: any) {
    const r = adaptiveOrbit(Number(P.v0), 10 ** -Number(P.tol));
    return [['Accepted steps', String(r.hist.length)], ['Function evaluations', String(r.evals)], ['Largest ÷ smallest step', (r.maxDt / r.minDt).toFixed(0)]];
  },
};

/* ---------------------------------------------------------------- step 6: gravity */

VIZ.n3p1_invsq = {
  ...STEP,
  title: 'Twice as far, a quarter of the pull',
  eq: 'pull = G × M ÷ d²  ·  toy units: G = M = 1',
  note: 'The arrow is the pull of the Sun on a probe at distance d, drawn to scale. The curve shows the pull at every distance. Double d and the arrow shrinks to a quarter; triple it and it is a ninth.',
  h: 340,
  params: [{ k: 'd', label: 'Distance d', min: 0.8, max: 5, val: 1, step: 0.1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const d = Number(P.d), g = 1 / (d * d);
    c.resize(); c.bg(); c.view(-0.3, 5.4, -0.2, 1.75, false);
    c.grid(6, 4); c.axes('d', 'pull'); c.ticks(v => v.toFixed(1), v => v.toFixed(2));
    const pts: [number, number][] = []; for (let x = 0.78; x <= 5.2; x += 0.02) pts.push([x, 1 / (x * x)]);
    c.path(pts, LESSON, 2.5);
    c.dot(0, 0, 9, SUN);
    c.path([[d, 0], [d, g]], 'rgba(240,136,62,.35)', 1);
    c.dot(d, g, 6, FORCE);
    c.txt(c.X(d) + 10, c.Y(g) - 22, `pull ${g.toFixed(3)}`, FORCE, 13, 'left');
    arrow(c, d, 0.12, Math.max(0.2, d - g * 0.7), 0.12, FORCE, undefined, 4);
  },
  stats(_S: any, P: any) { const d = Number(P.d); return [['Pull 1 ÷ d²', (1 / (d * d)).toFixed(4)], ['Compared with d = 1', `${(1 / (d * d)).toFixed(3)} times`]]; },
};

/** Acceleration of a probe at (px, py) towards a body of mass m at (bx, by): G m (r_body − r) / |r_body − r|³, with G = 1. */
export function pullTowards(px: number, py: number, bx: number, by: number, m: number): [number, number] {
  const dx = bx - px, dy = by - py, d3 = Math.hypot(dx, dy) ** 3; return [m * dx / d3, m * dy / d3];
}

VIZ.n3p1_rounded = {
  ...STEP,
  title: 'A rounded speed makes a real ellipse',
  eq: 'circular speed at r = 5:  √(1/5) = √0.2 = 0.4472136…',
  note: 'The distance from the Sun over 70 time units, computed with RK4 at dt = 0.01, starting at r = 5. With the exact speed √0.2 the line is flat. Round it to 0.447 and the orbit becomes a slight ellipse: the distance dips by about 0.0095 and comes back. That is physics, not a bug.',
  h: 320,
  params: [{ k: 'v', label: 'Starting speed', min: 0.4455, max: 0.4485, val: 0.447, step: 0.0001, fmt: (v: number) => v.toFixed(4) }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const v = Number(P.v);
    c.resize(); c.bg(); c.view(0, 70, 4.975, 5.025, false);
    c.grid(7, 4); c.axes('time', 'distance r'); c.ticks(v2 => v2.toFixed(0), v2 => v2.toFixed(3));
    const run = (sp: number) => { let s: St = [5, 0, 0, sp]; const out: [number, number][] = [[0, 5]]; for (let i = 1; i <= 7000; i++) { s = rk4Orbit(s, 0.01); if (i % 20 === 0) out.push([i * 0.01, Math.hypot(s[0], s[1])]); } return out; };
    c.path(run(Math.sqrt(0.2)), UP, 2.5);
    c.path(run(v), FORCE, 2.2);
    c.legend([['exact √0.2', UP], [`your speed ${v.toFixed(4)}`, FORCE]]);
  },
  stats(_S: any, P: any) {
    const v = Number(P.v);
    return [['Drift with √0.2', orbitDrift(5, Math.sqrt(0.2), 0.01, 7000).toExponential(1)], ['Drift with your speed', orbitDrift(5, v, 0.01, 7000).toFixed(4)], ['Speed error', `${((v - Math.sqrt(0.2)) / Math.sqrt(0.2) * 100).toFixed(3)}%`]];
  },
};

/* ---------------------------------------------------------------- step 7: energy and angular momentum */

VIZ.n3p1_energy = {
  ...STEP,
  title: 'Speed and height trade, the total stays put',
  eq: 'kinetic ½v²  ·  potential −1/r  ·  total E = ½v² − 1/r  ·  angular momentum L = x·vy − y·vx',
  note: 'The probe goes round a stretched orbit. Near the Sun it is fast: lots of kinetic energy, very negative potential energy. Far out it is slow. The two bars swap, but the total E and the angular momentum L stay flat. Those two flat numbers are your test.',
  h: 380, autoplay: true, resetOnParam: true,
  params: [{ k: 'v0', label: 'Speed at the far end', min: 0.4, max: 0.95, val: 0.6, step: 0.05 }],
  init(P: any) { return { v0: Number(P.v0), s: [1, 0, 0, Number(P.v0)] as St, trail: [] as [number, number][] }; },
  step(S: any, dt: number) {
    const n = Math.max(1, Math.round(Math.min(dt, 0.05) * 1200));
    for (let i = 0; i < n; i++) S.s = rk4Orbit(S.s, 0.002);
    S.trail.push([S.s[0], S.s[1]]); if (S.trail.length > 400) S.trail.shift();
  },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg();
    const split = Math.round(c.W * 0.55), s: St = S.s;
    const o = c.pads(14, c.W - split, 14, 14);
    c.view(-0.85, 1.1, -0.95, 0.95, true);
    c.dot(0, 0, 8, SUN); c.path(S.trail, 'rgba(157,140,255,.5)', 1.5); c.dot(s[0], s[1], 6, LESSON);
    c.unpad(o);
    const r = Math.hypot(s[0], s[1]), ke = 0.5 * (s[2] ** 2 + s[3] ** 2), pe = -1 / r, E = ke + pe;
    const x0 = split + 30, base = c.H * 0.42, k = Math.min(c.H - base - 40, base - 56) * periDistance(1, S.v0), bw = 50;
    const bar = (i: number, val: number, col: string, lab: string) => {
      const x = x0 + i * (bw + 26), top = Math.min(base, base - val * k), h = Math.abs(val * k);
      c.ctx.save(); c.ctx.fillStyle = col; c.ctx.fillRect(x, top, bw, Math.max(1, h)); c.ctx.restore();
      c.txt(x + bw / 2, 16, lab, col, 12, 'center'); c.txt(x + bw / 2, 32, val.toFixed(3), col, 12, 'center');
    };
    c.ctx.save(); c.ctx.strokeStyle = MUTED; c.ctx.beginPath(); c.ctx.moveTo(x0 - 10, base); c.ctx.lineTo(x0 + 3 * (bw + 26), base); c.ctx.stroke(); c.ctx.restore();
    bar(0, ke, UP, 'kinetic'); bar(1, pe, BACK, 'potential'); bar(2, E, FORCE, 'total E');
    c.txt(x0, c.H - 26, `angular momentum L = ${angMom(s).toFixed(4)}`, LESSON, 12, 'left');
  },
  stats(S: any) { const s: St = S.s; return [['Distance r', Math.hypot(s[0], s[1]).toFixed(3)], ['Speed', Math.hypot(s[2], s[3]).toFixed(3)], ['E', energyOf(s).toFixed(5)], ['L', angMom(s).toFixed(5)]]; },
};

/* ---------------------------------------------------------------- step 8: the turn angle */

/** Analytic turn angle of a flyby, degrees: sin(δ/2) = 1 / (1 + r_p v² / (G m)), G = 1. */
export const turnAngleDeg = (v: number, rp: number, m = 0.05) => 2 * deg(Math.asin(1 / (1 + (rp * v * v) / m)));
/** Simulated flyby past mass m at the origin, Sun off: start far away so the closest distance is rp; returns the path and the measured turn. */
export function simulateFlyby(v: number, rp: number, m = 0.05) {
  // Impact parameter from angular momentum and energy: b = r_p √(1 + 2m / (r_p v²)). Start 30 units away, heading +x.
  const b = rp * Math.sqrt(1 + (2 * m) / (rp * v * v)), x0 = -30;
  let s: St = [x0, b, Math.sqrt(v * v + (2 * m) / Math.hypot(x0, b)), 0];
  const pts: [number, number][] = []; let rmin = 1e9;
  for (let i = 0; i < 200000; i++) {
    const r = Math.hypot(s[0], s[1]); if (i > 10 && r > 30) break;
    s = rk4Orbit(s, Math.min(0.05, 0.01 * r / Math.hypot(s[2], s[3])), m); rmin = Math.min(rmin, Math.hypot(s[0], s[1]));
    if (Math.abs(s[0]) < 3 && Math.abs(s[1]) < 3) pts.push([s[0], s[1]]);
  }
  return { pts, rmin, b, turn: Math.abs(deg(Math.atan2(s[3], s[2]))) };
}

VIZ.n3p1_flyby = {
  ...STEP,
  title: 'How far a planet turns the probe',
  eq: 'sin(δ/2) = 1 ÷ (1 + r_p × v² ÷ (G m))  ·  planet mass m = 0.05, Sun switched off',
  note: 'Seen from the planet, which sits still at the centre. The probe comes in from the left at speed v, swings past at closest distance r_p and leaves in a new direction. Slower or closer means a bigger turn. The simulated turn and the formula agree.',
  h: 380,
  params: [
    { k: 'v', label: 'Approach speed v', min: 0.3, max: 1, val: 0.6, step: 0.05 },
    { k: 'rp', label: 'Closest distance r_p', min: 0.08, max: 0.6, val: 0.192, step: 0.002 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const v = Number(P.v), rp = Number(P.rp), sim = simulateFlyby(v, rp);
    c.resize(); c.bg(); c.view(-2.2, 2.2, -1.6, 1.6, true);
    c.dot(0, 0, 10, BACK); c.txt(c.X(0), c.Y(0) + 14, 'planet', BACK, 12, 'center');
    c.path(sim.pts, FORCE, 2.5);
    const b = sim.b;
    c.path([[-2.2, b], [2.2, b]], 'rgba(200,210,225,.25)', 1);
    c.txt(c.X(-2.1), c.Y(b) - 18, 'straight on, no planet', MUTED, 11, 'left');
  },
  stats(_S: any, P: any) {
    const v = Number(P.v), rp = Number(P.rp), sim = simulateFlyby(v, rp);
    return [['Formula δ', `${turnAngleDeg(v, rp).toFixed(1)}°`], ['Simulated δ', `${sim.turn.toFixed(1)}°`], ['Simulated r_p', sim.rmin.toFixed(3)]];
  },
};

/* ---------------------------------------------------------------- step 9: frames */

/**
 * The slingshot in two frames. The planet moves along +x at speed U. In the planet's frame the probe
 * arrives with speed v heading at angle inDeg (measured from +x) and leaves with the same speed, turned by turnDeg.
 * Sun-frame velocity = planet-frame velocity + planet velocity.
 */
export function slingshot(U: number, v: number, inDeg: number, turnDeg: number) {
  const a = rad(inDeg), b = rad(inDeg + turnDeg);
  const inP: [number, number] = [v * Math.cos(a), v * Math.sin(a)], outP: [number, number] = [v * Math.cos(b), v * Math.sin(b)];
  const inS: [number, number] = [inP[0] + U, inP[1]], outS: [number, number] = [outP[0] + U, outP[1]];
  return { inP, outP, inS, outS, speedInSun: Math.hypot(...inS), speedOutSun: Math.hypot(...outS), gain: Math.hypot(...outS) - Math.hypot(...inS) };
}

VIZ.n3p1_frames = {
  ...STEP,
  title: 'Same turn, two frames',
  eq: 'Sun-frame velocity = planet-frame velocity + planet velocity',
  note: 'Thin arrows: the probe\'s velocity seen from the planet, before (grey) and after (orange). Same length, only turned. Thick arrows: the same two, seen from the Sun, made by adding the planet\'s velocity (green). The after arrow is longer: a speed gain. Head-on and turned right round, the gain reaches its limit, twice the planet speed.',
  h: 380,
  params: [
    { k: 'U', label: 'Planet speed', min: 0.1, max: 0.6, val: 0.44, step: 0.02 },
    { k: 'v', label: 'Probe speed, planet frame', min: 0.2, max: 0.8, val: 0.5, step: 0.02 },
    { k: 'turn', label: 'Turn angle δ', min: 0, max: 180, val: 90, step: 5, unit: '°' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const U = Number(P.U), v = Number(P.v), t = Number(P.turn), r = slingshot(U, v, 180, -t);
    c.resize(); c.bg(); c.view(-0.9, 1.5, -0.3, 0.9, true);
    c.dot(0, 0, 4, MUTED);
    arrow(c, 0, 0, r.inP[0], r.inP[1], 'rgba(200,210,225,.85)', undefined, 2);
    arrow(c, 0, 0, r.outP[0], r.outP[1], FORCE, undefined, 2);
    arrow(c, r.outP[0], r.outP[1], r.outS[0], r.outS[1], UP, undefined, 2);
    arrow(c, 0, 0, r.outS[0], r.outS[1], LESSON, undefined, 4);
    arrow(c, 0, 0, r.inS[0], r.inS[1], BACK, undefined, 4);
    c.txt(c.X(r.inP[0]) - 6, c.Y(0) - 22, 'in, planet frame', 'rgba(200,210,225,.85)', 12, 'left');
    c.txt(c.X(r.outP[0]) - 8, c.Y(r.outP[1]) - 4, 'out, planet frame', FORCE, 12, 'right');
    c.txt(c.X((r.outP[0] + r.outS[0]) / 2), c.Y(r.outP[1]) - 20, 'planet velocity', UP, 12, 'center');
    c.txt(c.X(r.outS[0]) + 10, c.Y(r.outS[1]) + 4, `out, Sun frame: ${r.speedOutSun.toFixed(3)}`, LESSON, 13, 'left');
    c.txt(c.X(Math.max(0, r.inS[0])) + 10, c.Y(0) + 8, `in, Sun frame: ${r.speedInSun.toFixed(3)}`, BACK, 13, 'left');
  },
  stats(_S: any, P: any) {
    const U = Number(P.U), r = slingshot(U, Number(P.v), 180, -Number(P.turn));
    return [['Speed, planet frame', `${Number(P.v).toFixed(2)} in, ${Number(P.v).toFixed(2)} out`], ['Speed, Sun frame', `${r.speedInSun.toFixed(3)} in, ${r.speedOutSun.toFixed(3)} out`], ['Gain (limit 2U)', `${r.gain.toFixed(3)} ≤ ${(2 * U).toFixed(2)}`]];
  },
};

/* ---------------------------------------------------------------- step 10: shooting for a target */

/**
 * Launch from (1, 0) with Sun-frame speed s, tilted phi degrees outward from straight sideways.
 * Returns the farthest distance reached (Infinity if it escapes) and the angle around the Sun where it first crosses radius R (null if it never gets there).
 */
export function launchToRadius(s: number, phi: number, R: number) {
  const vx = s * Math.sin(rad(phi)), vy = s * Math.cos(rad(phi));
  const h = vy, E = 0.5 * s * s - 1, p = h * h;
  const ex = (s * s - 1) * 1 - 1 * vx * vx, ey = -1 * vx * vy, e = Math.hypot(ex, ey);
  const rmax = E >= 0 ? Infinity : p / (1 - e);
  if (rmax < R) return { rmax, angle: null as number | null };
  // The launch point sits at true anomaly nu0 (angle from the closest point); the outward crossing of R is at nuR.
  const w = Math.atan2(ey, ex), nu0 = Math.atan2(Math.sin(-w), Math.cos(-w));
  const nuR = Math.acos(Math.max(-1, Math.min(1, (p / R - 1) / e)));
  return { rmax, angle: deg(nuR - nu0) };
}
/** Smallest sideways launch speed from r1 that just reaches r2 (energy and angular momentum both conserved). */
export const minLaunchSpeed = (r1: number, r2: number) => Math.sqrt((2 * (1 / r1 - 1 / r2)) / (1 - (r1 / r2) ** 2));

VIZ.n3p1_shoot = {
  ...STEP,
  title: 'Aim, fire, see where it goes',
  eq: 'launch from Earth\'s distance (1) · target: distance 5.2, 180° round from the launch point',
  note: 'The probe leaves from the right. Change the launch speed and the tilt away from straight sideways. The path is the real orbit for those numbers. Find a launch that reaches the target ring at the target point.',
  h: 380,
  params: [
    { k: 's', label: 'Launch speed', min: 1.1, max: 1.5, val: 1.25, step: 0.005, fmt: (v: number) => v.toFixed(3) },
    { k: 'phi', label: 'Tilt outward', min: -30, max: 30, val: 0, step: 1, unit: '°' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const s = Number(P.s), phi = Number(P.phi), R = 5.2;
    c.resize(); c.bg(); c.view(-6.2, 3.2, -4.4, 4.4, true);
    const ring = (rr: number, col: string) => { const pts: [number, number][] = []; for (let i = 0; i <= 120; i++) pts.push([rr * Math.cos(i / 60 * Math.PI), rr * Math.sin(i / 60 * Math.PI)]); c.path(pts, col, 1); };
    ring(1, 'rgba(88,166,255,.5)'); ring(R, 'rgba(240,136,62,.45)');
    c.dot(0, 0, 8, SUN); c.dot(-R, 0, 7, RED); c.txt(c.X(-R) + 10, c.Y(0) - 7, 'target', RED, 12, 'left');
    let st: St = [1, 0, s * Math.sin(rad(phi)), s * Math.cos(rad(phi))]; const pts: [number, number][] = [[1, 0]];
    for (let i = 0; i < 6000; i++) { st = rk4Orbit(st, 0.005); pts.push([st[0], st[1]]); const r = Math.hypot(st[0], st[1]); if (r > R + 0.6 || (i > 50 && Math.hypot(st[0] - 1, st[1]) < 0.02)) break; }
    c.path(pts, LESSON, 2.2); c.dot(1, 0, 6, BACK);
  },
  stats(_S: any, P: any) {
    const l = launchToRadius(Number(P.s), Number(P.phi), 5.2);
    return [['Farthest distance', Number.isFinite(l.rmax) ? l.rmax.toFixed(2) : 'escapes'], ['Reaches 5.2 at', l.angle === null ? 'never gets there' : `${l.angle.toFixed(1)}° round (target 180°)`]];
  },
};

VIZ.n3p1_window = {
  ...STEP,
  title: 'Every launch tried: the window',
  eq: 'each square = one launch  ·  purple: reaches distance 5.2 within ±5° of the target  ·  grey: reaches 5.2 elsewhere',
  note: 'Across: tilt outward. Up: launch speed. Dark squares never reach the target ring. Grey squares reach it at the wrong place. The purple squares hit: a narrow curved band. The orange dot is the cheapest hit, the lowest speed in the band.',
  h: 380,
  params: [{ k: 'tol', label: 'How close counts as a hit', min: 2, max: 15, val: 5, step: 1, unit: '°' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const tol = Number(P.tol), nx = 61, ny = 61, p0 = -30, p1 = 30, s0 = 1.2, s1 = 1.6;
    c.resize(); c.bg(); c.view(p0, p1, s0, s1, false);
    c.axes('tilt, °', 'launch speed'); c.ticks(v => v.toFixed(0), v => v.toFixed(2));
    const cw = (c.X(p1) - c.X(p0)) / nx, ch = (c.Y(s0) - c.Y(s1)) / ny; let best: [number, number] | null = null;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const phi = p0 + (i + 0.5) * (p1 - p0) / nx, s = s0 + (j + 0.5) * (s1 - s0) / ny, l = launchToRadius(s, phi, 5.2);
      const hit = l.angle !== null && Math.abs(l.angle - 180) <= tol;
      const col = l.angle === null ? 'rgba(255,255,255,.03)' : hit ? LESSON : 'rgba(200,210,225,.18)';
      c.ctx.fillStyle = col; c.ctx.fillRect(c.X(phi) - cw / 2, c.Y(s) - ch / 2, cw + 0.5, ch + 0.5);
      if (hit && (!best || s < best[1])) best = [phi, s];
    }
    if (best) { c.dot(best[0], best[1], 6, FORCE); c.txt(c.X(best[0]) + 10, c.Y(best[1]) + 4, `cheapest hit ≈ ${best[1].toFixed(3)}`, FORCE, 12, 'left'); }
  },
  stats() { return [['Least possible speed to reach 5.2', minLaunchSpeed(1, 5.2).toFixed(4)], ['Earth\'s own speed', '1.0000']]; },
};

/* ---------------------------------------------------------------- step 11: where the planets are */

/** Angle (degrees, 0-360) of a planet at distance r, t years after it was at angle a0. */
export const planetAngle = (r: number, a0: number, t: number) => (((a0 + (360 * t) / periodYears(r)) % 360) + 360) % 360;
/** How often two planets line up again, in years: 1 / (1/T1 − 1/T2). */
export const lineUpYears = (r1: number, r2: number) => 1 / (1 / periodYears(r1) - 1 / periodYears(r2));

VIZ.n3p1_phases = {
  ...STEP,
  title: 'The planets do not wait',
  eq: 'angle after t years = starting angle + 360° × t ÷ (r^1.5)',
  note: 'The outer four planets, distances squashed so all fit (angles are exact). They start lined up. Slide the years: Jupiter races ahead, Neptune barely moves. The spread is how far apart in angle they are. A chain of flybys needs a small spread.',
  h: 380,
  params: [{ k: 't', label: 'Years later', min: 0, max: 200, val: 0, step: 0.5 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const t = Number(P.t), outer = PLANETS.slice(1);
    c.resize(); c.bg(); c.view(-5.2, 5.2, -4.6, 4.6, true);
    c.dot(0, 0, 8, SUN);
    outer.forEach((p, i) => {
      const rr = 1.4 + i * 0.95, a = planetAngle(p.r, 0, t), q = circlePos(rr, a);
      const ring: [number, number][] = []; for (let k = 0; k <= 100; k++) ring.push([rr * Math.cos(k / 50 * Math.PI), rr * Math.sin(k / 50 * Math.PI)]);
      c.path(ring, 'rgba(200,210,225,.16)', 1);
      c.path([[0, 0], [q.x, q.y]], 'rgba(200,210,225,.18)', 1);
      c.dot(q.x, q.y, 7, p.col); c.txt(14, 14 + i * 20, `${p.name}: ${a.toFixed(0)}°`, p.col, 13, 'left');
    });
  },
  stats(_S: any, P: any) {
    const t = Number(P.t), angs = PLANETS.slice(1).map(p => planetAngle(p.r, 0, t));
    let best = 360; for (const a of angs) { const rel = angs.map(b => ((b - a) % 360 + 360) % 360); best = Math.min(best, Math.max(...rel)); }
    return [['Jupiter', `${angs[0].toFixed(1)}°`], ['Neptune', `${angs[3].toFixed(1)}°`], ['Spread of all four', `${best.toFixed(0)}°`]];
  },
};

/* ---------------------------------------------------------------- step 12: a fading trail */

VIZ.n3p1_trail = {
  ...STEP,
  title: 'A trail that fades',
  eq: 'keep the last N positions  ·  each frame: add the new one, drop the oldest  ·  older = fainter',
  note: 'The probe keeps a list of its last N positions. Each frame it adds where it is now and drops the oldest. Each point is drawn fainter the older it is. A longer list is a longer tail, and more to draw every frame.',
  h: 320, autoplay: true,
  params: [{ k: 'n', label: 'Points kept N', min: 10, max: 300, val: 120, step: 10 }],
  init() { return { s: [1, 0, 0, 0.75] as St, trail: [] as [number, number][] }; },
  step(S: any, dt: number, P: any) {
    for (let i = 0; i < 8; i++) S.s = rk4Orbit(S.s, Math.min(dt, 0.05) * 0.3);
    S.trail.push([S.s[0], S.s[1]]); while (S.trail.length > Number(P.n)) S.trail.shift();
  },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg(); c.view(-0.6, 1.15, -0.8, 0.8, true);
    c.dot(0, 0, 8, SUN);
    const n = S.trail.length;
    S.trail.forEach((p: [number, number], i: number) => c.dot(p[0], p[1], 2.5, `rgba(157,140,255,${((i + 1) / n).toFixed(3)})`));
    c.dot(S.s[0], S.s[1], 6, LESSON);
  },
  stats(S: any) { return [['Points in the list', String(S.trail.length)]]; },
};
