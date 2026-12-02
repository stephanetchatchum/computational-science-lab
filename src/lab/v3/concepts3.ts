/**
 * Concept visuals for the core path, stage 3 (Numerical Methods and Dynamical Modelling).
 * Every number shown is computed here by the same formula the guide asks for.
 */
import { VIZ, type VizCtx } from '../../content/legacy/viz.js';
import { begin, fit, heat, orbit, start3d, type V3 } from '../viz3d';

const STEP = { kind: 'step' } as const;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function rand(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ==================================================================== n3p1 · solvers and the flyby */

type State6 = [number, number, number, number, number, number];
/** Toy units: G = M = 1, so the circular speed at radius r is sqrt(1/r). */
const grav = (y: State6): State6 => {
  const r = Math.hypot(y[0], y[1], y[2]) || 1e-9, k = -1 / (r * r * r);
  return [y[3], y[4], y[5], k * y[0], k * y[1], k * y[2]];
};
const axpy = (a: State6, k: number, b: State6): State6 => a.map((v, i) => v + k * b[i]) as State6;

export function stepEuler(y: State6, dt: number): State6 { return axpy(y, dt, grav(y)); }
export function stepRK4(y: State6, dt: number): State6 {
  const k1 = grav(y), k2 = grav(axpy(y, dt / 2, k1)), k3 = grav(axpy(y, dt / 2, k2)), k4 = grav(axpy(y, dt, k3));
  return y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as State6;
}
export const energy = (y: State6) => 0.5 * (y[3] ** 2 + y[4] ** 2 + y[5] ** 2) - 1 / Math.hypot(y[0], y[1], y[2]);

VIZ.solverrace = {
  ...STEP,
  title: 'Euler spirals away; RK4 stays on the circle',
  eq: 'RK4: y + dt/6 · (k₁ + 2k₂ + 2k₃ + k₄)',
  note: 'Both start on the exact circular orbit at radius 5, speed √0.2. Same step size, same physics. Watch the energy readings: Euler gains energy out of nothing, which is why it drifts outward. Drag to turn.',
  h: 340,
  autoplay: true,
  resetOnParam: true,
  params: [{ k: 'dt', label: 'Time step', min: 0.01, max: 0.4, val: 0.15, step: 0.01 }],
  init(_P: any, c: VizCtx) {
    const v = Math.sqrt(0.2);
    const y0: State6 = [5, 0, 0, 0, v, 0];
    return { ...start3d(c, { dist: fit(8), pitch: 0.5, yaw: 0.3 }), e: [...y0] as State6, r: [...y0] as State6, te: [] as V3[], tr: [] as V3[], e0: energy(y0) };
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const h = Number(P.dt) || 0.15;
    const n = Math.min(90, Math.ceil((dt * 45) / h));
    for (let i = 0; i < n; i++) { S.e = stepEuler(S.e, h); S.r = stepRK4(S.r, h); }
    S.te.push([S.e[0], S.e[1], S.e[2]]); S.tr.push([S.r[0], S.r[1], S.r[2]]);
    if (S.te.length > 900) { S.te.shift(); S.tr.shift(); }
  },
  draw(c: VizCtx, S: any) {
    const s = begin(c, S);
    const exact: V3[] = [];
    for (let i = 0; i <= 72; i++) { const a = (i / 72) * 2 * Math.PI; exact.push([5 * Math.cos(a), 5 * Math.sin(a), 0]); }
    s.line(exact, 'rgba(150,175,200,.45)', 1.4);
    s.dot([0, 0, 0], 6, '#f0d060', 12);
    s.line(S.te, '#f85149', 1.6);
    s.line(S.tr, '#3fb950', 1.8);
    s.dot([S.e[0], S.e[1], S.e[2]], 4, '#f85149', 8);
    s.dot([S.r[0], S.r[1], S.r[2]], 4, '#3fb950', 8);
    s.render();
  },
  stats(S: any) {
    const re = Math.hypot(S.e[0], S.e[1], S.e[2]), rr = Math.hypot(S.r[0], S.r[1], S.r[2]);
    return [
      ['Euler radius', re.toFixed(3), ''],
      ['RK4 radius', rr.toFixed(3), ''],
      ['Euler energy drift', (((energy(S.e) - S.e0) / Math.abs(S.e0)) * 100).toFixed(2), ' %'],
      ['RK4 energy drift', (((energy(S.r) - S.e0) / Math.abs(S.e0)) * 100).toFixed(4), ' %'],
    ] as [string, string | number, string?][];
  },
};

VIZ.orderplot = {
  ...STEP,
  title: 'Order one, two and four, measured',
  eq: "error ∝ dtᵖ, so the log-log slope is p",
  note: 'Computed live on y′ = −y, whose exact answer at t = 1 is 1/e. The fitted slopes are the numbers your test demands: 1, 2 and 4 to within 0.05. Below about 1e−12 the curves flatten because floating point runs out of digits.',
  h: 310,
  init() { return {}; },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg();
    c.view(-3.1, -0.6, -14, 0);
    c.grid(); c.axes('log₁₀ dt', 'log₁₀ error'); c.ticks();
    const exact = Math.exp(-1);
    const run = (kind: 'e' | 'm' | 'r', dt: number) => {
      let y = 1; const n = Math.round(1 / dt);
      for (let i = 0; i < n; i++) {
        if (kind === 'e') y += dt * -y;
        else if (kind === 'm') { const k1 = -y, k2 = -(y + (dt / 2) * k1); y += dt * k2; }
        else { const k1 = -y, k2 = -(y + (dt / 2) * k1), k3 = -(y + (dt / 2) * k2), k4 = -(y + dt * k3); y += (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4); }
      }
      return Math.abs(y - exact);
    };
    const cols = { e: '#f85149', m: '#f0883e', r: '#3fb950' } as const;
    const slopes: Record<string, number> = {};
    for (const kind of ['e', 'm', 'r'] as const) {
      const pts: [number, number][] = [];
      for (let k = 1; k <= 3; k += 0.2) {
        const dt = 10 ** -k;
        pts.push([-k, Math.log10(Math.max(run(kind, dt), 1e-17))]);
      }
      c.path(pts, cols[kind], 2);
      const fit3 = pts.slice(0, 6);
      const n = fit3.length, mx = fit3.reduce((a, p) => a + p[0], 0) / n, my = fit3.reduce((a, p) => a + p[1], 0) / n;
      slopes[kind] = fit3.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / fit3.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    }
    c.legend([['Euler', cols.e], ['midpoint', cols.m], ['RK4', cols.r]]);
    S.slopes = slopes;
  },
  stats(S: any) {
    const s = S.slopes ?? {};
    return [
      ['Euler slope', (s.e ?? 0).toFixed(2), ' (want 1)'],
      ['Midpoint slope', (s.m ?? 0).toFixed(2), ' (want 2)'],
      ['RK4 slope', (s.r ?? 0).toFixed(2), ' (want 4)'],
    ] as [string, string | number, string?][];
  },
};

