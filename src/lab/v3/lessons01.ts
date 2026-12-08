/**
 * Lesson pictures for Project 1. Each one shows a single idea a learner meets before a build step.
 * Every number on screen is computed here with the formula the lesson teaches.
 */
import { VIZ, type VizCtx } from '../../content/legacy/viz.js';

const STEP = { kind: 'step' } as const;
const rad = (d: number) => (d * Math.PI) / 180;
const LESSON = '#9d8cff', FORCE = '#f0883e', UP = '#3fb950', BACK = '#58a6ff', MUTED = 'rgba(200,210,225,.55)';

export const G = 9.81, MASS = 2200, WEIGHT = MASS * G, RHO = 1.225, AREA = 16;
/** Sides of a right triangle from its hypotenuse and one angle. */
export function triangleSides(hyp: number, deg: number) { return { opp: hyp * Math.sin(rad(deg)), adj: hyp * Math.cos(rad(deg)) }; }
/** Lift in newtons. */
export function liftN(v: number, cl: number) { return 0.5 * RHO * v * v * AREA * cl; }
/** Free fall from rest: time to fall h metres. */
export function fallTime(h: number, g = G) { return Math.sqrt((2 * h) / g); }
/** Height after t seconds of free fall from h0: exactly, and with the stepping the learner's code uses (move with the old speed, then change the speed). */
export function fallExact(h0: number, t: number) { return h0 - 0.5 * G * t * t; }
export function fallStepped(h0: number, t: number, dt: number) {
  let y = h0, v = 0; const n = Math.round(t / dt);
  for (let i = 0; i < n; i++) { y += v * dt; v -= G * dt; }
  return y;
}

/** An arrow from (x0,y0) to (x1,y1) in world units, with a label beside its middle. */
function arrow(c: VizCtx, x0: number, y0: number, x1: number, y1: number, col: string, label?: string, w = 3, side = 1) {
  const X0 = c.X(x0), Y0 = c.Y(y0), X1 = c.X(x1), Y1 = c.Y(y1), L = Math.hypot(X1 - X0, Y1 - Y0);
  if (L < 3) return;
  const ctx = c.ctx, ux = (X1 - X0) / L, uy = (Y1 - Y0) / L, h = Math.min(12, L * 0.45);
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1 - ux * h * 0.8, Y1 - uy * h * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(X1, Y1); ctx.lineTo(X1 - ux * h - uy * h * 0.5, Y1 - uy * h + ux * h * 0.5); ctx.lineTo(X1 - ux * h + uy * h * 0.5, Y1 - uy * h - ux * h * 0.5); ctx.closePath(); ctx.fill(); ctx.restore();
  if (!label) return;
  // Put the label beside the arrow, never across it: step out along the perpendicular, then align away from the line.
  let nx = uy * side, ny = -ux * side; const mx = (X0 + X1) / 2 + nx * 12, my = (Y0 + Y1) / 2 + ny * 12;
  const align = nx > 0.35 ? 'left' : nx < -0.35 ? 'right' : 'center';
  c.txt(mx, ny < -0.35 ? my - 14 : ny > 0.35 ? my : my - 7, label, col, 13, align);
}
function box(c: VizCtx, x: number, y: number, w: number, h: number, fill: string, stroke = 'rgba(255,255,255,.35)') {
  const ctx = c.ctx, sx = c.X(x), sy = c.Y(y + h), sw = c.X(x + w) - sx, shh = c.Y(y) - sy;
  ctx.save(); ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.fillRect(sx, sy, sw, shh); ctx.strokeRect(sx, sy, sw, shh); ctx.restore();
}
function ground(c: VizCtx, x0: number, x1: number, y = 0) { c.path([[x0, y], [x1, y]], MUTED, 2); }
const n0 = (x: number) => Math.round(x).toLocaleString('en-US');

