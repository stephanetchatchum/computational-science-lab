/**
 * A small 3D layer for the concept visuals.
 *
 * It draws onto the existing 2D canvas rather than pulling in a 3D library: the widgets here are
 * teaching aids (a few thousand points at most), the app is offline-first, and this keeps the
 * bundle and the service-worker file list unchanged.
 *
 * Six reusable engines are built on top of it, so a concept visual is configuration rather than a
 * new program: trajectory, particles, vector field, surface, network and volume slices.
 */
import type { VizCtx } from '../content/legacy/viz.js';

export type V3 = [number, number, number];

export interface Cam {
  /** Rotation about the vertical axis, radians. */
  yaw: number;
  /** Elevation above the horizontal plane, radians, clamped to just inside the poles. */
  pitch: number;
  /** Distance from the target, in world units. */
  dist: number;
  target: V3;
  /** Field of view scale; larger looks more telephoto. */
  zoom: number;
}

export const cam = (over: Partial<Cam> = {}): Cam => ({
  yaw: 0.6, pitch: 0.42, dist: 10, target: [0, 0, 0], zoom: 1, ...over,
});

/** Drag to orbit. Wire this to a widget's `pointer` handler. */
export function orbit(S: { cam: Cam; _px?: number; _py?: number }, sx: number, sy: number, phase?: string) {
  if (phase === 'down' || S._px === undefined) { S._px = sx; S._py = sy; return; }
  const dx = sx - S._px, dy = sy - (S._py ?? sy);
  S.cam.yaw -= dx * 0.01;
  S.cam.pitch = clamp(S.cam.pitch + dy * 0.01, -1.45, 1.45);
  S._px = sx; S._py = sy;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const norm = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => { const n = norm(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export interface Proj { sx: number; sy: number; depth: number; scale: number; visible: boolean }

/**
 * World point to screen. `depth` is distance along the view direction, used for painter's sorting
 * and for fading distant things; `scale` is the perspective factor, for sizing points.
 */
export function project(c: VizCtx, k: Cam, p: V3): Proj {
  const d = sub(p, k.target);
  const cy = Math.cos(k.yaw), sy = Math.sin(k.yaw);
  const cp = Math.cos(k.pitch), sp = Math.sin(k.pitch);
  // Yaw about the z axis, then pitch, so z is "up" in world terms.
  const x1 = d[0] * cy + d[1] * sy;
  const y1 = -d[0] * sy + d[1] * cy;
  const z1 = d[2];
  const y2 = y1 * cp + z1 * sp;
  const z2 = -y1 * sp + z1 * cp;
  const depth = k.dist + y2;
  const f = (Math.min(c.W, c.H) * 0.42 * k.zoom) / Math.max(depth, 0.05);
  return { sx: c.W / 2 + x1 * f, sy: c.H / 2 - z2 * f, depth, scale: f, visible: depth > 0.05 };
}

/* ------------------------------------------------------------------ draw list */

type Item =
  | { kind: 'dot'; p: Proj; r: number; col: string; glow?: number }
  | { kind: 'seg'; a: Proj; b: Proj; col: string; w: number; alpha: number }
  | { kind: 'tri'; p: [Proj, Proj, Proj]; col: string; line?: string }
  | { kind: 'txt'; p: Proj; t: string; col: string; size: number };

export class Scene {
  items: Item[] = [];
  constructor(public c: VizCtx, public k: Cam) {}

  dot(p: V3, r: number, col: string, glow?: number) {
    const q = project(this.c, this.k, p);
    if (q.visible) this.items.push({ kind: 'dot', p: q, r, col, glow });
  }

  seg(a: V3, b: V3, col: string, w = 1.4, alpha = 1) {
    const pa = project(this.c, this.k, a), pb = project(this.c, this.k, b);
    if (pa.visible && pb.visible) this.items.push({ kind: 'seg', a: pa, b: pb, col, w, alpha });
  }

  line(pts: V3[], col: string, w = 1.6, alpha = 1) {
    for (let i = 1; i < pts.length; i++) this.seg(pts[i - 1], pts[i], col, w, alpha);
  }

  tri(a: V3, b: V3, cpt: V3, col: string, line?: string) {
    const p: [Proj, Proj, Proj] = [project(this.c, this.k, a), project(this.c, this.k, b), project(this.c, this.k, cpt)];
    if (p.every(q => q.visible)) this.items.push({ kind: 'tri', p, col, line });
  }

  txt(p: V3, t: string, col = '#9fb3c8', size = 11) {
    const q = project(this.c, this.k, p);
    if (q.visible) this.items.push({ kind: 'txt', p: q, t, col, size });
  }

  /** An arrow in 3D: a shaft plus a small cone drawn as three segments. */
  arrow(from: V3, to: V3, col: string, head = 0.12) {
    this.seg(from, to, col, 1.8);
    const d = sub(to, from); const L = norm(d); if (L < 1e-9) return;
    const u = unit(d);
    const ref: V3 = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const s1 = scale(unit(cross(u, ref)), L * head * 0.5);
    const s2 = scale(unit(cross(u, s1)), L * head * 0.5);
    const base = sub(to, scale(u, L * head));
    for (const s of [s1, scale(s1, -1), s2, scale(s2, -1)]) this.seg(add(base, s), to, col, 1.4);
  }

  /** A faint ground grid on the z = 0 plane, to give the eye a floor. */
  floor(half = 5, steps = 10, col = 'rgba(120,150,180,.16)') {
    const step = (2 * half) / steps;
    for (let i = 0; i <= steps; i++) {
      const t = -half + i * step;
      this.seg([t, -half, 0], [t, half, 0], col, 1);
      this.seg([-half, t, 0], [half, t, 0], col, 1);
    }
  }

  axes(len = 1.6) {
    this.arrow([0, 0, 0], [len, 0, 0], '#f85149'); this.txt([len * 1.12, 0, 0], 'x', '#f85149');
    this.arrow([0, 0, 0], [0, len, 0], '#3fb950'); this.txt([0, len * 1.12, 0], 'y', '#3fb950');
    this.arrow([0, 0, 0], [0, 0, len], '#58a6ff'); this.txt([0, 0, len * 1.12], 'z', '#58a6ff');
  }

  /** A sphere drawn as latitude and longitude rings; cheap and reads as solid enough. */
  sphere(centre: V3, r: number, col: string, rings = 7) {
    for (let i = 1; i < rings; i++) {
      const th = (i / rings) * Math.PI, rr = r * Math.sin(th), z = r * Math.cos(th);
      const pts: V3[] = [];
      for (let j = 0; j <= 28; j++) {
        const a = (j / 28) * 2 * Math.PI;
        pts.push([centre[0] + rr * Math.cos(a), centre[1] + rr * Math.sin(a), centre[2] + z]);
      }
      this.line(pts, col, 1, 0.5);
    }
    for (let m = 0; m < rings; m++) {
      const a = (m / rings) * Math.PI, pts: V3[] = [];
      for (let j = 0; j <= 28; j++) {
        const th = (j / 28) * Math.PI * 2;
        pts.push([centre[0] + r * Math.sin(th) * Math.cos(a), centre[1] + r * Math.sin(th) * Math.sin(a), centre[2] + r * Math.cos(th)]);
      }
      this.line(pts, col, 1, 0.5);
    }
  }

  /** Painter's algorithm: far things first. Good enough for teaching visuals. */
  render() {
    const { ctx } = this.c;
    const depth = (it: Item) => (it.kind === 'seg' ? (it.a.depth + it.b.depth) / 2
      : it.kind === 'tri' ? (it.p[0].depth + it.p[1].depth + it.p[2].depth) / 3
        : it.p.depth);
    this.items.sort((a, b) => depth(b) - depth(a));
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const it of this.items) {
      if (it.kind === 'seg') {
        ctx.globalAlpha = it.alpha; ctx.strokeStyle = it.col; ctx.lineWidth = it.w;
        ctx.beginPath(); ctx.moveTo(it.a.sx, it.a.sy); ctx.lineTo(it.b.sx, it.b.sy); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (it.kind === 'dot') {
        if (it.glow) { ctx.shadowBlur = it.glow; ctx.shadowColor = it.col; }
        ctx.fillStyle = it.col; ctx.beginPath();
        ctx.arc(it.p.sx, it.p.sy, Math.max(0.6, it.r), 0, 7); ctx.fill();
        ctx.shadowBlur = 0;
      } else if (it.kind === 'tri') {
        ctx.fillStyle = it.col; ctx.beginPath();
        ctx.moveTo(it.p[0].sx, it.p[0].sy); ctx.lineTo(it.p[1].sx, it.p[1].sy); ctx.lineTo(it.p[2].sx, it.p[2].sy);
        ctx.closePath(); ctx.fill();
        if (it.line) { ctx.strokeStyle = it.line; ctx.lineWidth = 0.6; ctx.stroke(); }
      } else {
        ctx.fillStyle = it.col; ctx.font = `${it.size}px ui-sans-serif, system-ui`;
        ctx.textAlign = 'center'; ctx.fillText(it.t, it.p.sx, it.p.sy);
      }
    }
    ctx.restore();
    this.items = [];
  }
}

/** A blue-to-red ramp for scalar fields. t is clamped to 0..1. */
export function heat(t: number, alpha = 1) {
  const u = clamp(t, 0, 1);
  const r = Math.round(40 + 215 * u), g = Math.round(90 + 60 * Math.sin(Math.PI * u)), b = Math.round(230 - 180 * u);
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Camera distance that makes content of the given half-size fill the frame.
 * From the projection: a point at distance R from the target lands 0.42·min(W,H)·R/dist from the
 * centre, so R/dist ≈ 0.6 puts it near the edge.
 */
export const fit = (halfSize: number) => halfSize / 0.6;

/** Start a widget's state with a camera and a scene ready to use. */
export function start3d(c: VizCtx, k?: Partial<Cam>) {
  const camera = cam(k);
  return { cam: camera, scene: new Scene(c, camera), t: 0 };
}

/** Call at the top of draw: clears the canvas and refreshes the scene's context. */
export function begin(c: VizCtx, S: { cam: Cam; scene: Scene }) {
  c.resize(); c.bg();
  S.scene.c = c; S.scene.k = S.cam; S.scene.items = [];
  return S.scene;
}
