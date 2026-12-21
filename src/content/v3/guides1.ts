/**
 * Build guides for the new Stage 1 (Scientific Programming).
 * VERIFIED numbers were computed while writing this guide. UNVERIFIED ones still need a reference run.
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

/* ====================================================== n1p1 Space Debris Collision Warning */
const DEBRIS_T1 = `import numpy as np
from src.roots import bisect, newton

def test_bisection_finds_a_known_root():
    f = lambda x: x * x - 2.0
    r = bisect(f, 0.0, 2.0, tol=1e-12)
    assert abs(r - np.sqrt(2.0)) < 1e-10

def test_newton_finds_the_same_root_faster():
    f = lambda x: x * x - 2.0
    df = lambda x: 2.0 * x
    r, iters = newton(f, df, 1.0, tol=1e-12)
    assert abs(r - np.sqrt(2.0)) < 1e-12
    assert iters < 10

def test_bisection_refuses_a_bracket_with_no_sign_change():
    f = lambda x: x * x + 1.0
    try:
        bisect(f, 0.0, 2.0, tol=1e-9)
    except ValueError:
        return
    raise AssertionError("bisect should refuse a bracket with no sign change")
`;

const DEBRIS_T2 = `import numpy as np
from src.orbit import circular_speed, propagate

def test_circular_speed_at_400_km():
    # mu = 3.986004418e14, Earth radius 6.371e6 m.
    v = circular_speed(6.371e6 + 400e3)
    assert np.isclose(v, 7672.6, atol=1.0)

def test_a_circular_orbit_keeps_its_radius():
    r0 = np.array([6.771e6, 0.0, 0.0])
    v0 = np.array([0.0, circular_speed(6.771e6), 0.0])
    pos = propagate(r0, v0, t_end=5400.0, dt=1.0)
    radii = np.linalg.norm(pos, axis=1)
    assert np.max(np.abs(radii - 6.771e6)) < 1.0e3
`;

const DEBRIS_T3 = `import numpy as np
from src.screen import brute_force_pairs, grid_pairs, kdtree_pairs

def test_all_three_methods_agree():
    rng = np.random.default_rng(7)
    pts = rng.normal(0.0, 1.0e6, (2000, 3))
    radius = 5.0e4
    a = brute_force_pairs(pts, radius)
    b = grid_pairs(pts, radius)
    c = kdtree_pairs(pts, radius)
    assert a == b == c

def test_no_pairs_when_the_radius_is_tiny():
    rng = np.random.default_rng(1)
    pts = rng.normal(0.0, 1.0e6, (500, 3))
    assert brute_force_pairs(pts, 1.0e-6) == set()
`;

