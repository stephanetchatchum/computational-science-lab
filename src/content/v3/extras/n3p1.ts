/** Project n3p1: guide steps (1-based) that are optional "Go further" extras, outside the one-week main path.
 *  The text says in one line what the extra adds. Main path: guide steps 1, 2, 3, 4, 6, 9, 11, 12 (shown as pages 1 to 8). */
export const EXTRAS: Record<number, string> = {
  5: 'Let the solver choose its own step size, and see it shrink at the closest point of an orbit.',
  7: 'Fly 100 orbits with Euler, RK4 and leapfrog, and measure how much energy each one invents.',
  8: 'Check the flyby\'s turn angle against its exact formula, by simulation with the Sun switched off.',
  10: 'Map the launch window to Jupiter\'s distance, and find the cheapest launch by bisection.',
  13: 'Turn the short README into a full five-section report.',
};
