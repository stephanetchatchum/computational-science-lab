/**
 * Build guides for the new Stage 3 (Numerical Methods and Dynamical Modelling).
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

/* ====================================================== n3p1 Gravitational Slingshot + ODE suite */
const ODE_T1 = `import numpy as np
from src.solvers import euler, midpoint, rk4

def test_all_solvers_hit_the_exact_answer_at_a_small_step():
    # y' = -y, y(0) = 1, exact answer e^-1 at t = 1.
    f = lambda t, y: -y
    for solver, tol in [(euler, 1e-3), (midpoint, 1e-6), (rk4, 1e-10)]:
        y = solver(f, y0=np.array([1.0]), t_end=1.0, dt=1e-4)
        assert abs(y[0] - np.exp(-1.0)) < tol

def test_measured_orders_are_one_two_and_four():
    f = lambda t, y: -y
    exact = np.exp(-1.0)
    for solver, expected in [(euler, 1.0), (midpoint, 2.0), (rk4, 4.0)]:
        errs, steps = [], [0.1, 0.05, 0.025, 0.0125]
        for dt in steps:
            errs.append(abs(solver(f, np.array([1.0]), 1.0, dt)[0] - exact))
        slope = np.polyfit(np.log(steps), np.log(errs), 1)[0]
        assert abs(slope - expected) < 0.05
`;

const ODE_T2 = `import numpy as np
from src.gravity import circular_speed_toy, orbit_drift, turn_angle

def test_toy_circular_speed():
    # G = M = 1, radius 5: speed is sqrt(1/5) = sqrt(0.2).
    assert np.isclose(circular_speed_toy(5.0), np.sqrt(0.2), atol=1e-15)

def test_exact_circular_speed_keeps_the_radius():
    drift = orbit_drift(r=5.0, v=np.sqrt(0.2), dt=0.01, steps=7000)
    assert drift < 1e-9

def test_the_rounded_speed_does_not():
    # 0.447 is 0.05% slow, so the orbit is a slight ellipse. This is expected.
    drift = orbit_drift(r=5.0, v=0.447, dt=0.01, steps=7000)
    assert 5e-3 < drift < 2e-2

def test_turn_angle_matches_the_analytic_formula():
    # sin(delta/2) = 1 / (1 + r_p v^2 / (G m)), with G = 1 and m = 0.05.
    for v, rp, expected_deg in [(0.4, 0.121, 92.3), (0.6, 0.192, 49.6), (0.6, 0.382, 30.9)]:
        assert abs(turn_angle(v, rp, m=0.05) - expected_deg) < 1.0
`;

