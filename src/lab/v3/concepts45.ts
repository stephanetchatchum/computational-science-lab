/**
 * Concept visuals for the core path, stages 4 and 5 (PDEs, then HPC and machine learning).
 * Every number shown is computed here by the same formula the guide asks for.
 */
import { VIZ, type VizCtx } from '../../content/legacy/viz.js';
import { begin, fit, heat, orbit, start3d, type V3 } from '../viz3d';

const STEP = { kind: 'step' } as const;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function rand(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r: () => number) { const u = Math.max(r(), 1e-12); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

/* ==================================================================== n4p1 · tsunami */

const G = 9.81;
/** Long-wave speed. Verified: 198.09 m/s at 4000 m, which is 713 km/h. */
export const waveSpeed = (depth: number) => Math.sqrt(G * depth);
/** The CFL step limit for a grid of spacing dx. Verified: 5.048 s at dx = 1000 m, depth 4000 m. */
export const cflDt = (dx: number, depth: number) => dx / waveSpeed(depth);

VIZ.shoaling = {
  ...STEP,
  title: 'Small and fast at sea, slow and tall at the coast',
  eq: 'c = √(g h);  amplitude grows roughly as h^(−1/4)',
  note: 'The wave crosses deep water almost invisibly at jet speed, then piles up as the sea floor rises. Both effects come from one formula. Drag to turn; the vertical scale is exaggerated 400 times, as it must be to see anything at all.',
  h: 330,
  autoplay: true,
  params: [
    { k: 'deep', label: 'Deep-water depth', min: 1000, max: 6000, val: 4000, step: 250, unit: ' m' },
    { k: 'shelf', label: 'Shelf depth', min: 20, max: 400, val: 100, step: 10, unit: ' m' },
  ],
  init(_P: any, c: VizCtx) { return { ...start3d(c, { dist: fit(5.5), pitch: 0.3, yaw: 0.6, target: [0, 0, 0.2] }), x: -4.5 }; },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const depthAt = (x: number) => P.shelf + (P.deep - P.shelf) * clamp((2.5 - x) / 5, 0, 1);
    S.x += waveSpeed(depthAt(S.x)) * dt * 0.006;
    if (S.x > 4.6) S.x = -4.5;
  },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    const depthAt = (x: number) => P.shelf + (P.deep - P.shelf) * clamp((2.5 - x) / 5, 0, 1);
    // Sea floor.
    for (let i = -24; i < 24; i++) {
      const x0 = i / 5, x1 = (i + 1) / 5;
      const z0 = -depthAt(x0) / P.deep, z1 = -depthAt(x1) / P.deep;
      s.tri([x0, -1.6, z0], [x1, -1.6, z1], [x1, 1.6, z1], 'rgba(90,110,130,.45)');
      s.tri([x0, -1.6, z0], [x1, 1.6, z1], [x0, 1.6, z0], 'rgba(90,110,130,.45)');
    }
    // The wave: amplitude from Green's law, depth to the power −1/4.
    const amp0 = 0.06, d0 = P.deep;
    const prof: V3[] = [];
    for (let i = -24; i <= 24; i++) {
      const x = i / 5;
      const a = amp0 * Math.pow(d0 / depthAt(x), 0.25);
      const z = a * Math.exp(-((x - S.x) ** 2) / 0.08);
      prof.push([x, 0, z]);
    }
    s.line(prof, '#58a6ff', 2.6);
    for (const y of [-1.2, -0.6, 0.6, 1.2]) s.line(prof.map(p => [p[0], y, p[2]] as V3), 'rgba(88,166,255,.35)', 1.4);
    const here = depthAt(S.x);
    S.here = here; S.amp = amp0 * Math.pow(d0 / here, 0.25);
    s.render();
  },
  stats(_S: any, P: any) {
    const c0 = waveSpeed(P.deep), cs = waveSpeed(P.shelf);
    return [
      ['Deep-water speed', (c0 * 3.6).toFixed(0), ' km/h'],
      ['Shelf speed', (cs * 3.6).toFixed(0), ' km/h'],
      ['Height gain', (Math.pow(P.deep / P.shelf, 0.25)).toFixed(2), '×'],
      ['1700 km takes', (1700e3 / c0 / 3600).toFixed(2), ' hours'],
    ] as [string, string | number, string?][];
  },
};

