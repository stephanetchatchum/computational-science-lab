/**
 * Lesson pictures for Project 1. Each one shows a single idea a learner meets before a build step.
 * Every number on screen is computed here with the formula the lesson teaches.
 */
import { VIZ, type VizCtx } from '../../content/legacy/viz.js';

const STEP = { kind: 'step' } as const;
const rad = (d: number) => (d * Math.PI) / 180;

/** Sides of a right triangle from its hypotenuse and one angle. */
export function triangleSides(hyp: number, deg: number) {
  return { opp: hyp * Math.sin(rad(deg)), adj: hyp * Math.cos(rad(deg)) };
}

VIZ.trigtriangle = {
  ...STEP,
  title: 'One triangle, three ratios',
  eq: 'sin θ = opposite / hypotenuse   ·   cos θ = adjacent / hypotenuse   ·   tan θ = opposite / adjacent',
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
    c.resize(); c.bg();
    c.view(-1, 11.5, -1.4, 10.4, true);
    const ctx = c.ctx;
    // Filled triangle
    ctx.save(); ctx.fillStyle = 'rgba(91,141,239,.12)'; ctx.beginPath();
    ctx.moveTo(c.X(0), c.Y(0)); ctx.lineTo(c.X(adj), c.Y(0)); ctx.lineTo(c.X(adj), c.Y(opp)); ctx.closePath(); ctx.fill(); ctx.restore();
    c.path([[0, 0], [adj, 0]], '#3fb950', 3);
    c.path([[adj, 0], [adj, opp]], '#f0883e', 3);
    c.path([[0, 0], [adj, opp]], '#79c0ff', 3);
    // Right-angle box
    const b = 0.45; c.path([[adj - b, 0], [adj - b, b], [adj, b]], 'rgba(200,210,225,.7)', 1.4);
    // Angle arc
    const arc: [number, number][] = []; for (let i = 0; i <= 20; i++) { const a = rad(deg) * i / 20; arc.push([1.3 * Math.cos(a), 1.3 * Math.sin(a)]); }
    c.path(arc, '#e3b341', 2);
    c.txt(c.X(1.6 * Math.cos(rad(deg / 2))) + 6, c.Y(1.6 * Math.sin(rad(deg / 2))), `θ = ${deg}°`, '#e3b341', 13, 'left');
    c.txt(c.X(adj / 2), c.Y(0) + 18, `adjacent ${adj.toFixed(2)}`, '#3fb950', 13, 'center');
    c.txt(c.X(adj) + 8, c.Y(opp / 2), `opposite ${opp.toFixed(2)}`, '#f0883e', 13, 'left');
    c.txt(c.X(adj / 2) - 10, c.Y(opp / 2) - 10, `hypotenuse ${hyp.toFixed(1)}`, '#79c0ff', 13, 'right');
  },
  stats(_S: any, P: any) {
    const deg = Number(P.deg), hyp = Number(P.hyp);
    const { opp, adj } = triangleSides(hyp, deg);
    return [
      ['sin θ = opp / hyp', `${opp.toFixed(2)} / ${hyp.toFixed(1)} = ${Math.sin(rad(deg)).toFixed(3)}`],
      ['cos θ = adj / hyp', `${adj.toFixed(2)} / ${hyp.toFixed(1)} = ${Math.cos(rad(deg)).toFixed(3)}`],
      ['tan θ = opp / adj', `${opp.toFixed(2)} / ${adj.toFixed(2)} = ${Math.tan(rad(deg)).toFixed(3)}`],
    ];
  },
};
