/**
 * Numbers quoted in the Project 1 build tasks, steps 6 to 19 (src/content/v3/tasks0.ts).
 * The physics is re-implemented here exactly as the cards tell the learner to write it
 * (speed first, then position: semi-implicit Euler), so every check number is recomputed.
 * Evolution and noisy-trial numbers come from a Python reference run (numpy's PCG64 cannot be
 * reproduced here); for those only the arithmetic around them is checked.
 */
import { describe, it, expect } from 'vitest';
import { LAND_TASKS } from '../src/content/v3/tasks0';
import { LAND_GUIDE } from '../src/content/v3/guides0';

const RHO = 1.225, AREA = 16, MASS = 2200, G = 9.81, THRUST_MAX = 6000;
type St = { z: number; y: number; vz: number; vy: number };
const lift = (v: number, cl: number) => 0.5 * RHO * v ** 2 * AREA * cl;
const trim = (m: number, s: number, cl: number, rho: number) => Math.sqrt((2 * m * G) / (rho * s * cl));
function step(s: St, cl: number, cd: number, thr: number, dt: number, explicit = false): St {
  const v = Math.hypot(s.vz, s.vy), g = Math.atan2(s.vy, s.vz);
  const L = lift(v, cl), D = 0.5 * RHO * v ** 2 * AREA * cd, T = thr * THRUST_MAX;
  const fwd = T * Math.cos(g) - D * Math.cos(g) - L * Math.sin(g);
  const up = T * Math.sin(g) - D * Math.sin(g) + L * Math.cos(g) - MASS * G;
  const vz = s.vz + (fwd / MASS) * dt, vy = s.vy + (up / MASS) * dt;
  return explicit ? { z: s.z + s.vz * dt, y: s.y + s.vy * dt, vz, vy } : { z: s.z + vz * dt, y: s.y + vy * dt, vz, vy };
}
const TAN3 = Math.tan((3 * Math.PI) / 180), START_Z = -600 / TAN3, STALL = trim(MASS, AREA, 1.6, RHO), DT = 0.05;
const gs = (z: number) => -z * TAN3;
const cdOf = (cl: number) => 0.017 + 0.03 * cl ** 2;
const start = (): St => ({ z: START_Z, y: 600, vz: 70 * Math.cos((3 * Math.PI) / 180), vy: -70 * Math.sin((3 * Math.PI) / 180) });
const clip = (x: number, a: number, b: number) => Math.min(Math.max(x, a), b);
const touch = (s: St, t: number) => ({ sink: -s.vy, speed: Math.hypot(s.vz, s.vy), x: s.z, t, landed: s.y <= 0 });
function flyOpen(cl: number, thr: number) {
  let s = start(), t = 0;
  while (s.y > 0 && t < 400) { s = step(s, cl, cdOf(cl), thr, DT); t += DT; }
  return touch(s, t);
}
function controls(he: number, v: number, sink: number, w: number[]): [number, number] {
  return [clip(w[0] + (w[1] * he) / 10 + w[2] * (sink - 3), 0, 1.6), clip(w[3] + (w[4] * he) / 10 + (w[5] * (v - 70)) / 10, 0, 1)];
}
function fly(w: number[]) {
  let s = start(), t = 0, cl = 0.45;
  while (s.y > 0 && t < 400) {
    const [cmd, thr] = controls(gs(s.z) - s.y, Math.hypot(s.vz, s.vy), -s.vy, w);
    cl += ((cmd - cl) * DT) / 0.5;
    s = step(s, cl, cdOf(cl), thr, DT); t += DT;
  }
  return touch(s, t);
}
function fitness(r: { sink: number; x: number; landed: boolean }, stalled = false) {
  if (!r.landed) return -1000;
  let f = -10 * r.sink - Math.abs(r.x - 500) / 100;
  if (stalled) f -= 100;
  if (!(r.x >= 0 && r.x <= 3000)) f -= 100;
  return f;
}
// The flare (step 19, page 10): below 10 m, add 0.1 × (sink − height ÷ 3) to the command, before the clip.
function flyPid(kp: number, ki: number, kd: number, flare = false) {
  let s = start(); s.y -= 30;
  let t = 0, cl = 0.45, I = 0, last = gs(s.z) - s.y, stalled = false;
  let flareAt: { t: number; z: number; sink: number } | null = null;
  const T: number[] = [], E: number[] = [];
  while (s.y > 0 && t < 400) {
    const e = gs(s.z) - s.y;
    I += e * DT; const rate = (e - last) / DT; last = e;
    let raw = 0.45 + kp * e + ki * I + kd * rate;
    if (flare && s.y < 10) { if (!flareAt) flareAt = { t, z: s.z, sink: -s.vy }; raw += 0.1 * (-s.vy - s.y / 3); }
    const cmd = clip(raw, 0, 1.6);
    cl += ((cmd - cl) * DT) / 0.5;
    s = step(s, cl, cdOf(cl), 0, DT); t += DT;
    if (Math.hypot(s.vz, s.vy) < STALL) stalled = true;
    T.push(t); E.push(e);
  }
  return { T, E, r: touch(s, t), stalled, flareAt };
}
const overshoot = (E: number[]) => (Math.max(0, -Math.min(...E)) / E[0]) * 100;
const settling = (T: number[], E: number[]) => { for (let i = E.length - 1; i >= 0; i--) if (Math.abs(E[i]) > 1.5) return T[i]; return 0; };
const at = (_T: number[], E: number[], sec: number) => E[Math.round(sec / DT) - 1];
function period(T: number[], E: number[]) {
  const ups: number[] = [];
  for (let i = 1; i < E.length; i++) if (T[i] > 20 && E[i - 1] < 0 && E[i] >= 0) ups.push(T[i]);
  return (ups[ups.length - 1] - ups[0]) / (ups.length - 1);
}
const se = (p: number, n: number) => Math.sqrt((p * (1 - p)) / n);

