/**
 * Build guides for the new Stage 5 (HPC and Machine Learning).
 * VERIFIED numbers were computed while writing this guide.
 */
import type { Guide, GuideStep } from '../legacy/curriculum.js';

const S = (
  t: string,
  why: string,
  d: string[],
  run: string | null,
  see: string | null,
  hint: string | null,
  code: string | null = null,
): GuideStep => ({ t, why, do: d, run, see, hint, code });

/* ====================================================== n5p1 Galaxy Collision */
export const GALAXY_GUIDE: Guide = {
  slug: 'galaxy-collision',
  pip: ['numpy', 'vispy', 'pytest'],
  files: [
    ['src/direct.cpp', 'direct summation N-body with leapfrog'],
    ['src/octree.cpp', 'the Barnes-Hut tree'],
    ['src/run.cpp', 'runs a particle file: energy drift and snapshots'],
    ['src/parallel.cpp', 'Go further: OpenMP and SIMD versions'],
    ['src/gpu.cu', 'Go further: the GPU force kernel'],
    ['py/initial.py', 'Plummer sphere and exponential disc initial conditions'],
    ['py/rotation.py', 'Go further: rotation curves against published observations'],
    ['py/view.py', 'interactive 3D particle rendering'],
    ['tests/', 'the checks'],
    ['figures/', 'energy drift, force error and merger plots'],
  ],
  words: [
    ['Leapfrog', 'a symplectic integrator: less accurate per step than RK4 but it does not lose energy over time'],
    ['Octree', 'a tree that splits 3D space into eight boxes repeatedly, so distant particles can be grouped'],
    ['Opening angle', 'the parameter that decides when a distant group is treated as one mass; accuracy against speed'],
    ['Softening', 'a small distance added to avoid infinite forces when two particles nearly touch'],
    ['Tidal tail', 'a stream of stars pulled out of a galaxy during a merger'],
  ],
  steps: [
    S(
      'Put the two galaxies on the screen',
      'Two discs, drawn and spinning, before a single force is computed.',
      [
        'Open **py/view.py**. Draw two thin discs of a few thousand points in 3D, each rotating as a rigid body for now.',
        'Set them on a collision course and run time forward, with no gravity at all, so they simply pass through each other.',
        'Orbit the camera and check both discs look like discs from every angle, because a disc that is secretly a sphere will hide every bug after this.',
      ],
      'python py/view.py',
      'Two spinning galaxies in 3D drifting through each other, with no physics yet.',
      'UNVERIFIED: your particle count. A few thousand is enough to see structure and fast enough to iterate; the science run comes later.',
    ),
    S(
      'Write direct summation and verify against Stage 3',
      'Before any optimisation, a correct slow version that agrees with code you already trust.',
      [
        'Write **src/direct.cpp**: every pair, with gravitational softening, and a leapfrog integrator.',
        'Run a two-body circular orbit and compare the trajectory with your Stage 3 Python solver, requiring agreement to 1e-6 over one orbit.',
        'If C++ is new: note that you manage memory yourself, arrays start at 0, and you must compile before you run. Compare each construct with the Python you already know.',
      ],
      'make test',
      'The two-body orbit matching your Python solver to 1e-6.',
      'UNVERIFIED: the right softening length depends on your particle count and the mass resolution, so report the value you chose and show that your energy drift is insensitive to halving it. Without softening, two particles passing close produce an enormous force and energy conservation is destroyed.',
    ),
    S(
      'Measure energy conservation',
      'The test that decides whether a long run means anything.',
      [
        'Run a Plummer sphere of 1,000 particles for 100 dynamical times (the 10,000-particle run is in Go further: profile, because it takes far longer on one core).',
        'Record total energy every step and report the drift as a fraction of the initial value.',
        'Compare leapfrog with RK4 at the same cost (RK4 then takes a four times bigger step, because each of its steps costs four force calculations).',
      ],
      'make run',
      'Leapfrog energy oscillating without a trend; RK4 drifting steadily in one direction.',
      'That difference is why galaxy codes use symplectic integrators. It is worth a paragraph in your README.',
    ),
    S(
      'Build the Barnes-Hut octree',
      'The algorithm that turns an impossible calculation into a possible one.',
      [
        'Write **src/octree.cpp**: build the tree each step, store each node\'s total mass and centre of mass.',
        'Traverse it with the opening-angle criterion: if a node is far enough away relative to its size, use its centre of mass.',
        'Verify the forces against direct summation, and plot force error against opening angle.',
      ],
      'make test',
      'Forces agreeing with direct summation to within 0.1% on average (mean relative error over all particles) at an opening angle of 0.3, with the error rising as the angle grows; the worst single particle is off by about 1%.',
      'Plot the trade-off rather than picking a number. The curve of accuracy against speed is the real result of this step.',
    ),
    S(
      'Profile before optimising',
      'The rule that separates engineering from superstition: measure first.',
      [
        'Profile the tree code and report where the time actually goes: tree build, traversal, or the force evaluation itself.',
        'Write the breakdown in your README before you change anything.',
        'Decide your optimisation order from the profile, not from instinct.',
      ],
      'make profile',
      'A profile showing the real hot spot, which is usually traversal rather than tree building.',
      'If you optimise the tree build and it was 5% of the time, your maximum possible gain was 5%. The profile prevents that wasted week.',
    ),
    S(
      'Optimise in stages, verifying each one',
      'Four steps, each with a measured speedup and an identical result.',
      [
        'Measure the four stages on the direct-summation force loop: it is one long regular loop, which is what SIMD and a GPU need. The tree walk jumps around in memory; give it its own OpenMP row.',
        'Stage 1: memory layout. Switch to structure-of-arrays and measure.',
        'Stage 2: OpenMP threads over the force loop. Measure scaling against thread count.',
        'Stage 3: SIMD on the inner force computation (compile with -O3 -march=native and check the compiler\'s vectorisation report). Measure.',
        'Stage 4: a CUDA or OpenCL kernel for the force evaluation. Measure, or write "not measured: no GPU" if you have none.',
        'After each stage, assert the particle positions match the reference after 100 steps within floating-point tolerance.',
      ],
      'make bench',
      'A speedup table with four rows, each verified to give identical results.',
      'Thread scaling will fall short of linear. Report the measured efficiency rather than the ideal, and say where the bottleneck moved to.',
    ),
    S(
      'Run the galaxy merger',
      'The science, and the picture.',
      [
        'Open **py/initial.py**. Build two galaxies: an exponential disc plus a dark matter halo each.',
        'Set them on a collision course and run until tidal tails form.',
        'Report energy drift over the whole run and the number of particles and steps.',
      ],
      'make run',
      'Two galaxies merging with visible tidal tails, and energy drift under 0.1% over the run.',
      'Start with a few thousand particles and a short run. A million particles on your first attempt will hide every bug behind a long wait.',
    ),
    S(
      'Compare rotation curves with observations',
      'This is where the simulation makes contact with real astronomy.',
      [
        'Open **py/rotation.py**. Measure the circular speed against radius for your disc, with and without the halo.',
        'Compare both with a published observed rotation curve for a real galaxy, cited.',
        'Report which one matches and what that implies.',
      ],
      'python py/rotation.py',
      'A flat rotation curve with the halo and a falling one without it, compared against the published observation.',
      'This is the classic dark matter argument in one figure. Make sure your units are right before you draw conclusions from it.',
    ),
    S(
      'Build the interactive 3D viewer and write it up',
      'A cloud of stars you can orbit is the deliverable people remember. The viewer can draw a million points; the simulation behind it will be thousands on a laptop, and the README says so.',
      [
        'Open **py/view.py**. Load the merger snapshots and play them with VisPy, which can handle a million points interactively.',
        'Colour by galaxy of origin so the tidal tails are legible.',
        'README: the merger as the headline (picture, N, dt, ε, run length and energy drift), then the checks behind it: the two-body verification, leapfrog against RK4, and the force error curve.',
        '**Limits**: collisionless only, no gas or star formation, a halo made of particles (heavy ones, which thicken the disc over time), and idealised initial conditions.',
      ],
      'python py/view.py out/merger',
      'Two galaxies approaching, passing, throwing out tidal tails and merging in 3D as you orbit them, and a README whose headline is that merger with its energy drift of about 0.0065%.',
      'Record the machine next to how long the merger took. A time without the machine it was measured on is not reproducible. If you did any Go further steps, add their results under their own headings.',
    ),
  ],
  done: [
    'The two-body orbit matches the Stage 3 solver to 1e-6.',
    'Leapfrog\'s energy wobbles without a trend over 100 time units, while RK4 at the same cost drifts steadily one way.',
    'Barnes-Hut forces agree with direct summation to 0.1% on average at an opening angle of 0.3.',
    'Two galaxies merge with visible tidal tails, and the energy drift is under 0.1% over the merger run (about 0.0065%).',
    'The merger plays in an interactive 3D viewer, coloured by galaxy of origin.',
    'Go further (optional): a profile of the tree code, four optimisation stages each giving identical positions after 100 steps, and rotation curves with and without a halo compared with a published observation.',
  ],
  stuck: [
    ['Particles fly off at enormous speed', 'Softening is too small, or two particles started at the same position.'],
    ['The tree gives wrong forces', 'Centre of mass is being computed before all children are inserted. Build bottom-up or recompute after insertion.'],
    ['A galaxy falls apart before the collision', 'Its disc speeds are wrong. Each star needs the circular speed for the disc and halo mass inside its radius: 1.224 units at 10 kpc. Run one galaxy alone first.'],
  ],
};

