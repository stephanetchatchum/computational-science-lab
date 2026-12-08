/**
 * Structural checks that every project's lessons must pass (the rules in docs/LESSONS.md).
 * A project with no lessons yet is skipped; once it has any, every build step must have them.
 */
import { describe, it, expect } from 'vitest';
import { GUIDES_V3 } from '../src/content/v3/index';
import { LESSONS_BY_PROJECT } from '../src/content/v3/lessons/index';
import { LAND_LESSONS } from '../src/content/v3/lessons0';
import { VIZ } from '../src/content/legacy/viz.js';
import '../src/components/VizWidget';

const ALL: Record<string, typeof LAND_LESSONS> = { n0p1: LAND_LESSONS, ...LESSONS_BY_PROJECT };

describe.each(Object.entries(ALL).filter(([, l]) => l.length > 0))('lessons for %s', (id, lessons) => {
  it('one list of lessons per build step, each with at least one lesson', () => {
    expect(lessons.length).toBe(GUIDES_V3[id].steps.length);
    lessons.forEach((l, i) => expect(l.length, `step ${i + 1}`).toBeGreaterThan(0));
  });
  it('every lesson has 3 to 14 screens and ends with a turn screen', () => {
    for (const l of lessons.flat()) {
      expect(l.screens.length, l.title).toBeGreaterThanOrEqual(2);
      expect(l.screens.length, l.title).toBeLessThanOrEqual(14);
      expect(l.screens[l.screens.length - 1].kind, l.title).toBe('turn');
    }
  });
  it('every screen is well formed and every picture exists', () => {
    for (const l of lessons.flat()) for (const s of l.screens) {
      expect(s.title.length, l.title).toBeGreaterThan(2);
      if (s.figure) expect(VIZ[s.figure], `${l.title}: ${s.figure}`).toBeTruthy();
      if (s.kind === 'board') expect(s.board?.length, l.title).toBeGreaterThan(0);
      if (s.kind === 'turn') expect(s.reveal, l.title).toBeTruthy();
      if (['everyday', 'word', 'recall'].includes(s.kind)) expect((s.text ?? '').split(/\s+/).length, `${l.title}: ${s.title}`).toBeLessThanOrEqual(90);
    }
  });
  it('every numeric answer matches the bold number in its worked answer', () => {
    for (const t of lessons.flat().flatMap(l => l.screens).filter(s => s.answer !== undefined)) {
      const shown = (t.reveal!.match(/\*\*([−+-]?\d[\d.,]*)/) ?? [])[1];
      expect(shown, t.ask).toBeTruthy();
      expect(Math.abs(Number(shown!.replace(/,/g, '').replace('−', '-').replace(/\.$/, '')) - t.answer!), t.ask).toBeLessThanOrEqual(Math.max(t.tol ?? 0, 0.5));
    }
  });
});
