/**
 * Interactive lesson pictures for project n2p2 (Radiation Shield). Every widget name starts with 'n2p2_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; the formulas are exported and tested in tests/lessons_n2p2.test.ts.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, LESSON, FORCE, UP, BACK, MUTED, arrow, box, n0, rng } from '../lessons01.js';

export type { VizCtx };
const RED = '#f85149', GOLD = '#e3b341', TXT = '#e6edf3';

/* ---------- the maths every picture uses ---------- */

/** Distance of a point from the habitat's long axis (the axis runs along x, so only y and z count). */
export function axisDistance(y: number, z: number) { return Math.hypot(y, z); }
/** Where a point sits: inside the cabin, inside the wall, or outside the hull. Radii and thickness in metres. */
export function whereIs(y: number, z: number, rInner: number, wall: number) {
  const d = axisDistance(y, z);
  return d < rInner ? 'inside' : d <= rInner + wall ? 'in the wall' : 'outside';
}
/** Fraction getting through a wall of thickness x cut into n slices, each stopping a fraction mu × (x / n). */
export function sliceFraction(n: number, x: number, mu: number) { return Math.pow(1 - (mu * x) / n, n); }
/** The exact fraction that gets past depth x: e^(−mu x). */
export function survive(x: number, mu: number) { return Math.exp(-mu * x); }
/** Inverse-transform sampling: turn a fair random number u in (0, 1] into a path length. */
export function samplePath(u: number, mu: number) { return -Math.log(u) / mu; }
/** Mean, spread (sigma) and standard error of a list, worked out from the sum and the sum of squares. */
export function meanAndError(xs: number[]) {
  const n = xs.length; let s1 = 0, s2 = 0;
  for (const x of xs) { s1 += x; s2 += x * x; }
  const mean = s1 / n, varr = Math.max(0, s2 / n - mean * mean);
  return { mean, sigma: Math.sqrt(varr), se: Math.sqrt(varr / n) };
}
/** Standard error of a fraction p measured from N particles, and the same error as a fraction of p. */
export function fracSE(p: number, N: number) { return Math.sqrt((p * (1 - p)) / N); }
export function relErr(p: number, N: number) { return fracSE(p, N) / p; }
/** Teaching model of dose behind a wall x mm thick: soft particles the wall stops, hard ones that pass, and secondaries the hard ones make. */
export const SOFT = 0.7, HARD = 0.3, MU_SOFT = 0.05, MU_BUILD = 0.01;
export function buildupParts(x: number, b: number) {
  const soft = SOFT * Math.exp(-MU_SOFT * x), sec = b * (1 - Math.exp(-MU_BUILD * x));
  return { soft, hard: HARD, sec, total: soft + HARD + sec };
}
/** Thickness with the lowest dose in the model above (0 if the dose rises from the start, Infinity if it never turns). */
export function bestThickness(b: number) {
  if (b <= 0) return Infinity;
  if (MU_BUILD * b >= SOFT * MU_SOFT) return 0;
  return Math.log((SOFT * MU_SOFT) / (MU_BUILD * b)) / (MU_SOFT - MU_BUILD);
}
/** Mission dose in mSv: cruise days out and back at the cruise rate, surface days at the surface rate. */
export const CRUISE = 1.8, SURFACE = 0.64;
export function missionDose(out: number, surf: number, back: number, rc = CRUISE, rs = SURFACE) { return (out + back) * rc + surf * rs; }
/** Mass of a thin shield: area × thickness × density. Side area of a cylinder is 2πrL; each flat end is πr². */
export function cylinderArea(r: number, L: number, ends = false) { return 2 * Math.PI * r * L + (ends ? 2 * Math.PI * r * r : 0); }
export function shieldMass(area: number, thick: number, density: number) { return area * thick * density; }
/** Time-weighted dose rate: hours in the shelter at its rate, the rest of the day at the hull rate. */
export function dayRate(hull: number, shelter: number, hoursIn: number) { return ((24 - hoursIn) * hull + hoursIn * shelter) / 24; }
/** Teaching trade curve: mission dose in Sv against extra shield mass in kg. Never goes below the floor of 40%. */
export const BARE_SV = 0.968, FLOOR = 0.4, M0 = 2000;
export function doseForMass(m: number) { return BARE_SV * (FLOOR + (1 - FLOOR) * Math.exp(-m / M0)); }
export function leastMass(limit: number) {
  const f = (limit / BARE_SV - FLOOR) / (1 - FLOOR);
  return f >= 1 ? 0 : f <= 0 ? Infinity : -M0 * Math.log(f);
}
/** A dark-to-bright colour for a value t between 0 and 1. */
export function heat(t: number) {
  const k = Math.max(0, Math.min(1, t)), stops = [[12, 8, 40], [120, 30, 110], [230, 90, 50], [252, 230, 120]];
  const f = k * 3, i = Math.min(2, Math.floor(f)), a = f - i, A = stops[i], B = stops[i + 1];
  return `rgb(${A.map((v, j) => Math.round(v + (B[j] - v) * a)).join(',')})`;
}
/** Where a dose sits on a linear scale and on a log scale running from 10^lo to 1. */
export function linPos(d: number) { return d; }
export function logPos(d: number, lo = -4) { return (Math.log10(Math.max(d, 1e-12)) - lo) / -lo; }