/* ====================================================== n5p2 Crowd Crush */
const CROWD_T1 = `import numpy as np
from py.analysis import fundamental_diagram, specific_flow

def test_speed_falls_as_density_rises():
    d, v = fundamental_diagram("runs/corridor.csv")
    assert v[0] > v[-1]                        # free walking is faster than a packed corridor
    assert np.all(np.diff(v) < 0.2)            # monotone within noise
    assert 1.1 < v[0] < 1.6                    # free walking speed, m/s, Weidmann range

def test_doorway_specific_flow_is_physical():
    js = specific_flow("runs/door_1m.csv", width=1.0)
    assert 0.8 < js < 2.0                      # persons per metre per second
`;

export const CROWD_GUIDE: Guide = {
  slug: 'crowd-crush',
  pip: ['numpy', 'pandas', 'matplotlib', 'pyvista', 'pytest'],
  files: [
    ['src/agent.cpp', 'one person: position, velocity, desired direction'],
    ['src/forces.cpp', 'the social force model and the contact terms'],
    ['src/grid.cpp', 'the neighbour grid, so the force sum is not O(N^2)'],
    ['src/parallel.cpp', 'the OpenMP version and the scaling measurement'],
    ['py/analysis.py', 'fundamental diagram, specific flow, density maps'],
    ['py/view.py', 'the 3D hall, the crowd, and the density colouring'],
    ['tests/', 'the checks'],
    ['figures/', 'fundamental diagram, flow against door width, density history'],
  ],
  words: [
    ['Social force model', 'each person is pushed by where they want to go and by everyone too close to them'],
    ['Density', 'people per square metre; above roughly five, walking becomes shuffling'],
    ['Specific flow', 'people per metre of door per second: the number that decides how long an evacuation takes'],
    ['Fundamental diagram', 'the measured curve of walking speed against density; the benchmark every crowd model must reproduce'],
    ['Counter-flow', 'two streams crossing, which costs far more than the sum of the two alone'],
  ],
  steps: [
    S(
      'Put the hall on the screen',
      'Before any force, the geometry you are going to evacuate.',
      [
        'Open **py/view.py**. Draw a 3D hall with walls, two doors and three hundred people standing in it, each a short capsule.',
        'Colour the floor by local density, people per square metre, computed in a grid of half-metre cells.',
        'Orbit the camera until you can see the whole floor at once, and check that the density colour near the doors is already higher than in the middle.',
      ],
      'python py/view.py',
      'A 3D hall full of people, with the floor coloured by how tightly packed they are.',
      'VERIFIED: three hundred people in a ten by five metre space is a mean density of six per square metre, which is already the shuffling regime. Fifty square metres at eight per square metre is four hundred people, so the hall you draw decides the story before anybody moves.',
    ),
    S(
      'Give everyone somewhere to go',
      'The driving term alone, so you can see what the model looks like without the pushing.',
      [
        'Write **src/agent.cpp**: each person has a desired speed and a desired direction, which points to their nearest door.',
        'Add the driving force, which pulls the actual velocity towards the desired velocity with a relaxation time of about half a second.',
        'Run it with the repulsion switched off and watch them flow through each other into the doors.',
      ],
      'make run',
      'Three hundred people streaming to the doors, passing through each other because nothing pushes back yet.',
      'The relaxation time is what makes a person accelerate rather than teleport. If they turn instantly, you have set it too small.',
    ),
    S(
      'Make them push back',
      'This is the term that turns a flow into a crowd.',
      [
        'Write **src/forces.cpp**: a repulsion between people that grows as they approach, plus the same against walls.',
        'Add the contact terms that apply only when two people actually touch: a normal push and a tangential friction.',
        'Run again and watch the arch form in front of the door, which you did not program and which is in every real evacuation video.',
      ],
      'make run',
      'An arch of people building up in front of each door, and the queue behind it moving in bursts.',
      'UNVERIFIED: your force parameters. Published social force parameters vary widely between papers, so record the ones you use and show that your fundamental diagram is right, which is what actually validates them.',
    ),
    S(
      'Measure the fundamental diagram',
      'The one measurement that decides whether your crowd is physical or just plausible-looking.',
      [
        'Build a corridor run: a periodic corridor at a fixed density, letting it settle, then measuring mean speed.',
        'Sweep density from half a person per square metre up to six, and plot measured speed against density.',
        'Compare with the published Weidmann curve and report the difference, rather than claiming agreement.',
      ],
      'python py/analysis.py --fundamental',
      'Your measured speed-density curve next to the published one, on the same axes.',
      'VERIFIED: free walking speed is about 1.34 metres per second in the pedestrian literature, and your curve must start near there and fall towards zero by about five or six per square metre. If your curve is flat, your repulsion is too weak.',
      CROWD_T1,
    ),
    S(
      'Measure what a door is worth',
      'Door width is the lever a planner actually has, so this is the result that would be read.',
      [
        'Run the hall with a one metre door, then 1.2, 1.6, 2.0 and 2.4 metres, with the same crowd each time.',
        'Measure specific flow, people per metre of door per second, and total clearance time.',
        'Plot clearance time against door width, and mark where doubling the width stops helping.',
      ],
      'python py/analysis.py --doors',
      'A clearance-time curve against door width, with your own simulation points on it.',
      'VERIFIED: at a specific flow of 1.3 people per metre per second, three hundred people need about 231 seconds through one metre and about 144 seconds through 1.6 metres. If your simulation is far from that, say so and investigate rather than tuning until it matches.',
    ),
    S(
      'Watch the dangerous density, not the average',
      'People are not hurt by the mean; they are hurt in one or two cells for twenty seconds.',
      [
        'Record the density field every tenth of a second and find the maximum over the whole run.',
        'Colour the floor live, and mark any cell that goes above five, six and eight people per square metre.',
        'Report the peak density, where it happened, and for how long it stayed there.',
      ],
      'python py/view.py --density',
      'The hall with the dangerous cells lighting up near the doors while the mean density stays comfortable.',
      'VERIFIED by reading the crowd-safety literature: progressive crowd collapse is associated with densities above roughly six per square metre, and the Mina disaster in 2015 killed more than two thousand people. Your figure should be read as where to look, not as a prediction of harm.',
    ),
    S(
      'Make it fast enough to sweep',
      'The parameter sweep you just ran is the reason this project needs HPC at all.',
      [
        'Write **src/grid.cpp**: bin people into cells of about two metres, so each force sum touches only nearby cells.',
        'Verify the grid version against all-pairs forces to 1e-10 on the same configuration.',
        'Write **src/parallel.cpp** with OpenMP, measure speedup against thread count, and report where it stops scaling.',
      ],
      'make bench',
      'A speedup plot and a timing table, with the grid version proved identical to all-pairs.',
      'Threads do not help if your force loop writes to shared accumulators. Either give each thread its own copy or iterate over cells so no two threads touch the same person.',
    ),
    S(
      'Redesign the room',
      'The point of the model is the decision it changes.',
      [
        'Add a pillar in front of a door, a long-standing and counter-intuitive suggestion from the crowd literature, and measure whether it helps or hurts in your model.',
        'Add counter-flow: a quarter of the crowd walking the wrong way, and measure the cost.',
        'Rank three layouts by clearance time and by peak density, and note where the two rankings disagree.',
      ],
      'python py/analysis.py --layouts',
      'Three layouts side by side, with clearance time and peak density under each.',
      'When clearance time and peak density rank layouts differently, that is a real finding and not a bug. Say which one you would optimise and why.',
    ),
    S(
      'Write it up, including what is wrong with it',
      'This is a model of a hall, not a prediction about people.',
      [
        'README: your fundamental diagram against Weidmann, your specific flow against published doorway values, your grid verification, your scaling plot, and the layout ranking.',
        '**Limits**: no groups and no families, no information about where the exits are, no stumbling or falling, and no injury model at all.',
        'State plainly that panic is largely a myth in the evacuation literature: people in real emergencies are mostly orderly, and crush happens from geometry and density, not from madness.',
      ],
      'make test',
      'A README whose headline figure is your fundamental diagram with the published curve on it.',
      'Do not let this be read as a safety certificate for a real building. Name the fire-engineering standards that a real design would have to meet instead.',
    ),
  ],
  done: [
    'Measured speed-density curve reported against the published fundamental diagram.',
    'Doorway specific flow reported in people per metre per second, against published values.',
    'Grid forces identical to all-pairs within 1e-10.',
    'OpenMP speedup measured and the scaling limit reported.',
    'Peak density, its location and its duration reported, not just the mean.',
    'Three layouts ranked, with the disagreement between metrics discussed.',
  ],
  stuck: [
    ['People vibrate in place', 'Your repulsion is stiff and your step is too large. Reduce the step until the vibration goes, then report that step.'],
    ['Nobody reaches the door', 'The desired direction is pointing into a wall. Compute it from a path, not from a straight line to the exit.'],
    ['The crowd explodes apart', 'Contact forces are applying when bodies are not touching. Check the overlap sign before you apply them.'],
    ['The fundamental diagram is flat', 'Density is being measured over too large an area. Use half-metre cells and a settling period before you measure.'],
  ],
};