export const DEBRIS_GUIDE: Guide = {
  slug: 'space-debris-warning',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'ursina'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/roots.py', 'bisection and Newton, written by hand'],
    ['src/deriv.py', 'numerical derivatives and the step-size study (Go further: step size)'],
    ['src/orbit.py', 'one object: a class, then the whole catalogue as arrays'],
    ['src/screen.py', 'three ways to find close pairs, and the warning table'],
    ['src/approach.py', 'the exact time and distance of closest approach'],
    ['src/viewer.py', '3D Earth with the catalogue and live warnings'],
    ['src/main.py', 'run the viewer'],
    ['tests/test_debris.py', 'the checks'],
    ['figures/', 'the viewer screenshot, and the Go further plots'],
  ],
  words: [
    ['Conjunction', 'a predicted close approach between two orbiting objects'],
    ['Miss distance', 'how close they actually come at the closest moment'],
    ['Bracketing', 'knowing two points where a function has opposite signs, so a root is between them'],
    ['Vectorising', 'replacing a Python loop over objects with one operation on a whole array'],
    ['k-d tree', 'a tree that splits space so you only compare things that could be near each other'],
    ['Kessler syndrome', 'a cascade where collisions make debris that causes more collisions'],
  ],
  steps: [
    S(
      'Put the station and the catalogue on screen',
      'Before any maths, see the problem. Twenty thousand objects around a small planet is the picture that makes the rest of this project obvious.',
      [
        'Make the files above, then open **src/viewer.py**.',
        'Build an Ursina scene: a sphere for Earth, and 2,000 points scattered on orbits at plausible altitudes. Do not propagate them yet, just place them.',
        'Mark one of them as the station, in a different colour, and point the camera at it.',
        'Open **src/main.py** and run it.',
      ],
      'python -m src.main',
      'A 3D Earth wrapped in a shell of objects, with your station among them. Nothing moves yet, and that is already uncomfortable to look at.',
      'Draw them as points, not spheres. Twenty thousand meshes will stall the scene; twenty thousand points will not.',
    ),
    S(
      'Write the checks for root-finding',
      'Finding the closest approach means finding where the distance stops shrinking, which is a root. Build the tool on a problem whose answer you already know.',
      [
        'Open **tests/test_debris.py** and paste the code below. Run it. It fails.',
        'What the checks demand: bisection finds the square root of two, Newton finds it in under ten steps, and bisection refuses a bracket where the function never changes sign.',
        'Before coding: on paper, do two steps of bisection on x squared minus two, between 0 and 2. Write down both intervals.',
      ],
      'python -m pytest -q tests/test_debris.py',
      'A red **ImportError: cannot import name \'bisect\' from \'src.roots\'** (the file exists from step 1 but is still empty).',
      'Your two intervals should be [1, 2] then [1, 1.5]. Each step halves the interval, which is why bisection is slow but never fails on a valid bracket.',
      DEBRIS_T1,
    ),
    S(
      'Write bisection and Newton',
      'Two methods with opposite characters: one is slow and safe, one is fast and fragile. You will use both for the rest of your career.',
      [
        'Open **src/roots.py**. Write {{bisect(f, a, b, tol)}}: raise {{ValueError}} if f(a) and f(b) have the same sign, then halve until the interval is under tol.',
        'Write {{newton(f, df, x0, tol)}}: step {{x = x - f(x) / df(x)}} until the change is under tol. Return the root and the number of iterations. Cap the iterations and raise if it does not converge.',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_debris.py',
      '**3 passed**, with Newton converging in about 5 iterations.',
      'Newton doubles the number of correct digits each step, which is why 5 steps is enough from a decent start. Try starting it at 0 and watch it fail, so you know what failure looks like.',
    ),
    S(
      'Measure the best step size for a derivative',
      'There is a step size that is too big and a step size that is too small, and the gap between them is where real numerical work lives. You already use a central difference inside {{rate}} from step 7; this Go further step measures how small its step can safely be.',
      [
        'Open **src/deriv.py**. Write a forward difference and a central difference.',
        'For f(x) = sin(x) at x = 1, where the exact derivative is cos(1), compute the error for h from 1e-1 down to 1e-16.',
        'Plot both error curves on log-log axes, save to **figures/stepsize.png**, and record the best h for each.',
      ],
      'python -m src.deriv',
      'VERIFIED: the forward difference is best near h = 1e-8 (error about 3e-9); the central difference is best near h = 1e-5 (error about 1.1e-11). Both get worse below that, because of floating-point cancellation.',
      'The theory says the best h is about the square root of machine epsilon for the forward difference and the cube root for the central one. Your measured values should match that.',
    ),
    S(
      'Write one object, the slow way',
      'Start with the version that is clear and wrong-footed on speed. You need it as the reference the fast version must match.',
      [
        'Add the orbit checks below to the tests. Open **src/orbit.py**.',
        'Write {{circular_speed(r)}} = sqrt(mu / r), with {{MU = 3.986004418e14}}.',
        'Write a {{Debris}} class holding position and velocity, with a {{step(dt)}} method that applies gravity toward the origin. Use a **leapfrog** step (half kick, drift, half kick), as the lessons show: the test allows 1 km of drift over 5,400 s, and plain Euler drifts about 95 km.',
        'Write {{propagate(r0, v0, t_end, dt)}} that returns the path, using the class.',
      ],
      'python -m pytest -q tests/test_debris.py',
      'VERIFIED: **5 passed**. The circular speed at 400 km altitude is 7672.6 m/s and the period is 92.4 minutes.',
      'If your circular orbit drifts by kilometres, your integrator is the problem, not your physics. A simple symplectic (leapfrog) step keeps a circle round; plain Euler will spiral.',
      DEBRIS_T2,
    ),
    S(
      'Now do twenty thousand at once',
      'This is the step where Python stops being slow. Same physics, no loop over objects.',
      [
        'Add {{step_all(pos, vel, dt)}} that takes arrays of shape (N, 3) and advances every object in one operation.',
        'Generate a catalogue of 20,000 objects with a spread of altitudes and inclinations.',
        'Time one step of the loop version against one step of the array version, for N = 100, 1,000 and 20,000, and record the speedup.',
        'Assert in a test that both versions give the same positions to 1e-9 for 100 objects.',
      ],
      'python -m src.orbit',
      'UNVERIFIED on your machine: expect a speedup of roughly 50 to 200 times at N = 20,000. What must be true is that the results match the loop version.',
      'A speedup without an equality check is worthless. The test that both versions agree is the important half of this step.',
    ),
    S(
      'Find close pairs three ways',
      'The algorithmic heart of the project. The answer must be identical all three times; only the time taken may differ.',
      [
        'Add the screening checks below. Open **src/screen.py**.',
        'Write {{brute_force_pairs(points, radius)}}: every pair, returning a set of index pairs.',
        'Write {{grid_pairs(points, radius)}}: put points in cells of side equal to the radius, and only compare a cell with its 26 neighbours and itself.',
        'Write {{kdtree_pairs(points, radius)}} using {{scipy.spatial.cKDTree.query_pairs}}.',
        'Run the checks, which demand that all three return exactly the same set.',
      ],
      'python -m pytest -q tests/test_debris.py',
      '**8 passed** (with the test you added in step 5). All three methods agree exactly on a 2,000-point catalogue.',
      'The grid version is where the off-by-one bugs live. If you miss pairs, you are probably not checking all 27 neighbouring cells, including the diagonals.',
      DEBRIS_T3,
    ),
    S(
      'Time all three and make the table',
      'A performance claim is a measurement, not an opinion. You already have the three finders from step 6 and the stopwatch {{best_time}} from step 5; this Go further step puts numbers on how much faster the grid and the tree are.',
      [
        'Time all three methods for N = 1,000, 5,000, 20,000 and 50,000 (drop brute force when it gets too slow, and say so).',
        'Plot time against N on log-log axes and fit the slopes.',
        'Add the table and the fitted slopes to the README you started in step 8.',
      ],
      'python -m src.screen',
      'Numbers from your own machine. Expected: brute force scales with a slope near 2, the grid and tree near 1 to 1.2 (1.86, 1.04 and 1.07 on the checking machine).',
      'If brute force shows a slope of 1, your N is too small for the quadratic term to dominate yet. Push N higher.',
    ),
    S(
      'Find the exact moment of closest approach',
      'Now the root-finding you built in step 3 does the job it was built for.',
      [
        'Open **src/approach.py**. For a candidate pair, define the distance as a function of time.',
        'Bracket the minimum by sampling coarsely, then find where the rate of change of the distance (a central difference) changes sign with bisection, then refine with Newton.',
        'Return the miss distance, the time, and the relative speed at that moment.',
        'Test it on two coplanar circular orbits whose crossing geometry you can work out by hand, and require agreement to within 1 metre.',
      ],
      'python -m pytest -q tests/test_debris.py',
      '**10 passed**, with the hand-computed case agreeing to within 1 metre: about 20,000 m at 1999.1 s, 11.31 m/s.',
      'Use the squared distance for the search: it has its minimum in the same place and avoids a square root in the inner loop.',
    ),
    S(
      'Report a warning, with the energy',
      'A warning that says only "close" is useless. An operator needs the miss distance, the time, and what would happen.',
      [
        'Produce a warning table for the next seven days: the pairs, their miss distances, the times, and the relative speeds.',
        'For each, compute the collision energy if they did hit, and express it in grams of TNT.',
        'Start **README.md** with the 1 cm bolt case as the anchor, then the warning table.',
      ],
      'python -m src.screen',
      'VERIFIED: 174 candidates and 10 warnings in the week; the closest is object 5560, 1.211 km away at 5.14 h, 13.83 km/s, 93.4 g of TNT. The anchor: a 1 cm steel bolt has a mass of 4.08 g, and at 10 km/s it carries 204 kJ, which is about 49 g of TNT. That is why centimetre debris is tracked at all.',
      'Relative speed matters more than mass: doubling the speed quadruples the energy.',
    ),
    S(
      'Make the catalogue move, and write it up',
      'Twenty thousand objects around a small planet is the picture that makes the problem obvious. Now it moves, the close passes light up, and a short README says what you found.',
      [
        'In **src/main.py**, build the viewer from {{make_catalogue}}, so the dots have velocities as well as positions.',
        'Animate the propagation with {{step_all}}, and flash a red marker at every close pair as it happens.',
        'Show a counter of warnings in the current window.',
        'Write a short README above the warning table: the question, the headline warning, the checks that back it, the limits, and a screenshot.',
      ],
      'python -m src.main',
      'A 3D Earth surrounded by a shell of moving objects, with red flashes at close approaches and a live warning counter, and a README whose headline is the closest warning: object 5560, 1.211 km from the station in 5.14 h, at 13.83 km/s.',
      'Draw points, not spheres. Twenty thousand meshes will stall; twenty thousand points will not. In the README, state clearly that the catalogue is synthetic: a reader who assumes it is real data will draw wrong conclusions.',
    ),
    S(
      'Write the full report',
      'Your short README already has the headline. A full report puts every check and every Go further result in the place a reader expects it.',
      [
        'You already have a short README from step 9. Reorganise it into six sections: Question, Method, Verification, Results, Warnings and Limits.',
        'Verification: one sentence per test, ending with **10 passed**; the step-size study with its picture, if you did Go further: step size.',
        'Results: the speedup of the grid and the tree with the timing table, if you did Go further: timing study, backed by the equality test.',
      ],
      null,
      'A README in six sections, every claim backed by a test or a measurement.',
      'State clearly that the catalogue is synthetic. A reader who assumes it is real data will draw wrong conclusions.',
    ),
  ],
  done: [
    'Bisection and Newton both find sqrt(2) to the stated tolerance, and bisection refuses an invalid bracket.',
    'A leapfrog orbit keeps its radius to within about 4.35 m over 5,400 s, and the array version of the catalogue matches the loop version to 1e-9 m.',
    'All three screening methods return identical pair sets on a 2,000-object catalogue.',
    'The hand-computed closest approach is reproduced to within 1 metre.',
    'The seven-day warning table: 10 warnings, the closest object 5560 at 1.211 km in 5.14 h, at 13.83 km/s.',
    'A moving 3D catalogue with red flashes at close passes, a live counter, and a short README.',
    'Go further (optional): the measured best step size matches theory (about 1e-8 forward, 1e-5 central), and the timing table shows a near-quadratic slope for brute force and near-linear for the grid and tree.',
  ],
  stuck: [
    ['The grid finds fewer pairs than brute force', 'You are not checking all 27 neighbouring cells. Diagonal neighbours count.'],
    ['Newton diverges', 'Your starting point is near a place where the derivative is tiny. Bracket first with bisection, then refine.'],
    ['The orbit spirals into Earth', 'Plain Euler loses energy. Use leapfrog, or a much smaller step, and check the radius drift in a test.'],
  ],
};

