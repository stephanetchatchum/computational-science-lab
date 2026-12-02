import type { Project } from '../content/curriculum';
/** Restored from the original: domain colours and the "visual payoff" level. */
const DOMAIN_HUE: Record<string, string> = {
  Computing: 'slate', Physics: 'amber', Math: 'blue', 'Data Science': 'purple', Climate: 'cyan', Epidemiology: 'rose',
  Biology: 'green', Energy: 'orange', Engineering: 'blue', 'Environmental Science': 'cyan', HPC: 'purple',
  'ML for Science': 'rose', Agriculture: 'orange', Research: 'slate',
};
export function DomainBadge({ domain }: { domain: string }) {
  return <span className={`dbadge hue-${DOMAIN_HUE[domain] ?? 'slate'}`}>{domain}</span>;
}

/**
 * Stage 6 is reproducing a paper, uncertainty analysis and a proposal: writing, not simulation.
 * Everything else in the curriculum is something you watch run, so a "visual payoff" badge on
 * every project carried no information. This says the one thing that is actually true.
 */
export function WrittenBadge({ p }: { p: Project }) {
  if (p.stage !== 6) return null;
  return <span className="vbadge v-Low" title="This is written work, not a simulation">written, not simulated</span>;
}