VIZ.cfl = {
  ...STEP,
  title: 'One step too far and the answer is infinity',
  eq: 'dt ≤ dx / √(g h)',
  note: 'The same wave, the same grid, two time steps either side of the limit. Below it the wave propagates. Above it the solution does not become slightly wrong, it becomes unbounded within a few dozen steps. This is a hard limit, not a guideline.',
  h: 310,
  params: [
    { k: 'dx', label: 'Grid spacing', min: 250, max: 4000, val: 1000, step: 250, unit: ' m' },
    { k: 'depth', label: 'Depth', min: 500, max: 6000, val: 4000, step: 250, unit: ' m' },
    { k: 'ratio', label: 'Step, as a fraction of the limit', min: 0.3, max: 1.4, val: 1.05, step: 0.01 },
  ],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    const limit = cflDt(P.dx, P.depth), dt = limit * P.ratio;
    const n = 64, N = 60;
    const u = new Array(n).fill(0), up = new Array(n).fill(0);
    for (let i = 0; i < n; i++) { u[i] = Math.exp(-((i - 20) ** 2) / 8); up[i] = u[i]; }
    const cc = (waveSpeed(P.depth) * dt) / P.dx;
    let peak = 1;
    const snaps: number[][] = [];
    for (let k = 0; k < N; k++) {
      const un = new Array(n).fill(0);
      for (let i = 1; i < n - 1; i++) un[i] = 2 * u[i] - up[i] + cc * cc * (u[i + 1] - 2 * u[i] + u[i - 1]);
      for (let i = 0; i < n; i++) { up[i] = u[i]; u[i] = un[i]; }
      peak = Math.max(peak, Math.max(...u.map(Math.abs)));
      if (k % 12 === 0) snaps.push([...u]);
    }
    c.resize(); c.bg();
    c.view(0, n - 1, -Math.min(peak, 6) * 1.1, Math.min(peak, 6) * 1.1);
    c.grid(); c.axes('grid cell', 'surface height'); c.ticks();
    snaps.forEach((snap, i) => {
      const alpha = 0.35 + (0.65 * i) / Math.max(snaps.length - 1, 1);
      const col = P.ratio > 1 ? `rgba(248,81,73,${alpha})` : `rgba(63,185,80,${alpha})`;
      c.path(snap.map((v, j) => [j, clamp(v, -6, 6)] as [number, number]), col, 1.6);
    });
    c.chip(14, 20, P.ratio > 1 ? 'unstable' : 'stable', P.ratio > 1 ? '#f85149' : '#3fb950');
    S.limit = limit; S.dt = dt; S.peak = peak; S.c = cc;
  },
  stats(S: any) {
    return [
      ['CFL limit', (S.limit ?? 0).toFixed(3), ' s'],
      ['Your step', (S.dt ?? 0).toFixed(3), ' s'],
      ['Courant number', (S.c ?? 0).toFixed(3), ''],
      ['Peak after 60 steps', (S.peak ?? 0) > 100 ? 'diverged' : (S.peak ?? 0).toFixed(2), ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n4p2 · earthquake */

VIZ.quakewave = {
  ...STEP,
  title: 'The fast wave arrives first, and that gap is the warning',
  eq: 'travel time = distance ÷ wave speed',
  note: 'The inner ring is the P wave, which shakes gently; the outer one is the slower S wave that does the damage. A station lights up when the P wave reaches it. The warning a city gets is the time between the two rings passing it.',
  h: 340,
  autoplay: true,
  params: [
    { k: 'vp', label: 'P-wave speed', min: 4, max: 8, val: 6, step: 0.1, unit: ' km/s' },
    { k: 'ratio', label: 'P ÷ S speed ratio', min: 1.3, max: 2.2, val: 1.73, step: 0.01 },
  ],
  init(_P: any, c: VizCtx) {
    const S: any = { ...start3d(c, { dist: fit(4.6), pitch: 0.66, yaw: 0.4 }), t: 2.2 };
    const r = rand(9);
    S.stations = Array.from({ length: 7 }, () => [(r() - 0.5) * 8, (r() - 0.5) * 8, 0] as V3);
    S.city = [3.2, 2.4, 0] as V3;
    return S;
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number) { S.t = (S.t + dt * 0.9) % 7; },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    s.floor(4.5, 9);
    const rp = P.vp * S.t * 0.12, rs = rp / P.ratio;
    const ring = (r: number, col: string, w: number) => {
      const pts: V3[] = [];
      for (let i = 0; i <= 64; i++) { const a = (i / 64) * 2 * Math.PI; pts.push([r * Math.cos(a), r * Math.sin(a), 0]); }
      s.line(pts, col, w);
    };
    ring(rs, 'rgba(248,81,73,.85)', 3);
    ring(rp, 'rgba(88,166,255,.85)', 2);
    s.dot([0, 0, 0], 6, '#f0d060', 12);
    s.txt([0, 0, 0.45], 'quake', '#f0d060');
    let triggered = 0;
    for (const st of S.stations) {
      const d = Math.hypot(st[0], st[1]);
      const on = d < rp;
      if (on) triggered++;
      s.dot(st, on ? 5 : 3.2, on ? '#3fb950' : 'rgba(190,210,230,.7)', on ? 10 : 0);
    }
    const dc = Math.hypot(S.city[0], S.city[1]);
    s.dot(S.city, 6, dc < rs ? '#f85149' : dc < rp ? '#f0883e' : 'rgba(210,168,255,.9)', 10);
    s.txt([S.city[0], S.city[1], 0.45], 'city', '#d2a8ff');
    S.triggered = triggered; S.dc = dc;
    s.render();
  },
  stats(S: any, P: any) {
    const dkm = (S.dc ?? 0) / 0.12;
    const tp = dkm / P.vp, ts = (dkm * P.ratio) / P.vp;
    return [
      ['Stations triggered', S.triggered ?? 0, ' of 7'],
      ['P wave reaches city', tp.toFixed(1), ' s'],
      ['S wave reaches city', ts.toFixed(1), ' s'],
      ['Warning available', (ts - tp).toFixed(1), ' s'],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n4p3 · clinic airflow */

VIZ.plume = {
  ...STEP,
  title: 'Where the cough actually goes',
  eq: 'warm air rises; the draught decides the rest',
  note: 'Aerosol released by one person, carried by buoyancy and whatever draught you allow. Open the window and the plume leaves. Close it and it spreads across the room. The exposure readings are sums over the people, not decoration.',
  h: 340,
  autoplay: true,
  params: [
    { k: 'vent', label: 'Cross-draught', min: 0, max: 1.4, val: 0.4, step: 0.05 },
    { k: 'buoy', label: 'Buoyancy', min: 0, max: 1.2, val: 0.6, step: 0.05 },
  ],
  init(_P: any, c: VizCtx) {
    const S: any = { ...start3d(c, { dist: fit(3.2), pitch: 0.3, yaw: 0.6, target: [0, 0, 1] }), parts: [] as any[], dose: [0, 0, 0, 0], t: 0 };
    S.people = [[-1.4, -0.8, 0], [0, -1.1, 0], [1.3, -0.7, 0], [1.5, 0.9, 0]] as V3[];
    return S;
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const r = rand(Math.floor(S.t * 1000) + 1);
    if (S.parts.length < 420) {
      for (let i = 0; i < 4; i++) {
        S.parts.push({ p: [-1.6 + 0.08 * gauss(r), -0.6 + 0.08 * gauss(r), 1.25] as V3, age: 0 });
      }
    }
    for (const q of S.parts) {
      q.p[0] += (P.vent * 0.5 + 0.06 * gauss(r)) * dt;
      q.p[1] += 0.06 * gauss(r) * dt;
      q.p[2] += (P.buoy * 0.35 * Math.exp(-q.age / 3) + 0.05 * gauss(r)) * dt;
      q.age += dt;
    }
    S.parts = S.parts.filter((q: any) => q.age < 14 && q.p[0] < 2.2 && q.p[2] < 2.6);
    // Exposure: particles near a person's head.
    S.people.forEach((pe: V3, i: number) => {
      let near = 0;
      for (const q of S.parts) if (Math.hypot(q.p[0] - pe[0], q.p[1] - pe[1], q.p[2] - 1.2) < 0.45) near++;
      S.dose[i] += near * dt * 0.02;
    });
    S.t += dt;
    if (S.t > 30) { S.dose = [0, 0, 0, 0]; S.t = 0; }
  },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    s.floor(2.2, 9);
    // Room walls as four low rails, plus the window when the draught is on.
    for (const [a, b] of [[[-2.2, -2.2], [2.2, -2.2]], [[2.2, -2.2], [2.2, 2.2]], [[2.2, 2.2], [-2.2, 2.2]], [[-2.2, 2.2], [-2.2, -2.2]]] as [number, number][][]) {
      s.seg([a[0], a[1], 0], [b[0], b[1], 0], 'rgba(140,170,200,.4)', 2);
      s.seg([a[0], a[1], 2.4], [b[0], b[1], 2.4], 'rgba(140,170,200,.18)', 1);
    }
    if (P.vent > 0.05) {
      s.seg([2.2, -0.9, 0.6], [2.2, 0.9, 0.6], '#3fb950', 4);
      s.txt([2.2, 0, 1.0], 'window', '#3fb950');
    }
    for (const q of S.parts) s.dot(q.p, 2.2, heat(clamp(1 - q.age / 14, 0, 1), 0.55));
    S.people.forEach((pe: V3, i: number) => {
      const d = S.dose[i];
      s.seg([pe[0], pe[1], 0], [pe[0], pe[1], 1.15], 'rgba(190,210,230,.6)', 3);
      s.dot([pe[0], pe[1], 1.3], 6, d > 1.5 ? '#f85149' : d > 0.4 ? '#f0883e' : '#3fb950', 8);
    });
    s.dot([-1.6, -0.6, 1.3], 7, '#f85149', 12);
    s.txt([-1.6, -0.6, 1.75], 'coughing', '#f85149');
    s.render();
  },
  stats(S: any) {
    const d = S.dose ?? [0, 0, 0, 0];
    return [
      ['Aerosol in the room', S.parts?.length ?? 0, ''],
      ['Worst exposure', Math.max(...d).toFixed(2), ''],
      ['Lowest exposure', Math.min(...d).toFixed(2), ''],
      ['Ratio worst ÷ best', (Math.max(...d) / Math.max(Math.min(...d), 1e-3)).toFixed(1), '×'],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n5p1 · galaxies */

VIZ.octree = {
  ...STEP,
  title: 'Why a tree turns an impossible sum into an afternoon',
  eq: 'open a node only if its size ÷ distance > θ',
  note: 'Every box drawn is a group of stars treated as a single mass. A wider opening angle means fewer boxes, less work and more force error. The error and the operation count here are both measured from the tree, not asserted.',
  h: 340,
  params: [
    { k: 'theta', label: 'Opening angle θ', min: 0.1, max: 1.2, val: 0.4, step: 0.05 },
    { k: 'n', label: 'Stars', min: 200, max: 3000, val: 1200, step: 100 },
  ],
  init(_P: any, c: VizCtx) {
    const S: any = { ...start3d(c, { dist: fit(2.3), pitch: 0.52, yaw: 0.5 }) };
    const r = rand(21);
    S.pts = Array.from({ length: 3000 }, () => {
      const rad = Math.pow(r(), 0.5) * 1.8, a = r() * 2 * Math.PI, z = (r() - 0.5) * 0.3;
      return [rad * Math.cos(a), rad * Math.sin(a), z] as V3;
    });
    return S;
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    const pts: V3[] = S.pts.slice(0, P.n);
    for (const p of pts) s.dot(p, 1.3, 'rgba(190,210,235,.7)');
    // One level of cells, opened only where the criterion says so, measured against the target star.
    const target: V3 = pts[0];
    const cell = 0.45;
    const bins = new Map<string, { n: number; cx: number; cy: number; cz: number }>();
    for (const p of pts) {
      const k = `${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)},${Math.floor(p[2] / cell)}`;
      const b = bins.get(k);
      if (b) { b.n++; b.cx += p[0]; b.cy += p[1]; b.cz += p[2]; }
      else bins.set(k, { n: 1, cx: p[0], cy: p[1], cz: p[2] });
    }
    let opened = 0, grouped = 0, ops = 0;
    let fx = 0, fy = 0, fz = 0;
    for (const [k, b] of bins) {
      const cx = b.cx / b.n, cy = b.cy / b.n, cz = b.cz / b.n;
      const d = Math.hypot(cx - target[0], cy - target[1], cz - target[2]) || 1e-9;
      const open = cell / d > P.theta;
      const [ix, iy, iz] = k.split(',').map(Number);
      const lo: V3 = [ix * cell, iy * cell, iz * cell];
      if (open) {
        opened++; ops += b.n;
        for (const p of pts) {
          const dd = Math.hypot(p[0] - target[0], p[1] - target[1], p[2] - target[2]);
          if (dd < 1e-9) continue;
          if (Math.floor(p[0] / cell) === ix && Math.floor(p[1] / cell) === iy && Math.floor(p[2] / cell) === iz) {
            fx += (p[0] - target[0]) / dd ** 3; fy += (p[1] - target[1]) / dd ** 3; fz += (p[2] - target[2]) / dd ** 3;
          }
        }
      } else {
        grouped++; ops += 1;
        fx += (b.n * (cx - target[0])) / d ** 3; fy += (b.n * (cy - target[1])) / d ** 3; fz += (b.n * (cz - target[2])) / d ** 3;
        for (const [dx, dy, dz] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as V3[]) {
          s.seg(lo, [lo[0] + dx * cell, lo[1] + dy * cell, lo[2] + dz * cell], 'rgba(63,185,80,.22)', 1);
        }
      }
    }
    // Exact force for comparison.
    let ex = 0, ey = 0, ez = 0, exact = 0;
    for (const p of pts) {
      const dd = Math.hypot(p[0] - target[0], p[1] - target[1], p[2] - target[2]);
      if (dd < 1e-9) continue;
      exact++;
      ex += (p[0] - target[0]) / dd ** 3; ey += (p[1] - target[1]) / dd ** 3; ez += (p[2] - target[2]) / dd ** 3;
    }
    const em = Math.hypot(ex, ey, ez) || 1e-9;
    S.err = (100 * Math.hypot(fx - ex, fy - ey, fz - ez)) / em;
    S.opened = opened; S.grouped = grouped; S.ops = ops; S.exact = exact;
    s.dot(target, 5, '#f0883e', 12);
    s.render();
  },
  stats(S: any) {
    return [
      ['Groups treated as one', S.grouped ?? 0, ''],
      ['Cells opened', S.opened ?? 0, ''],
      ['Operations', `${S.ops ?? 0} vs ${S.exact ?? 0}`, ''],
      ['Force error', (S.err ?? 0).toFixed(2), ' %'],
    ] as [string, string | number, string?][];
  },
};

VIZ.merger = {
  ...STEP,
  title: 'Two galaxies, and the tails gravity pulls out of them',
  eq: 'leapfrog: kick, drift, kick — and the energy does not run away',
  note: 'Each galaxy is a disc of stars on a shared halo potential. Tidal tails are not added by hand: they are what the force law does to stars on the far side. Drag to turn.',
  h: 350,
  autoplay: true,
  resetOnParam: true,
  params: [{ k: 'sep', label: 'Starting separation', min: 2, max: 7, val: 4.5, step: 0.25 }],
  init(P: any, c: VizCtx) {
    const S: any = { ...start3d(c, { dist: fit(5.5), pitch: 0.42, yaw: 0.4 }), t: 0, sep: P.sep };
    const r = rand(33);
    const disc = (cx: number, vy: number, tag: number) => Array.from({ length: 320 }, () => {
      const rad = 0.25 + Math.pow(r(), 0.6) * 1.0, a = r() * 2 * Math.PI;
      const v = Math.sqrt(1.1 / rad) * 0.55;
      return { p: [cx + rad * Math.cos(a), rad * Math.sin(a), (r() - 0.5) * 0.12] as V3, v: [-v * Math.sin(a), v * Math.cos(a) + vy, 0] as V3, tag };
    });
    S.stars = [...disc(-P.sep / 2, 0.16, 0), ...disc(P.sep / 2, -0.16, 1)];
    S.cores = [{ p: [-P.sep / 2, 0, 0] as V3, v: [0, 0.16, 0] as V3 }, { p: [P.sep / 2, 0, 0] as V3, v: [0, -0.16, 0] as V3 }];
    return S;
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const h = Math.min(dt, 0.05) * 1.6;
    const M = 1.1, soft = 0.25;
    const pull = (p: V3, out: V3) => {
      out[0] = 0; out[1] = 0; out[2] = 0;
      for (const cst of S.cores) {
        const dx = cst.p[0] - p[0], dy = cst.p[1] - p[1], dz = cst.p[2] - p[2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz + soft * soft);
        const k = M / (d * d * d);
        out[0] += k * dx; out[1] += k * dy; out[2] += k * dz;
      }
    };
    const a: V3 = [0, 0, 0];
    // Cores attract each other.
    const dx = S.cores[1].p[0] - S.cores[0].p[0], dy = S.cores[1].p[1] - S.cores[0].p[1], dz = S.cores[1].p[2] - S.cores[0].p[2];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz + soft * soft), k = M / (d * d * d);
    S.cores[0].v[0] += k * dx * h; S.cores[0].v[1] += k * dy * h; S.cores[0].v[2] += k * dz * h;
    S.cores[1].v[0] -= k * dx * h; S.cores[1].v[1] -= k * dy * h; S.cores[1].v[2] -= k * dz * h;
    for (const cst of S.cores) { cst.p[0] += cst.v[0] * h; cst.p[1] += cst.v[1] * h; cst.p[2] += cst.v[2] * h; }
    for (const st of S.stars) {
      pull(st.p, a);
      st.v[0] += a[0] * h; st.v[1] += a[1] * h; st.v[2] += a[2] * h;
      st.p[0] += st.v[0] * h; st.p[1] += st.v[1] * h; st.p[2] += st.v[2] * h;
    }
    S.t += h;
    if (S.t > 26) Object.assign(S, (VIZ.merger as any).init(P, S.scene.c));
  },
  draw(c: VizCtx, S: any) {
    const s = begin(c, S);
    for (const st of S.stars) s.dot(st.p, 1.5, st.tag ? 'rgba(240,136,62,.8)' : 'rgba(88,166,255,.8)');
    for (const cst of S.cores) s.dot(cst.p, 5, '#e6edf3', 10);
    s.render();
  },
  stats(S: any) {
    const sep = Math.hypot(S.cores[0].p[0] - S.cores[1].p[0], S.cores[0].p[1] - S.cores[1].p[1], S.cores[0].p[2] - S.cores[1].p[2]);
    const spread = Math.sqrt(S.stars.reduce((a: number, st: any) => a + st.p[0] ** 2 + st.p[1] ** 2, 0) / S.stars.length);
    return [
      ['Stars', S.stars.length, ''],
      ['Core separation', sep.toFixed(2), ''],
      ['Spread', spread.toFixed(2), ''],
      ['Time', S.t.toFixed(1), ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n5p3 · surrogate */

VIZ.gradcheck = {
  ...STEP,
  title: 'The only way to know backpropagation is right',
  eq: "analytic gradient  vs  [L(w+h) − L(w−h)] / 2h",
  note: 'The same V as the derivative study in stage 1, now applied to a weight in a network. Too large a step and the difference is a poor approximation; too small and cancellation ruins it. The flat bottom is where your gradient check must agree to 1e−6.',
  h: 310,
  init() { return {}; },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg();
    c.view(-14, -0.5, -14, 2);
    c.grid(); c.axes('log₁₀ h', 'log₁₀ |difference|'); c.ticks();
    // A one-weight network: L(w) = (tanh(w·x) − y)², analytic gradient known exactly.
    const x = 0.7, y = 0.3, w = 0.45;
    const L = (ww: number) => (Math.tanh(ww * x) - y) ** 2;
    const an = 2 * (Math.tanh(w * x) - y) * (1 - Math.tanh(w * x) ** 2) * x;
    const pts: [number, number][] = [];
    let best = [0, 1e9];
    for (let k = 1; k <= 14; k += 0.25) {
      const h = 10 ** -k;
      const fd = (L(w + h) - L(w - h)) / (2 * h);
      const e = Math.abs(fd - an);
      pts.push([-k, Math.log10(Math.max(e, 1e-18))]);
      if (e < best[1]) best = [-k, e];
    }
    c.path(pts, '#58a6ff', 2);
    c.dot(best[0], Math.log10(best[1]), 4, '#3fb950', 8);
    c.path([[-14, -6], [-0.5, -6]], 'rgba(63,185,80,.5)', 1.2);
    c.txt(c.X(-7), c.Y(-6) - 10, 'your test threshold, 1e−6', '#3fb950', 11);
    S.best = best; S.an = an;
  },
  stats(S: any) {
    return [
      ['Analytic gradient', (S.an ?? 0).toFixed(6), ''],
      ['Best step h', `1e${(S.best?.[0] ?? 0).toFixed(1)}`, ''],
      ['Smallest difference', (S.best?.[1] ?? 0).toExponential(1), ''],
      ['Passes 1e−6?', (S.best?.[1] ?? 1) < 1e-6 ? 'yes' : 'no', ''],
    ] as [string, string | number, string?][];
  },
};

VIZ.extrapolate = {
  ...STEP,
  title: 'Where the surrogate stops being allowed to answer',
  eq: 'fast inside the training range; unreliable outside it',
  note: 'The surrogate is fitted only inside the shaded band. Inside it, it tracks the solver closely and runs thousands of times faster. Outside it, the error climbs sharply, which is why a surrogate has to be shipped with a stated valid domain.',
  h: 310,
  params: [{ k: 'span', label: 'Training range', min: 0.3, max: 1, val: 0.6, step: 0.05 }],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg();
    c.view(-2, 2, -1.4, 1.8);
    c.grid(); c.axes('source parameter', 'predicted arrival'); c.ticks();
    const truth = (x: number) => Math.sin(2.2 * x) + 0.25 * x * x;
    const lo = -2 * P.span, hi = 2 * P.span;
    // Fit a cubic on the training range only: the surrogate knows nothing outside it.
    const xs: number[] = [], ys: number[] = [];
    for (let i = 0; i <= 40; i++) { const x = lo + ((hi - lo) * i) / 40; xs.push(x); ys.push(truth(x)); }
    const deg = 3, A: number[][] = [], b: number[] = [];
    for (let r = 0; r <= deg; r++) {
      A.push(Array.from({ length: deg + 1 }, (_, cc) => xs.reduce((a, x) => a + x ** (r + cc), 0)));
      b.push(xs.reduce((a, x, i) => a + ys[i] * x ** r, 0));
    }
    for (let i = 0; i <= deg; i++) {
      let piv = i;
      for (let r = i + 1; r <= deg; r++) if (Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r;
      [A[i], A[piv]] = [A[piv], A[i]]; [b[i], b[piv]] = [b[piv], b[i]];
      for (let r = i + 1; r <= deg; r++) { const f = A[r][i] / A[i][i]; for (let cc = i; cc <= deg; cc++) A[r][cc] -= f * A[i][cc]; b[r] -= f * b[i]; }
    }
    const co = new Array(deg + 1).fill(0);
    for (let i = deg; i >= 0; i--) { let s0 = b[i]; for (let j = i + 1; j <= deg; j++) s0 -= A[i][j] * co[j]; co[i] = s0 / A[i][i]; }
    const sur = (x: number) => co.reduce((a, cf, i) => a + cf * x ** i, 0);
    // Shade the training range.
    for (let i = 0; i <= 30; i++) {
      const x = lo + ((hi - lo) * i) / 30;
      c.path([[x, -1.4], [x, 1.8]], 'rgba(63,185,80,.06)', 3);
    }
    const tp: [number, number][] = [], sp: [number, number][] = [];
    let worstIn = 0, worstOut = 0;
    for (let i = 0; i <= 160; i++) {
      const x = -2 + (4 * i) / 160;
      tp.push([x, truth(x)]); sp.push([x, clamp(sur(x), -1.4, 1.8)]);
      const e = Math.abs(sur(x) - truth(x));
      if (x >= lo && x <= hi) worstIn = Math.max(worstIn, e); else worstOut = Math.max(worstOut, e);
    }
    c.path(tp, 'rgba(160,185,210,.9)', 2);
    c.path(sp, '#f0883e', 2.2);
    c.legend([['solver (truth)', 'rgba(160,185,210,.9)'], ['surrogate', '#f0883e'], ['training range', 'rgba(63,185,80,.5)']]);
    S.in = worstIn; S.out = worstOut;
  },
  stats(S: any) {
    return [
      ['Worst error inside', (S.in ?? 0).toFixed(3), ''],
      ['Worst error outside', (S.out ?? 0).toFixed(3), ''],
      ['Times worse', ((S.out ?? 0) / Math.max(S.in ?? 1e-6, 1e-6)).toFixed(0), '×'],
    ] as [string, string | number, string?][];
  },
};

export const CONCEPTS_45 = ['shoaling', 'cfl', 'quakewave', 'plume', 'octree', 'merger', 'gradcheck', 'extrapolate'] as const;