/** Simple axes with tick labels in world units. */
function axesXY(c: VizCtx, x0: number, x1: number, y0: number, y1: number, xs: number[], ys: number[], fx: (v: number) => string, fy: (v: number) => string, lx: string, ly: string) {
  c.path([[x0, y0], [x1, y0]], MUTED, 1.2); c.path([[x0, y0], [x0, y1]], MUTED, 1.2);
  for (const v of xs) c.txt(c.X(v), c.Y(y0) + 5, fx(v), MUTED, 11, 'center');
  for (const v of ys) c.txt(c.X(x0) - 6, c.Y(v) - 6, fy(v), MUTED, 11, 'right');
  c.txt(c.X(x1), c.Y(y0) + 20, lx, MUTED, 11, 'right');
  c.txt(c.X(x0) + 6, c.Y(y1) - 4, ly, MUTED, 11, 'left');
}

/* ---------- Step 1: the habitat ---------- */
VIZ.n2p2_habitat = {
  ...STEP,
  title: 'Inside or outside the hull?',
  eq: 'distance from the axis = √(y² + z²)  ·  inside if it is less than the inner radius, 2 m',
  note: 'Left: the habitat seen end on, a circle. Right: seen from the side, a tube with the shelter at one end. Move the crew member. Only y and z decide whether they are inside, because the tube runs along x. The wall is drawn five times thicker than it really is so you can see it.',
  h: 340,
  params: [
    { k: 'x', label: 'Crew x (along the tube)', min: 0, max: 8, val: 4, step: 0.1, unit: ' m' },
    { k: 'y', label: 'Crew y', min: -2.5, max: 2.5, val: 1.5, step: 0.1, unit: ' m' },
    { k: 'z', label: 'Crew z', min: -2.5, max: 2.5, val: 1, step: 0.1, unit: ' m' },
    { k: 'w', label: 'Wall thickness', min: 10, max: 100, val: 50, step: 5, unit: ' mm' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const x = Number(P.x), y = Number(P.y), z = Number(P.z), w = Number(P.w) / 1000, R = 2, Rw = R + 5 * w;
    c.resize(); c.bg(); c.view(-3.2, 14.2, -3.4, 3.6, true);
    const ctx = c.ctx, s = c.X(1) - c.X(0);
    ctx.save(); ctx.fillStyle = 'rgba(160,170,185,.55)'; ctx.beginPath(); ctx.arc(c.X(0), c.Y(0), Rw * s, 0, 2 * Math.PI); ctx.arc(c.X(0), c.Y(0), R * s, 0, 2 * Math.PI, true); ctx.fill(); ctx.restore();
    c.dot(0, 0, 3, MUTED);
    const where = whereIs(y, z, R, 5 * w), col = where === 'inside' ? UP : RED;
    c.path([[0, 0], [y, z]], GOLD, 2);
    c.dot(y, z, 7, col);
    c.txt(c.X(0), c.Y(3.4), 'end on (y across, z up)', MUTED, 12, 'center');
    c.txt(c.X(y / 2) + 8, c.Y(z / 2) + 2, `${axisDistance(y, z).toFixed(2)} m`, GOLD, 12, 'left');
    // Side view: the tube runs from x = 0 to 8, drawn starting at world x = 5.
    const o = 5;
    box(c, o, -Rw, 8, Rw - R, 'rgba(160,170,185,.55)', 'rgba(0,0,0,0)'); box(c, o, R, 8, Rw - R, 'rgba(160,170,185,.55)', 'rgba(0,0,0,0)');
    box(c, o, -R, 8, 2 * R, 'rgba(88,166,255,.06)', 'rgba(200,210,225,.3)');
    box(c, o + 6.5, -R, 1.5, 2 * R, 'rgba(157,140,255,.30)', LESSON);
    c.txt(c.X(o + 7.25), c.Y(-R) + 6, 'shelter', LESSON, 12, 'center');
    c.path([[o, 0], [o + 8, 0]], 'rgba(200,210,225,.25)', 1);
    c.dot(o + x, z, 7, col);
    c.txt(c.X(o + 4), c.Y(3.4), 'side on (x along, z up)', MUTED, 12, 'center');
  },
  stats(_S: any, P: any) {
    const y = Number(P.y), z = Number(P.z), d = axisDistance(y, z);
    return [['√(y² + z²)', `√(${(y * y).toFixed(2)} + ${(z * z).toFixed(2)}) = ${d.toFixed(2)} m`], ['Crew member is', whereIs(y, z, 2, 5 * Number(P.w) / 1000)]];
  },
};

/* ---------- Step 2: slices, and the exponential ---------- */
VIZ.n2p2_slices = {
  ...STEP,
  title: 'A wall is a stack of thin slices',
  eq: 'n slices: (1 − mu × x/n)ⁿ  ·  very thin slices: e^(−mu x)  ·  mu = 0.05 per mm',
  note: 'Each slice stops its share of whatever reaches it, so the survivors are multiplied by the same number again and again. The orange steps are the slices; the white curve is the exact answer with infinitely thin slices. Add slices and the steps melt into the curve.',
  h: 320,
  params: [
    { k: 'n', label: 'Number of slices n', min: 1, max: 60, val: 5, step: 1 },
    { k: 'x', label: 'Wall thickness x', min: 5, max: 80, val: 20, step: 1, unit: ' mm' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const n = Number(P.n), x = Number(P.x), mu = 0.05, dx = x / n;
    c.resize(); c.bg(); c.view(-8, 86, -0.14, 1.12, false);
    axesXY(c, 0, 82, 0, 1.05, [0, 20, 40, 60, 80], [0.5, 1], v => `${v}`, v => v.toFixed(1), 'depth, mm', 'fraction left');
    const ex: [number, number][] = []; for (let d = 0; d <= 80; d += 0.5) ex.push([d, survive(d, mu)]); c.path(ex, 'rgba(230,237,243,.7)', 2);
    let f = 1; const st: [number, number][] = [[0, 1]];
    for (let k = 1; k <= n; k++) { st.push([k * dx, f]); f *= 1 - mu * dx; st.push([k * dx, f]); }
    c.path(st, FORCE, 2.5);
    c.path([[x, 0], [x, 1.02]], 'rgba(227,179,65,.5)', 1);
    c.dot(x, f, 6, FORCE); c.txt(c.X(x) + 10, c.Y(f) + 4, `${n} slices: ${f.toFixed(4)}`, FORCE, 13, 'left');
    c.dot(x, survive(x, mu), 5, TXT); c.txt(c.X(x) + 10, c.Y(survive(x, mu)) - 22, `e^(−mu x) = ${survive(x, mu).toFixed(4)}`, TXT, 12, 'left');
  },
  stats(_S: any, P: any) {
    const n = Number(P.n), x = Number(P.x);
    return [['With n slices', `(1 − ${(0.05 * x / n).toFixed(4)})^${n} = ${sliceFraction(n, x, 0.05).toFixed(4)}`], ['Exact', `e^(−${(0.05 * x).toFixed(2)}) = ${survive(x, 0.05).toFixed(4)}`]];
  },
};

VIZ.n2p2_slab = {
  ...STEP,
  title: 'Firing particles into a wall',
  eq: 'fraction past depth x = e^(−mu x)  ·  average distance before stopping = 1 / mu',
  note: 'Each line is one particle entering the wall from the left and stopping where it interacts. Most stop early; a few go a long way. Below, the dots are the fraction of all particles so far that got past each depth, and the white curve is e^(−mu x). The more particles, the closer the dots sit on the curve.',
  h: 380, autoplay: true, resetOnParam: true,
  params: [{ k: 'mu', label: 'mu (chance per mm)', min: 0.02, max: 0.1, val: 0.05, step: 0.005, unit: ' /mm' }],
  init() { return { r: rng(5), d: [] as number[] }; },
  step(S: any, _dt: number, P: any) { const mu = Number(P.mu); for (let i = 0; i < 12 && S.d.length < 5000; i++) S.d.push(samplePath(1 - S.r(), mu)); },
  draw(c: VizCtx, S: any, P: any) {
    const mu = Number(P.mu), d: number[] = S.d;
    c.resize(); c.bg(); c.view(-10, 108, -1.2, 13, false);
    box(c, 0, 7, 100, 5, 'rgba(160,170,185,.12)', 'rgba(200,210,225,.3)');
    c.txt(c.X(50), c.Y(12) - 18, 'the wall, 100 mm thick', MUTED, 11, 'center');
    const show = d.slice(-45);
    show.forEach((p, i) => { const yy = 7.3 + (i % 45) * 0.1; const e = Math.min(p, 100); c.path([[0, yy], [e, yy]], p > 100 ? 'rgba(248,81,73,.7)' : 'rgba(157,140,255,.6)', 1.2); if (p <= 100) c.dot(e, yy, 1.8, FORCE); });
    axesXY(c, 0, 100, 0, 5.6, [0, 20, 40, 60, 80, 100], [2.5, 5], v => `${v}`, v => (v / 5).toFixed(1), 'depth, mm', 'fraction past');
    const ex: [number, number][] = []; for (let x = 0; x <= 100; x += 1) ex.push([x, 5 * survive(x, mu)]); c.path(ex, 'rgba(230,237,243,.75)', 2);
    if (d.length) for (let x = 0; x <= 100; x += 5) { let k = 0; for (const p of d) if (p > x) k++; c.dot(x, 5 * k / d.length, 3.5, FORCE); }
  },
  stats(S: any, P: any) {
    const mu = Number(P.mu), d: number[] = S.d, n = d.length; let past = 0, sum = 0; for (const p of d) { if (p > 20) past++; sum += p; }
    return [['Particles', n0(n)], ['Past 20 mm', n ? `${(past / n).toFixed(3)} (exact ${survive(20, mu).toFixed(3)})` : '—'], ['Average path', n ? `${(sum / n).toFixed(1)} mm (1/mu = ${(1 / mu).toFixed(1)})` : '—']];
  },
};

/* ---------- Step 3: inverse-transform sampling ---------- */
VIZ.n2p2_inverse = {
  ...STEP,
  title: 'Read the curve backwards',
  eq: 'u = e^(−mu x)  →  x = −ln(u) / mu',
  note: 'The curve is the fraction of particles that get past each depth. Pick a fair random number u between 0 and 1, go across to the curve, then down: that depth is one particle\'s path. The ticks along the bottom are 300 particles made this way. They crowd near the front of the wall, exactly as real ones do.',
  h: 340,
  params: [
    { k: 'u', label: 'Random number u', min: 0.01, max: 1, val: 0.5, step: 0.01 },
    { k: 'mu', label: 'mu', min: 0.02, max: 0.1, val: 0.05, step: 0.005, unit: ' /mm' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const u = Number(P.u), mu = Number(P.mu), x = samplePath(u, mu);
    c.resize(); c.bg(); c.view(-10, 108, -0.2, 1.1, false);
    axesXY(c, 0, 100, 0, 1.04, [0, 20, 40, 60, 80, 100], [0.5, 1], v => `${v}`, v => v.toFixed(1), 'depth x, mm', 'u');
    const ex: [number, number][] = []; for (let d = 0; d <= 100; d += 0.5) ex.push([d, survive(d, mu)]); c.path(ex, LESSON, 2.5);
    const r = rng(3); for (let i = 0; i < 300; i++) { const p = samplePath(1 - r(), mu); if (p <= 100) c.path([[p, -0.02], [p, -0.07]], 'rgba(240,136,62,.55)', 1); }
    const xe = Math.min(x, 100);
    arrow(c, 0, u, xe, u, GOLD, undefined, 2);
    if (x <= 100) { arrow(c, x, u, x, 0.01, GOLD, undefined, 2); c.dot(x, u, 6, GOLD); }
    c.txt(c.X(0) + 8, c.Y(u) - 24, `u = ${u.toFixed(2)}`, GOLD, 13, 'left');
    c.txt(c.X(xe) + 10, c.Y(Math.max(u / 2, 0.12)), x <= 100 ? `x = ${x.toFixed(1)} mm` : `x = ${x.toFixed(0)} mm (off the picture)`, GOLD, 13, 'left');
  },
  stats(_S: any, P: any) { const u = Number(P.u), mu = Number(P.mu); return [['x = −ln(u) / mu', `−ln(${u.toFixed(2)}) / ${mu} = ${samplePath(u, mu).toFixed(2)} mm`]]; },
};

/* ---------- Step 4: uncertainty ---------- */
function spreadRuns(base: number) {
  const r = rng(17), p = Math.exp(-1), out: number[][] = [];
  for (const m of [1, 4, 16]) { const N = base * m, row: number[] = []; for (let e = 0; e < 25; e++) { let k = 0; for (let i = 0; i < N; i++) if (r() < p) k++; row.push(k / N); } out.push(row); }
  return out;
}
VIZ.n2p2_spread = {
  ...STEP,
  title: 'Run it again: how much does the answer move?',
  eq: 'standard error = √(p(1 − p) / N)  ·  four times the particles, half the error',
  note: 'Each dot is one complete run: N particles fired at a 20 mm wall, and the fraction that got through. The white line is the exact answer, e^(−1) = 0.368. The band is ± one standard error. Each column has four times the particles of the one before, and its band is half as tall.',
  h: 320, resetOnParam: true,
  params: [{ k: 'N', label: 'Particles in the first column N', min: 200, max: 2000, val: 500, step: 100 }],
  init(P: any) { return { runs: spreadRuns(Number(P.N)) }; },
  draw(c: VizCtx, S: any, P: any) {
    const N = Number(P.N), p = Math.exp(-1), top = p + 4.2 * fracSE(p, 200);
    c.resize(); c.bg(); c.view(-0.6, 3.1, 2 * p - top, top, false);
    c.path([[-0.3, p], [3, p]], 'rgba(230,237,243,.6)', 1.2);
    [1, 4, 16].forEach((m, i) => {
      const se = fracSE(p, N * m), cx = 0.4 + i;
      const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(157,140,255,.18)'; ctx.fillRect(c.X(cx - 0.35), c.Y(p + se), c.X(cx + 0.35) - c.X(cx - 0.35), c.Y(p - se) - c.Y(p + se)); ctx.restore();
      S.runs[i].forEach((v: number, k: number) => c.dot(cx - 0.3 + (k / 24) * 0.6, v, 3.5, FORCE));
      c.txt(c.X(cx), c.H - c.pad.b + 4, `${m === 1 ? '' : m + ' × '}N = ${n0(N * m)}`, MUTED, 12, 'center');
      c.txt(c.X(cx + 0.38), c.Y(p + se) - 6, `±${se.toFixed(4)}`, LESSON, 11, 'left');
    });
    c.txt(c.X(-0.5), c.Y(p) - 18, 'exact 0.368', TXT, 11, 'left');
  },
  stats(_S: any, P: any) { const N = Number(P.N), p = Math.exp(-1); return [1, 4, 16].map(m => [`Error with ${n0(N * m)}`, fracSE(p, N * m).toFixed(4)] as [string, string]); },
};

VIZ.n2p2_relerr = {
  ...STEP,
  title: 'Where can you trust the numbers?',
  eq: 'relative error = standard error ÷ the value  ·  few hits means a big relative error',
  note: 'Top: the fraction of particles reaching each depth, with error bars. Bottom: each cell coloured by its relative error. Near the front almost every particle counts, so the error is tiny. Deep in the wall only a handful arrive, and the relative error is huge even though the bar looks small. Add particles and watch the red creep back.',
  h: 340,
  params: [{ k: 'N', label: 'Particles N', min: 1000, max: 100000, val: 20000, step: 1000 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const N = Number(P.N), mu = 0.05;
    c.resize(); c.bg(); c.view(-22, 162, -0.6, 1.1, false);
    axesXY(c, 0, 155, 0, 1.04, [0, 50, 100, 150], [0.5, 1], v => `${v}`, v => v.toFixed(1), 'depth, mm', 'fraction');
    for (let x = 0; x <= 150; x += 10) {
      const p = survive(x, mu), se = fracSE(p, N), re = relErr(p, N);
      void se; c.dot(x, p, 4, FORCE);
      const col = re < 0.05 ? UP : re < 0.2 ? GOLD : RED;
      box(c, x - 4.6, -0.34, 9.2, 0.12, col, 'rgba(0,0,0,0)');
    }
    c.txt(c.X(-6), c.Y(-0.28) - 7, 'error', MUTED, 11, 'right');
    c.txt(c.X(155), c.Y(-0.34) + 8, 'green: under 5%    amber: under 20%    red: above 20%', MUTED, 11, 'right');
    c.txt(c.X(60), c.Y(0.95), 'the dots look certain; the colours say otherwise', MUTED, 11, 'left');
  },
  stats(_S: any, P: any) {
    const N = Number(P.N);
    return [['Relative error at 20 mm', `${(relErr(survive(20, 0.05), N) * 100).toFixed(2)}%`], ['Relative error at 150 mm', `${(relErr(survive(150, 0.05), N) * 100).toFixed(1)}%`], ['Particles reaching 150 mm', (N * survive(150, 0.05)).toFixed(0)]];
  },
};

/* ---------- Step 5: scattering and secondaries ---------- */
function scatterRun(T: number, s: number, n: number, seed: number) {
  const r = rng(seed), mu = 0.05, tracks: { pts: [number, number][]; fate: string }[] = [];
  let thru = 0, back = 0, abs = 0;
  for (let i = 0; i < n; i++) {
    let x = 0, y = (i % 40) * 1.5 - 30, a = 0; const pts: [number, number][] = [[x, y]]; let fate = '';
    for (let k = 0; k < 200; k++) {
      const d = samplePath(1 - r(), mu), nx = x + d * Math.cos(a), ny = y + d * Math.sin(a);
      if (nx >= T) { const t = (T - x) / (nx - x); pts.push([T, y + t * (ny - y)]); fate = 'through'; break; }
      if (nx <= 0) { const t = (0 - x) / (nx - x); pts.push([0, y + t * (ny - y)]); fate = 'back'; break; }
      x = nx; y = ny; pts.push([x, y]);
      if (r() > s) { fate = 'absorbed'; break; }
      a = 2 * Math.PI * r();
    }
    if (fate === 'through') thru++; else if (fate === 'back') back++; else abs++;
    if (i < 40) tracks.push({ pts, fate });
  }
  return { tracks, thru: thru / n, back: back / n, abs: abs / n };
}
VIZ.n2p2_scatter = {
  ...STEP,
  title: 'Bouncing around inside the wall',
  eq: 'at each interaction: absorbed, or scattered into a new random direction  ·  mu = 0.05 per mm',
  note: 'Particles enter from the left, seen from the side. At each interaction a particle is either absorbed (it stops) or scattered (it flies off in a new direction). Green ones get through, blue ones bounce back out, orange ones are absorbed. Set the scatter chance to 0 to get the plain exponential back.',
  h: 360, resetOnParam: true,
  params: [
    { k: 's', label: 'Chance an interaction scatters', min: 0, max: 0.95, val: 0.7, step: 0.05 },
    { k: 'T', label: 'Wall thickness', min: 10, max: 60, val: 30, step: 5, unit: ' mm' },
  ],
  init(P: any) { return scatterRun(Number(P.T), Number(P.s), 4000, 9); },
  draw(c: VizCtx, S: any, P: any) {
    const T = Number(P.T);
    c.resize(); c.bg(); c.view(-30, 90, -62, 62, true);
    box(c, 0, -62, T, 124, 'rgba(160,170,185,.14)', 'rgba(200,210,225,.35)');
    const col: Record<string, string> = { through: UP, back: BACK, absorbed: FORCE };
    const ctx = c.ctx; ctx.save(); ctx.beginPath(); ctx.rect(0, c.Y(62), c.W, c.Y(-62) - c.Y(62)); ctx.clip();
    for (const t of S.tracks) { c.path(t.pts, col[t.fate], 1.3); const e = t.pts[t.pts.length - 1]; c.dot(e[0], e[1], 2.2, col[t.fate]); }
    ctx.restore();
    c.txt(c.X(T / 2), 4, `wall ${T} mm`, MUTED, 12, 'center');
    c.txt(c.X(-12), 4, 'particles in →', MUTED, 12, 'right');
  },
  stats(S: any) { return [['Through', `${(S.thru * 100).toFixed(1)}%`, UP], ['Bounced back', `${(S.back * 100).toFixed(1)}%`, BACK], ['Absorbed', `${(S.abs * 100).toFixed(1)}%`, FORCE]]; },
};

VIZ.n2p2_buildup = {
  ...STEP,
  title: 'When a thicker wall stops helping',
  eq: 'dose = soft (stopped by the wall) + hard (goes straight through) + secondaries (made in the wall)',
  note: 'A teaching model, not real data. Soft particles (blue) are stopped by the wall. Hard ones (grey) go straight through, but on the way they smash nuclei and make secondaries (orange), and the thicker the wall the more they make. The purple total falls, bottoms out, then climbs. Move the secondary slider to see the best thickness move.',
  h: 340,
  params: [
    { k: 'b', label: 'Secondaries made (strength)', min: 0, max: 1, val: 0.3, step: 0.05 },
    { k: 'x', label: 'Wall thickness', min: 0, max: 200, val: 140, step: 5, unit: ' mm' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const b = Number(P.b), x = Number(P.x);
    c.resize(); c.bg(); c.view(-16, 206, -0.12, 1.32, false);
    axesXY(c, 0, 200, 0, 1.25, [0, 50, 100, 150, 200], [0.5, 1], v => `${v}`, v => v.toFixed(1), 'thickness, mm', 'dose');
    const lines: [string, string][] = [['soft', BACK], ['hard', MUTED], ['sec', FORCE], ['total', LESSON]];
    for (const [k, colr] of lines) { const pts: [number, number][] = []; for (let d = 0; d <= 200; d += 2) pts.push([d, (buildupParts(d, b) as any)[k]]); c.path(pts, colr, k === 'total' ? 3 : 1.8); }
    c.legend([['soft', BACK], ['hard', MUTED], ['secondaries', FORCE], ['total', LESSON]]);
    const bt = bestThickness(b);
    if (Number.isFinite(bt) && bt <= 200) { const yb = buildupParts(bt, b).total; c.dot(bt, yb, 6, UP); c.txt(c.X(bt), c.Y(yb) + 10, `best ${bt.toFixed(0)} mm`, UP, 12, 'center'); }
    const yx = buildupParts(x, b).total; c.dot(x, yx, 5, GOLD); c.txt(c.X(x) + 8, c.Y(yx) - 22, yx.toFixed(3), GOLD, 12, 'left');
  },
  stats(_S: any, P: any) {
    const b = Number(P.b), bt = bestThickness(b);
    return [['Dose at this thickness', buildupParts(Number(P.x), b).total.toFixed(3)], ['Best thickness', bt === Infinity ? 'none: thicker always helps' : bt === 0 ? '0 mm: rises from the start' : `${bt.toFixed(1)} mm`]];
  },
};

/* ---------- Step 6: mission dose ---------- */
VIZ.n2p2_mission = {
  ...STEP,
  title: 'Adding up a trip to Mars',
  eq: 'total = cruise days × cruise rate + surface days × surface rate',
  note: 'The line is the crew\'s dose piling up, day by day. It climbs steeply in deep space and gently on the surface, where the planet blocks half the sky and the air blocks some more. The red line is the 1 sievert (1,000 mSv) career limit ESA uses.',
  h: 320,
  params: [
    { k: 'out', label: 'Days each way', min: 100, max: 300, val: 180, step: 10 },
    { k: 'surf', label: 'Days on the surface', min: 0, max: 700, val: 500, step: 10 },
    { k: 'rc', label: 'Cruise rate', min: 0.5, max: 2.5, val: 1.8, step: 0.1, unit: ' mSv/day' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const out = Number(P.out), surf = Number(P.surf), rc = Number(P.rc), T = 2 * out + surf, tot = missionDose(out, surf, out, rc);
    const top = Math.max(1300, tot * 1.12);
    c.resize(); c.bg(); c.view(-110, 1400, -top * 0.1, top, false);
    axesXY(c, 0, 1350, 0, top * 0.97, [0, 400, 800, 1200], [500, 1000], v => `${v}`, v => `${v}`, 'day', 'mSv');
    box(c, out, 0, surf, top * 0.9, 'rgba(240,136,62,.07)', 'rgba(0,0,0,0)');
    c.path([[0, 1000], [1350, 1000]], RED, 1.6); c.txt(c.X(1350), c.Y(1000) - 18, '1 Sv limit', RED, 12, 'right');
    const a = out * rc, b2 = a + surf * SURFACE;
    c.path([[0, 0], [out, a], [out + surf, b2], [T, tot]], LESSON, 2.8);
    c.dot(T, tot, 6, tot > 1000 ? RED : UP); c.txt(c.X(T) + 8, c.Y(tot) + 4, `${n0(tot)} mSv`, tot > 1000 ? RED : UP, 13, 'left');
    c.txt(c.X(out + surf / 2), c.Y(top * 0.9) + 4, 'on Mars', FORCE, 12, 'center');
  },
  stats(_S: any, P: any) {
    const out = Number(P.out), surf = Number(P.surf), rc = Number(P.rc);
    return [['Cruise', `${2 * out} × ${rc.toFixed(1)} = ${n0(2 * out * rc)} mSv`], ['Surface', `${surf} × 0.64 = ${n0(surf * SURFACE)} mSv`], ['Total', `${(missionDose(out, surf, out, rc) / 1000).toFixed(3)} Sv`]];
  },
};

/* ---------- Step 7: the mass budget ---------- */
VIZ.n2p2_knee = {
  ...STEP,
  title: 'Each kilogram buys less than the last',
  eq: 'teaching model: dose = 0.968 Sv × (0.4 + 0.6 × e^(−mass / 2,000 kg))',
  note: 'The curve is mission dose against extra shielding mass. The first tonnes cut the dose fast. Later tonnes barely move it, because the hard particles and their secondaries are not stopped by any sensible wall. The red line is your limit; the green dot is the least mass that meets it.',
  h: 320,
  params: [
    { k: 'm', label: 'Extra shield mass', min: 0, max: 10000, val: 5000, step: 250, unit: ' kg' },
    { k: 'lim', label: 'Dose limit', min: 0.45, max: 0.9, val: 0.6, step: 0.01, unit: ' Sv' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const m = Number(P.m), lim = Number(P.lim);
    c.resize(); c.bg(); c.view(-900, 10400, -0.1, 1.08, false);
    axesXY(c, 0, 10000, 0, 1.04, [0, 2500, 5000, 7500, 10000], [0.5, 1], v => n0(v), v => v.toFixed(1), 'extra mass, kg', 'Sv');
    const pts: [number, number][] = []; for (let x = 0; x <= 10000; x += 100) pts.push([x, doseForMass(x)]); c.path(pts, LESSON, 2.6);
    c.path([[0, BARE_SV * FLOOR], [10000, BARE_SV * FLOOR]], 'rgba(200,210,225,.35)', 1); c.txt(c.X(10000), c.Y(BARE_SV * FLOOR) + 4, 'floor', MUTED, 11, 'right');
    c.path([[0, lim], [10000, lim]], RED, 1.6); c.txt(c.X(10000), c.Y(lim) - 18, `limit ${lim.toFixed(2)} Sv`, RED, 12, 'right');
    const lm = leastMass(lim); if (lm <= 10000) { c.dot(lm, lim, 6, UP); c.txt(c.X(lm) - 10, c.Y(lim) + 6, `${n0(lm)} kg`, UP, 12, 'right'); }
    const d = doseForMass(m); c.dot(m, d, 5, GOLD); c.txt(c.X(m) + 8, c.Y(d) - 22, `${d.toFixed(3)} Sv`, GOLD, 12, 'left');
  },
  stats(_S: any, P: any) {
    const m = Number(P.m);
    return [['Dose with this mass', `${doseForMass(m).toFixed(3)} Sv`], ['Saved by the next 500 kg', `${((doseForMass(m) - doseForMass(m + 500)) * 1000).toFixed(0)} mSv`], ['Least mass for the limit', `${n0(leastMass(Number(P.lim)))} kg`]];
  },
};

/* ---------- Step 8: colour scales ---------- */
VIZ.n2p2_logcolour = {
  ...STEP,
  title: 'Colouring numbers that span powers of ten',
  eq: 'linear: colour from the value  ·  log: colour from log₁₀ of the value',
  note: 'Thirty cells across a 150 mm wall, each coloured by the fraction of particles reaching it. Top row: colour from the value itself. After the first few cells everything is black, though the numbers are still different. Bottom row: colour from log₁₀ of the value, so every factor of ten gets the same share of colours.',
  h: 270,
  params: [{ k: 'mu', label: 'mu', min: 0.02, max: 0.08, val: 0.05, step: 0.005, unit: ' /mm' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const mu = Number(P.mu);
    c.resize(); c.bg(); c.view(-40, 156, -1.2, 5, false);
    for (let i = 0; i < 30; i++) {
      const x = i * 5, d = survive(x + 2.5, mu);
      box(c, x, 2.6, 5, 1.4, heat(linPos(d)), 'rgba(0,0,0,.4)');
      box(c, x, 0.4, 5, 1.4, heat(logPos(d)), 'rgba(0,0,0,.4)');
    }
    c.txt(c.X(-3), c.Y(3.3) - 7, 'linear', TXT, 12, 'right');
    c.txt(c.X(-3), c.Y(1.1) - 7, 'log', TXT, 12, 'right');
    for (const x of [0, 50, 100, 145]) c.txt(c.X(x + 2.5), c.Y(0.4) + 5, survive(x + 2.5, mu).toExponential(0), MUTED, 11, 'center');
    c.txt(c.X(75), c.Y(5) - 2, 'depth 0 → 150 mm', MUTED, 11, 'center');
  },
  stats(_S: any, P: any) { const d = survive(147.5, Number(P.mu)); return [['Deepest cell', d.toExponential(2)], ['log₁₀ of it', Math.log10(d).toFixed(2)]]; },
};
