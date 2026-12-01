import { describe, expect, it } from 'vitest';
import { VIZ } from '../src/content/legacy/viz.js';
import { CONCEPTS_01, impactEnergy, megatons } from '../src/lab/v3/concepts01';
import { V3_STEP_VISUALS } from '../src/content/v3/visuals';
import { GUIDES_V3 } from '../src/content/v3';

describe('v3 concept visuals', () => {
  it('every widget is registered', () => {
    for (const n of CONCEPTS_01) expect(VIZ[n], n).toBeTruthy();
  });
  it('every attached visual names a registered widget and a real step', () => {
    for (const [pid, map] of Object.entries(V3_STEP_VISUALS)) {
      const g = GUIDES_V3[pid]; expect(g, pid).toBeTruthy();
      for (const [i, v] of Object.entries(map)) {
        expect(VIZ[v.widget], `${pid}:${v.widget}`).toBeTruthy();
        expect(Number(i), `${pid} step ${i}`).toBeLessThan(g.steps.length);
        expect(v.caption.length).toBeGreaterThan(40);
      }
    }
  });
  it('the energy formula matches the verified numbers in the guide', () => {
    const mt = megatons(impactEnergy(20, 3300, 19000));
    expect(mt).toBeCloseTo(0.596, 2);
    // Doubling the diameter multiplies energy by eight.
    expect(impactEnergy(40, 3300, 19000) / impactEnergy(20, 3300, 19000)).toBeCloseTo(8, 10);
  });
  it('widgets draw without throwing on a stub canvas', async () => {
    const { makeCtx } = await import('../src/content/legacy/viz.js');
    for (const n of CONCEPTS_01) {
      const spec = VIZ[n];
      const canvas = document.createElement('canvas');
      canvas.width = 600; canvas.height = 320;
      const c = makeCtx(canvas);
      const P: Record<string, number> = {};
      for (const p of spec.params ?? []) P[p.k] = p.val;
      const S = spec.init(P, c);
      if (spec.step) spec.step(S, 0.05, P, c);
      expect(() => spec.draw(c, S, P), n).not.toThrow();
      if (spec.stats) expect(Array.isArray(spec.stats(S, P)), n).toBe(true);
    }
  });
});