export const ODE_GUIDE: Guide = {
  slug: 'gravitational-slingshot',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'ursina'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/solvers.py', 'Euler, midpoint, RK4 and adaptive RK45 behind one interface'],
    ['src/convergence.py', 'the order study'],
    ['src/gravity.py', 'acceleration, orbits and the analytic turn angle'],
    ['src/flyby.py', 'the slingshot: planet on rails, probe, velocity gain'],
    ['src/search.py', 'find launch conditions that reach the target'],
    ['src/viewer.py', '3D solar system with trails'],
    ['tests/test_ode.py', 'the checks'],
    ['figures/', 'convergence and energy drift plots'],
  ],
  words: [
    ['State vector', 'all the numbers describing the system at one moment, stacked into one array'],
    ['Order of accuracy', 'how fast the error shrinks as the step shrinks: halve the step, and a fourth-order method is 16 times more accurate'],
    ['Adaptive step', 'choosing the step size automatically from an error estimate'],
    ['Energy drift', 'how much total energy changes over a long run; the honest measure of a solver'],
    ['Gravity assist', 'gaining speed in the Sun\'s frame by turning in the planet\'s frame'],
  ],
  steps: [
    S(
      'Write the checks for the solvers',
      'This solver is the engine for every project after this one. Its accuracy has to be measured, not assumed, and the test does the measuring.',
      [
        'Open **tests/test_ode.py** and paste the code below. Run it. It fails.',
        'The test problem: y\' = -y with y(0) = 1, whose exact answer at t = 1 is 1/e.',
        'The second check is the important one: it fits the slope of error against step size on log-log axes and demands 1, 2 and 4.',
        'On paper: take one Euler step of size 0.1 from y = 1. Write down the answer and the exact value.',
      ],
      'python -m pytest -q tests/test_ode.py',
      'A red **ModuleNotFoundError** for src.solvers.',
      'Your Euler step gives 0.9; the exact value is 0.904837. That error of 0.0048 is what the order study is about.',
      ODE_T1,
    ),
    S(
      'Write Euler and midpoint',
      'Two methods, one interface. Everything after this plugs into the same signature.',
      [
        'Open **src/solvers.py**. Define the interface: {{solver(f, y0, t_end, dt)}} where f(t, y) returns the derivative array.',
        'Euler: {{y + dt * f(t, y)}}.',
        'Midpoint: evaluate f at the start, step half way, evaluate again, and use that second derivative for the full step.',
        'Run the first check only; the order check will still fail for RK4.',
      ],
      'python -m pytest -q tests/test_ode.py -k small_step',
      'The small-step check passing for Euler and midpoint.',
      'Keep the solvers free of any knowledge of gravity or anything else. A solver that knows about your problem cannot be reused, and reuse is the whole point.',
    ),
    S(
      'Write RK4 and measure all three orders',
      'RK4 looks four times inside each step. The order study is where you see what that buys you.',
      [
        'Add RK4: k1 at the start, k2 and k3 at the half step, k4 at the end, combined as {{dt/6 * (k1 + 2 k2 + 2 k3 + k4)}}.',
        'Open **src/convergence.py**. For each solver, compute the error at four step sizes and fit the log-log slope.',
        'Plot all three on one figure and save to **figures/convergence.png**.',
      ],
      'python -m pytest -q tests/test_ode.py',
      'VERIFIED: **2 passed**, with fitted slopes within 0.05 of 1.0, 2.0 and 4.0.',
      'If RK4 gives a slope near 5 at tiny steps, you have hit the floating-point floor where the error stops shrinking. Keep your steps large enough to stay above it.',
    ),
    S(
      'Add an adaptive step',
      'Real problems change pace. An adaptive solver takes small steps during a close flyby and large ones in between.',
      [
        'Add RK45: take a step two ways, use the difference as an error estimate, and accept or shrink the step accordingly.',
        'Run it on a highly eccentric orbit and plot the step size against time: it must drop sharply at closest approach.',
        'Compare the number of function evaluations against fixed-step RK4 at the same accuracy.',
      ],
      'python -m src.convergence',
      'A step-size history with a deep dip at perihelion, and fewer evaluations than fixed-step RK4 for the same accuracy.',
      'That step-size plot is the most convincing figure in the project. It shows the solver reacting to the physics without being told.',
    ),
    S(
      'Build gravity and test the orbit',
      'Now the solver meets a real system, and conservation laws become your test.',
      [
        'Add the code below to the tests. Open **src/gravity.py**.',
        'Write the acceleration: sum over bodies of {{G m (r_body - r) / |r_body - r|^3}}, with G = 1.',
        'Write {{circular_speed_toy(r)}} = sqrt(G M / r) and {{orbit_drift(r, v, dt, steps)}} returning the largest change in radius.',
        'Run the checks. Note that the third one expects the rounded speed 0.447 to drift, on purpose.',
      ],
      'python -m pytest -q tests/test_ode.py',
      'VERIFIED: **6 passed**. With the exact speed sqrt(0.2) the drift is under 1e-9; with 0.447 it is about 0.0095, which is a real ellipse and not a bug.',
      'That third test is there so you never chase a bug that is actually a rounded input. Keep it.',
      ODE_T2,
    ),
    S(
      'Measure energy and angular momentum drift',
      'The deepest test of a solver: does it conserve what physics says must be conserved?',
      [
        'Compute total energy and angular momentum at every step.',
        'Plot their drift over 100 orbits for Euler, RK4 and leapfrog at the same step size.',
        'Report the drift as a fraction of the initial value in your README.',
      ],
      'python -m src.gravity',
      'Euler losing energy steadily, RK4 drifting slowly, and leapfrog oscillating without a trend.',
      'Leapfrog is less accurate per step than RK4 but conserves energy structurally. That trade-off is why orbital codes often use it, and it is worth a line in your README.',
    ),
    S(
      'Verify the turn angle before building the flyby',
      'The slingshot has an analytic answer for how far the probe turns. Check it before you trust the simulation.',
      [
        'Write {{turn_angle(v, rp, m)}} from the formula sin(delta/2) = 1/(1 + r_p v^2 / (G m)), in degrees.',
        'Run the three cases in the test and compare with the simulated deflection with the Sun switched off.',
        'Record both in your README.',
      ],
      'python -m pytest -q tests/test_ode.py',
      'VERIFIED: the analytic angles are 92.3, 49.6 and 30.9 degrees for the three cases, and your simulation should land within about 2 degrees of each.',
      'Switch the Sun off for this test. With the Sun on, its pull changes the geometry and you are no longer testing what you think you are.',
    ),
    S(
      'Build the flyby and check the speed gain',
      'The physics that makes the project worth doing, and the limit that proves you understand it.',
      [
        'Open **src/flyby.py**. Put the planet on rails: a circle it follows at constant speed, unaffected by the probe.',
        'Launch the probe past it and record the speed before and after, in the Sun\'s frame.',
        'Check two things: the speed in the planet\'s frame is unchanged by the flyby (to within a tolerance you state), and the gain in the Sun\'s frame never exceeds twice the planet speed.',
      ],
      'python -m pytest -q tests/test_ode.py',
      'A speed gain that is positive, below twice the planet speed, and matches the frame argument.',
      'If you see a gain larger than twice the planet speed, your planet is being accelerated by the probe, which breaks the on-rails assumption and invents energy.',
    ),
    S(
      'Search for a launch that reaches the target',
      'Now the simulation is a tool: you are asking it a question rather than watching it.',
      [
        'Open **src/search.py**. Pick a target distance and sweep launch angle and speed.',
        'Record which combinations arrive, and plot the successful region.',
        'Then refine with a simple optimiser to find the launch that arrives with the least fuel, defined as the smallest launch speed.',
      ],
      'python -m src.search',
      'A map of successful launch conditions with a clear band, and a best launch identified.',
      'The successful region usually looks like a narrow curved band. That shape is the real content: a launch window.',
    ),
    S(
      'Build the 3D viewer',
      'Watching the probe whip past the planet and speed up is the moment the physics becomes obvious.',
      [
        'Open **src/viewer.py**. Draw the Sun, the planet on its circle, and the probe with a fading trail, in Ursina.',
        'Show speed in both frames on screen, so the viewer can see one stay constant while the other jumps.',
        'Let the user change launch angle with the arrow keys and relaunch.',
      ],
      'python -m src.viewer',
      'A 3D flyby where the Sun-frame speed jumps and the planet-frame speed does not.',
      'Showing both speeds at once is the single best teaching device in this project. Do not leave it out.',
    ),
    S(
      'Write it up',
      'The convergence orders and the conservation plots are the deliverable.',
      [
        'README: the three measured orders, the adaptive step history, energy and angular momentum drift for three solvers, the turn angle validation, and the launch window map.',
        '**Limits**: planet on rails, no relativistic effects, toy units, and a single planet.',
        'Add the convergence and drift figures plus a screenshot.',
      ],
      null,
      'A README whose central table is the measured convergence orders.',
      'This solver gets reused in Stage 4. Document its interface properly now so you are not reading your own code in two months.',
    ),
  ],
  done: [
    'Measured convergence slopes are within 0.05 of 1, 2 and 4.',
    'With the exact circular speed sqrt(0.2) the orbit radius holds to under 1e-9.',
    'The analytic turn angles 92.3, 49.6 and 30.9 degrees are reproduced within 2 degrees.',
    'The flyby speed gain never exceeds twice the planet speed.',
  ],
  stuck: [
    ['RK4 shows order 1', 'Your k values are being evaluated at the wrong times, or you reused k1 where k2 belongs.'],
    ['The orbit spirals inward', 'Euler at too large a step. Check the drift test rather than guessing.'],
    ['The speed gain is enormous', 'The planet is responding to the probe. Keep it strictly on rails.'],
  ],
};

