/**
 * Interactive lesson pictures for project n2p4 (Ambulance Rush). Every widget name starts with 'n2p4_' so names never clash.
 * Every number on screen is computed here with the formula the lesson teaches; those functions are exported and tested
 * in tests/lessons_n2p4.test.ts.
 */
import { VIZ, type VizCtx } from '../../../content/legacy/viz.js';
import { STEP, LESSON, FORCE, UP, BACK, MUTED, arrow, rng } from '../lessons01.js';

export type { VizCtx };
const RED = '#f85149', GOLD = '#e3b341', INK = '#e6edf3';

/* ---------------------------------------------------------------- step 1: a grid of streets */

/** Counts for a street grid of r rows and c columns of junctions. Every road is two-way, so it is two entries in the matrix. */
export function gridCounts(r: number, c: number) {
  const nodes = r * c, roads = r * (c - 1) + c * (r - 1), entries = nodes * nodes, nonzero = 2 * roads;
  return { nodes, roads, entries, nonzero, percent: (100 * nonzero) / entries };
}
/** Metres in a small step of latitude (Earth radius 6,371 km). */
export function latDegToM(deg: number) { return (2 * Math.PI * 6371000 * deg) / 360; }

VIZ.n2p4_grid = {
  ...STEP,
  title: 'A street grid is a graph',
  eq: 'junctions = rows × columns  ·  roads = rows × (columns − 1) + columns × (rows − 1)',
  note: 'Each dot is a junction (a node). Each line is a stretch of road between two junctions (an edge). The small numbers are each road\'s length in metres: its weight. Add rows and columns and watch how the roads grow compared with the junctions.',
  h: 380,
  params: [
    { k: 'r', label: 'Rows of junctions', min: 2, max: 8, val: 3, step: 1 },
    { k: 'c', label: 'Columns of junctions', min: 2, max: 10, val: 4, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const r = Number(P.r), cc = Number(P.c), R = rng(5);
    c.resize(); c.bg(); c.view(-0.8, 9.8, -0.9, 7.9, true);
    const gx = (j: number) => (j * 9) / Math.max(cc - 1, 1), gy = (i: number) => (i * 7) / Math.max(r - 1, 1);
    const label = r * cc <= 16;
    for (let i = 0; i < r; i++) for (let j = 0; j < cc; j++) {
      if (j < cc - 1) { const w = 100 + 20 * Math.floor(R() * 10); c.path([[gx(j), gy(i)], [gx(j + 1), gy(i)]], 'rgba(120,160,210,.7)', 2); if (label) c.txt(c.X((gx(j) + gx(j + 1)) / 2), c.Y(gy(i)) - 18, String(w), MUTED, 11, 'center'); }
      if (i < r - 1) { const w = 100 + 20 * Math.floor(R() * 10); c.path([[gx(j), gy(i)], [gx(j), gy(i + 1)]], 'rgba(120,160,210,.7)', 2); if (label) c.txt(c.X(gx(j)) + 6, c.Y((gy(i) + gy(i + 1)) / 2) - 6, String(w), MUTED, 11, 'left'); }
    }
    for (let i = 0; i < r; i++) for (let j = 0; j < cc; j++) c.dot(gx(j), gy(i), 6, LESSON);
  },
  stats(_S: any, P: any) {
    const g = gridCounts(Number(P.r), Number(P.c));
    return [['Junctions (nodes)', String(g.nodes)], ['Roads (edges)', String(g.roads)], ['Matrix entries', g.entries.toLocaleString('en-US')], ['Entries that are roads', `${g.percent.toFixed(1)}%`]];
  },
};

/* ---------------------------------------------------------------- step 2: Dijkstra and the heap */

export const DNAMES = ['S', 'A', 'B', 'C', 'D', 'E'];
const DPOS: [number, number][] = [[0, 1.2], [2.3, 2.6], [2.3, -0.2], [5, 2.6], [5, -0.2], [7.3, 1.2]];
/** Two-way roads: [from, to, minutes]. */
export const DEDGES: [number, number, number][] = [[0, 1, 4], [0, 2, 2], [2, 1, 1], [1, 3, 5], [2, 4, 8], [2, 3, 10], [3, 4, 3], [3, 5, 3], [4, 5, 6]];
/** Dijkstra from S, stopped after k nodes are settled. Returns the tentative distances, the settled list and the queue. */
export function dijkstraAfter(k: number) {
  const n = DNAMES.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), settled: number[] = [];
  dist[0] = 0; let queue: [number, number][] = [[0, 0]];
  while (queue.length && settled.length < k) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, u] = queue.shift()!;
    if (settled.includes(u)) continue;
    settled.push(u);
    for (const [a, b, w] of DEDGES) {
      const v = a === u ? b : b === u ? a : -1;
      if (v < 0 || settled.includes(v)) continue;
      if (d + w < dist[v]) { dist[v] = d + w; prev[v] = u; queue.push([d + w, v]); }
    }
  }
  queue = queue.filter(([d, v]) => !settled.includes(v) && d === dist[v]).sort((a, b) => a[0] - b[0]);
  return { dist, prev, settled, queue };
}