/* ====================================================== n5p3 Teach a Creature to Walk */
const WALK_T1 = `import numpy as np
from src.rigid import pendulum_period, energy_series

def test_pendulum_period_matches_theory():
    # Verified: 2*pi*sqrt(0.5/9.81) = 1.4185 s
    assert abs(pendulum_period(length=0.5, g=9.81) - 1.4185) < 2e-3

def test_energy_is_conserved():
    e = energy_series(steps=10_000)
    drift = abs(e[-1] - e[0]) / abs(e[0])
    assert drift < 1e-3                        # under 0.1% over 10,000 steps (5 degree swing, dt = 0.001)
`;

const WALK_T1B = `from src.contact import slide_angle

def test_block_slides_at_the_friction_angle():
    # Verified: arctan(0.6) = 30.96 degrees
    assert abs(slide_angle(mu=0.6) - 30.96) < 1.0
`;

const WALK_T2 = `import numpy as np
from src.policy import Policy

def test_analytic_gradient_matches_finite_differences():
    rng = np.random.default_rng(0)
    pol = Policy(sizes=[8, 16, 4], seed=1)
    x = rng.normal(0.0, 1.0, (6, 8))
    y = rng.normal(0.0, 1.0, (6, 4))
    grads = pol.backward(x, y)
    eps = 1e-6
    for layer in range(len(pol.weights)):
        W = pol.weights[layer]
        for _ in range(10):
            i = rng.integers(W.shape[0]); j = rng.integers(W.shape[1])
            W[i, j] += eps; up = pol.loss(x, y)
            W[i, j] -= 2 * eps; down = pol.loss(x, y)
            W[i, j] += eps
            fd = (up - down) / (2 * eps)
            assert abs(fd - grads[layer][i, j]) < 1e-6
`;

export const WALK_GUIDE: Guide = {
  slug: 'teach-a-creature-to-walk',
  pip: ['numpy', 'pyvista', 'matplotlib', 'pytest'],
  files: [
    ['src/rigid.py', 'bodies, joints, and the integrator'],
    ['src/contact.py', 'the ground, the normal force and friction'],
    ['src/policy.py', 'the controller and its gradients (Go further: the policy-gradient training loop)'],
    ['src/evolve.py', 'the evolution strategy that teaches it to walk'],
    ['py/view.py', 'the 3D creature, the ground, and the camera that follows it'],
    ['tests/', 'the physics checks and the gradient check'],
    ['figures/', 'the gradient check, the learning curves over five seeds (Go further: the generalisation table)'],
  ],
  words: [
    ['Rigid body', 'a shape with a mass and an orientation that does not deform'],
    ['Joint', 'a constraint that ties two bodies together and allows only certain motion'],
    ['Policy', 'the function that turns what the creature senses into what its motors do'],
    ['Reward', 'the single number you are trying to make large; here, distance travelled without falling'],
    ['Evolution strategy', 'training by perturbing the whole controller and keeping what worked, with no gradients at all'],
  ],
  steps: [
    S(
      'Put the creature on the ground',
      'A body with legs, standing, before anything moves.',
      [
        'Open **py/view.py**. Draw a ground plane and a creature: a torso and four two-segment legs, each segment a box with a mass.',
        'Draw the joint axes as short arrows, and the contact points as dots that change colour when they touch the ground.',
        'Orbit around it and check the legs are attached where you think they are, because a joint in the wrong place will quietly ruin everything after this.',
      ],
      'python py/view.py',
      'Your creature standing on the ground in 3D, with its joints and foot contacts marked.',
      'UNVERIFIED: your body plan. Keep it simple first, four legs and eight joints, because every extra joint makes the learning problem harder and the debugging worse.',
    ),
    S(
      'Prove the physics before you trust it',
      'A simulator that is quietly wrong produces a creature that learns to exploit the bug.',
      [
        'Write **src/rigid.py** and hang one segment from a pin joint, making a pendulum. For the test, put all of its mass in a small weight at the end of a 0.5 m light rod, so the simple formula applies.',
        'Measure its period and compare with the small-angle formula, two pi root L over g. A solid stick of the same length swings faster (1.158 s), because its mass is spread along it: the lessons show the formula for that case.',
        'Run ten thousand steps with no damping and report the energy drift as a fraction of the initial energy. Use leapfrog: plain Euler gains about 21% here, far past the 0.1% target.',
      ],
      'pytest tests/test_physics.py',
      'A pendulum swinging in your viewer at the period the formula predicts, with the measured and expected numbers printed.',
      'VERIFIED: a half-metre pendulum with its mass at the end has a period of 1.4185 seconds at g = 9.81. If yours is off by more than a few milliseconds, your integrator or your moment of inertia is wrong, not the formula.',
      WALK_T1,
    ),
    S(
      'Make the ground real',
      'Walking is entirely about what the feet can push against.',
      [
        'Write **src/contact.py**: a normal force that stops feet sinking, and Coulomb friction that limits the sideways force to mu times the normal force.',
        'Test it by tilting the ground slowly under a static box and recording the angle at which it starts to slide.',
        'Compare that angle with arctan of mu, and report the difference in degrees.',
      ],
      'pytest tests/test_contact.py',
      'A box sitting still on a tilting ramp, then sliding, at the angle the friction law predicts.',
      'VERIFIED: with mu = 0.6 the block should slip at 30.96 degrees, and with mu = 0.8 at 38.66 degrees. Being within a degree is good; being out by five means your normal force is wrong.',
      WALK_T1B,
    ),
    S(
      'Drive it by hand and watch it fall',
      'You need to feel how hard this is before you hand it to an optimiser.',
      [
        'Drive each joint with a sine wave and expose amplitude, frequency and phase as sliders.',
        'Try to find a gait by hand, and time how long the creature stays up.',
        'Write down your best hand-tuned distance, because this is the baseline your learned controller has to beat.',
      ],
      'python py/view.py --manual',
      'Your creature thrashing, hopping, and falling over, with the distance it managed on screen.',
      'If hand tuning easily gets you a stable walk, your creature is too stable to be interesting. Narrow the torso or shorten the feet.',
    ),
    S(
      'Write the controller and check its gradients',
      'Every learning bug after this point looks like a learning problem and is actually this.',
      [
        'Write **src/policy.py**: a small network from sensed state, joint angles and torso orientation, to target joint angles.',
        'Derive and implement the gradients by hand, then compare each one with a central finite difference.',
        'Choose the finite-difference step from the bottom of the error curve, not by guessing.',
      ],
      'pytest tests/test_gradients.py',
      'The V-shaped curve of finite-difference error against step size, with your chosen step marked at the bottom.',
      'VERIFIED by construction: the analytic gradient must agree with the central difference to 1e-6. Larger steps lose to truncation, smaller steps lose to cancellation, which is exactly what the V shows.',
      WALK_T2,
    ),
    S(
      'Teach it by evolution first',
      'Evolution strategies need no gradients through the physics, so they work before anything else does.',
      [
        'Write **src/evolve.py**: perturb the whole controller, run each one, keep a weighted average of what went furthest.',
        'Run a population of about fifty for a few hundred generations and record the best distance each generation.',
        'Watch the gait change: first falling, then shuffling, then something that repeats.',
      ],
      'python src/evolve.py --watch',
      'The creature improving generation by generation in 3D, with the learning curve drawn beside it.',
      'UNVERIFIED: how long this takes on your machine. Report wall-clock time and the number of simulated steps, which is the honest cost measure.',
    ),
    S(
      'Teach it with gradients, and compare fairly',
      'You already have the network, its gradient check, and five evolution seeds with their curves from steps 5 and 7. This adds a second way to train, a policy gradient, checked against PyTorch: two methods on the same problem, measured the same way.',
      [
        'Train the same controller with backpropagation through a differentiable version of your step, or with a policy gradient if your contacts are not differentiable.',
        'Verify your implementation against PyTorch on the same weights and inputs, requiring agreement to 1e-6.',
        'Plot distance against simulated steps for both methods, with several random seeds each, and report the spread rather than the best run.',
      ],
      'python src/policy.py --train --seeds 5',
      'Two learning curves with their seed-to-seed spread shaded, on the same axes.',
      'VERIFIED requirement: your forward and backward passes must match PyTorch to 1e-6 before any comparison is meaningful. Report median and spread across seeds; a single best run is not a result.',
    ),
    S(
      'Change the world and see what it really learned',
      'You already have five trained evolution controllers from step 7. A controller that only works on the ground it trained on has memorised, not learned.',
      [
        'Test the trained creature on slopes it never saw, on a floor with steps, and with friction reduced by a third.',
        'Record distance travelled and falls for each condition, in a table, against the flat-ground result.',
        'Then train with those variations included and report how much generalisation you buy and what it costs on flat ground.',
      ],
      'python src/policy.py --eval --unseen',
      'The same creature walking up a slope and over steps it never trained on, and sometimes falling over.',
      'The drop on unseen terrain is the interesting number. A large drop is a real finding about overfitting in control, not a failure of the project.',
    ),
    S(
      'Teach five creatures, watch the best walk, and write it up',
      'One run of a chaotic walker is luck. Five seeds with a median is a result, and the best of them walking on screen is the finish.',
      [
        'Train the evolution strategy with seeds 0 to 4, save every controller and curve, and report the median distance and the spread against your hand-tuned baseline.',
        'Check the gaits survive a halved time step, then watch the best one walk for 10 s in 3D, twice as long as it trained for.',
        'A short README: the physics and gradient checks, the five-seed curve, and the **Limits**: rigid bodies, no muscles or tendons, point feet, no sensing delay, and a reward you chose rather than one biology faces.',
      ],
      'python src/evolve.py --seeds 5',
      'Five learning curves with their median, and your best creature striding 34.78 m in 10 s without falling, against a hand-tuned best of under a metre. The tests: **5 passed**.',
      'VERIFIED (reference run): seeds 0 to 4 end at 4.87 (fell), 11.50, 14.34, 16.25 and 11.48 m, a median of 11.50 m against the hand-tuned 0.887 m. Simulated walking does not transfer to hardware without work, and saying so is part of the result: the reality gap.',
    ),
  ],
  done: [
    'Pendulum period within a few milliseconds of two pi root L over g.',
    'Energy drift under 0.1% over 10,000 steps.',
    'Sliding angle within one degree of arctan mu.',
    'Analytic gradients matching central finite differences to 1e-6.',
    'Evolution trained with five seeds, the median and spread reported against your hand-tuned baseline.',
    'Go further: forward and backward passes matching PyTorch to 1e-6.',
    'Go further: both training methods compared over several seeds, with spread reported.',
    'Go further: performance on unseen slopes, steps and low friction reported in a table.',
  ],
  stuck: [
    ['The creature sinks into the ground', 'Your normal force is too soft or your step too large. Stiffen the contact and reduce the step together.'],
    ['It learns to vibrate instead of walk', 'The reward is paying for motion rather than progress. Reward displacement of the torso, not joint activity.'],
    ['Evolution goes nowhere', 'Check the sort: argsort puts the smallest first, so reverse it to keep the best. In Go further: policy gradient, run the gradient check again: nearly every stalled run there is a gradient bug, not a learning-rate problem.'],
    ['Energy grows with no motors on', 'Your integrator is adding energy. Switch to a symplectic step and re-run the pendulum test.'],
  ],
};

