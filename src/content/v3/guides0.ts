/**
 * Build guides for the new Stage 0 (Computational Foundations).
 *
 * Numbers marked VERIFIED were computed and checked while writing this guide.
 * Numbers marked UNVERIFIED still need a reference solution run against them.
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

/* ====================================================== n0p1 Asteroid Impact Risk */
const ASTEROID_T1 = `import numpy as np
from src.energy import impact_energy, megatons

def test_mass_and_energy_scale():
    # Doubling the diameter multiplies the mass, and so the energy, by eight.
    e1 = impact_energy(20.0, 3300.0, 19000.0)
    e2 = impact_energy(40.0, 3300.0, 19000.0)
    assert np.isclose(e2 / e1, 8.0)

def test_speed_is_squared():
    e1 = impact_energy(20.0, 3300.0, 10000.0)
    e2 = impact_energy(20.0, 3300.0, 20000.0)
    assert np.isclose(e2 / e1, 4.0)

def test_chelyabinsk_within_a_factor_of_two():
    # Published estimate: 0.4-0.5 megatons of TNT.
    mt = megatons(impact_energy(20.0, 3300.0, 19000.0))
    assert 0.2 < mt < 1.0
`;

const ASTEROID_T2 = `import numpy as np
from src.track import velocity_from_sightings, closest_approach

def test_velocity_is_exact_without_noise():
    # Three clean sightings one second apart on a straight line.
    v_true = np.array([3.0, -1.0, 0.5])
    t = np.array([0.0, 1.0, 2.0])
    pos = np.array([v_true * ti for ti in t])
    v = velocity_from_sightings(t, pos)
    assert np.allclose(v, v_true, atol=1e-12)

def test_closest_approach_of_a_straight_line():
    # Passing the origin at x = 5: the closest distance is exactly 5.
    r0 = np.array([-100.0, 5.0, 0.0])
    v = np.array([1.0, 0.0, 0.0])
    d, t_at = closest_approach(r0, v, t_max=1000.0)
    assert np.isclose(d, 5.0, atol=1e-9)
    assert np.isclose(t_at, 100.0, atol=1e-6)
`;

const ASTEROID_T3 = `import numpy as np
from src.risk import impact_probability

def test_zero_noise_gives_a_certain_answer():
    # A rock aimed straight at the centre, with no measurement error, must hit.
    r0 = np.array([-1.0e7, 0.0, 0.0])
    v = np.array([1.0e4, 0.0, 0.0])
    p, se = impact_probability(r0, v, sigma=0.0, n=500, seed=1)
    assert p == 1.0 and se == 0.0

def test_standard_error_halves_when_n_quadruples():
    r0 = np.array([-1.0e7, 2.0e7, 0.0])
    v = np.array([1.0e4, -1.9e4, 0.0])
    _, se_small = impact_probability(r0, v, sigma=5.0e5, n=2000, seed=2)
    _, se_big = impact_probability(r0, v, sigma=5.0e5, n=8000, seed=2)
    # Not exact, because it is random: a factor near two is what we want.
    assert 1.5 < se_small / se_big < 2.5
`;

