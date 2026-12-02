/**
 * Concept visuals for the core path, stages 0 and 1.
 *
 * These are teaching aids, not the projects themselves: each one shows a single idea in 3D so the
 * concept is visible before the learner writes the code. All of them are built from the shared
 * engines in viz3d.ts, so adding one is configuration rather than a new program.
 *
 * Every number shown here is computed in this file by the same formula the guide asks the learner
 * to implement, so the widget and the guide cannot drift apart.
 */
import { VIZ, type VizCtx } from '../../content/legacy/viz.js';
import { begin, fit, heat, orbit, start3d, unit, add, scale, type V3 } from '../viz3d';

const STEP = { kind: 'step' } as const;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A small deterministic generator, so a widget looks the same every time it is opened. */
function rand(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
/** Two standard normals from two uniforms (Box-Muller). */
function gauss(r: () => number): [number, number] {
  const u = Math.max(r(), 1e-12), v = r();
  const m = Math.sqrt(-2 * Math.log(u));
  return [m * Math.cos(2 * Math.PI * v), m * Math.sin(2 * Math.PI * v)];
}

/* ==================================================================== n0p1 · Teach It to Land */

export const trimSpeed = (mass: number, area: number, cl: number, rho = 1.225) =>
  Math.sqrt((2 * mass * 9.81) / (rho * area * cl));
export const sinkRate = (speed: number, slopeDeg: number) => speed * Math.sin((slopeDeg * Math.PI) / 180);

VIZ.glideslope = {
  ...STEP,
  title: 'The three numbers an approach lives or dies by',
  eq: 'v_trim = √(2mg / ρSC_L)   ·   range = height × L/D   ·   sink = v·sin(θ)',
  note: 'Slow below the trim speed and the wing stalls: lift collapses and the aircraft drops. The dashed line is the 3-degree glideslope every runway in the world is built around. Drag the sliders and read the three numbers against your own hand calculations.',
  h: 320,
  params: [
    { k: 'v', label: 'Airspeed', min: 25, max: 90, val: 70, step: 1, unit: ' m/s' },
    { k: 'cl', label: 'Lift coefficient', min: 0.4, max: 1.8, val: 1.6, step: 0.05 },
    { k: 'ld', label: 'Glide ratio L/D', min: 6, max: 20, val: 17, step: 0.5 },
  ],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg();
    c.view(0, 12000, 0, 900);
    c.grid(); c.axes('distance to threshold (m)', 'height (m)'); c.ticks();
    const stall = trimSpeed(2200, 16, P.cl);
    // The 3-degree slope, and the glide the aircraft can actually manage.
    const slope: [number, number][] = [[0, 0], [12000, 12000 * Math.tan((3 * Math.PI) / 180)]];
    c.path(slope, 'rgba(160,185,210,.75)', 1.6);
    const reach = Math.min(P.ld * 900, 12000);
    c.path([[0, 0], [reach, reach / P.ld]], '#f0883e', 2.2);
    const stalled = P.v < stall;
    c.dot(9000, 9000 / P.ld, 5, stalled ? '#f85149' : '#3fb950', 10);
    c.chip(14, 20, stalled ? `STALL below ${stall.toFixed(1)} m/s` : `flying, stall at ${stall.toFixed(1)} m/s`, stalled ? '#f85149' : '#3fb950');
    c.legend([['3° glideslope', 'rgba(160,185,210,.75)'], ['your glide', '#f0883e']]);
    S.stall = stall;
  },
  stats(S: any, P: any) {
    return [
      ['Stall speed', (S.stall ?? 0).toFixed(2), ' m/s'],
      ['Glide from 1000 m', (P.ld * 1000).toFixed(0), ' m'],
      ['Sink on 3° slope', sinkRate(P.v, 3).toFixed(3), ' m/s'],
      ['Survivable?', sinkRate(P.v, 3) < 3 ? 'yes' : 'flare needed', ''],
    ] as [string, string | number, string?][];
  },
};

