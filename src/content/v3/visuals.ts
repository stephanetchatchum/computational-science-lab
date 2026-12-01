/**
 * Concept visuals attached to v3 guide steps.
 *
 * These are aids for understanding a concept, not the project's own 3D output: the learner builds
 * that themselves in Python, Julia or C++. Each entry is keyed by the step's index in the guide.
 *
 * Widgets live in src/lab/v3/ and are registered into the VIZ registry on import.
 */
import type { Visual } from '../stages';

export const V3_STEP_VISUALS: Record<string, Record<number, Visual>> = {
  n0p1: {
    0: { widget: 'energycube', caption: 'Turn the diameter up and watch the energy run away from you: it grows with the cube of the size. The 20 m sphere is Chelyabinsk, for scale.', lead: true },
    1: { widget: 'energycube', caption: 'Check your own function against this: at 20 m, 3300 kg/m³ and 19 km/s it should read 2.5e15 J, which is 0.596 megatons.' },
    6: { widget: 'impactcone', caption: 'This is what a probability means here. Each faint line is one possible path given the measurement error; the red ones hit.', lead: true },
    7: { widget: 'mcconverge', caption: 'The slope you are about to measure. Four times the trials, half the error, and the line is dead straight on log-log axes.' },
    8: { widget: 'impactcone', caption: 'Drag the measurement error down to see what more sightings do: the cone narrows and the probability moves toward 0 or 1.' },
  },
  n0p3: {
    0: { widget: 'terrainfly', caption: 'Why the terrain grid has to be right: a few metres of error in the height and your route goes through the ridge instead of over it.', lead: true },
    2: { widget: 'dropcurve', caption: 'The grey curve is the no-drag answer you are about to test against. The orange one is what actually happens.', lead: true },
    3: { widget: 'dropcurve', caption: 'Turn the drag to zero and the two curves must sit exactly on top of each other. That is the test in your file.' },
    7: { widget: 'terrainfly', caption: 'Raise the cruise altitude until the whole route is green, then ask what that cost in battery.' },
  },
  n1p1: {
    2: { widget: 'stepsize', caption: 'The V you are about to measure. Both methods get worse below their best step, because the subtraction loses digits.', lead: true },
    5: { widget: 'orbitshell', caption: 'The grid in action: only objects in neighbouring cells are compared. Watch the comparison count against what every pair would cost.', lead: true },
    6: { widget: 'orbitshell', caption: 'Raise the object count and watch the two numbers separate. That gap is your speedup table.' },
  },
  n1p2: {
    0: { widget: 'flock3d', caption: 'Each rule on its own, by turning the other two to zero. This is the behaviour your three functions have to produce.', lead: true },
    1: { widget: 'flock3d', caption: 'Set every weight to zero except the wind. The swarm should move at exactly the wind speed, which is the test you will write.' },
    4: { widget: 'flock3d', caption: 'Wind plus rules: the swarm holds together and still drifts. Both effects are visible at once.' },
  },
};
