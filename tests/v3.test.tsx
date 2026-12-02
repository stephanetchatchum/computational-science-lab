import { describe, expect, it } from 'vitest';
import { PROJECTS_V3, GUIDES_V3, CORE_PATH_V3, SIDE_LABS_V3, isCoreV3, isV3 } from '../src/content/v3';
import { CURRICULUM_IDS, ORIGINAL_IDS, buildArchivedProjects, buildProjects, defaultApprovals, hasCycle } from '../src/content/curriculum';
import { AUDIT_ITEMS } from '../src/content/audit';

const a = defaultApprovals();

describe('curriculum v3 shape', () => {
  it('has 27 projects plus the 3 research projects', () => {
    expect(PROJECTS_V3.length).toBe(30);
    expect(PROJECTS_V3.filter(p => p.stage <= 5).length).toBe(27);
    expect(PROJECTS_V3.filter(p => p.stage === 6).length).toBe(3);
  });

  it('the stage counts match the plan', () => {
    const byStage = (s: number) => PROJECTS_V3.filter(p => p.stage === s).length;
    expect([byStage(0), byStage(1), byStage(2), byStage(3), byStage(4), byStage(5), byStage(6)])
      .toEqual([3, 3, 4, 4, 6, 7, 3]);
  });

  it('ids are unique, v3-shaped, and never collide with the archived 40', () => {
    const ids = PROJECTS_V3.map(p => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(isV3(id), id).toBe(true);
    for (const id of ids) expect(ORIGINAL_IDS, id).not.toContain(id);
  });

  it('is the live curriculum', () => {
    expect(CURRICULUM_IDS).toEqual(PROJECTS_V3.map(p => p.id));
    // 35 original ids; the 5 audit-proposed projects bring the archive to 40 when approved.
    expect(ORIGINAL_IDS.length).toBe(35);
  });

  it('the audit never adds its projects to the live curriculum', () => {
    // Regression: the audit's five proposed projects carry archived ids (s1p6, s2p6, ...)
    // and were briefly being appended to v3, which showed 35 projects instead of 30.
    for (const approvals of [defaultApprovals(), Object.fromEntries(AUDIT_ITEMS.map(i => [i.id, 'approved' as const]))]) {
      const live = buildProjects(approvals);
      expect(live.length).toBe(30);
      expect(live.every(p => isV3(p.id))).toBe(true);
      expect(live.filter(p => p.stage === 4).length).toBe(6);
      expect(live.filter(p => p.stage === 5).length).toBe(7);
    }
    // The archive still gets them.
    expect(buildArchivedProjects(defaultApprovals()).length).toBe(40);
  });

  it('prerequisites exist and make no cycle', () => {
    const ids = new Set(PROJECTS_V3.map(p => p.id));
    for (const p of PROJECTS_V3) for (const r of p.prereqs) expect(ids, `${p.id} -> ${r}`).toContain(r);
    expect(hasCycle(buildProjects(a))).toBe(false);
  });

  it('a prerequisite never sits in a later stage', () => {
    const stage = new Map(PROJECTS_V3.map(p => [p.id, p.stage]));
    for (const p of PROJECTS_V3) for (const r of p.prereqs) {
      expect(stage.get(r)!, `${p.id} requires ${r}`).toBeLessThanOrEqual(p.stage);
    }
  });
});

describe('every v3 project is fully specified', () => {
  for (const p of PROJECTS_V3) {
    it(p.id, () => {
      expect(p.title.length).toBeGreaterThan(8);
      expect(p.domain.length).toBeGreaterThan(3);
      expect(p.time).toMatch(/week/);
      // Concepts in all three categories: this is what makes it a teaching project.
      expect(p.concepts.math.length, 'math').toBeGreaterThan(0);
      expect(p.concepts.physics.length, 'physics').toBeGreaterThan(0);
      expect(p.concepts.programming.length, 'programming').toBeGreaterThan(0);
      // A real-world use, which was the whole point of the rewrite.
      expect(p.context.length, 'context').toBeGreaterThan(120);
      expect(p.explain.length, 'explain').toBeGreaterThan(120);
      expect(p.milestones.length, 'milestones').toBeGreaterThanOrEqual(5);
      expect(p.validation.length, 'validation').toBeGreaterThanOrEqual(2);
      expect(p.extensions.length, 'extensions').toBeGreaterThanOrEqual(3);
      expect(p.tools.length, 'tools').toBeGreaterThan(0);
    });
  }
});

describe('every v3 project is 3D and says so', () => {
  // The research-stage projects are written up, not rendered.
  for (const p of PROJECTS_V3.filter(x => x.stage <= 5)) {
    it(p.id, () => {
      expect(`${p.deliverableType} ${p.firstWin}`.toLowerCase()).toMatch(/3d|volume|surface/);
    });
  }
});

describe('every v3 project has a usable build guide', () => {
  for (const p of PROJECTS_V3) {
    it(p.id, () => {
      const g = GUIDES_V3[p.id];
      expect(g, p.id).toBeTruthy();
      expect(g.slug).toMatch(/^[a-z0-9-]+$/);
      expect(g.steps.length, 'steps').toBeGreaterThanOrEqual(6);
      expect(g.files.length, 'files').toBeGreaterThanOrEqual(4);
      expect(g.done?.length ?? 0, 'done').toBeGreaterThanOrEqual(3);
      expect(g.stuck?.length ?? 0, 'stuck').toBeGreaterThanOrEqual(3);
      for (const [i, s] of g.steps.entries()) {
        expect(s.t.length, `${p.id} step ${i} title`).toBeGreaterThan(8);
        expect(s.do.length, `${p.id} step ${i} instructions`).toBeGreaterThan(0);
        for (const d of s.do) expect(d.length, `${p.id} step ${i}`).toBeGreaterThan(10);
      }
    });
  }
});

describe('guides are honest about their numbers', () => {
  it('every guide marks at least one number as verified or unverified', () => {
    for (const [id, g] of Object.entries(GUIDES_V3)) {
      // The research-stage guides have no computed numbers of their own.
      if (id.startsWith('n6')) continue;
      const text = g.steps.map(s => `${s.see ?? ''} ${s.hint ?? ''}`).join(' ');
      expect(text, id).toMatch(/VERIFIED|UNVERIFIED/);
    }
  });

  it('no guide promises a reference solution that does not exist yet', () => {
    for (const [id, g] of Object.entries(GUIDES_V3)) {
      const text = JSON.stringify(g);
      expect(text, id).not.toMatch(/scripts\/reference/);
    }
  });
});

describe('the core path', () => {
  it('names 16 projects that all exist', () => {
    expect(CORE_PATH_V3.length).toBe(16);
    const ids = new Set(PROJECTS_V3.map(p => p.id));
    for (const id of CORE_PATH_V3) expect(ids, id).toContain(id);
  });

  it('covers every stage from 0 to 5', () => {
    const stage = new Map(PROJECTS_V3.map(p => [p.id, p.stage]));
    for (const s of [0, 1, 2, 3, 4, 5]) {
      expect(CORE_PATH_V3.some(id => stage.get(id) === s), `stage ${s}`).toBe(true);
    }
  });

  it('is closed under prerequisites within the core path', () => {
    // A core project may depend on a non-core one; flag it so the path stays honest.
    const core = new Set<string>(CORE_PATH_V3);
    const byId = new Map(PROJECTS_V3.map(p => [p.id, p]));
    const outside: string[] = [];
    for (const id of CORE_PATH_V3) {
      for (const r of byId.get(id)!.prereqs) if (!core.has(r)) outside.push(`${id} -> ${r}`);
    }
    // n1p2 requires n0p3 (core) and n1p3 requires n1p2; only document real leaks.
    expect(outside).toEqual([]);
    expect(isCoreV3('n0p1')).toBe(true);
    expect(isCoreV3('n4p5')).toBe(false);
  });
});

describe('side labs cover the concepts that lost their project', () => {
  it('each lab names a real project and the old project it replaces', () => {
    const ids = new Set(PROJECTS_V3.map(p => p.id));
    for (const lab of SIDE_LABS_V3) {
      expect(ids, lab.id).toContain(lab.inProject);
      expect(ORIGINAL_IDS, lab.id).toContain(lab.replaces);
      expect(lab.teaches.length).toBeGreaterThan(30);
    }
  });

  it('each lab actually appears as a step in its host guide', () => {
    for (const lab of SIDE_LABS_V3) {
      const g = GUIDES_V3[lab.inProject];
      const titles = g.steps.map(s => s.t.toLowerCase()).join(' | ');
      expect(titles, `${lab.id} in ${lab.inProject}`).toMatch(/side lab/);
    }
  });

  it('covers the orphaned concepts', () => {
    // s1p3 (resonance) was promoted out of the side labs: the bridge project now teaches it
    // as two full steps, natural frequencies and a driven frequency sweep.
    expect(SIDE_LABS_V3.map(l => l.replaces).sort()).toEqual(['s3p4', 's3p5', 's4p5']);
  });
});

describe('the core path page', () => {
  it('is reachable and lists the 16 in order', async () => {
    const { render, screen, cleanup } = await import('@testing-library/react');
    const App = (await import('../src/App')).default;
    window.location.hash = '#/core';
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Core path' })).toBeTruthy();
    const ids = (await screen.findAllByText(/^n\dp\d$/)).map(e => e.textContent);
    expect(ids).toEqual([...CORE_PATH_V3]);
    cleanup();
    window.location.hash = '';
  });
});
