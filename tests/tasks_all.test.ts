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

import { CORE_PATH_V3, PROJECTS_V3 } from '../src/content/v3/index';

describe('references to another project\'s steps use its page numbers', () => {
  // Main-path page count of each core project, and its number and title.
  const pages = (id: string) => GUIDES_V3[id].steps.filter((s) => !s.extra).length;
  const byNumber = new Map(CORE_PATH_V3.map((id, i) => [String(i + 1), id]));
  const byTitle = CORE_PATH_V3.map((id) => [PROJECTS_V3.find((p) => p.id === id)!.title.split(':')[0], id] as const);
  const all = JSON.stringify(CORE_PATH_V3.map((id) => GUIDES_V3[id]));

  it('"Project N, step M" never points past project N\'s last page', () => {
    let seen = 0;
    for (const m of all.matchAll(/Project (\d+),(?: [A-Z][^,'"()]*,)? steps? (\d+)(?: (?:and|to) (\d+))?/g)) {
      const id = byNumber.get(m[1]); if (!id) continue;
      for (const n of [m[2], m[3]].filter(Boolean)) expect(Number(n), m[0]).toBeLessThanOrEqual(pages(id));
      seen++;
    }
    expect(seen).toBeGreaterThan(50);
  });
  it('"<title>, step M" never points past that project\'s last page', () => {
    for (const [title, id] of byTitle) {
      for (const m of all.matchAll(new RegExp(`${title.replace(/[?]/g, '\\?')}, steps? (\\d+)(?: (?:and|to) (\\d+))?`, 'g'))) {
        for (const n of [m[1], m[2]].filter(Boolean)) expect(Number(n), m[0]).toBeLessThanOrEqual(pages(id));
      }
    }
  });
});