VIZ.n2p4_dijkstra = {
  ...STEP,
  title: 'Dijkstra: always settle the closest junction next',
  eq: 'take the smallest tentative time  ·  it is now final  ·  for each road out: if time + road < neighbour\'s time, lower it',
  note: 'The numbers on the roads are minutes. Move the slider one step at a time. Green junctions are settled: their time is final. Orange numbers are tentative: the best time found so far. Watch A: it first gets 4, then drops to 3 when B is settled, because the road through B is quicker.',
  h: 380,
  params: [{ k: 'k', label: 'Junctions settled', min: 0, max: 6, val: 0, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const { dist, prev, settled } = dijkstraAfter(Number(P.k));
    c.resize(); c.bg(); c.view(-0.9, 8.2, -1.2, 3.6, true);
    for (const [a, b, w] of DEDGES) {
      const onTree = (prev[b] === a && settled.includes(b)) || (prev[a] === b && settled.includes(a));
      c.path([DPOS[a], DPOS[b]], onTree ? UP : 'rgba(140,160,190,.45)', onTree ? 4 : 2);
      const mx = (DPOS[a][0] + DPOS[b][0]) / 2, my = (DPOS[a][1] + DPOS[b][1]) / 2, flat = Math.abs(DPOS[a][1] - DPOS[b][1]) < 0.1;
      c.txt(c.X(mx) + (flat ? 0 : 8), c.Y(my) + (flat ? -20 : -8), `${w}`, GOLD, 12, flat ? 'center' : 'left');
    }
    DNAMES.forEach((nm, i) => {
      const done = settled.includes(i);
      c.dot(DPOS[i][0], DPOS[i][1], 15, done ? UP : '#2a3446');
      c.txt(c.X(DPOS[i][0]), c.Y(DPOS[i][1]) - 8, nm, done ? '#061018' : INK, 14, 'center');
      const below = DPOS[i][1] < 1.5;
      const t = dist[i] === Infinity ? '∞' : `${dist[i]} min`;
      c.txt(c.X(DPOS[i][0]), c.Y(DPOS[i][1]) + (below ? 20 : -40), t, done ? UP : FORCE, 13, 'center');
    });
  },
  stats(_S: any, P: any) {
    const { dist, settled, queue } = dijkstraAfter(Number(P.k));
    return [
      ['Settled, in order', settled.map(i => DNAMES[i]).join(' ') || 'none yet'],
      ['Waiting in the queue', queue.map(([d, v]) => `${DNAMES[v]}:${d}`).join('  ') || 'empty'],
      ['S to E', dist[5] === Infinity ? 'not known yet' : `${dist[5]} min${settled.includes(5) ? ' (final)' : ''}`],
    ];
  },
};

/** The actions the heap picture steps through. */
export const HEAP_SCRIPT: (['push', number] | ['pop'])[] = [['push', 5], ['push', 1], ['push', 9], ['push', 3], ['push', 7], ['push', 2], ['pop'], ['pop']];
/** A min-heap in a list. Returns the list after the first k actions, what the last action did, and the indices it touched. */
export function heapAfter(k: number) {
  const h: number[] = []; let msg = 'empty heap', path: number[] = [], popped: number | null = null;
  for (let s = 0; s < k; s++) {
    const a = HEAP_SCRIPT[s]; path = [];
    if (a[0] === 'push') {
      h.push(a[1]); let i = h.length - 1; path.push(i); let swaps = 0;
      while (i > 0) { const p = (i - 1) >> 1; if (h[p] <= h[i]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; path.push(i); swaps++; }
      msg = `push ${a[1]}: added at the end, ${swaps} swap${swaps === 1 ? '' : 's'} up`; popped = null;
    } else {
      popped = h[0]; const last = h.pop()!; let swaps = 0;
      if (h.length) {
        h[0] = last; let i = 0; path.push(0);
        for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l] < h[m]) m = l; if (r < h.length && h[r] < h[m]) m = r; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; path.push(i); swaps++; }
      }
      msg = `pop: took ${popped} off the top, moved the last item up, ${swaps} swap${swaps === 1 ? '' : 's'} down`;
    }
  }
  return { heap: h, msg, path, popped };
}

