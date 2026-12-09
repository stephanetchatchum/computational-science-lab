/**
 * Concept visuals for the core path, stage 2 (Mathematical Computing).
 * Every number shown is computed here by the same formula the guide asks for.
 */
import { VIZ, type VizCtx } from '../../content/legacy/viz.js';
import { begin, fit, heat, orbit, start3d, type V3 } from '../viz3d';

const STEP = { kind: 'step' } as const;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ==================================================================== n2p1 - Find the Submarine */

/** Speed of sound in seawater, m/s. A millisecond of timing error is 1.5 m of range. */
export const SOUND = 1500;

/**
 * Condition number of the linearised ranging system for a hydrophone layout.
 * Rows are unit vectors from the target to each hydrophone: spread out gives about 1.4,
 * collinear is singular. This is the same calculation the guide asks for.
 */
export function layoutCondition(hydro: V3[], target: V3): number {
  const A = hydro.map(h => {
    const d: V3 = [h[0] - target[0], h[1] - target[1], h[2] - target[2]];
    const n = Math.hypot(d[0], d[1], d[2]) || 1e-12;
    return [d[0] / n, d[1] / n, d[2] / n];
  });
  const M = [0, 1, 2].map(i => [0, 1, 2].map(j => A.reduce((s, r) => s + r[i] * r[j], 0)));
  const mul = (v: number[]) => M.map(row => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
  const nrm = (v: number[]) => Math.hypot(v[0], v[1], v[2]) || 1e-300;
  let v = [1, 0.3, -0.2], lmax = 0;
  for (let i = 0; i < 200; i++) { const w = mul(v); lmax = nrm(w); v = w.map(x => x / lmax); }
  const Ms = [0, 1, 2].map(i => [0, 1, 2].map(j => (i === j ? lmax : 0) - M[i][j]));
  const muls = (u: number[]) => Ms.map(row => row[0] * u[0] + row[1] * u[1] + row[2] * u[2]);
  let u = [0.2, -1, 0.5], lshift = 0;
  for (let i = 0; i < 200; i++) { const w = muls(u); lshift = nrm(w); u = w.map(x => x / lshift); }
  const lmin = lmax - lshift;
  if (lmin <= 1e-9) return Infinity;
  return Math.sqrt(lmax / lmin);
}

VIZ.sonargeom = {
  ...STEP,
  title: 'Where you put the listeners matters more than how good your clock is',
  eq: 'position error = condition number x (timing error x c)',
  note: 'Four hydrophones on the sea floor. Spread them out and a millisecond of timing error is about a metre of position error. Slide them into a line and the system becomes singular: the solver still returns an answer, confidently, and it is nonsense. Drag to turn.',
  h: 340,
  params: [
    { k: 'spread', label: 'How spread out the hydrophones are', min: 0.02, max: 1, val: 1, step: 0.02 },
    { k: 'terr', label: 'Timing error', min: 0.1, max: 10, val: 1, step: 0.1, unit: ' ms' },
  ],
  init(_P: any, c: VizCtx) { return { ...start3d(c, { dist: fit(3.6), pitch: 0.42, yaw: 0.6, target: [0, 0, -1] }) }; },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    s.floor(3, 8, 'rgba(90,120,150,.18)');
    for (let i = -3; i <= 3; i++) s.seg([i, -3, -2], [i, 3, -2], 'rgba(90,110,130,.3)', 1);
    const t = Number(P.spread);
    const base: V3[] = [[-2, -2, -2], [2, -2, -2], [0, 2, -2], [0, 0, -2]];
    const line: V3[] = [[-2, 0, -2], [-0.7, 0, -2], [0.7, 0, -2], [2, 0, -2]];
    const hydro: V3[] = base.map((b, i) => [b[0] * t + line[i][0] * (1 - t), b[1] * t + line[i][1] * (1 - t), -2]);
    const target: V3 = [0.4, -0.3, -1.2];
    for (const h of hydro) { s.dot(h, 5, '#58a6ff', 8); s.seg(h, target, 'rgba(88,166,255,.3)', 1.2); }
    s.dot(target, 6, '#f0883e', 12);
    s.txt([target[0], target[1], target[2] + 0.3], 'submarine', '#f0883e');
    const k = layoutCondition(hydro, target);
    const err = Math.min(k * Number(P.terr) * 0.001 * SOUND, 4000);
    S.k = k; S.err = err;
    const rr = Math.min(err / 1000, 2.5);
    if (rr > 0.02) {
      const ring: V3[] = [];
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * 2 * Math.PI;
        ring.push([target[0] + rr * Math.cos(a), target[1] + rr * Math.sin(a), target[2]]);
      }
      s.line(ring, k > 100 ? 'rgba(248,81,73,.8)' : 'rgba(63,185,80,.8)', 2);
    }
    s.render();
  },
  stats(S: any, P: any) {
    const k = S.k ?? 0;
    return [
      ['Condition number', Number.isFinite(k) && k < 1e6 ? k.toFixed(2) : 'singular', ''],
      ['Range error', (Number(P.terr) * 0.001 * SOUND).toFixed(2), ' m'],
      ['Position error', (S.err ?? 0) > 3900 ? '> 4 km' : (S.err ?? 0).toFixed(0) + ' m', ''],
      ['Verdict', k > 100 ? 'useless fix' : 'usable fix', ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n2p2 - Radiation Shield */

VIZ.attenuation = {
  ...STEP,
  title: 'Why more shielding can make things worse',
  eq: 'no secondaries: I(x) = I0 exp(-mu x)',
  note: 'With nothing but absorption the dose behind the wall falls exponentially, and that is the exact case your Monte Carlo has to reproduce. Turn on secondary production and the curve stops falling: the shield starts making its own particles, which is the real problem with heavy cosmic-ray shielding.',
  h: 310,
  params: [
    { k: 'mu', label: 'Attenuation mu', min: 0.01, max: 0.12, val: 0.05, step: 0.005, unit: ' /mm' },
    { k: 'sec', label: 'Secondary production', min: 0, max: 1, val: 0.35, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg();
    c.view(0, 200, 0, 1.15);
    c.grid(); c.axes('shield thickness (mm)', 'dose behind it'); c.ticks();
    const pure: [number, number][] = [], real: [number, number][] = [];
    let best = 1, bestAt = 0;
    for (let x = 0; x <= 200; x += 2) {
      const a = Math.exp(-P.mu * x);
      pure.push([x, a]);
      const sec = P.sec * (1 - Math.exp(-P.mu * x * 0.6)) * Math.exp(-P.mu * x * 0.25);
      const total = a + sec;
      real.push([x, total]);
      if (total < best) { best = total; bestAt = x; }
    }
    c.path(pure, 'rgba(160,185,210,.8)', 1.6);
    c.path(real, '#f0883e', 2.4);
    if (P.sec > 0.02) { c.dot(bestAt, best, 4, '#3fb950', 8); c.txt(c.X(bestAt), c.Y(best) - 12, 'best thickness', '#3fb950', 11); }
    c.legend([['absorption only (exact)', 'rgba(160,185,210,.8)'], ['with secondaries', '#f0883e']]);
    S.best = best; S.bestAt = bestAt;
  },
  stats(S: any, P: any) {
    return [
      ['Mean free path 1/mu', (1 / P.mu).toFixed(1), ' mm'],
      ['Past 20 mm, no secondaries', Math.exp(-P.mu * 20).toFixed(3), ''],
      ['Best thickness', (S.bestAt ?? 0).toFixed(0), ' mm'],
      ['Dose there', (S.best ?? 0).toFixed(3), ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n2p3 - Build a Bridge */

VIZ.bridgeresonance = {
  ...STEP,
  title: 'A small push at the right rhythm beats a big push at the wrong one',
  eq: 'amplitude peaks where the driving frequency meets a natural frequency',
  note: 'Sweep the driving frequency and watch the response. The peak sits exactly at the frequency the structure already wants to move at, and its height is set almost entirely by damping. Tacoma Narrows had almost none, which is why a modest wind took the bridge apart.',
  h: 310,
  params: [
    { k: 'f0', label: 'Natural frequency', min: 0.2, max: 3, val: 0.8, step: 0.05, unit: ' Hz' },
    { k: 'zeta', label: 'Damping ratio', min: 0.002, max: 0.2, val: 0.02, step: 0.002 },
    { k: 'f', label: 'Driving frequency', min: 0.05, max: 3, val: 0.8, step: 0.01, unit: ' Hz' },
  ],
  init() { return {}; },
  draw(c: VizCtx, S: any, P: any) {
    c.resize(); c.bg();
    const amp = (f: number) => { const r = f / P.f0; return 1 / Math.sqrt((1 - r * r) ** 2 + (2 * P.zeta * r) ** 2); };
    const peak = amp(P.f0);
    c.view(0, 3, 0, Math.max(6, peak * 1.15));
    c.grid(); c.axes('driving frequency (Hz)', 'amplitude (x static)'); c.ticks();
    const pts: [number, number][] = [];
    for (let f = 0.02; f <= 3; f += 0.01) pts.push([f, amp(f)]);
    c.path(pts, '#58a6ff', 2.2);
    for (const z of [0.05, 0.1, 0.2]) {
      if (Math.abs(z - P.zeta) < 1e-6) continue;
      const q: [number, number][] = [];
      for (let f = 0.02; f <= 3; f += 0.01) {
        const r = f / P.f0;
        q.push([f, 1 / Math.sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2)]);
      }
      c.path(q, 'rgba(140,170,200,.3)', 1.2);
    }
    c.dot(P.f, amp(P.f), 5, amp(P.f) > 5 ? '#f85149' : '#3fb950', 10);
    c.chip(14, 20, `x ${amp(P.f).toFixed(1)} the static deflection`, amp(P.f) > 5 ? '#f85149' : '#3fb950');
    S.amp = amp(P.f); S.peak = peak;
  },
  stats(S: any, P: any) {
    return [
      ['At resonance', (S.peak ?? 0).toFixed(1), 'x static'],
      ['Right now', (S.amp ?? 0).toFixed(2), 'x static'],
      ['Half-power bandwidth', (2 * P.zeta * P.f0).toFixed(3), ' Hz'],
      ['Verdict', (S.amp ?? 0) > 5 ? 'tearing itself apart' : 'holding', ''],
    ] as [string, string | number, string?][];
  },
};

/* ==================================================================== n2p4 - Ambulance Rush */

VIZ.coverage = {
  ...STEP,
  title: 'Who you can reach in eight minutes',
  eq: 'travel time = sum of (road length / road speed)',
  note: 'Each station lights up the area it can reach in time. The dark gaps between them are where the target is missed, and moving one station changes the picture more than adding a seventh ambulance. Drag to turn.',
  h: 340,
  params: [
    { k: 'stations', label: 'Stations', min: 1, max: 6, val: 3, step: 1 },
    { k: 'minutes', label: 'Target response', min: 4, max: 15, val: 8, step: 1, unit: ' min' },
    { k: 'traffic', label: 'Traffic slowdown', min: 1, max: 2.5, val: 1.3, step: 0.1, unit: 'x' },
  ],
  init(_P: any, c: VizCtx) { return { ...start3d(c, { dist: fit(5.4), pitch: 0.62, yaw: 0.35 }) }; },
  pointer(S: any, _P: any, _c: VizCtx, sx: number, sy: number, phase: string) { orbit(S, sx, sy, phase); },
  draw(c: VizCtx, S: any, P: any) {
    const s = begin(c, S);
    const span = 4.5;
    for (let i = -4; i <= 4; i++) {
      const main = i % 2 === 0;
      const col = main ? 'rgba(150,180,210,.5)' : 'rgba(120,145,170,.25)';
      s.seg([i, -span, 0], [i, span, 0], col, main ? 2 : 1);
      s.seg([-span, i, 0], [span, i, 0], col, main ? 2 : 1);
    }
    const sites: V3[] = ([[-2.6, -2.6, 0], [2.4, 2.2, 0], [-2.2, 2.4, 0], [2.6, -2.4, 0], [0, 0, 0], [0, -3.4, 0]] as V3[]).slice(0, P.stations);
    const speed = 40 / Number(P.traffic);
    const reach = (speed * Number(P.minutes)) / 60;
    const unit = 1.1;
    let covered = 0, total = 0;
    const N = 30;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const x = -span + (2 * span * i) / (N - 1), y = -span + (2 * span * j) / (N - 1);
        let best = Infinity;
        for (const st of sites) best = Math.min(best, (Math.abs(x - st[0]) + Math.abs(y - st[1])) * unit);
        total++;
        const mins = (best / speed) * 60;
        if (mins <= P.minutes) covered++;
        s.dot([x, y, -0.02], 3.2, heat(clamp(mins / (P.minutes * 1.8), 0, 1), mins <= P.minutes ? 0.55 : 0.3));
      }
    }
    for (const st of sites) s.dot([st[0], st[1], 0.12], 6, '#e6edf3', 10);
    S.cov = (100 * covered) / total; S.reach = reach;
    s.render();
  },
  stats(S: any, P: any) {
    return [
      [`Within ${P.minutes} min`, (S.cov ?? 0).toFixed(0), ' % of the city'],
      ['Reach per station', (S.reach ?? 0).toFixed(1), ' km'],
      ['Effective speed', (40 / Number(P.traffic)).toFixed(0), ' km/h'],
      ['Stations', P.stations, ''],
    ] as [string, string | number, string?][];
  },
};

export const CONCEPTS_2 = ['sonargeom', 'attenuation', 'bridgeresonance', 'coverage'] as const;