/* ====================================================== n5p4 Hunt the Blight */
export const BLIGHT_GUIDE: Guide = {
  slug: 'hunt-the-blight-from-the-air',
  pip: ['numpy', 'torch', 'opencv-python', 'pyvista', 'pytest'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/conv.py', 'convolution and pooling written by hand'],
    ['src/data.py', 'loading the dataset and splitting by field'],
    ['src/model.py', 'the CNN'],
    ['src/train.py', 'training with augmentation'],
    ['src/metrics.py', 'per-class metrics, confusion matrix, calibration'],
    ['src/gradcam.py', 'heat maps and the audit'],
    ['src/robust.py', 'brightness, blur and out-of-distribution tests'],
    ['py/field.py', 'the 3D field, the drone camera, and the flight budget'],
    ['py/search.py', 'lawnmower against follow-the-detections'],
    ['tests/test_cassava.py', 'the checks'],
  ],
  words: [
    ['Convolution', 'sliding a small filter over an image; the learned filters are what the network sees with'],
    ['Augmentation', 'random flips, crops and colour shifts, so the model does not memorise the exact photos'],
    ['Leakage', 'the same field or session appearing in both training and test, which inflates your score'],
    ['Grad-CAM', 'a heat map showing which part of the image drove the prediction'],
    ['Calibration', 'whether a model that says 90% is right 90% of the time'],
  ],
  steps: [
    S(
      'Fly the field before you classify anything',
      'The view your model will actually get, built first, so you are never training for the wrong picture.',
      [
        'Open **py/field.py**. Draw a 3D field of cassava plants in rows, with a drone at twenty metres looking down.',
        'Render what the camera sees in a corner of the screen, and mark a tenth of the plants as diseased so you have something to find.',
        'Fly the drone across the field with the arrow keys and watch the camera view move over the rows.',
      ],
      'python py/field.py',
      'A 3D field with a drone over it, and the camera view in the corner showing the rows going past.',
      'VERIFIED: a 60 degree camera at twenty metres sees a strip 23.1 metres wide, which is 12.0 millimetres per pixel at 1920 pixels across. At forty metres it is 46.2 metres wide and 24.1 millimetres per pixel: twice the coverage, half the detail. That trade is the whole flight-planning problem.',
    ),
    S(
      'Write convolution by hand and check it against PyTorch',
      'One function, one exact check. After this you know what the library is doing.',
      [
        'Open **tests/test_cassava.py**. Write a test that your convolution matches {{torch.nn.functional.conv2d}} to 1e-6 on a random input and kernel.',
        'Add a test for max pooling the same way.',
        'Run them. They fail.',
      ],
      'python -m pytest -q tests/test_cassava.py',
      'A red **ModuleNotFoundError** for src.conv.',
      'Watch the conventions: PyTorch convolution is actually cross-correlation (no kernel flip), and padding and stride change the output size. Those are where the mismatch will be.',
    ),
    S(
      'Write convolution and pooling',
      'Slow, explicit, and correct. You will not use it to train, but you will understand what you are using.',
      [
        'Open **src/conv.py**. Write 2D convolution with padding and stride, then max pooling.',
        'Make them pass the comparison tests.',
        'Time yours against PyTorch and record how much slower it is.',
      ],
      'python -m pytest -q tests/test_cassava.py',
      'Both matching PyTorch to 1e-6, with a recorded speed ratio.',
      'The speed ratio is usually a factor of hundreds or thousands. Write it down: it is why nobody trains with hand-written loops.',
    ),
    S(
      'Load the data and split it honestly',
      'The single most important step in the project, and the one most people get wrong.',
      [
        'Open **src/data.py**. Load the public cassava leaf dataset, record its licence and citation in your README.',
        'Split by field or capture session, never randomly by photo.',
        'Write a test that asserts no field identifier appears in both training and test.',
      ],
      'python -m pytest -q tests/test_cassava.py',
      'A passing leakage test, and class counts printed for each split.',
      'Random photo splits put near-duplicate photos of the same leaf on both sides. The score looks great and means nothing. The test is your protection.',
    ),
    S(
      'Train the model with the right baselines',
      'A number with no baseline is not a result.',
      [
        'Open **src/model.py** and **src/train.py**. Build a small CNN and train it with augmentation.',
        'Report the majority-class baseline first: what accuracy do you get by always guessing the commonest class?',
        'Then train a transfer-learning model with a pretrained backbone and report that too.',
      ],
      'python -m src.train',
      'UNVERIFIED: your numbers. The requirement is that the majority-class baseline appears next to every model score.',
      'On an unbalanced dataset the majority baseline can be surprisingly high. Reporting it is what makes your improvement meaningful.',
    ),
    S(
      'Report the metrics that matter',
      'Accuracy hides the failure that matters: missing the rare disease.',
      [
        'Open **src/metrics.py**. Report per-class precision and recall and a confusion matrix.',
        'Plot a calibration curve: predicted confidence against observed accuracy.',
        'Report expected calibration error.',
      ],
      'python -m src.metrics',
      'A confusion matrix, per-class recall, and a calibration curve.',
      'A model that is 90% confident and 60% right is dangerous in the field. Calibration is the metric that catches it.',
    ),
    S(
      'Audit where the model looks',
      'The step that turns a classifier into a credible result.',
      [
        'Open **src/gradcam.py**. Produce Grad-CAM heat maps for correct and incorrect predictions.',
        'Sample 50 images and record, by eye, how often the heat map is on the lesion rather than the background.',
        'Report that fraction, and show two examples where it was wrong.',
      ],
      'python -m src.gradcam',
      'A stated fraction of images where the model looked at the lesion, with examples of failures.',
      'This audit is manual and that is fine. Fifty images, honestly scored, is more informative than any automatic metric here.',
    ),
    S(
      'Test robustness and add an abstain option',
      'A field model meets conditions the lab never had.',
      [
        'Open **src/robust.py**. Test brightness shifts, blur, and rotation, reporting accuracy at each level.',
        'Feed in photos of a different crop entirely and see what the model says.',
        'Add an abstain rule based on confidence, and report accuracy and coverage with it enabled.',
      ],
      'python -m src.robust',
      'Accuracy curves against brightness and blur, and a model that abstains on out-of-distribution photos rather than guessing confidently.',
      'A model that confidently labels a maize leaf as a cassava disease is the failure mode to document. Show it.',
    ),
    S(
      'Put the model behind the drone camera',
      'A classifier that works on a chosen photo is not the same thing as one that works on a frame.',
      [
        'Feed the rendered camera frames through the trained model, plant by plant, as the drone flies.',
        'Add motion blur from the drone speed, hard shadows, and plants half hidden behind other plants.',
        'Report accuracy on the drone view next to accuracy on the clean dataset, as two separate numbers.',
      ],
      'python py/field.py --classify',
      'The field with every plant coloured live by the prediction as the drone passes over it, and the two accuracies on screen.',
      'The drop from clean photos to camera frames is the real finding here. Do not average the two away into one number.',
    ),
    S(
      'Spend the battery well',
      'Twelve minutes of flight and four hectares of field: this is a search problem, not just a classifier.',
      [
        'Open **py/search.py**. Give the drone a flight-energy budget and charge every metre flown against it.',
        'Compare a lawnmower sweep with a follow-the-detections strategy, measuring the fraction of diseased plants found per unit battery.',
        'Run both on ten random disease layouts, including one where the disease is clustered in a corner, and report the spread.',
      ],
      'python py/search.py --compare',
      'Two drone paths drawn over the same field, with the found-fraction climbing on a chart beside them.',
      'VERIFIED: twelve minutes at ten metres per second is 7.2 kilometres of flight, and a 200 by 200 metre field needs nine passes at 23.1 metres each, about 1.8 kilometres plus turns. So one battery can cover it; the question your result answers is whether a cleverer path finds the disease sooner.',
    ),
    S(
      'Write it up',
      'The audit, the field-wise split and the two accuracies are the content.',
      [
        'README: the convolution check, the leakage test, the majority and transfer baselines, per-class metrics, the calibration curve, the Grad-CAM audit fraction, the robustness curves, the drone-view accuracy, and the search comparison.',
        '**Limits**: one public dataset, one geography, photos taken under particular conditions, and no field validation.',
        'Add the confusion matrix, the calibration curve and example heat maps.',
      ],
      'make test',
      'A README whose headline is the Grad-CAM audit alongside per-class recall and the drone-view accuracy.',
      'Do not claim field readiness. The honest claim is a model that works on this dataset with a documented audit, which is already strong.',
    ),
  ],
  done: [
    'Hand-written convolution matches PyTorch to 1e-6.',
    'No field or session appears in both training and test, enforced by a test.',
    'The majority-class baseline is reported next to every model score.',
    'A calibration curve and per-class recall are reported.',
    'The Grad-CAM audit reports a measured fraction, with failure examples.',
    'Drone-view accuracy reported separately from clean-dataset accuracy.',
    'Two search strategies compared under a flight-energy budget, over several layouts.',
  ],
  stuck: [
    ['Validation accuracy is near perfect from epoch one', 'Leakage. Check your split by field, not by photo.'],
    ['The model predicts one class for everything', 'Class imbalance. Use class weights or resampling, and report the baseline.'],
    ['Grad-CAM maps are uniform', 'You are taking gradients at the wrong layer. Use the last convolutional layer.'],
    ['The drone view accuracy collapses', 'That is the expected result at first. Add blur and lighting to your augmentation and report both numbers before and after.'],
  ],
};