VIZ.n2p4_heap = {
  ...STEP,
  title: 'A heap: a tree stored in a list',
  eq: 'children of index i: 2i + 1 and 2i + 2  ·  parent of i: (i − 1) // 2  ·  every parent ≤ its children',
  note: 'Move the slider to do one action at a time: six pushes, then two pops. The same numbers are drawn twice: as a tree, and as the plain list Python stores. Gold marks the items that moved in the last action. The smallest number is always at the top, index 0.',
  h: 420,
  params: [{ k: 'k', label: 'Actions done', min: 0, max: HEAP_SCRIPT.length, val: 6, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const { heap, path } = heapAfter(Number(P.k));
    c.resize(); c.bg(); c.view(0, 10, 0, 10, false);
    const pos = (i: number): [number, number] => { const lv = Math.floor(Math.log2(i + 1)), first = 2 ** lv - 1, n = 2 ** lv; return [((i - first + 0.5) * 10) / n, 9 - lv * 1.9]; };
    for (let i = 1; i < heap.length; i++) c.path([pos(i), pos((i - 1) >> 1)], 'rgba(140,160,190,.5)', 2);
    heap.forEach((v, i) => {
      const hot = path.includes(i); const [x, y] = pos(i);
      c.dot(x, y, 17, hot ? GOLD : LESSON);
      c.txt(c.X(x), c.Y(y) - 9, String(v), '#14102b', 15, 'center');
      c.txt(c.X(x) + 22, c.Y(y) - 8, `i=${i}`, MUTED, 11, 'left');
    });
    const cw = 0.95, x0 = 5 - (Math.max(heap.length, 1) * cw) / 2;
    c.txt(c.X(5), c.Y(2.9), 'the list in Python', MUTED, 12, 'center');
    heap.forEach((v, i) => {
      const hot = path.includes(i), sx = c.X(x0 + i * cw), sw = c.X(x0 + (i + 1) * cw) - sx - 4, ctx = c.ctx;
      ctx.save(); ctx.strokeStyle = hot ? GOLD : LESSON; ctx.lineWidth = 2; ctx.strokeRect(sx, c.Y(2.3), sw, c.Y(1.1) - c.Y(2.3)); ctx.restore();
      c.txt(sx + sw / 2, c.Y(1.95), String(v), hot ? GOLD : INK, 15, 'center');
      c.txt(sx + sw / 2, c.Y(1.1) + 6, String(i), MUTED, 11, 'center');
    });
    if (!heap.length) c.txt(c.X(5), c.Y(6), 'empty', MUTED, 14, 'center');
  },
  stats(_S: any, P: any) {
    const k = Number(P.k), { heap, msg } = heapAfter(k);
    return [['Last action', k ? msg : 'none'], ['List', `[${heap.join(', ')}]`], ['Smallest (top)', heap.length ? String(heap[0]) : '-']];
  },
};

/* ---------------------------------------------------------------- step 3: time, not distance */

/** Seconds to drive a road of length metres at a speed in km/h. */
export function travelSeconds(metres: number, kmh: number) { return metres / (kmh / 3.6); }
/** Traffic slowdown by hour of day: 1 is empty roads. Two rush hours, at 08:00 and 17:30. */
export function rushMult(hour: number, kind: 'ring' | 'town') {
  const [a, b] = kind === 'ring' ? [1.3, 1.1] : [0.35, 0.3];
  return 1 + a * Math.exp(-((hour - 8) ** 2) / 2) + b * Math.exp(-((hour - 17.5) ** 2) / (2 * 1.2 ** 2));
}
/** Minutes for the two routes of the picture at a given hour. */
export function routeMinutes(hour: number) {
  return { town: (2.4 / 30) * 60 * rushMult(hour, 'town'), ring: (4.0 / 80) * 60 * rushMult(hour, 'ring') };
}

VIZ.n2p4_routes = {
  ...STEP,
  title: 'Short and slow, or long and fast?',
  eq: 'time = length ÷ speed × slowdown(hour)  ·  town: 2.4 km at 30 km/h  ·  ring road: 4.0 km at 80 km/h',
  note: 'Two ways from the station to the same call. Late at night the long ring road wins easily. Slide the hour into the morning rush: the ring road jams far more than the town streets, and the quickest route flips. The lower graph shows each road\'s slowdown over the day.',
  h: 440,
  params: [{ k: 'h', label: 'Hour of day', min: 0, max: 23.5, val: 3, step: 0.5 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const h = Number(P.h), m = routeMinutes(h), townWins = m.town < m.ring;
    c.resize(); c.bg(); c.view(-1, 25, -0.6, 13, false);
    const st: [number, number] = [2, 9], call: [number, number] = [20, 9];
    const town: [number, number][] = []; for (let i = 0; i <= 40; i++) { const t = i / 40; town.push([2 + 18 * t, 9 + 0.5 * Math.sin(t * Math.PI * 6)]); }
    const ring: [number, number][] = []; for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI; ring.push([11 - 9 * Math.cos(t), 9 + 3 * Math.sin(t)]); }
    c.path(ring, townWins ? 'rgba(88,166,255,.4)' : BACK, townWins ? 3 : 6);
    c.path(town, townWins ? FORCE : 'rgba(240,136,62,.4)', townWins ? 6 : 3);
    c.dot(st[0], st[1], 8, UP); c.txt(c.X(st[0]) - 10, c.Y(st[1]) - 8, 'station', UP, 12, 'right');
    c.dot(call[0], call[1], 8, RED); c.txt(c.X(call[0]) + 10, c.Y(call[1]) - 8, 'call', RED, 12, 'left');
    c.txt(c.X(11), c.Y(12) - 22, `ring road ${m.ring.toFixed(1)} min`, BACK, 13, 'center');
    c.txt(c.X(11), c.Y(8.2), `town streets ${m.town.toFixed(1)} min`, FORCE, 13, 'center');
    // lower panel: slowdown curves, hours 0..24 mapped to x 0..24, slowdown 1..2.5 mapped to y 0.4..5
    const Y = (s: number) => 0.4 + ((s - 1) / 1.5) * 4.6;
    c.path([[0, 0.4], [24, 0.4]], MUTED, 1.2);
    for (const hh of [0, 6, 12, 18, 24]) c.txt(c.X(hh), c.Y(0.4) + 4, `${hh}:00`, MUTED, 11, 'center');
    for (const kind of ['ring', 'town'] as const) {
      const pts: [number, number][] = []; for (let t = 0; t <= 24; t += 0.1) pts.push([t, Y(rushMult(t, kind))]);
      c.path(pts, kind === 'ring' ? BACK : FORCE, 2);
    }
    c.path([[h, 0.4], [h, 5.4]], 'rgba(230,237,243,.5)', 1.5);
    c.txt(c.X(24), c.Y(5.4), 'slowdown', MUTED, 11, 'right');
    c.txt(c.X(0) - 4, c.Y(Y(1)) - 16, '×1', MUTED, 11, 'right'); c.txt(c.X(0) - 4, c.Y(Y(2)) - 7, '×2', MUTED, 11, 'right'); c.path([[0, Y(2)], [24, Y(2)]], 'rgba(200,210,225,.12)', 1);
  },
  stats(_S: any, P: any) {
    const h = Number(P.h), m = routeMinutes(h);
    return [['Ring slowdown', `× ${rushMult(h, 'ring').toFixed(2)}`], ['Town slowdown', `× ${rushMult(h, 'town').toFixed(2)}`], ['Quicker route', m.town < m.ring ? 'town streets' : 'ring road']];
  },
};

/* ---------------------------------------------------------------- step 4: a road that switches */

/** One step of a two-state chain. pi = [free, jammed]; p = chance free → jammed, q = chance jammed → free. */
export function chainStep(pi: [number, number], p: number, q: number): [number, number] {
  return [pi[0] * (1 - p) + pi[1] * q, pi[0] * p + pi[1] * (1 - q)];
}
/** The long-run (steady) fractions [free, jammed]. */
export function steady(p: number, q: number): [number, number] { return [q / (p + q), p / (p + q)]; }
/** A seeded run of the chain: 0 = free, 1 = jammed. */
export function chainRun(p: number, q: number, n: number, seed: number, start = 0) {
  const r = rng(seed), out: number[] = []; let s = start;
  for (let i = 0; i < n; i++) { out.push(s); const u = r(); s = s === 0 ? (u < p ? 1 : 0) : (u < q ? 0 : 1); }
  return out;
}
/** Expected travel time when the road is free with chance f. */
export function expectedTime(freeSec: number, jamSec: number, f: number) { return f * freeSec + (1 - f) * jamSec; }
/** The transposed matrix of the test chain times a vector at angle deg: returns the new vector, its stretch and how far it turned. */
export const PT: [[number, number], [number, number]] = [[0.95, 0.30], [0.05, 0.70]];
export function stretch(deg: number) {
  const a = (deg * Math.PI) / 180, v: [number, number] = [Math.cos(a), Math.sin(a)];
  const w: [number, number] = [PT[0][0] * v[0] + PT[0][1] * v[1], PT[1][0] * v[0] + PT[1][1] * v[1]];
  let turn = ((Math.atan2(w[1], w[0]) - a) * 180) / Math.PI; while (turn > 180) turn -= 360; while (turn < -180) turn += 360;
  return { v, w, len: Math.hypot(w[0], w[1]), turn };
}

function stateCircle(c: VizCtx, x: number, y: number, label: string, col: string) {
  const ctx = c.ctx; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(20,24,34,.9)';
  ctx.beginPath(); ctx.arc(c.X(x), c.Y(y), 38, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); ctx.restore();
  c.txt(c.X(x), c.Y(y) - 8, label, col, 14, 'center');
}
function curved(c: VizCtx, x0: number, y0: number, x1: number, y1: number, bend: number, col: string) {
  const pts: [number, number][] = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + bend * Math.sin(Math.PI * t)]); }
  c.path(pts.slice(0, 19), col, 2.5);
  arrow(c, pts[17][0], pts[17][1], pts[20][0], pts[20][1], col, undefined, 2.5);
}