export const ASTEROID_GUIDE: Guide = {
  slug: 'asteroid-impact-risk',
  pip: ['numpy', 'pytest', 'matplotlib', 'ursina'],
  files: [
    ['src/__init__.py', 'empty file; lets Python import from src'],
    ['src/energy.py', 'impact energy, megatons and crater size'],
    ['src/track.py', 'sightings to a velocity, and closest approach'],
    ['src/risk.py', 'the Monte Carlo: many perturbed trials'],
    ['src/viewer.py', 'the 3D scene: Earth, the path, the cone of trials'],
    ['src/main.py', 'run the viewer'],
    ['tests/test_asteroid.py', 'the checks'],
    ['figures/', 'the convergence plot is saved here'],
  ],
  words: [
    ['Impact probability', 'the fraction of possible paths that hit Earth, given the measurement error'],
    ['Monte Carlo', 'running the same calculation many times with random inputs to get a distribution'],
    ['Standard error', 'the uncertainty in an average, which shrinks as you take more samples'],
    ['Error propagation', 'working out how uncertain the answer is, given how uncertain the inputs are'],
    ['Megaton', 'the energy of a million tonnes of TNT, 4.184e15 joules; the unit impacts are quoted in'],
    ['Close approach', 'the moment two objects are nearest, found where the distance stops shrinking'],
  ],
  steps: [
    S(
      'Write the checks for impact energy',
      'The whole project rests on one formula. If the units are wrong, every number after it is wrong, and a wrong number that looks plausible is worse than a crash.',
      [
        'Open **tests/test_asteroid.py**. Paste the code below. Run it. It fails, because nothing exists yet.',
        'Read what the three checks ask for: energy grows with the cube of diameter, with the square of speed, and the Chelyabinsk case must land near its published value.',
        'The physics: a sphere of diameter d and density rho has mass rho x (4/3) x pi x (d/2)^3, and kinetic energy is half m v squared.',
      ],
      'python -m pytest -q tests/test_asteroid.py',
      'A red **ModuleNotFoundError** for src.energy. That is the correct starting point.',
      'Before you write any code, do this on paper for a 20 m rock of density 3300 kg/m3 at 19 km/s. You should get a mass near 1.4e7 kg.',
      ASTEROID_T1,
    ),
    S(
      'Write the energy and megaton functions',
      'Two small functions, each doing one thing. Keep the unit conversion separate from the physics so you can test them apart.',
      [
        'Open **src/energy.py**.',
        'Write {{impact_energy(diameter, density, speed)}}: build the mass from the sphere volume, return 0.5 x mass x speed^2 in joules.',
        'Write {{megatons(joules)}}: divide by 4.184e15. (One kilotonne is 4.184e12 J, so a megatonne is a thousand times that.)',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_asteroid.py',
      '**3 passed**.',
      'VERIFIED: a 20 m, 3300 kg/m3 rock at 19 km/s gives 2.495e15 J, which is 0.596 megatons. The published Chelyabinsk estimate is 0.4-0.5 Mt, so you are within a factor of two, which is as good as this calculation gets without modelling the airburst.',
    ),
    S(
      'Compare three real impacts, and meet orders of magnitude',
      'Numbers this large stop meaning anything unless you anchor them to something. This step is where the project becomes real to you.',
      [
        'In **src/energy.py** add a small table: Chelyabinsk (20 m, 3300, 19 km/s), Tunguska (60 m, 3300, 15 km/s), Chicxulub (10 km, 2600, 20 km/s).',
        'Print each one in joules and in megatons. Also print the ratio of each to the Hiroshima bomb (15 kilotonnes).',
        'Write one sentence in your README about what tripling the diameter did, and why.',
      ],
      'python -m src.energy',
      'VERIFIED: about 0.6 Mt, about 10 Mt, and about 6.5e7 Mt. Tunguska is roughly 17 times Chelyabinsk from only three times the diameter.',
      'If Chicxulub looks absurd, that is correct: it is around a hundred million megatons, which is why it ended the Cretaceous.',
    ),
    S(
      'Add crater size, and mark what you have not checked',
      'This is your first encounter with a scaling law taken from the literature rather than derived. Treat it as borrowed until you have tested it.',
      [
        'Add {{crater_diameter(energy_joules)}} using a simple scaling law: diameter proportional to energy^(1/3.4), calibrated so that a 1 Mt impact gives roughly a 1 km crater.',
        'Add a comment above it saying exactly where the exponent came from and that you have not validated it.',
        'Print the crater size for your three impacts and compare the Chicxulub number with the published 180 km.',
      ],
      'python -m src.energy',
      'UNVERIFIED: the crater numbers. The published Chicxulub crater is about 180 km, so note in your README how far off your law is and leave it as an open issue.',
      'Honest labelling now is the habit that separates a model from a guess. You will fit this law properly in an extension.',
    ),
    S(
      'Write the checks for tracking',
      'A telescope gives positions, not velocities. Getting a velocity from positions is a numerical derivative, which is the first real numerical method in the curriculum.',
      [
        'Add the code below to **tests/test_asteroid.py**. Run it. It fails.',
        'The first check says: with perfect sightings on a straight line, your estimated velocity must be exactly right.',
        'The second says: an object passing the origin at a distance of 5 must have a closest approach of exactly 5, at exactly the time it crosses.',
      ],
      'python -m pytest -q tests/test_asteroid.py',
      'A red **ModuleNotFoundError** for src.track.',
      'A straight line is the one case where you know the answer in advance. Always build the case you can check by hand before the case you care about.',
      ASTEROID_T2,
    ),
    S(
      'Estimate the velocity from three sightings',
      'With three points you can do better than a single difference. This is where a numerical derivative stops being a formula and becomes a choice.',
      [
        'Open **src/track.py**. Write {{velocity_from_sightings(t, pos)}}, where {{t}} is 3 times and {{pos}} is a 3x3 array of positions.',
        'Fit a straight line to each coordinate against time by least squares ({{np.polyfit}} of degree 1 is fine here) and take the slope.',
        'Write {{closest_approach(r0, v, t_max)}}: step forward in small steps, track the smallest distance from the origin, and return the distance and the time.',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_asteroid.py',
      '**5 passed**.',
      'If the closest-approach time is slightly off, your step is too coarse. Use a fine step first; you will replace the search with proper root-finding in Stage 1.',
    ),
    S(
      'Run the Monte Carlo and get a probability',
      'This is the step that turns three noisy measurements into the number that appears in the news.',
      [
        'Add the code below to the tests, then open **src/risk.py**.',
        'Write {{impact_probability(r0, v, sigma, n, seed)}}: for each of n trials, add Gaussian noise of size sigma to the position and a matching noise to the velocity, propagate, and count the trials whose closest approach is under one Earth radius (6.371e6 m).',
        'Return the fraction that hit, and the standard error of that fraction: {{sqrt(p * (1 - p) / n)}}.',
        'Use {{np.random.default_rng(seed)}} so your runs are repeatable.',
      ],
      'python -m pytest -q tests/test_asteroid.py',
      '**7 passed**.',
      'The zero-noise check matters more than it looks: if it fails, your noise is being applied even when sigma is zero, and every probability you report after that is wrong.',
      ASTEROID_T3,
    ),
    S(
      'Show that the error falls as one over the square root of N',
      'Every Monte Carlo result you ever produce rests on this rate. You are going to measure it, not take it on faith.',
      [
        'Write a script that runs the probability for N = 1,000, 4,000, 16,000 and 64,000 and records the standard error.',
        'Plot standard error against N on log-log axes and fit the slope.',
        'Save the figure to **figures/convergence.png** and put the fitted slope in your README.',
      ],
      'python -m src.risk',
      'VERIFIED pattern: each four-fold increase in N roughly halves the error, so the fitted log-log slope should be near -0.5 (expect something between -0.45 and -0.55 for a noisy run).',
      'If your slope is near zero, you are probably reusing the same seed for every N, so the trials are not independent samples.',
    ),
    S(
      'Add a fourth and fifth sighting',
      'This is the part of the story that was in the news: the probability moved because more data arrived, not because the rock changed.',
      [
        'Extend {{velocity_from_sightings}} to accept any number of sightings.',
        'Run the probability with 3, 4 and 5 sightings at the same noise level and record all three.',
        'Write one line in your README about which direction it moved and why.',
      ],
      'python -m src.risk',
      'UNVERIFIED: the exact numbers depend on your geometry. The expected behaviour is that the probability moves toward 0 or 1 and the uncertainty in the velocity shrinks.',
      'More sightings shrink the velocity error, which narrows the cone. Report the velocity uncertainty alongside the probability so the reader can see why.',
    ),
    S(
      'Build the 3D scene',
      'The cone is the whole point. A probability of 2% means nothing until you see which part of the swarm of paths touches Earth.',
      [
        'Open **src/viewer.py**. Build an Ursina scene: a sphere for Earth at the origin, scaled to Earth radius in your units.',
        'Draw the nominal path as a line, and draw 200 of your Monte Carlo trials as faint lines.',
        'Colour a trial red if it hits, pale blue if it misses.',
        'Show the probability and its standard error as text on screen.',
      ],
      'python -m src.main',
      'A 3D Earth you can orbit with the mouse, with a widening bundle of paths and the probability in the corner.',
      'Draw 200 trials, not 10,000: the picture is for understanding, and the number already came from the full run.',
    ),
    S(
      'Write it up',
      'A portfolio project is the write-up plus the code. Without the write-up it is a folder.',
      [
        'In your README: what the project does, the three validated energy comparisons, the measured convergence slope, and the probability for 3, 4 and 5 sightings.',
        'Add a **Limits** section: the crater law is unvalidated, the motion is straight-line with no solar gravity, and the noise model is Gaussian by assumption.',
        'Add a screenshot of the 3D scene and the convergence plot.',
      ],
      null,
      'A README someone else could read in two minutes and know what you proved and what you did not.',
      'The Limits section is the most valuable paragraph in the file. It is what a reviewer reads first.',
    ),
  ],
  done: [
    'Energy for Chelyabinsk lands within a factor of two of the published 0.4-0.5 Mt.',
    'The velocity estimate is exact for noise-free sightings, and the closest approach matches the straight-line answer to 1e-9.',
    'With zero noise the probability is exactly 0 or 1.',
    'The measured log-log slope of standard error against N is near -0.5.',
    'The 3D scene shows the trial cone and the probability.',
  ],
  stuck: [
    ['Every trial hits, or none do', 'Your sigma is far too large or far too small for the geometry. Print the spread of closest approaches before counting hits.'],
    ['The probability changes every run', 'You are not seeding the generator. Pass seed into default_rng and report the seed.'],
    ['The 3D scene is empty', 'Your units are probably metres while the camera is in Ursina units. Divide positions by Earth radius for drawing.'],
  ],
};

/* ====================================================== n0p2 Vaccine Cold Chain */
const CHAIN_T1 = `import numpy as np
from src.cooling import step_euler, analytic

def test_matches_the_analytic_solution():
    # A box at 2 C in a 35 C room, k = 0.35 per hour.
    T0, Ta, k = 2.0, 35.0, 0.35
    t_end, dt = 6.0, 0.001
    T = T0
    for _ in range(int(t_end / dt)):
        T = step_euler(T, Ta, k, dt)
    assert np.isclose(T, analytic(T0, Ta, k, t_end), atol=1e-3)

def test_nothing_moves_at_equilibrium():
    assert np.isclose(step_euler(35.0, 35.0, 0.35, 0.1), 35.0)

def test_it_warms_not_cools():
    assert step_euler(2.0, 35.0, 0.35, 0.1) > 2.0
`;

const CHAIN_T2 = `import numpy as np
from src.fit import fit_k

def test_fit_recovers_a_known_k():
    rng = np.random.default_rng(0)
    T0, Ta, k_true = 2.0, 35.0, 0.35
    t = np.linspace(0.0, 6.0, 25)
    T = Ta + (T0 - Ta) * np.exp(-k_true * t) + rng.normal(0.0, 0.1, t.size)
    k_hat, k_err = fit_k(t, T, T0, Ta)
    assert abs(k_hat - k_true) < 3.0 * k_err
    assert k_err > 0.0
`;

export const CHAIN_GUIDE: Guide = {
  slug: 'vaccine-cold-chain',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'ursina'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/cooling.py', "Newton's law of cooling: one step, and the exact answer"],
    ['src/fit.py', 'fitting k to measured data, with its uncertainty'],
    ['src/journey.py', 'a full journey: stops, lid openings, ambient cycle'],
    ['src/spoilage.py', 'the spoilage rule and the 1,000-journey Monte Carlo'],
    ['src/viewer.py', '3D route with a live temperature curve'],
    ['src/main.py', 'run the viewer'],
    ['tests/test_chain.py', 'the checks'],
    ['data/warmup.csv', 'the measured warm-up table you fit k to'],
  ],
  words: [
    ['Time constant', 'one divided by k: the time for the gap to the outside temperature to shrink by a factor of e'],
    ['Cold life', 'the published time a cold box takes to warm from 2 C to 8 C; exactly what you compute here'],
    ['Thermal mass', 'how much heat something must absorb to warm by one degree; ice packs have a lot'],
    ['Euler step', 'the simplest way to step a differential equation forward: rate times time step'],
    ['Convergence check', 'halving the step and confirming the answer barely changes'],
  ],
  steps: [
    S(
      'Write the checks for cooling',
      "Newton's law of cooling has an exact solution, which makes it the perfect first differential equation: you can always tell whether your numerical answer is right.",
      [
        'Open **tests/test_chain.py** and paste the code below. Run it. It fails.',
        'The law: the rate of change of temperature is proportional to the gap to the outside. dT/dt = -k (T - T_outside).',
        'The exact solution: T(t) = T_outside + (T_start - T_outside) e^(-k t).',
        'Do this on paper first: with T_start = 2, T_outside = 35 and k = 0.35 per hour, what is T after 1 hour?',
      ],
      'python -m pytest -q tests/test_chain.py',
      'A red **ModuleNotFoundError** for src.cooling.',
      'VERIFIED: after 1 hour it is 11.745 C, and after 6 hours 30.959 C. If your paper answer is below 2 or above 35, you have a sign error.',
      CHAIN_T1,
    ),
    S(
      'Write the step and the exact answer',
      'Two functions: one that takes a small step, one that gives the truth. You will compare them for the rest of the project.',
      [
        'Open **src/cooling.py**.',
        'Write {{step_euler(T, T_outside, k, dt)}}: return {{T + (-k * (T - T_outside)) * dt}}.',
        'Write {{analytic(T0, T_outside, k, t)}}: the exact solution above.',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_chain.py',
      '**3 passed**.',
      'The equilibrium test looks trivial but it catches the most common bug: writing (T_outside - T) instead of -(T - T_outside) somewhere and getting a model that runs away.',
    ),
    S(
      'Prove the step size is small enough',
      'Every numerical answer in your career comes with this question attached. Answer it once, properly, here.',
      [
        'Run the 6-hour journey with dt = 0.5, 0.25, 0.125 and 0.0625 hours and record the final temperature each time.',
        'Compute the difference from the exact answer for each, and the ratio between successive errors.',
        'Put the table in your README.',
      ],
      'python -m src.cooling',
      'VERIFIED pattern: Euler is first order, so halving dt should roughly halve the error. The ratio between successive errors should be near 2.',
      'If the error ratio is near 4, you have accidentally written a second-order step, which would be good news but means your code is not what you think it is.',
    ),
    S(
      'Fit k to measured data',
      'In the real world nobody tells you k. You measure a warm-up curve and fit it, and the uncertainty in the fit is part of the answer.',
      [
        'Add the code below to the tests. Open **src/fit.py**.',
        'Write {{fit_k(t, T, T0, Ta)}}: fit the exact solution to the measured points by least squares (use {{scipy.optimize.curve_fit}}), and return k and its standard error (the square root of the diagonal of the covariance matrix).',
        'Generate **data/warmup.csv** yourself with a known k plus noise, so you can check that the fit recovers it.',
      ],
      'python -m pytest -q tests/test_chain.py',
      '**4 passed**.',
      'Reporting k without its error is the most common mistake in applied work. The test insists you return both.',
      CHAIN_T2,
    ),
    S(
      'Build a real journey',
      'A straight six-hour run is not a journey. The lid opens, the sun moves, and the ice runs out.',
      [
        'Open **src/journey.py**. Write a journey as a list of legs and stops.',
        'Add a daily ambient cycle: {{T_outside(t) = mean + amplitude * sin(2 pi (t - phase) / 24)}}, with numbers from a NASA POWER daily series for your region.',
        'At each stop, open the lid: jump the inside temperature a fixed fraction of the way toward the outside.',
        'Add ice-pack thermal mass: while ice remains, hold the temperature near 0 and consume the latent heat instead of warming.',
      ],
      'python -m src.journey',
      'A temperature curve that rises in steps at each stop and flattens while ice remains.',
      'Latent heat of fusion for water is 334 kJ/kg. Work out on paper how long 2 kg of ice lasts at your heat leak rate before you code it.',
    ),
    S(
      'Define spoilage honestly',
      'A vial does not spoil at a temperature, it spoils from exposure over time. Getting this definition right is the scientific content of the project.',
      [
        'Open **src/spoilage.py**. Define cumulative exposure as the integral of time spent above 8 C, and separately below 0 C (freeze damage).',
        'Set a threshold from a published vaccine stability figure, and cite it in a comment.',
        'Return both numbers for a journey, plus a pass or fail.',
      ],
      'python -m src.spoilage',
      'Two exposure numbers and a verdict for your test journey.',
      'Freeze damage is invisible and often ignored. Keeping it as a separate number is what makes this model better than a single maximum temperature.',
    ),
    S(
      'Run a thousand journeys',
      'One journey tells you nothing about a programme. The distribution is the result.',
      [
        'Randomise the number of stops, the delay at each, and the day of the year.',
        'Run 1,000 journeys with a fixed seed and record the exposure and the verdict for each.',
        'Report the fraction spoiled, the median exposure, and the 95th percentile. Plot the histogram.',
      ],
      'python -m src.spoilage',
      'UNVERIFIED: your numbers depend on your own parameters. What must be true is that the reported fraction comes with a standard error.',
      'Use the same seed when you later compare interventions, or you will be comparing noise.',
    ),
    S(
      'Side lab: the power budget',
      'A short detour that covers solar and battery sizing, which the old curriculum taught as its own project.',
      [
        'Suppose the halfway clinic has a solar-powered fridge. Take a NASA POWER irradiance series for one week.',
        'Model a panel (area times efficiency times irradiance), a battery with a capacity and a round-trip efficiency, and a fridge drawing a constant power.',
        'Find the smallest panel and battery pair that never lets the fridge stop during that week.',
      ],
      'python -m src.journey',
      'A panel size and battery capacity, with the worst night in the week identified.',
      'This is a constrained optimisation in two variables. A grid search is fine: you will meet proper optimisation in Stage 2.',
    ),
    S(
      'Build the 3D route view',
      'Watching the curve bend upward at each stop is what makes the model intuitive.',
      [
        'Open **src/viewer.py**. Build an Ursina scene: a simple terrain or a flat map, a truck that moves along the route, and markers at each stop.',
        'Draw the temperature curve as a line that extends as the truck moves.',
        'Colour the vial icons: blue while safe, red once exposure crosses the threshold.',
      ],
      'python -m src.main',
      'A truck crossing the map with the curve drawing itself and vials turning red at the right moment.',
      'Tie the animation clock to simulation hours, not frames, or your curve will depend on your frame rate.',
    ),
    S(
      'Write it up',
      'Report the model, the fit and the limits.',
      [
        'README: the law, the fitted k with its uncertainty, the step-size convergence table, and the spoilage distribution.',
        '**Limits**: a single temperature for the whole box, a crude lid model, and a spoilage threshold taken from one source.',
        'Add the histogram and a screenshot.',
      ],
      null,
      'A README with the fitted k, its error, and an honest limits section.',
      'If you cannot defend a number in the README, either check it or label it unverified.',
    ),
  ],
  done: [
    'The numerical solution matches the exact one to 1e-3 at a small step.',
    'The error ratio between successive halvings of dt is near 2 (first order confirmed).',
    'The fitted k recovers the known k within three standard errors.',
    'The 1,000-journey spoilage fraction is reported with a standard error.',
  ],
  stuck: [
    ['The box cools below the outside temperature', 'Sign error in the step. Check that a box colder than outside warms up.'],
    ['curve_fit will not converge', 'Give it a starting guess for k near 0.3 and make sure your t and T arrays are the same length.'],
    ['The ice never runs out', 'You are probably subtracting energy per step without multiplying by dt.'],
  ],
};

/* ====================================================== n0p3 Medical Drone Delivery */
const DRONE_T1 = `import numpy as np
from src.terrain import height_at

def test_exact_at_grid_points():
    grid = np.array([[0.0, 10.0], [20.0, 30.0]])
    # Grid spacing 1.0, origin at (0, 0).
    assert np.isclose(height_at(grid, 0.0, 0.0, 1.0), 0.0)
    assert np.isclose(height_at(grid, 1.0, 0.0, 1.0), 10.0)
    assert np.isclose(height_at(grid, 0.0, 1.0, 1.0), 20.0)
    assert np.isclose(height_at(grid, 1.0, 1.0, 1.0), 30.0)

def test_midpoint_is_the_average():
    grid = np.array([[0.0, 10.0], [20.0, 30.0]])
    assert np.isclose(height_at(grid, 0.5, 0.5, 1.0), 15.0)
`;

const DRONE_T2 = `import numpy as np
from src.drop import release_point, fall_time

def test_no_drag_matches_the_analytic_range():
    # Released at 100 m with 20 m/s forward speed, no drag.
    h, v = 100.0, 20.0
    t = np.sqrt(2.0 * h / 9.81)
    assert np.isclose(fall_time(h, drag=0.0), t, atol=1e-9)
    assert np.isclose(release_point(h, v, drag=0.0), v * t, atol=1e-9)

def test_drag_shortens_the_range():
    assert release_point(100.0, 20.0, drag=0.05) < release_point(100.0, 20.0, drag=0.0)
`;

const DRONE_T3 = `import numpy as np
from src.mission import energy_for_route, can_return

def test_headwind_costs_more_than_tailwind():
    route = np.array([[0.0, 0.0, 100.0], [5000.0, 0.0, 100.0]])
    head = energy_for_route(route, wind=np.array([-8.0, 0.0]))
    tail = energy_for_route(route, wind=np.array([8.0, 0.0]))
    assert head > tail

def test_a_route_beyond_the_battery_is_refused():
    route = np.array([[0.0, 0.0, 100.0], [500000.0, 0.0, 100.0]])
    assert can_return(route, battery_wh=200.0, wind=np.zeros(2)) is False
`;

export const DRONE_GUIDE: Guide = {
  slug: 'medical-drone-delivery',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'ursina', 'rasterio'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/terrain.py', 'the elevation grid and reading a height between points'],
    ['src/drop.py', 'the package: falling with drag, and where to release it'],
    ['src/mission.py', 'power, energy and whether the drone can get home'],
    ['src/sensors.py', 'GPS and barometer noise: true against measured'],
    ['src/study.py', 'the 1,000-flight Monte Carlo'],
    ['src/viewer.py', '3D terrain, drone, package arc and pad'],
    ['src/main.py', 'run the viewer'],
    ['tests/test_drone.py', 'the checks'],
    ['data/', 'the elevation tile goes here'],
  ],
  words: [
    ['Bilinear interpolation', 'reading a value between four grid points by averaging them with distance weights'],
    ['Air speed and ground speed', 'speed through the air, and speed over the ground; wind is the difference'],
    ['Ballistic drop', 'releasing a package so it falls along a curve and lands on target'],
    ['Return margin', 'the energy you keep in reserve so the drone can always get home'],
    ['95th percentile', 'the value that 95 out of 100 flights come in under; what you plan for, not the average'],
  ],
  steps: [
    S(
      'Write the checks for the terrain',
      'Every later number depends on reading heights correctly. An interpolation that is wrong by a few metres puts your drone inside a hill.',
      [
        'Open **tests/test_drone.py** and paste the code below. Run it. It fails.',
        'What the checks demand: at a grid point you return that exact value, and at the middle of four points you return their average.',
        'Work the midpoint case on paper for the 2x2 grid in the test before you write any code.',
      ],
      'python -m pytest -q tests/test_drone.py',
      'A red **ModuleNotFoundError** for src.terrain.',
      'Bilinear interpolation is two one-dimensional interpolations: along x twice, then along y once between those two results.',
      DRONE_T1,
    ),
    S(
      'Load real elevation and read heights from it',
      'Real data is where the awkwardness lives: the grid has an origin, a spacing and a direction, and getting any of them wrong is silent.',
      [
        'Open **src/terrain.py**. Write {{height_at(grid, x, y, spacing)}} using bilinear interpolation.',
        'Load an SRTM tile with rasterio into a numpy array. If you are offline, generate a ridge: a Gaussian bump plus a tilted plane.',
        'Print the minimum, maximum and mean height, and check they are physically sensible for your region.',
      ],
      'python -m pytest -q tests/test_drone.py',
      '**2 passed**, and sensible heights printed.',
      'If your heights are in the thousands where you expected hundreds, check whether the tile is in feet or whether you have swapped x and y.',
    ),
    S(
      'Write the checks for the package drop',
      'Zero drag is the case with an exact answer. Build it first, then add the complication.',
      [
        'Add the code below to the tests. Run them. The new ones fail.',
        'The physics without drag: the fall takes sqrt(2h/g), and the package keeps the drone\'s forward speed, so it travels v times that time.',
        'Do the arithmetic on paper for h = 100 m and v = 20 m/s.',
      ],
      'python -m pytest -q tests/test_drone.py',
      'A red **ModuleNotFoundError** for src.drop.',
      'VERIFIED: from 100 m the fall takes 4.5152 s and the no-drag range is 90.305 m. If your paper answer is 45 m you forgot the square root, and if it is 200 m you used 2h/g without it.',
      DRONE_T2,
    ),
    S(
      'Drop the package with drag',
      'Quadratic drag has no neat closed form, so this is your first problem that genuinely needs stepping.',
      [
        'Open **src/drop.py**. Write {{fall_time(h, drag)}} and {{release_point(h, v, drag)}} by stepping the motion forward.',
        'The acceleration is gravity minus a drag term proportional to speed squared, pointing against the velocity, in both the vertical and horizontal directions.',
        'Check the drag = 0 case against the analytic answer, which the test already does for you.',
        'Then find the release point for a target by solving: step, see where it lands, adjust. A bisection on the release distance is enough.',
      ],
      'python -m pytest -q tests/test_drone.py',
      '**4 passed**.',
      'If drag makes the range longer, your drag force is pointing the wrong way. It must always oppose the velocity.',
    ),
    S(
      'Build the energy budget',
      'This is the part that decides whether a mission is flown. Getting the sign of the wind wrong here is the difference between a delivery and a crash.',
      [
        'Add the code below to the tests. Open **src/mission.py**.',
        'Write a power model: power rises with air speed cubed for the drag part plus a constant hover-ish term. Use published figures for a small delivery drone and cite them.',
        'Write {{energy_for_route(route, wind)}}: for each leg, work out the air speed needed to hold the ground track against the wind, then integrate power over time.',
        'Write {{can_return(route, battery_wh, wind)}}: compute the round trip and refuse it unless a stated reserve remains.',
      ],
      'python -m pytest -q tests/test_drone.py',
      '**6 passed**.',
      'Wind is a vector added to your air velocity, not a number you add to speed. On a crosswind leg you must point partly into the wind just to fly straight.',
      DRONE_T3,
    ),
    S(
      'Add sensor noise',
      'Until now the drone knew exactly where it was. No drone does. This step is where simulation starts resembling reality.',
      [
        'Open **src/sensors.py**. Keep two states: the true position, and the position the drone believes.',
        'Add GPS noise of a few metres (Gaussian, with a correlation time so it drifts rather than jitters) and barometer drift in altitude.',
        'Make the release decision use the believed position, and score the landing with the true one.',
      ],
      'python -m src.sensors',
      'A landing error that is no longer zero, even though your drop solver is exact.',
      'This is the first time your code is wrong on purpose. Keeping true and believed strictly separate is the habit that makes it meaningful.',
    ),
    S(
      'Run a thousand flights',
      'One flight is an anecdote. The distribution decides whether the pad is big enough.',
      [
        'Open **src/study.py**. Run 1,000 flights with random wind draws and sensor noise, fixed seed.',
        'Report the mean miss distance, the 95th percentile, and the fraction of flights refused for energy.',
        'Show that the mean miss converges as 1/sqrt(N), the same check you did in the asteroid project.',
      ],
      'python -m src.study',
      'UNVERIFIED: the numbers depend on your noise levels. What must hold is the 1/sqrt(N) convergence and a 95th percentile larger than the mean.',
      'Plan infrastructure against the 95th percentile, never the mean. The mean miss distance is the number that gets pads built too small.',
    ),
    S(
      'Build the 3D flight view',
      'The route either clears the ridge or it does not, and no table shows you that.',
      [
        'Open **src/viewer.py**. Build the terrain as a 3D mesh from your elevation grid in Ursina.',
        'Fly the drone along the route, draw the package arc at release, and mark the pad.',
        'Show battery remaining and the current miss distance on screen.',
      ],
      'python -m src.main',
      'A 3D landscape with the drone crossing it and the package arcing onto the pad.',
      'Exaggerate the vertical scale while you debug: a real ridge looks flat at true scale and you will not see clearance problems.',
    ),
    S(
      'Write it up',
      'Report what you validated, what you measured, and what you assumed.',
      [
        'README: the validated no-drag drop, the energy model with its cited source, the miss distribution, and the refusal rate.',
        '**Limits**: constant wind per leg, a simple power model, no obstacle avoidance, Gaussian sensor noise by assumption.',
        'Add the histogram and a screenshot of the 3D view.',
      ],
      null,
      'A README that states the 95th percentile miss distance and the assumptions behind it.',
      'Zipline publishes operational figures. If yours are wildly different, say so rather than hiding it.',
    ),
  ],
  done: [
    'The drop solver matches the analytic no-drag range to 1e-9.',
    'Terrain interpolation is exact at grid points and averages at midpoints.',
    'A route beyond the battery is always refused, including in the worst wind.',
    'The miss distribution is reported with a mean, a 95th percentile and a convergence check.',
  ],
  stuck: [
    ['Drag increases the range', 'The drag force is not opposing the velocity. It must point against the velocity vector in both components.'],
    ['Every route is refused', 'Your power model is probably in watts where you treated it as watt-hours, or the reserve fraction is set too high.'],
    ['The terrain mesh is a flat plane', 'Your height values are not reaching the mesh. Print grid.min() and grid.max() before building it.'],
  ],
};

export const GUIDES_V3_STAGE0: Record<string, Guide> = {
  n0p1: ASTEROID_GUIDE,
  n0p2: CHAIN_GUIDE,
  n0p3: DRONE_GUIDE,
};