/* ====================================================== n1p2 Locust Swarm Forecaster */
const LOCUST_T1 = `import numpy as np
from src.rules import separation, alignment, cohesion

def test_separation_pushes_apart():
    me = np.array([0.0, 0.0, 0.0])
    others = np.array([[1.0, 0.0, 0.0]])
    v = separation(me, others, radius=2.0)
    assert v[0] < 0.0  # pushed away from the neighbour

def test_alignment_matches_the_neighbour_heading():
    vel_others = np.array([[0.0, 2.0, 0.0]])
    v = alignment(np.zeros(3), vel_others)
    assert np.isclose(v[1], 2.0) and np.isclose(v[0], 0.0)

def test_cohesion_pulls_toward_the_centre():
    me = np.array([0.0, 0.0, 0.0])
    others = np.array([[4.0, 0.0, 0.0], [6.0, 0.0, 0.0]])
    v = cohesion(me, others)
    assert v[0] > 0.0  # pulled toward x = 5

def test_no_neighbours_means_no_steering():
    empty = np.zeros((0, 3))
    assert np.allclose(separation(np.zeros(3), empty, radius=2.0), 0.0)
    assert np.allclose(cohesion(np.zeros(3), empty), 0.0)
`;

const LOCUST_T2 = `import numpy as np
from src.agents import step_agents
from src.fast import step_fast

def test_the_two_implementations_agree():
    rng = np.random.default_rng(3)
    pos = rng.normal(0.0, 10.0, (200, 3))
    vel = rng.normal(0.0, 1.0, (200, 3))
    p1, v1 = pos.copy(), vel.copy()
    p2, v2 = pos.copy(), vel.copy()
    for _ in range(100):
        p1, v1 = step_agents(p1, v1, dt=0.1)
        p2, v2 = step_fast(p2, v2, dt=0.1)
    assert np.allclose(p1, p2, atol=1e-12)

def test_pure_wind_moves_the_centre_at_wind_speed():
    pos = np.zeros((50, 3))
    vel = np.zeros((50, 3))
    wind = np.array([3.0, 0.0, 0.0])
    p, _ = step_fast(pos, vel, dt=1.0, wind=wind, rules_off=True)
    assert np.allclose(p.mean(axis=0)[0], 3.0, atol=1e-12)
`;