// The page numbers main-path steps by position (guide 8, 11, 13, 19 show as 7, 8, 9, 10); Go further steps by name.
const PAGE: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 8: 7, 11: 8, 13: 9, 19: 10 };
const EXTRA_NAME: Record<number, string> = { 7: 'stall test', 9: 'instruments', 10: 'step size', 12: 'controller as numbers', 14: 'breaking gain', 15: 'learning', 16: 'noisy world', 17: 'crosswind', 18: 'unseen runway' };
const COMMIT: Record<number, string> = Object.fromEntries(Array.from({ length: 19 }, (_, i) => i + 1).map(n => [n, PAGE[n] ? `"Step ${PAGE[n]}: ` : `"Go further, ${EXTRA_NAME[n]}: `]));

describe('Project 1 build tasks, steps 6 to 19: structure', () => {
  it('one task list per guide step, each ending with Git', () => {
    expect(LAND_TASKS.length).toBe(LAND_GUIDE.steps.length);
    expect(LAND_TASKS.length).toBe(19);
    LAND_TASKS.slice(5).forEach((t, i) => {
      expect(t.length, `step ${i + 6}`).toBeGreaterThanOrEqual(2);
      expect(t.length, `step ${i + 6}`).toBeLessThanOrEqual(9);
      expect(t[t.length - 1].task).toMatch(/^Save your work to Git/);
      expect(t[t.length - 1].pattern).toContain(COMMIT[i + 6]);
    });
  });
  it('no unfinished placeholders', () => {
    for (const t of LAND_TASKS.flat()) expect(JSON.stringify(t)).not.toMatch(/_CHECK|TODO|UNVERIFIED/);
  });
});