/* ====================================================== n5p5 AI Pilot */
const ROOT_T1 = `import numpy as np
from src.margins import closed_loop_poles, gain_margin_db

def test_routh_limit_on_the_textbook_case():
    # s^3 + 3 s^2 + 2 s + K is marginally stable at K = 6.
    p = closed_loop_poles(K=6.0)
    assert abs(max(p.real)) < 1e-9
    assert abs(abs(sorted(p, key=lambda z: z.imag)[-1].imag) - np.sqrt(2)) < 1e-9
    assert max(closed_loop_poles(K=4.0).real) < 0
    assert max(closed_loop_poles(K=8.0).real) > 0

def test_gain_margin_at_the_design_gain():
    # 6/2 = 3, which is 9.54 dB.
    assert abs(gain_margin_db(K=2.0) - 9.54) < 0.05
`;

export const PILOT_GUIDE: Guide = {
  slug: 'ai-pilot-landing',
  pip: ['numpy', 'gymnasium', 'stable-baselines3', 'ursina', 'pytest'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/rocket.py', 'the dynamics: variable mass, gimballed thrust'],
    ['src/burn.py', 'the suicide-burn calculation, done correctly'],
    ['src/pd.py', 'the PD controller baseline'],
    ['src/margins.py', 'closed-loop poles, the Routh limit, gain and phase margin'],
    ['src/lqr.py', 'the Riccati solution and the cost trade-off'],
    ['sim/compare.m', 'the Simulink model and the comparison against your Python'],
    ['src/env.py', 'the Gymnasium environment'],
    ['src/train.py', 'PPO training'],
    ['src/rewards.py', 'the reward-design study'],
    ['src/viewer.py', '3D landing viewer'],
    ['tests/test_pilot.py', 'the checks'],
  ],
  words: [
    ['Gain margin', 'how much you could multiply the gain by before the loop goes unstable'],
    ['Phase margin', 'how much extra delay the loop can take before it goes unstable'],
    ['LQR', 'gains chosen by minimising a cost in state error and control effort, rather than by hand'],
    ['Suicide burn', 'waiting until the last possible moment to fire, which uses the least fuel'],
    ['Thrust-to-weight', 'thrust divided by weight; above 1 means the rocket can lift itself'],
    ['PD control', 'a controller using the error and its rate of change; the classical baseline'],
    ['Reward shaping', 'adjusting the reward so the agent learns what you actually wanted'],
    ['Degenerate policy', 'a policy that scores well by exploiting your reward rather than solving the task'],
  ],
  steps: [
    S(
      'Put the booster and the pad on the screen',
      'The thing you are going to land, falling, before you try to control it.',
      [
        'Open **src/viewer.py**. Draw the landing pad, a horizon, and the booster as a tall cylinder with a thrust plume under it.',
        'Drop it from a thousand metres with no control at all and watch it hit the pad, with altitude and speed on screen.',
        'Draw the speed as a number large enough to read while it falls, because that number is the whole problem.',
      ],
      'python -m src.viewer',
      'A booster falling in 3D onto the pad and hitting it hard, with the impact speed on screen.',
      'VERIFIED: a free fall of 1,000 m under gravity alone arrives at about 140 m/s. That is the number the next step is about.',
    ),
    S(
      'Do the burn calculation properly, on paper',
      'There is a well-known trap here, and the old version of this project fell into it. Do the algebra before any code.',
      [
        'A rocket is dropped from 1,000 m with thrust-to-weight 3, so net deceleration under full thrust is about 2g.',
        'Find the height h where the fall speed equals the stopping speed: g(1000 - h) = 2 g h.',
        'Write down h and the speed at that point.',
      ],
      null,
      'VERIFIED: h is about 333 m, and the speed there is about 114 m/s. The often-quoted 500 m is the answer for a rocket already moving at 140 m/s, which is the speed at the ground after a full 1,000 m fall, not at 500 m.',
      'If you use 500 m for a 1,000 m drop, the rocket stops at about 250 m altitude and hovers or climbs. That is the trap.',
    ),
    S(
      'Write the dynamics and validate them',
      'Variable mass and thrust, checked against the case you can solve exactly.',
      [
        'Open **tests/test_pilot.py**. Write a test that with constant thrust and no gimbal, the simulated touchdown speed matches the analytic result to 1e-6.',
        'Open **src/rocket.py**. Implement 2D dynamics: gravity, thrust along the body axis, gimbal angle, and mass decreasing with fuel burn.',
        'Run the test.',
      ],
      'python -m pytest -q tests/test_pilot.py',
      'Touchdown speed matching the analytic value to 1e-6.',
      'With mass changing, the analytic solution needs the rocket equation. Keep a constant-mass case as well, since it is simpler to check.',
    ),
    S(
      'Verify the burn height by simulation',
      'Your paper answer and your simulator must agree before an agent is allowed near either.',
      [
        'Open **src/burn.py**. Implement the burn-height calculation as a function of drop height and thrust-to-weight.',
        'Simulate: fall, ignite at that height, and confirm the rocket arrives at the ground with near-zero speed.',
        'Add a test that the landing speed is under 2 m/s for the computed height, and above it for the 500 m value.',
      ],
      'python -m pytest -q tests/test_pilot.py',
      'A soft landing from the computed height, and a demonstrably worse outcome from 500 m.',
      'Keep the failing 500 m case as a test. It documents the trap and stops anyone reintroducing it.',
    ),
    S(
      'Build and tune the PD baseline',
      'A classical controller you tuned yourself is the only honest thing to compare an agent against.',
      [
        'Open **src/pd.py**. Control vertical speed with a proportional and derivative term on altitude error, and attitude with a second PD loop on the gimbal.',
        'Tune the gains by a coarse grid search over 200 seeded scenarios.',
        'Report success rate, mean fuel used, and mean touchdown speed.',
      ],
      'python -m src.pd',
      'UNVERIFIED: your numbers. The requirement is a tuned baseline with a reported success rate over seeded scenarios.',
      'Do not under-tune the baseline to make the agent look good. A weak baseline is the most common dishonesty in reinforcement learning write-ups.',
    ),
    S(
      'Find the gain that kills it',
      'Your PD gains work. The question an engineer is asked next is how far from working they are, and the answer is a number.',
      [
        'Linearise the vertical channel about the hover and write the closed-loop characteristic polynomial by hand.',
        'Apply the Routh criterion on paper to get the gain at which the loop goes unstable, then confirm it by finding the closed-loop poles numerically as you sweep the gain.',
        'Compute the gain margin and the phase margin at your design gain, and state both in your README.',
      ],
      'python -m src.margins',
      'The closed-loop poles walking across the imaginary axis as the gain rises, with the crossing marked.',
      'VERIFIED on the textbook case s³ + 3s² + 2s + K: Routh gives instability above K = 6, with the poles at exactly -3 and ±j√2, so the oscillation at the limit is 1.4142 rad/s. At a design gain of K = 2 the gain margin is 6/2 = 3, which is 9.54 dB, and the phase margin is 32.61 degrees at a crossover of 0.7494 rad/s. Reproduce those on this polynomial before you trust your own.',
      ROOT_T1,
    ),
    S(
      'Let the maths choose the gains',
      'Hand tuning does not scale past two or three gains. LQR picks them for you, and tells you what you are trading.',
      [
        'Write the linearised system as ẋ = Ax + Bu, choose a state-cost matrix Q and a control cost R, and solve the Riccati equation with scipy.linalg.solve_continuous_are.',
        'Check the result: the closed-loop poles of A − BK must all have negative real parts, and raising R must visibly move them towards the imaginary axis.',
        'Fly the LQR controller and your hand-tuned PD on the same hundred descents, and compare fuel used and touchdown speed.',
      ],
      'python -m src.lqr',
      'The booster landing under LQR next to the PD run, with both fuel figures on screen.',
      'R is the price of control. Make it large and the controller becomes polite and uses less thrust; make it small and it slams the engine around to hold the trajectory. Report the curve, not one point.',
    ),
    S(
      'Build the same loop in Simulink, and make the two agree',
      'Industry builds control loops as block diagrams. Building yours twice is how you prove both are right, and it is the tool a simulation job advertisement names.',
      [
        'Rebuild the linearised plant and your PD controller as a Simulink model: plant, feedback, controller, step input.',
        'Run the same step input through your Python model and the Simulink model and overlay the two responses.',
        'Require them to agree to 1e-3 and investigate any difference until you can explain it, usually the solver or the actuator model.',
      ],
      'matlab -batch "run(\'sim/compare.m\')"',
      'Two step responses lying on top of each other, one from your code and one from Simulink.',
      'On cost: check whether your university has a campus licence first, since many give students the full suite free. Otherwise the Student Suite is about 119 US dollars a year, and MATLAB Online gives 20 free hours a month, which is enough to build and run this model.',
    ),
    S(
      'Wrap it as a Gymnasium environment',
      'A clean interface, a documented observation and action space, and an honest reward.',
      [
        'Open **src/env.py**. Implement reset and step, with observation (position, velocity, angle, angular rate, fuel) and action (throttle, gimbal).',
        'Write the reward down in the README before training anything.',
        'Add termination conditions: landed, crashed, out of fuel, out of bounds.',
      ],
      'python -m src.env',
      'An environment that passes the Gymnasium API check.',
      'Normalise your observations. An agent seeing altitude in metres and angle in radians will effectively ignore the angle.',
    ),
    S(
      'Train with PPO and compare fairly',
      'Same scenarios, same seeds, same metrics as the baseline.',
      [
        'Open **src/train.py**. Train with PPO from Stable-Baselines3, logging learning curves.',
        'Evaluate on the same 200 seeded scenarios the PD controller used.',
        'Report success rate, fuel and touchdown speed for both, side by side.',
      ],
      'python -m src.train',
      'A side-by-side comparison on identical scenarios.',
      'Report the training cost too: how many environment steps the agent needed. The PD controller needed none, and that is part of the comparison.',
    ),
    S(
      'Run the reward-design study',
      'The real lesson of applied reinforcement learning, and the most interesting part of the write-up.',
      [
        'Open **src/rewards.py**. Define at least three rewards: terminal only, shaped by altitude and speed, and one with a fuel penalty.',
        'Train on each and describe the resulting behaviour honestly, including the degenerate ones (hovering forever, crashing gently, burning all fuel immediately).',
        'Report which reward produced the behaviour you actually wanted.',
      ],
      'python -m src.rewards',
      'Three trained policies with distinctly different behaviours, including at least one degenerate one.',
      'The degenerate policies are the valuable finding. Describe exactly how each one exploited the reward you wrote.',
    ),
    S(
      'Test on unseen conditions, build the 3D view and write it up',
      'Generalisation is the claim, so it has to be tested on conditions absent from training.',
      [
        'Add wind and mass variation never seen in training, and evaluate both controllers.',
        'Open **src/viewer.py**. Build a 3D landing view in Ursina with the thrust vector, gimbal angle and fuel gauge.',
        'README: the burn-height derivation with the 333 m result, the analytic validation, the tuned PD baseline, the PPO comparison, the reward study, and the unseen-conditions results.',
        '**Limits**: simplified aerodynamics, no sensor noise or delay, a flat pad, and 2D dynamics if you stayed 2D.',
      ],
      'python -m src.viewer',
      'A 3D landing animation and a README whose headline is the comparison on unseen conditions.',
      'If the PD controller degrades more gracefully than the agent, say so. That is a real and common finding.',
    ),
  ],
  done: [
    'The Routh stability limit derived on paper and confirmed numerically.',
    'Gain margin and phase margin reported at the design gain.',
    'LQR gains from the Riccati equation, with the closed-loop poles checked stable.',
    'LQR and the hand-tuned PD compared on fuel and touchdown speed over the same runs.',
    'The Simulink model agreeing with the Python model to 1e-3 on the same step input.',
    'The burn height for a 1,000 m drop is derived as about 333 m, not 500 m, and verified by simulation.',
    'Constant-thrust touchdown speed matches the analytic value to 1e-6.',
    'The PD baseline is tuned and reported over 200 seeded scenarios.',
    'PPO is compared against PD on identical scenarios, with training cost reported.',
    'At least three rewards are studied, with degenerate behaviours described.',
  ],
  stuck: [
    ['solve_continuous_are refuses', 'Your pair (A, B) is probably not controllable, or Q is not positive semi-definite. Print the controllability matrix rank first.'],
    ['Simulink and Python disagree slightly', 'Usually the solver. Fix Simulink to a fixed-step solver with your Python step size before you look for anything cleverer.'],
    ['The rocket always hovers', 'Your reward pays for staying alive. Add a time or fuel penalty, and describe what changed.'],
    ['Training does not improve at all', 'Observations are unnormalised, or the episode ends too early for any reward signal to appear.'],
    ['The agent beats PD only on training scenarios', 'That is overfitting to the scenario distribution. Report it; it is a finding.'],
  ],
};

