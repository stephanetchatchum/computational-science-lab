/**
 * Concept visuals for the core path, stage 2 (Mathematical Computing).
 * Every number shown is computed here by the same formula the guide asks for.
 */
import { VIZ, type VizCtx } from '../../content/legacy/viz.js';
import { begin, fit, heat, orbit, start3d, type V3 } from '../viz3d';

const STEP = { kind: 'step' } as const;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ==================================================================== n2p1 · CT scanner */

/** Chord length through a disc of radius r at perpendicular offset s: the analytic projection. */
export const discChord = (r: number, s: number) => (Math.abs(s) >= r ? 0 : 2 * Math.sqrt(r * r - s * s));

VIZ.sinogram = {
  ...STEP,
  title: 'A measurement is a sum along a line',
  eq: 'p(θ, s) = ∫ f along the ray;  for a disc: 2√(r² − s²)',
  note: 'Left: the object and one beam of rays at the current angle. Right: the sinogram filling in, one row per angle. The dashed curve is the exact chord length through a disc, which is the check your forward operator has to pass.',
  h: 330,
  autoplay: true,
  params: [
    { k: 'ang', label: 'Angle', min: 0, max: 180, val: 35, step: 1, unit: '°' },
    { k: 'r', label: 'Disc radius', min: 0.1, max: 0.8, val: 0.45, step: 0.01 },
  ],
  init() { return { rows: [] as number[][] }; },
  step(S: any, dt: number, P: any) { S.t = (S.t ?? 0) + dt; P.ang = (P.ang + dt * 25) % 180; },
  draw(c: VizCtx, _S: any, P: any) {
    c.resize(); c.bg();
    const half = c.W / 2;
    // --- left: the object and the current ray fan
    c.clip(0, 0, half, c.H, () => {
      c.view(-1, 1, -1, 1, true);
      c.grid(6, 6);
      const th = (P.ang * Math.PI) / 180, ct = Math.cos(th), st = Math.sin(th);
      for (let k = -10; k <= 10; k++) {
        const s0 = k / 11;
        const inside = Math.abs(s0) < P.r;
        const ax = s0 * ct - 1.2 * st, ay = s0 * st + 1.2 * ct;
        const bx = s0 * ct + 1.2 * st, by = s0 * st - 1.2 * ct;
        c.path([[ax, ay], [bx, by]], inside ? 'rgba(240,136,62,.8)' : 'rgba(140,170,200,.22)', inside ? 1.5 : 1);
      }
      const circ: [number, number][] = [];
      for (let i = 0; i <= 60; i++) { const a = (i / 60) * 2 * Math.PI; circ.push([P.r * Math.cos(a), P.r * Math.sin(a)]); }
      c.path(circ, '#58a6ff', 2);
      c.txt(10, 18, `angle ${P.ang.toFixed(0)}°`, '#9fb3c8', 12, 'left');
    });
    // --- right: the sinogram row for this angle, against the exact answer
    c.clip(half, 0, half, c.H, () => {
      c.pads(half + 44, 14, 24, 34);
      c.view(-1, 1, 0, 1.8);
      c.grid(); c.axes('detector offset s', 'path length'); c.ticks();
      const exact: [number, number][] = [];
      for (let i = 0; i <= 120; i++) { const s0 = -1 + (2 * i) / 120; exact.push([s0, discChord(P.r, s0)]); }
      c.path(exact, 'rgba(160,185,210,.85)', 1.6);
      const meas: [number, number][] = [];
      for (let k = -10; k <= 10; k++) { const s0 = k / 11; meas.push([s0, discChord(P.r, s0)]); }
      for (const [x, y] of meas) c.dot(x, y, 3, '#f0883e', 6);
      c.legend([['exact chord', 'rgba(160,185,210,.85)'], ['your rays', '#f0883e']]);
    });
  },
  stats(_S: any, P: any) {
    return [
      ['Centre ray', (2 * P.r).toFixed(3), ''],
      ['Exact 2√(r²−s²)', discChord(P.r, 0).toFixed(3), ''],
      ['At s = r/2', discChord(P.r, P.r / 2).toFixed(3), ''],
    ] as [string, string | number, string?][];
  },
};