describe('numbers in the "What we want" and "How it works" parts of the rewritten cards', () => {
  it('steps 1 to 5', () => {
    expect(3000 / 2).toBe(1500);                       // runway middle
    expect(-(0.6 + 1.5)).toBeCloseTo(-2.1, 12);       // weight arrow middle
    expect((70 * 1) / 60).toBeCloseTo(1.2, 1);         // metres per frame at 60 frames a second
    expect(Date.UTC(2026, 11, 15) / 1000 / 1e9).toBeCloseTo(1.8, 1);   // time.time() is about 1.8 billion
    expect(9.81 * 11.06).toBeCloseTo(108.5, 1);
    expect(-(MASS * G) / MASS).toBeCloseTo(-9.81, 12);
  });
  it('steps 6 to 10', () => {
    expect(Math.hypot(70, 0)).toBe(70);
    expect(lift(70, 1.6) - MASS * G).toBeCloseTo(55250, 0);
    const full = step({ z: 0, y: 600, vz: 37.1, vy: 0 }, 1.6, 1.6 / 17, 1, 0.05);
    expect(full.vz).toBeCloseTo(37.2075, 4); expect(full.z).toBeCloseTo(1.8604, 4);
    expect((THRUST_MAX / MASS) * 0.05).toBeCloseTo(0.136, 3);
    expect(0.05 * 60).toBeCloseTo(3, 12);              // one 0.05 s step per frame: three times too fast
    expect((Math.atan(1 / 17) * 180) / Math.PI).toBeCloseTo(3.37, 2);
  });
  it('steps 11 to 18', () => {
    const t = touch({ z: 420, y: 0, vz: 69, vy: -2.1 }, 160);
    expect(t.sink).toBeCloseTo(2.1, 12); expect(t.speed).toBeCloseTo(69.03, 2); expect(t.landed).toBe(true);
    expect(DT / 0.5).toBeCloseTo(0.1, 12);             // the nose moves one tenth of the way each step
    expect(-10 * 2 - 200 / 100).toBe(-22);
    expect((0.678 - 0.316) * 100).toBeCloseTo(36.2, 1);
    expect(2 * (se(0.678, 1000) + se(0.316, 1000)) * 100).toBeCloseTo(5.9, 1);
    expect(Math.sqrt(4)).toBe(2);
  });
});

describe('steps 6 to 9: lift, stall, drag, sink', () => {
  it('lift and level flight', () => {
    expect(lift(70, 1.6)).toBeCloseTo(76832, 6);
    expect(0.5 * RHO * (70 ^ 2) * AREA * 1.6).toBeCloseTo(1066.24, 6);   // the ^ mistake
    expect((lift(70, 1.6) - MASS * G) / MASS).toBeCloseTo(25.11, 2);
    expect(lift(70, 1.6) / 7000).toBeCloseTo(10.98, 2);
    expect((MASS * G) / (0.5 * RHO * 70 ** 2 * AREA)).toBeCloseTo(0.4494, 4);
  });
  it('step 6 frame-by-frame flight with lift straight up', () => {
    const run = (cl: number) => {
      let y = 600, vy = 0, z = START_Z, t = 0, t1000 = -1; const dt = 1 / 60;
      while (z < 0 && y > 0 && y < 5000) {
        const v = Math.hypot(70, vy); vy += ((lift(v, cl) - MASS * G) / MASS) * dt; y += vy * dt; z += 70 * dt; t += dt;
        if (t1000 < 0 && y > 1000) t1000 = t;
      }
      return { y, t1000 };
    };
    expect(run(1.6).t1000).toBeCloseTo(3.6, 1);
    expect(run((MASS * G) / (0.5 * RHO * 70 ** 2 * AREA)).y).toBeCloseTo(600, 3);
    expect(run(0.45).y).toBeCloseTo(786, 0);
    expect(run(0.449).y).toBeCloseTo(482, 0);
  });
  it('stall speed and its wrong versions', () => {
    expect(trim(2200, 16, 1.6, 1.225)).toBeCloseTo(37.10, 2);
    expect((2 * MASS * G) / (RHO * AREA * 1.6)).toBeCloseTo(1376.4, 1);
    expect(Math.sqrt((2 * MASS) / (RHO * AREA * 1.6))).toBeCloseTo(11.85, 2);
    expect(11448.68 / 37.1).toBeCloseTo(308.6, 1);
  });
  it('the engine-off glide', () => {
    expect(1.6 / 17).toBeCloseTo(0.0941, 4);
    expect(-(0.5 * RHO * 37.1 ** 2 * AREA * (1.6 / 17))).toBeCloseTo(-1269.5, 1);
    expect(-(0.5 * RHO * 37.1 ** 2 * AREA * (1.6 / 17)) / MASS).toBeCloseTo(-0.577, 3);
    expect(600 * 17).toBe(10200);
    for (const dt of [1 / 60, 0.05]) {
      let s: St = { z: START_Z, y: 600, vz: 37.1, vy: 0 }, t = 0; const ang: number[] = [], sink: number[] = [];
      while (s.y > 0) { s = step(s, 1.6, 1.6 / 17, 0, dt); t += dt; ang.push((Math.atan2(s.vy, s.vz) * 180) / Math.PI); sink.push(-s.vy); }
      expect(Math.abs(s.z - -1241.7)).toBeLessThan(1.5);
      expect(t).toBeCloseTo(276, 0);
      expect(ang[ang.length - 1]).toBeCloseTo(-3.37, 1);
      expect(sink[sink.length - 1]).toBeCloseTo(2.18, 1);
      const i10 = Math.round(10 / dt) - 1, i20 = Math.round(20 / dt) - 1;
      expect(ang[i10]).toBeCloseTo(-5.65, 0);  // "about 3.7 m/s of sink at 10 s"
      expect(sink[i10]).toBeCloseTo(3.7, 1);
      expect(Math.abs(ang[i20] + 2.5)).toBeLessThan(0.1);
    }
    expect((Math.atan(1 / 17) * 180) / Math.PI).toBeCloseTo(3.37, 2);
  });
  it('sink rate', () => {
    expect(70 * Math.sin((3 * Math.PI) / 180)).toBeCloseTo(3.664, 3);
    expect(70 * Math.sin(3)).toBeCloseTo(9.88, 2);
  });
});