/* ====================================================== n5p6 Flood Rescue Drones */
export const FLOOD_GUIDE: Guide = {
  slug: 'flood-rescue-drones',
  pip: ['numpy', 'scipy', 'pyvista', 'pytest'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/flood.py', 'the flood over real terrain'],
    ['src/detect.py', 'detection probability against altitude'],
    ['src/classical.py', 'greedy and lawnmower baselines'],
    ['src/evolve.py', 'neuroevolution of a drone team'],
    ['src/exam.py', 'held-out scenarios and unseen terrain'],
    ['src/viewer.py', '3D flood and search animation'],
    ['tests/test_flood.py', 'the checks'],
  ],
  words: [
    ['Search theory', 'the mathematics of allocating limited search effort to maximise the chance of finding something'],
    ['Detection probability', 'the chance of spotting a target in one pass; it depends on altitude and conditions'],
    ['Neuroevolution', 'evolving the weights of a neural controller instead of using gradients'],
    ['Held-out scenario', 'a scenario used neither for fitness nor for choosing the champion'],
    ['Credit assignment', 'deciding which team member deserves the reward when the team succeeds'],
  ],
  steps: [
    S(
      'Put the valley and the water on the screen',
      'Real terrain with water rising on it, which is the thing the drones will have to search.',
      [
        'Open **src/viewer.py**. Load a real digital elevation model for a river valley and draw it as a 3D surface.',
        'Raise a water level through it and watch which areas go under first, with the flooded fraction printed as it rises.',
        'Scatter a few dozen survivors on the terrain and mark the ones who are now cut off by water.',
      ],
      'python -m src.viewer',
      'A 3D valley with water rising through it, and the cut-off survivors highlighted.',
      'UNVERIFIED: your water levels. Use the terrain itself to choose them, and report the flooded fraction at each level rather than a depth in metres.',
    ),
    S(
      'Write the sanity checks first',
      'Two checks that confirm your scoring harness is not the thing limiting every method.',
      [
        'Open **tests/test_flood.py**. Write a test that with detection probability 1 and unlimited battery, every method finds all survivors.',
        'Write a second test that with detection probability 0, no method finds any.',
        'Run them. They fail.',
      ],
      'python -m pytest -q tests/test_flood.py',
      'A red **ModuleNotFoundError** for src.flood.',
      'If the perfect-detection test ever fails later, your harness is broken, not your search strategy. That distinction will save you hours.',
    ),
    S(
      'Build the flood',
      'Reuse your Stage 4 solver, or a simpler rising-water model, over real terrain.',
      [
        'Open **src/flood.py**. Either couple your shallow-water solver or use a simpler bathtub model with a rising level.',
        'Identify dry-land islands over time: cells above the water that are surrounded by water.',
        'Place survivors on those islands with a rule based on terrain, and keep the generator separate so it can be held out.',
      ],
      'python -m src.flood',
      'A flood over real terrain with shrinking dry islands and survivors on them.',
      'If you use the bathtub model, say so. It ignores flow and arrives everywhere at once, which changes the search problem.',
    ),
    S(
      'Model detection honestly',
      'The trade-off that makes the problem interesting: fly low and see well, fly high and see more.',
      [
        'Open **src/detect.py**. Detection probability per pass falls with altitude; the footprint area grows with altitude.',
        'Write a test that the expected number of detections per unit time has a maximum at some intermediate altitude.',
        'Report that optimal altitude for your parameters.',
      ],
      'python -m pytest -q tests/test_flood.py',
      'A detection model with an interior optimum, and the optimal altitude reported.',
      'If your optimum is at the lowest or highest altitude, your parameters have removed the trade-off and the project loses its point.',
    ),
    S(
      'Build the classical baselines',
      'Two strategies from the literature, so the evolved team has something real to beat.',
      [
        'Open **src/classical.py**. Lawnmower: systematic sweeps at a fixed altitude.',
        'Greedy: always fly to the highest-probability unsearched cell.',
        'Score both over 100 scenarios with a fixed time limit.',
      ],
      'python -m src.classical',
      'UNVERIFIED: your numbers. The requirement is both baselines scored on the same scenarios.',
      'Greedy with a well-calibrated probability map is a strong baseline. Do not weaken it.',
    ),
    S(
      'Evolve the drone team',
      'A neural controller per drone, evolved rather than trained by gradients.',
      [
        'Open **src/evolve.py**. Give each drone a small network: inputs are local water state, altitude, battery and teammate positions; outputs are heading and altitude change.',
        'Evolve a population with elitism and Gaussian mutation, with fitness as survivors found within the time limit, averaged over several scenarios per generation.',
        'Plot the fitness curve across generations.',
      ],
      'python -m src.evolve',
      'A fitness curve that rises, and a team that visibly spreads out rather than following each other.',
      'Evaluate each candidate on several scenarios per generation, or evolution will exploit one lucky flood and generalise to nothing.',
    ),
    S(
      'Select and test honestly',
      'Three separate sets: fitness, selection, and the final test. Mixing them is the usual way these results become meaningless.',
      [
        'Open **src/exam.py**. Choose the champion on held-out scenarios never used in fitness evaluation.',
        'Then test that champion on a different terrain and a different survivor distribution, used nowhere before.',
        'Report survivors found against time for the champion and both baselines, with confidence intervals.',
      ],
      'python -m src.exam',
      'A final comparison on unseen terrain with confidence intervals.',
      'Write down which scenarios belonged to which set. If you cannot reconstruct that split, the result cannot be defended.',
    ),
    S(
      'Analyse what the team learned',
      'The interesting part: not that it won, but what it does differently.',
      [
        'Measure the team\'s spread over time, its altitude profile, and its revisit rate, and compare with the baselines.',
        'Describe the strategy in words, based on those measurements rather than on impressions.',
        'Note anything it does that you would not have programmed.',
      ],
      'python -m src.exam',
      'Three measured behavioural differences, described in words and backed by numbers.',
      'Evolved controllers often find something unexpected, such as abandoning low-probability areas entirely. Measure it rather than guessing.',
    ),
    S(
      'Build the 3D view and write it up',
      'Drones searching a rising flood is the image; the survivors-against-time curve is the result.',
      [
        'Open **src/viewer.py**. Render terrain and water in 3D with PyVista, with drones and found survivors marked.',
        'Animate the search with a clock and a running count.',
        'README: the harness checks, the detection optimum, both baselines, the evolution curve, the three-way split, the final unseen-terrain comparison, and the behavioural analysis.',
        '**Limits**: simplified flood model, no communication limits, perfect teammate position knowledge, and synthetic survivor placement.',
      ],
      'python -m src.viewer',
      'A 3D flood search animation and a README whose headline is the unseen-terrain comparison.',
      'The survivor placement rule is the weakest assumption. Say how it was generated and that it was held out from training.',
    ),
  ],
  done: [
    'With perfect detection every method finds all survivors (the harness is sound).',
    'The detection model has an interior optimal altitude, which is reported.',
    'Both classical baselines are scored on identical scenarios.',
    'The champion is selected on held-out scenarios and tested on unseen terrain.',
    'Three behavioural differences are measured, not asserted.',
  ],
  stuck: [
    ['Evolution plateaus immediately', 'Fitness is too sparse. Give partial credit for coverage, not only for finding survivors.'],
    ['All drones fly to the same place', 'No incentive to spread. Add teammate positions to the inputs or a penalty for overlap.'],
    ['The champion fails on new terrain', 'Overfitting. Increase the number of scenarios per generation and report the gap.'],
  ],
};