/** Analytic hyperbolic deflection: sin(δ/2) = 1 / (1 + r_p v² / (G m)). Verified at 92.3°, 49.6°, 30.9°. */
export const turnAngle = (v: number, rp: number, m = 0.05) => (2 * Math.asin(1 / (1 + (rp * v * v) / m)) * 180) / Math.PI;

VIZ.slingshot = {
  ...STEP,
  title: 'The planet gives nothing; the change of frame does',
  eq: 'sin(δ/2) = 1 / (1 + r_p v² / G m)',
  note: 'Seen from the planet the probe leaves at exactly the speed it arrived, only turned. Seen from the Sun the planet is moving, so that turn is a speed gain. The gain can never be more than twice the planet speed, which is the check in your test.',
  h: 330,
  params: [
    { k: 'v', label: 'Approach speed (planet frame)', min: 0.2, max: 1.2, val: 0.6, step: 0.02 },
    { k: 'rp', label: 'Closest distance', min: 0.08, max: 0.6, val: 0.192, step: 0.002 },
    { k: 'vp', label: 'Planet speed', min: 0.1, max: 1, val: 0.5, step: 0.02 },
  ],
  init(_P: any, c: VizCtx) { return { ...start3d(c, { dist: fit(1.5), pitch: 0.34, yaw: 0.55 }) }; },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    const deg = turnAngle(P.v, P.rp);
    const th = (deg * Math.PI) / 180;
    s.floor(1.2, 6);
    s.dot([0, 0, 0], 8, '#58a6ff', 14);
    s.txt([0, 0, 0.22], 'planet', '#58a6ff');
    // Incoming along +x, outgoing turned by δ in the plane.
    const inPts: V3[] = [], outPts: V3[] = [];
    for (let i = 0; i <= 30; i++) { const t = i / 30; inPts.push([-1.3 + 1.3 * t, P.rp, 0]); }
    for (let i = 0; i <= 30; i++) {
      const t = (i / 30) * 1.3;
      outPts.push([t * Math.cos(th), P.rp + t * Math.sin(th), 0]);
    }
    s.line(inPts, 'rgba(160,185,210,.9)', 2);
    s.line(outPts, '#f0883e', 2.4);
    s.arrow([0, -0.55, 0], [P.vp, -0.55, 0], '#3fb950');
    s.txt([P.vp / 2, -0.72, 0], 'planet motion', '#3fb950');
    // Sun-frame speeds: add the planet velocity to the planet-frame velocity.
    const outSun = Math.hypot(P.v * Math.cos(th) + P.vp, P.v * Math.sin(th));
    S.deg = deg; S.gain = outSun - Math.abs(P.v - P.vp); S.inSun = Math.abs(P.v - P.vp); S.outSun = outSun;
    s.render();
  },
  stats(S: any, P: any) {
    return [
      ['Turn angle', (S.deg ?? 0).toFixed(1), '°'],
      ['Speed in, Sun frame', (S.inSun ?? 0).toFixed(3), ''],
      ['Speed out, Sun frame', (S.outSun ?? 0).toFixed(3), ''],
      ['Gain (limit 2·vₚ)', `${(S.gain ?? 0).toFixed(3)} ≤ ${(2 * P.vp).toFixed(2)}`, ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n3p3 · cholera */

/** R0 for SIWR: person-to-person plus the water route. Verified: 2.0 for the guide's test parameters. */
export const r0siwr = (bI: number, bW: number, g: number, xi: number, d: number) => bI / g + (bW * xi) / (g * d);

VIZ.siwr = {
  ...STEP,
  title: 'The water is what makes cholera different',
  eq: 'R₀ = β_I/γ + β_W·ξ/(γ·δ)',
  note: 'Two routes to a new infection: straight from a sick person, or through water that stays contaminated for days. Turn the water route off and the outbreak dies even though nothing about the people changed. That is why chlorination works.',
  h: 320,
  autoplay: true,
  params: [
    { k: 'bI', label: 'Person to person β_I', min: 0, max: 0.6, val: 0.25, step: 0.01 },
    { k: 'bW', label: 'Through water β_W', min: 0, max: 1.2, val: 0.5, step: 0.02 },
    { k: 'delta', label: 'Bacteria decay δ', min: 0.05, max: 1.2, val: 0.2, step: 0.05, unit: ' /day' },
  ],
  init() { return { S: 0.9999, I: 1e-4, W: 0, R: 0, hist: [] as [number, number][], t: 0 }; },
  step(St: any, dt: number, P: any) {
    const g = 0.25, xi = 0.1;
    const h = Math.min(dt * 12, 0.5);
    for (let k = 0; k < 4; k++) {
      const inf = P.bI * St.S * St.I + P.bW * St.S * St.W;
      const dS = -inf, dI = inf - g * St.I, dW = xi * St.I - P.delta * St.W, dR = g * St.I;
      St.S += dS * h / 4; St.I += dI * h / 4; St.W += dW * h / 4; St.R += dR * h / 4;
    }
    St.t += h;
    St.hist.push([St.t, St.I]);
    if (St.hist.length > 700) St.hist.shift();
    if (St.t > 220) { St.S = 0.9999; St.I = 1e-4; St.W = 0; St.R = 0; St.t = 0; St.hist = []; }
  },
  draw(c: VizCtx, St: any, P: any) {
    c.resize(); c.bg();
    c.view(0, 220, 0, Math.max(0.08, Math.max(...St.hist.map((p: [number, number]) => p[1]), 0.02) * 1.25));
    c.grid(); c.axes('days', 'fraction infected'); c.ticks();
    c.path(St.hist, '#f85149', 2.2);
    const R0 = r0siwr(P.bI, P.bW, 0.25, 0.1, P.delta);
    c.chip(14, 20, `R₀ = ${R0.toFixed(2)}`, R0 > 1 ? '#f85149' : '#3fb950');
    c.bar(14, 44, 120, 9, Math.min(St.W / 0.06, 1), '#58a6ff', 'bacteria in water');
  },
  stats(_St: any, P: any) {
    const R0 = r0siwr(P.bI, P.bW, 0.25, 0.1, P.delta);
    return [
      ['R₀ total', R0.toFixed(2), ''],
      ['via people', (P.bI / 0.25).toFixed(2), ''],
      ['via water', ((P.bW * 0.1) / (0.25 * P.delta)).toFixed(2), ''],
      ['Outbreak', R0 > 1 ? 'grows' : 'dies out', ''],
    ] as [string, string | number, string?][];
  },
};

VIZ.watertown = {
  ...STEP,
  title: 'Cases follow the pipes, days later',
  eq: 'bacteria move along the network; infection follows with a delay',
  note: 'One well is contaminated. Watch the pipes stain downstream and the houses sicken after a delay of days, not instantly. That delay is the model’s signature, and where to chlorinate is decided by this picture.',
  h: 340,
  autoplay: true,
  params: [{ k: 'flow', label: 'Flow along pipes', min: 0.05, max: 1, val: 0.35, step: 0.05 }],
  init(_P: any, c: VizCtx) {
    const S: any = { ...start3d(c, { dist: fit(4.2), pitch: 0.5, yaw: 0.5, target: [0, 0, 0.3] }) };
    const r = rand(3);
    S.nodes = Array.from({ length: 9 }, (_, i) => ({
      p: [(i % 3) * 2.4 - 2.4, Math.floor(i / 3) * 2.4 - 2.4, 0] as V3,
      w: i === 0 ? 1 : 0, inf: 0, houses: 3 + Math.floor(r() * 3),
    }));
    S.edges = [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [5, 8], [6, 7], [7, 8]] as [number, number][];
    return S;
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const h = Math.min(dt, 0.1);
    const next = S.nodes.map((n: any) => n.w);
    for (const [a, b] of S.edges) {
      const f = P.flow * (S.nodes[a].w - S.nodes[b].w) * h;
      next[a] -= f; next[b] += f;
    }
    S.nodes.forEach((n: any, i: number) => {
      n.w = Math.max(0, next[i] * (1 - 0.06 * h));
      n.inf += (n.w * 0.9 - n.inf * 0.25) * h;
      n.inf = clamp(n.inf, 0, 1);
    });
    S.t += h;
    if (S.t > 40) { S.nodes.forEach((n: any, i: number) => { n.w = i === 0 ? 1 : 0; n.inf = 0; }); S.t = 0; }
  },
  draw(c: VizCtx, S: any) {
    const s = begin(c, S);
    s.floor(3.6, 6);
    for (const [a, b] of S.edges) {
      const w = (S.nodes[a].w + S.nodes[b].w) / 2;
      s.seg(S.nodes[a].p, S.nodes[b].p, heat(clamp(w * 2, 0, 1), 0.3 + 0.6 * clamp(w * 2, 0, 1)), 2 + 3 * clamp(w * 2, 0, 1));
    }
    for (const n of S.nodes) {
      s.dot(n.p, 6, heat(clamp(n.w * 2, 0, 1), 0.95), 8);
      for (let k = 0; k < n.houses; k++) {
        const a = (k / n.houses) * 2 * Math.PI;
        const hp: V3 = [n.p[0] + 0.55 * Math.cos(a), n.p[1] + 0.55 * Math.sin(a), 0.18];
        s.dot(hp, 3.2, n.inf > 0.25 ? '#f85149' : 'rgba(190,210,230,.8)', n.inf > 0.25 ? 8 : 0);
      }
    }
    s.render();
  },
  stats(S: any) {
    const sick = S.nodes.filter((n: any) => n.inf > 0.25).length;
    return [
      ['Day', (S.t ?? 0).toFixed(0), ''],
      ['Communities sick', sick, ' of 9'],
      ['Worst well', Math.max(...S.nodes.map((n: any) => n.w)).toFixed(2), ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n3p4 · stiffness */

VIZ.stiffness = {
  ...STEP,
  title: 'Past the limit, explicit Euler does not get worse: it explodes',
  eq: 'explicit Euler is stable only while dt < 2/k',
  note: 'Solving y′ = −k y. The green curve is implicit, stable at any step. The red one is explicit: nudge the step above 2/k and it diverges within a few dozen steps. Verified: for k = 1000 the limit is dt = 0.002.',
  h: 310,
  params: [
    { k: 'k', label: 'Decay rate k', min: 50, max: 2000, val: 1000, step: 50 },
    { k: 'ratio', label: 'Step, as a fraction of the limit', min: 0.2, max: 1.6, val: 1.1, step: 0.02 },
  ],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg();
    const limit = 2 / P.k, dt = limit * P.ratio;
    const n = 60;
    let ye = 1, yi = 1;
    const pe: [number, number][] = [[0, 0]], pi: [number, number][] = [[0, 0]];
    for (let i = 1; i <= n; i++) {
      ye = ye + dt * -P.k * ye;
      yi = yi / (1 + P.k * dt);
      pe.push([i, Math.log10(Math.max(Math.abs(ye), 1e-12))]);
      pi.push([i, Math.log10(Math.max(Math.abs(yi), 1e-12))]);
    }
    const hi = Math.max(2, ...pe.map(p => p[1]));
    c.view(0, n, -12, hi);
    c.grid(); c.axes('step number', 'log₁₀ |y|'); c.ticks();
    c.path(pi, '#3fb950', 2.2);
    c.path(pe, '#f85149', 2.2);
    c.legend([['implicit', '#3fb950'], ['explicit', '#f85149']]);
    S.limit = limit; S.dt = dt; S.ye = ye;
  },
  stats(S: any, _P: any) {
    return [
      ['Stability limit 2/k', (S.limit ?? 0).toExponential(2), ''],
      ['Your step', (S.dt ?? 0).toExponential(2), ''],
      ['Explicit after 60 steps', Math.abs(S.ye ?? 0) > 1e6 ? 'diverged' : Math.abs(S.ye ?? 0).toExponential(1), ''],
      ['Implicit', 'stable', ''],
    ] as [string, string | number, string?][];
  },
};

VIZ.resistance = {
  ...STEP,
  title: 'Breeding the strain that ignores your drug',
  eq: 'each strain grows logistically, mutates, and is killed in proportion to the drug it feels',
  note: 'Blue is the sensitive strain, orange the resistant one. Give one drug steadily and you clear the blue and breed the orange. Cycle the drugs and the resistant strain, which pays a cost for its resistance, keeps losing ground.',
  h: 320,
  autoplay: true,
  params: [
    { k: 'mode', label: 'Schedule: 0 none, 1 mono, 2 cycling', min: 0, max: 2, val: 1, step: 1 },
    { k: 'cost', label: 'Fitness cost of resistance', min: 0, max: 0.3, val: 0.12, step: 0.01 },
  ],
  init() { return { s: 1e6, r: 1e3, hist: [] as [number, number, number][], t: 0 }; },
  step(St: any, dt: number, P: any) {
    const K = 1e9, g = 0.8, mu = 1e-6;
    const h = Math.min(dt * 2, 0.2);
    const drugA = P.mode === 0 ? 0 : P.mode === 1 ? 1 : (Math.floor(St.t / 6) % 2 === 0 ? 1 : 0);
    const drugB = P.mode === 2 ? 1 - drugA : 0;
    const total = St.s + St.r;
    const room = Math.max(0, 1 - total / K);
    const killS = 1.6 * drugA + 1.6 * drugB;
    const killR = 0.05 * drugA + 1.6 * drugB;
    const ds = g * St.s * room - killS * St.s - mu * St.s + mu * St.r;
    const dr = (g - P.cost) * St.r * room - killR * St.r + mu * St.s - mu * St.r;
    St.s = Math.max(1, St.s + ds * h); St.r = Math.max(1, St.r + dr * h);
    St.t += h;
    St.hist.push([St.t, Math.log10(St.s), Math.log10(St.r)]);
    if (St.hist.length > 700) St.hist.shift();
    if (St.t > 36) { St.s = 1e6; St.r = 1e3; St.t = 0; St.hist = []; }
  },
  draw(c: VizCtx, St: any) {
    c.resize(); c.bg();
    c.view(0, 36, 0, 10);
    c.grid(); c.axes('days', 'log₁₀ population'); c.ticks();
    c.path(St.hist.map((h: number[]) => [h[0], h[1]] as [number, number]), '#58a6ff', 2.2);
    c.path(St.hist.map((h: number[]) => [h[0], h[2]] as [number, number]), '#f0883e', 2.2);
    c.legend([['sensitive', '#58a6ff'], ['resistant', '#f0883e']]);
  },
  stats(St: any) {
    const tot = St.s + St.r;
    return [
      ['Total', tot.toExponential(2), ''],
      ['Resistant fraction', ((100 * St.r) / tot).toFixed(1), ' %'],
      ['Day', St.t.toFixed(0), ''],
    ] as [string, string | number, string?][];
  },
};


/* ==================================================================== n3p2 · Landing on a Comet */

const G_CONST = 6.674e-11;
/** Published 67P figures: mass 9.982e12 kg, mean radius about 1650 m. */
export const surfaceGravity = (M: number, R: number) => (G_CONST * M) / (R * R);
export const escapeSpeed = (M: number, R: number) => Math.sqrt((2 * G_CONST * M) / R);

VIZ.cometbounce = {
  ...STEP,
  title: 'Gravity so weak you could walk off it',
  eq: 'g = GM/R²   ·   v_escape = √(2GM/R)   ·   bounce height = e² × drop',
  note: 'Comet 67P pulls at about 25 millionths of Earth gravity, so its escape speed is under one metre per second. Arrive a few centimetres per second too fast and the lander bounces away for an hour, which is exactly what happened to Philae in 2014.',
  h: 330,
  autoplay: true,
  resetOnParam: true,
  params: [
    { k: 'v', label: 'Touchdown speed', min: 0.01, max: 1.2, val: 0.35, step: 0.01, unit: ' m/s' },
    { k: 'e', label: 'Bounce (restitution)', min: 0, max: 0.9, val: 0.5, step: 0.05 },
  ],
  init(_P: any, c: VizCtx) {
    return { ...start3d(c, { dist: fit(2.4), pitch: 0.3, yaw: 0.5 }), h: 1.3, vz: 0, bounces: 0, trail: [] as V3[], t: 0 };
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    // Scaled so one world unit is 1000 m; g in those units.
    const g = surfaceGravity(9.982e12, 1650) / 1000;
    const speed = Number(P.v) / 1000;
    const e = Number(P.e);
    const h = Math.min(dt * 40, 0.4);
    if (S.t === 0) S.vz = -speed;
    S.vz -= g * h * 60;
    S.h += S.vz * h * 60;
    if (S.h <= 1.0) {                       // the surface, at radius 1
      S.h = 1.0;
      if (Math.abs(S.vz) > 1e-7) { S.vz = -S.vz * e; S.bounces++; }
      if (Math.abs(S.vz) < 1e-6) S.vz = 0;
    }
    S.t += h;
    S.trail.push([0, 0, S.h]);
    if (S.trail.length > 400) S.trail.shift();
    if (S.t > 90) { S.h = 1.3; S.vz = 0; S.bounces = 0; S.trail = []; S.t = 0; }
  },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    // A two-lobed comet, drawn as two spheres.
    s.sphere([0, 0, 0], 1, 'rgba(150,140,130,.6)');
    s.sphere([0.75, 0.35, 0.1], 0.55, 'rgba(140,130,120,.5)');
    s.line(S.trail, 'rgba(240,136,62,.7)', 1.6);
    s.dot([0, 0, S.h], 5, '#f0883e', 10);
    s.txt([0, 0, S.h + 0.12], 'lander', '#f0883e');
    const esc = escapeSpeed(9.982e12, 1650);
    if (Number(P.v) > esc) { s.txt([0, 0, 1.9], 'faster than escape speed', '#f85149'); }
    s.render();
  },
  stats(S: any, P: any) {
    const g = surfaceGravity(9.982e12, 1650);
    const esc = escapeSpeed(9.982e12, 1650);
    const drop = 300;                                  // metres, for the bounce-height readout
    return [
      ['Surface gravity', g.toExponential(2), ' m/s²'],
      ['Escape speed', esc.toFixed(3), ' m/s'],
      ['Bounces so far', S.bounces ?? 0, ''],
      ['Bounce from 300 m', (Number(P.e) ** 2 * drop).toFixed(0), ' m'],
    ] as [string, string | number, string?][];
  },
};

export const CONCEPTS_3 = ['solverrace', 'orderplot', 'slingshot', 'cometbounce', 'siwr', 'watertown', 'stiffness', 'resistance'] as const;