describe('step 10: step_aircraft and the step size', () => {
  it('one step', () => {
    const s = step({ z: 0, y: 600, vz: 37.1, vy: 0 }, 1.6, 1.6 / 17, 0, 0.05);
    expect(s.z).toBeCloseTo(1.8536, 4); expect(s.y).toBeCloseTo(600, 4); expect(s.vz).toBeCloseTo(37.0711, 4); expect(s.vy).toBeCloseTo(2.47e-6, 7);
  });
  it('convergence, both ways of moving', () => {
    const glide = (dt: number, ex: boolean) => { let s: St = { z: 0, y: 600, vz: 37.1, vy: 0 }; for (let i = 0; i < Math.round(60 / dt); i++) s = step(s, 1.6, 1.6 / 17, 0, dt, ex); return s.y; };
    const semi = [0.1, 0.05, 0.025, 0.0125].map(d => glide(d, false)), expl = [0.1, 0.05, 0.025, 0.0125].map(d => glide(d, true));
    [469.164, 469.464, 469.599, 469.663].forEach((v, i) => expect(semi[i]).toBeCloseTo(v, 2));
    [469.458, 469.604, 469.668, 469.697].forEach((v, i) => expect(expl[i]).toBeCloseTo(v, 2));
    expect(semi[1] - semi[0]).toBeCloseTo(0.30, 2); expect(semi[2] - semi[1]).toBeCloseTo(0.135, 2); expect(semi[3] - semi[2]).toBeCloseTo(0.064, 2);
  });
  it('dt = 2 blows up', () => {
    let s: St = { z: 0, y: 600, vz: 37.1, vy: 0 }; const ys: number[] = [];
    for (let i = 0; i < 28; i++) { s = step(s, 1.6, 1.6 / 17, 0, 2); ys.push(s.y); }
    expect(ys[6]).toBeCloseTo(543.7, 0); expect(ys[10]).toBeCloseTo(614.3, 0); expect(ys[14]).toBeCloseTo(465.2, 0);
    expect(ys[20]).toBeCloseTo(-2094, -1);
    expect(Math.abs(ys[27])).toBeGreaterThan(1e100);   // in Python, step 29 then overflows: OverflowError at 58 s
  });
  it('the step 10 glide in main.py', () => {
    let s: St = { z: START_Z, y: 600, vz: 37.1, vy: 0 }, t = 0;
    while (s.y > 0) { s = step(s, 1.6, 1.6 / 17, 0, DT); t += DT; }
    expect(s.z).toBeCloseTo(-1242.4, 0); expect(t).toBeCloseTo(276.0, 1);
  });
});

