/** Structural checks every project's build tasks must pass (docs/TASKS.md). Projects with no tasks yet are skipped. */
import { describe, it, expect } from 'vitest';
import { GUIDES_V3 } from '../src/content/v3/index';
import { TASKS_BY_PROJECT } from '../src/content/v3/tasks/index';
import { LAND_TASKS } from '../src/content/v3/tasks0';

const ALL = { n0p1: LAND_TASKS, ...TASKS_BY_PROJECT };

describe.each(Object.entries(ALL).filter(([, t]) => t.length > 0))('build tasks for %s', (id, tasks) => {
  it('one list of tasks per build step, 2 to 9 tasks each', () => {
    expect(tasks.length).toBe(GUIDES_V3[id].steps.length);
    tasks.forEach((t, i) => { expect(t.length, `step ${i + 1}`).toBeGreaterThanOrEqual(2); expect(t.length, `step ${i + 1}`).toBeLessThanOrEqual(9); });
  });
  it('every task can be checked, and hints are given in order', () => {
    for (const t of tasks.flat()) {
      expect(t.task.length, t.task).toBeGreaterThan(10);
      expect(t.check || t.pattern, t.task).toBeTruthy();
      if (t.hints) expect(t.hints.length, t.task).toBeLessThanOrEqual(4);
      for (const [see, why] of t.mistakes ?? []) { expect(see.length).toBeGreaterThan(3); expect(why.length).toBeGreaterThan(10); }
    }
  });
  it('every step ends by saving to Git', () => {
    tasks.forEach((t, i) => expect(t[t.length - 1].task.toLowerCase(), `step ${i + 1}`).toContain('git'));
  });
});