VIZ.n2p4_chain = {
  ...STEP,
  title: 'A road that switches between free and jammed',
  eq: 'each minute:  free → jammed with chance p  ·  jammed → free with chance q',
  note: 'Top: the two states and the chances of switching each minute. Bottom: two hours of one road, minute by minute, made with those chances (green free, red jammed). Make p bigger and jams start more often. Make q smaller and each jam lasts longer.',
  h: 400,
  params: [
    { k: 'p', label: 'p: free → jammed', min: 0.01, max: 0.5, val: 0.05, step: 0.01 },
    { k: 'q', label: 'q: jammed → free', min: 0.05, max: 0.9, val: 0.3, step: 0.01 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const p = Number(P.p), q = Number(P.q);
    c.resize(); c.bg(); c.view(0, 12, 0, 10, false);
    stateCircle(c, 3, 6.6, 'free', UP); stateCircle(c, 9, 6.6, 'jammed', RED);
    curved(c, 4.1, 7.4, 7.9, 7.4, 1.4, FORCE); curved(c, 7.9, 5.8, 4.1, 5.8, -1.4, BACK);
    c.txt(c.X(6), c.Y(8.8) - 18, `p = ${p.toFixed(2)}`, FORCE, 13, 'center');
    c.txt(c.X(6), c.Y(4.4) + 4, `q = ${q.toFixed(2)}`, BACK, 13, 'center');
    c.txt(c.X(1.2), c.Y(6.6) - 8, `stay ${(1 - p).toFixed(2)}`, MUTED, 12, 'right');
    c.txt(c.X(10.8), c.Y(6.6) - 8, `stay ${(1 - q).toFixed(2)}`, MUTED, 12, 'left');
    const run = chainRun(p, q, 120, 9), w = 11 / 120, ctx = c.ctx;
    run.forEach((s, i) => { ctx.fillStyle = s ? RED : 'rgba(63,185,80,.75)'; ctx.fillRect(c.X(0.5 + i * w), c.Y(2.4), c.X(0.5 + (i + 1) * w) - c.X(0.5 + i * w) + 0.5, c.Y(1.4) - c.Y(2.4)); });
    c.txt(c.X(0.5), c.Y(1.4) + 4, '0 min', MUTED, 11, 'left'); c.txt(c.X(11.5), c.Y(1.4) + 4, '120 min', MUTED, 11, 'right');
  },
  stats(_S: any, P: any) {
    const p = Number(P.p), q = Number(P.q), run = chainRun(p, q, 120, 9), jam = run.reduce((a, b) => a + b, 0);
    return [['Jammed in this run', `${jam} of 120 min`], ['Average jam lasts', `1 ÷ q = ${(1 / q).toFixed(1)} min`]];
  },
};

VIZ.n2p4_settle = {
  ...STEP,
  title: 'Every start ends up in the same place',
  eq: 'next = (free × (1 − p) + jammed × q,  free × p + jammed × (1 − q))',
  note: 'The line is the chance the road is jammed, minute by minute. Start with the road certainly free (0) or certainly jammed (1): either way the line settles on the same dashed level, the steady state. It no longer matters how the road started.',
  h: 330,
  params: [
    { k: 'p', label: 'p: free → jammed', min: 0.01, max: 0.5, val: 0.05, step: 0.01 },
    { k: 'q', label: 'q: jammed → free', min: 0.05, max: 0.9, val: 0.3, step: 0.01 },
    { k: 's', label: 'Start (0 free, 1 jammed)', min: 0, max: 1, val: 0, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const p = Number(P.p), q = Number(P.q), s = Number(P.s);
    c.resize(); c.bg(); c.view(-2.5, 31, -0.12, 1.12, false);
    c.path([[0, 0], [30, 0]], MUTED, 1.2); c.path([[0, 0], [0, 1]], MUTED, 1.2);
    for (const m of [0, 10, 20, 30]) c.txt(c.X(m), c.Y(0) + 4, `${m}`, MUTED, 11, 'center');
    c.txt(c.X(30), c.Y(0) + 18, 'minutes', MUTED, 11, 'right');
    c.txt(c.X(0) - 6, c.Y(1) - 7, '1', MUTED, 11, 'right'); c.txt(c.X(0) - 6, c.Y(0) - 7, '0', MUTED, 11, 'right');
    const st = steady(p, q)[1], ctx = c.ctx;
    ctx.save(); ctx.setLineDash([6, 5]); c.path([[0, st], [30, st]], GOLD, 1.5); ctx.restore();
    c.txt(c.X(30), c.Y(st) + (st > 0.85 ? 6 : -20), `steady ${st.toFixed(3)}`, GOLD, 12, 'right');
    let pi: [number, number] = s ? [0, 1] : [1, 0]; const pts: [number, number][] = [[0, pi[1]]];
    for (let k = 1; k <= 30; k++) { pi = chainStep(pi, p, q); pts.push([k, pi[1]]); }
    c.path(pts, RED, 2.5); pts.forEach(([x, y]) => c.dot(x, y, 3, RED));
  },
  stats(_S: any, P: any) {
    const p = Number(P.p), q = Number(P.q); let pi: [number, number] = Number(P.s) ? [0, 1] : [1, 0];
    const at: string[] = []; for (let k = 1; k <= 10; k++) { pi = chainStep(pi, p, q); if (k === 1 || k === 2 || k === 10) at.push(pi[1].toFixed(4)); }
    return [['Jammed after 1, 2, 10 min', at.join(',  ')], ['Steady state p ÷ (p + q)', steady(p, q)[1].toFixed(4)]];
  },
};

VIZ.n2p4_eigen = {
  ...STEP,
  title: 'The arrow the matrix does not turn',
  eq: 'Pᵀ = [[0.95, 0.30], [0.05, 0.70]]  ·  eigenvector: Pᵀ v = λ v, the same direction, only stretched',
  note: 'Purple is an arrow v. Orange is what the matrix makes of it, Pᵀv. Turn v with the slider. Almost everywhere the orange arrow points a different way. At two special angles it lines up with v: those are the eigenvectors. Find the one where the length stays 1.',
  h: 380,
  params: [{ k: 'a', label: 'Angle of v', min: 0, max: 180, val: 50, step: 0.5, unit: '°' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const a = Number(P.a), { v, w, turn } = stretch(a), lined = Math.abs(turn) < 0.6;
    c.resize(); c.bg(); c.view(-1.25, 1.25, -0.25, 1.25, true);
    c.path([[-1.2, 0], [1.2, 0]], MUTED, 1); c.path([[0, -0.2], [0, 1.2]], MUTED, 1);
    c.txt(c.X(1.2), c.Y(0) + 4, 'free', MUTED, 11, 'right'); c.txt(c.X(0) + 6, c.Y(1.2), 'jammed', MUTED, 11, 'left');
    const arc: [number, number][] = []; for (let i = 0; i <= 60; i++) { const t = (Math.PI * i) / 60; arc.push([Math.cos(t), Math.sin(t)]); }
    c.path(arc, 'rgba(200,210,225,.15)', 1);
    arrow(c, 0, 0, v[0], v[1], LESSON, undefined, 4);
    arrow(c, 0, 0, w[0], w[1], lined ? UP : FORCE, undefined, 3);
    const vFirst = Math.atan2(v[1], v[0]) >= Math.atan2(w[1], w[0]), side = (x: number) => (x >= 0 ? 'left' : 'right') as CanvasTextAlign;
    c.txt(c.X(v[0]) + (v[0] >= 0 ? 8 : -8), c.Y(v[1]) - (vFirst ? 22 : 0), 'v', LESSON, 14, side(v[0]));
    if (!lined) c.txt(c.X(w[0]) + (w[0] >= 0 ? 8 : -8), c.Y(w[1]) - (vFirst ? 0 : 22), 'Pᵀv', FORCE, 14, side(w[0]));
    else c.txt(c.X(w[0]) + (w[0] >= 0 ? 8 : -8), c.Y(w[1]) + 2, 'Pᵀv', UP, 14, side(w[0]));
    if (lined) c.txt(c.X(0), c.Y(1.2) - 4, 'lined up: an eigenvector', UP, 14, 'center');
  },
  stats(_S: any, P: any) {
    const { len, turn } = stretch(Number(P.a));
    return [['Pᵀv turned by', `${turn.toFixed(1)}°`], ['Length of Pᵀv', len.toFixed(3)]];
  },
};

VIZ.n2p4_longrun = {
  ...STEP,
  title: 'Count the minutes: the simulation agrees',
  eq: 'fraction free so far = minutes free ÷ minutes simulated  ·  exact: q ÷ (p + q)',
  note: 'One road simulated minute by minute with p = 0.05 and q = 0.30. The line is the fraction of minutes it has been free so far. The axis is logarithmic: each mark is ten times more minutes. Early on it wanders; with more minutes it closes in on the exact answer from the eigenvector, the dashed line. Change the seed for a different run.',
  h: 320,
  params: [{ k: 'seed', label: 'Seed', min: 1, max: 20, val: 3, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const run = chainRun(0.05, 0.3, 200000, Number(P.seed)), exact = steady(0.05, 0.3)[0];
    c.resize(); c.bg(); c.view(0.4, 5.5, 0.66, 1.03, false);
    c.path([[1, 0.7], [5.3, 0.7]], MUTED, 1.2); c.path([[1, 0.7], [1, 1]], MUTED, 1.2);
    for (const y of [0.7, 0.8, 0.9, 1]) c.txt(c.X(1) - 6, c.Y(y) - 7, y.toFixed(1), MUTED, 11, 'right');
    c.txt(c.X(5.3), c.Y(0.7) + 18, 'minutes simulated', MUTED, 11, 'right');
    for (let e = 1; e <= 5; e++) c.txt(c.X(e), c.Y(0.7) + 4, (10 ** e).toLocaleString('en-US'), MUTED, 11, 'center');
    const ctx = c.ctx; ctx.save(); ctx.setLineDash([6, 5]); c.path([[1, exact], [5.3, exact]], GOLD, 1.5); ctx.restore();
    c.txt(c.X(5.3), c.Y(exact) + 6, `exact ${exact.toFixed(4)}`, GOLD, 12, 'right');
    let free = 0; const pts: [number, number][] = [];
    for (let i = 0; i < run.length; i++) { if (run[i] === 0) free++; const n = i + 1; if (n >= 10 && (n < 100 || n % Math.floor(n / 50) === 0)) pts.push([Math.log10(n), Math.max(0.7, free / n)]); }
    c.path(pts, BACK, 2);
  },
  stats(_S: any, P: any) { return [['After 200,000 minutes', fractionFree(chainRun(0.05, 0.3, 200000, Number(P.seed))).toFixed(4)], ['Exact', steady(0.05, 0.3)[0].toFixed(4)]]; },
};
/** Fraction of a run spent free. */
export function fractionFree(run: number[]) { return run.filter(s => s === 0).length / run.length; }

/* ---------------------------------------------------------------- step 5: a night of calls */

/** Gaps between calls, in minutes, for a steady rate of calls per hour: −ln(U) ÷ rate (inverse transform). */
export function callTimes(perHour: number, minutes: number, seed: number) {
  const r = rng(seed), out: number[] = []; let t = 0;
  for (;;) { t += (-Math.log(1 - r()) / perHour) * 60; if (t > minutes) break; out.push(t); }
  return out;
}

VIZ.n2p4_calls = {
  ...STEP,
  title: 'Calls arrive at random, at a steady average rate',
  eq: 'average gap = 60 ÷ (calls per hour) minutes  ·  each gap = −ln(U) × average gap',
  note: 'Top: three hours of calls, each a red tick. They bunch up and leave holes, even though the average rate never changes. Bottom: the gaps between 2,000 calls. Short gaps are the most common, long gaps are rare, and the curve is the exponential shape that predicts them.',
  h: 380,
  params: [{ k: 'rate', label: 'Calls per hour', min: 2, max: 30, val: 6, step: 1 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const rate = Number(P.rate), mean = 60 / rate;
    c.resize(); c.bg(); c.view(-8, 190, -1, 11, false);
    c.path([[0, 8.5], [180, 8.5]], MUTED, 1.5);
    for (const t of callTimes(rate, 180, 21)) c.path([[t, 8.5], [t, 10]], RED, 2);
    for (const m of [0, 60, 120, 180]) c.txt(c.X(m), c.Y(8.5) + 4, `${m} min`, MUTED, 11, 'center');
    // histogram of gaps: 20 bins up to 4 × mean
    const gaps: number[] = []; const r = rng(4); for (let i = 0; i < 2000; i++) gaps.push(-Math.log(1 - r()) * mean);
    const top = 4 * mean, nb = 20, bins = new Array(nb).fill(0); gaps.forEach(g => { const b = Math.floor((g / top) * nb); if (b < nb) bins[b]++; });
    const maxH = 2000 * (1 - Math.exp(-top / nb / mean)), sx = (x: number) => (x / top) * 180, sy = (n: number) => (n / maxH) * 5.6;
    const ctx = c.ctx; ctx.fillStyle = 'rgba(157,140,255,.55)';
    bins.forEach((n, i) => { const x0 = c.X(sx((i * top) / nb)), x1 = c.X(sx(((i + 1) * top) / nb)); ctx.fillRect(x0 + 1, c.Y(sy(n)), x1 - x0 - 2, c.Y(0) - c.Y(sy(n))); });
    const curve: [number, number][] = []; for (let x = 0; x <= top; x += top / 100) curve.push([sx(x), sy(2000 * (top / nb / mean) * Math.exp(-x / mean))]);
    c.path(curve, GOLD, 2);
    c.path([[0, 0], [180, 0]], MUTED, 1.2);
    for (const k of [0, 1, 2, 3, 4]) c.txt(c.X(sx(k * mean)), c.Y(0) + 4, `${(k * mean).toFixed(0)}`, MUTED, 11, 'center');
    c.txt(c.X(180), c.Y(0) + 18, 'gap between calls, min', MUTED, 11, 'right');
  },
  stats(_S: any, P: any) {
    const rate = Number(P.rate), mean = 60 / rate, r = rng(4); let s = 0; for (let i = 0; i < 2000; i++) s += -Math.log(1 - r()) * mean;
    return [['Calls in these 3 hours', String(callTimes(rate, 180, 21).length)], ['Average gap, 2,000 calls', `${(s / 2000).toFixed(2)} min`], ['60 ÷ rate', `${mean.toFixed(2)} min`]];
  },
};

/** A night of calls with a fixed number of crews. Each job takes 30 min plus a random extra (average 20). Calls wait, first come first served, when every crew is busy. */
export function simulateNight(perHour: number, crews: number, seed: number, minutes = 720) {
  const calls = callTimes(perHour, minutes, seed), r = rng(seed + 1000), free = new Array(crews).fill(0);
  const jobs: { crew: number; call: number; start: number; end: number }[] = [];
  for (const t of calls) {
    let k = 0; for (let i = 1; i < crews; i++) if (free[i] < free[k]) k = i;
    const start = Math.max(t, free[k]), end = start + 30 - Math.log(1 - r()) * 20;
    jobs.push({ crew: k, call: t, start, end }); free[k] = end;
  }
  const waited = jobs.filter(j => j.start > j.call + 1e-9);
  const busy = jobs.reduce((a, j) => a + Math.min(j.end, minutes) - Math.min(j.start, minutes), 0) / (crews * minutes);
  return { jobs, waited: waited.length, firstWait: waited.length ? waited[0].call : null, busy };
}

VIZ.n2p4_night = {
  ...STEP,
  title: 'A night shift, one event at a time',
  eq: 'busy share ≈ calls per hour × hours per job ÷ crews',
  note: 'Each row is one crew from 19:00 to 07:00. A bar is a job: drive, treat, hospital, drive back. Red ticks on top are calls. When every crew is busy, a new call has to wait: its wait is the red line, and a red dot marks the call. Raise the call rate or remove a crew and watch the waits appear.',
  h: 400,
  params: [
    { k: 'rate', label: 'Calls per hour', min: 1, max: 10, val: 5, step: 0.5 },
    { k: 'crews', label: 'Crews', min: 2, max: 8, val: 6, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const crews = Number(P.crews), sim = simulateNight(Number(P.rate), crews, 7);
    c.resize(); c.bg(); c.view(-60, 735, -1.6, crews + 1.6, false);
    for (let k = 0; k < crews; k++) c.txt(c.X(-8), c.Y(crews - k - 0.5) - 7, `crew ${k + 1}`, MUTED, 11, 'right');
    const ctx = c.ctx;
    for (const j of sim.jobs) {
      const y = crews - j.crew - 0.85, x0 = c.X(j.start), x1 = c.X(Math.min(j.end, 720));
      ctx.fillStyle = 'rgba(157,140,255,.7)'; ctx.fillRect(x0, c.Y(y + 0.7), Math.max(1, x1 - x0 - 1), c.Y(y) - c.Y(y + 0.7));
      if (j.start > j.call + 1e-9) { c.path([[j.call, crews + 0.5], [j.start, crews + 0.5]], RED, 3); c.dot(j.call, crews + 0.5, 4, RED); }
    }
    for (const j of sim.jobs) c.path([[j.call, crews + 0.15], [j.call, crews + 0.4]], RED, 1.5);
    c.path([[0, 0], [720, 0]], MUTED, 1);
    ['19:00', '22:00', '01:00', '04:00', '07:00'].forEach((s, i) => c.txt(c.X(i * 180), c.Y(0) + 4, s, MUTED, 11, 'center'));
  },
  stats(_S: any, P: any) {
    const rate = Number(P.rate), crews = Number(P.crews), sim = simulateNight(rate, crews, 7), f = sim.firstWait;
    const clock = f === null ? 'none' : `${String(Math.floor((19 + f / 60) % 24)).padStart(2, '0')}:${String(Math.floor(f % 60)).padStart(2, '0')}`;
    return [['Calls', String(sim.jobs.length)], ['Had to wait', String(sim.waited)], ['First wait at', clock], ['Busy share: this night / formula', `${(sim.busy * 100).toFixed(0)}% / ${Math.min(100, (rate * (50 / 60) / crews) * 100).toFixed(0)}%`]];
  },
};

/* ---------------------------------------------------------------- step 6: policies and tails */

export const STRIP = 24, REACH_KM = 6, STRIP_CREWS = [4, 14, 20];
/** Kilometres of the strip [0, 24] within reach of at least one of these crews. */
export function stripCovered(crews: number[]) {
  const iv = crews.map(x => [Math.max(0, x - REACH_KM), Math.min(STRIP, x + REACH_KM)]).sort((a, b) => a[0] - b[0]);
  let tot = 0, end = -1;
  for (const [a, b] of iv) { if (b <= end) continue; tot += b - Math.max(a, end); end = b; }
  return tot;
}
/** Which crew (index) each policy sends to a call at x. Speed 45 km/h, so the 8-minute reach is 6 km. Penalty for policy 3: minutes charged per unit of chance that the next call is uncovered. */
export function pickCrew(policy: number, x: number, penalty = 10) {
  const mins = STRIP_CREWS.map(s => (Math.abs(x - s) / 45) * 60);
  const left = STRIP_CREWS.map((_, i) => stripCovered(STRIP_CREWS.filter((__, j) => j !== i)) / STRIP);
  const order = [0, 1, 2].sort((a, b) => mins[a] - mins[b]);
  if (policy === 1) return order[0];
  if (policy === 2) { const ok = order.filter(i => mins[i] <= 8 + 1e-9); return ok.length ? ok.reduce((b, i) => (left[i] > left[b] + 1e-9 ? i : b), ok[0]) : order[0]; }
  return order.reduce((b, i) => (mins[i] + (1 - left[i]) * penalty < mins[b] + (1 - left[b]) * penalty - 1e-9 ? i : b), order[0]);
}
export function policyCost(x: number, i: number, penalty = 10) {
  const mins = (Math.abs(x - STRIP_CREWS[i]) / 45) * 60, left = stripCovered(STRIP_CREWS.filter((_, j) => j !== i)) / STRIP;
  return { mins, left, cost: mins + (1 - left) * penalty };
}

VIZ.n2p4_policy = {
  ...STEP,
  title: 'Nearest crew, or the one you can spare?',
  eq: 'reach in 8 minutes at 45 km/h = 6 km  ·  coverage left = road still within 6 km of a free crew',
  note: 'A 24 km road with three crews. A call comes in (red). Policy 1 sends the nearest crew. Policy 2 sends, among the crews that can still arrive within 8 minutes, the one whose leaving uncovers the least. Policy 3 adds a price for the next call landing in a gap. The green bars show what is still covered after the crew leaves.',
  h: 330,
  params: [
    { k: 'x', label: 'Call position', min: 0, max: 24, val: 8.5, step: 0.5, unit: ' km' },
    { k: 'pol', label: 'Policy', min: 1, max: 3, val: 1, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const x = Number(P.x), pol = Number(P.pol), sent = pickCrew(pol, x);
    c.resize(); c.bg(); c.view(-1.5, 25.5, -3.2, 5, false);
    c.path([[0, 0], [24, 0]], 'rgba(200,210,225,.5)', 5);
    for (let km = 0; km <= 24; km += 4) c.txt(c.X(km), c.Y(0) + 14, `${km} km`, MUTED, 11, 'center');
    STRIP_CREWS.forEach((s, i) => {
      if (i === sent) return;
      const a = Math.max(0, s - REACH_KM), b = Math.min(STRIP, s + REACH_KM), y = -1.9 - 0.45 * i;
      c.path([[a, y], [b, y]], 'rgba(63,185,80,.75)', 6);
    });
    c.txt(c.X(0), c.Y(-1.2) - 4, 'still covered after it leaves:', UP, 11, 'left');
    STRIP_CREWS.forEach((s, i) => { c.dot(s, 0, 9, i === sent ? FORCE : BACK); const right = i === sent && x >= s; c.txt(c.X(s) + (right ? -12 : 12), c.Y(0) - 26, `crew ${i + 1}`, i === sent ? FORCE : BACK, 12, right ? 'right' : 'left'); });
    c.dot(x, 2.6, 8, RED); c.txt(c.X(x), c.Y(2.6) - 30, 'call', RED, 12, 'center');
    arrow(c, STRIP_CREWS[sent], 0.6, x, 2.3, FORCE, undefined, 2.5);
  },
  stats(_S: any, P: any) {
    const x = Number(P.x), pol = Number(P.pol), sent = pickCrew(pol, x), pc = policyCost(x, sent);
    return [['Sends', `crew ${sent + 1}`], ['Response', `${pc.mins.toFixed(2)} min`], ['Coverage left', `${(pc.left * 100).toFixed(1)}%`]];
  },
};

/** The p-th percentile of numbers, the way NumPy does it by default (straight line between neighbours). */
export function percentile(xs: number[], p: number) {
  const s = [...xs].sort((a, b) => a - b), pos = (p / 100) * (s.length - 1), lo = Math.floor(pos), hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}
/** Response times in minutes: most near 6.5, and a share of calls that met a busy service and waited extra. */
export function responses(share: number, n = 2000, seed = 13) {
  const r = rng(seed), out: number[] = [];
  for (let i = 0; i < n; i++) {
    const u1 = Math.max(r(), 1e-12), u2 = r(); let t = 6.5 + 1.2 * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const u3 = r(), u4 = r(); if (u3 < share) t += 4 - Math.log(1 - u4) * 6;
    out.push(Math.max(2, t));
  }
  return out;
}
export function summary(xs: number[], target = 8) {
  return { mean: xs.reduce((a, b) => a + b, 0) / xs.length, p95: percentile(xs, 95), within: xs.filter(x => x <= target).length / xs.length };
}

VIZ.n2p4_tail = {
  ...STEP,
  title: 'The average hides the long waits',
  eq: '95th percentile = the time that 95% of calls beat  ·  np.percentile(times, 95)',
  note: 'Each bar counts calls by response time, 2,000 calls. Raise the share of calls that meet a busy service and wait extra. Watch the three numbers: the mean barely moves, the 95th percentile shoots up. The people in that tail are the ones a service loses.',
  h: 330,
  params: [{ k: 's', label: 'Calls that wait extra', min: 0, max: 0.3, val: 0.05, step: 0.01 }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const xs = responses(Number(P.s)), sm = summary(xs), bins = new Array(30).fill(0);
    xs.forEach(x => { const b = Math.floor(x); if (b < 30) bins[b]++; });
    c.resize(); c.bg(); c.view(-1, 31, -60, 760, false);
    const ctx = c.ctx; ctx.fillStyle = 'rgba(157,140,255,.6)';
    bins.forEach((n, i) => { ctx.fillRect(c.X(i) + 1, c.Y(n), c.X(i + 1) - c.X(i) - 2, c.Y(0) - c.Y(n)); });
    c.path([[0, 0], [30, 0]], MUTED, 1.2);
    for (let m = 0; m <= 30; m += 5) c.txt(c.X(m), c.Y(0) + 4, `${m}`, MUTED, 11, 'center');
    c.txt(c.X(30), c.Y(0) + 18, 'response, minutes', MUTED, 11, 'right');
    const line = (x: number, col: string, lab: string, row: number) => { c.path([[x, 0], [x, 700]], col, 2); c.path([[16.5, 640 - row * 70], [17.5, 640 - row * 70]], col, 2); c.txt(c.X(18), c.Y(640 - row * 70) - 8, lab, col, 13, 'left'); };
    line(sm.mean, UP, `mean ${sm.mean.toFixed(1)}`, 0);
    line(8, GOLD, 'target 8', 1);
    line(sm.p95, RED, `95th percentile ${sm.p95.toFixed(1)}`, 2);
  },
  stats(_S: any, P: any) {
    const sm = summary(responses(Number(P.s)));
    return [['Mean', `${sm.mean.toFixed(2)} min`], ['95th percentile', `${sm.p95.toFixed(2)} min`], ['Within 8 minutes', `${(sm.within * 100).toFixed(1)}%`]];
  },
};

/* ---------------------------------------------------------------- step 7: where to park */

/** Neighbourhoods [x km, y km, thousands of people] and the 12 candidate station sites. A site covers a neighbourhood within 2.2 km. */
export const HOODS: [number, number, number][] = [[0.5, 2.5, 6], [8.0, 5.0, 4], [1.0, 3.5, 2], [0.5, 0.5, 7], [1.0, 6.0, 8], [0.5, 4.0, 6], [1.0, 1.0, 7], [4.0, 1.5, 7], [6.0, 0.5, 7], [0.5, 3.5, 6]];
export const SITES: [number, number][] = [1, 3, 5].flatMap(y => [1, 3, 5, 7].map(x => [x, y] as [number, number]));
export const SITE_REACH = 2.2;
export function covers(site: number, hood: number) { return Math.hypot(SITES[site][0] - HOODS[hood][0], SITES[site][1] - HOODS[hood][1]) <= SITE_REACH + 1e-9; }
/** Thousands of people covered by a set of sites. */
export function covered(sites: number[]) { return HOODS.reduce((a, h, i) => a + (sites.some(s => covers(s, i)) ? h[2] : 0), 0); }
export const TOTAL_PEOPLE = HOODS.reduce((a, h) => a + h[2], 0);
export function greedySites(k: number) {
  const pick: number[] = [];
  for (let n = 0; n < k; n++) { let best = -1, bv = -1; for (let s = 0; s < SITES.length; s++) if (!pick.includes(s) && covered([...pick, s]) > bv) { bv = covered([...pick, s]); best = s; } pick.push(best); }
  return pick;
}
export function bestSites(k: number) {
  let best: number[] = [], bv = -1, tried = 0;
  const rec = (start: number, cur: number[]) => {
    if (cur.length === k) { tried++; const v = covered(cur); if (v > bv) { bv = v; best = [...cur]; } return; }
    for (let s = start; s < SITES.length; s++) rec(s + 1, [...cur, s]);
  };
  rec(0, []); return { sites: best, tried };
}
export function choose(n: number, k: number) { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return Math.round(r); }

VIZ.n2p4_place = {
  ...STEP,
  title: 'Greedy placement against the true best',
  eq: 'greedy: add the site that covers the most new people, then repeat  ·  exhaustive: try every set',
  note: 'Dots are neighbourhoods, sized by how many people live there (thousands). Squares are the 12 places a station could go. A station reaches everyone inside its circle. Step the stations one by one in greedy mode, then switch to exhaustive and compare. With 3 stations greedy\'s first choice, the middle of the west side, turns out to be a trap.',
  h: 420,
  params: [
    { k: 'k', label: 'Stations', min: 1, max: 4, val: 3, step: 1 },
    { k: 'm', label: 'Method (0 greedy, 1 exhaustive)', min: 0, max: 1, val: 0, step: 1 },
  ],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const k = Number(P.k), ex = Number(P.m) > 0, pick = ex ? bestSites(k).sites : greedySites(k);
    c.resize(); c.bg(); c.view(-1.2, 9.2, -0.9, 6.9, true);
    const ctx = c.ctx;
    pick.forEach(s => { ctx.save(); ctx.fillStyle = 'rgba(63,185,80,.10)'; ctx.strokeStyle = 'rgba(63,185,80,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(c.X(SITES[s][0]), c.Y(SITES[s][1]), c.X(SITE_REACH) - c.X(0), 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); ctx.restore(); });
    SITES.forEach(([x, y], s) => { const on = pick.includes(s); ctx.save(); ctx.fillStyle = on ? UP : 'rgba(200,210,225,.25)'; ctx.fillRect(c.X(x) - 7, c.Y(y) - 7, 14, 14); ctx.restore(); if (on && !ex) c.txt(c.X(x) + 10, c.Y(y) + 2, `#${pick.indexOf(s) + 1}`, UP, 12, 'left'); });
    HOODS.forEach(([x, y, w], i) => {
      const cov = pick.some(s => covers(s, i)), col = cov ? BACK : RED, crowded = HOODS.some(([x2, y2]) => y2 === y && x2 < x && x - x2 < 0.8);
      c.dot(x, y, 3 + w * 0.9, col);
      if (crowded) c.txt(c.X(x), c.Y(y) - 26 - w, String(w), col, 11, 'center'); else c.txt(c.X(x) - 9 - w, c.Y(y) - 8, String(w), col, 11, 'right');
    });
  },
  stats(_S: any, P: any) {
    const k = Number(P.k), g = covered(greedySites(k)), b = bestSites(k);
    const bv = covered(b.sites);
    return [['Greedy covers', `${g} of ${TOTAL_PEOPLE} thousand (${((100 * g) / TOTAL_PEOPLE).toFixed(1)}%)`], ['Best possible', `${bv} thousand (${((100 * bv) / TOTAL_PEOPLE).toFixed(1)}%)`], ['Sets tried by exhaustive', String(b.tried)]];
  },
};

/* ---------------------------------------------------------------- step 8: the result in one curve */

VIZ.n2p4_cdf = {
  ...STEP,
  title: 'Fraction reached within t minutes',
  eq: 'for each t: fraction of calls with response ≤ t  ·  read 8 minutes straight off it',
  note: 'The same 2,000 response times as before (10% of calls waited extra), drawn a new way: sort them, and for each time t plot the fraction reached by then. The curve climbs from 0 to 1. Slide t to 8 to read the headline number; the 95th percentile is where the curve crosses 0.95.',
  h: 330,
  params: [{ k: 't', label: 'Time t', min: 2, max: 25, val: 8, step: 0.5, unit: ' min' }],
  init() { return {}; },
  draw(c: VizCtx, _S: any, P: any) {
    const t = Number(P.t), xs = responses(0.1).sort((a, b) => a - b), n = xs.length, f = xs.filter(x => x <= t).length / n, p95 = percentile(xs, 95);
    c.resize(); c.bg(); c.view(-2.5, 26, -0.12, 1.1, false);
    c.path([[0, 0], [25, 0]], MUTED, 1.2); c.path([[0, 0], [0, 1]], MUTED, 1.2);
    for (let m = 0; m <= 25; m += 5) c.txt(c.X(m), c.Y(0) + 4, `${m}`, MUTED, 11, 'center');
    c.txt(c.X(25), c.Y(0) + 18, 'minutes', MUTED, 11, 'right');
    for (const y of [0.5, 1]) c.txt(c.X(0) - 6, c.Y(y) - 7, String(y), MUTED, 11, 'right');
    const pts: [number, number][] = [[0, 0]]; xs.forEach((x, i) => { if (i % 10 === 0 || i === n - 1) pts.push([Math.min(x, 25), (i + 1) / n]); }); pts.push([25, 1]);
    c.path(pts, LESSON, 2.5);
    const ctx = c.ctx; ctx.save(); ctx.setLineDash([5, 4]); c.path([[0, 0.95], [25, 0.95]], RED, 1.2); ctx.restore();
    c.txt(c.X(25), c.Y(0.95) + 4, `95% reached by ${p95.toFixed(1)} min`, RED, 12, 'right');
    c.path([[t, 0], [t, f], [0, f]], GOLD, 1.5); c.dot(t, f, 6, GOLD);
    c.txt(c.X(t) + 10, c.Y(f) + 6, `${(f * 100).toFixed(1)}% within ${t} min`, GOLD, 13, 'left');
  },
  stats(_S: any, P: any) {
    const xs = responses(0.1), t = Number(P.t);
    return [['Within t', `${((100 * xs.filter(x => x <= t).length) / xs.length).toFixed(1)}%`], ['95th percentile', `${percentile(xs, 95).toFixed(2)} min`]];
  },
};
