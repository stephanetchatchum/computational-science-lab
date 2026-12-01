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
    ['src/deriv.py', 'numerical derivatives and the step-size study'],
    ['src/orbit.py', 'one object: a class, then the whole catalogue as arrays'],
    ['src/screen.py', 'three ways to find close pairs, and their timings'],
    ['src/approach.py', 'the exact time and distance of closest approach'],
    ['src/viewer.py', '3D Earth with the catalogue and live warnings'],
    ['src/main.py', 'run the viewer'],
    ['tests/test_debris.py', 'the checks'],
    ['figures/', 'the step-size and timing plots'],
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
      'Write the checks for root-finding',
      'Finding the closest approach means finding where the distance stops shrinking, which is a root. Build the tool on a problem whose answer you already know.',
      [
        'Open **tests/test_debris.py** and paste the code below. Run it. It fails.',
        'What the checks demand: bisection finds the square root of two, Newton finds it in under ten steps, and bisection refuses a bracket where the function never changes sign.',
        'Before coding: on paper, do two steps of bisection on x squared minus two, between 0 and 2. Write down both intervals.',
      ],
      'python -m pytest -q tests/test_debris.py',
      'A red **ModuleNotFoundError** for src.roots.',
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
      'There is a step size that is too big and a step size that is too small, and the gap between them is where real numerical work lives.',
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
        'Write a {{Debris}} class holding position and velocity, with a {{step(dt)}} method that applies gravity toward the origin.',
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
      '**7 passed**. All three methods agree exactly on a 2,000-point catalogue.',
      'The grid version is where the off-by-one bugs live. If you miss pairs, you are probably not checking all 27 neighbouring cells, including the diagonals.',
      DEBRIS_T3,
    ),
    S(
      'Time all three and make the table',
      'A performance claim is a measurement, not an opinion.',
      [
        'Time all three methods for N = 1,000, 5,000, 20,000 and 50,000 (drop brute force when it gets too slow, and say so).',
        'Plot time against N on log-log axes and fit the slopes.',
        'Put the table and the fitted slopes in your README.',
      ],
      'python -m src.screen',
      'UNVERIFIED on your machine. Expected: brute force scales with a slope near 2, the grid and tree near 1 to 1.2.',
      'If brute force shows a slope of 1, your N is too small for the quadratic term to dominate yet. Push N higher.',
    ),
    S(
      'Find the exact moment of closest approach',
      'Now the root-finding you built in step 2 does the job it was built for.',
      [
        'Open **src/approach.py**. For a candidate pair, define the distance as a function of time.',
        'Bracket the minimum by sampling coarsely, then find where the derivative of the distance changes sign with bisection, then refine with Newton.',
        'Return the miss distance, the time, and the relative speed at that moment.',
        'Test it on two coplanar circular orbits whose crossing geometry you can work out by hand, and require agreement to within 1 metre.',
      ],
      'python -m pytest -q tests/test_debris.py',
      'The hand-computed case agreeing to within 1 metre.',
      'Use the squared distance for the search: it has its minimum in the same place and avoids a square root in the inner loop.',
    ),
    S(
      'Report a warning, with the energy',
      'A warning that says only "close" is useless. An operator needs the miss distance, the time, and what would happen.',
      [
        'Produce a warning table for the next seven days: the pairs, their miss distances, the times, and the relative speeds.',
        'For each, compute the collision energy if they did hit, and express it in grams of TNT.',
        'Add the 1 cm bolt case to your README as the anchor.',
      ],
      'python -m src.screen',
      'VERIFIED anchor: a 1 cm steel bolt has a mass of 4.08 g, and at 10 km/s it carries 204 kJ, which is about 49 g of TNT. That is why centimetre debris is tracked at all.',
      'Relative speed matters more than mass: doubling the speed quadruples the energy.',
    ),
    S(
      'Build the 3D viewer',
      'Twenty thousand objects around a small planet is the picture that makes the problem obvious.',
      [
        'Open **src/viewer.py**. Draw Earth as a sphere, and the catalogue as points, scaled so Earth is one unit.',
        'Animate the propagation, and flash a red marker at a conjunction as it happens.',
        'Show a counter of warnings in the current window.',
      ],
      'python -m src.main',
      'A 3D Earth surrounded by a shell of moving objects, with red flashes at close approaches.',
      'Draw points, not spheres. Twenty thousand meshes will stall; twenty thousand points will not.',
    ),
    S(
      'Write it up',
      'The speedup table and the validated closest approach are the content.',
      [
        'README: the step-size study with the measured best h, the three-way agreement, the timing table with fitted slopes, and the warning table.',
        '**Limits**: circular and near-circular orbits only, no J2, no atmospheric drag, and a generated catalogue rather than real TLEs.',
        'Add the two figures and a screenshot.',
      ],
      null,
      'A README whose central claim is the timing table, backed by the equality test.',
      'State clearly that the catalogue is synthetic. A reader who assumes it is real data will draw wrong conclusions.',
    ),
  ],
  done: [
    'Bisection and Newton both find sqrt(2) to the stated tolerance, and bisection refuses an invalid bracket.',
    'The measured best step size matches theory: about 1e-8 forward, about 1e-5 central.',
    'All three screening methods return identical pair sets on a 2,000-object catalogue.',
    'The hand-computed closest approach is reproduced to within 1 metre.',
    'The timing table shows a near-quadratic slope for brute force and near-linear for the grid and tree.',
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
  pip: ['numpy', 'scipy', 'xarray', 'pytest', 'matplotlib', 'vispy'],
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
      'Write it up',
      'The agreement test, the speedup and the forecast scorecard are the content.',
      [
        'README: the two-implementation agreement, the measured speedups, the pure-advection validation, and the forecast scorecard with its baseline.',
        '**Limits**: flocking parameters are not fitted to real swarms, the vegetation lag is assumed, and the truth runs are synthetic.',
        'Add the speedup plot and a screenshot.',
      ],
      null,
      'A README that names the baseline and reports the score against it.',
      'Real locust observation data is sparse and restricted. Be explicit that your validation is against synthetic truth.',
    ),
  ],
  done: [
    'Each rule is tested in isolation, including the no-neighbour case.',
    'The array version matches the loop version to 1e-12 over 100 steps.',
    'With rules off and constant wind, the swarm centre moves exactly at wind speed.',
    'Forecast skill is reported next to a pure-wind-drift baseline.',
  ],
  stuck: [
    ['The swarm becomes NaN', 'A rule divided by zero neighbours. Guard the empty case in all three rules.'],
    ['The swarm explodes outward', 'Separation weight is too high relative to cohesion, or your speed cap is not applied.'],
    ['The two versions disagree slightly', 'Check the update order: velocity then position, in both.'],
  ],
};