/* ====================================================== n3p2 Asteroid Deflection */
const DART_T1 = `import numpy as np
from src.deflect import delta_v, period_change

def test_delta_v_is_momentum_over_mass():
    # beta = 1 means no ejecta bonus: pure momentum transfer.
    dv = delta_v(m_spacecraft=570.0, v_impact=6140.0, m_asteroid=4.3e9, beta=1.0)
    assert np.isclose(dv, 570.0 * 6140.0 / 4.3e9, rtol=1e-12)

def test_beta_scales_linearly():
    a = delta_v(570.0, 6140.0, 4.3e9, beta=1.0)
    b = delta_v(570.0, 6140.0, 4.3e9, beta=3.0)
    assert np.isclose(b / a, 3.0, rtol=1e-12)

def test_dart_period_change_matches_the_published_value():
    # Dimorphos: orbit radius about 1190 m, period about 11.92 h.
    # The published period change is about 33 minutes.
    dv = delta_v(570.0, 6140.0, 4.3e9, beta=3.32)
    dT = period_change(dv, radius=1190.0, period=11.92 * 3600.0)
    assert 30.0 * 60.0 < dT < 36.0 * 60.0
`;

export const DART_GUIDE: Guide = {
  slug: 'asteroid-deflection',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'ursina'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/deflect.py', 'momentum transfer, beta, and the period change'],
    ['src/threat.py', 'an Earth-crossing orbit and the miss distance'],
    ['src/sweep.py', 'miss distance against impulse, direction and lead time'],
    ['src/shoot.py', 'the minimum impulse, by a shooting method'],
    ['src/viewer.py', '3D mission: approach, impact, shifted orbit'],
    ['tests/test_dart.py', 'the checks'],
  ],
  words: [
    ['Impulse', 'a sudden change in velocity, which is how a spacecraft impact is modelled'],
    ['Beta factor', 'the multiplier from ejecta thrown off the asteroid; beta = 1 means no bonus'],
    ['Lead time', 'how long before the predicted impact you act; the most important variable by far'],
    ['Shooting method', 'adjusting an input until the simulation lands on the answer you want'],
    ['Keyhole', 'a small region where a deflection sets up a worse return later'],
  ],
  steps: [
    S(
      'Write the checks for momentum transfer',
      'One formula, with one uncertain multiplier. Pin the formula down first so the uncertainty is in the right place.',
      [
        'Open **tests/test_dart.py** and paste the code below. Run it. It fails.',
        'The physics: a spacecraft of mass m hitting at speed v transfers momentum m v, so the asteroid speed changes by beta m v / M.',
        'On paper: for DART, 570 kg at 6.14 km/s into 4.3e9 kg with beta = 1. What is the speed change in millimetres per second?',
      ],
      'python -m pytest -q tests/test_dart.py',
      'A red **ModuleNotFoundError** for src.deflect.',
      'VERIFIED: with beta = 1 you get 0.814 mm/s. That is tiny, which is the whole point: it only matters because it acts for years.',
      DART_T1,
    ),
    S(
      'Write the deflection and reproduce DART',
      'A real mission with a published answer is the best validation you will ever get for free.',
      [
        'Open **src/deflect.py**. Write {{delta_v(m_spacecraft, v_impact, m_asteroid, beta)}}.',
        'Write {{period_change(dv, radius, period)}}: for a near-circular orbit the fractional period change is three times the fractional speed change.',
        'Run the checks, which require the DART case to land between 30 and 36 minutes.',
      ],
      'python -m pytest -q tests/test_dart.py',
      'VERIFIED: **3 passed**. With beta = 3.32 you get 2.70 mm/s and a period change of 33.2 minutes, matching the published value of about 33 minutes.',
      'Beta above 1 is not cheating. The ejecta blasted off the asteroid carry momentum away, pushing back harder than the spacecraft alone.',
    ),
    S(
      'Build the threat scenario',
      'An asteroid actually on course for Earth, propagated with the solver you already validated.',
      [
        'Open **src/threat.py**. Set up an Earth-crossing orbit using your Stage 3 solver, with the Sun as the central body.',
        'Add Earth on its orbit, and compute the miss distance at the encounter.',
        'Tune the initial conditions until the nominal case hits Earth.',
      ],
      'python -m src.threat',
      'A trajectory that intersects Earth at a known time.',
      'Use the adaptive solver here. A close encounter needs small steps, and a fixed step that is small enough everywhere will be painfully slow.',
    ),
    S(
      'Map miss distance against impulse and lead time',
      'The central result of planetary defence: acting early is worth far more than acting hard.',
      [
        'Open **src/sweep.py**. Apply an impulse at a chosen lead time, propagate, and record the miss distance.',
        'Sweep impulse magnitude, direction (along track, across track, radial) and lead time from months to decades.',
        'Plot miss distance against lead time for a fixed impulse, and report how close to linear it is.',
      ],
      'python -m src.sweep',
      'UNVERIFIED numbers, but the pattern is certain: miss distance grows roughly in proportion to lead time, and the along-track direction is by far the most effective.',
      'Along-track works best because it changes the orbital period, so the asteroid arrives early or late. A sideways push barely changes where the orbit goes.',
    ),
    S(
      'Solve the inverse problem',
      'Now the useful question: what is the smallest push that saves us, given how long we have?',
      [
        'Open **src/shoot.py**. For a target miss distance of one Earth radius, find the minimum impulse by a shooting method: guess, simulate, adjust.',
        'Use your own bisection from Stage 1 on the miss-distance function.',
        'Verify the answer by feeding it back through the forward simulation and confirming the requested miss to within 1%.',
      ],
      'python -m pytest -q tests/test_dart.py',
      'A minimum impulse that, fed back through the simulation, produces the requested miss distance within 1%.',
      'That feedback check is the whole validation. An optimiser that converges to a number is not evidence until the forward model agrees.',
    ),
    S(
      'Carry the beta uncertainty through',
      'The honest part of the project: your answer is only as good as the most uncertain number in it.',
      [
        'Take a plausible range for beta from the published DART analysis and cite it.',
        'For each lead time, report the required spacecraft mass across that beta range, not a single number.',
        'Plot required mass against lead time as a band rather than a line.',
      ],
      'python -m src.shoot',
      'A band, not a line: the required spacecraft mass with its uncertainty from beta alone.',
      'This is the figure a mission planner would actually read. A single line here would be misleading, because beta is genuinely not well known.',
    ),
    S(
      'Build the 3D mission viewer',
      'Two trajectories from one nudge is the clearest picture in planetary defence.',
      [
        'Open **src/viewer.py**. Draw the Sun, Earth\'s orbit, and the asteroid\'s orbit before and after the deflection.',
        'Animate the spacecraft approach and the impact, then show the two paths diverging to the encounter.',
        'Display the impulse, the lead time and the resulting miss distance on screen.',
      ],
      'python -m src.viewer',
      'A 3D mission where a 1 cm/s nudge visibly becomes a planet-radius miss.',
      'Exaggerate nothing. The honest version is more striking: the two orbits look identical for years and then separate.',
    ),
    S(
      'Write it up',
      'The DART validation plus the lead-time trade-off is the deliverable.',
      [
        'README: the DART reproduction with its numbers, the lead-time relationship, the minimum-impulse results with the feedback check, and the beta uncertainty band.',
        '**Limits**: impulsive deflection only, no asteroid shape or spin, two-body dynamics with no other planets, and beta taken from one mission.',
        'Add the lead-time plot and the required-mass band.',
      ],
      null,
      'A README that reports the DART reproduction and a lead-time trade-off chart.',
      'The practical conclusion deserves its own sentence: how many years of warning this method needs to work at all.',
    ),
  ],
  done: [
    'With beta = 1 the speed change is exactly momentum over mass.',
    'The DART case reproduces a period change of about 33 minutes with beta near 3.3.',
    'The minimum impulse, fed back through the forward model, gives the requested miss within 1%.',
    'Required spacecraft mass is reported as a band over the beta range.',
  ],
  stuck: [
    ['The deflection does nothing', 'Your impulse is applied at the encounter rather than years before. Lead time is everything.'],
    ['The shooting method will not converge', 'The miss distance is not monotonic in your impulse because the geometry flips. Bracket a smaller range first.'],
    ['The period change is ten times too big', 'Check you used three times the fractional speed change, not three times the speed change.'],
  ],
};