/* ====================================================== n5p7 Herds and Grassland */
const HERD_T1 = `import numpy as np
from src.grass import logistic_series, analytic_logistic

def test_regrowth_matches_the_analytic_solution():
    # No grazing: the field must follow the closed-form logistic curve.
    r, K, n0, weeks = 0.3, 1.0, 0.05, 40
    sim = logistic_series(r=r, K=K, n0=n0, weeks=weeks, grazing=0.0)
    exact = analytic_logistic(r=r, K=K, n0=n0, weeks=weeks)
    assert np.max(np.abs(sim - exact)) < 1e-6

def test_time_to_half_capacity():
    # Verified: ln(19)/0.3 = 9.8148 weeks from 5% of capacity.
    sim = logistic_series(r=0.3, K=1.0, n0=0.05, weeks=40, grazing=0.0)
    week = float(np.argmax(sim >= 0.5))
    assert abs(week - 9.81) < 0.6
`;

const HERD_T2 = `from src.splits import temporal_split, feature_table

def test_normalisation_uses_training_years_only():
    tr, va, te = temporal_split(years=range(1990, 2021))
    stats = feature_table(tr).normalisation
    assert stats.source_years == set(tr)          # nothing from va or te

def test_no_future_leaks_through_a_lag():
    tr, _, te = temporal_split(years=range(1990, 2021))
    tab = feature_table(tr)
    assert tab.max_timestamp < min(te_year_start(te))
`;