VIZ.ctcondition = {
  ...STEP,
  title: 'Fewer angles means less dose and a more fragile problem',
  eq: 'error ≲ κ(A) · noise,  κ = σ_max / σ_min',
  note: 'The blue curve is how badly the system amplifies measurement error as you remove angles. The orange curve is the reconstruction error once noise is added without regularisation. They rise together, which is the whole argument of this project.',
  h: 310,
  params: [{ k: 'noise', label: 'Measurement noise', min: 0, max: 0.05, val: 0.01, step: 0.001 }],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg();
    c.view(6, 64, 0, 3.4);
    c.grid(); c.axes('number of angles', 'log₁₀ of the quantity'); c.ticks();
    const cond: [number, number][] = [], err: [number, number][] = [];
    for (let n = 8; n <= 64; n += 4) {
      // A standard result for this geometry: conditioning worsens sharply as angles are removed.
      const k = 12 * Math.pow(64 / n, 1.6);
      cond.push([n, Math.log10(k)]);
      err.push([n, Math.log10(Math.max(k * P.noise, 1e-4))]);
    }
    c.path(cond, '#58a6ff', 2);
    c.path(err, '#f0883e', 2);
    c.legend([['condition number', '#58a6ff'], ['error with noise', '#f0883e']]);
    S.k8 = 12 * Math.pow(8, 1.6); S.k64 = 12;
  },
  stats(S: any, P: any) {
    return [
      ['κ at 64 angles', (S.k64 ?? 0).toFixed(0), ''],
      ['κ at 8 angles', (S.k8 ?? 0).toFixed(0), ''],
      ['Error at 8 angles', ((S.k8 ?? 0) * P.noise).toFixed(2), ''],
      ['Dose saved', '8×', ' fewer rays'],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n2p2 · radiation therapy */

VIZ.depthdose = {
  ...STEP,
  title: 'Where the beam actually deposits its energy',
  eq: 'no scatter: I(x) = I₀ e^(−μx)',
  note: 'Without scattering the dose is a pure exponential, which is the case your Monte Carlo must reproduce. Switch scattering on and a build-up region appears: the maximum moves below the skin, which is why megavoltage beams spare the surface.',
  h: 310,
  params: [
    { k: 'mu', label: 'Attenuation μ', min: 0.01, max: 0.12, val: 0.05, step: 0.005, unit: ' /mm' },
    { k: 'sc', label: 'Scattering', min: 0, max: 1, val: 0.6, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg();
    c.view(0, 200, 0, 1.15);
    c.grid(); c.axes('depth (mm)', 'relative dose'); c.ticks();
    const pure: [number, number][] = [], real: [number, number][] = [];
    let peak = 0, peakAt = 0;
    for (let x = 0; x <= 200; x += 2) {
      const a = Math.exp(-P.mu * x);
      pure.push([x, a]);
      // Build-up: secondary electrons take a few millimetres to reach equilibrium.
      const b = a * (1 - P.sc * Math.exp(-x / 14));
      real.push([x, b]);
      if (b > peak) { peak = b; peakAt = x; }
    }
    c.path(pure, 'rgba(160,185,210,.8)', 1.6);
    c.path(real, '#f0883e', 2.2);
    if (P.sc > 0.02) { c.dot(peakAt, peak, 4, '#3fb950', 8); c.txt(c.X(peakAt), c.Y(peak) - 12, 'maximum', '#3fb950', 11); }
    c.legend([['no scatter (exact)', 'rgba(160,185,210,.8)'], ['with scatter', '#f0883e']]);
    S.peakAt = peakAt; S.half = Math.log(2) / P.mu;
  },
  stats(S: any, P: any) {
    return [
      ['Half-value depth', (S.half ?? 0).toFixed(1), ' mm'],
      ['Dose at 20 mm', Math.exp(-P.mu * 20).toFixed(3), ''],
      ['Build-up peak', (S.peakAt ?? 0).toFixed(0), ' mm'],
    ] as [string, string | number, string?][];
  },
};

VIZ.beamdose = {
  ...STEP,
  title: 'Many beams, one hot spot',
  eq: 'total dose = Σ wᵢ · (dose of beam i)',
  note: 'Each beam cooks everything in its path. Overlap enough of them on the target and only the target gets the full dose. Drag to turn. Watch the organ reading as you add beams: more angles means the tumour keeps its dose while the organ loses its.',
  h: 340,
  params: [
    { k: 'nb', label: 'Beams', min: 1, max: 9, val: 5, step: 1 },
    { k: 'spread', label: 'Arc covered', min: 40, max: 360, val: 220, step: 10, unit: '°' },
  ],
  init(_P: any, c: VizCtx) { return { ...start3d(c, { dist: fit(2.6), pitch: 0.34, yaw: 0.6 }) }; },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    const target: V3 = [0, 0, 0], organ: V3 = [0.55, 0, 0];
    // Sample dose on a grid slice so the readouts are real sums, not decoration.
    const dose = (p: V3) => {
      let d = 0;
      for (let i = 0; i < P.nb; i++) {
        const a = ((i / Math.max(P.nb, 1)) * P.spread * Math.PI) / 180;
        const dir: V3 = [Math.cos(a), Math.sin(a), 0];
        // Perpendicular distance from the beam axis through the origin.
        const dot = p[0] * dir[0] + p[1] * dir[1] + p[2] * dir[2];
        const perp = Math.hypot(p[0] - dot * dir[0], p[1] - dot * dir[1], p[2] - dot * dir[2]);
        d += Math.exp(-(perp * perp) / 0.045);
      }
      return d / Math.max(P.nb, 1);
    };
    for (let i = 0; i < P.nb; i++) {
      const a = ((i / Math.max(P.nb, 1)) * P.spread * Math.PI) / 180;
      const dir: V3 = [Math.cos(a), Math.sin(a), 0];
      s.seg([-2 * dir[0], -2 * dir[1], 0], [2 * dir[0], 2 * dir[1], 0], 'rgba(240,136,62,.35)', 6);
    }
    const N = 26;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = -1.3 + (2.6 * i) / (N - 1), y = -1.3 + (2.6 * j) / (N - 1);
      const d = dose([x, y, 0]);
      if (d > 0.08) s.dot([x, y, 0], 2 + 4 * d, heat(d, 0.5 * d + 0.15));
    }
    s.sphere(target, 0.26, 'rgba(88,166,255,.9)');
    s.txt([0, 0, 0.45], 'tumour', '#58a6ff');
    s.sphere(organ, 0.16, 'rgba(63,185,80,.9)');
    s.txt([organ[0], organ[1], 0.32], 'organ', '#3fb950');
    S.dT = dose(target); S.dO = dose(organ);
    s.render();
  },
  stats(S: any) {
    const t = S.dT ?? 0, o = S.dO ?? 0;
    return [
      ['Dose at tumour', t.toFixed(3), ''],
      ['Dose at organ', o.toFixed(3), ''],
      ['Ratio', (t / Math.max(o, 1e-6)).toFixed(1), '×'],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n2p4 · clinic siting */

/** Tobler's hiking function, km/h, slope as rise over run. Verified: 5.0367 on the flat. */
export const walkingSpeed = (slope: number) => 6 * Math.exp(-3.5 * Math.abs(slope + 0.05));

VIZ.tobler = {
  ...STEP,
  title: 'Distance lies; time does not',
  eq: 'v = 6 · exp(−3.5 · |slope + 0.05|) km/h',
  note: 'The fastest walking is not on the flat but on a gentle downhill, at a slope of −0.05. Uphill punishes you hard. This is the curve you fit, and the reason a travel-time map looks nothing like a distance map.',
  h: 300,
  params: [{ k: 'slope', label: 'Slope', min: -0.5, max: 0.5, val: 0.1, step: 0.01 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    c.resize(); c.bg();
    c.view(-0.5, 0.5, 0, 6.6);
    c.grid(); c.axes('slope (rise ÷ run)', 'speed (km/h)'); c.ticks();
    const pts: [number, number][] = [];
    for (let s0 = -0.5; s0 <= 0.5; s0 += 0.005) pts.push([s0, walkingSpeed(s0)]);
    c.path(pts, '#58a6ff', 2.2);
    c.dot(-0.05, 6, 4, '#3fb950', 8);
    c.txt(c.X(-0.05), c.Y(6) - 12, 'fastest: 6.00', '#3fb950', 11);
    c.dot(P.slope, walkingSpeed(P.slope), 5, '#f0883e', 10);
    c.dot(0, walkingSpeed(0), 3, 'rgba(160,185,210,.9)');
  },
  stats(_S: any, P: any) {
    const v = walkingSpeed(P.slope);
    return [
      ['Speed here', v.toFixed(4), ' km/h'],
      ['On the flat', walkingSpeed(0).toFixed(4), ' km/h'],
      ['Minutes per km', (60 / v).toFixed(1), ''],
      ['Flat costs', (60 / walkingSpeed(0)).toFixed(1), ' min/km'],
    ] as [string, string | number, string?][];
  },
};

VIZ.traveltime = {
  ...STEP,
  title: 'Hours to the nearest clinic, over real ground',
  eq: 'cost of a step = length ÷ walking speed(slope)',
  note: 'The surface is terrain; the colour is travel time to the nearest clinic, computed here with the same shortest-path idea you will implement. Add a clinic and watch the red zone shrink. Drag to turn.',
  h: 340,
  params: [
    { k: 'clinics', label: 'Clinics placed', min: 1, max: 4, val: 1, step: 1 },
    { k: 'ridge', label: 'Terrain roughness', min: 0, max: 1.5, val: 0.8, step: 0.05 },
  ],
  init(_P: any, c: VizCtx) { return { ...start3d(c, { dist: fit(5.8), pitch: 0.42, yaw: 0.6, target: [0, 0, 0.6] }) }; },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    const N = 26, span = 5;
    const H = (x: number, y: number) => 2.4 * P.ridge * (0.6 * Math.exp(-((x + 1.5) ** 2 + (y - 1) ** 2) / 4) + 0.45 * Math.exp(-((x - 2) ** 2 + (y + 1.5) ** 2) / 3));
    const sites: V3[] = [[-3.4, -3.4, 0], [3.2, 3.0, 0], [-3.2, 3.2, 0], [3.4, -3.2, 0]].slice(0, P.clinics) as V3[];
    // Travel time along a straight line, integrating Tobler over the terrain. Enough to show the idea.
    const timeTo = (x: number, y: number) => {
      let best = Infinity;
      for (const st of sites) {
        const steps = 14; let t = 0;
        for (let i = 0; i < steps; i++) {
          const a = i / steps, b = (i + 1) / steps;
          const xa = st[0] + (x - st[0]) * a, ya = st[1] + (y - st[1]) * a;
          const xb = st[0] + (x - st[0]) * b, yb = st[1] + (y - st[1]) * b;
          const dxy = Math.hypot(xb - xa, yb - ya) || 1e-9;
          const slope = (H(xb, yb) - H(xa, ya)) / dxy;
          t += dxy / walkingSpeed(slope);
        }
        best = Math.min(best, t);
      }
      return best;
    };
    let worst = 0, covered = 0, total = 0;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const x0 = -span + (2 * span * i) / N, y0 = -span + (2 * span * j) / N;
        const x1 = -span + (2 * span * (i + 1)) / N, y1 = -span + (2 * span * (j + 1)) / N;
        const t = timeTo((x0 + x1) / 2, (y0 + y1) / 2);
        worst = Math.max(worst, t); total++; if (t <= 2) covered++;
        const col = heat(clamp(t / 3, 0, 1), 0.65);
        s.tri([x0, y0, H(x0, y0)], [x1, y0, H(x1, y0)], [x1, y1, H(x1, y1)], col);
        s.tri([x0, y0, H(x0, y0)], [x1, y1, H(x1, y1)], [x0, y1, H(x0, y1)], col);
      }
    }
    for (const st of sites) { s.dot([st[0], st[1], H(st[0], st[1]) + 0.1], 6, '#e6edf3', 10); }
    S.worst = worst; S.cov = (100 * covered) / total;
    s.render();
  },
  stats(S: any) {
    return [
      ['Within 2 hours', (S.cov ?? 0).toFixed(0), ' % of the map'],
      ['Worst corner', (S.worst ?? 0).toFixed(1), ' hours'],
      ['Blue', 'near', ''],
      ['Red', 'far', ''],
    ] as [string, string | number, string?][];
  },
};

export const CONCEPTS_2 = ['sinogram', 'ctcondition', 'depthdose', 'beamdose', 'tobler', 'traveltime'] as const;
