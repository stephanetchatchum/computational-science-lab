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
function flyPid(kp: number, ki: number, kd: number) {
  let s = start(); s.y -= 30;
  let t = 0, cl = 0.45, I = 0, last = gs(s.z) - s.y;
  const T: number[] = [], E: number[] = [];
  while (s.y > 0 && t < 400) {
    const e = gs(s.z) - s.y;
    I += e * DT; const rate = (e - last) / DT; last = e;
    const cmd = clip(0.45 + kp * e + ki * I + kd * rate, 0, 1.6);
    cl += ((cmd - cl) * DT) / 0.5;
    s = step(s, cl, cdOf(cl), 0, DT); t += DT;
    T.push(t); E.push(e);
  }
  return { T, E, r: touch(s, t) };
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

describe('Project 1 build tasks, steps 6 to 19: structure', () => {
  it('one task list per guide step, each ending with Git', () => {
    expect(LAND_TASKS.length).toBe(LAND_GUIDE.steps.length);
    expect(LAND_TASKS.length).toBe(19);
    LAND_TASKS.slice(5).forEach((t, i) => {
      expect(t.length, `step ${i + 6}`).toBeGreaterThanOrEqual(2);
      expect(t.length, `step ${i + 6}`).toBeLessThanOrEqual(9);
      expect(t[t.length - 1].task).toMatch(/^Save your work to Git/);
      expect(t[t.length - 1].pattern).toContain(`Step ${i + 6}:`);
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