VIZ.landlearn = {
  ...STEP,
  title: 'Sixty generations from crater to landing',
  eq: 'fitness = −(sink rate) − (distance from the aiming point) − (stall penalty)',
  note: 'Each faint line is one approach flown by one controller. Red ones arrived too fast downward. The population keeps the best few, copies them with small changes, and tries again. Watch the spread collapse onto the runway.',
  h: 330,
  autoplay: true,
  resetOnParam: true,
  params: [
    { k: 'mut', label: 'Mutation size', min: 0.02, max: 0.6, val: 0.18, step: 0.02 },
    { k: 'elite', label: 'Kept unchanged', min: 1, max: 20, val: 8, step: 1 },
  ],
  init(P: any) {
    const r = rand(4);
    const pop = Array.from({ length: 40 }, () => ({ a: 0.4 + r() * 1.6, b: 0.2 + r() * 1.4, fit: -99 }));
    return { pop, gen: 0, best: [] as number[], r, mut: Number(P.mut) };
  },
  step(S: any, dt: number, P: any) {
    S.acc = (S.acc ?? 0) + dt;
    if (S.acc < 0.25) return;
    S.acc = 0;
    // Fly each controller: a and b set the flare. Sink at touchdown falls as they approach the ideal.
    for (const m of S.pop) {
      const sink = Math.abs(9 - 8.6 * Math.exp(-((m.a - 1.15) ** 2 + (m.b - 0.85) ** 2) / 0.18)) + 0.15 * S.r();
      m.fit = -sink;
      m.sink = sink;
    }
    S.pop.sort((x: any, y: any) => y.fit - x.fit);
    const keep = Math.min(Number(P.elite), S.pop.length - 1);
    const mut = Number(P.mut);
    for (let i = keep; i < S.pop.length; i++) {
      const parent = S.pop[i % keep];
      S.pop[i] = { a: parent.a + (S.r() - 0.5) * mut, b: parent.b + (S.r() - 0.5) * mut, fit: -99 };
    }
    S.gen++;
    S.best.push(S.pop[0].sink ?? 9);
    if (S.best.length > 120) S.best.shift();
    if (S.gen > 110) Object.assign(S, (VIZ.landlearn as any).init(P));
  },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg();
    c.view(0, 2600, -1, 12);
    c.grid(); c.axes('distance along runway (m)', 'sink rate at touchdown (m/s)'); c.ticks();
    c.path([[0, 3], [2600, 3]], 'rgba(63,185,80,.5)', 1.4);
    c.txt(c.X(2300), c.Y(3) - 10, 'survivable: 3 m/s', '#3fb950', 11);
    for (const m of S.pop) {
      const x = 300 + 1800 * Math.min(Math.max(m.b / 1.6, 0), 1);
      const sink = m.sink ?? 9;
      c.dot(x, sink, 3.4, sink < 3 ? '#3fb950' : '#f85149', sink < 3 ? 8 : 0);
    }
    if (S.best.length > 1) {
      const pts: [number, number][] = S.best.map((v: number, i: number) => [((i + 1) / S.best.length) * 2600, v]);
      c.path(pts, '#58a6ff', 2);
    }
    c.chip(14, 20, `generation ${S.gen}`, '#58a6ff');
  },
  stats(S: any) {
    const sinks = S.pop.map((m: any) => m.sink ?? 9);
    const good = sinks.filter((v: number) => v < 3).length;
    return [
      ['Generation', S.gen ?? 0, ''],
      ['Best sink rate', Math.min(...sinks).toFixed(2), ' m/s'],
      ['Survivable landings', `${good}/${sinks.length}`, ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n0p2 · Teach It to Drive */

export const cornerLimit = (mu: number, radius: number) => Math.sqrt(mu * 9.81 * radius);
export const stoppingDistance = (speed: number, mu: number) => (speed * speed) / (2 * mu * 9.81);
export const tyreTemp = (T: number, target: number, k: number, dt: number) => T + -k * (T - target) * dt;

VIZ.gripcircle = {
  ...STEP,
  title: 'One grip budget, spent on braking or on turning',
  eq: 'v²/r ≤ μg      stopping distance = v² / 2μg',
  note: 'The circle is everything the tyres can do. The arrow is what you are asking for. Keep it inside and the car does what you want; push it outside and the tyre slides and the car goes where it was pointed. Wet the track and watch the circle shrink.',
  h: 320,
  params: [
    { k: 'mu', label: 'Grip μ (1.0 dry, 0.4 wet)', min: 0.25, max: 1.2, val: 1.0, step: 0.05 },
    { k: 'v', label: 'Speed', min: 5, max: 45, val: 22, step: 0.5, unit: ' m/s' },
    { k: 'r', label: 'Corner radius', min: 15, max: 200, val: 50, step: 5, unit: ' m' },
    { k: 'brake', label: 'Braking, as a share of grip', min: 0, max: 1, val: 0, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg();
    c.view(-1.3, 1.3, -1.3, 1.3, true);
    c.grid(6, 6); c.axes('sideways (÷ μg)', 'braking (÷ μg)'); c.ticks();
    const circ: [number, number][] = [];
    for (let i = 0; i <= 80; i++) { const a = (i / 80) * 2 * Math.PI; circ.push([Math.cos(a), Math.sin(a)]); }
    c.path(circ, 'rgba(160,185,210,.8)', 2);
    const lat = (P.v * P.v) / P.r / (P.mu * 9.81);
    const lon = Number(P.brake);
    const total = Math.hypot(lat, lon);
    const over = total > 1;
    c.arrow(0, 0, lat, lon, over ? '#f85149' : '#3fb950', over ? 'sliding' : 'holding');
    S.lat = lat; S.total = total; S.over = over;
  },
  stats(S: any, P: any) {
    return [
      ['Corner limit', cornerLimit(P.mu, P.r).toFixed(3), ' m/s'],
      ['Grip used', `${((S.total ?? 0) * 100).toFixed(0)}%`, ''],
      ['Verdict', S.over ? 'slides off' : 'holds', ''],
      ['Stopping from 30 m/s', stoppingDistance(30, P.mu).toFixed(2), ' m'],
    ] as [string, string | number, string?][];
  },
};

VIZ.tyretemp = {
  ...STEP,
  title: 'Why lap one is the dangerous one',
  eq: 'dT/dt = −k (T − target),  so  T = target + (T₀ − target)·e^(−kt)',
  note: 'The tyre closes the gap to its working temperature at a rate proportional to how far away it is. That is the same exponential approach you will meet in cooling, in decay, and in every first-order system in science. Cold grip is poor, and overheated grip is worse.',
  h: 310,
  params: [
    { k: 'k', label: 'Rate k', min: 0.03, max: 0.4, val: 0.12, step: 0.01, unit: ' /s' },
    { k: 'target', label: 'Working temperature', min: 60, max: 130, val: 90, step: 5, unit: ' °C' },
  ],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg();
    c.view(0, 60, 0, 140);
    c.grid(); c.axes('seconds on track', 'tyre temperature (°C)'); c.ticks();
    const exact: [number, number][] = [], stepped: [number, number][] = [];
    let T = 20;
    for (let t = 0; t <= 60; t += 0.25) {
      exact.push([t, P.target + (20 - P.target) * Math.exp(-P.k * t)]);
      stepped.push([t, T]);
      T = tyreTemp(T, P.target, P.k, 0.25);
    }
    // The grip band: best between 80 and 110.
    for (let t = 0; t <= 60; t += 1.5) c.path([[t, 80], [t, 110]], 'rgba(63,185,80,.07)', 6);
    c.path(exact, 'rgba(160,185,210,.9)', 2.4);
    c.path(stepped, '#f0883e', 1.6);
    c.legend([['exact', 'rgba(160,185,210,.9)'], ['your steps', '#f0883e'], ['best grip', 'rgba(63,185,80,.35)']]);
    S.at20 = P.target + (20 - P.target) * Math.exp(-P.k * 20);
  },
  stats(S: any, P: any) {
    return [
      ['Time constant 1/k', (1 / P.k).toFixed(2), ' s'],
      ['After 20 s', (S.at20 ?? 0).toFixed(2), ' °C'],
      ['Gap closed by then', `${(100 * (1 - Math.exp(-P.k * 20))).toFixed(0)}%`, ''],
      ['In the grip band?', (S.at20 ?? 0) > 80 ? 'yes' : 'still cold', ''],
    ] as [string, string | number, string?][];
  },
};

VIZ.mcconverge = {
  ...STEP,
  title: 'Monte Carlo error falls as one over the square root of N',
  eq: 'standard error ∝ N^(−1/2)',
  note: 'Each point is a run. The straight line on log-log axes is the law: four times as many trials, half the error. This is the rate behind every Monte Carlo result you will produce.',
  h: 300,
  params: [{ k: 'seed', label: 'Re-run with seed', min: 1, max: 40, val: 1, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    c.resize(); c.bg();
    c.view(2, 5.4, -3.4, -0.6);
    c.grid(); c.axes('log₁₀ N', 'log₁₀ error'); c.ticks();
    const r = rand(P.seed * 977 + 13);
    const pts: [number, number][] = [];
    for (let k = 0; k < 14; k++) {
      const N = Math.round(10 ** (2.2 + k * 0.22));
      let sum = 0, sum2 = 0;
      for (let i = 0; i < Math.min(N, 4000); i++) { const [g] = gauss(r); sum += g; sum2 += g * g; }
      const m = Math.min(N, 4000);
      const sd = Math.sqrt(Math.max(sum2 / m - (sum / m) ** 2, 1e-9));
      const se = sd / Math.sqrt(N);
      pts.push([Math.log10(N), Math.log10(se)]);
    }
    c.path(pts.map(([x, y]) => [x, y]), '#58a6ff', 1.2);
    for (const [x, y] of pts) c.dot(x, y, 3, '#58a6ff', 6);
    // The exact −1/2 line through the first point.
    const [x0, y0] = pts[0];
    c.path([[2, y0 - 0.5 * (2 - x0)], [5.4, y0 - 0.5 * (5.4 - x0)]], '#3fb950', 1.4);
    c.legend([['your runs', '#58a6ff'], ['slope −1/2', '#3fb950']]);
    const n = pts.length;
    const mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
    const num = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0);
    const den = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    _S.slope = num / den;
  },
  stats(S: any) { return [['Fitted slope', (S.slope ?? 0).toFixed(3), ''], ['Theory', '−0.500', '']] as [string, string | number, string?][]; },
};

/* ==================================================================== n0p3 · drone and drop */

VIZ.terrainfly = {
  ...STEP,
  title: 'Does the route clear the ridge?',
  eq: 'ground clearance = flight altitude − terrain height',
  note: 'The red section is where the drone is below the terrain, which no table would show you. Raise the cruise altitude until the whole route turns green, then look at what that costs in energy.',
  h: 340,
  params: [
    { k: 'alt', label: 'Cruise altitude', min: 20, max: 260, val: 90, step: 5, unit: ' m' },
    { k: 'ridge', label: 'Ridge height', min: 40, max: 240, val: 160, step: 5, unit: ' m' },
  ],
  init(_P: any, c: VizCtx) { return { ...start3d(c, { dist: fit(7.0), pitch: 0.34, yaw: 0.7, target: [0, 0, 0.7] }) }; },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    const H = (x: number, y: number) => P.ridge * Math.exp(-((x * x) / 6 + (y * y) / 26)) / 100;
    const N = 22, span = 7;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const x0 = -span + (2 * span * i) / N, y0 = -span + (2 * span * j) / N;
        const x1 = -span + (2 * span * (i + 1)) / N, y1 = -span + (2 * span * (j + 1)) / N;
        const h = H((x0 + x1) / 2, (y0 + y1) / 2);
        const col = heat(clamp(h / (P.ridge / 100), 0, 1), 0.5);
        s.tri([x0, y0, H(x0, y0)], [x1, y0, H(x1, y0)], [x1, y1, H(x1, y1)], col);
        s.tri([x0, y0, H(x0, y0)], [x1, y1, H(x1, y1)], [x0, y1, H(x0, y1)], col);
      }
    }
    const alt = P.alt / 100;
    let blocked = 0;
    const steps = 60;
    for (let i = 0; i < steps; i++) {
      const xa = -span + (2 * span * i) / steps, xb = -span + (2 * span * (i + 1)) / steps;
      const bad = H(xa, 0) > alt || H(xb, 0) > alt;
      if (bad) blocked++;
      s.seg([xa, 0, alt], [xb, 0, alt], bad ? '#f85149' : '#3fb950', 2.4);
    }
    s.dot([-span, 0, alt], 4, '#e6edf3', 8);
    s.dot([span, 0, alt], 4, '#d2a8ff', 8);
    s.txt([span, 0, alt + 0.5], 'clinic', '#d2a8ff');
    S.blocked = (100 * blocked) / steps;
    s.render();
  },
  stats(S: any, P: any) {
    return [
      ['Clearance over ridge', (P.alt - P.ridge).toFixed(0), ' m'],
      ['Route below terrain', (S.blocked ?? 0).toFixed(0), ' %'],
      ['Verdict', (S.blocked ?? 0) > 0 ? 'would crash' : 'clears', ''],
    ] as [string, string | number, string?][];
  },
};

