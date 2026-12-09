/**
 * Interactive lesson pictures for project n5p3. Every widget name starts with 'n5p3_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; export those functions and test them.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, rad, LESSON, FORCE, UP, BACK, MUTED, arrow, box, ground, rng, gaussian } from '../lessons01.js';

export type { VizCtx };
export const G = 9.81;
const RED = '#f85149', GOLD = '#e3b341', WHITE = '#e6edf3';

/* ---------- maths the lessons teach ---------- */

/** Mass of a box segment: density × volume. */
export function boxMass(l: number, w: number, h: number, rho = 1000) { return rho * l * w * h; }
/** A two-segment leg seen from the side. Angles in degrees from straight down; the knee angle is added to the hip angle. */
export function legPoints(hipH: number, l1: number, l2: number, hipDeg: number, kneeDeg: number) {
  const a = rad(hipDeg), b = rad(hipDeg + kneeDeg);
  const kx = l1 * Math.sin(a), ky = hipH - l1 * Math.cos(a);
  return { kx, ky, fx: kx + l2 * Math.sin(b), fy: ky - l2 * Math.cos(b) };
}
/** Turning effect of gravity on a body hanging from a pin: m g d sin θ. */
export function gravTorque(m: number, d: number, deg: number, g = G) { return m * g * d * Math.sin(rad(deg)); }
/** Small-angle period of a simple pendulum (all the mass at the end). */
export function pendulumPeriod(L: number, g = G) { return 2 * Math.PI * Math.sqrt(L / g); }
/** Small-angle period of any rigid body swinging on a pin: 2π √(I / (m g d)). */
export function physicalPeriod(I: number, m: number, d: number, g = G) { return 2 * Math.PI * Math.sqrt(I / (m * g * d)); }
export type Method = 'euler' | 'semi' | 'leapfrog';
/** Swing a rigid pendulum (moment of inertia I about the pin, centre of mass d from the pin). Returns the angle and the energy after every step. */
export function swing(I: number, m: number, d: number, th0Deg: number, dt: number, n: number, method: Method, g = G) {
  let th = rad(th0Deg), w = 0;
  const acc = (t: number) => (-m * g * d * Math.sin(t)) / I, E = () => 0.5 * I * w * w + m * g * d * (1 - Math.cos(th));
  const ths = [th], es = [E()];
  for (let i = 0; i < n; i++) {
    if (method === 'euler') { const a = acc(th); th += w * dt; w += a * dt; }
    else if (method === 'semi') { w += acc(th) * dt; th += w * dt; }
    else { w += 0.5 * acc(th) * dt; th += w * dt; w += 0.5 * acc(th) * dt; }
    ths.push(th); es.push(E());
  }
  return { ths, es };
}
/** Energy drift at the end of a run, as a fraction of the starting energy. */
export function drift(es: number[]) { return Math.abs(es[es.length - 1] - es[0]) / Math.abs(es[0]); }
/** Measure a pendulum's period from the times it swings up through the middle (leapfrog, small step). */
export function measuredPeriod(I: number, m: number, d: number, th0Deg: number, dt = 1e-4, g = G) {
  let th = rad(th0Deg), w = 0, t = 0, prev = th; const cross: number[] = [];
  const acc = (x: number) => (-m * g * d * Math.sin(x)) / I;
  while (cross.length < 2 && t < 60) {
    w += 0.5 * acc(th) * dt; th += w * dt; w += 0.5 * acc(th) * dt; t += dt;
    if (prev < 0 && th >= 0) cross.push(t - (dt * th) / (th - prev));
    prev = th;
  }
  return cross[1] - cross[0];
}
/** How far a resting body sinks into a spring floor: m g / k. */
export function sinkDepth(m: number, k: number, g = G) { return (m * g) / k; }
/** Largest step before an undamped spring floor blows up with the kick-then-move step: 2 / √(k/m). */
export function maxStableDt(k: number, m: number) { return 2 / Math.sqrt(k / m); }
/** Drop a box onto a spring-and-damper floor. Returns the height of its bottom at every step (kick, then move). */
export function dropOnSpring(m: number, k: number, zeta: number, dt: number, T: number, y0 = 0.1, g = G) {
  const c = 2 * zeta * Math.sqrt(k * m); let y = y0, v = 0; const ys = [y];
  for (let i = 0; i < Math.round(T / dt); i++) {
    const N = y < 0 ? Math.max(0, -k * y - c * v) : 0;
    v += (N / m - g) * dt; y += v * dt; ys.push(y);
    if (!isFinite(y) || Math.abs(y) > 1e3) break;
  }
  return ys;
}
/** Angle of a slope at which a block starts to slide: arctan μ, in degrees. */
export function slipAngle(mu: number) { return (Math.atan(mu) * 180) / Math.PI; }
/** A motor command that swings back and forth: A sin(2π f t + φ). */
export function sineCmd(A: number, f: number, phiDeg: number, t: number) { return A * Math.sin(2 * Math.PI * f * t + rad(phiDeg)); }
/** Centre of mass along one line: Σ m x ÷ Σ m. */
export function centreOfMass(ms: number[], xs: number[]) { return ms.reduce((a, m, i) => a + m * xs[i], 0) / ms.reduce((a, m) => a + m, 0); }
/** Is point p inside the convex polygon (corners in order)? For fewer than 3 corners nothing is inside. */
export function insideConvex(p: [number, number], poly: [number, number][]) {
  if (poly.length < 3) return false;
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], cr = (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax);
    if (Math.abs(cr) < 1e-12) continue; const s = Math.sign(cr);
    if (sign === 0) sign = s; else if (s !== sign) return false;
  }
  return true;
}
/** One neuron: weigh each input, add them and the bias, squash with tanh. */
export function neuron(ws: number[], xs: number[], b: number) { const s = ws.reduce((a, w, i) => a + w * xs[i], b); return { s, out: Math.tanh(s) }; }
/** Number of weights and biases in a fully connected network with these layer sizes. */
export function paramCount(sizes: number[]) { let n = 0; for (let i = 0; i + 1 < sizes.length; i++) n += sizes[i] * sizes[i + 1] + sizes[i + 1]; return n; }
/** A one-weight network: y = tanh(w x), loss (y − t)², and its exact slope by the chain rule. */
export function oneLoss(w: number, x = 1, t = 0) { return (Math.tanh(w * x) - t) ** 2; }
export function oneGrad(w: number, x = 1, t = 0) { const y = Math.tanh(w * x); return 2 * (y - t) * (1 - y * y) * x; }
export function centralDiff(f: (w: number) => number, w: number, h: number) { return (f(w + h) - f(w - h)) / (2 * h); }
/** The two-weight chain used on the board: h = tanh(w1 x), y = w2 h, L = (y − t)². Forward values and every backward slope. */
export function chainExample(x: number, w1: number, w2: number, t: number) {
  const h = Math.tanh(w1 * x), y = w2 * h, L = (y - t) ** 2, dy = 2 * (y - t), dw2 = dy * h, dh = dy * w2, ds = dh * (1 - h * h), dw1 = ds * x;
  return { h, y, L, dy, dw2, dh, ds, dw1 };
}
/** Weighted average of the kept candidates, best first: rank weights k, k−1, …, 1, divided by their sum. */
export function rankAverage(cands: number[][], scores: number[], keep: number) {
  const order = scores.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]).slice(0, keep).map(p => p[1]);
  const wsum = (keep * (keep + 1)) / 2;
  return cands[0].map((_, j) => order.reduce((a, idx, r) => a + ((keep - r) / wsum) * cands[idx][j], 0));
}
/** The honest cost of training: every physics step simulated. */
export function simSteps(pop: number, gens: number, seconds: number, dt: number) { return pop * gens * Math.round(seconds / dt); }
/** An example reward: metres forward, minus 5 for a fall, minus 0.01 per joule of motor energy. */
export function reward(dist: number, fell: boolean, joules: number) { return dist - (fell ? 5 : 0) - 0.01 * joules; }
/** Gradient descent on L(w) = (w − 3)²: the list of w after each step. */
export function descend(w0: number, eta: number, n: number) { const ws = [w0]; let w = w0; for (let i = 0; i < n; i++) { w -= eta * 2 * (w - 3); ws.push(w); } return ws; }
export function median(a: number[]) { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
/** Toy contact: the foot only pushes once the leg reaches past a 3 cm gap. Distance gained in metres for a reach w in cm. */
export function pushDist(w: number) { return 0.1 * Math.max(0, w - 3); }
/** The same toy averaged over random nudges of size σ (what evolution and policy gradients feel). Exact Gaussian average, summed numerically. */
export function smoothedPush(w: number, sigma: number) {
  if (sigma <= 0) return pushDist(w);
  let a = 0, z = 0; for (let k = -600; k <= 600; k++) { const e = k / 100, p = Math.exp(-0.5 * e * e); a += p * pushDist(w + sigma * e); z += p; }
  return a / z;
}
export function percentDrop(a: number, b: number) { return (100 * (a - b)) / a; }

/* ---------- pictures ---------- */

VIZ.n5p3_leg = {
  ...STEP,
  title: 'A leg is two boxes and two hinges',
  eq: 'knee = hip + thigh at the hip angle  ·  foot = knee + shin at (hip + knee) angle',
  note: 'Seen from the side. Each joint is a hinge: its axis points straight out of the screen, so the leg can only swing in this flat picture. Change the angles. The foot turns green when it touches the ground (height 0 or below).',
  h: 360,
  params: [
    { k: 'hip', label: 'Hip angle', min: -60, max: 60, val: 30, step: 1, unit: '°' },
    { k: 'knee', label: 'Knee angle', min: -120, max: 0, val: -30, step: 1, unit: '°' },
    { k: 'H', label: 'Hip height', min: 0.5, max: 0.9, val: 0.8, step: 0.01, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const H = Number(P.H), p = legPoints(H, 0.4, 0.4, Number(P.hip), Number(P.knee));
    c.resize(); c.bg(); c.view(-0.75, 0.95, -0.12, 1.05, true);
    ground(c, -0.75, 0.95);
    box(c, -0.6, H, 0.6, 0.12, 'rgba(88,166,255,.35)', BACK);
    c.txt(c.X(-0.3), c.Y(H + 0.12) - 18, 'torso', BACK, 12, 'center');
    c.path([[0, H], [p.kx, p.ky]], '#d0d7e2', 7); c.path([[p.kx, p.ky], [p.fx, p.fy]], '#d0d7e2', 7);
    for (const [x, y, n] of [[0, H, 'hip'], [p.kx, p.ky, 'knee']] as [number, number, string][]) {
      c.dot(x, y, 8, GOLD); c.dot(x, y, 3, '#0b0f16');
      c.txt(c.X(x) + 13, c.Y(y) - 7, n, GOLD, 12, 'left');
    }
    const touch = p.fy <= 0;
    c.dot(p.fx, Math.max(p.fy, -0.1), 7, touch ? UP : FORCE);
    c.txt(c.X(p.fx) + 12, c.Y(Math.max(p.fy, -0.1)) - 22, touch ? 'foot: touching' : `foot: ${(p.fy * 100).toFixed(1)} cm up`, touch ? UP : FORCE, 12, 'left');
    c.txt(c.X(-0.72), c.Y(0.2), '⊙ = hinge axis,', MUTED, 11, 'left'); c.txt(c.X(-0.72), c.Y(0.2) + 15, 'out of the screen', MUTED, 11, 'left');
  },
  stats(_S: any, P: any) {
    const p = legPoints(Number(P.H), 0.4, 0.4, Number(P.hip), Number(P.knee));
    return [['Knee height', `${p.ky.toFixed(3)} m`], ['Foot height', `${p.fy.toFixed(3)} m`], ['Touching?', p.fy <= 0 ? 'yes' : 'no']];
  },
};

VIZ.n5p3_torque = {
  ...STEP,
  title: 'Gravity twists a hanging leg',
  eq: 'torque = weight × sideways distance = m g d sin θ',
  note: 'A leg segment hangs from a pin at the top. Its weight acts at its centre of mass, d from the pin. Only the sideways distance between the pin and the weight\'s line (dashed) turns it. Hanging straight down there is no twist at all.',
  h: 340,
  params: [
    { k: 'th', label: 'Angle θ from straight down', min: 0, max: 90, val: 30, step: 1, unit: '°' },
    { k: 'm', label: 'Mass m', min: 0.5, max: 4, val: 2, step: 0.5, unit: ' kg' },
    { k: 'd', label: 'Distance d to centre of mass', min: 0.1, max: 0.5, val: 0.5, step: 0.05, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const th = rad(Number(P.th)), m = Number(P.m), d = Number(P.d), x = d * Math.sin(th), y = -d * Math.cos(th);
    c.resize(); c.bg(); c.view(-0.35, 0.75, -0.75, 0.12, true);
    c.path([[-0.2, 0], [0.2, 0]], MUTED, 3); c.dot(0, 0, 6, GOLD);
    c.path([[0, 0], [x, y]], '#d0d7e2', 6); c.dot(x, y, 9, LESSON);
    const ctx = c.ctx; ctx.save(); ctx.setLineDash([5, 5]); c.path([[0, 0], [0, -0.7]], MUTED, 1.2); ctx.restore();
    arrow(c, x, y - 0.03, x, y - 0.06 * m - 0.08, RED, `weight ${(m * G).toFixed(1)} N`, 3, 1);
    if (x > 0.02) { c.path([[0, y], [x, y]], UP, 2.5); c.txt(c.X(x / 2), c.Y(y) - 20, `${x.toFixed(3)} m`, UP, 12, 'center'); }
  },
  stats(_S: any, P: any) {
    const m = Number(P.m), d = Number(P.d), deg = Number(P.th);
    return [['Sideways distance', `d sin θ = ${(d * Math.sin(rad(deg))).toFixed(3)} m`], ['Torque', `${(m * G).toFixed(2)} × ${(d * Math.sin(rad(deg))).toFixed(3)} = ${gravTorque(m, d, deg).toFixed(3)} N·m`]];
  },
};

VIZ.n5p3_pendulum = {
  ...STEP,
  title: 'Measure a swing, compare with the formula',
  eq: 'all mass at the end: T = 2π √(L / g)  ·  uniform stick: T = 2π √(2L / 3g)',
  note: 'The simulation counts the time between two swings through the middle. Small swings match the formula. Big swings take longer, because the formula assumes sin θ ≈ θ. A uniform stick swings faster than a weight on a string of the same length.',
  h: 340, autoplay: true, resetOnParam: true,
  params: [
    { k: 'L', label: 'Length L', min: 0.2, max: 2, val: 0.5, step: 0.05, unit: ' m' },
    { k: 'amp', label: 'Starting swing', min: 2, max: 80, val: 5, step: 1, unit: '°' },
    { k: 'rod', label: 'Body (0 weight on a string, 1 uniform stick)', min: 0, max: 1, val: 0, step: 1 },
  ],
  init(P: any) {
    const L = Number(P.L), rod = Number(P.rod) > 0, m = 1, d = rod ? L / 2 : L, I = rod ? (m * L * L) / 3 : m * L * L;
    return { L, rod, I, d, m, th: rad(Number(P.amp)), w: 0, t: 0, hist: [[0, rad(Number(P.amp))]], T: measuredPeriod(I, m, d, Number(P.amp)), Tf: rod ? physicalPeriod(I, m, d) : pendulumPeriod(L) };
  },
  step(S: any, dt: number) {
    const h = Math.min(dt, 0.05), n = 20, k = h / n;
    for (let i = 0; i < n; i++) { const a = (-S.m * G * S.d * Math.sin(S.th)) / S.I; S.w += 0.5 * a * k; S.th += S.w * k; S.w += 0.5 * ((-S.m * G * S.d * Math.sin(S.th)) / S.I) * k; }
    S.t += h; S.hist.push([S.t, S.th]); while (S.hist[0][0] < S.t - 4) S.hist.shift();
  },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg(); c.view(0, 20, 0, 10, true);
    // left: the pendulum, always drawn the same size on screen
    const px = 4.2, py = 9.4, len = 7.6, x = px + len * Math.sin(S.th), y = py - len * Math.cos(S.th);
    c.path([[px - 1.2, py], [px + 1.2, py]], MUTED, 3); c.dot(px, py, 5, GOLD);
    if (S.rod) c.path([[px, py], [x, y]], LESSON, 8);
    else { c.path([[px, py], [x, y]], '#d0d7e2', 1.5); c.dot(x, y, 10, LESSON); }
    c.txt(c.X(px) + 10, c.Y(py) + 8, `L = ${S.L} m`, MUTED, 11, 'left');
    // right: the angle over the last 4 seconds
    const amp = Math.max(Math.abs(S.hist[0]?.[1] ?? 0.1), 1e-3, ...S.hist.map((h: number[]) => Math.abs(h[1])));
    const tx = (t: number) => 9 + ((t - (S.t - 4)) / 4) * 10.5, ty = (a: number) => 5 + (a / amp) * 3.6;
    c.path([[9, 5], [19.5, 5]], MUTED, 1);
    c.path(S.hist.map((h: number[]) => [tx(h[0]), ty(h[1])] as [number, number]), LESSON, 2);
    c.txt(c.X(9), c.Y(9.6), 'angle, last 4 seconds', MUTED, 11, 'left');
    c.txt(c.X(19.5), c.Y(9.6), `clock ${S.t.toFixed(1)} s`, WHITE, 12, 'right');
  },
  stats(S: any) {
    return [['Formula', `${S.Tf.toFixed(4)} s`], ['Measured', `${S.T.toFixed(4)} s`], ['Difference', `${((S.T - S.Tf) * 1000).toFixed(1)} ms`]];
  },
};

VIZ.n5p3_energy = {
  ...STEP,
  title: 'Energy drift over 10,000 steps',
  eq: 'energy = ½ I ω² + m g h  ·  drift = |E_end − E_start| ÷ E_start',
  note: 'The same pendulum (2 kg, 0.5 m, started at 20°) stepped three ways for 10,000 steps. With no motors and no friction the energy should never change. Plain Euler adds energy every step. Kick-then-move wobbles. Leapfrog stays almost flat. Change the step and watch the numbers.',
  h: 320,
  params: [{ k: 'dt', label: 'Step dt', min: 0.0005, max: 0.01, val: 0.001, step: 0.0005, unit: ' s' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const dt = Number(P.dt), top = 5;
    c.resize(); c.bg(); c.view(-400, 10600, -top * 1.15, top * 1.5, false);
    c.path([[0, 0], [10000, 0]], MUTED, 1.2);
    for (const v of [-top, top]) { c.path([[0, v], [10000, v]], 'rgba(200,210,225,.15)', 1); c.txt(c.X(0) - 4, c.Y(v) - 7, `${v > 0 ? '+' : '−'}${top}%`, MUTED, 11, 'right'); }
    c.txt(c.X(10000), c.Y(0) + 6, '10,000 steps', MUTED, 11, 'right');
    const cols: Record<Method, string> = { euler: RED, semi: GOLD, leapfrog: UP };
    (['euler', 'semi', 'leapfrog'] as Method[]).forEach(mth => {
      const { es } = swing(0.5, 2, 0.5, 20, dt, 10000, mth), pts: [number, number][] = [];
      for (let i = 0; i < es.length; i += 20) pts.push([i, Math.max(-top * 1.1, Math.min(top * 1.1, 100 * (es[i] / es[0] - 1)))]);
      c.path(pts, cols[mth], 2);
      const cut = pts.find(q => Math.abs(q[1]) >= top * 1.1);
      if (cut) c.txt(c.X(cut[0]) + 8, c.Y(top * 1.1) + 6, 'plain Euler runs off the chart', RED, 12, 'left');
    });
    c.legend([['plain Euler', RED], ['kick then move', GOLD], ['leapfrog', UP]]);
  },
  stats(_S: any, P: any) {
    const dt = Number(P.dt), f = (m: Method) => `${(100 * drift(swing(0.5, 2, 0.5, 20, dt, 10000, m).es)).toPrecision(2)}%`;
    return [['Plain Euler', f('euler')], ['Kick then move', f('semi')], ['Leapfrog', f('leapfrog')]];
  },
};

VIZ.n5p3_contact = {
  ...STEP,
  title: 'A floor made of a stiff spring',
  eq: 'push up = k × depth − c × speed (only while below 0)  ·  resting depth = m g ÷ k',
  note: 'A 2 kg box is dropped from 10 cm onto a floor that pushes back like a stiff spring with a damper. Stiffer floors sink less. But a stiffer spring needs a smaller time step: past about 2 ÷ √(k/m) the box is fired off into space.',
  h: 320,
  params: [
    { k: 'k', label: 'Floor stiffness k', min: 5000, max: 200000, val: 20000, step: 5000, unit: ' N/m' },
    { k: 'dt', label: 'Step dt', min: 0.001, max: 0.03, val: 0.002, step: 0.001, unit: ' s' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const k = Number(P.k), dt = Number(P.dt), ys = dropOnSpring(2, k, 0.5, dt, 0.6);
    c.resize(); c.bg(); c.view(-0.03, 0.62, -0.035, 0.13, false);
    c.ctx.save(); c.ctx.fillStyle = 'rgba(120,130,145,.18)'; c.ctx.fillRect(c.X(0), c.Y(0), c.X(0.6) - c.X(0), c.Y(-0.035) - c.Y(0)); c.ctx.restore();
    ground(c, 0, 0.6);
    const pts: [number, number][] = ys.map((y, i) => [i * dt, Math.max(-0.034, Math.min(0.128, y))] as [number, number]).filter(p => p[0] <= 0.6);
    c.path(pts, LESSON, 2.2);
    const dep = sinkDepth(2, k); c.path([[0, -dep], [0.6, -dep]], GOLD, 1.2);
    c.txt(c.X(0.6), c.Y(-0.035) - 16, `resting depth ${(dep * 1000).toFixed(2)} mm`, GOLD, 11, 'right');
    for (const s of [0, 0.2, 0.4, 0.6]) c.txt(c.X(s), c.Y(-0.035) + 4, `${s} s`, MUTED, 11, 'center');
    c.txt(c.X(0.0) + 30, c.Y(0.128), 'height of the box bottom', MUTED, 11, 'left');
    // zoomed inset: the last part of the run, scaled to the resting depth so the sinking is visible
    const ok = ys.every(y => isFinite(y) && Math.abs(y) < 0.2);
    if (ok) {
      const x0 = 0.33, x1 = 0.6, yb = 0.035, yt = 0.11, lo = -3 * dep, hi = dep;
      const ix = (t: number) => x0 + ((t - 0.2) / 0.4) * (x1 - x0), iy = (v: number) => yb + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (yt - yb);
      box(c, x0, yb, x1 - x0, yt - yb, 'rgba(11,15,22,.9)', 'rgba(200,210,225,.3)');
      c.path([[x0, iy(0)], [x1, iy(0)]], MUTED, 1.2); c.path([[x0, iy(-dep)], [x1, iy(-dep)]], GOLD, 1.2);
      c.path(ys.map((y, i) => [i * dt, y] as [number, number]).filter(q => q[0] >= 0.2 && q[0] <= 0.6).map(q => [ix(q[0]), iy(q[1])] as [number, number]), LESSON, 2);
      c.txt(c.X(x0), c.Y(yt) - 16, 'zoomed in: ground and resting depth', MUTED, 11, 'left');
    }
    if (dt > maxStableDt(k, 2) || ys.some(y => !isFinite(y) || Math.abs(y) > 0.2)) c.txt(c.X(0.3), c.Y(0.07), 'step too big: the floor fires the box away', RED, 14, 'center');
  },
  stats(_S: any, P: any) {
    const k = Number(P.k), dt = Number(P.dt);
    return [['Resting depth m g ÷ k', `${(sinkDepth(2, k) * 1000).toFixed(3)} mm`], ['Step limit 2 ÷ √(k/m)', `${maxStableDt(k, 2).toFixed(4)} s`], ['Your step', `${dt} s`]];
  },
};

VIZ.n5p3_ramp = {
  ...STEP,
  title: 'When does the box slide?',
  eq: 'down the slope = m g sin θ  ·  friction can hold at most μ × m g cos θ  ·  slides when tan θ > μ',
  note: 'Tilt the ramp slowly. The red arrow is the part of the weight pulling the box down the slope. The green arrow is the most friction can hold back. While green is longer, the box stays put. It slides at exactly θ = arctan μ.',
  h: 340,
  params: [
    { k: 'th', label: 'Ramp angle θ', min: 0, max: 60, val: 25, step: 0.5, unit: '°' },
    { k: 'mu', label: 'Friction coefficient μ', min: 0.1, max: 1.2, val: 0.6, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const th = rad(Number(P.th)), mu = Number(P.mu), m = 2, ux = Math.cos(th), uy = Math.sin(th);
    c.resize(); c.bg(); c.view(0.2, 3.3, -0.1, 2.2, true);
    const L = 3; c.ctx.save(); c.ctx.fillStyle = 'rgba(120,130,145,.25)'; c.ctx.beginPath();
    c.ctx.moveTo(c.X(0), c.Y(0)); c.ctx.lineTo(c.X(L * ux), c.Y(0)); c.ctx.lineTo(c.X(L * ux), c.Y(L * uy)); c.ctx.closePath(); c.ctx.fill(); c.ctx.restore();
    ground(c, -0.5, 3.6);
    const s = 1.7, bx = s * ux, by = s * uy, nx = -uy, ny = ux, cx = bx + 0.15 * nx, cy = by + 0.15 * ny;
    const corners: [number, number][] = [[bx - 0.15 * ux, by - 0.15 * uy], [bx + 0.15 * ux, by + 0.15 * uy]];
    c.path([corners[0], corners[1], [corners[1][0] + 0.3 * nx, corners[1][1] + 0.3 * ny], [corners[0][0] + 0.3 * nx, corners[0][1] + 0.3 * ny], corners[0]], LESSON, 3);
    const sc = 0.07, down = m * G * Math.sin(th), hold = mu * m * G * Math.cos(th);
    if (down > 0.3) arrow(c, cx - 0.05 * nx, cy - 0.05 * ny, cx - 0.05 * nx - down * sc * ux, cy - 0.05 * ny - down * sc * uy, RED, `pull down slope ${down.toFixed(1)} N`, 3, -1);
    arrow(c, cx + 0.22 * nx, cy + 0.22 * ny, cx + 0.22 * nx + hold * sc * ux, cy + 0.22 * ny + hold * sc * uy, UP, `friction can hold ${hold.toFixed(1)} N`, 3, 1);
    const slides = Math.tan(th) > mu;
    c.txt(c.X(3.3), c.Y(2.2), slides ? 'SLIDES' : 'holds', slides ? RED : UP, 16, 'right');
  },
  stats(_S: any, P: any) {
    const mu = Number(P.mu), th = Number(P.th);
    return [['tan θ', Math.tan(rad(th)).toFixed(3)], ['Friction coefficient', mu.toFixed(2)], ['Slip angle (arctan)', `${slipAngle(mu).toFixed(2)}°`]];
  },
};

VIZ.n5p3_sine = {
  ...STEP,
  title: 'Driving a joint with a sine wave',
  eq: 'angle = A sin(2π f t + φ)  ·  A amplitude  ·  f frequency  ·  φ phase',
  note: 'Purple is joint 1, with no phase. Orange is joint 2, the same wave shifted by the phase φ. Amplitude sets how far it swings, frequency how many swings per second. A phase of 180° makes the two joints swing exactly opposite, like your two legs.',
  h: 320,
  params: [
    { k: 'A', label: 'Amplitude A', min: 5, max: 45, val: 30, step: 1, unit: '°' },
    { k: 'f', label: 'Frequency f', min: 0.5, max: 3, val: 2, step: 0.1, unit: ' Hz' },
    { k: 'phi', label: 'Phase φ of joint 2', min: 0, max: 360, val: 180, step: 15, unit: '°' },
    { k: 't', label: 'Read at time t', min: 0, max: 2, val: 0.1, step: 0.05, unit: ' s' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const A = Number(P.A), f = Number(P.f), phi = Number(P.phi), t = Number(P.t);
    c.resize(); c.bg(); c.view(-0.15, 2.05, -55, 62, false);
    c.path([[0, 0], [2, 0]], MUTED, 1.2);
    for (const s of [0, 0.5, 1, 1.5, 2]) c.txt(c.X(s), c.Y(-55) - 14, `${s} s`, MUTED, 11, 'center');
    for (const v of [-45, 45]) c.txt(c.X(0) - 4, c.Y(v) - 7, `${v}°`, MUTED, 11, 'right');
    const a: [number, number][] = [], b: [number, number][] = [];
    for (let s = 0; s <= 2.0001; s += 0.005) { a.push([s, sineCmd(A, f, 0, s)]); b.push([s, sineCmd(A, f, phi, s)]); }
    c.path(a, LESSON, 2.5); c.path(b, FORCE, 2);
    c.path([[t, -50], [t, 50]], 'rgba(230,237,243,.3)', 1);
    const v = sineCmd(A, f, 0, t); c.dot(t, v, 6, LESSON);
    c.txt(c.X(t) + 8, c.Y(v) - 20, `${v.toFixed(1)}°`, LESSON, 13, 'left');
    c.legend([['joint 1', LESSON], ['joint 2', FORCE]]);
  },
  stats(_S: any, P: any) {
    const A = Number(P.A), f = Number(P.f), t = Number(P.t);
    return [['One full swing takes', `1 ÷ f = ${(1 / f).toFixed(3)} s`], ['Joint 1 at t', `${A} × sin(2π × ${f} × ${t}) = ${sineCmd(A, f, 0, t).toFixed(2)}°`]];
  },
};

const FEET: [number, number][] = [[0.5, 0.3], [0.5, -0.3], [-0.5, -0.3], [-0.5, 0.3]];
const PATTERNS: { name: string; on: number[] }[] = [
  { name: 'all four feet down', on: [0, 1, 2, 3] },
  { name: 'one front foot lifted', on: [1, 2, 3] },
  { name: 'diagonal pair (a trot)', on: [0, 2] },
  { name: 'both front feet lifted', on: [2, 3] },
];
VIZ.n5p3_balance = {
  ...STEP,
  title: 'Balance seen from above',
  eq: 'stands still only if the centre of mass is above the shape the feet make',
  note: 'Seen from above, head to the right. Dots are feet: green means on the ground. The shaded shape joining them is the support area. Move the centre of mass (the cross). Inside the shape the creature can stand still; outside it tips. With only two feet down the shape is a thin line: it can only stay up by moving.',
  h: 340,
  params: [
    { k: 'pat', label: 'Feet down', min: 0, max: 3, val: 1, step: 1, fmt: (v: number) => PATTERNS[v].name },
    { k: 'x', label: 'Centre of mass, forward', min: -0.6, max: 0.6, val: 0.1, step: 0.01, unit: ' m' },
    { k: 'y', label: 'Centre of mass, sideways', min: -0.4, max: 0.4, val: 0.05, step: 0.01, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const pat = PATTERNS[Number(P.pat)], p: [number, number] = [Number(P.x), Number(P.y)], poly = pat.on.map(i => FEET[i]);
    c.resize(); c.bg(); c.view(-0.85, 0.85, -0.5, 0.5, true);
    box(c, -0.55, -0.2, 1.1, 0.4, 'rgba(88,166,255,.10)', 'rgba(88,166,255,.4)');
    if (poly.length >= 3) { const ctx = c.ctx; ctx.save(); ctx.fillStyle = 'rgba(63,185,80,.18)'; ctx.beginPath(); poly.forEach(([x, y], i) => i ? ctx.lineTo(c.X(x), c.Y(y)) : ctx.moveTo(c.X(x), c.Y(y))); ctx.closePath(); ctx.fill(); ctx.restore(); }
    c.path([...poly, poly[0]], UP, 2);
    FEET.forEach((f, i) => c.dot(f[0], f[1], 8, pat.on.includes(i) ? UP : 'rgba(200,210,225,.3)'));
    const ok = insideConvex(p, poly), col = ok ? WHITE : RED;
    c.path([[p[0] - 0.04, p[1]], [p[0] + 0.04, p[1]]], col, 3); c.path([[p[0], p[1] - 0.04], [p[0], p[1] + 0.04]], col, 3);
    c.txt(c.X(p[0]) + 12, c.Y(p[1]) + 6, ok ? 'stands' : 'tips over', col, 13, 'left');
    c.txt(c.X(0.8), c.Y(0.47), 'head →', MUTED, 11, 'right');
  },
  stats(_S: any, P: any) {
    const pat = PATTERNS[Number(P.pat)], ok = insideConvex([Number(P.x), Number(P.y)], pat.on.map(i => FEET[i]));
    return [['Feet down', `${pat.on.length}`], ['Centre of mass inside?', ok ? 'yes: can stand still' : 'no: tips over']];
  },
};

VIZ.n5p3_neuron = {
  ...STEP,
  title: 'One neuron: weigh, add, squash',
  eq: 's = w1 × x1 + w2 × x2 + b  ·  output = tanh(s), always between −1 and +1',
  note: 'Each input is multiplied by its weight, the products and the bias are added into s, and tanh squashes s into the range −1 to +1. On the right, the curve is tanh. Push s far out and the output stops growing: it saturates.',
  h: 330,
  params: [
    { k: 'x1', label: 'Input x1', min: -3, max: 3, val: 2, step: 0.5 },
    { k: 'x2', label: 'Input x2', min: -3, max: 3, val: 0.5, step: 0.5 },
    { k: 'w1', label: 'Weight w1', min: -2, max: 2, val: 0.5, step: 0.1 },
    { k: 'w2', label: 'Weight w2', min: -2, max: 2, val: -1, step: 0.1 },
    { k: 'b', label: 'Bias b', min: -2, max: 2, val: 0.1, step: 0.1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const x1 = Number(P.x1), x2 = Number(P.x2), w1 = Number(P.w1), w2 = Number(P.w2), b = Number(P.b), { s, out } = neuron([w1, w2], [x1, x2], b);
    c.resize(); c.bg(); c.view(0, 20, 0, 10, false);
    const wc = (w: number) => (w >= 0 ? BACK : RED);
    c.path([[2.2, 7.5], [6.5, 5]], wc(w1), 1 + 2 * Math.abs(w1)); c.path([[2.2, 2.5], [6.5, 5]], wc(w2), 1 + 2 * Math.abs(w2));
    c.dot(1.5, 7.5, 16, '#1c2333'); c.dot(1.5, 2.5, 16, '#1c2333'); c.dot(7.3, 5, 24, 'rgba(157,140,255,.35)');
    c.txt(c.X(1.5), c.Y(7.5) - 7, `${x1}`, WHITE, 13, 'center'); c.txt(c.X(1.5), c.Y(2.5) - 7, `${x2}`, WHITE, 13, 'center');
    c.txt(c.X(1.5), c.Y(7.5) - 36, 'x1', MUTED, 12, 'center'); c.txt(c.X(1.5), c.Y(2.5) + 22, 'x2', MUTED, 12, 'center');
    c.txt(c.X(4), c.Y(6.6) - 20, `× ${w1.toFixed(1)}`, wc(w1), 12, 'center'); c.txt(c.X(4), c.Y(3.4) + 6, `× ${w2.toFixed(1)}`, wc(w2), 12, 'center');
    c.txt(c.X(7.3), c.Y(5) - 7, 'Σ', WHITE, 15, 'center'); c.txt(c.X(7.3), c.Y(5) + 30, `+ b ${b.toFixed(1)}`, MUTED, 12, 'center');
    c.txt(c.X(7.3), c.Y(5) - 50, `s = ${s.toFixed(2)}`, LESSON, 13, 'center');
    // tanh panel: s in [−3, 3] → x in [11, 19]; output in [−1, 1] → y in [1.5, 8.5]
    const X = (v: number) => 15 + (v / 3) * 4, Y = (v: number) => 5 + v * 3.5;
    c.path([[11, 5], [19, 5]], MUTED, 1); c.path([[15, 1.3], [15, 8.7]], MUTED, 1);
    c.path([[11, Y(1)], [19, Y(1)]], 'rgba(200,210,225,.15)', 1); c.path([[11, Y(-1)], [19, Y(-1)]], 'rgba(200,210,225,.15)', 1);
    c.txt(c.X(11), c.Y(Y(1)) - 16, '+1', MUTED, 11, 'left'); c.txt(c.X(11), c.Y(Y(-1)) + 3, '−1', MUTED, 11, 'left');
    const curve: [number, number][] = []; for (let v = -3; v <= 3.001; v += 0.05) curve.push([X(v), Y(Math.tanh(v))]); c.path(curve, LESSON, 2.5);
    const sc = Math.max(-3, Math.min(3, s)); c.dot(X(sc), Y(Math.tanh(sc)), 7, FORCE);
    c.txt(c.X(X(sc)) + 10, c.Y(Y(Math.tanh(sc))) + 6, `output ${out.toFixed(3)}`, FORCE, 13, 'left');
    c.txt(c.X(19), c.Y(5) + 6, 's', MUTED, 11, 'right');
  },
  stats(_S: any, P: any) {
    const { s, out } = neuron([Number(P.w1), Number(P.w2)], [Number(P.x1), Number(P.x2)], Number(P.b));
    return [['s', `${P.w1} × ${P.x1} + ${P.w2} × ${P.x2} + ${P.b} = ${s.toFixed(2)}`], ['tanh(s)', out.toFixed(4)]];
  },
};

VIZ.n5p3_network = {
  ...STEP,
  title: 'Layers of neurons',
  eq: 'each line is one weight  ·  each neuron after the inputs also has one bias',
  note: 'Every neuron in a layer reads every neuron in the layer before, so every line is a weight the training must set. Blue lines are positive weights, red negative (random here). Add neurons and watch the count grow: it grows with the product of the layer sizes.',
  h: 360,
  params: [
    { k: 'a', label: 'Inputs (what it senses)', min: 2, max: 12, val: 8, step: 1 },
    { k: 'b', label: 'Hidden neurons', min: 2, max: 20, val: 16, step: 1 },
    { k: 'c', label: 'Outputs (motor targets)', min: 1, max: 8, val: 4, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const sizes = [Number(P.a), Number(P.b), Number(P.c)], r = rng(3);
    c.resize(); c.bg(); c.view(0, 10, -0.6, 10.4, false);
    const xs = [1.6, 5, 8.4], pos = sizes.map((n, l) => Array.from({ length: n }, (_, i) => [xs[l], n === 1 ? 5 : 0.4 + (9.2 * i) / (n - 1)] as [number, number]));
    for (let l = 0; l < 2; l++) for (const p of pos[l]) for (const q of pos[l + 1]) { const w = gaussian(r, 1); c.path([p, q], w >= 0 ? 'rgba(88,166,255,.35)' : 'rgba(248,81,73,.35)', 0.6 + Math.min(1.6, Math.abs(w))); }
    const rad = Math.max(3, Math.min(9, 60 / Math.max(...sizes)));
    pos.forEach((layer, l) => layer.forEach(p => c.dot(p[0], p[1], rad, [UP, LESSON, FORCE][l])));
    ['inputs', 'hidden', 'outputs'].forEach((n, l) => c.txt(c.X(xs[l]), c.Y(-0.6) - 16, n, [UP, LESSON, FORCE][l], 12, 'center'));
  },
  stats(_S: any, P: any) {
    const a = Number(P.a), b = Number(P.b), cc = Number(P.c);
    return [['Weights', `${a}×${b} + ${b}×${cc} = ${a * b + b * cc}`], ['Biases', `${b} + ${cc} = ${b + cc}`], ['Total to learn', `${paramCount([a, b, cc])}`]];
  },
};

VIZ.n5p3_slope = {
  ...STEP,
  title: 'The slope of the loss at one weight',
  eq: 'loss L(w) = (tanh(w) − t)²  ·  exact slope 2(y − t)(1 − y²)  ·  check: [L(w+h) − L(w−h)] ÷ 2h',
  note: 'The curve is the loss for every value of one weight (input x = 1, target t). The orange line touches the curve at your w with the exact slope from the chain rule. The two grey dots are w − h and w + h: the line through them is the finite-difference check. Shrink h and the two slopes agree.',
  h: 330,
  params: [
    { k: 'w', label: 'Weight w', min: -2, max: 2, val: 0.5, step: 0.05 },
    { k: 't', label: 'Target t', min: -0.8, max: 0.8, val: 0, step: 0.1 },
    { k: 'h', label: 'Check step h', min: 0.01, max: 1, val: 0.4, step: 0.01 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const w = Number(P.w), t = Number(P.t), h = Number(P.h), f = (v: number) => oneLoss(v, 1, t);
    const top = Math.max(f(-2.6), f(2.6)) * 1.3 + 0.1;
    c.resize(); c.bg(); c.view(-2.6, 2.6, -0.12 * top, top, false);
    c.path([[-2.6, 0], [2.6, 0]], MUTED, 1.2); c.path([[0, -0.05 * top], [0, 0.97 * top]], MUTED, 1);
    for (const v of [-2, -1, 1, 2]) c.txt(c.X(v), c.Y(0) + 5, `${v}`, MUTED, 11, 'center');
    c.txt(c.X(2.6), c.Y(0) + 20, 'weight w', MUTED, 11, 'right'); c.txt(c.X(0) + 6, c.Y(0.97 * top), 'loss', MUTED, 11, 'left');
    const pts: [number, number][] = []; for (let v = -2.6; v <= 2.6; v += 0.02) pts.push([v, f(v)]); c.path(pts, LESSON, 2.5);
    const g = oneGrad(w, 1, t), L0 = f(w);
    c.path([[w - 0.8, L0 - 0.8 * g], [w + 0.8, L0 + 0.8 * g]], FORCE, 2.5);
    c.dot(w - h, f(w - h), 5, '#c8d2e0'); c.dot(w + h, f(w + h), 5, '#c8d2e0');
    c.path([[w - h, f(w - h)], [w + h, f(w + h)]], 'rgba(200,210,225,.6)', 1.5);
    c.dot(w, L0, 6, FORCE);
    c.txt(c.X(w) + (g > 0 ? -14 : 14), c.Y(L0) - 30, `slope ${g.toFixed(4)}`, FORCE, 13, g > 0 ? 'right' : 'left');
  },
  stats(_S: any, P: any) {
    const w = Number(P.w), t = Number(P.t), h = Number(P.h), g = oneGrad(w, 1, t), fd = centralDiff(v => oneLoss(v, 1, t), w, h);
    return [['Exact slope (chain rule)', g.toFixed(6)], ['Finite-difference check', fd.toFixed(6)], ['Difference', Math.abs(g - fd).toExponential(1)]];
  },
};

/** The made-up landscape the evolution and descent pictures search: "distance walked" for two controller numbers. */
export function walkScore(x: number, y: number) { return 3 * Math.exp(-((x - 1.2) ** 2 + (y - 0.8) ** 2) / 0.9) + 1.3 * Math.exp(-((x + 1.1) ** 2 + (y + 1) ** 2) / 0.35); }

VIZ.n5p3_es = {
  ...STEP,
  title: 'An evolution strategy at work',
  eq: 'nudge the centre by σ × random  ·  run them all  ·  new centre = weighted average of the best quarter',
  note: 'A made-up map: brighter means the creature walks further with those two controller numbers. Grey dots are this generation\'s nudged copies; green ones are the best quarter. The white dot is the centre, moved to their rank-weighted average each generation. It climbs without ever computing a slope. Small σ creeps; large σ jumps about.',
  h: 380, autoplay: true, resetOnParam: true,
  params: [
    { k: 'pop', label: 'Population', min: 8, max: 60, val: 20, step: 4 },
    { k: 'sig', label: 'Nudge size σ', min: 0.05, max: 0.8, val: 0.3, step: 0.05 },
  ],
  init() { return { m: [-1.5, 1.3], gen: 0, t: 0, cands: [] as number[][], keep: [] as number[], trail: [[-1.5, 1.3]], r: rng(5) }; },
  step(S: any, dt: number, P: any) {
    S.t += Math.min(dt, 0.05);
    if (S.t < 0.7 || S.gen >= 40) return;
    S.t = 0; const pop = Number(P.pop), sig = Number(P.sig);
    S.cands = Array.from({ length: pop }, () => [S.m[0] + gaussian(S.r, sig), S.m[1] + gaussian(S.r, sig)]);
    const sc = S.cands.map((p: number[]) => walkScore(p[0], p[1])), keep = Math.max(1, Math.floor(pop / 4));
    S.keep = sc.map((s: number, i: number) => [s, i]).sort((a: number[], b: number[]) => b[0] - a[0]).slice(0, keep).map((p: number[]) => p[1]);
    S.m = rankAverage(S.cands, sc, keep); S.trail.push(S.m); S.gen++;
  },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg(); c.view(-2.5, 2.5, -2.2, 2.2, true);
    const ctx = c.ctx, n = 60;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = -2.5 + (5 * (i + 0.5)) / n, y = -2.2 + (4.4 * (j + 0.5)) / n, v = walkScore(x, y) / 3;
      ctx.fillStyle = `rgba(157,140,255,${(0.05 + 0.75 * v).toFixed(3)})`;
      ctx.fillRect(c.X(x - 2.5 / n), c.Y(y + 2.2 / n), c.X(5 / n) - c.X(0) + 1, c.Y(0) - c.Y(4.4 / n) + 1);
    }
    S.cands.forEach((p: number[], i: number) => c.dot(p[0], p[1], 3.5, S.keep.includes(i) ? UP : 'rgba(200,210,225,.6)'));
    c.path(S.trail, WHITE, 1.5); c.dot(S.m[0], S.m[1], 6, WHITE);
  },
  stats(S: any, P: any) {
    return [['Generation', `${S.gen}`], ['Centre walks', `${walkScore(S.m[0], S.m[1]).toFixed(2)} m`], ['Runs so far', `${S.gen * Number(P.pop)}`], ['Best possible', '3.00 m']];
  },
};

VIZ.n5p3_descent = {
  ...STEP,
  title: 'Gradient descent: step against the slope',
  eq: 'w_new = w − η × slope  ·  here L(w) = (w − 3)², slope = 2(w − 3)',
  note: 'Each orange dot is one step. The step is the learning rate η times the slope, taken downhill. Small η crawls. Around η = 0.5 it lands in one step. Past 0.5 it overshoots and zig-zags; past 1 every step overshoots further and it flies off.',
  h: 320,
  params: [
    { k: 'eta', label: 'Learning rate η', min: 0.02, max: 1.1, val: 0.1, step: 0.02 },
    { k: 'w0', label: 'Start w', min: -1, max: 2, val: 0, step: 0.5 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const eta = Number(P.eta), ws = descend(Number(P.w0), eta, 12);
    c.resize(); c.bg(); c.view(-1.5, 7.5, -1.5, 17, false);
    c.path([[-1.5, 0], [7.5, 0]], MUTED, 1.2);
    for (const v of [0, 3, 6]) c.txt(c.X(v), c.Y(0) + 5, `${v}`, MUTED, 11, 'center');
    c.txt(c.X(7.5), c.Y(0) + 20, 'weight w', MUTED, 11, 'right');
    const pts: [number, number][] = []; for (let v = -1.5; v <= 7.5; v += 0.05) pts.push([v, (v - 3) ** 2]); c.path(pts, LESSON, 2.5);
    const vis = ws.filter(w => w > -1.5 && w < 7.5).map(w => [w, (w - 3) ** 2] as [number, number]);
    c.path(vis, 'rgba(240,136,62,.5)', 1.2); vis.forEach((p, i) => c.dot(p[0], p[1], i === 0 ? 6 : 4, FORCE));
  },
  stats(_S: any, P: any) {
    const eta = Number(P.eta), ws = descend(Number(P.w0), eta, 12);
    return [['After step 1', ws[1].toFixed(3)], ['After 12 steps', Math.abs(ws[12]) > 1e4 ? 'flew off' : ws[12].toFixed(3)], ['Gap to 3 shrinks by ×', `|1 − 2η| = ${Math.abs(1 - 2 * eta).toFixed(2)}`]];
  },
};

VIZ.n5p3_kink = {
  ...STEP,
  title: 'Contact gives the gradient nothing to hold',
  eq: 'toy: distance = 0.1 × (reach − 3 cm) if the foot reaches the ground, else 0',
  note: 'A toy, not your creature. If the leg does not reach the floor, nothing moves: the purple line is flat, so its slope is zero and gradient descent has no idea which way to go. Average over random nudges of size σ (orange) and the flat part gets a gentle slope that points the right way. That is what evolution and policy gradients feel.',
  h: 320,
  params: [
    { k: 'w', label: 'Leg reach', min: 0, max: 6, val: 1.5, step: 0.1, unit: ' cm' },
    { k: 's', label: 'Nudge size σ', min: 0, max: 2, val: 1, step: 0.1, unit: ' cm' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const w = Number(P.w), s = Number(P.s);
    c.resize(); c.bg(); c.view(-0.3, 6.3, -0.04, 0.36, false);
    c.path([[0, 0], [6, 0]], MUTED, 1.2);
    for (const v of [0, 1, 2, 3, 4, 5, 6]) c.txt(c.X(v), c.Y(0) + 5, `${v}`, MUTED, 11, 'center');
    c.txt(c.X(6.2), c.Y(0) + 20, 'leg reach, cm', MUTED, 11, 'right'); c.txt(c.X(0), c.Y(0.35), 'distance, m', MUTED, 11, 'left');
    const a: [number, number][] = [], b: [number, number][] = [];
    for (let v = 0; v <= 6.001; v += 0.05) { a.push([v, pushDist(v)]); b.push([v, smoothedPush(v, s)]); }
    c.path(a, LESSON, 2.5); if (s > 0) c.path(b, FORCE, 2);
    c.dot(w, pushDist(w), 6, LESSON);
    c.legend([['hard contact', LESSON], ['averaged over nudges', FORCE]]);
  },
  stats(_S: any, P: any) {
    const w = Number(P.w), s = Number(P.s);
    return [['Slope, hard contact', centralDiff(pushDist, w, 1e-3).toFixed(3)], ['Slope, averaged', centralDiff(v => smoothedPush(v, s), w, 1e-3).toFixed(3)]];
  },
};

/** Made-up learning curves for the fair-comparison picture: distance after s million simulated steps, for one seed. */
export function curve(method: 'es' | 'grad', seed: number, s: number) {
  const r = rng(seed * 7919 + (method === 'es' ? 101 : 202)); r(); r(); r();
  const a = 0.8 + 0.4 * r(), stall = method === 'grad' && r() < 0.3;
  return method === 'es' ? 6 * a * (1 - Math.exp(-s / 12)) : (stall ? 2.2 * a : 7.5 * a) * (1 - Math.exp(-s / 4));
}
VIZ.n5p3_seeds = {
  ...STEP,
  title: 'Several seeds, median and spread',
  eq: 'x axis: simulated steps for both  ·  line = median over seeds  ·  band = worst to best seed',
  note: 'Made-up curves, to show the idea. Each thin line is one seed. The thick line is the median and the band runs from the worst seed to the best. With one seed you might show a lucky run. Note that some gradient seeds stall low: the best run alone would hide that.',
  h: 340,
  params: [{ k: 'n', label: 'Seeds per method', min: 1, max: 9, val: 5, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const n = Number(P.n);
    c.resize(); c.bg(); c.view(-2, 42, -0.6, 10, false);
    c.path([[0, 0], [40, 0]], MUTED, 1.2);
    for (const v of [0, 10, 20, 30, 40]) c.txt(c.X(v), c.Y(0) + 5, `${v}M`, MUTED, 11, 'center');
    c.txt(c.X(40), c.Y(0) + 20, 'simulated steps', MUTED, 11, 'right'); c.txt(c.X(0), c.Y(9.8), 'distance, m', MUTED, 11, 'left');
    (['es', 'grad'] as const).forEach((m, k) => {
      const col = k ? FORCE : BACK, xs = Array.from({ length: 41 }, (_, i) => i);
      const runs = Array.from({ length: n }, (_, sd) => xs.map(x => curve(m, sd + 1, x)));
      const lo = xs.map((_, i) => Math.min(...runs.map(r => r[i]))), hi = xs.map((_, i) => Math.max(...runs.map(r => r[i])));
      const ctx = c.ctx; ctx.save(); ctx.fillStyle = k ? 'rgba(240,136,62,.15)' : 'rgba(88,166,255,.15)'; ctx.beginPath();
      xs.forEach((x, i) => (i ? ctx.lineTo(c.X(x), c.Y(hi[i])) : ctx.moveTo(c.X(x), c.Y(hi[i])))); for (let i = 40; i >= 0; i--) ctx.lineTo(c.X(i), c.Y(lo[i])); ctx.closePath(); ctx.fill(); ctx.restore();
      runs.forEach(r => c.path(xs.map((x, i) => [x, r[i]] as [number, number]), k ? 'rgba(240,136,62,.35)' : 'rgba(88,166,255,.35)', 1));
      c.path(xs.map((x, i) => [x, median(runs.map(r => r[i]))] as [number, number]), col, 3);
    });
    c.legend([['evolution', BACK], ['gradients', FORCE]]);
  },
  stats(_S: any, P: any) {
    const n = Number(P.n), f = (m: 'es' | 'grad') => { const e = Array.from({ length: n }, (_, s) => curve(m, s + 1, 40)); return `median ${median(e).toFixed(1)} m, ${Math.min(...e).toFixed(1)} to ${Math.max(...e).toFixed(1)}`; };
    return [['Evolution at 40M', f('es')], ['Gradients at 40M', f('grad')]];
  },
};