VIZ.trigtriangle = {
  ...STEP,
  title: 'One triangle, three ratios',
  eq: 'sin θ = opposite / hypotenuse  ·  cos θ = adjacent / hypotenuse  ·  tan θ = opposite / adjacent',
  note: 'Drag the angle and the hypotenuse. The ratios only care about the angle: change the hypotenuse and every side grows together, but sin, cos and tan stay put. That is why one angle is enough to find the sides.',
  h: 440,
  params: [
    { k: 'deg', label: 'Angle θ', min: 3, max: 80, val: 30, step: 1, unit: '°' },
    { k: 'hyp', label: 'Hypotenuse', min: 2, max: 10, val: 10, step: 0.5 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const deg = Number(P.deg), hyp = Number(P.hyp);
    const { opp, adj } = triangleSides(hyp, deg);
    c.resize(); c.bg(); c.view(-1, 11.5, -1.4, 10.4, true);
    const ctx = c.ctx;
    ctx.save(); ctx.fillStyle = 'rgba(157,140,255,.13)'; ctx.beginPath();
    ctx.moveTo(c.X(0), c.Y(0)); ctx.lineTo(c.X(adj), c.Y(0)); ctx.lineTo(c.X(adj), c.Y(opp)); ctx.closePath(); ctx.fill(); ctx.restore();
    c.path([[0, 0], [adj, 0]], UP, 3); c.path([[adj, 0], [adj, opp]], FORCE, 3); c.path([[0, 0], [adj, opp]], BACK, 3);
    const b = 0.45; c.path([[adj - b, 0], [adj - b, b], [adj, b]], MUTED, 1.4);
    const arc: [number, number][] = []; for (let i = 0; i <= 20; i++) { const a = rad(deg) * i / 20; arc.push([1.3 * Math.cos(a), 1.3 * Math.sin(a)]); }
    c.path(arc, '#e3b341', 2);
    c.txt(c.X(1.6 * Math.cos(rad(deg / 2))) + 6, c.Y(1.6 * Math.sin(rad(deg / 2))), `θ = ${deg}°`, '#e3b341', 13, 'left');
    c.txt(c.X(adj / 2), c.Y(0) + 18, `adjacent ${adj.toFixed(2)}`, UP, 13, 'center');
    c.txt(c.X(adj) + 8, c.Y(opp / 2), `opposite ${opp.toFixed(2)}`, FORCE, 13, 'left');
    c.txt(c.X(adj / 2) - 10, c.Y(opp / 2) - 10, `hypotenuse ${hyp.toFixed(1)}`, BACK, 13, 'right');
  },
  stats(_S: any, P: any) {
    const deg = Number(P.deg), hyp = Number(P.hyp); const { opp, adj } = triangleSides(hyp, deg);
    return [
      ['sin θ = opp / hyp', `${opp.toFixed(2)} / ${hyp.toFixed(1)} = ${Math.sin(rad(deg)).toFixed(3)}`],
      ['cos θ = adj / hyp', `${adj.toFixed(2)} / ${hyp.toFixed(1)} = ${Math.cos(rad(deg)).toFixed(3)}`],
      ['tan θ = opp / adj', `${opp.toFixed(2)} / ${adj.toFixed(2)} = ${Math.tan(rad(deg)).toFixed(3)}`],
    ];
  },
};

VIZ.axes3d = {
  ...STEP,
  title: 'Three numbers, one place',
  eq: 'position = (x, y, z)  ·  x = right  ·  y = up  ·  z = forward',
  note: 'Move the three sliders. Each one slides the dot along one direction only. The coloured lines show how far along each direction it is. z points away from you, so it is drawn going back and to the right.',
  h: 380,
  params: [
    { k: 'x', label: 'x (right)', min: -6, max: 6, val: 3, step: 1 },
    { k: 'y', label: 'y (up)', min: 0, max: 6, val: 4, step: 1 },
    { k: 'z', label: 'z (forward)', min: -6, max: 6, val: 2, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const x = Number(P.x), y = Number(P.y), z = Number(P.z);
    c.resize(); c.bg(); c.view(-9, 11, -4.5, 9, true);
    const pr = (a: number, b: number, d: number): [number, number] => [a + d * 0.55, b + d * 0.4];
    for (let i = -6; i <= 6; i += 2) { c.path([pr(-6, 0, i), pr(6, 0, i)], 'rgba(200,210,225,.12)', 1); c.path([pr(i, 0, -6), pr(i, 0, 6)], 'rgba(200,210,225,.12)', 1); }
    arrow(c, 0, 0, 7, 0, BACK, 'x', 2.5); arrow(c, 0, 0, 0, 7, UP, 'y', 2.5); const zt = pr(0, 0, 7); arrow(c, 0, 0, zt[0], zt[1], FORCE, 'z', 2.5);
    const foot = pr(x, 0, z), pt = pr(x, y, z);
    c.path([[0, 0], [x, 0]], 'rgba(88,166,255,.8)', 2); c.path([[x, 0], foot], 'rgba(240,136,62,.8)', 2); c.path([foot, pt], 'rgba(63,185,80,.9)', 2);
    c.dot(pt[0], pt[1], 7, LESSON);
    c.txt(c.X(pt[0]) + 10, c.Y(pt[1]) - 22, `(${x}, ${y}, ${z})`, LESSON, 14, 'left');
    c.txt(c.X(0) - 6, c.Y(0) + 16, '(0, 0, 0)', MUTED, 12, 'right');
  },
  stats(_S: any, P: any) {
    const x = Number(P.x), z = Number(P.z);
    return [['Height', `${Number(P.y)} m up`], ['Side', `${Math.abs(x)} m ${x >= 0 ? 'right' : 'left'}`], ['Depth', `${Math.abs(z)} m ${z >= 0 ? 'in front' : 'behind'}`]];
  },
};

VIZ.backpack = {
  ...STEP,
  title: 'Move the parent, the children follow',
  eq: 'where a child is in the world = where its parent is + its own position',
  note: 'The dashed box is the invisible root, the parent. The body, wing and tail are its children. Slide the root up and forward: every part moves with it, and each part keeps the same distance from the root.',
  h: 360,
  params: [
    { k: 'ry', label: 'Root height', min: 1, max: 6.5, val: 4, step: 0.5, unit: ' m' },
    { k: 'rz', label: 'Root forward', min: 3, max: 11, val: 6, step: 0.5, unit: ' m' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const ry = Number(P.ry), rz = Number(P.rz);
    c.resize(); c.bg(); c.view(0, 14, -0.6, 9, true);
    ground(c, 0, 14);
    const ctx = c.ctx; ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = LESSON; ctx.lineWidth = 1.5;
    ctx.strokeRect(c.X(rz - 2.6), c.Y(ry + 2.2), c.X(rz + 2.6) - c.X(rz - 2.6), c.Y(ry - 1) - c.Y(ry + 2.2)); ctx.restore();
    c.txt(c.X(rz - 2.6), c.Y(ry + 2.2) - 20, 'root: the parent, invisible', LESSON, 12, 'left');
    box(c, rz - 2, ry - 0.3, 4, 0.6, '#d0d7e2');
    box(c, rz - 0.4, ry - 0.5, 1.2, 0.2, '#8b949e');
    box(c, rz - 2, ry + 0.3, 0.3, 0.9, '#58a6ff');
    c.dot(rz, ry, 4, LESSON);
    c.txt(c.X(rz - 2) - 6, c.Y(ry + 1.2), 'tail: 1.2 above the root', '#e3b341', 12, 'right');
    c.path([[rz, 0], [rz, ry]], 'rgba(200,210,225,.25)', 1);
  },
  stats(_S: any, P: any) {
    const ry = Number(P.ry);
    return [['Root height', `${ry.toFixed(1)} m`], ['Tail, measured from the root', '+1.2 m'], ['Tail, in the world', `${ry.toFixed(1)} + 1.2 = ${(ry + 1.2).toFixed(1)} m`]];
  },
};

VIZ.cartravel = {
  ...STEP,
  title: 'Speed × time = distance',
  eq: 'distance = speed × time',
  note: 'The car flashes once every second. Each second it covers exactly its speed in metres. Change the speed or the time and watch the distance.',
  h: 230, autoplay: true, resetOnParam: true,
  params: [
    { k: 'v', label: 'Speed', min: 5, max: 30, val: 20, step: 1, unit: ' m/s' },
    { k: 'T', label: 'Time', min: 1, max: 5, val: 5, step: 1, unit: ' s' },
  ],
  init() { return { t: 0 }; },
  step(S: any, dt: number, P: any) { S.t += Math.min(dt, 0.05); if (S.t > Number(P.T) + 1.5) S.t = 0; },
  draw(c: VizCtx, S: any, P: any) {
    const v = Number(P.v), T = Number(P.T), t = Math.min(S.t, T), d = v * t;
    c.resize(); c.bg(); c.view(-5, 160, -12, 22, false);
    ground(c, 0, 155);
    for (let m = 0; m <= 150; m += 10) { c.path([[m, -1.5], [m, 1.5]], MUTED, 1); c.txt(c.X(m), c.Y(-5), String(m), MUTED, 11, 'center'); }
    const flash = S.t <= T && S.t % 1 < 0.15;
    box(c, d - 4, 1, 8, 4, flash ? '#ffffff' : LESSON);
    c.txt(c.X(75), c.Y(17), `t = ${t.toFixed(1)} s     distance = ${Math.round(d)} m`, '#e6edf3', 15, 'center');
  },
  stats(_S: any, P: any) { const v = Number(P.v), T = Number(P.T); return [['Distance after that time', `${v} × ${T} = ${v * T} m`]]; },
};

VIZ.framesdt = {
  ...STEP,
  title: 'The same speed on every computer',
  eq: 'every frame:  x = x + speed × dt  ·  (dt = seconds since the last frame)',
  note: 'Both dots should move 2 metres every second. The purple one adds speed × dt each frame. The orange one adds a fixed amount that was tuned for 30 frames a second. Change the frame rate: only the purple one keeps the right speed.',
  h: 260, autoplay: true, resetOnParam: true,
  params: [{ k: 'fps', label: 'Frames per second', min: 10, max: 60, val: 30, step: 5 }],
  init() { return { t: 0, acc: 0, a: 0, b: 0 }; },
  step(S: any, dt: number, P: any) {
    const f = 1 / Number(P.fps), h = Math.min(dt, 0.05); S.acc += h; S.t += h;
    while (S.acc >= f) { S.acc -= f; S.a += 2 * f; S.b += 2 / 30; }
    if (S.t > 6.5) Object.assign(S, { t: 0, acc: 0, a: 0, b: 0 });
  },
  draw(c: VizCtx, S: any) {
    c.resize(); c.bg(); c.view(-0.5, 15, -3, 5, false);
    for (let m = 0; m <= 14; m += 2) { c.path([[m, -0.3], [m, 0.3]], MUTED, 1); c.txt(c.X(m), c.Y(-1.2), `${m} m`, MUTED, 11, 'center'); }
    ground(c, 0, 14.5);
    c.dot(Math.min(S.a, 14.5), 2.6, 8, LESSON); c.txt(c.X(0), c.Y(3.8), 'adds speed × dt', LESSON, 12, 'left');
    c.dot(Math.min(S.b, 14.5), 1.1, 8, FORCE); c.txt(c.X(0), c.Y(1.9), 'adds a fixed 2/30 m', FORCE, 12, 'left');
    c.txt(c.X(10), c.Y(3.8), `clock: ${Math.min(S.t, 6).toFixed(1)} s`, '#e6edf3', 13, 'left');
  },
  stats(_S: any, P: any) { const fps = Number(P.fps); return [['Purple, per second', '2.00 m'], ['Orange, per second', `${(2 * fps / 30).toFixed(2)} m`]]; },
};

VIZ.freefall = {
  ...STEP,
  title: 'Falling: faster every second',
  eq: 'speed after t seconds = g × t  ·  (g = 9.81 m/s² on Earth)',
  note: 'A dot is left behind every second. The gaps grow because the speed grows: 9.81 m/s more every second. The arrow is the speed. Try the Moon (1.62) or Jupiter (24.8). Time runs one and a half times faster than real.',
  h: 380, autoplay: true, resetOnParam: true,
  params: [{ k: 'g', label: 'Gravity g', min: 1.62, max: 24.8, val: 9.81, step: 0.01, unit: ' m/s²' }],
  init() { return { t: 0 }; },
  step(S: any, dt: number, P: any) { S.t += Math.min(dt, 0.05) * 1.5; if (S.t > fallTime(600, Number(P.g)) + 1.5) S.t = 0; },
  draw(c: VizCtx, S: any, P: any) {
    const g = Number(P.g), T = fallTime(600, g), t = Math.min(S.t, T), y = 600 - 0.5 * g * t * t, v = g * t;
    c.resize(); c.bg(); c.view(-300, 400, -40, 660, false);
    ground(c, -300, 400);
    for (let k = 1; k <= Math.floor(t); k++) { const yk = 600 - 0.5 * g * k * k; c.dot(0, yk, 3, MUTED); c.txt(c.X(0) - 10, c.Y(yk) + 4, `${k} s`, MUTED, 11, 'right'); }
    c.dot(0, Math.max(0, y), 9, LESSON);
    arrow(c, 40, y, 40, y - Math.min(v, 200) * 1.2, FORCE, `${v.toFixed(1)} m/s`);
    c.txt(c.X(250), c.Y(560), `t = ${t.toFixed(1)} s`, '#e6edf3', 14, 'center');
    c.txt(c.X(250), c.Y(510), `height ${Math.max(0, y).toFixed(0)} m`, '#e6edf3', 14, 'center');
  },
  stats(_S: any, P: any) { const g = Number(P.g), T = fallTime(600, g); return [['Time to fall 600 m', `${T.toFixed(2)} s`], ['Speed at the ground', `${(g * T).toFixed(1)} m/s`]]; },
};

VIZ.vectorsum = {
  ...STEP,
  title: 'Two speeds, one arrow',
  eq: 'speed = √(vz² + vy²)  ·  (Pythagoras)',
  note: 'The aircraft moves forward (vz) and up or down (vy) at the same time. Together they make one arrow: the real direction and speed. Its length comes from Pythagoras, the same way 3 and 4 gave 5.',
  h: 340,
  params: [
    { k: 'vz', label: 'Forward vz', min: 0, max: 80, val: 30, step: 1, unit: ' m/s' },
    { k: 'vy', label: 'Up vy', min: -60, max: 30, val: -40, step: 1, unit: ' m/s' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const vz = Number(P.vz), vy = Number(P.vy);
    c.resize(); c.bg(); c.view(-10, 95, -70, 40, true);
    c.path([[-10, 0], [95, 0]], 'rgba(200,210,225,.15)', 1);
    arrow(c, 0, 0, vz, 0, BACK, `vz ${vz}`); arrow(c, vz, 0, vz, vy, UP, `vy ${vy}`); arrow(c, 0, 0, vz, vy, LESSON, `speed ${Math.hypot(vz, vy).toFixed(1)}`, 4, -1);
  },
  stats(_S: any, P: any) {
    const vz = Number(P.vz), vy = Number(P.vy);
    return [['speed = √(vz² + vy²)', `√(${vz * vz} + ${vy * vy}) = ${Math.hypot(vz, vy).toFixed(1)} m/s`], ['Direction', `${(Math.atan2(vy, vz) * 180 / Math.PI).toFixed(1)}°`]];
  },
};

VIZ.trolley = {
  ...STEP,
  title: 'Push, mass and acceleration',
  eq: 'net force = push − pull back  ·  acceleration = net force ÷ mass',
  note: 'Push harder and the trolley speeds up faster. Add mass and the same push speeds it up slower. A pull back takes away from the push: only the difference, the net force, makes it speed up.',
  h: 260, autoplay: true, resetOnParam: true,
  params: [
    { k: 'F', label: 'Push', min: 0, max: 300, val: 100, step: 10, unit: ' N' },
    { k: 'M', label: 'Mass', min: 10, max: 150, val: 50, step: 10, unit: ' kg' },
    { k: 'B', label: 'Pull back', min: 0, max: 300, val: 0, step: 10, unit: ' N' },
  ],
  init() { return { x: 2, v: 0, t: 0 }; },
  step(S: any, dt: number, P: any) {
    const a = (Number(P.F) - Number(P.B)) / Number(P.M), h = Math.min(dt, 0.05);
    S.v += a * h; S.x += S.v * h; S.t += h;
    if (S.x > 46 || S.x < -2 || S.t > 7) Object.assign(S, { x: 2, v: 0, t: 0 });
  },
  draw(c: VizCtx, S: any, P: any) {
    const F = Number(P.F), B = Number(P.B), M = Number(P.M), net = F - B;
    c.resize(); c.bg(); c.view(-8, 52, -4, 16, false);
    ground(c, -8, 52);
    box(c, S.x - 3, 0.8, 6, 3.4, LESSON); c.txt(c.X(S.x), c.Y(2.2), `${M} kg`, '#1b1640', 12, 'center');
    c.dot(S.x - 2, 0.5, 4, '#e6edf3'); c.dot(S.x + 2, 0.5, 4, '#e6edf3');
    if (F > 0) arrow(c, S.x - 3 - F / 25, 2.5, S.x - 3, 2.5, FORCE, `${F} N`);
    if (B > 0) arrow(c, S.x + 3 + B / 25, 2.5, S.x + 3, 2.5, BACK, `${B} N`);
    c.txt(c.X(22), c.Y(13), `acceleration = ${net} ÷ ${M} = ${(net / M).toFixed(2)} m/s²     speed now ${S.v.toFixed(1)} m/s`, '#e6edf3', 14, 'center');
  },
  stats(_S: any, P: any) { const net = Number(P.F) - Number(P.B), M = Number(P.M); return [['Net force', `${net} N`], ['Acceleration', `${(net / M).toFixed(2)} m/s²`]]; },
};

VIZ.fourforces = {
  ...STEP,
  title: 'The four forces on your aircraft',
  eq: `weight = 2,200 kg × 9.81 = ${n0(WEIGHT)} N  ·  up/down: lift − weight  ·  forward/back: thrust − drag`,
  note: 'Weight is fixed by the mass. Change lift, thrust and drag. When lift equals weight and thrust equals drag, nothing speeds up or slows down: steady flight. Whichever arrow wins, the aircraft accelerates that way.',
  h: 380,
  params: [
    { k: 'L', label: 'Lift', min: 0, max: 40000, val: 21582, step: 1, unit: ' N' },
    { k: 'T', label: 'Thrust', min: 0, max: 8000, val: 3000, step: 250, unit: ' N' },
    { k: 'D', label: 'Drag', min: 0, max: 8000, val: 3000, step: 250, unit: ' N' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const L = Number(P.L), T = Number(P.T), D = Number(P.D), s = 1 / 4000, sh = 1 / 600;
    c.resize(); c.bg(); c.view(-16, 16, -9, 9, true);
    box(c, -4.5, -0.45, 9, 0.9, '#d0d7e2'); box(c, -1, -0.15, 2.6, 0.3, '#8b949e'); box(c, -4.5, 0.45, 0.4, 1.3, '#58a6ff');
    arrow(c, 0, 0.6, 0, 0.6 + L * s, UP, `lift ${n0(L)} N`);
    arrow(c, 0, -0.6, 0, -0.6 - WEIGHT * s, '#f85149', `weight ${n0(WEIGHT)} N`);
    arrow(c, 4.7, 0, 4.7 + T * sh, 0, FORCE, `thrust ${n0(T)} N`);
    arrow(c, -4.7, 0, -4.7 - D * sh, 0, BACK, `drag ${n0(D)} N`);
  },
  stats(_S: any, P: any) {
    const up = Number(P.L) - WEIGHT, fw = Number(P.T) - Number(P.D);
    const say = (a: number, pos: string, neg: string) => Math.abs(a) < 0.005 ? 'steady' : `${Math.abs(a).toFixed(2)} m/s² ${a > 0 ? pos : neg}`;
    return [['Up/down', say(up / MASS, 'up', 'down')], ['Forward/back', say(fw / MASS, 'forward', 'slowing')]];
  },
};

VIZ.liftcurve = {
  ...STEP,
  title: 'Lift grows with speed squared',
  eq: 'L = ½ × ρ × v² × S × C_L  ·  ρ = 1.225 kg/m³, S = 16 m²',
  note: 'The curve is the lift at every speed for the C_L you chose. The red line is the weight. Where the curve crosses the red line, lift holds the aircraft up. Double the speed and the lift is four times bigger, not twice.',
  h: 360,
  params: [
    { k: 'v', label: 'Speed v', min: 10, max: 100, val: 37, step: 1, unit: ' m/s' },
    { k: 'cl', label: 'Lift coefficient C_L', min: 0.2, max: 1.6, val: 1.6, step: 0.05 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const v = Number(P.v), cl = Number(P.cl), top = 170000;
    c.resize(); c.bg(); c.view(-8, 108, -14000, top, false);
    c.path([[0, 0], [100, 0]], MUTED, 1.5); c.path([[0, 0], [0, 160000]], MUTED, 1.5);
    for (let s = 20; s <= 100; s += 20) c.txt(c.X(s), c.Y(0) + 15, `${s}`, MUTED, 11, 'center');
    c.txt(c.X(100), c.Y(0) + 30, 'speed, m/s', MUTED, 11, 'right');
    const pts: [number, number][] = []; for (let s = 0; s <= 100; s += 1) pts.push([s, Math.min(liftN(s, cl), top)]);
    c.path(pts, LESSON, 2.5);
    c.path([[0, WEIGHT], [100, WEIGHT]], '#f85149', 2); c.txt(c.X(100), c.Y(WEIGHT) - 20, 'weight 21,582 N', '#f85149', 12, 'right');
    const L = liftN(v, cl); c.dot(v, Math.min(L, top), 7, FORCE);
    c.txt(c.X(v) + 10, c.Y(Math.min(L, top)) - 24, `${n0(L)} N`, FORCE, 13, 'left');
  },
  stats(_S: any, P: any) {
    const v = Number(P.v), cl = Number(P.cl), L = liftN(v, cl);
    return [['Lift', `${n0(L)} N`], ['Lift ÷ weight', (L / WEIGHT).toFixed(2)], ['Speed where lift = weight', `${Math.sqrt(2 * WEIGHT / (RHO * AREA * cl)).toFixed(1)} m/s`]];
  },
};

VIZ.forcesplit = {
  ...STEP,
  title: 'A slanted force has two parts',
  eq: 'forward part = F × cos θ  ·  up part = F × sin θ',
  note: 'Pull a suitcase by its handle at an angle: part of the pull moves it forward, part lifts it. The two thin arrows are those parts. At 0° it is all forward; at 90° it is all up.',
  h: 340,
  params: [
    { k: 'F', label: 'Force F', min: 100, max: 1000, val: 1000, step: 50, unit: ' N' },
    { k: 'th', label: 'Angle θ', min: 0, max: 90, val: 30, step: 1, unit: '°' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const F = Number(P.F), th = rad(Number(P.th)), fx = F * Math.cos(th), fy = F * Math.sin(th);
    c.resize(); c.bg(); c.view(-100, 1150, -120, 1100, true);
    c.path([[-100, 0], [1150, 0]], 'rgba(200,210,225,.15)', 1);
    arrow(c, 0, 0, fx, 0, BACK, `forward ${fx.toFixed(0)} N`, 2); arrow(c, fx, 0, fx, fy, UP, `up ${fy.toFixed(0)} N`, 2);
    arrow(c, 0, 0, fx, fy, FORCE, `F = ${F} N`, 4, 1);
  },
  stats(_S: any, P: any) {
    const F = Number(P.F), th = rad(Number(P.th));
    return [['F × cos θ', `${F} × ${Math.cos(th).toFixed(3)} = ${(F * Math.cos(th)).toFixed(0)} N`], ['F × sin θ', `${F} × ${Math.sin(th).toFixed(3)} = ${(F * Math.sin(th)).toFixed(0)} N`]];
  },
};

VIZ.glidepath = {
  ...STEP,
  title: 'Height buys distance',
  eq: 'glide distance = height × L/D',
  note: 'With the engine off, every metre of height buys L/D metres forward. The green bar is the runway, 11,449 m ahead of your aircraft. Can you reach it from 600 m?',
  h: 300,
  params: [
    { k: 'h', label: 'Height', min: 100, max: 1000, val: 600, step: 50, unit: ' m' },
    { k: 'ld', label: 'Glide ratio L/D', min: 5, max: 25, val: 17, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const h = Number(P.h), ld = Number(P.ld), d = h * ld;
    c.resize(); c.bg(); c.view(-800, 26000, -500, 1300, false);
    ground(c, -800, 26000); c.path([[11449, 0], [14449, 0]], UP, 6); c.txt(c.X(11449), c.Y(0) + 8, 'runway', UP, 12, 'left');
    c.path([[0, h], [d, 0]], LESSON, 2.5); c.dot(0, h, 6, LESSON); c.dot(d, 0, 5, FORCE);
    c.txt(c.X(d), c.Y(0) - 28, `${n0(d)} m`, FORCE, 13, 'center');
  },
  stats(_S: any, P: any) {
    const h = Number(P.h), ld = Number(P.ld), d = h * ld, gap = d - 11449;
    return [['Glide distance', `${h} × ${ld} = ${n0(d)} m`], ['Glide angle', `${(Math.atan(1 / ld) * 180 / Math.PI).toFixed(2)}°`], ['Runway?', gap >= 0 ? `reaches it, ${n0(gap)} m to spare` : `${n0(-gap)} m short`]];
  },
};

VIZ.sinktri = {
  ...STEP,
  title: 'How fast you go down',
  eq: 'sink rate = speed × sin θ  ·  forward = speed × cos θ',
  note: 'The purple arrow is the aircraft\'s speed along the slope. The green part is how fast it gets lower: the sink rate. Below about 3 m/s is a normal landing. Steepen the slope and watch the sink rate climb.',
  h: 320,
  params: [
    { k: 'v', label: 'Speed', min: 20, max: 90, val: 70, step: 1, unit: ' m/s' },
    { k: 'th', label: 'Slope θ', min: 1, max: 12, val: 3, step: 0.5, unit: '°' },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const v = Number(P.v), th = rad(Number(P.th)), fw = v * Math.cos(th), sk = v * Math.sin(th);
    c.resize(); c.bg(); c.view(-8, 100, -25, 12, false);
    arrow(c, 0, 0, fw, 0, BACK, undefined, 2); arrow(c, fw, 0, fw, -sk, UP, undefined, 2);
    arrow(c, 0, 0, fw, -sk, LESSON, `${v} m/s along the slope`, 4, 1);
    c.txt(c.X(fw) + 8, c.Y(-sk / 2), `sink ${sk.toFixed(2)} m/s`, UP, 13, 'left');
  },
  stats(_S: any, P: any) {
    const v = Number(P.v), d = Number(P.th), sk = v * Math.sin(rad(d));
    return [['Sink rate', `${v} × sin ${d}° = ${sk.toFixed(3)} m/s`], ['Landing', sk <= 3 ? 'normal' : sk <= 6 ? 'hard' : 'damaging']];
  },
};

VIZ.eulerdt = {
  ...STEP,
  title: 'Small steps, small error',
  eq: 'each step:  y = y + v × dt,  then  v = v − g × dt',
  note: 'The smooth curve is the exact fall from 600 m. The dots are what your code computes, one per step. Each step pretends the speed stays the same for the whole step, so the dots drift above the curve. Halve dt and the gap halves.',
  h: 340,
  params: [{ k: 'dt', label: 'Step dt', min: 0.1, max: 2, val: 1, step: 0.1, unit: ' s' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const dt = Number(P.dt);
    c.resize(); c.bg(); c.view(-0.8, 11.5, -60, 660, false);
    c.path([[0, 0], [11, 0]], MUTED, 1.5);
    for (let s = 0; s <= 10; s += 2) c.txt(c.X(s), c.Y(0) + 15, `${s} s`, MUTED, 11, 'center');
    const ex: [number, number][] = []; for (let t = 0; t <= 11.06; t += 0.05) ex.push([t, fallExact(600, t)]); c.path(ex, '#e6edf3', 2);
    let y = 600, v = 0; for (let k = 0; k * dt <= 11.06 + 1e-9; k++) { c.dot(k * dt, y, 4, FORCE); y += v * dt; v -= G * dt; }
  },
  stats(_S: any, P: any) {
    const dt = Number(P.dt), e = fallExact(600, 10), s = fallStepped(600, 10, dt);
    return [['Exact height at 10 s', `${e.toFixed(1)} m`], ['Your code at 10 s', `${s.toFixed(1)} m`], ['Error', `${(s - e).toFixed(2)} m`]];
  },
};
