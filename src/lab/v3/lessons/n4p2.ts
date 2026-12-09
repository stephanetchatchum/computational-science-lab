/**
 * Interactive lesson pictures for project n4p2 (How Many Seconds Can You Buy?). Every widget name starts with 'n4p2_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; those functions are exported and tested
 * in tests/lessons_n4p2.test.ts.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, rad, LESSON, FORCE, UP, BACK, MUTED, arrow, rng, gaussian } from '../lessons01.js';

export type { VizCtx };
const RED = '#f85149', GOLD = '#e3b341', INK = '#e6edf3';
const deg = (r: number) => (r * 180) / Math.PI;

/* ---------------------------------------------------------------- the maths */

/** Straight-line distance from a hypocentre at depth h to a surface point d along the ground (Pythagoras). */
export function slant(d: number, h: number) { return Math.hypot(d, h); }
/** Time for a wave of speed v to cover distance d. */
export function travel(d: number, v: number) { return d / v; }
/** Seconds between the P and the S wave at distance d. */
export function psGap(d: number, vp: number, vs: number) { return d / vs - d / vp; }
/** Wavelength = speed ÷ frequency; points per wavelength = wavelength ÷ grid spacing. */
export function wavelength(c: number, f: number) { return c / f; }
export function pointsPerWavelength(c: number, f: number, dx: number) { return c / f / dx; }
/** The second difference: how far a point sits from the average of its two neighbours, scaled by dx². */
export function secondDiff(left: number, mid: number, right: number, dx = 1) { return (left - 2 * mid + right) / (dx * dx); }
/** The largest stable time step for the 3D second-order stencil: c dt / dx ≤ 1/√3. */
export function dtLimit3d(dx: number, c: number) { return dx / (c * Math.sqrt(3)); }
/** Memory for one 3D level of n³ numbers at 8 bytes each, in megabytes. */
export function levelMB(n: number) { return (n ** 3 * 8) / 1e6; }
/** Ricker wavelet with peak frequency f at time t (seconds from its centre). */
export function ricker(t: number, f: number) { const a = (Math.PI * f * t) ** 2; return (1 - 2 * a) * Math.exp(-a); }
/** Ricker spectrum at r = frequency ÷ peak frequency, as a fraction of its peak. */
export function rickerSpectrum(r: number) { return r * r * Math.exp(1 - r * r); }
/** One leapfrog step of the 1D wave equation with Courant number C = c dt / dx; ends held at zero. */
export function leapfrog1d(now: Float64Array, old: Float64Array, C: number) {
  const n = now.length, next = new Float64Array(n), c2 = C * C;
  for (let i = 1; i < n - 1; i++) next[i] = 2 * now[i] - old[i] + c2 * (now[i + 1] - 2 * now[i] + now[i - 1]);
  return next;
}
/** Speed error of the grid, as a fraction, for G points per wavelength and Courant number C (second order in space and time). */
export function phaseError(G: number, C: number) {
  const k = (2 * Math.PI) / G, cc = Math.max(C, 1e-9);
  return 1 - (2 / (cc * k)) * Math.asin(cc * Math.sin(k / 2));
}
/** A Ricker pulse, G points per wavelength, sent right on the grid for `waves` wavelengths of travel. Returns the grid answer and the exact one. */
export function runPulse(G: number, C: number, waves: number) {
  const lam = G, x0 = 3 * G, n = Math.round(x0 + waves * G + 3 * G), steps = Math.round((waves * G) / C);
  const shape = (xi: number) => { const a = (Math.PI * xi / lam) ** 2; return (1 - 2 * a) * Math.exp(-a); };
  let old = new Float64Array(n), now = new Float64Array(n);
  for (let i = 0; i < n; i++) { now[i] = shape(i - x0); old[i] = shape(i - x0 + C); }
  for (let s = 0; s < steps; s++) { const nx = leapfrog1d(now, old, C); old = now; now = nx; }
  const travelled = steps * C, exact = Array.from({ length: n }, (_, i) => shape(i - x0 - travelled));
  return { n, num: Array.from(now), exact, x0, travelled, lam };
}
/** Decibels of reduction: 10 × log10(incident energy ÷ reflected energy). */
export function dB(incident: number, reflected: number) { return 10 * Math.log10(incident / reflected); }
/** Sponge factor for cell k of a w-cell layer (k = 0 at its inner edge, w at the wall). */
export function spongeFactor(k: number, w: number, strength: number) { return w <= 0 ? 1 : Math.exp(-(((strength * k) / w) ** 2)); }
/**
 * A pulse runs right into a hard wall with a sponge of `width` cells in front of it.
 * Returns the energy (sum of squares) of the pulse going in, and of whatever comes back out of the sponge.
 */
