/**
 * Concept visuals for the core path, stages 4 and 5 (PDEs, then HPC and machine learning).
 * Every number shown is computed here by the same formula the guide asks for.
 */
import { VIZ, type VizCtx } from '../../content/legacy/viz.js';
import { begin, fit, heat, orbit, start3d, unit as unitv, type V3 } from '../viz3d';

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
    const depthAt = (x: number) => Number(P.shelf) + (Number(P.deep) - Number(P.shelf)) * clamp((2.5 - x) / 5, 0, 1);
    S.x += waveSpeed(depthAt(S.x)) * dt * 0.006;
    if (S.x > 4.6) S.x = -4.5;
  },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    const depthAt = (x: number) => Number(P.shelf) + (Number(P.deep) - Number(P.shelf)) * clamp((2.5 - x) / 5, 0, 1);
    // Sea floor.
    for (let i = -24; i < 24; i++) {
      const x0 = i / 5, x1 = (i + 1) / 5;
      const z0 = -depthAt(x0) / Number(P.deep), z1 = -depthAt(x1) / Number(P.deep);
      s.tri([x0, -1.6, z0], [x1, -1.6, z1], [x1, 1.6, z1], 'rgba(90,110,130,.45)');
      s.tri([x0, -1.6, z0], [x1, 1.6, z1], [x0, 1.6, z0], 'rgba(90,110,130,.45)');
    }
    // The wave: amplitude from Green's law, depth to the power −1/4.
    const amp0 = 0.06, d0 = Number(P.deep);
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
    const c0 = waveSpeed(Number(P.deep)), cs = waveSpeed(Number(P.shelf));
    return [
      ['Deep-water speed', (c0 * 3.6).toFixed(0), ' km/h'],
      ['Shelf speed', (cs * 3.6).toFixed(0), ' km/h'],
      ['Height gain', (Math.pow(Number(P.deep) / Number(P.shelf), 0.25)).toFixed(2), '×'],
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

VIZ.roomplume = {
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

/* ==================================================================== n5p2 · crowd */

/** Walking speed from local density, Weidmann form. Verified: 1.34 m/s free, 0 at 5.4 per m^2. */
export const walkSpeed = (density: number) =>
  1.34 * (1 - Math.exp(-1.913 * (1 / Math.max(density, 1e-6) - 1 / 5.4)));

VIZ.crowdflow = {
  ...STEP,
  title: 'A hall, a crowd, and one door',
  eq: 'v(ρ) = 1.34 [1 − exp(−1.913 (1/ρ − 1/5.4))];  flow = ρ v w',
  note: 'Everyone wants the door, nobody can walk through anybody, and walking speed falls with the local density exactly as the fundamental diagram says. The arch in front of the doorway is not programmed. Red means someone who has stopped moving, and the floor shows people per square metre: past about five, a crowd is in the regime where crush happens, and bodies here compress past comfortable spacing just as they do in reality. Drag to turn.',
  h: 420,
  autoplay: true,
  resetOnParam: true,
  params: [
    { k: 'door', label: 'Door width', min: 0.8, max: 2.4, val: 1.0, step: 0.2, unit: ' m' },
    { k: 'n', label: 'People', min: 40, max: 200, val: 100, step: 20 },
  ],
  init(P: any, c: VizCtx) {
    const r = rand(7);
    const n = Math.round(Number(P.n) || 100);
    // A jittered lattice, so the starting density is the one the slider says
    // rather than whatever random overlap produces.
    const ppl: any[] = [];
    const cols = 11, rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) {
      const cx = i % cols, cy = Math.floor(i / cols);
      ppl.push({
        p: [-7.4 + cx * 0.62 + 0.12 * (r() - 0.5), -2.6 + cy * (5.2 / Math.max(rows - 1, 1)) + 0.12 * (r() - 0.5), 0] as V3,
        v: [0, 0, 0] as V3, out: false,
      });
    }
    return {
      ...start3d(c, { dist: fit(4.2), pitch: 0.6, yaw: 0.52, target: [-3.4, 0, 0] }),
      ppl, t: 0, peak: 0, cleared: 0, clearedAt: 0, firstOut: 0, cell: new Map<string, number>(),
    };
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const w = (Number(P.door) || 1) / 2;
    const h = Math.min(dt, 0.04);
    const live = S.ppl.filter((q: any) => !q.out);
    for (const q of live) {
      // Aim at the gap, not at the wall.
      const aim: V3 = q.p[0] > -0.1 ? [3, 0, 0] : [-0.1, clamp(q.p[1], -w + 0.12, w - 0.12), 0];
      const d = unitv([aim[0] - q.p[0], aim[1] - q.p[1], 0]);
      // Desired speed falls with the local density, which is what the fundamental
      // diagram says and what keeps the doorway flow physical.
      const local = (S.cell.get(`${Math.round(q.p[0])},${Math.round(q.p[1])}`) ?? 1) as number;
      const v0 = Math.max(walkSpeed(Math.max(local, 0.3)), 0.12);
      q.v[0] += ((v0 * d[0] - q.v[0]) / 0.5) * h;
      q.v[1] += ((v0 * d[1] - q.v[1]) / 0.5) * h;
      const sp = Math.hypot(q.v[0], q.v[1]);
      if (sp > v0) { q.v[0] *= v0 / sp; q.v[1] *= v0 / sp; }
      q.p[0] += q.v[0] * h; q.p[1] += q.v[1] * h;
      // The wall, with the doorway in it.
      if (q.p[0] > -0.2 && q.p[0] < 0.2 && Math.abs(q.p[1]) > w - 0.02) { q.p[0] = -0.2; q.v[0] = Math.min(q.v[0], 0); }
      q.p[1] = clamp(q.p[1], -3, 3);
      q.p[0] = Math.max(q.p[0], -8);
    }
    // Bodies cannot overlap: this is what makes the density physical rather than decorative.
    const R = 0.45;
    for (let pass = 0; pass < 6; pass++) {
      for (let i = 0; i < live.length; i++) {
        for (let j = i + 1; j < live.length; j++) {
          const a = live[i], b2 = live[j];
          const dx = b2.p[0] - a.p[0], dy = b2.p[1] - a.p[1];
          const r2 = dx * dx + dy * dy;
          if (r2 > R * R || r2 < 1e-9) continue;
          const r0 = Math.sqrt(r2), push = (R - r0) / 2 / r0;
          a.p[0] -= dx * push; a.p[1] -= dy * push;
          b2.p[0] += dx * push; b2.p[1] += dy * push;
          if (a.p[0] < 0.2 && a.p[0] > -0.2 && Math.abs(a.p[1]) > w) a.p[0] = -0.2;
          if (b2.p[0] < 0.2 && b2.p[0] > -0.2 && Math.abs(b2.p[1]) > w) b2.p[0] = -0.2;
        }
      }
    }
    // Density in one-metre cells, as the crowd literature measures it.
    const cell = new Map<string, number>();
    for (const q of live) {
      const k = `${Math.round(q.p[0])},${Math.round(q.p[1])}`;
      cell.set(k, (cell.get(k) ?? 0) + 1);
    }
    S.cell = cell;
    let peak = 0;
    for (const v of cell.values()) peak = Math.max(peak, v);
    if (S.t > 3) S.peak = Math.max(S.peak, peak);
    for (const q of live) if (q.p[0] > 2.5) { q.out = true; S.cleared++; S.clearedAt = S.t; if (!S.firstOut) S.firstOut = S.t; }
    S.t += h;
    if (S.t > 200 || (S.ppl.every((q: any) => q.out) && S.t > S.clearedAt + 2)) {
      Object.assign(S, (VIZ.crowdflow as any).init(P, S.scene.c));
    }
  },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    const w = (Number(P.door) || 1) / 2;
    for (const [k, n] of S.cell as Map<string, number>) {
      const [cx, cy] = k.split(',').map(Number);
      const x = cx, y = cy, d = n;
      if (d < 1.5) continue;
      // Drawn as a soft blob per cell rather than a quad: a floor quad close to the
      // camera projects into a huge sail and swamps the picture.
      s.dot([x, y, 0.005], 4 + 1.1 * Math.min(d, 8), heat(clamp((d - 1) / 6, 0, 1), 0.3));
    }
    // The hall floor, drawn to its real shape: 8 m by 6 m.
    for (let i = 0; i <= 8; i++) s.seg([-8 + i, -3, 0], [-8 + i, 3, 0], 'rgba(120,150,180,.16)', 1);
    for (let j = 0; j <= 6; j++) s.seg([-8, -3 + j, 0], [0, -3 + j, 0], 'rgba(120,150,180,.16)', 1);
    // The wall and the doorway.
    s.seg([0, -3, 0], [0, -w, 0], 'rgba(160,185,210,.8)', 4);
    s.seg([0, w, 0], [0, 3, 0], 'rgba(160,185,210,.8)', 4);
    s.seg([0, -3, 1.0], [0, -w, 1.0], 'rgba(160,185,210,.3)', 2);
    s.seg([0, w, 1.0], [0, 3, 1.0], 'rgba(160,185,210,.3)', 2);
    s.txt([0.2, 0, 1.4], `${(2 * w).toFixed(1)} m door`, '#3fb950');
    for (const q of S.ppl) {
      if (q.out) continue;
      const sp = Math.hypot(q.v[0], q.v[1]);
      const col = sp < 0.12 ? '#f85149' : sp < 0.45 ? '#f0883e' : '#3fb950';
      s.seg(q.p, [q.p[0], q.p[1], 0.85], 'rgba(190,210,230,.45)', 3);
      s.dot([q.p[0], q.p[1], 0.95], 4.5, col);
    }
    s.render();
  },
  stats(S: any, P: any) {
    const left = S.ppl ? S.ppl.filter((q: any) => !q.out).length : 0;
    const w = Number(P.door) || 1;
    const t = Math.max((S.clearedAt ?? 0) - (S.firstOut ?? 0), 1e-6);
    return [
      ['Still inside', left, ''],
      ['Out', S.cleared ?? 0, ''],
      ['Peak density', (S.peak ?? 0).toFixed(1), ' /m²'],
      ['Flow per metre', (S.cleared ?? 0) > 5 ? ((S.cleared ?? 0) / t / w).toFixed(2) : '—', ' /m/s'],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n5p3 · walking */

VIZ.walklearn = {
  ...STEP,
  title: 'A creature that is not told how to walk',
  eq: 'fitness = distance travelled;  parameters found by an evolution strategy',
  note: 'The gait is a foot trajectory with a handful of numbers in it, and nothing tells the creature what those numbers should be. An evolution strategy perturbs them, keeps what went further, and the walk improves in front of you. Generation 1 falls over. Drag to turn.',
  h: 380,
  autoplay: true,
  resetOnParam: true,
  params: [
    { k: 'pop', label: 'Population', min: 6, max: 40, val: 16, step: 2 },
    { k: 'sigma', label: 'Mutation size', min: 0.02, max: 0.4, val: 0.18, step: 0.02 },
  ],
  init(_P: any, c: VizCtx) {
    return {
      ...start3d(c, { dist: fit(0.72), pitch: 0.5, yaw: 0.6, target: [0, 0, 0.35] }),
      th: [0.12, 0.9, 0.25, 0.1],          // step length, frequency, lift, phase spread
      gen: 1, best: 0, phase: 0, x: 0, hist: [] as number[], t: 0,
    };
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const h = Math.min(dt, 0.05);
    S.phase += (S.th[1] || 0.5) * h * 2 * Math.PI;
    S.x += gaitSpeed(S.th) * h;
    S.t += h;
    if (S.x > 0.9) { S.x = -0.9; }
    // One generation every two seconds: perturb, score, keep the mean that went further.
    if (S.t > 2) {
      S.t = 0;
      const r = rand(S.gen * 7919 + 13);
      const sg = Number(P.sigma) || 0.18, pop = Math.round(Number(P.pop) || 16);
      let acc = [0, 0, 0, 0], wsum = 0;
      for (let i = 0; i < pop; i++) {
        const cand = S.th.map((v: number, j: number) => v + sg * gauss(r) * [0.08, 0.3, 0.12, 0.5][j]);
        const f = Math.max(gaitSpeed(cand), 0);
        acc = acc.map((a, j) => a + f * cand[j]); wsum += f;
      }
      if (wsum > 1e-9) S.th = acc.map(a => a / wsum);
      S.best = gaitSpeed(S.th);
      S.hist.push(S.best); if (S.hist.length > 60) S.hist.shift();
      S.gen++;
      if (S.gen > 70) Object.assign(S, (VIZ.walklearn as any).init(P, S.scene.c));
    }
  },
  draw(c: VizCtx, S: any, _P: any) {
    const s = begin(c, S);
    s.floor(1.2, 8);
    const [len, , lift, spread] = S.th;
    const feet: V3[] = [];
    const hips: V3[] = [[-0.6, -0.3, 0.85], [-0.6, 0.3, 0.85], [0.6, -0.3, 0.85], [0.6, 0.3, 0.85]];
    const body = 0.85 + 0.04 * Math.sin(2 * S.phase);
    hips.forEach((hp, i) => {
      const ph = S.phase + i * Math.PI * (0.5 + spread * 0.5);
      const swing = Math.sin(ph), up = Math.max(Math.sin(ph + Math.PI / 2), 0);
      const foot: V3 = [S.x + hp[0] + clamp(len * 1.2, 0, 0.45) * swing, hp[1], Math.max(lift * 0.5 * up, 0)];
      feet.push(foot);
      const knee: V3 = [(S.x + hp[0] + foot[0]) / 2 + 0.14, hp[1], (body + foot[2]) / 2];
      s.seg([S.x + hp[0], hp[1], body], knee, 'rgba(190,210,230,.85)', 4);
      s.seg(knee, foot, 'rgba(190,210,230,.85)', 4);
      s.dot(foot, 5, foot[2] < 0.02 ? '#3fb950' : '#f0883e');
    });
    // Torso.
    s.seg([S.x - 0.6, -0.3, body], [S.x + 0.6, -0.3, body], '#58a6ff', 5);
    s.seg([S.x - 0.6, 0.3, body], [S.x + 0.6, 0.3, body], '#58a6ff', 5);
    s.seg([S.x - 0.6, -0.3, body], [S.x - 0.6, 0.3, body], '#58a6ff', 5);
    s.seg([S.x + 0.6, -0.3, body], [S.x + 0.6, 0.3, body], '#58a6ff', 5);
    s.txt([S.x, 0, body + 0.5], `generation ${S.gen}`, '#9fb3c8');
    const onGround = feet.filter(f => f[2] < 0.02).length;
    if (onGround < 2) s.txt([S.x, 0, body + 0.78], 'unstable', '#f85149');
    // The fitness of each past generation, as a row of bars behind the creature.
    if (S.hist.length > 1) {
      const mx = Math.max(...S.hist, 0.1);
      S.hist.forEach((v: number, i: number) => {
        const x = -1.1 + (i / Math.max(S.hist.length - 1, 1)) * 2.2;
        s.seg([x, 1.15, 0], [x, 1.15, (v / mx) * 0.5], i === S.hist.length - 1 ? '#3fb950' : 'rgba(63,185,80,.35)', 2);
      });
      s.txt([1.3, 1.15, 0.6], 'fitness by generation', '#3fb950');
    }
    s.render();
  },
  stats(S: any) {
    return [
      ['Generation', S.gen ?? 1, ''],
      ['Speed', (S.best ?? 0).toFixed(3), ' m/s'],
      ['Step length', clamp((S.th?.[0] ?? 0) * 1.2, 0, 0.45).toFixed(2), ' m'],
      ['Stride rate', (S.th?.[1] ?? 0).toFixed(2), ' Hz'],
    ] as [string, string | number, string?][];
  },
};

/**
 * Gait quality: the speed the drawn gait actually produces, with support and effort
 * penalties. Step length times stride rate times two strides per cycle, so the number
 * here is the same one the viewer moves the creature by.
 */
export function gaitSpeed(th: number[]) {
  const [len, f, lift, spread] = th.map((v, i) => clamp(v, [0.01, 0.1, 0.0, 0][i], [0.4, 2.2, 0.6, 1][i]));
  const step = clamp(len * 1.2, 0, 0.45);
  const support = 1 - Math.abs(spread - 0.25) * 1.2;          // feet must not leave together
  const cost = 1 / (1 + 18 * Math.max(lift - 0.24, 0) ** 2);  // high lift wastes effort
  return Math.max(step * f * 2 * support * cost, 0);
}

/* ==================================================================== n5p4 · drone sweep */

/** Camera footprint across the ground. Verified: 23.094 m at 20 m with a 60-degree lens. */
export const footprint = (alt: number, fovDeg = 60) => 2 * alt * Math.tan((fovDeg * Math.PI) / 360);
/** Ground sample distance in millimetres per pixel. Verified: 12.028 mm at 20 m, 1920 px. */
export const gsdMm = (alt: number, px = 1920, fovDeg = 60) => (footprint(alt, fovDeg) / px) * 1000;

VIZ.dronescan = {
  ...STEP,
  title: 'Fly low and see, fly high and cover',
  eq: 'footprint = 2 h tan(θ/2);  mm per pixel = footprint / pixels',
  note: 'One hectare of field, a hundred metres across, with the diseased plants marked in red. Every metre of altitude buys width and costs detail, and the battery pays for the flight either way. Whether the drone can tell a sick plant from soil depends on how many millimetres each pixel covers. Drag to turn.',
  h: 340,
  autoplay: true,
  resetOnParam: true,
  params: [
    { k: 'alt', label: 'Altitude', min: 10, max: 60, val: 20, step: 5, unit: ' m' },
    { k: 'speed', label: 'Ground speed', min: 4, max: 16, val: 10, step: 1, unit: ' m/s' },
  ],
  init(_P: any, c: VizCtx) {
    const r = rand(23);
    const plants: any[] = [];
    for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) {
      plants.push({ p: [-2.5 + (i / 25) * 5, -2.5 + (j / 25) * 5, 0] as V3, sick: r() < 0.07, seen: false });
    }
    return { ...start3d(c, { dist: fit(2.35), pitch: 0.66, yaw: 0.52, target: [0, 0, 0.3] }), plants, x: -2.6, lane: -2.0, flown: 0, t: 0 };
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const alt = Number(P.alt) || 20, sp = Number(P.speed) || 10;
    const fpScene = (footprint(alt) / 100) * 5;              // field drawn 5 units wide = 100 m
    const h = Math.min(dt, 0.05);
    S.x += (sp / 100) * 5 * h;
    S.flown += sp * h;
    if (S.x > 2.6) { S.x = -2.6; S.lane += fpScene; if (S.lane > 2.6) S.lane = -2.6 + fpScene / 2; }
    // Detection falls off as each pixel covers more ground.
    const pDet = clamp(1 - (gsdMm(alt) - 8) / 30, 0.05, 0.98);
    const r = rand(Math.floor(S.t * 997) + 3);
    for (const q of S.plants) {
      if (q.seen || !q.sick) continue;
      if (Math.abs(q.p[0] - S.x) < fpScene / 2 && Math.abs(q.p[1] - S.lane) < fpScene / 2 && r() < pDet) q.seen = true;
    }
    S.t += h;
    S.pDet = pDet;
    if (S.flown > 7200) Object.assign(S, (VIZ.dronescan as any).init(P, S.scene.c));
  },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    s.floor(2.6, 11);
    const alt = Number(P.alt) || 20;
    const fpScene = (footprint(alt) / 100) * 5;
    const z = (alt / 100) * 5;
    for (const q of S.plants) {
      s.dot(q.p, q.sick ? 4 : 3, q.seen ? '#58a6ff' : q.sick ? '#f85149' : 'rgba(63,185,80,.65)');
    }
    // The camera footprint on the ground, and the four rays to it.
    const hw = fpScene / 2;
    const corners: V3[] = [[S.x - hw, S.lane - hw, 0], [S.x + hw, S.lane - hw, 0], [S.x + hw, S.lane + hw, 0], [S.x - hw, S.lane + hw, 0]];
    for (let i = 0; i < 4; i++) s.seg(corners[i], corners[(i + 1) % 4], '#58a6ff', 2);
    for (const k of corners) s.seg([S.x, S.lane, z], k, 'rgba(88,166,255,.35)', 1);
    s.seg([S.x, S.lane, 0], [S.x, S.lane, z], 'rgba(88,166,255,.25)', 1);
    s.dot([S.x, S.lane, z], 7, '#58a6ff', 12);
    s.txt([S.x, S.lane, z + 0.4], `${alt.toFixed(0)} m`, '#58a6ff');
    s.render();
  },
  stats(S: any, P: any) {
    const alt = Number(P.alt) || 20;
    const sick = S.plants ? S.plants.filter((q: any) => q.sick).length : 0;
    const seen = S.plants ? S.plants.filter((q: any) => q.seen).length : 0;
    return [
      ['Footprint', footprint(alt).toFixed(1), ' m'],
      ['Per pixel', gsdMm(alt).toFixed(1), ' mm'],
      ['Found', `${seen}/${sick}`, ''],
      ['Battery flown', `${(S.flown ?? 0).toFixed(0)}/7200`, ' m'],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n5p7 · grass */

/** Logistic regrowth for one week. Verified: from 0.05 at r = 0.3 it passes 0.5 at week 9.81. */
export const grassStep = (n: number, r: number, k: number, grazed: number, dt: number) =>
  Math.max(n + (r * n * (1 - n / k) - grazed) * dt, 0);

VIZ.grassgraze = {
  ...STEP,
  title: 'The grass remembers last season',
  eq: 'dn/dt = r n (1 − n/K) − grazing;  r follows the rain, weeks later',
  note: 'Rain comes in pulses, the grass answers a few weeks later, and the herd eats what is there. Graze lightly and the trail closes behind you. Graze it to the ground, then turn the rain down, and the bare cells stay bare. Drag to turn.',
  h: 340,
  autoplay: true,
  resetOnParam: true,
  params: [
    { k: 'herd', label: 'Herd size', min: 20, max: 300, val: 120, step: 20 },
    { k: 'rain', label: 'Rainfall', min: 0.2, max: 1.6, val: 1.0, step: 0.1, unit: '×' },
  ],
  init(P: any, c: VizCtx) {
    const N = 26, g: number[] = [];
    const r = rand(5);
    for (let i = 0; i < N * N; i++) g.push(0.5 + 0.3 * r());
    const cows: any[] = [];
    const n = Math.round((Number(P.herd) || 120) / 10);
    for (let i = 0; i < n; i++) cows.push({ p: [-2 + r() * 4, -2 + r() * 4, 0] as V3 });
    return { ...start3d(c, { dist: fit(1.8), pitch: 0.62, yaw: 0.52, target: [0, 0, 0.1] }), N, g, cows, week: 0, t: 0, moist: 0.5 };
  },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  step(S: any, dt: number, P: any) {
    const h = Math.min(dt, 0.05);
    S.t += h;
    if (S.t < 0.25) return;
    S.t = 0;
    S.week += 1;
    // Rain in pulses; soil moisture fills and drains, and growth follows it.
    const rain = (Number(P.rain) || 1) * (Math.sin(S.week / 7) > 0.3 ? 1.4 : 0.15);
    S.moist = clamp(S.moist + 0.25 * rain - 0.12, 0, 1.4);
    const rate = 0.34 * S.moist;
    const N = S.N, cell = 4 / N;
    const eat = new Float64Array(N * N);
    const herd = Number(P.herd) || 120;
    for (const cw of S.cows) {
      // Walk towards the greener neighbour, then eat.
      let bi = 0, bj = 0, bv = -1;
      const ci = clamp(Math.round((cw.p[0] + 2) / cell), 0, N - 1), cj = clamp(Math.round((cw.p[1] + 2) / cell), 0, N - 1);
      for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) {
        const i = clamp(ci + di, 0, N - 1), j = clamp(cj + dj, 0, N - 1);
        const v = S.g[j * N + i] - 0.02 * Math.hypot(di, dj);
        if (v > bv) { bv = v; bi = i; bj = j; }
      }
      const tx = -2 + bi * cell, ty = -2 + bj * cell;
      cw.p[0] += clamp(tx - cw.p[0], -0.08, 0.08);
      cw.p[1] += clamp(ty - cw.p[1], -0.08, 0.08);
      eat[cj * N + ci] += (herd / S.cows.length) * 0.03;
    }
    // Standing grass also dies back when the soil is dry, which is what makes a
    // dry year after a grazed year the one that breaks a rangeland.
    const dieback = 0.05 * (1 - clamp(S.moist, 0, 1));
    for (let i = 0; i < N * N; i++) {
      // Regrowth is slower from a cell that was grazed to the ground.
      const penalty = S.g[i] < 0.12 ? 0.35 : 1;
      S.g[i] = grassStep(S.g[i], rate * penalty, 1, eat[i], 1) * (1 - dieback);
    }
    if (S.week > 160) Object.assign(S, (VIZ.grassgraze as any).init(P, S.scene.c));
  },
  draw(c: VizCtx, S: any, _P: any) {
    const s = begin(c, S);
    const N = S.N, cell = 4 / N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const v = S.g[j * N + i];
      const x = -2 + i * cell, y = -2 + j * cell;
      const col = v < 0.12 ? 'rgba(126,96,62,.9)'
        : `rgba(${Math.round(150 - 128 * v * v)},${Math.round(104 + 96 * v * v)},${Math.round(62 + 18 * v)},.92)`;
      s.tri([x, y, 0], [x + cell, y, 0], [x + cell, y + cell, 0], col);
      s.tri([x, y, 0], [x + cell, y + cell, 0], [x, y + cell, 0], col);
    }
    for (const cw of S.cows) {
      s.seg([cw.p[0], cw.p[1], 0.04], [cw.p[0], cw.p[1], 0.34], 'rgba(28,24,20,.9)', 4);
      s.dot([cw.p[0], cw.p[1], 0.38], 5.5, '#f6f6f8', 6);
    }
    s.txt([0, -2.3, 0.35], `week ${S.week}`, '#9fb3c8');
    s.render();
  },
  stats(S: any) {
    const g: number[] = S.g ?? [1];
    const mean = g.reduce((a, b) => a + b, 0) / g.length;
    const bare = g.filter(v => v < 0.12).length / g.length;
    return [
      ['Week', S.week ?? 0, ''],
      ['Mean grass', mean.toFixed(2), ' of K'],
      ['Bare ground', (bare * 100).toFixed(0), '%'],
      ['Soil moisture', (S.moist ?? 0).toFixed(2), ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n5p5 · root locus */

/**
 * Roots of a cubic by Durand-Kerner, returned as [re, im] pairs.
 * Verified against s^3 + 3s^2 + 2s + 6, whose roots are -3 and +/- j*sqrt(2).
 */
export function cubicRoots(a: number, b: number, c: number, d: number): [number, number][] {
  const co = [b / a, c / a, d / a];
  const f = (re: number, im: number) => {
    // Horner on s^3 + co0 s^2 + co1 s + co2, in complex arithmetic.
    let xr = 1, xi = 0;
    for (const k of co) {
      const nr = xr * re - xi * im + k;
      const ni = xr * im + xi * re;
      xr = nr; xi = ni;
    }
    return [xr, xi] as [number, number];
  };
  let r: [number, number][] = [[0.4, 0.9], [-0.65, 0.72], [0.25, -1.1]];
  for (let it = 0; it < 200; it++) {
    for (let i = 0; i < 3; i++) {
      const [pr, pi] = f(r[i][0], r[i][1]);
      let dr = 1, di = 0;
      for (let j = 0; j < 3; j++) {
        if (j === i) continue;
        const ar = r[i][0] - r[j][0], ai = r[i][1] - r[j][1];
        const nr = dr * ar - di * ai, ni = dr * ai + di * ar;
        dr = nr; di = ni;
      }
      const den = dr * dr + di * di;
      if (den < 1e-300) continue;
      r[i] = [r[i][0] - (pr * dr + pi * di) / den, r[i][1] - (pi * dr - pr * di) / den];
    }
  }
  return r.sort((x, y) => x[0] - y[0]);
}

VIZ.rootlocus = {
  ...STEP,
  title: 'Where the gains stop working',
  eq: 'G(s) = K / [s(s+1)(s+2)];  closed loop s³ + 3s² + 2s + K = 0, unstable for K > 6',
  note: 'Every closed-loop pole is a root of one polynomial, and the gain moves them. Raise K and watch two of them walk right across the imaginary axis: left of it the booster settles, right of it every correction is bigger than the last. The crossing is exact, not approximate — Routh gives K = 6 and an oscillation at sqrt(2) rad/s.',
  h: 320,
  params: [{ k: 'K', label: 'Gain K', min: 0.2, max: 12, val: 2, step: 0.2 }],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg();
    c.view(-3.4, 1.2, -2.2, 2.2);
    c.grid(); c.axes('real part', 'imaginary part'); c.ticks();
    // The locus itself, sampled by sweeping the gain. Drawn as points rather than
    // joined up, because the three roots swap order along the way and a joined path
    // would hop between branches.
    for (let i = 0; i <= 300; i++) {
      const K = (i / 300) * 14 + 1e-6;
      for (const [re, im] of cubicRoots(1, 3, 2, K)) c.dot(re, im, 1.1, 'rgba(130,160,190,.55)');
    }
    // The imaginary axis, which is the whole question.
    c.path([[0, -2.2], [0, 2.2]], '#f85149', 1.4);
    c.dot(0, 1.4142, 3, '#f85149', 6);
    c.dot(0, -1.4142, 3, '#f85149', 6);
    // The poles at this gain.
    const K = Number(P.K) || 2;
    const rr = cubicRoots(1, 3, 2, K);
    let worst = -9;
    for (const [re, im] of rr) {
      worst = Math.max(worst, re);
      c.dot(re, im, 5, re > 0 ? '#f85149' : '#3fb950', 10);
    }
    S.worst = worst;
    S.K = K;
    c.legend([['locus as K grows', 'rgba(120,150,180,.8)'], ['poles at this K', worst > 0 ? '#f85149' : '#3fb950'], ['crossing at ±j√2', '#f85149']]);
    c.chip(0.1, -1.95, worst > 1e-6 ? 'unstable' : worst > -1e-6 ? 'marginal' : 'stable', worst > 1e-6 ? '#f85149' : worst > -1e-6 ? '#f0883e' : '#3fb950');
  },
  stats(S: any) {
    const K = S.K ?? 2;
    return [
      ['Gain K', K.toFixed(1), ''],
      ['Worst pole', (S.worst ?? 0).toFixed(3), ' real part'],
      ['Gain margin', K < 6 ? (20 * Math.log10(6 / K)).toFixed(2) : 'none', K < 6 ? ' dB' : ''],
      ['Margin as a factor', K < 6 ? (6 / K).toFixed(2) : '—', K < 6 ? '×' : ''],
    ] as [string, string | number, string?][];
  },
};

export const CONCEPTS_45 = [
  'shoaling', 'cfl', 'quakewave', 'roomplume', 'octree', 'merger', 'gradcheck', 'extrapolate',
  'crowdflow', 'walklearn', 'dronescan', 'grassgraze', 'rootlocus',
] as const;