describe('steps 11 and 12: approach and controller', () => {
  it('approach helpers', () => {
    expect(gs(START_Z)).toBeCloseTo(600, 9); expect(gs(-6000)).toBeCloseTo(314.4, 1);
    expect(cdOf(1.6)).toBeCloseTo(0.0938, 4); expect(cdOf(0.45)).toBeCloseTo(0.0231, 4);
    expect(START_Z).toBeCloseTo(-11448.68, 2); expect(start().vz).toBeCloseTo(69.904, 3); expect(start().vy).toBeCloseTo(-3.664, 3);
    expect(STALL).toBeCloseTo(37.10, 2);
  });
  it('open-loop landings', () => {
    const a = flyOpen(0.45, 0);
    expect(a.sink).toBeCloseTo(3.553, 3); expect(a.x).toBeCloseTo(263.8, 1); expect(a.t).toBeCloseTo(167.75, 2); expect(a.speed).toBeCloseTo(69.9, 1);
    const b = flyOpen(0.4, 0); expect(b.x).toBeCloseTo(-975, 0); expect(b.sink).toBeCloseTo(5.39, 2);
    expect(flyOpen(0.45, 0.1).x).toBeCloseTo(14106, 0);
  });
  it('controls and fitness', () => {
    expect(controls(20, 70, 3, [0.45, 0.1, 0, 0, 0, 0])[0]).toBeCloseTo(0.65, 12);
    expect(fitness({ sink: 2, x: 700, landed: true })).toBeCloseTo(-22, 12);
    expect(fitness(flyOpen(0.45, 0))).toBeCloseTo(-37.89, 2);
    expect(-10 * 1 - 1500 / 100).toBe(-25);   // 1 km short only costs 15 points by distance
    const f = fly([0.45, 0, 0, 0, 0, 0]), o = flyOpen(0.45, 0);
    expect(f.sink).toBe(o.sink); expect(f.x).toBe(o.x);
  });
});