export function spongeRun(width: number, strength: number) {
  const n = 220 + width, C = 0.5, G = 16, x0 = 60;
  const shape = (xi: number) => { const a = (Math.PI * xi / G) ** 2; return (1 - 2 * a) * Math.exp(-a); };
  let old = new Float64Array(n), now = new Float64Array(n);
  for (let i = 0; i < n; i++) { now[i] = shape(i - x0); old[i] = shape(i - x0 + C); }
  const inner = n - 1 - width;
  const damp = (u: Float64Array) => { for (let i = inner; i < n; i++) u[i] *= spongeFactor(i - inner, width, strength); };
  let Ein = 0; for (let i = 0; i < inner; i++) Ein += now[i] ** 2;
  // long enough to go in, come back and reach the left part of the grid
  const steps = Math.round((2 * (n - x0)) / C);
  for (let s = 0; s < steps; s++) { const nx = leapfrog1d(now, old, C); damp(nx); damp(now); old = now; now = nx; }
  let Eout = 0; for (let i = 0; i < inner; i++) Eout += now[i] ** 2;
  return { Ein, Eout, dB: dB(Ein, Math.max(Eout, 1e-30)) };
}
/** Snell's law: the angle (degrees) after crossing from speed v1 into speed v2, or null when it cannot cross. */
export function snellOut(th1: number, v1: number, v2: number) { const s = Math.sin(rad(th1)) * v2 / v1; return s > 1 ? null : deg(Math.asin(s)); }
export function criticalAngle(v1: number, v2: number) { return v2 <= v1 ? null : deg(Math.asin(v1 / v2)); }
/** A synthetic seismogram: background noise, then a wave arriving at sample `arrive`. */
export function makeTrace(n: number, arrive: number, noise: number, seed = 5) {
  const r = rng(seed), out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i - arrive, w = t < 0 ? 0 : Math.sin(t * 0.45) * Math.exp(-t / 70) * (1 - Math.exp(-t / 4));
    out.push(gaussian(r, noise) + w);
  }
  return out;
}
/** Short-term average over long-term average of |x|, ending at each sample. */
export function staLta(x: number[], nsta: number, nlta: number) {
  const a = x.map(Math.abs), out = new Array(x.length).fill(0);
  for (let i = nlta; i < x.length; i++) {
    let s = 0, l = 0; for (let k = i - nsta + 1; k <= i; k++) s += a[k]; for (let k = i - nlta + 1; k <= i; k++) l += a[k];
    out[i] = (s / nsta) / (l / nlta);
  }
  return out;
}
export function firstTrigger(ratio: number[], threshold: number) { return ratio.findIndex(r => r > threshold); }
type P3 = [number, number, number];
/** Predicted arrival at a station: origin time + distance ÷ speed. */
export function arrival(src: P3, st: P3, t0: number, v: number) { return t0 + Math.hypot(src[0] - st[0], src[1] - st[1], src[2] - st[2]) / v; }
/** For a trial source, the best origin time is the average of (observed − travel time); returns it with the residuals and their sum of squares. */
export function fitOrigin(src: P3, stations: P3[], obs: number[], v: number) {
  const tr = stations.map(s => arrival(src, s, 0, v)), t0 = obs.reduce((a, o, i) => a + o - tr[i], 0) / obs.length;
  const res = obs.map((o, i) => o - (t0 + tr[i]));
  return { t0, res, misfit: res.reduce((a, r) => a + r * r, 0) };
}
/** How fast the arrival time changes as the source moves 1 unit in x: (x − xi) / (v d). */
export function dtdx(src: P3, st: P3, v: number, axis = 0) { return (src[axis] - st[axis]) / (v * Math.hypot(src[0] - st[0], src[1] - st[1], src[2] - st[2])); }
/** Alert time after the quake: P wave reaches the deciding station, plus processing. */
export function alertTime(dStation: number, depth: number, vp: number, processing: number) { return slant(dStation, depth) / vp + processing; }
/** Warning a city gets: S arrival minus alert time (negative means it is in the blind zone). */
export function warningAt(dCity: number, depth: number, vs: number, alert: number) { return slant(dCity, depth) / vs - alert; }
/** Radius of the blind zone on the surface. */
export function blindRadius(alert: number, depth: number, vs: number) { const r = vs * alert; return r <= depth ? 0 : Math.sqrt(r * r - depth * depth); }

/* ---------------------------------------------------------------- small drawing helpers */
function axes(c: VizCtx, x0: number, x1: number, y0: number, y1: number, xl: string, yl: string) {
  c.path([[x0, y0], [x1, y0]], MUTED, 1.2); c.path([[x0, y0], [x0, y1]], MUTED, 1.2);
  c.txt(c.X(x1), c.Y(y0) + 18, xl, MUTED, 11, 'right'); c.txt(c.X(x0) + 6, c.Y(y1) - 4, yl, MUTED, 11, 'left');
}

/* ================================================================ step 1 */