/* ====================================================== n3p3 Cholera and the Water Network */
const SIWR_T1 = `import numpy as np
from src.siwr import r0, simulate, reduces_to_sir

def test_r0_matches_the_hand_derivation():
    # R0 = beta_I / gamma + beta_W * xi / (gamma * delta)
    p = dict(beta_I=0.25, beta_W=0.5, gamma=0.25, xi=0.1, delta=0.2)
    assert np.isclose(r0(**p), 2.0, atol=1e-12)

def test_growth_threshold_agrees_with_r0():
    # Just above R0 = 1 the outbreak grows; just below it dies.
    base = dict(beta_W=0.5, gamma=0.25, xi=0.1, delta=0.2)
    up = simulate(beta_I=0.25, **base, days=60, i0=1e-4)
    down = simulate(beta_I=0.0, **{**base, 'beta_W': 0.2}, days=60, i0=1e-4)
    assert up['I'].max() > 1e-4
    assert down['I'].max() <= 1e-4 * 1.001

def test_without_water_it_is_exactly_sir():
    # With beta_W = 0 and xi = 0 the model must equal a standard SIR run.
    assert reduces_to_sir(tol=1e-9)
`;

export const SIWR_GUIDE: Guide = {
  slug: 'cholera-water-network',
  pip: ['numpy', 'scipy', 'pandas', 'pytest', 'matplotlib', 'pyvista'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/siwr.py', 'the SIWR model, R0, and the reduction to SIR'],
    ['src/phase.py', 'equilibria and the growth threshold'],
    ['src/network.py', 'several communities sharing a water network'],
    ['src/fit.py', 'fitting to a real outbreak, with a held-back period'],
    ['src/ident.py', 'the identifiability study'],
    ['src/intervene.py', 'chlorination, vaccination and sanitation at equal cost'],
    ['src/viewer.py', '3D town with wells, pipes and cases'],
    ['tests/test_siwr.py', 'the checks'],
    ['data/outbreak.csv', 'the published outbreak time series'],
  ],
  words: [
    ['Compartment model', 'a model that divides a population into groups and tracks flows between them'],
    ['SIWR', 'susceptible, infected, water, recovered: the W is what makes cholera different'],
    ['R0', 'the average number of new infections one case causes in a fully susceptible population'],
    ['Identifiability', 'whether the data can actually separate two parameters, or only their combination'],
    ['Held-back data', 'data you refuse to fit to, so you can test the fit honestly'],
  ],
  steps: [
    S(
      'Derive R0 on paper, then write the check',
      'R0 is not a formula to look up. Deriving it is how you understand why attacking the water works.',
      [
        'On paper: write the four SIWR equations. Susceptibles are infected by contact (beta_I) and by water (beta_W). Infected people shed into the water at rate xi, and bacteria decay at rate delta.',
        'Derive R0 as the sum of two routes: beta_I / gamma for person to person, and beta_W xi / (gamma delta) through the water.',
        'Open **tests/test_siwr.py** and paste the code below. Run it. It fails.',
      ],
      'python -m pytest -q tests/test_siwr.py',
      'A red **ModuleNotFoundError** for src.siwr.',
      'VERIFIED: with beta_I = 0.25, beta_W = 0.5, gamma = 0.25, xi = 0.1 and delta = 0.2, R0 is exactly 2.0. Check your derivation against that before writing code.',
      SIWR_T1,
    ),
    S(
      'Write the model, and prove it contains SIR',
      'A model that does not reduce to the simpler model it extends is wrong. This test catches a whole class of errors at once.',
      [
        'Open **src/siwr.py**. Write the four equations as a derivative function and solve it with your Stage 3 RK4.',
        'Write {{r0(...)}} from your derivation.',
        'Write {{reduces_to_sir(tol)}}: set beta_W and xi to zero, run both your model and a plain SIR, and compare.',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_siwr.py',
      '**3 passed**: R0 is exact, the growth threshold agrees with it, and the model reduces to SIR.',
      'If the SIR reduction fails, the usual cause is the water term still contributing through a non-zero initial W.',
    ),
    S(
      'Find the threshold numerically',
      'You derived R0 algebraically. Now confirm it is really the boundary, by simulation.',
      [
        'Open **src/phase.py**. Scan beta_W across a range and record whether the outbreak grows.',
        'Find the value where growth starts, and compare it with the beta_W that makes your R0 formula equal 1.',
        'Report the agreement as a percentage.',
      ],
      'python -m src.phase',
      'Numerical and algebraic thresholds agreeing to within about 1%.',
      'This is the moment your algebra and your code confirm each other. If they disagree, one of them is wrong and you now know to look.',
    ),
    S(
      'Build the water network',
      'Cholera does not spread evenly. It spreads along pipes, and that is why the geography matters.',
      [
        'Open **src/network.py**. Define several communities, each with its own SIWR compartments.',
        'Connect their water compartments along a graph with transport rates, and conserve water mass: what leaves one node arrives at another.',
        'Test conservation explicitly: with no decay and no shedding, total bacteria must stay constant to 1e-10.',
      ],
      'python -m src.network',
      'A conservation test passing to 1e-10, and cases appearing in downstream communities days after the upstream one.',
      'Mass conservation is the easiest thing to break in a network model and the easiest to test. Do not skip it.',
    ),
    S(
      'Fit to a real outbreak, keeping data back',
      'The step that makes this science: you fit on part of the data and test on part you never touched.',
      [
        'Put a published outbreak time series in **data/outbreak.csv** and cite its source in the README.',
        'Open **src/fit.py**. Fit the parameters to the first two thirds by least squares.',
        'Predict the final third and report the error there, separately from the fit error.',
        'Report parameter uncertainties from the covariance matrix.',
      ],
      'python -m src.fit',
      'UNVERIFIED: your fit, your outbreak. What must be reported is the error on the held-back third, separately.',
      'A fit error is not a prediction error. Reporting only the fit quality is the most common way epidemic models mislead.',
    ),
    S(
      'Run the identifiability study',
      'Two parameters that only ever appear multiplied together cannot be separated by the data, however good your optimiser is.',
      [
        'Open **src/ident.py**. Fix R0 and vary the split between the person-to-person and water routes, refitting each time.',
        'Plot the fit quality against that split: if it is nearly flat, the two routes are not identifiable from case data alone.',
        'Report the correlation matrix of your fitted parameters and name the worst pair.',
      ],
      'python -m src.ident',
      'A nearly flat curve, and a correlation near 1 or -1 for at least one pair.',
      'This is a real and well-known problem in cholera modelling. Finding it yourself, and saying so, is a stronger result than a confident fit.',
    ),
    S(
      'Compare interventions at equal cost',
      'The reason the project exists: which action bends the curve most for the same money.',
      [
        'Open **src/intervene.py**. Model chlorination (raising delta), vaccination (moving people out of susceptible), and sanitation (lowering xi).',
        'Give each the same budget using a cost per unit you state and cite.',
        'Report cases averted for each, with the uncertainty from your fitted parameters carried through.',
      ],
      'python -m src.intervene',
      'A ranked intervention table with uncertainty, where the ranking depends visibly on the water route strength.',
      'Make the dependence explicit: when the water route dominates, chlorination wins; when person-to-person dominates, vaccination does. That conditional answer is the honest one.',
    ),
    S(
      'Build the 3D town viewer',
      'The network is the insight. Seeing the pipes stain and the cases follow is what makes it obvious.',
      [
        'Open **src/viewer.py**. Draw the town in 3D: houses per community, wells, and pipes between them.',
        'Colour pipes and wells by bacterial concentration, and houses by infection level.',
        'Step through days with the case curve drawing underneath.',
      ],
      'python -m src.viewer',
      'A 3D town where contamination moves along pipes and cases appear downstream with a delay of days.',
      'That delay is the model\'s signature. If cases appear instantly everywhere, your transport rates are far too high.',
    ),
    S(
      'Write it up',
      'The held-back test and the identifiability finding are the content.',
      [
        'README: your R0 derivation, the SIR reduction, the numerical threshold agreement, the fit with its held-back error, the identifiability result, and the intervention ranking with its condition.',
        '**Limits**: no age structure, no seasonality, a synthetic network geometry, and parameters that are partly unidentifiable.',
        'Add the fit figure with the held-back period marked, and a screenshot.',
      ],
      null,
      'A README that reports prediction error on held-back data, not just fit quality.',
      'Cite the outbreak data source properly. Published epidemic series come with conditions and they matter.',
    ),
  ],
  done: [
    'R0 matches the hand derivation exactly for the test parameters (2.0).',
    'The numerical growth threshold agrees with R0 = 1 to about 1%.',
    'With the water route removed the model reproduces a standard SIR run to 1e-9.',
    'Bacteria mass is conserved on the network to 1e-10 with decay and shedding off.',
    'Fit quality is reported on a held-back third of the data.',
  ],
  stuck: [
    ['The outbreak explodes to infinity', 'Your water compartment has no decay, or you are adding shedding without dividing by a volume.'],
    ['The fit converges to absurd parameters', 'Add bounds, and fit on a log scale for rates. Also check your data is cases per day, not cumulative.'],
    ['SIR reduction fails', 'Set the initial water compartment to zero as well as the transmission rate.'],
  ],
};

/* ====================================================== n3p4 Beat the Superbug */
const BUG_T1 = `import numpy as np
from src.growth import logistic_exact, simulate_strains
from src.stiff import explicit_stability_limit, implicit_step

def test_single_strain_matches_the_logistic_curve():
    # No mutation, no drug: the analytic logistic solution.
    r, K, n0, t = 0.8, 1e9, 1e6, 10.0
    out = simulate_strains(r=[r], K=K, n0=[n0], mutation=0.0, drug=None, t_end=t, dt=1e-4)
    assert np.isclose(out[-1][0], logistic_exact(r, K, n0, t), rtol=1e-6)

def test_resistance_costs_growth():
    # The resistant strain must grow more slowly when no drug is present.
    out = simulate_strains(r=[0.8, 0.7], K=1e9, n0=[1e6, 1e6], mutation=0.0, drug=None, t_end=5.0, dt=1e-3)
    assert out[-1][0] > out[-1][1]

def test_explicit_euler_blows_up_past_its_limit():
    k = 1000.0
    limit = explicit_stability_limit(k)       # 2 / k
    assert np.isclose(limit, 2.0 / k, rtol=1e-12)
    y = 1.0
    dt = limit * 1.1
    for _ in range(200):
        y = y + dt * (-k * y)
    assert abs(y) > 1e6                        # diverged, as theory says

def test_implicit_step_is_stable_at_a_huge_step():
    y = 1.0
    for _ in range(200):
        y = implicit_step(y, k=1000.0, dt=1.0)
    assert abs(y) < 1e-6                       # decayed, not diverged
`;

export const BUG_GUIDE: Guide = {
  slug: 'beat-the-superbug',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'pyvista'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/growth.py', 'multi-strain logistic growth with mutation'],
    ['src/pk.py', 'drug concentration over time, and the kill rate'],
    ['src/stiff.py', 'the stability limit, and an implicit solver'],
    ['src/schedule.py', 'monotherapy, cycling and combination'],
    ['src/sensitivity.py', 'how the best schedule depends on the parameters'],
    ['src/viewer.py', '3D colony with strains coloured by resistance'],
    ['tests/test_bug.py', 'the checks'],
    ['figures/', 'stability, schedule and sensitivity plots'],
  ],
  words: [
    ['Carrying capacity', 'the population the environment can support; growth stops there'],
    ['Fitness cost', 'the growth a resistant strain gives up in exchange for resistance'],
    ['Minimum inhibitory concentration', 'the drug level needed to stop a strain growing'],
    ['Stiff system', 'one with very fast and very slow processes together, which forces tiny explicit steps'],
    ['Implicit step', 'solving for the new value rather than extrapolating to it; stable at large steps'],
  ],
  steps: [
    S(
      'Write the checks, starting with one strain',
      'The logistic curve has an exact solution. Build to that before any drugs or mutations exist.',
      [
        'Open **tests/test_bug.py** and paste the code below. Run it. It fails.',
        'The exact logistic solution: n(t) = K n0 e^(rt) / (K + n0 (e^(rt) - 1)).',
        'On paper: with r = 0.8 per hour, K = 1e9 and n0 = 1e6, roughly when does the population reach half of K?',
      ],
      'python -m pytest -q tests/test_bug.py',
      'A red **ModuleNotFoundError** for src.growth.',
      'Half of K is reached when e^(rt) = K/n0, so t = ln(1000)/0.8, about 8.6 hours. Knowing that in advance means you will spot a wrong simulation immediately.',
      BUG_T1,
    ),
    S(
      'Write multi-strain growth with mutation',
      'Several strains sharing one carrying capacity, with a trickle of mutation between them.',
      [
        'Open **src/growth.py**. Write {{logistic_exact}} and {{simulate_strains}}.',
        'All strains compete for the same capacity: each strain\'s growth is scaled by (1 - total / K).',
        'Mutation moves a small fraction from one strain to another each step, in both directions.',
        'Run the first two checks.',
      ],
      'python -m pytest -q tests/test_bug.py -k logistic or costs',
      'The logistic check matching to 1e-6 and the fitness cost check passing.',
      'Use the total population, not the strain population, in the capacity term. Getting that wrong lets strains grow past K together.',
    ),
    S(
      'Add the drug',
      'Pharmacokinetics in two lines: the concentration jumps at each dose and decays in between.',
      [
        'Open **src/pk.py**. At each dose time, add a fixed amount; between doses, decay exponentially with a published half-life, cited.',
        'Write a kill rate that rises with concentration relative to each strain\'s minimum inhibitory concentration.',
        'Plot concentration over a day with three doses, and mark the MIC of each strain on the same axes.',
      ],
      'python -m src.pk',
      'A sawtooth concentration curve crossing above and below the two MIC lines.',
      'The time spent above MIC is what matters clinically. Note it in your README: it is the quantity dosing schedules are designed around.',
    ),
    S(
      'Demonstrate stiffness and measure the limit',
      'The numerical lesson of the project: with a fast-decaying drug and slow-growing bacteria, an explicit solver is forced into tiny steps.',
      [
        'Open **src/stiff.py**. For the test problem y\' = -k y, derive the explicit Euler stability limit dt < 2/k on paper.',
        'Write {{explicit_stability_limit(k)}} and confirm by running just above it and watching it diverge.',
        'Measure the largest stable step for your full model and report it.',
      ],
      'python -m pytest -q tests/test_bug.py',
      'VERIFIED: for k = 1000 the limit is dt = 0.002, and at dt = 0.0022 the explicit solution diverges within 200 steps.',
      'Explicit Euler does not become slightly wrong past the limit; it becomes infinite. That difference is worth seeing once with your own eyes.',
    ),
    S(
      'Write the implicit solver',
      'The fix. Harder per step, unconditionally stable, and the reason stiff solvers exist.',
      [
        'Write {{implicit_step(y, k, dt)}} for the linear test case by solving for the new value directly: {{y_new = y / (1 + k dt)}}.',
        'For the full nonlinear model, use a backward Euler step with a Newton solve, reusing the Newton you wrote in Stage 1.',
        'Verify the implicit solver against the explicit one at a step small enough for both, to within 1e-6, and time both for the same accuracy.',
      ],
      'python -m pytest -q tests/test_bug.py',
      '**4 passed**. The implicit solver stays stable at dt = 1.0 where the explicit one needs 0.002.',
      'That is a factor of 500 in step size. Report the actual speed ratio at matched accuracy, since the implicit step costs more per step.',
    ),
    S(
      'Side lab: predator and prey',
      'A short detour covering Lotka-Volterra and phase-plane analysis, which the old curriculum taught as its own project.',
      [
        'Write the two Lotka-Volterra equations and solve them with your RK4.',
        'Plot the phase portrait: prey against predators. The orbits should be closed loops.',
        'Check the conserved quantity of the classic model numerically, and report how much it drifts with RK4 against Euler.',
        'Then add a carrying capacity for the prey and see the closed loops become a spiral into a fixed point.',
      ],
      'python -m src.growth',
      'Closed loops for the classic model, and a spiral to a fixed point once prey have a carrying capacity.',
      'The conserved quantity drifting badly with Euler and barely with RK4 is the clearest demonstration of solver quality you will see all stage.',
    ),
    S(
      'Search over schedules',
      'The decision the project exists to inform: give one drug, alternate them, or give both.',
      [
        'Open **src/schedule.py**. Implement monotherapy, cycling at several periods, and combination therapy at half dose each.',
        'Run each for 30 days and record the total population and the resistant fraction at the end.',
        'Report which wins, and by how much.',
      ],
      'python -m src.schedule',
      'UNVERIFIED: your parameters, your answer. What must be reported is both numbers, since a schedule can lower the total while breeding resistance.',
      'Reporting only total population would hide the thing the project is about. Resistant fraction belongs next to it every time.',
    ),
    S(
      'Run the sensitivity analysis',
      'The result is only meaningful inside a stated range of assumptions. This step finds that range.',
      [
        'Open **src/sensitivity.py**. Vary the mutation rate and the fitness cost over plausible published ranges, cited.',
        'For each combination, record which schedule wins.',
        'Plot a map of the winning schedule across that parameter space.',
      ],
      'python -m src.sensitivity',
      'A map showing regions where different schedules win, rather than one global answer.',
      'That map is the honest result. A single "cycling is best" claim would be false outside part of the space, and the map shows where.',
    ),
    S(
      'Build the 3D colony viewer',
      'Watching a resistant patch appear and take over is the picture that explains resistance to anyone.',
      [
        'Open **src/viewer.py**. Draw the colony in 3D as a cloud of cells, coloured by strain.',
        'Animate it over the treatment course, with the drug concentration shown as a bar.',
        'Show total population and resistant fraction on screen.',
      ],
      'python -m src.viewer',
      'A 3D colony where the sensitive strain collapses and a differently coloured resistant patch grows.',
      'Spatial structure is not in your equations, so the 3D layout is illustrative. Say so on screen or in the README.',
    ),
    S(
      'Write it up',
      'The stiffness demonstration and the sensitivity map are the deliverables.',
      [
        'README: the logistic validation, the measured stability limit, the implicit solver speed ratio, the schedule comparison with both metrics, and the sensitivity map.',
        '**Limits**: no spatial structure, no immune system, a well-mixed population, and parameters from a model organism.',
        'Add the stability, schedule and sensitivity figures.',
      ],
      null,
      'A README whose headline is the sensitivity map, not a single winning schedule.',
      'Do not present this as clinical advice. It is a dynamical systems study with real parameters, and saying so is what keeps it credible.',
    ),
  ],
  done: [
    'The single-strain run matches the analytic logistic solution to 1e-6.',
    'The explicit Euler stability limit is confirmed at 2/k, with divergence just above it.',
    'The implicit solver stays stable at a step 500 times larger, and agrees with the explicit one at matched accuracy to 1e-6.',
    'The schedule comparison reports total population and resistant fraction.',
    'The sensitivity map shows where each schedule wins.',
  ],
  stuck: [
    ['Populations go negative', 'Your step is too large for the explicit solver, or the kill rate exceeds 1 per step. Clip at zero and reduce the step.'],
    ['Strains grow past the carrying capacity', 'The capacity term is using the strain population instead of the total.'],
    ['Newton will not converge in the implicit step', 'Start it from the explicit prediction, and cap the iterations with a fallback to a smaller step.'],
  ],
};

export const GUIDES_V3_STAGE3: Record<string, Guide> = {
  n3p1: ODE_GUIDE,
  n3p2: DART_GUIDE,
  n3p3: SIWR_GUIDE,
  n3p4: BUG_GUIDE,
};