describe('the one-week main path: steps 8, 11, 13 and 19 without the extras', () => {
  const MAIN = [8, 11, 13, 19];
  it('the main-path steps fit: 9 cards or fewer, last card Git, no extra', () => {
    for (const n of MAIN) {
      const t = LAND_TASKS[n - 1];
      expect(t.length, `step ${n}`).toBeLessThanOrEqual(9);
      expect(t[t.length - 1].pattern).toContain(COMMIT[n]);
      expect(LAND_GUIDE.steps[n - 1].extra, `step ${n}`).toBeFalsy();
    }
    for (const n of [7, 9, 10, 12, 14, 15, 16, 17, 18]) expect(LAND_GUIDE.steps[n - 1].extra, `step ${n}`).toBeTruthy();
  });
  it('the main path never leans on an extra: no trim_speed, sink_rate, fly( or controls( before it is made', () => {
    for (const n of MAIN) {
      const text = JSON.stringify(LAND_TASKS[n - 1]) + JSON.stringify(LAND_GUIDE.steps[n - 1]);
      expect(text, `step ${n}`).not.toMatch(/trim_speed|sink_rate\(|\{\{fly\(|controls\(|data\/best|fitness\.png/);
    }
  });
  it('commit messages and step references use the numbers the page shows', () => {
    expect(LAND_TASKS[7].at(-1)!.pattern).toContain('"Step 7: ');
    expect(LAND_TASKS[10].at(-1)!.pattern).toContain('"Step 8: ');
    expect(LAND_TASKS[12].at(-1)!.pattern).toContain('"Step 9: ');
    expect(LAND_TASKS[18].at(-1)!.pattern).toContain('"Step 10: ');
    expect(LAND_TASKS[6].at(-1)!.pattern).toContain('"Go further, stall test: ');
    // Every learner-visible "step N" is a page number (1 to 10); Go further steps are called by name.
    const strip = (o: unknown) => JSON.stringify(o, (k, v) => (k === 'code' ? undefined : v));
    for (const [i, st] of LAND_GUIDE.steps.entries()) {
      for (const m of (strip(st.tasks) + strip({ ...st, tasks: undefined })).matchAll(/[Ss]teps? (\d+)/g)) expect(Number(m[1]), `guide step ${i + 1}: ${m[0]}`).toBeLessThanOrEqual(10);
    }
    for (const n of Object.keys(EXTRA_NAME).map(Number)) {
      const first = LAND_TASKS[n - 1][0];
      if ([7, 9, 10, 12].includes(n)) expect(first.goal, `step ${n}`).toMatch(/You already have/);
    }
  });
  it('test counts: one test on the main path; the extras say how many more', () => {
    expect(LAND_GUIDE.steps[7].see).toContain('**1 passed**');
    expect(LAND_GUIDE.steps[7].code).toContain('import numpy as np');
    expect(LAND_TASKS[7].map(t => t.check ?? '').join(' ')).toContain('**1 passed**');
    expect(LAND_GUIDE.steps[6].see).toContain('**3 passed**');     // step 7 after the main path: 1 + 2
    expect(LAND_GUIDE.steps[8].see).toContain('**2 passed**');     // step 9 first: 1 + 1
    expect(LAND_TASKS[8].map(t => t.check ?? '').join(' ')).toContain('**4 passed** after Go further: stall test');   // 1 + 2 + 1
    expect(LAND_GUIDE.steps[9].see).toContain('**5 passed**');     // step 10 after 7: 1 + 2 + 2
    expect(1 + 2 + 1 + 2).toBe(6);
    for (const n of [11, 13, 19]) expect(JSON.stringify(LAND_TASKS[n - 1]) + (LAND_GUIDE.steps[n - 1].see ?? '')).not.toMatch(/\d passed/);
  });
  it('step 8: C_L 1.6 at 37.1 m/s holds the weight', () => {
    const v = Math.sqrt((2 * MASS * G) / (RHO * AREA * 1.6));
    expect(v).toBeCloseTo(37.0999, 4);
    expect(lift(v, 1.6)).toBeCloseTo(MASS * G, 6);
    expect(MASS * G).toBeCloseTo(21582, 6);
    expect(600 * 17 - 11448.68).toBeCloseTo(-1248.68, 2);
  });
  it('step 8: the phugoid angles quoted in the last card', () => {
    let s: St = { z: START_Z, y: 600, vz: STALL, vy: 0 }; const ang: number[] = [];
    for (let i = 0; i < 400; i++) { s = step(s, 1.6, 1.6 / 17, 0, 0.05); ang.push((Math.atan2(s.vy, s.vz) * 180) / Math.PI); }
    expect(Math.round(-ang[199] * 10) / 10).toBe(5.7);
    expect(Math.abs(ang[399] + 2.5)).toBeLessThan(0.1);   // "about 2.5°"
  });
  it('step 11: the replay readout, worked out from the log rows', () => {
    let s = start(), t = 0; const rows: [number, number, number][] = [];
    while (s.y > 0 && t < 400) { s = step(s, 0.45, cdOf(0.45), 0, DT); t += DT; rows.push([t, s.z, s.y]); }
    const sink = rows.slice(1).map((r, i) => (rows[i][2] - r[2]) / DT);
    const speed = rows.slice(1).map((r, i) => Math.hypot(r[1] - rows[i][1], r[2] - rows[i][2]) / DT);
    expect(rows.length).toBe(3355);
    expect(rows[0][2]).toBeCloseTo(599.8, 1); expect(Math.round(-rows[0][1])).toBe(11445);
    expect(sink[0]).toBeCloseTo(3.66, 2); expect(sink[sink.length - 1]).toBeCloseTo(3.553, 3);
    expect(Math.min(...sink)).toBeCloseTo(3.45, 2); expect(Math.max(...sink)).toBeCloseTo(3.69, 2);
    expect(Math.min(...sink)).toBeGreaterThan(3.4);
    expect(speed[0]).toBeCloseTo(70.0, 1); expect(speed[speed.length - 1]).toBeCloseTo(69.9, 1);
    expect(Math.min(...speed)).toBeCloseTo(69.8, 1); expect(Math.max(...speed)).toBeCloseTo(70.0, 1);
    expect(t / 60).toBeCloseTo(2.8, 1);      // about 2 minutes 48 s
    expect(Math.floor(t / 60)).toBe(2); expect(Math.round(t - 120)).toBe(48);
    expect(70 * Math.sin((3 * Math.PI) / 180)).toBeCloseTo(3.664, 3);
  });
  it('step 13: the first card, fly_pid with no control yet', () => {
    const r = flyPid(0, 0, 0);
    expect(r.E[0]).toBeCloseTo(30, 9); expect(r.E[r.E.length - 1]).toBeCloseTo(16.96, 2);
    expect(r.r.x).toBeCloseTo(-322.8, 1); expect(r.r.sink).toBeCloseTo(3.59, 2); expect(r.r.t).toBeCloseTo(159.35, 2);
    expect(DT / 0.5).toBeCloseTo(0.1, 12);
  });
  it('step 19 (page 10): the flare lands it', () => {
    const f = flyPid(0.005, 0.0005, 0.015, true);
    expect(f.r.landed).toBe(true); expect(f.stalled).toBe(false);
    expect(f.r.sink).toBeCloseTo(1.08, 2); expect(f.r.sink).toBeLessThan(3);
    expect(Math.round(f.r.x)).toBe(161); expect(f.r.x).toBeGreaterThan(0); expect(f.r.x).toBeLessThan(3000);
    expect(f.r.speed).toBeCloseTo(68.4, 1); expect(f.r.t).toBeCloseTo(171.1, 1);
    expect(Math.round(f.flareAt!.t)).toBe(166); expect(Math.round(-f.flareAt!.z)).toBe(181); expect(f.flareAt!.sink).toBeCloseTo(3.64, 2);
    expect(10 / 3).toBeCloseTo(3.3, 1); expect(3 / 3).toBe(1);   // the target sink at 10 m and at 3 m
    const plain = flyPid(0.005, 0.0005, 0.015);
    expect(plain.r.sink).toBeCloseTo(3.64, 2); expect(plain.flareAt).toBeNull();
  });
  it('step 19: the results table and the headline', () => {
    const PID = flyPid(0.005, 0.0005, 0.015), a = flyOpen(0.45, 0), b = flyOpen(0.4, 0);
    expect(PID.r.sink).toBeCloseTo(3.64, 2); expect(PID.r.sink).toBeGreaterThan(3);
    expect(settling(PID.T, PID.E)).toBeCloseTo(28.4, 1); expect(Math.round(PID.r.x)).toBe(10);
    expect(Math.round(a.x)).toBe(264); expect(a.sink).toBeCloseTo(3.55, 2);
    expect(Math.round(b.x)).toBe(-975); expect(b.sink).toBeCloseTo(5.4, 1);
    for (const x of [a.sink, b.sink, PID.r.sink, flyPid(0.005, 0, 0.015).r.sink, flyPid(0.005, 0, 0).r.sink]) expect(x).toBeGreaterThan(3);
    expect(70 * Math.sin((3 * Math.PI) / 180)).toBeCloseTo(3.66, 2);
    expect(MASS * G / (0.5 * RHO * 70 ** 2 * AREA)).toBeCloseTo(0.4494, 4);
  });
});

describe('steps 13 and 14: PID', () => {
  it('P, PD, PID from 30 m below', () => {
    const P = flyPid(0.005, 0, 0), PD = flyPid(0.005, 0, 0.015), PID = flyPid(0.005, 0.0005, 0.015);
    expect(P.E[0]).toBeCloseTo(30, 9);
    expect(at(P.T, P.E, 10)).toBeCloseTo(-14.56, 1); expect(at(P.T, P.E, 20)).toBeCloseTo(20.65, 1); expect(at(P.T, P.E, 60)).toBeCloseTo(-41.3, 0);
    expect(P.r.x).toBeCloseTo(-2000, -1); expect(P.r.sink).toBeCloseTo(44.9, 1); expect(overshoot(P.E)).toBeCloseTo(365, -1);
    expect(Math.max(...P.E.map(Math.abs))).toBeCloseTo(135, -1);
    expect(overshoot(PD.E)).toBe(0); expect(at(PD.T, PD.E, 60)).toBeCloseTo(5.26, 1); expect(at(PD.T, PD.E, 150)).toBeCloseTo(1.82, 1);
    expect(PD.r.x).toBeCloseTo(-24, 0); expect(PD.r.sink).toBeCloseTo(3.61, 2); expect(settling(PD.T, PD.E)).toBeCloseTo(161, 0);
    expect(overshoot(PID.E)).toBeCloseTo(23.8, 1); expect(Math.min(...PID.E)).toBeCloseTo(-7.15, 1);
    expect(settling(PID.T, PID.E)).toBeCloseTo(28.4, 1); expect(PID.r.x).toBeCloseTo(10.3, 0); expect(PID.r.sink).toBeCloseTo(3.64, 2);
    const os = 0.238, zeta = -Math.log(os) / Math.sqrt(Math.PI ** 2 + Math.log(os) ** 2);
    expect(zeta).toBeCloseTo(0.42, 2);
  });
  it('the sweep, the breaking gain and its period', () => {
    const want: [number, number, number][] = [[0.0025, 26.8, 40.9], [0.005, 23.8, 28.4], [0.01, 37.7, 28.4], [0.02, 62.8, 49.0], [0.03, 91.8, 176.8]];
    for (const [kp, os, st] of want) { const r = flyPid(kp, 0.0005, 0.015); expect(overshoot(r.E)).toBeCloseTo(os, 0); expect(settling(r.T, r.E)).toBeCloseTo(st, 0); }
    expect(overshoot(flyPid(0.04, 0.0005, 0.015).E)).toBeCloseTo(164, -1);
    expect(overshoot(flyPid(0.05, 0.0005, 0.015).E)).toBeCloseTo(250, -1);
    const k3 = flyPid(0.03, 0.0005, 0.015); expect(k3.r.sink).toBeCloseTo(5.48, 1); expect(period(k3.T, k3.E)).toBeCloseTo(8.07, 1);
    expect(flyPid(0.035, 0.0005, 0.015).r.x).toBeLessThan(0);
    const a = (0.5 * RHO * 70 ** 2 * AREA) / MASS;
    expect(a).toBeCloseTo(21.8, 1); expect(0.015 / 0.5).toBeCloseTo(0.03, 12);
    expect((2 * Math.PI) / Math.sqrt(a * 0.03)).toBeCloseTo(7.8, 1);
    expect(70 * Math.sin((3 * Math.PI) / 180)).toBeCloseTo(3.66, 2);   // the PID baseline
  });
});

describe('steps 15 to 19: numbers from the Python reference', () => {
  it('evolution: population arithmetic and the seed-1 best', () => {
    expect(60 - 10).toBe(50);
    // Python: default_rng(42).normal(0, 1, 6) starts 0.3047, -1.0400, 0.7505; that controller never lands (fitness -1000).
    // Seed 1, 60 generations: best fitness -41.2 (gen 1), -36.1 (10), -33.0 (20), -19.1 (30), -16.7 (40 to 60); sink 0.43, x 1737.
    expect(-10 * 0.434 - Math.abs(1737.5 - 500) / 100).toBeCloseTo(-16.7, 1);
  });
  it('survival rates and their standard errors', () => {
    expect(se(0.073, 1000) * 100).toBeCloseTo(0.8, 1);
    expect(se(0.06575, 4000) * 100).toBeCloseTo(0.4, 1);
    expect(se(0.678, 1000) * 100).toBeCloseTo(1.5, 1);
    expect(se(0.316, 1000) * 100).toBeCloseTo(1.5, 1);
    expect((0.678 - 0.316) * 100).toBeGreaterThan(2 * (se(0.678, 1000) + se(0.316, 1000)) * 100);
    expect((Math.asin(8 / 70) * 180) / Math.PI).toBeCloseTo(6.6, 1);
    expect(8 * 170).toBeGreaterThan(1000);
    expect(45 / 2).toBe(22.5);
  });
});