export const LOCUST_GUIDE: Guide = {
  slug: 'locust-swarm-forecaster',
  pip: ['numpy', 'scipy', 'xarray', 'pytest', 'matplotlib', 'vispy', 'pyqt6'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/rules.py', 'the three flocking rules, one function each'],
    ['src/agents.py', 'the slow, clear version: a loop over locusts'],
    ['src/fast.py', 'the same model as arrays, with a neighbour grid'],
    ['src/wind.py', 'reading and interpolating real wind data'],
    ['src/breeding.py', 'rain to vegetation to a new generation'],
    ['src/forecast.py', 'forecasts at 7, 14 and 30 days, and the scorecard'],
    ['src/viewer.py', '3D swarm over terrain'],
    ['src/main.py', 'run the viewer'],
    ['tests/test_locust.py', 'the checks'],
    ['data/', 'wind and rainfall files'],
  ],
  words: [
    ['Flocking rules', 'separation, alignment and cohesion: the three local rules that make a swarm'],
    ['Emergence', 'large-scale behaviour that nobody programmed, arising from local rules'],
    ['Advection', 'being carried along by a flow, here the wind'],
    ['Diffusion', 'the random part of movement, which spreads a cloud out'],
    ['Baseline forecast', 'the simplest prediction you must beat before claiming skill, here pure wind drift'],
  ],
  steps: [
    S(
      'Put a swarm on screen',
      'The rules come next. First, something to look at: a cloud of insects over terrain, moving badly, so you can see what the rules are going to fix.',
      [
        'Make the files above, then open **src/viewer.py**.',
        'Build a scene: terrain from your elevation data, and 2,000 points drifting with a bit of random motion and nothing else.',
        'Run it and watch them disperse into nothing. That is a swarm with no rules.',
      ],
      'python -m src.main',
      'A cloud of points over 3D terrain, spreading out and thinning until there is nothing left. No swarm, just noise.',
      'Keep this version. When your rules are working you will want to put the two side by side.',
    ),
    S(
      'Write the checks for the three rules',
      'Each rule is a few lines, and each is easy to get backwards. Testing them one at a time is the only way to know which one is wrong later.',
      [
        'Open **tests/test_locust.py** and paste the code below. Run it. It fails.',
        'The rules: separation steers away from close neighbours, alignment matches their average heading, cohesion steers toward their average position.',
        'Note the fourth check: with no neighbours, every rule must return zero. This is the case that produces NaN if you divide by a count of zero.',
      ],
      'python -m pytest -q tests/test_locust.py',
      'A red **ModuleNotFoundError** for src.rules.',
      'Write the empty-neighbour case first. Dividing by zero neighbours is the bug that silently fills your swarm with NaN ten minutes later.',
      LOCUST_T1,
    ),
    S(
      'Write the rules and the slow version',
      'The loop version is the reference. It will be too slow to use and too clear to doubt.',
      [
        'Open **src/rules.py** and write the three functions, guarding the empty case.',
        'Open **src/agents.py**. Write {{step_agents(pos, vel, dt)}}: loop over every locust, find its neighbours by comparing with all others, sum the three rules with weights, update velocity then position.',
        'Cap the speed so the swarm cannot accelerate forever.',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_locust.py',
      '**4 passed**.',
      'Keep the weights in one dictionary at the top of the file. You will tune them, and hunting for magic numbers scattered through a loop is miserable.',
    ),
    S(
      'Write the fast version and prove it is the same model',
      'This is the single most important discipline in the project: the fast version must be the same model, not a similar one.',
      [
        'Add the code below to the tests. Open **src/fast.py**.',
        'Write {{step_fast(pos, vel, dt, wind=None, rules_off=False)}} using arrays: pairwise differences with broadcasting, or a cell grid for the neighbour search.',
        'Match the loop version exactly: the same weights, the same order of operations, the same speed cap.',
        'Run the test that requires the two to agree to 1e-12 after 100 steps.',
      ],
      'python -m pytest -q tests/test_locust.py',
      '**6 passed**. The two implementations agree to 1e-12 over 100 steps.',
      'If they drift apart slowly, you are almost certainly updating position before velocity in one version and after in the other.',
      LOCUST_T2,
    ),
    S(
      'Add the neighbour grid and measure the speedup',
      'Comparing every locust with every other is a quadratic wall. The grid is the same idea you used for debris.',
      [
        'Add a uniform grid with cells the size of the neighbour radius, and only search neighbouring cells.',
        'Assert that the grid version gives the same answer as the all-pairs version for 500 agents.',
        'Time all three (loop, all-pairs arrays, grid arrays) at N = 500, 5,000 and 50,000, and record the speedups.',
      ],
      'python -m src.fast',
      'UNVERIFIED on your machine: expect the grid to win decisively above a few thousand agents, while giving identical results.',
      'The grid only helps when the neighbour radius is much smaller than the swarm. Say in your README where the crossover was.',
    ),
    S(
      'Add real wind',
      'This is what turns a flocking toy into a forecast. The swarm goes where the air goes.',
      [
        'Open **src/wind.py**. Load a gridded wind series (NASA POWER or ERA5) for your region with xarray.',
        'Write an interpolator in space and time, and test it: at a grid point and a data time it must return the stored value exactly.',
        'Add the wind to each locust\'s velocity, and add a small random diffusion term.',
        'Run the test that says: with the rules off and a constant wind, the swarm centre moves exactly at wind speed.',
      ],
      'python -m pytest -q tests/test_locust.py',
      '**7 passed**, including the pure-advection check.',
      'The pure-advection test is your insurance. If the centre of mass does not move at exactly the wind speed, your wind is being applied with the wrong sign or scaled wrongly.',
    ),
    S(
      'Add breeding driven by rain',
      'A swarm is not a fixed number of insects. Rain makes vegetation, vegetation makes the next generation, and that is why forecasts follow the rains.',
      [
        'Open **src/breeding.py**. Take a rainfall series, turn it into a crude vegetation index with a lag of a few weeks, and cite the lag you chose.',
        'Define a per-generation multiplier that depends on vegetation at the swarm\'s location.',
        'Track swarm size over the season, and plot it with rainfall underneath.',
      ],
      'python -m src.breeding',
      'A swarm size curve that rises after the rains, with a lag.',
      'UNVERIFIED: the lag and the multiplier are choices, not measurements. Put them in the README as assumptions with the range you consider plausible.',
    ),
    S(
      'Forecast, and score it against a baseline',
      'The forecast is only a result if it beats the dumbest useful alternative.',
      [
        'Open **src/forecast.py**. Hold back a run as the truth, and forecast its position at 7, 14 and 30 days.',
        'Build the baseline: pure wind drift of the swarm centre, with no flocking and no breeding.',
        'Score both with a distance error, over at least 20 withheld runs, and report the mean and the spread.',
      ],
      'python -m src.forecast',
      'UNVERIFIED: the numbers are yours. The requirement is that the baseline score is reported next to the model score.',
      'If the model does not beat pure wind drift, say so. A negative result reported honestly is a stronger portfolio item than a vague positive one.',
    ),
    S(
      'Send the spray planes',
      'The forecast is only worth making if something is decided by it. You have three planes, a swarm that keeps moving, and a day of lead time.',
      [
        'Open **src/forecast.py**. A spray run covers a strip: any locust inside it at that moment dies.',
        'Give yourself three runs a day, each aimed at a position you choose today for a strike that happens tomorrow.',
        'Compare three policies on identical seeds: spray where the swarm is now, spray where pure wind drift says it will be, and spray where your full model says it will be.',
        'Report locusts killed and crop area saved, with confidence intervals over 100 seasons.',
      ],
      'python -m src.forecast',
      'UNVERIFIED: your numbers. What must hold is that all three policies see the same 100 seasons and that no difference is claimed unless the intervals separate.',
      'Spraying where the swarm is now is the honest baseline, and it is harder to beat than it sounds, because a forecast that is wrong by a day is worse than no forecast at all.',
    ),
    S(
      'Build the 3D swarm view',
      'A hundred thousand insects moving over real terrain is the picture people remember.',
      [
        'Open **src/viewer.py**. Use VisPy for points if you want 100,000 of them, or Ursina with fewer.',
        'Draw terrain underneath from your elevation data, and the swarm as a point cloud.',
        'Add wind arrows and the date on screen.',
      ],
      'python -m src.main',
      'A 3D swarm drifting over terrain with the date advancing.',
      'Colour the points by height or by speed. A uniform grey cloud hides the structure you worked to create.',
    ),
    S(
      'Watch a month go by, and write it up',
      'The finish: your swarm flies a whole month over the hills, ends where the wind says it should, and you write down how you know the model is right.',
      [
        'In **src/viewer.py**, stop the timer after 720 ticks (30 days) and print the swarm centre next to {{run_baseline}} for the same 720 hours.',
        'Save a screenshot of the finished month, and run all the tests.',
        'README: the question, the headline (where the swarm ended), the three checks (the rules, the 1e-12 agreement, pure advection), the scorecard of step 6 with its baseline, and the limits.',
        '**Limits**: flocking weights are not fitted to real swarms, the wind is synthetic unless you swapped in a real file, and the truth runs are synthetic.',
      ],
      'python -m src.main',
      'The date stops at 31 March 2026 00:00, the swarm still one cloud about 25 km across, its centre within a few km of the wind-drift baseline at about (1278.6, −1211.8) km. **7 passed**, and a README that names the baseline and reports the score against it.',
      'VERIFIED: pure wind drift from the origin for 720 h ends at (1278.6, −1211.8) km, 1,762 km from the start; reference runs of the full model with 1,000 locusts end 2 to 5 km from it. Real locust observation data is sparse and restricted, so be explicit that your validation is against synthetic truth. If you did any Go further steps, add their numbers under their own heading.',
    ),
  ],
  done: [
    'Each rule is tested in isolation, including the no-neighbour case.',
    'The array version matches the loop version to 1e-12 over 100 steps.',
    'With rules off and constant wind, the swarm centre moves exactly at wind speed: 262.5 km in the first day of the synthetic wind.',
    'Forecast skill at 7, 14 and 30 days is reported next to a pure-wind-drift baseline.',
    'A month in 3D: the swarm ends on 31 March within a few km of the wind-drift baseline, about 1,762 km from where it started.',
    'Go further (optional): a neighbour grid with a measured speedup, breeding driven by rain, and three spray planes aimed three ways.',
  ],
  stuck: [
    ['The swarm becomes NaN', 'A rule divided by zero neighbours. Guard the empty case in all three rules.'],
    ['The swarm explodes outward', 'Separation weight is too high relative to cohesion, or your speed cap is not applied.'],
    ['The two versions disagree slightly', 'Check the update order: velocity then position, in both.'],
  ],
};

/* ====================================================== n1p3 Ranger Patrol */
const RANGER_T1 = `import numpy as np
from src.detect import catch_chance, repeated_looks

def test_random_patrol_matches_k_over_n():
    # A poacher sitting in one of N cells; k patrols land on k random cells.
    assert np.isclose(catch_chance(k=4, n=100), 0.04, atol=1e-12)
    assert np.isclose(catch_chance(k=100, n=100), 1.0, atol=1e-12)

def test_repeated_looks_compound():
    # m independent looks, each with probability p of spotting.
    assert np.isclose(repeated_looks(p=0.3, m=1), 0.3, atol=1e-12)
    assert np.isclose(repeated_looks(p=0.3, m=3), 1 - 0.7 ** 3, atol=1e-12)
    assert np.isclose(repeated_looks(p=0.0, m=50), 0.0, atol=1e-12)

def test_simulation_agrees_with_the_formula():
    from src.patrol import simulate_fixed_poacher
    rate = simulate_fixed_poacher(k=4, n=100, trials=40_000, seed=1)
    # Binomial standard error at p = 0.04 over 40,000 trials is about 0.001.
    assert abs(rate - 0.04) < 0.004
`;

export const RANGER_GUIDE: Guide = {
  slug: 'ranger-patrol',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'ursina', 'rasterio'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/reserve.py', 'the terrain, the water holes and the animals'],
    ['src/detect.py', 'the chance of spotting someone, and what repeated looks do'],
    ['src/poacher.py', 'how they get in, where they go, how they leave'],
    ['src/patrol.py', 'rangers, their budget, and four ways of using it'],
    ['src/season.py', 'scoring 500 seasons on identical seeds'],
    ['src/adapt.py', 'poachers who learn the patrol pattern'],
    ['src/viewer.py', '3D reserve with both sides tracks'],
    ['src/main.py', 'watch a season'],
    ['tests/test_ranger.py', 'the checks'],
  ],
  words: [
    ['Detection probability', 'the chance of spotting someone you walk near; it is never 1'],
    ['Patrol budget', 'how many cells your rangers can actually cover in a day'],
    ['Hotspot patrol', 'going back to where you caught people before'],
    ['Adaptive opponent', 'a poacher who notices your pattern and goes somewhere else'],
    ['Identical seeds', 'giving every strategy the same seasons, so the comparison means something'],
  ],
  steps: [
    S(
      'Put the reserve on screen',
      'Before any probability, look at the ground. Where the hills and the water are decides everything that follows, for both sides.',
      [
        'Make the files above, then open **src/reserve.py** and load an elevation tile, or generate hills if you are offline.',
        'Open **src/viewer.py** and draw it in 3D: terrain, a fence line around it, a couple of water holes, and a scatter of animals near the water.',
        'Mark three or four plausible entry points on the fence.',
        'Open **src/main.py**, import the scene, and run it.',
      ],
      'python -m src.main',
      'A 3D reserve you can orbit: hills, water, animals clustered near the water, and gaps in the fence. Nobody is moving yet.',
      'Put the animals near water on purpose. The whole game is that both sides know where the animals are.',
    ),
    S(
      'Work out the two exact probabilities, then write them as tests',
      'This project is mostly probability wearing a safari hat. These two formulas are the ones every result rests on, and both are exact.',
      [
        'On paper: a poacher sits in one of N cells and you check k of them at random. What is the chance you find him? Write the formula down.',
        'On paper: you walk past someone m times and each time you have probability p of noticing. What is the chance you notice at least once? (Work out the chance you miss every time first.)',
        'Open **tests/test_ranger.py**, paste the code below, and run it.',
      ],
      'python -m pytest -q tests/test_ranger.py',
      'A red **ModuleNotFoundError** for src.detect, and two formulas on paper.',
      'VERIFIED: the answers are k/N and 1 − (1−p)^m. With p = 0.3 and three looks that is 0.657, which is a lot more than 0.3 and a lot less than 0.9. Compounding is not adding.',
      RANGER_T1,
    ),
    S(
      'Write the detection model and check it by simulation',
      'Two one-line functions, and then the thing that matters: your simulation has to agree with your algebra, or one of them is wrong.',
      [
        'Open **src/detect.py**. Write {{catch_chance(k, n)}} and {{repeated_looks(p, m)}}.',
        'Open **src/patrol.py**. Write {{simulate_fixed_poacher(k, n, trials, seed)}}: put a poacher in a random cell, check k random cells, count how often you find him.',
        'Run 40,000 trials and confirm it lands on k/N within its standard error.',
      ],
      'python -m pytest -q tests/test_ranger.py',
      '**3 passed**. Your simulated rate sits within about 0.004 of the exact 0.04.',
      'Report the standard error alongside the rate from now on. Every number in this project is a measured frequency, and a frequency without its error is not a result.',
    ),
    S(
      'Make detection depend on where you are',
      'A flat probability per cell is a fiction. Distance, cover and daylight all change it, and that is what makes placement matter.',
      [
        'Extend detection: it falls with distance, falls further in thick cover, and falls again at night.',
        'Make ranger travel speed depend on slope, reusing the walking-speed idea from the terrain.',
        'Draw the detection field in the 3D view as a translucent glow around each ranger.',
      ],
      'python -m src.main',
      'Rangers moving over terrain with a visible bubble of detection that shrinks in thick bush and at night.',
      'Check one thing before moving on: with the bubble set to cover the whole reserve, interception must be 100%. If it is not, your detection and your movement disagree about where things are.',
    ),
    S(
      'Send the poachers in',
      'Now there is someone to catch. Give them a goal and a sense of self-preservation and watch where they actually go.',
      [
        'Open **src/poacher.py**. They enter at one of the fence gaps, move toward the highest animal density, and leave the way they came.',
        'Make them prefer cover and avoid ridgelines, which costs them time but keeps them hidden.',
        'Run a season with rangers patrolling fixed routes and count what happens.',
      ],
      'python -m src.main',
      'Two sets of tracks crossing the reserve, the occasional interception, and a number of animals lost that is far too high.',
      'Watch a few seasons before you optimise anything. You will see the obvious failure yourself: the rangers walk the same ridge every day and the poachers simply use the other valley.',
    ),
    S(
      'Write four strategies and score them honestly',
      'The decision the project exists for, and the comparison is only worth anything if every strategy sees exactly the same seasons.',
      [
        'Open **src/patrol.py**. Write four: fixed routes, uniformly random, hotspot (return to past detections), and predictive (patrol where the animals and the entry points say they will go).',
        'Open **src/season.py**. Run 500 seasons with fixed seeds, and run every strategy on the same 500.',
        'Report interceptions and animals lost, each with a 95% confidence interval.',
      ],
      'python -m src.season',
      'UNVERIFIED: your numbers. What must hold is identical seeds across strategies, and no difference called real unless the intervals separate.',
      'Random patrol is a much stronger baseline than it looks, and if your clever strategy cannot beat it, that is the finding. Say so.',
    ),
    S(
      'Let the poachers learn',
      'This is the step that changes the answer, and it is the one that makes the project about an opponent rather than about weather.',
      [
        'Open **src/adapt.py**. Give the poachers a memory: they track where they were caught and avoid those places next season.',
        'Re-run all four strategies against adaptive poachers.',
        'Report how each strategy degrades. The one that was best against a passive opponent will probably not be best now.',
      ],
      'python -m src.adapt',
      'A second table where the ranking has changed, and fixed routes have collapsed completely.',
      'This is why predictability is the real enemy. A patrol that can be learned is worth less than a patrol that is merely random, and your numbers should show it.',
    ),
    S(
      'Build the 3D viewer and write it up',
      'The chase is the picture; the ranked strategy table is the result.',
      [
        'Finish **src/viewer.py**: ranger tracks in one colour, poacher tracks in another, interceptions as a flash, animals lost ticking up.',
        'README: the two exact probabilities with your simulated agreement, the strategy table against passive poachers, the second table against adaptive ones, and what changed between them.',
        '**Limits**: modelled poacher behaviour rather than fitted, no informants, no vehicles, and a single reserve.',
      ],
      'python -m src.main',
      'A season you can watch end to end, and a README whose headline is how the ranking changed once the opponent started learning.',
      'Say plainly that real incursion data is restricted and your poacher model is an assumption. It is the biggest limit on the result and hiding it would be dishonest.',
    ),
  ],
  done: [
    'Simulated interception matches k/N within its standard error.',
    'Repeated looks match 1 − (1−p)^m exactly.',
    'With detection covering the whole reserve, interception is 100%.',
    'Four strategies scored on identical 500 seasons with confidence intervals.',
    'A second comparison against adaptive poachers, with the change in ranking reported.',
  ],
  stuck: [
    ['Interception is always zero', 'Your detection radius is far smaller than a cell, so rangers never actually overlap a poacher. Print the distances.'],
    ['Every strategy scores the same', 'You are regenerating seasons per strategy instead of reusing seeds, so you are measuring noise.'],
    ['Adaptive poachers become uncatchable', 'Expected if your rangers are deterministic. Add randomness to the patrol and watch the rate recover.'],
  ],
};

export const GUIDES_V3_STAGE1: Record<string, Guide> = {
  n1p1: DEBRIS_GUIDE,
  n1p2: LOCUST_GUIDE,
  n1p3: RANGER_GUIDE,
};