VIZ.n4p2_hypo = {
  ...STEP,
  title: 'Where the rock breaks, and how far it is to a station',
  eq: 'distance to a station = √(along the ground² + depth²)',
  note: 'A slice through the ground. The yellow star is where the rock breaks, deep down: the hypocentre. Straight above it on the surface is the epicentre. Move the station and the depth: the wave travels the slanted line, which is always longer than the distance along the ground.',
  h: 320,
  params: [
    { k: 'd', label: 'Station, along the ground', min: 0, max: 80, val: 30, step: 1, unit: ' km' },
    { k: 'h', label: 'Depth', min: 2, max: 40, val: 40, step: 1, unit: ' km' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const d = Number(P.d), h = Number(P.h);
    c.resize(); c.bg(); c.view(-15, 95, -50, 14, false);
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(160,120,80,.16)'; ctx.fillRect(c.X(-15), c.Y(0), c.X(95) - c.X(-15), c.Y(-50) - c.Y(0)); ctx.restore();
    c.path([[-15, 0], [95, 0]], MUTED, 2);
    c.path([[0, -h], [d, 0]], LESSON, 3);
    c.path([[0, -h], [0, 0]], 'rgba(227,179,65,.5)', 1.5); c.path([[0, 0.3], [d, 0.3]], UP, 2.5);
    c.dot(0, -h, 8, GOLD); c.txt(c.X(0) + 12, c.Y(-h) - 6, 'hypocentre', GOLD, 12, 'left');
    c.dot(0, 0, 4, GOLD); c.txt(c.X(0), c.Y(0) - 34, 'epicentre', GOLD, 12, 'center');
    c.ctx.fillStyle = BACK; const sx = c.X(d), sy = c.Y(0); ctx.beginPath(); ctx.moveTo(sx, sy - 14); ctx.lineTo(sx - 8, sy); ctx.lineTo(sx + 8, sy); ctx.closePath(); ctx.fill();
    c.txt(sx, sy - 34, 'station', BACK, 12, 'center');
    if (d > 8) c.txt(c.X(d / 2), c.Y(0) + 6, `${d} km`, UP, 12, 'center');
    c.txt(c.X(-2), c.Y(-h / 2) - 7, `${h} km`, GOLD, 12, 'right');
    c.txt(c.X(d / 2) + 14, c.Y(-h / 2) + 4, `${slant(d, h).toFixed(1)} km`, LESSON, 13, 'left');
  },
  stats(_S: any, P: any) {
    const d = Number(P.d), h = Number(P.h);
    return [['Along the ground', `${d} km`], ['Slanted distance', `√(${d}² + ${h}²) = ${slant(d, h).toFixed(1)} km`]];
  },
};

VIZ.n4p2_race = {
  ...STEP,
  title: 'The fast wave and the damaging wave race outwards',
  eq: 'arrival time = distance ÷ speed  ·  P: 6 km/s  ·  S: 3.5 km/s',
  note: 'Both waves leave the quake at the same moment. The blue P wave is faster and gentle. The red S wave is slower and does the damage. Move the city further away and watch the gap between the two arrivals grow. Time runs four times faster than real.',
  h: 260, autoplay: true, resetOnParam: true,
  params: [{ k: 'd', label: 'City distance', min: 10, max: 150, val: 60, step: 5, unit: ' km' }],
  init() { return { t: 0 }; },
  step(S: any, dt: number, P: any) { S.t += Math.min(dt, 0.05) * 4; if (S.t > Number(P.d) / 3.5 + 4) S.t = 0; },
  draw(c: VizCtx, S: any, P: any) {
    const d = Number(P.d), t = S.t, rp = Math.min(6 * t, 160), rs = Math.min(3.5 * t, 160);
    c.resize(); c.bg(); c.view(-8, 165, -6, 10, false);
    c.path([[0, 0], [160, 0]], MUTED, 2);
    for (let k = 0; k <= 150; k += 30) c.txt(c.X(k), c.Y(0) + 8, `${k} km`, MUTED, 11, 'center');
    c.path([[rp, -1.5], [rp, 4]], BACK, 3); c.txt(c.X(rp), c.Y(4) - 18, 'P', BACK, 13, 'center');
    c.path([[rs, -1.5], [rs, 4]], RED, 4); c.txt(c.X(rs), c.Y(4) - 18, 'S', RED, 13, 'center');
    c.dot(0, 0, 7, GOLD);
    const col = rs >= d ? RED : rp >= d ? FORCE : LESSON; c.dot(d, 0, 8, col); c.txt(c.X(d), c.Y(-2.2), 'city', col, 12, 'center');
    c.txt(c.X(80), c.Y(9), `clock ${t.toFixed(1)} s`, INK, 14, 'center');
  },
  stats(_S: any, P: any) {
    const d = Number(P.d);
    return [['P arrives', `${d} ÷ 6 = ${travel(d, 6).toFixed(1)} s`], ['S arrives', `${d} ÷ 3.5 = ${travel(d, 3.5).toFixed(1)} s`], ['Gap', `${psGap(d, 6, 3.5).toFixed(1)} s`]];
  },
};

/* ================================================================ step 2 */

VIZ.n4p2_ppw = {
  ...STEP,
  title: 'How many grid points does one wave get?',
  eq: 'points per wavelength = wavelength ÷ grid spacing',
  note: 'The faint curve is a smooth wave. The computer only knows its value at the dots, one per grid point, joined by straight lines. With 3 or 4 points per wavelength the joined-up shape is a poor copy. By 16 it is hard to tell them apart.',
  h: 280,
  params: [{ k: 'G', label: 'Points per wavelength', min: 3, max: 32, val: 8, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const G = Number(P.G);
    c.resize(); c.bg(); c.view(-0.1, 3.1, -1.6, 1.5, false);
    c.path([[0, 0], [3, 0]], MUTED, 1);
    const fine: [number, number][] = []; for (let x = 0; x <= 3; x += 0.005) fine.push([x, Math.sin(2 * Math.PI * x + 0.3)]);
    c.path(fine, 'rgba(230,237,243,.35)', 2);
    const pts: [number, number][] = []; for (let i = 0; i <= 3 * G; i++) { const x = i / G; pts.push([x, Math.sin(2 * Math.PI * x + 0.3)]); }
    c.path(pts, LESSON, 2.5); for (const p of pts) c.dot(p[0], p[1], 3.5, FORCE);
    arrow(c, 1, -1.35, 2, -1.35, GOLD, undefined, 2); arrow(c, 2, -1.35, 1, -1.35, GOLD, undefined, 2);
    c.txt(c.X(1.5), c.Y(-1.35) - 22, 'one wavelength', GOLD, 12, 'center');
  },
  stats(_S: any, P: any) { const G = Number(P.G); return [['Points per wavelength', `${G}`], ['Grid spacing', `wavelength ÷ ${G}`]]; },
};

/* ================================================================ step 3 */

VIZ.n4p2_string = {
  ...STEP,
  title: 'A bump splits into two waves',
  eq: 'new = 2 × now − old + C² × (left − 2 × now + right)  ·  C = c dt ÷ dx',
  note: 'One bump, held still and let go. The rule above, applied at every point, splits it into two halves that run apart at the wave speed. C is the Courant number: how many grid cells the wave crosses in one step. In 1D keep it at 1 or below. Push it past 1 and the answer explodes into a zig-zag.',
  h: 280, autoplay: true, resetOnParam: true,
  params: [{ k: 'C', label: 'Courant number C', min: 0.3, max: 1.1, val: 0.8, step: 0.05 }],
  init() {
    const n = 200, now = new Float64Array(n); for (let i = 0; i < n; i++) now[i] = Math.exp(-(((i - 100) / 6) ** 2));
    return { now, old: Float64Array.from(now), k: 0, acc: 0 };
  },
  step(S: any, dt: number, P: any) {
    S.acc += Math.min(dt, 0.05);
    while (S.acc > 0.03) { S.acc -= 0.03; const nx = leapfrog1d(S.now, S.old, Number(P.C)); S.old = S.now; S.now = nx; S.k++; }
    let mx = 0; for (const v of S.now) mx = Math.max(mx, Math.abs(v));
    if (S.k > 260 || mx > 1e6) Object.assign(S, VIZ.n4p2_string.init(P, null as any));
    S.mx = mx;
  },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg(); c.view(-5, 205, -1.3, 1.3, false);
    c.path([[0, 0], [199, 0]], MUTED, 1);
    const pts: [number, number][] = Array.from(S.now as Float64Array, (v, i) => [i, Math.max(-1.25, Math.min(1.25, v))] as [number, number]);
    c.path(pts, (S.mx ?? 1) > 1.5 ? RED : LESSON, 2.5);
    c.txt(c.X(2), c.Y(1.25), `step ${S.k}`, MUTED, 12, 'left');
    if ((S.mx ?? 1) > 1.5) c.txt(c.X(198), c.Y(1.25), 'unstable: growing', RED, 13, 'right');
  },
  stats(S: any, P: any) { return [['Courant number', Number(P.C).toFixed(2)], ['Biggest value now', (S.mx ?? 1) > 1e5 ? 'huge' : (S.mx ?? 1).toFixed(2)]]; },
};

VIZ.n4p2_ricker = {
  ...STEP,
  title: 'A Ricker wavelet: one clean kick',
  eq: 'r(t) = (1 − 2π²f²t²) × exp(−π²f²t²)  ·  f = peak frequency',
  note: 'Top: the source over time, one sharp up-kick with a dip either side. Raise the peak frequency and the kick gets shorter. Bottom: how much of each frequency it contains. Almost nothing is left above 2.5 times the peak frequency (marked), so that is the highest frequency your grid has to carry.',
  h: 360,
  params: [{ k: 'f', label: 'Peak frequency f', min: 1, max: 10, val: 4, step: 0.5, unit: ' Hz' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const f = Number(P.f), split = c.H * 0.5;
    c.resize(); c.bg();
    const o = c.pads(null, null, null, c.H - split + 10);
    c.view(-0.6, 0.6, -0.6, 1.15, false);
    c.path([[-0.6, 0], [0.6, 0]], MUTED, 1);
    const w: [number, number][] = []; for (let t = -0.6; t <= 0.6; t += 0.002) w.push([t, ricker(t, f)]); c.path(w, LESSON, 2.5);
    for (const t of [-0.4, 0, 0.4]) c.txt(c.X(t), c.Y(0) + 6, `${t} s`, MUTED, 11, 'center');
    c.txt(c.X(-0.58), c.Y(1.1), 'the source over time', MUTED, 11, 'left');
    c.unpad(o);
    const o2 = c.pads(null, null, split + 16, null);
    c.view(-1, 32, -0.15, 1.2, false);
    c.path([[0, 0], [30, 0]], MUTED, 1);
    const s: [number, number][] = []; for (let x = 0; x <= 30; x += 0.05) s.push([x, rickerSpectrum(x / f)]); c.path(s, FORCE, 2.5);
    for (const x of [0, 10, 20, 30]) c.txt(c.X(x), c.Y(0) + 6, `${x} Hz`, MUTED, 11, 'center');
    if (2.5 * f <= 30) { c.path([[2.5 * f, 0], [2.5 * f, 1]], GOLD, 1.5); c.txt(c.X(2.5 * f) + 6, c.Y(1), `2.5 × f = ${(2.5 * f).toFixed(1)} Hz`, GOLD, 12, 'left'); }
    c.txt(c.X(29.5), c.Y(1.15), 'how much of each frequency', MUTED, 11, 'right');
    c.unpad(o2);
  },
  stats(_S: any, P: any) {
    const f = Number(P.f);
    return [['Peak frequency', `${f} Hz`], ['Highest that matters', `about ${(2.5 * f).toFixed(1)} Hz`], ['Left at 2.5 × f', `${(rickerSpectrum(2.5) * 100).toFixed(1)}% of the peak`]];
  },
};

/* ================================================================ step 4 */

const pulseCache: Record<string, ReturnType<typeof runPulse>> = {};
function pulse(G: number) { const k = String(G); return (pulseCache[k] ??= runPulse(G, 0.5, 12)); }

VIZ.n4p2_dispersion = {
  ...STEP,
  title: 'A coarse grid makes the wave late and wobbly',
  eq: 'same pulse, same distance (12 wavelengths)  ·  white: exact  ·  purple: the grid\'s answer',
  note: 'Both pulses started in the same place and travelled for the same time. The white one is where the true wave is. The purple one is what the grid computed. With few points per wavelength it lags behind and drags a tail of ripples: the short waves inside it travel too slowly. Add points and the two pulses merge.',
  h: 300,
  params: [{ k: 'G', label: 'Points per wavelength', min: 4, max: 24, val: 8, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const G = Number(P.G), r = pulse(G), cx = r.x0 + r.travelled;
    c.resize(); c.bg(); c.view(-3.2, 1.6, -1.05, 1.25, false);
    c.path([[-3.2, 0], [1.6, 0]], MUTED, 1);
    const xs = (i: number) => (i - cx) / r.lam;
    const ex: [number, number][] = []; for (let x = -3.2; x <= 1.6; x += 0.01) { const a = (Math.PI * x) ** 2; ex.push([x, (1 - 2 * a) * Math.exp(-a)]); }
    c.path(ex, 'rgba(230,237,243,.75)', 2);
    c.path(r.num.map((v, i) => [xs(i), v] as [number, number]).filter(p => p[0] > -3.2 && p[0] < 1.6), LESSON, 2.5);
    for (const x of [-3, -2, -1, 0, 1]) c.txt(c.X(x), c.Y(-0.85), `${x}`, MUTED, 11, 'center');
    c.txt(c.X(1.55), c.Y(-0.85) + 16, 'wavelengths from where the true pulse is', MUTED, 11, 'right');
    c.txt(c.X(0.15), c.Y(1.05), 'exact', INK, 12, 'left');
  },
  stats(_S: any, P: any) { const G = Number(P.G); return [['Points per wavelength', `${G}`], ['Speed error (formula)', `${(phaseError(G, 0.5) * 100).toFixed(2)}% slow`]]; },
};

VIZ.n4p2_disperr = {
  ...STEP,
  title: 'Speed error against points per wavelength',
  eq: 'error = 1 − (2 ÷ (C k)) × sin⁻¹(C × sin(k ÷ 2))  ·  k = 2π ÷ points per wavelength',
  note: 'Both axes are logarithmic: each step along an axis is ten times more. The dots are 4, 8, 16 and 32 points per wavelength, the four you will measure. They fall on a straight line of slope −2: double the points and the error drops by four. That is what second order means.',
  h: 320,
  params: [{ k: 'C', label: 'Courant number C', min: 0.1, max: 0.57, val: 0.5, step: 0.01 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const C = Number(P.C), L = Math.log10;
    c.resize(); c.bg(); c.view(L(3) - 0.05, L(40) + 0.05, -3.4, 1.9, false);
    axes(c, L(3), L(40), -3.2, 1.6, 'points per wavelength', 'speed error, %');
    for (const g of [4, 8, 16, 32]) c.txt(c.X(L(g)), c.Y(-3.2) + 6, `${g}`, MUTED, 11, 'center');
    for (const e of [0.01, 0.1, 1, 10]) { c.path([[L(3), L(e)], [L(40), L(e)]], 'rgba(200,210,225,.10)', 1); c.txt(c.X(L(3)) - 6, c.Y(L(e)) - 7, `${e}`, MUTED, 11, 'right'); }
    const pts: [number, number][] = []; for (let g = 3; g <= 40; g *= 1.03) pts.push([L(g), L(phaseError(g, C) * 100)]); c.path(pts, LESSON, 2.5);
    for (const g of [4, 8, 16, 32]) { const e = phaseError(g, C) * 100; c.dot(L(g), L(e), 5, FORCE); c.txt(c.X(L(g)) + 8, c.Y(L(e)) - 18, `${e.toFixed(2)}%`, FORCE, 12, 'left'); }
  },
  stats(_S: any, P: any) {
    const C = Number(P.C), e8 = phaseError(8, C), e16 = phaseError(16, C);
    return [['8 points', `${(e8 * 100).toFixed(2)}%`], ['16 points', `${(e16 * 100).toFixed(2)}%`], ['Ratio', (e8 / e16).toFixed(2)]];
  },
};

/* ================================================================ step 5 */

VIZ.n4p2_sponge = {
  ...STEP,
  title: 'A wall that echoes, or a sponge that swallows',
  eq: 'inside the sponge, every step:  u = u × factor  ·  the factor falls smoothly from 1 to small',
  note: 'A pulse runs right into the edge of the grid. With no sponge (strength 0) the edge is a mirror and the whole pulse comes back. Turn the sponge on: the shaded cells shrink the wave a little every step, so almost nothing returns. Too gentle and the wave reaches the wall and comes back; too strong and the sudden change itself reflects. Wider sponges do better.',
  h: 280, autoplay: true, resetOnParam: true,
  params: [
    { k: 'w', label: 'Sponge width', min: 0, max: 60, val: 30, step: 5, unit: ' cells' },
    { k: 's', label: 'Sponge strength', min: 0, max: 1.5, val: 0.3, step: 0.05 },
  ],
  init(P: any) {
    const w = Number(P?.w ?? 30), n = 220 + w, x0 = 60, G = 16, C = 0.5;
    const shape = (xi: number) => { const a = (Math.PI * xi / G) ** 2; return (1 - 2 * a) * Math.exp(-a); };
    const now = new Float64Array(n), old = new Float64Array(n);
    for (let i = 0; i < n; i++) { now[i] = shape(i - x0); old[i] = shape(i - x0 + C); }
    return { now, old, n, k: 0, acc: 0 };
  },
  step(S: any, dt: number, P: any) {
    const w = Number(P.w), s = Number(P.s), inner = S.n - 1 - w;
    S.acc += Math.min(dt, 0.05);
    while (S.acc > 0.008) {
      S.acc -= 0.008;
      const nx = leapfrog1d(S.now, S.old, 0.5);
      for (const u of [nx, S.now]) for (let i = inner; i < S.n; i++) u[i] *= spongeFactor(i - inner, w, s);
      S.old = S.now; S.now = nx; S.k++;
    }
    if (S.k > (2 * (S.n - 60)) / 0.5 + 60) Object.assign(S, VIZ.n4p2_sponge.init(P, null as any));
  },
  draw(c: VizCtx, S: any, P: any) {
    const w = Number(P.w), inner = S.n - 1 - w;
    c.resize(); c.bg(); c.view(-5, S.n + 5, -1.2, 1.3, false);
    if (w > 0 && Number(P.s) > 0) { const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(63,185,80,.15)'; ctx.fillRect(c.X(inner), c.Y(1.2), c.X(S.n - 1) - c.X(inner), c.Y(-1.1) - c.Y(1.2)); ctx.restore(); c.txt(c.X(inner) + 4, c.Y(1.2), 'sponge', UP, 12, 'left'); }
    c.path([[S.n - 1, -1.1], [S.n - 1, 1.1]], INK, 3);
    c.path([[0, 0], [S.n - 1, 0]], MUTED, 1);
    c.path(Array.from(S.now as Float64Array, (v, i) => [i, v] as [number, number]), LESSON, 2.5);
    c.txt(c.X(0), c.Y(1.2), 'the grid', MUTED, 12, 'left');
  },
  stats(_S: any, P: any) {
    const r = spongeRun(Number(P.w), Number(P.s));
    return [['Energy that comes back', `${(r.Eout / r.Ein * 100).toFixed(r.Eout / r.Ein < 0.001 ? 4 : 2)}%`], ['Reduction', `${r.dB.toFixed(1)} dB`], ['Target', '30 dB or more']];
  },
};

/* ================================================================ step 6 */

VIZ.n4p2_snell = {
  ...STEP,
  title: 'A wave bends where the rock changes',
  eq: 'sin θ₁ ÷ v₁ = sin θ₂ ÷ v₂  ·  angles measured from the dashed line',
  note: 'A wave goes down through slow rock into faster rock. Part of it bounces back (the faint line) and part crosses, bending away from the dashed line because it speeds up. Tilt it more and more: past the critical angle nothing crosses at all.',
  h: 340,
  params: [
    { k: 'th', label: 'Angle in θ₁', min: 0, max: 85, val: 30, step: 1, unit: '°' },
    { k: 'v1', label: 'Upper speed v₁', min: 4, max: 8, val: 5.8, step: 0.1, unit: ' km/s' },
    { k: 'v2', label: 'Lower speed v₂', min: 4, max: 9, val: 6.5, step: 0.1, unit: ' km/s' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const th = Number(P.th), v1 = Number(P.v1), v2 = Number(P.v2), out = snellOut(th, v1, v2);
    c.resize(); c.bg(); c.view(-10, 10, -6, 6, true);
    const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(160,120,80,.12)'; ctx.fillRect(c.X(-10), c.Y(6), c.X(10) - c.X(-10), c.Y(0) - c.Y(6));
    ctx.fillStyle = 'rgba(160,120,80,.26)'; ctx.fillRect(c.X(-10), c.Y(0), c.X(10) - c.X(-10), c.Y(-6) - c.Y(0)); ctx.restore();
    c.path([[-10, 0], [10, 0]], MUTED, 2);
    ctx.save(); ctx.setLineDash([5, 5]); c.path([[0, 5.5], [0, -5.5]], 'rgba(230,237,243,.45)', 1.2); ctx.restore();
    c.txt(c.X(-9.6), c.Y(5.6), `v₁ = ${v1} km/s`, INK, 12, 'left'); c.txt(c.X(-9.6), c.Y(-4.6), `v₂ = ${v2} km/s`, INK, 12, 'left');
    const a = rad(th), L = 5.5;
    arrow(c, -L * Math.sin(a), L * Math.cos(a), 0, 0, LESSON, undefined, 3);
    c.path([[0, 0], [L * Math.sin(a), L * Math.cos(a)]], out === null ? FORCE : 'rgba(240,136,62,.4)', out === null ? 3 : 1.5);
    if (out !== null) { const b = rad(out); arrow(c, 0, 0, L * Math.sin(b), -L * Math.cos(b), UP, undefined, 3); c.txt(c.X(L * Math.sin(b) * 0.55) + 12, c.Y(-L * Math.cos(b) * 0.55), `θ₂ = ${out.toFixed(1)}°`, UP, 13, 'left'); }
    else c.txt(c.X(3), c.Y(-2.5), 'nothing crosses', RED, 13, 'center');
    c.txt(c.X(-L * Math.sin(a) * 0.5) - 12, c.Y(L * Math.cos(a) * 0.5), `θ₁ = ${th}°`, LESSON, 13, 'right');
  },
  stats(_S: any, P: any) {
    const th = Number(P.th), v1 = Number(P.v1), v2 = Number(P.v2), out = snellOut(th, v1, v2), cr = criticalAngle(v1, v2);
    return [['sin θ₂ = sin θ₁ × v₂ ÷ v₁', `${(Math.sin(rad(th)) * v2 / v1).toFixed(3)}`], ['θ₂', out === null ? 'none: all reflected' : `${out.toFixed(1)}°`], ['Critical angle', cr === null ? 'none (v₂ ≤ v₁)' : `${cr.toFixed(1)}°`]];
  },
};

const TRACE = makeTrace(600, 300, 0.08);
VIZ.n4p2_stalta = {
  ...STEP,
  title: 'Spotting the arrival: short average over long average',
  eq: 'ratio = (average of |signal| over the last few samples) ÷ (average over many more)  ·  trigger when ratio > threshold',
  note: 'Top: a seismogram, background noise then a wave arriving at sample 300 (dashed). Bottom: the STA/LTA ratio. In the quiet part it sits near 1. When the wave arrives the short average jumps before the long one catches up, so the ratio spikes. The orange line is the first sample above your threshold: the pick. Set the threshold too low and noise triggers it early.',
  h: 380,
  params: [
    { k: 'thr', label: 'Threshold', min: 1.2, max: 8, val: 4, step: 0.1 },
    { k: 'sta', label: 'Short window', min: 3, max: 40, val: 10, step: 1, unit: ' samples' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const thr = Number(P.thr), nsta = Number(P.sta), ratio = staLta(TRACE, nsta, 100), pick = firstTrigger(ratio, thr), split = c.H * 0.5;
    c.resize(); c.bg();
    const o = c.pads(null, null, null, c.H - split + 6);
    c.view(0, 600, -1.2, 1.2, false);
    c.path(TRACE.map((v, i) => [i, v] as [number, number]), LESSON, 1.4);
    c.ctx.save(); c.ctx.setLineDash([4, 4]); c.path([[300, -1.2], [300, 1.2]], 'rgba(230,237,243,.5)', 1.2); c.ctx.restore();
    if (pick > 0) c.path([[pick, -1.2], [pick, 1.2]], FORCE, 2);
    c.txt(c.X(4), c.Y(1.2), 'seismogram', MUTED, 11, 'left');
    c.unpad(o);
    const o2 = c.pads(null, null, split + 10, null);
    const top = Math.max(10, thr + 1);
    c.view(0, 600, -0.3, top, false);
    c.path([[0, 0], [600, 0]], MUTED, 1);
    c.path(ratio.map((v, i) => [i, Math.min(v, top)] as [number, number]).slice(100), UP, 2);
    c.path([[0, thr], [600, thr]], GOLD, 1.5); c.txt(c.X(4), c.Y(thr) - 18, `threshold ${thr}`, GOLD, 12, 'left');
    if (pick > 0) c.path([[pick, 0], [pick, top]], FORCE, 2);
    for (const s of [0, 200, 400, 600]) c.txt(c.X(s), c.Y(0) + 6, `${s}`, MUTED, 11, 'center');
    c.txt(c.X(596), c.Y(top) , 'STA/LTA', MUTED, 11, 'right');
    c.unpad(o2);
  },
  stats(_S: any, P: any) {
    const pick = firstTrigger(staLta(TRACE, Number(P.sta), 100), Number(P.thr));
    return [['Pick', pick < 0 ? 'never triggered' : `sample ${pick}`], ['True arrival', 'sample 300'], ['Error', pick < 0 ? '–' : `${pick - 300} samples`]];
  },
};

/* ================================================================ step 7 */

export const LOC_STATIONS: P3[] = [[-30, -20, 0], [25, -28, 0], [32, 18, 0], [-22, 30, 0], [5, 5, 0], [-40, 5, 0]];
export const LOC_TRUE: P3 = [8, -6, 10];
export const LOC_OBS = LOC_STATIONS.map(s => arrival(LOC_TRUE, s, 2, 6));

VIZ.n4p2_locate = {
  ...STEP,
  title: 'Hunting for the smallest misfit',
  eq: 'residual = observed − predicted  ·  misfit = sum of residual²  ·  best start time = average of (observed − travel time)',
  note: 'Seen from above. Triangles are stations, each with its observed arrival time. Move your guess for the epicentre (depth is fixed at 10 km here). For each guess the best start time is worked out for you, and the bars at each station show its residual: blue if the wave came later than your guess predicts, red if earlier. Brighter purple means a smaller misfit. Find the brightest spot.',
  h: 400,
  params: [
    { k: 'x', label: 'Guess x', min: -40, max: 40, val: -20, step: 1, unit: ' km' },
    { k: 'y', label: 'Guess y', min: -40, max: 40, val: 20, step: 1, unit: ' km' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const gx = Number(P.x), gy = Number(P.y);
    c.resize(); c.bg(); c.view(-48, 48, -46, 46, true);
    const ctx = c.ctx, step = 4;
    for (let x = -46; x < 46; x += step) for (let y = -44; y < 44; y += step) {
      const m = fitOrigin([x + step / 2, y + step / 2, 10], LOC_STATIONS, LOC_OBS, 6).misfit, k = Math.min(1, Math.log10(1 + m * 10) / 3);
      ctx.fillStyle = `rgba(157,140,255,${(0.55 * (1 - k)).toFixed(3)})`; ctx.fillRect(c.X(x), c.Y(y + step), c.X(x + step) - c.X(x) + 0.5, c.Y(y) - c.Y(y + step) + 0.5);
    }
    const f = fitOrigin([gx, gy, 10], LOC_STATIONS, LOC_OBS, 6);
    LOC_STATIONS.forEach((s, i) => {
      const sx = c.X(s[0]), sy = c.Y(s[1]); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(sx, sy - 8); ctx.lineTo(sx - 7, sy + 5); ctx.lineTo(sx + 7, sy + 5); ctx.closePath(); ctx.fill();
      const r = f.res[i], hgt = Math.max(-40, Math.min(40, r * 30));
      ctx.fillStyle = r > 0 ? BACK : RED; ctx.fillRect(sx + 10, sy - Math.max(hgt, 0), 6, Math.abs(hgt));
      c.txt(sx - 10, sy + 8, `${LOC_OBS[i].toFixed(2)} s`, MUTED, 11, 'right');
    });
    c.dot(gx, gy, 7, FORCE); c.txt(c.X(gx) + 10, c.Y(gy) - 22, 'your guess', FORCE, 12, 'left');
  },
  stats(_S: any, P: any) {
    const f = fitOrigin([Number(P.x), Number(P.y), 10], LOC_STATIONS, LOC_OBS, 6);
    return [['Best start time for this guess', `${f.t0.toFixed(2)} s`], ['Misfit (sum of residual²)', f.misfit.toFixed(3)]];
  },
};

export const DEPTH_DS = [30, 40, 50, 60];
/** Fit a trial depth to arrivals from a true depth, stations at epicentral distances ds (km), speed v; returns the best start time and the RMS residual. */
export function depthFit(ds: number[], ztrue: number, ztry: number, v = 6) {
  const st: P3[] = ds.map(d => [d, 0, 0]), obs = st.map(s => arrival([0, 0, ztrue], s, 0, v)), f = fitOrigin([0, 0, ztry], st, obs, v);
  return { t0: f.t0, res: f.res, rms: Math.sqrt(f.misfit / ds.length) };
}

VIZ.n4p2_depth = {
  ...STEP,
  title: 'Deeper and earlier looks almost the same',
  eq: 'arrival = start time + √(distance² + depth²) ÷ 6 km/s',
  note: 'White dots: arrival times at four stations, from a quake 10 km deep. Purple: what a trial depth predicts, with its best start time. Make it deeper: it starts earlier to compensate, and the curve still passes almost through every dot. Turn on a station right above the quake and the trade-off breaks.',
  h: 320,
  params: [
    { k: 'z', label: 'Trial depth', min: 2, max: 25, val: 14, step: 1, unit: ' km' },
    { k: 'near', label: 'Station above the quake (0 no, 1 yes)', min: 0, max: 1, val: 0, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const z = Number(P.z), ds = Number(P.near) ? [3, ...DEPTH_DS] : DEPTH_DS, f = depthFit(ds, 10, z);
    c.resize(); c.bg(); c.view(-6, 68, -1.5, 12.5, false);
    axes(c, 0, 66, 0, 12, 'distance along the ground, km', 'arrival time, s');
    for (const d of [0, 20, 40, 60]) c.txt(c.X(d), c.Y(0) + 6, `${d}`, MUTED, 11, 'center');
    for (const t of [4, 8, 12]) c.txt(c.X(0) - 6, c.Y(t) - 7, `${t}`, MUTED, 11, 'right');
    const tr = (d: number, zz: number, t0: number) => t0 + Math.hypot(d, zz) / 6;
    const cur: [number, number][] = []; for (let d = 0; d <= 66; d += 0.5) cur.push([d, tr(d, z, f.t0)]); c.path(cur, LESSON, 2.5);
    ds.forEach(d => c.dot(d, tr(d, 10, 0), 6, INK));
  },
  stats(_S: any, P: any) {
    const z = Number(P.z), ds = Number(P.near) ? [3, ...DEPTH_DS] : DEPTH_DS, f = depthFit(ds, 10, z);
    return [['Best start time', `${f.t0.toFixed(2)} s`], ['Typical residual (RMS)', `${f.rms.toFixed(3)} s`], ['Pick error', 'about 0.05 s']];
  },
};

/* ================================================================ step 8 */

VIZ.n4p2_timeline = {
  ...STEP,
  title: 'Warning time, and the blind zone',
  eq: 'warning = S arrival − alert time  ·  alert = P reaches the 4th station + processing',
  note: 'Time goes up, distance from the epicentre goes right. Blue is when the P wave arrives, red when the damaging S wave arrives. The gold line is when your alert goes out. Wherever red is above gold, there is warning: the green gap. Where red is below gold, the shaking comes first: that is the blind zone, shaded.',
  h: 340,
  params: [
    { k: 'd4', label: '4th station distance', min: 5, max: 50, val: 20, step: 1, unit: ' km' },
    { k: 'proc', label: 'Processing time', min: 0, max: 8, val: 2, step: 0.5, unit: ' s' },
    { k: 'h', label: 'Depth', min: 5, max: 40, val: 10, step: 1, unit: ' km' },
    { k: 'city', label: 'City distance', min: 0, max: 150, val: 100, step: 5, unit: ' km' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const d4 = Number(P.d4), proc = Number(P.proc), h = Number(P.h), city = Number(P.city), T = alertTime(d4, h, 6, proc), br = blindRadius(T, h, 3.5);
    c.resize(); c.bg(); c.view(-14, 160, -5, 50, false);
    if (br > 0) { const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(248,81,73,.13)'; ctx.fillRect(c.X(0), c.Y(48), c.X(Math.min(br, 155)) - c.X(0), c.Y(0) - c.Y(48)); ctx.restore(); c.txt(c.X(Math.min(br, 155)) + 6, c.Y(36), 'blind zone', RED, 12, 'left'); }
    axes(c, 0, 155, 0, 48, 'distance from the epicentre, km', 'seconds after the quake');
    for (const d of [0, 50, 100, 150]) c.txt(c.X(d), c.Y(0) + 6, `${d}`, MUTED, 11, 'center');
    for (const t of [10, 20, 30, 40]) c.txt(c.X(0) - 6, c.Y(t) - 7, `${t}`, MUTED, 11, 'right');
    const curve = (v: number) => { const p: [number, number][] = []; for (let d = 0; d <= 155; d += 1) p.push([d, Math.min(48, slant(d, h) / v)]); return p; };
    c.path(curve(6), BACK, 2); c.path(curve(3.5), RED, 2.5); c.path([[0, T], [155, T]], GOLD, 2);
    c.txt(c.X(150), c.Y(Math.min(48, slant(150, h) / 6)) - 20, 'P', BACK, 13, 'center');
    c.txt(c.X(132) - 8, c.Y(Math.min(48, slant(132, h) / 3.5)) - 8, 'S', RED, 13, 'right');
    c.txt(c.X(154), c.Y(T) + 4, 'alert', GOLD, 12, 'right');
    const ts = slant(city, h) / 3.5;
    if (ts <= 48) { c.path([[city, T], [city, ts]], ts > T ? UP : RED, 4); c.dot(city, ts, 5, RED); }
    c.dot(city, 0, 6, LESSON); c.txt(c.X(city) - 10, c.Y(0) - 20, 'city', LESSON, 12, 'right');
  },
  stats(_S: any, P: any) {
    const d4 = Number(P.d4), proc = Number(P.proc), h = Number(P.h), city = Number(P.city), T = alertTime(d4, h, 6, proc), w = warningAt(city, h, 3.5, T);
    return [['Alert goes out', `${T.toFixed(2)} s`], ['Warning at the city', w > 0 ? `${w.toFixed(1)} s` : 'none: blind zone'], ['Blind zone radius', `${blindRadius(T, h, 3.5).toFixed(1)} km`]];
  },
};

/* ================================================================ step 9 */

/** A slice of an expanding wave ring: a Ricker shape in distance from the source. */
export function ringField(x: number, y: number, R: number, width = 4) { const xi = Math.hypot(x, y) - R, a = (xi / width) ** 2; return (1 - 2 * a) * Math.exp(-a) * 10 / Math.max(R, 10); }

VIZ.n4p2_opacity = {
  ...STEP,
  title: 'See-through where it is quiet',
  eq: 'opacity: 0 for small values, rising to 1 for large ones, both positive and negative',
  note: 'A slice through the ground with a wave spreading out. Red is the ground pushed one way, blue the other. Raise the cut-off: small values turn see-through, so in 3D you would see past the quiet ground to the wave behind it. Set it too high and the wave itself disappears.',
  h: 340,
  params: [{ k: 'cut', label: 'See-through below', min: 0, max: 0.4, val: 0.05, step: 0.01 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const cut = Number(P.cut);
    c.resize(); c.bg(); c.view(-50, 50, -50, 50, true);
    const ctx = c.ctx;
    for (let i = -50; i < 50; i += 10) for (let j = -50; j < 50; j += 10) if (((i + j) / 10) % 2 === 0) { ctx.fillStyle = 'rgba(200,210,225,.12)'; ctx.fillRect(c.X(i), c.Y(j + 10), c.X(i + 10) - c.X(i), c.Y(j) - c.Y(j + 10)); }
    const s = 1.5;
    for (let x = -48; x < 48; x += s) for (let y = -48; y < 48; y += s) {
      const v = ringField(x, y, 28), a = Math.abs(v);
      if (a <= cut) continue;
      const op = Math.min(1, (a - cut) / Math.max(1e-6, 0.5 - cut * 0.5));
      ctx.fillStyle = v > 0 ? `rgba(248,81,73,${op.toFixed(3)})` : `rgba(88,166,255,${op.toFixed(3)})`;
      ctx.fillRect(c.X(x), c.Y(y + s), c.X(x + s) - c.X(x) + 0.5, c.Y(y) - c.Y(y + s) + 0.5);
    }
    c.dot(0, 0, 5, GOLD);
  },
  stats(_S: any, P: any) { return [['Cut-off', Number(P.cut).toFixed(2)], ['Biggest value in the wave', ringField(28, 0, 28).toFixed(2)]]; },
};