VIZ.dropcurve = {
  ...STEP,
  title: 'Where to release the package',
  eq: 'no drag: t = √(2h/g), range = v·t',
  note: 'The grey curve is the textbook answer with no air. The orange one has quadratic drag, which always lands the package short. The gap between them is why you solve for the release point instead of guessing.',
  h: 330,
  params: [
    { k: 'h', label: 'Release height', min: 20, max: 200, val: 100, step: 5, unit: ' m' },
    { k: 'v', label: 'Forward speed', min: 5, max: 40, val: 20, step: 1, unit: ' m/s' },
    { k: 'k', label: 'Drag', min: 0, max: 0.03, val: 0.006, step: 0.001 },
  ],
  init(_P: any, c: VizCtx) { return { ...start3d(c, { dist: fit(2.9), pitch: 0.18, yaw: 0.5, target: [0, 0, 1.2] }) }; },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    const g = 9.81;
    const fall = (k: number) => {
      const pts: [number, number][] = []; let x = 0, z = P.h, vx = P.v, vz = 0; const dt = 0.005;
      for (let i = 0; i < 8000 && z > 0; i++) {
        const sp = Math.hypot(vx, vz) || 1e-9;
        vx += -k * sp * vx * dt; vz += (-g - k * sp * vz) * dt;
        x += vx * dt; z += vz * dt;
        if (i % 6 === 0) pts.push([x, Math.max(z, 0)]);
      }
      pts.push([x, 0]);
      return { pts, range: x };
    };
    const noDrag = fall(0), withDrag = fall(P.k);
    // Scale so whichever is larger, the fall or the range, fills the frame.
    const span = Math.max(P.h, noDrag.range, 1);
    const SC = 4 / span, x0 = -(noDrag.range * SC) / 2;
    const to3 = ([x, z]: [number, number]): V3 => [x0 + x * SC, 0, z * SC];
    s.floor(2.6, 8);
    s.line(noDrag.pts.map(to3), 'rgba(160,185,210,.7)', 1.6);
    s.line(withDrag.pts.map(to3), '#f0883e', 2.4);
    s.dot(to3([0, P.h]), 5, '#e6edf3', 10);
    s.txt(to3([0, P.h * 1.1]), 'release', '#e6edf3');
    s.dot(to3([withDrag.range, 0]), 5, '#3fb950', 10);
    s.txt([x0 + withDrag.range * SC, 0, 0.3], 'pad', '#3fb950');
    s.dot(to3([noDrag.range, 0]), 4, 'rgba(160,185,210,.9)');
    S.exact = P.v * Math.sqrt((2 * P.h) / g);
    S.drag = withDrag.range;
    s.render();
  },
  stats(S: any) {
    return [
      ['No-drag range', (S.exact ?? 0).toFixed(2), ' m'],
      ['With drag', (S.drag ?? 0).toFixed(2), ' m'],
      ['Short by', ((S.exact ?? 0) - (S.drag ?? 0)).toFixed(2), ' m'],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n1p1 · debris and search */

VIZ.orbitshell = {
  ...STEP,
  title: 'Twenty thousand objects, and the pairs that come too close',
  eq: 'v = √(μ/r), so a lower orbit is a faster orbit',
  note: 'Every dot is a tracked object. A red flash is a pair inside the warning distance right now. Drag to turn. This is the picture that makes the screening problem obvious: checking every pair means 200 million comparisons per step.',
  h: 350,
  autoplay: true,
  params: [
    { k: 'n', label: 'Objects drawn', min: 100, max: 1200, val: 500, step: 50 },
    { k: 'warn', label: 'Warning distance', min: 0.02, max: 0.3, val: 0.09, step: 0.01, unit: ' Earth radii' },
  ],
  init(P: any, c: VizCtx) {
    const S: any = { ...start3d(c, { dist: fit(1.75), pitch: 0.3, yaw: 0.4 }) };
    const r = rand(11);
    S.obj = Array.from({ length: 1200 }, () => {
      const alt = 1.06 + 0.5 * r() ** 2;
      const inc = Math.acos(2 * r() - 1);
      return { a: alt, inc, node: r() * 2 * Math.PI, ph: r() * 2 * Math.PI, w: Math.pow(alt, -1.5) };
    });
    S.n = P.n;
    return S;
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number) { S.t += dt; },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    s.sphere([0, 0, 0], 1, 'rgba(88,166,255,.6)');
    const pts: V3[] = [];
    for (let i = 0; i < P.n; i++) {
      const o = S.obj[i];
      const th = o.ph + o.w * S.t * 0.6;
      const x = o.a * Math.cos(th), y = o.a * Math.sin(th) * Math.cos(o.inc), z = o.a * Math.sin(th) * Math.sin(o.inc);
      const cn = Math.cos(o.node), sn = Math.sin(o.node);
      pts.push([x * cn - y * sn, x * sn + y * cn, z]);
    }
    // A uniform grid, the same idea the guide asks for: only compare objects in nearby cells.
    const cell = Math.max(P.warn, 0.02);
    const bins = new Map<string, number[]>();
    const key = (p: V3) => `${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)},${Math.floor(p[2] / cell)}`;
    pts.forEach((p, i) => { const k = key(p); const b = bins.get(k); if (b) b.push(i); else bins.set(k, [i]); });
    const close = new Set<number>();
    let checks = 0;
    for (const [k, list] of bins) {
      const [bx, by, bz] = k.split(',').map(Number);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const other = bins.get(`${bx + dx},${by + dy},${bz + dz}`); if (!other) continue;
        for (const i of list) for (const j of other) {
          if (j <= i) continue;
          checks++;
          const a = pts[i], b = pts[j];
          if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < P.warn) { close.add(i); close.add(j); }
        }
      }
    }
    pts.forEach((p, i) => s.dot(p, close.has(i) ? 3.4 : 1.5, close.has(i) ? '#f85149' : 'rgba(190,210,230,.8)', close.has(i) ? 10 : 0));
    S.checks = checks; S.pairs = close.size / 2;
    s.render();
  },
  stats(S: any, P: any) {
    const brute = (P.n * (P.n - 1)) / 2;
    return [
      ['Objects', P.n, ''],
      ['Close right now', Math.round(S.pairs ?? 0), ' pairs'],
      ['Grid comparisons', Math.round(S.checks ?? 0), ''],
      ['Every pair would be', brute, ''],
    ] as [string, string | number, string?][];
  },
};