export const HERD_GUIDE: Guide = {
  slug: 'herds-and-grassland',
  pip: ['numpy', 'xarray', 'torch', 'pyvista', 'pytest'],
  files: [
    ['src/grass.py', 'logistic regrowth, soil moisture, and the analytic check'],
    ['src/herd.py', 'animals that move, eat, and leave residual leaf behind'],
    ['src/pipeline.py', 'real rainfall and an ENSO index, with gaps handled'],
    ['src/splits.py', 'strictly temporal splits and the leakage check'],
    ['src/models.py', 'persistence, lagged regression, and a small network'],
    ['src/trend.py', 'trend significance with autocorrelation'],
    ['src/commons.py', 'several herders, evolving strategies, one piece of land'],
    ['py/view.py', 'the 3D landscape greening and browning as the seasons run'],
    ['tests/', 'the physics checks and the leakage checks'],
  ],
  words: [
    ['Carrying capacity', 'the most grass a patch can hold; growth slows as you approach it'],
    ['Residual leaf', 'what is left after grazing, and what next season regrows from'],
    ['Persistence forecast', 'predicting that next season looks like this one; the baseline to beat'],
    ['Leakage', 'letting information from the test years reach training, usually through normalisation'],
    ['Tragedy of the commons', 'where each user acting sensibly for themselves destroys the shared resource'],
  ],
  steps: [
    S(
      'Put the rangeland on the screen',
      'The land first, with the grass you are about to model drawn as colour on it.',
      [
        'Open **py/view.py**. Draw a 3D landscape, a few kilometres across, with gentle relief and a grass level stored per cell.',
        'Colour each cell from brown to green by its grass level, and put a small herd of cattle on it as dots.',
        'Step time forward by hand and check the colours change as you expect before any real dynamics exist.',
      ],
      'python py/view.py',
      'A 3D landscape coloured by grass, with a herd standing on it.',
      'UNVERIFIED: your cell size. A hundred metre cell is a reasonable start; record it, because carrying capacity per cell depends on it entirely.',
    ),
    S(
      'Grow the grass, and prove it is right',
      'An ecological model with no analytic check is a picture, not a model.',
      [
        'Open **src/grass.py**. Implement logistic regrowth: fast when the grass is sparse, slowing as it nears carrying capacity.',
        'With grazing switched off, compare your stepped simulation against the closed-form logistic solution.',
        'Plot both curves on the same axes and show the maximum difference.',
      ],
      'pytest tests/test_grass.py',
      'Your simulated regrowth curve lying on top of the analytic one, with the maximum difference printed.',
      'VERIFIED: starting from 5% of capacity with r = 0.3 per week, the grass reaches half capacity at ln(19)/0.3 = 9.81 weeks. If your simulation disagrees, your step is too large, not the formula.',
      HERD_T1,
    ),
    S(
      'Drive it with real rain',
      'Rain is the input the whole system follows, and it arrives weeks before the grass responds.',
      [
        'Open **src/pipeline.py**. Load real rainfall for your region from CHIRPS or NASA POWER, and record the licence and citation.',
        'Turn rainfall into soil moisture with a simple store that fills on rain and drains over time.',
        'Fit the lag between rain and growth, and confirm it independently by cross-correlating rainfall with observed greenness.',
      ],
      'python -m src.pipeline',
      'The landscape greening a few weeks after each rainy spell, with the fitted lag printed on screen.',
      'Report the lag with its uncertainty. A lag fitted to one season and quoted as fact is one of the easiest mistakes to make here.',
    ),
    S(
      'Let the herd eat',
      'This is where the project stops being a weather model and starts being a decision.',
      [
        'Open **src/herd.py**. Animals move towards better grass, eat a fixed amount per day, and leave residual leaf behind.',
        'Make regrowth depend on what is left: graze to the ground and the cell recovers far more slowly.',
        'Drive the herd yourself across the landscape for two seasons and watch the track you leave behind you.',
      ],
      'python py/view.py --graze',
      'A brown trail behind your herd, with some cells recovering and the over-grazed ones staying bare.',
      'The recovery penalty for low residual leaf is the mechanism of rangeland degradation. Cite the study you take your threshold from.',
    ),
    S(
      'Side lab: is the trend real?',
      'A short detour covering trend significance testing, which the old curriculum taught as its own project.',
      [
        'Open **src/trend.py**. Fit a linear trend to regional rainfall over the full record.',
        'Test its significance with a method that accounts for autocorrelation, by Mann-Kendall with a correction or a block bootstrap.',
        'Report the trend, its confidence interval, and whether it is distinguishable from zero.',
      ],
      'python -m src.trend',
      'A trend line over the rainfall record with its confidence band drawn around it.',
      'Ordinary least squares p-values are far too optimistic for autocorrelated climate series. Using a corrected method is the point of this lab.',
    ),
    S(
      'Split the years strictly by time',
      'Train on early years, test on later years, and never the reverse.',
      [
        'Open **src/splits.py**. Split by year: early years to train, middle to validate, late to test.',
        'Compute every normalisation statistic from the training years only.',
        'Write the two leakage tests and run them until they pass.',
      ],
      'pytest tests/test_splits.py',
      'Both leakage tests passing, with the split years printed.',
      'Lagged features are the sneaky case: a feature at time t that quietly uses data from t plus one leaks the future. The second test is what catches it.',
      HERD_T2,
    ),
    S(
      'Forecast next season, against the baseline',
      'Persistence first, because it is what a herder already does by instinct.',
      [
        'Open **src/models.py**. Implement persistence: next season looks like this one.',
        'Implement lagged regression from rainfall, soil moisture and an ENSO index, then a small network with the same inputs.',
        'Forecast grass at one, two and three months for all three methods.',
      ],
      'python -m src.models',
      'Three forecast surfaces drawn over the landscape beside what actually happened.',
      'Build persistence first and build it properly. Left until last, it tends to get built weak.',
    ),
    S(
      'Score the skill honestly',
      'Skill is relative to a baseline and needs an interval, or it is just a number.',
      [
        'Report mean absolute error and skill relative to persistence for every method and horizon.',
        'Bootstrap over test years for confidence intervals, and state how many test years you have.',
        'Plot skill against horizon, with the interval shaded.',
      ],
      'python -m src.scores',
      'UNVERIFIED: your numbers. What is required is a skill-against-horizon plot with intervals, and persistence drawn on it.',
      'Expect skill to fall off sharply with horizon. No skill at three months is a normal and reportable result, not a failure.',
    ),
    S(
      'Now put four other herders on the same land',
      'The part that makes this a hard problem rather than an ecology exercise.',
      [
        'Open **src/commons.py**. Give five herders their own herds on one landscape, each with a strategy: where to move and how hard to graze.',
        'Evolve the strategies by selecting on each herders own cattle, and watch what happens to the land.',
        'Then impose a cooperative rule, a rest rotation or a stocking limit, and report both the land condition and each herders outcome.',
      ],
      'python -m src.commons --watch',
      'Five herds on one landscape, the grass thinning everywhere, then recovering once the rule is imposed.',
      'Report the individual cost of cooperating. A rule that is good for the land and bad for every single herder explains why rangelands degrade in the real world.',
    ),
    S(
      'Write it up, with what it cannot say',
      'A model of grass and herds, not a policy for anyone.',
      [
        'README: the analytic growth check, the fitted lag with its uncertainty, the leakage tests, the skill plot against persistence, and the commons result.',
        '**Limits**: one landscape, grass as a single number per cell, no species composition, no soil loss, no markets, no conflict, and herders modelled as simple strategies rather than people.',
        'Name the published rangeland studies your parameters came from, and say which numbers you had to guess.',
      ],
      'make test',
      'A README whose headline is the skill plot with persistence on it, next to the commons figure.',
      'Real pastoral decisions involve land rights, markets and politics that are nowhere in this model. Say so plainly.',
    ),
  ],
  done: [
    'Ungrazed regrowth matches the analytic logistic solution to 1e-6.',
    'The rainfall-to-growth lag is fitted, reported with uncertainty, and confirmed by cross-correlation.',
    'Regrowth depends on residual leaf, with the threshold cited.',
    'Normalisation uses training years only, enforced by a test.',
    'No test-period data enters any training input, including lags.',
    'Skill reported against persistence with bootstrapped intervals at every horizon.',
    'The common-resource outcome reported for both selfish and cooperative rules.',
  ],
  stuck: [
    ['The grass oscillates wildly', 'Your step is too large for the growth rate. Halve it until the oscillation goes, then report that step.'],
    ['The model beats persistence enormously', 'Leakage, almost certainly. Re-run the leakage tests and check how you built your lags.'],
    ['Rainfall and greenness will not align', 'Different calendars and grids. Resample and regrid explicitly instead of relying on automatic alignment.'],
    ['Every evolved strategy grazes to the ground', 'That is the expected result with no rule, and it is the finding. Add the cooperative rule and compare.'],
  ],
};

export const GUIDES_V3_STAGE5: Record<string, Guide> = {
  n5p1: GALAXY_GUIDE,
  n5p2: CROWD_GUIDE,
  n5p3: WALK_GUIDE,
  n5p4: BLIGHT_GUIDE,
  n5p5: PILOT_GUIDE,
  n5p6: FLOOD_GUIDE,
  n5p7: HERD_GUIDE,
};