/* ====================================================== n1p3 Fall Armyworm */
const WORM_T1 = `import numpy as np
from src.spread import spread_once, degree_days

def test_a_single_field_spreads_to_its_neighbours():
    grid = np.zeros((5, 5))
    grid[2, 2] = 1.0
    out = spread_once(grid, p=1.0)
    # With probability 1 the four neighbours become infested.
    assert out[1, 2] > 0 and out[3, 2] > 0 and out[2, 1] > 0 and out[2, 3] > 0

def test_nothing_spreads_with_zero_probability():
    grid = np.zeros((5, 5))
    grid[2, 2] = 1.0
    out = spread_once(grid, p=0.0)
    assert np.isclose(out.sum(), grid.sum())

def test_degree_days_matches_a_hand_calculation():
    # Base 12 C. Daily means: 20, 22, 18, 12, 10 -> 8 + 10 + 6 + 0 + 0 = 24.
    temps = np.array([20.0, 22.0, 18.0, 12.0, 10.0])
    assert np.isclose(degree_days(temps, base=12.0), 24.0)
`;

export const WORM_GUIDE: Guide = {
  slug: 'fall-armyworm-scouting',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'ursina'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/spread.py', 'the field grid, crawling spread and degree days'],
    ['src/wind.py', 'long-distance wind-borne jumps'],
    ['src/loss.py', 'infestation to yield loss'],
    ['src/strategies.py', 'the four scouting strategies'],
    ['src/compare.py', 'scoring them over 500 seasons'],
    ['src/viewer.py', '3D fields with infestation level'],
    ['src/main.py', 'run the viewer'],
    ['tests/test_worm.py', 'the checks'],
  ],
  words: [
    ['Degree days', 'accumulated warmth above a base temperature; insects develop on this clock, not the calendar'],
    ['Detection delay', 'how many days pass between an infestation starting and you finding it'],
    ['Budget', 'the fixed number of scouting visits you are allowed, which is what makes this a decision problem'],
    ['Identical seeds', 'giving every strategy the same random seasons, so the comparison is fair'],
    ['Confidence interval', 'the range your estimate could plausibly sit in, given how many seasons you ran'],
  ],
  steps: [
    S(
      'Write the checks for spread and degree days',
      'Two small mechanisms, both easy to check by hand. Do that before the model gets complicated.',
      [
        'Open **tests/test_worm.py** and paste the code below. Run it. It fails.',
        'Degree days: for each day, add the daily mean temperature minus a base temperature, counting only positive values.',
        'Do the degree-day sum on paper for the five days in the test before you write the function.',
      ],
      'python -m pytest -q tests/test_worm.py',
      'A red **ModuleNotFoundError** for src.spread.',
      'VERIFIED: the hand answer is 24 degree days. If you got 36, you forgot to clip the negative days to zero.',
      WORM_T1,
    ),
    S(
      'Build the field grid and crawling spread',
      'The spread is a probability per neighbour per day, which makes every season different.',
      [
        'Open **src/spread.py**. Represent fields as a 2D array of larval density.',
        'Write {{spread_once(grid, p)}}: each infested field infests each of its four neighbours with probability p.',
        'Write {{degree_days(temps, base)}} as the test demands.',
        'Make the development rate depend on accumulated degree days from a real temperature series.',
      ],
      'python -m pytest -q tests/test_worm.py',
      '**3 passed**.',
      'Use a fixed seed in the test and pass the generator in, rather than calling the global random functions. Otherwise your tests will be flaky.',
    ),
    S(
      'Check the growth rate against a hand calculation',
      'A stochastic model still has an expected behaviour, and you should know what it is before you trust the simulation.',
      [
        'With wind jumps off and one infested field, work out on paper the expected number of infested fields after 1, 2 and 3 days for p = 0.5.',
        'Run 2,000 simulations and compare the mean with your hand figures.',
        'Record both in your README.',
      ],
      'python -m src.spread',
      'UNVERIFIED until you run it: the simulated means should sit within a couple of standard errors of your hand calculation.',
      'If the simulation is consistently higher, you are probably letting a field infect the same neighbour twice in one day, or spreading from newly infested fields within the same step.',
    ),
    S(
      'Add wind-borne long jumps',
      'Crawling explains a growing patch. Only flight explains an outbreak two districts away.',
      [
        'Open **src/wind.py**. With a small probability per infested field per day, place a new infestation at a distance drawn from a heavy-tailed distribution, in the downwind direction.',
        'Test the jump distribution: draw 100,000 samples and check the median and the tail against the parameters you chose.',
        'Show two maps side by side: with and without jumps, same seed.',
      ],
      'python -m src.wind',
      'Two maps where the no-jump case is one blob and the jump case has satellites downwind.',
      'The heavy tail is the point. A Gaussian jump distribution cannot produce the long-distance outbreaks that make this pest hard to contain.',
    ),
    S(
      'Turn infestation into yield loss',
      'Nobody funds a scouting programme to find insects. They fund it to save maize.',
      [
        'Open **src/loss.py**. Define loss as a function of larval density and crop stage, using a published damage relationship, cited.',
        'Compute the season loss for a simulated outbreak with no intervention.',
        'State the units clearly: tonnes, or fraction of yield.',
      ],
      'python -m src.loss',
      'A season loss figure for the no-intervention case.',
      'UNVERIFIED: damage functions in the literature vary a lot. Pick one, cite it, and note the range you found.',
    ),
    S(
      'Write four scouting strategies',
      'The decision problem is the project. Everything before this was the simulator it needs.',
      [
        'Open **src/strategies.py**. Write four functions that each pick which fields to visit, given a fixed budget and what you have seen so far:',
        '**random**, **sweep** (systematic coverage), **wind-informed** (look downwind of known infestations), and **information-gain** (look where you are most uncertain).',
        'Each returns a list of field indices. None of them may look at the true hidden state.',
      ],
      'python -m src.strategies',
      'Four strategies that run without error and respect the visit budget.',
      'Add an assertion that a strategy never reads the true grid. That is the bug that makes a strategy look brilliant and mean nothing.',
    ),
    S(
      'Score them fairly over 500 seasons',
      'This is the step that makes the result defensible. Same seasons, same seeds, every strategy.',
      [
        'Open **src/compare.py**. Generate 500 seasons with fixed seeds and run all four strategies on each one.',
        'Record detection delay and yield saved for each. Report the mean and a 95% confidence interval.',
        'Only call a difference real if the intervals do not overlap, and say so explicitly in the README.',
      ],
      'python -m src.compare',
      'UNVERIFIED: your numbers. The requirement is identical seeds across strategies and confidence intervals on every mean.',
      'If two strategies have overlapping intervals, the honest statement is that you could not tell them apart with 500 seasons. You can always run more.',
    ),
    S(
      'Build the 3D field view',
      'Seeing a patchy outbreak is how you understand why a sweep strategy wastes visits.',
      [
        'Open **src/viewer.py**. Draw the fields as a grid of 3D tiles, coloured green to brown by infestation.',
        'Mark visited fields, and step the season day by day.',
        'Show the day, the budget used, and the running loss on screen.',
      ],
      'python -m src.main',
      'A 3D field landscape browning over the season with your visits marked.',
      'Keep the colour scale fixed across the season, or the browning will look like it stops when it does not.',
    ),
    S(
      'Write it up',
      'Report the comparison with its intervals, and the limits.',
      [
        'README: the degree-day check, the hand-verified growth rate, the strategy comparison with confidence intervals, and a clear statement of which differences are real.',
        '**Limits**: the damage function is from one source, field layout is synthetic, and no real pest observations were used.',
        'Add the comparison plot and a screenshot.',
      ],
      null,
      'A README whose headline is a ranked strategy comparison with intervals.',
      'This project is the one where you learn that the interesting result is a decision, not a simulation.',
    ),
  ],
  done: [
    'Degree days match the hand calculation of 24 for the test week.',
    'Zero spread probability leaves the grid unchanged.',
    'The simulated growth rate matches a hand calculation within a couple of standard errors.',
    'All four strategies are scored on identical seeds, with confidence intervals.',
  ],
  stuck: [
    ['The outbreak covers everything by day 5', 'Your spread probability is too high, or you are spreading from fields infested in the same step.'],
    ['A strategy scores suspiciously well', 'Check it is not reading the true grid. Assert it only sees observations.'],
    ['Results change every run', 'Pass a seeded generator everywhere instead of using np.random directly.'],
  ],
};

export const GUIDES_V3_STAGE1: Record<string, Guide> = {
  n1p1: DEBRIS_GUIDE,
  n1p2: LOCUST_GUIDE,
  n1p3: WORM_GUIDE,
};
