/**
 * Curriculum v3 (Dec 2026): 27 bigger 3D portfolio projects plus the research stage,
 * replacing the original 40 small projects. See docs/CURRICULUM_V3.md.
 *
 * The original 40 are archived, not deleted: curriculum.ts still exports them as
 * ARCHIVED_PROJECTS / ARCHIVED_GUIDES so nothing already built is lost.
 */
import type { Guide, LegacyProject } from '../legacy/curriculum.js';
import { PROJECTS_V3_03 } from './projects03';
import { PROJECTS_V3_47 } from './projects47';
import { GUIDES_V3_STAGE0 } from './guides0';
import { GUIDES_V3_STAGE1 } from './guides1';
import { GUIDES_V3_STAGE2 } from './guides2';
import { GUIDES_V3_STAGE3 } from './guides3';
import { GUIDES_V3_STAGE4 } from './guides4';
import { GUIDES_V3_STAGE5 } from './guides5';
import { GUIDES_V3_STAGE6 } from './guides6';
import { LESSONS_BY_PROJECT } from './lessons/index.js';
import { TASKS_BY_PROJECT } from './tasks/index.js';
import { EXTRAS_BY_PROJECT } from './extras/index.js';

export const PROJECTS_V3: LegacyProject[] = [...PROJECTS_V3_03, ...PROJECTS_V3_47];

export const GUIDES_V3: Record<string, Guide> = {
  ...GUIDES_V3_STAGE0,
  ...GUIDES_V3_STAGE1,
  ...GUIDES_V3_STAGE2,
  ...GUIDES_V3_STAGE3,
  ...GUIDES_V3_STAGE4,
  ...GUIDES_V3_STAGE5,
  ...GUIDES_V3_STAGE6,
};

// Attach each project's lessons to its build steps: lessons[i] is taught before step i.
for (const [id, lessons] of Object.entries(LESSONS_BY_PROJECT)) {
  const g = GUIDES_V3[id];
  if (g) g.steps.forEach((st, i) => { if (lessons[i]?.length) st.lessons = lessons[i]; });
}
// Attach each project's build tasks: tasks[i] splits step i into small cards.
for (const [id, tasks] of Object.entries(TASKS_BY_PROJECT)) {
  const g = GUIDES_V3[id];
  if (g) g.steps.forEach((st, i) => { if (tasks[i]?.length) st.tasks = tasks[i]; });
}
// Mark the optional "Go further" steps: extras[k] is guide step k (1-based).
for (const [id, extras] of Object.entries(EXTRAS_BY_PROJECT)) {
  const g = GUIDES_V3[id];
  if (g) g.steps.forEach((st, i) => { if (extras[i + 1]) st.extra = extras[i + 1]; });
}

/** The 16 projects that together cover every concept; the rest add depth. */
export const CORE_PATH_V3 = [
  'n0p1', 'n0p3', 'n1p1', 'n1p2', 'n2p1', 'n2p2', 'n2p4', 'n3p1',
  'n3p2', 'n3p3', 'n3p4', 'n4p1', 'n4p2', 'n4p3', 'n5p1', 'n5p3',
] as const;

export const isCoreV3 = (id: string) => (CORE_PATH_V3 as readonly string[]).includes(id);
export const isV3 = (id: string) => /^n\d/.test(id);

/**
 * Side labs: concepts from the original 40 that no longer have a project of their own.
 * (Resonance was one of these until the bridge project absorbed it as two full steps.)
 * Each is a single session inside the project named here, not a standalone project.
 */
export const SIDE_LABS_V3: { id: string; title: string; inProject: string; replaces: string; teaches: string }[] = [
  {
    id: 'lab-predator-prey',
    title: 'Predator and prey',
    inProject: 'n3p4',
    replaces: 's3p4',
    teaches: 'Lotka-Volterra dynamics, phase portraits, and a conserved quantity as a solver test.',
  },
  {
    id: 'lab-solar-battery',
    title: 'The power budget',
    inProject: 'n0p3',
    replaces: 's3p5',
    teaches: 'Solar and battery sizing as a two-variable constrained optimisation on real irradiance.',
  },
  {
    id: 'lab-trend-test',
    title: 'Is the trend real?',
    inProject: 'n5p7',
    replaces: 's4p5',
    teaches: 'Trend significance testing with autocorrelation, by Mann-Kendall or a block bootstrap.',
  },
];