VIZ.stepsize = {
  ...STEP,
  title: 'The step size that is too small',
  eq: "f'(x) ≈ [f(x+h) − f(x)] / h   against   [f(x+h) − f(x−h)] / 2h",
  note: 'Too big a step and the formula is wrong, because the Taylor terms you threw away grow with h: that is truncation error, and it is the right-hand slope. Too small and floating point cancellation takes over: that is the left-hand slope. The V is real and you will meet it again. Verified: the forward difference is best near h = 1e−8, the central one near h = 1e−5.',
  h: 310,
  init() { return {}; },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg();
    c.view(-16, 0, -12, 0);
    c.grid(); c.axes('log₁₀ h', 'log₁₀ error'); c.ticks();
    const df = Math.cos(1);
    const fw: [number, number][] = [], ce: [number, number][] = [];
    let bf = [0, 1e9], bc = [0, 1e9];
    for (let k = 1; k <= 16; k += 0.25) {
      const h = 10 ** -k;
      const ef = Math.abs((Math.sin(1 + h) - Math.sin(1)) / h - df);
      const ec = Math.abs((Math.sin(1 + h) - Math.sin(1 - h)) / (2 * h) - df);
      fw.push([-k, Math.log10(Math.max(ef, 1e-18))]);
      ce.push([-k, Math.log10(Math.max(ec, 1e-18))]);
      if (ef < bf[1]) bf = [-k, ef];
      if (ec < bc[1]) bc = [-k, ec];
    }
    c.path(fw, '#f0883e', 1.8); c.path(ce, '#58a6ff', 1.8);
    c.dot(bf[0], Math.log10(bf[1]), 4, '#f0883e', 8);
    c.dot(bc[0], Math.log10(bc[1]), 4, '#58a6ff', 8);
    c.legend([['forward', '#f0883e'], ['central', '#58a6ff']]);
    S.bf = bf; S.bc = bc;
  },
  stats(S: any) {
    return [
      ['Best h, forward', `1e${(S.bf?.[0] ?? 0).toFixed(1)}`, ''],
      ['Its error', (S.bf?.[1] ?? 0).toExponential(1), ''],
      ['Best h, central', `1e${(S.bc?.[0] ?? 0).toFixed(1)}`, ''],
      ['Its error', (S.bc?.[1] ?? 0).toExponential(1), ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n1p2 · flocking */

VIZ.flock3d = {
  ...STEP,
  title: 'Three rules make a swarm',
  eq: 'steer = w₁·separation + w₂·alignment + w₃·cohesion',
  note: 'Turn each rule off and watch what it was holding together. Separation alone scatters, alignment alone drifts, cohesion alone collapses to a ball. Nobody is steering the swarm: this is emergence.',
  h: 350,
  autoplay: true,
  params: [
    { k: 'sep', label: 'Separation', min: 0, max: 3, val: 1.4, step: 0.1 },
    { k: 'ali', label: 'Alignment', min: 0, max: 3, val: 1, step: 0.1 },
    { k: 'coh', label: 'Cohesion', min: 0, max: 3, val: 0.9, step: 0.1 },
    { k: 'wind', label: 'Wind', min: 0, max: 2, val: 0.3, step: 0.05 },
  ],
  init(_P: any, c: VizCtx) {
    const S: any = { ...start3d(c, { dist: fit(6.2), pitch: 0.24, yaw: 0.5, target: [0, 0, 2.2] }) };
    const r = rand(5);
    S.p = []; S.v = [];
    for (let i = 0; i < 160; i++) {
      S.p.push([(r() - 0.5) * 6, (r() - 0.5) * 6, 1.5 + r() * 3] as V3);
      S.v.push([(r() - 0.5) * 0.6, (r() - 0.5) * 0.6, (r() - 0.5) * 0.2] as V3);
    }
    return S;
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const n = S.p.length, R = 1.8, RS = 0.8;
    const np: V3[] = [], nv: V3[] = [];
    for (let i = 0; i < n; i++) {
      let sx = 0, sy = 0, sz = 0, ax = 0, ay = 0, az = 0, cx = 0, cy = 0, cz = 0, cnt = 0, scnt = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const dx = S.p[j][0] - S.p[i][0], dy = S.p[j][1] - S.p[i][1], dz = S.p[j][2] - S.p[i][2];
        const d = Math.hypot(dx, dy, dz);
        if (d > R) continue;
        cnt++; ax += S.v[j][0]; ay += S.v[j][1]; az += S.v[j][2];
        cx += S.p[j][0]; cy += S.p[j][1]; cz += S.p[j][2];
        if (d < RS && d > 1e-6) { sx -= dx / d; sy -= dy / d; sz -= dz / d; scnt++; }
      }
      let vx = S.v[i][0], vy = S.v[i][1], vz = S.v[i][2];
      if (scnt) { vx += P.sep * (sx / scnt) * dt; vy += P.sep * (sy / scnt) * dt; vz += P.sep * (sz / scnt) * dt; }
      if (cnt) {
        vx += P.ali * (ax / cnt - vx) * dt; vy += P.ali * (ay / cnt - vy) * dt; vz += P.ali * (az / cnt - vz) * dt;
        vx += P.coh * (cx / cnt - S.p[i][0]) * dt * 0.5;
        vy += P.coh * (cy / cnt - S.p[i][1]) * dt * 0.5;
        vz += P.coh * (cz / cnt - S.p[i][2]) * dt * 0.5;
      }
      vx += P.wind * dt;
      // Keep them above the ground and inside the box.
      if (S.p[i][2] < 1) vz += 2 * dt;
      const sp = Math.hypot(vx, vy, vz), cap = 2.2;
      if (sp > cap) { vx *= cap / sp; vy *= cap / sp; vz *= cap / sp; }
      nv.push([vx, vy, vz]);
      np.push([S.p[i][0] + vx * dt, S.p[i][1] + vy * dt, S.p[i][2] + vz * dt]);
    }
    // Recentre so the swarm never drifts out of view; the wind is still visible in the readout.
    const mx = np.reduce((a, p) => a + p[0], 0) / n;
    for (const p of np) p[0] -= mx;
    S.p = np; S.v = nv; S.t += dt;
    const mvx = nv.reduce((a, v) => a + v[0], 0) / n, mvy = nv.reduce((a, v) => a + v[1], 0) / n;
    S.spread = Math.sqrt(np.reduce((a, p) => a + p[0] ** 2 + p[1] ** 2, 0) / n);
    S.align = Math.hypot(mvx, mvy) / (nv.reduce((a, v) => a + Math.hypot(v[0], v[1]), 0) / n || 1);
  },
  draw(c: VizCtx, S: any) {
    const s = begin(c, S);
    s.floor(6, 12);
    for (let i = 0; i < S.p.length; i++) {
      const sp = Math.hypot(S.v[i][0], S.v[i][1], S.v[i][2]);
      s.dot(S.p[i], 2.6, heat(clamp(sp / 2.2, 0, 1), 0.95));
      s.seg(S.p[i], add(S.p[i], scale(unit(S.v[i]), 0.35)), 'rgba(200,220,240,.5)', 1);
    }
    s.render();
  },
  stats(S: any) {
    return [
      ['Locusts', S.p?.length ?? 0, ''],
      ['Spread', (S.spread ?? 0).toFixed(2), ''],
      ['Alignment', ((S.align ?? 0) * 100).toFixed(0), ' %'],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n0p3 · learning the aim */

/** No-drag drop range. Verified: 61.83 m from 30 m at 25 m/s, with a 2.4731 s fall. */
export const noDragRange = (v: number, h: number, g = 9.81) => v * Math.sqrt((2 * h) / g);

/**
 * The miss after n flights of the correction loop, when the drag model is wrong by a
 * factor a and the gain is k. Verified: with a = 0.8, k = 1 a 10 m miss goes 2.0, 0.4,
 * 0.08, 0.016 m; with k = 2.2 it goes -7.6, 5.78, -4.39, 3.34 m and grows.
 */
export const missAfter = (e0: number, k: number, a: number, n: number) => e0 * (1 - k * a) ** n;

VIZ.aimlearn = {
  ...STEP,
  title: 'It misses, then it stops missing',
  eq: 'release ← release − k · miss;  error ×= (1 − k a), so it converges only while 0 < k a < 2',
  note: 'The drop solver is only as good as the drag coefficient, and the drag coefficient is a guess. So the drone moves its release point by a fraction of the miss it measured last time. Wind the gain past the limit and every flight misses by more than the last one, in the opposite direction. Drag to turn.',
  h: 330,
  autoplay: true,
  resetOnParam: true,
  params: [
    { k: 'gain', label: 'Correction gain k', min: 0.2, max: 2.4, val: 1.0, step: 0.1 },
    { k: 'err', label: 'Drag model wrong by', min: 0.4, max: 1.2, val: 0.8, step: 0.1, unit: '×' },
  ],
  init(_P: any, c: VizCtx) {
    return {
      ...start3d(c, { dist: fit(0.8), pitch: 0.5, yaw: 0.58, target: [0, 0, 0.3] }),
      x: -1.25, rel: -0.45, flight: 1, miss: 0.6, hits: [] as number[], pkg: null as any, t: 0,
    };
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const h = Math.min(dt, 0.05);
    S.t += h;
    S.x += 0.5 * h;
    // Release when the drone reaches this flight's release point.
    if (!S.pkg && S.x >= S.rel) S.pkg = { p: [S.x, 0, 0.6] as V3, v: [0.5, 0, 0] as V3 };
    if (S.pkg) {
      const q = S.pkg;
      const sp = Math.hypot(q.v[0], q.v[2]);
      const kd = 0.55;                                   // the drag the package really has
      q.v[0] += -kd * sp * q.v[0] * h;
      q.v[2] += (-1.4 - kd * sp * q.v[2]) * h;
      q.p[0] += q.v[0] * h; q.p[2] += q.v[2] * h;
      if (q.p[2] <= 0) {
        q.p[2] = 0;
        // The pad is at x = 0. Correct the release point by the gain times the miss,
        // scaled by how wrong the drag model is.
        const missNow = q.p[0];
        S.miss = missNow;
        S.hits.push(missNow);
        if (S.hits.length > 14) S.hits.shift();
        S.rel -= (Number(P.gain) || 1) * (Number(P.err) || 0.8) * missNow;
        S.rel = clamp(S.rel, -1.2, 1.2);
        S.pkg = null; S.flight++; S.x = -1.25;
        if (S.flight > 14) Object.assign(S, (VIZ.aimlearn as any).init(P, S.scene.c));
      }
    }
  },
  draw(c: VizCtx, S: any, _P: any) {
    const s = begin(c, S);
    // The ridge, drawn as a line of ground behind the flight path.
    const ridge: V3[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = -1.3 + (2.6 * i) / 40;
      ridge.push([x, 0.5, 0.3 * Math.exp(-((x + 0.7) ** 2) / 0.1)]);
    }
    s.line(ridge, 'rgba(140,170,200,.45)', 2);
    s.floor(1.3, 10);
    // The pad at the origin, and the landings so far.
    s.seg([-0.16, -0.16, 0.002], [0.16, -0.16, 0.002], '#3fb950', 3);
    s.seg([0.16, -0.16, 0.002], [0.16, 0.16, 0.002], '#3fb950', 3);
    s.seg([0.16, 0.16, 0.002], [-0.16, 0.16, 0.002], '#3fb950', 3);
    s.seg([-0.16, 0.16, 0.002], [-0.16, -0.16, 0.002], '#3fb950', 3);
    s.txt([0.42, 0.34, 0.05], 'clinic pad', '#3fb950');
    S.hits.forEach((m: number, i: number) => {
      const age = (i + 1) / Math.max(S.hits.length, 1);
      s.dot([m, 0, 0.01], 3 + 2 * age, heat(clamp(1 - Math.abs(m) / 1.2, 0, 1), 0.3 + 0.7 * age));
    });
    // The release point and the drone.
    s.seg([S.rel, -0.3, 0], [S.rel, -0.3, 0.6], 'rgba(88,166,255,.3)', 1);
    s.txt([S.rel, -0.34, 0.74], 'release', '#58a6ff');
    s.dot([S.x, 0, 0.6], 6, '#58a6ff', 10);
    if (S.pkg) s.dot(S.pkg.p, 4, '#f0883e', 6);
    s.txt([-0.95, -0.5, 0.85], `flight ${S.flight}`, '#9fb3c8');
    s.render();
  },
  stats(S: any, P: any) {
    const k = Number(P.gain) || 1, a = Number(P.err) || 0.8;
    return [
      ['Flight', S.flight ?? 1, ''],
      ['Last miss', (S.miss ?? 0).toFixed(3), ' units'],
      ['Error multiplier', (1 - k * a).toFixed(2), ' per flight'],
      ['Loop', Math.abs(1 - k * a) < 1 ? 'converging' : 'diverging', ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n0p1 · PID */

/** Overshoot of a second-order step response. Verified: 16.30% at z = 0.5, 4.33% at 0.707, 1.52% at 0.8. */
export const overshootFor = (z: number) => (z >= 1 ? 0 : Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)));
/** Damping ratio of h'' + Kd h' + Kp h = 0, which is what P and D alone give you. */
export const dampingFrom = (kp: number, kd: number) => kd / (2 * Math.sqrt(Math.max(kp, 1e-9)));

/** The 3-degree glideslope the aircraft is trying to sit on, in scene units. */
const slope = (x: number) => 0.46 - 0.15 * (x + 1.5);

VIZ.pidtune = {
  ...STEP,
  title: 'P, then PD, then PID',
  eq: "h'' = pitch,  pitch → Kp·e + Kd·ė + Ki·∫e  through a 0.12 s actuator;  overshoot = exp(−πζ/√(1−ζ²))",
  note: 'Proportional alone leaves the aircraft sitting off the slope. The derivative term damps the overshoot. The integral term removes what is left, and too much of it is what makes the aircraft porpoise. The grey line is the glideslope; the blue trail is where the aircraft actually went. With Ki at zero the measured overshoot matches the formula to within a point, and the small excess is the actuator lag. Add integral action and the undershoot grows well past it: that is integral windup, and it is why the integral term is the one that porpoises an aircraft. Drag to turn.',
  h: 360,
  autoplay: true,
  resetOnParam: true,
  params: [
    { k: 'kp', label: 'Kp (proportional)', min: 0.1, max: 4, val: 1.2, step: 0.1 },
    { k: 'kd', label: 'Kd (derivative)', min: 0, max: 4, val: 1.4, step: 0.1 },
    { k: 'ki', label: 'Ki (integral)', min: 0, max: 3, val: 0, step: 0.1 },
  ],
  init(_P: any, c: VizCtx) {
    return {
      ...start3d(c, { dist: fit(1.15), pitch: 0.4, yaw: 0.54, target: [0, 0, 0.22] }),
      x: -1.5, h: 0.3, hd: 0, pitch: 0, I: 0, t: 0,
      trail: [] as V3[], peak: 0, settled: -1,
    };
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const kp = Number(P.kp) || 1, kd = Number(P.kd) || 0, ki = Number(P.ki) || 0;
    const h = Math.min(dt, 0.03);
    // e is the height error: negative h means below the slope.
    const e = -S.h;
    S.I = clamp(S.I + e * h, -3, 3);
    const u = kp * e + kd * -S.hd + ki * S.I;
    S.pitch += ((u - S.pitch) / 0.12) * h;         // actuator lag, which is what lets high Kp oscillate
    S.hd += S.pitch * h;
    S.h += S.hd * h;
    S.x += 0.34 * h;
    S.t += h;
    if (S.t > 0.3) S.peak = Math.max(S.peak, -S.h);  // overshoot below the slope, after the first move
    if (S.settled < 0 && S.t > 0.5 && Math.abs(S.h) < 0.015 && Math.abs(S.hd) < 0.03) S.settled = S.t;
    S.trail.push([S.x, 0, slope(S.x) + S.h] as V3);
    if (S.trail.length > 420) S.trail.shift();
    if (S.x > 1.5 || Math.abs(S.h) > 1.4) Object.assign(S, (VIZ.pidtune as any).init(P, S.scene.c));
  },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    s.floor(1.3, 9);
    // The glideslope itself, descending to the runway it ends on.
    s.seg([-1.5, 0, slope(-1.5)], [1.5, 0, slope(1.5)], 'rgba(170,185,205,.55)', 2);
    s.seg([1.1, -0.12, 0], [1.5, -0.12, 0], '#3fb950', 3);
    s.seg([1.1, 0.12, 0], [1.5, 0.12, 0], '#3fb950', 3);
    if (S.trail.length > 1) s.line(S.trail, '#58a6ff', 2);
    const pos: V3 = [S.x, 0, slope(S.x) + S.h];
    s.seg([S.x, 0, slope(S.x)], pos, Math.abs(S.h) > 0.06 ? 'rgba(248,81,73,.5)' : 'rgba(63,185,80,.5)', 2);
    s.dot(pos, 6, Math.abs(S.h) > 0.06 ? '#f0883e' : '#3fb950', 8);
    const kp = Number(P.kp) || 1, kd = Number(P.kd) || 0, ki = Number(P.ki) || 0;
    if (ki > kp * kd) s.txt([0, 0, 0.78], 'Ki > Kp·Kd: unstable without the lag', '#f85149');
    s.render();
  },
  stats(S: any, P: any) {
    const kp = Number(P.kp) || 1, kd = Number(P.kd) || 0;
    const z = dampingFrom(kp, kd);
    return [
      ['Damping ζ', z.toFixed(2), ''],
      ['PD formula says', (overshootFor(z) * 100).toFixed(1), '%'],
      ['Measured', (((S.peak ?? 0) / 0.3) * 100).toFixed(1), '%'],
      ['Settled at', S.settled > 0 ? S.settled.toFixed(1) : 'not yet', S.settled > 0 ? ' s' : ''],
    ] as [string, string | number, string?][];
  },
};

export const CONCEPTS_01 = ['glideslope', 'landlearn', 'gripcircle', 'tyretemp', 'mcconverge', 'terrainfly', 'dropcurve', 'orbitshell', 'stepsize', 'flock3d', 'aimlearn', 'pidtune'] as const;
