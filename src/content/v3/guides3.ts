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

/* ====================================================== n3p1 Voyager: Reach Neptune on One Tank */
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
from src.gravity import circular_speed_toy, orbit_drift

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
`;

const ODE_T3 = `from src.gravity import turn_angle

def test_turn_angle_matches_the_analytic_formula():
    # sin(delta/2) = 1 / (1 + r_p v^2 / (G m)), with G = 1 and m = 0.05.
    for v, rp, expected_deg in [(0.4, 0.121, 92.3), (0.6, 0.192, 49.6), (0.6, 0.382, 30.9)]:
        assert abs(turn_angle(v, rp, m=0.05) - expected_deg) < 1.0
`;

export const ODE_GUIDE: Guide = {
  slug: 'voyager-one-tank',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'ursina'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/solvers.py', 'Euler, midpoint and RK4 behind one interface (Go further: an adaptive step and leapfrog)'],
    ['src/convergence.py', 'the order study'],
    ['src/gravity.py', 'acceleration, orbits and orbital energy (Go further: energy drift and the analytic turn angle)'],
    ['src/flyby.py', 'the slingshot: planet on rails, probe, velocity gain'],
    ['src/search.py', 'the four-planet mission (Go further: the launch window search)'],
    ['src/viewer.py', '3D solar system, and the flyby with a trail'],
    ['tests/test_ode.py', 'the checks'],
    ['figures/', 'the convergence plot and the viewer screenshot, and the Go further plots'],
    ['src/main.py', 'runs the 3D view'],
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
      'Put the solar system on screen',
      'Draw it before you solve it. You need to see the planets on their circles, because the whole mission is about arriving where one of them happens to be.',
      [
        'Make the files above, then open **src/viewer.py**.',
        'Build an Ursina scene: the Sun, and four planets on circular orbits at the right relative radii, moving at the right relative speeds.',
        'Put a probe at Earth, pointing outward, not moving yet.',
        'Open **src/main.py**, import the scene, and run it.',
      ],
      'python -m src.main',
      'A 3D solar system with the planets going round at visibly different speeds, and your probe parked at Earth waiting to be launched.',
      'Use toy units: G = 1, Sun mass 1. Real SI numbers make everything either 1e11 or 1e-11 and hide your mistakes.',
    ),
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
      'A red **ImportError** (cannot import name euler: solvers.py exists from step 1 but is still empty).',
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
      'Euler and midpoint passing the small-step check. The test file also imports {{rk4}}, which is step 4: give it a placeholder that raises an error for now, so you see it fail on RK4 only.',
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
      'Real problems change pace. An adaptive solver takes small steps during a close flyby and large ones in between. You already have fixed-step RK4 from step 4; this Go further step lets the solver choose its own step.',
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
      'VERIFIED: **5 passed** (the 2 solver tests and these 3). With the exact speed sqrt(0.2) the drift is under 1e-9; with 0.447 it is about 0.0095, which is a real ellipse and not a bug.',
      'That third test is there so you never chase a bug that is actually a rounded input. Keep it.',
      ODE_T2,
    ),
    S(
      'Measure energy and angular momentum drift',
      'The deepest test of a solver: does it conserve what physics says must be conserved? You already have {{energy(s)}} from step 7; this Go further step uses it to test the solvers over 100 orbits.',
      [
        'Compute total energy and angular momentum at every step.',
        'Plot their drift over 100 orbits for Euler, RK4 and leapfrog at the same step size.',
        'Report the drift as a fraction of the initial value in your README.',
      ],
      'python -m src.gravity',
      'Euler gaining energy steadily (the orbit spirals outwards), RK4 drifting slowly, and leapfrog oscillating without a trend.',
      'Leapfrog is less accurate per step than RK4 but conserves energy structurally. That trade-off is why orbital codes often use it, and it is worth a line in your README.',
    ),
    S(
      'Verify the turn angle before building the flyby',
      'The slingshot has an analytic answer for how far the probe turns. You already have {{acceleration}} from step 5 and the flyby from step 6; this Go further step checks the turn against that answer.',
      [
        'Paste the code below at the bottom of **tests/test_ode.py** and run it: it fails until {{turn_angle}} exists.',
        'Write {{turn_angle(v, rp, m)}} in **src/gravity.py** from the formula sin(delta/2) = 1/(1 + r_p v^2 / (G m)), in degrees.',
        'Run the three cases in the test and compare with the simulated deflection with the Sun switched off.',
        'Record both in your README.',
      ],
      'python -m pytest -q tests/test_ode.py',
      'VERIFIED: **8 passed** (the 7 from the main path and this one). The analytic angles are 92.3, 49.6 and 30.9 degrees for the three cases, and your simulation should land within about 2 degrees of each.',
      'Switch the Sun off for this test. With the Sun on, its pull changes the geometry and you are no longer testing what you think you are.',
      ODE_T3,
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
      'VERIFIED: **7 passed** with your two flyby tests. A speed gain that is positive, below twice the planet speed, and matches the frame argument.',
      'If you see a gain larger than twice the planet speed, your planet is being accelerated by the probe, which breaks the on-rails assumption and invents energy.',
    ),
    S(
      'Search for a launch that reaches the target',
      'Now the simulation is a tool: you are asking it a question rather than watching it. You already have the many-probe rules and **search.py** from step 7; this Go further step maps the window to Jupiter\'s distance.',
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
      'Fly the whole mission',
      'One flyby is a trick. Four in a row, with the planets where they actually are, is a mission, and it is the reason Voyager exists.',
      [
        'First make the gravity rules take many probes at once (a state of shape (n, 4)), so hundreds of launches fly together.',
        'Put four planets on rails at the relative radii and periods of Jupiter, Saturn, Uranus and Neptune.',
        'Search over launch date and launch speed for a trajectory that passes each in turn and reaches the outermost. The window is a thin line: start from the planet phases the task cards give, or a random search will almost never find it.',
        'Report the total speed gained from flybys against the launch speed, and the travel time. The orbital energy ½v² − 1/r measures the gain fairly.',
        'Then shift the planet phases by a few months and show the same launch no longer works at all.',
      ],
      'python -m src.search',
      'A trajectory that reaches the outer planet on flybys alone, and the same launch failing completely once the alignment is wrong.',
      'That alignment is why the real mission launched in 1977: the four-planet geometry recurs roughly every 175 years. Your own search will show how narrow the window is.',
    ),
    S(
      'Build the 3D viewer',
      'Watching the probe whip past the planet and speed up is the moment the physics becomes obvious.',
      [
        'Open **src/viewer.py**. Draw the Sun, the planet on its circle, and the probe with a fading trail, in Ursina.',
        'Show speed in both frames on screen, so the viewer can see one stay constant while the other jumps.',
        'Let the user change launch angle with the arrow keys and relaunch.',
        'Finish with a short **README.md**: the question, the measured orders, the flyby speeds, the mission, a screenshot and one line of limits.',
      ],
      'python -m src.viewer',
      'VERIFIED: a 3D flyby where the Sun-frame speed jumps from 0.138 to 0.647 and the planet-frame speed barely moves (0.300 to 0.308). The README tells the story: orders 1.018, 2.032 and 4.035, **7 passed**, and a launch at 1.33 that reaches Neptune after 25.1 years because the flybys added 0.071 of launch speed (about 2.1 km/s).',
      'Showing both speeds at once is the single best teaching device in this project. Do not leave it out.',
    ),
    S(
      'Write it up',
      'The convergence orders are the deliverable. You already have a short README from step 8; this Go further step turns it into a full report.',
      [
        'README: the three measured orders and the mission, plus whatever Go further steps you did: the adaptive step history, energy and angular momentum drift for three solvers, the turn angle validation, and the launch window map.',
        '**Limits**: planet on rails, no relativistic effects, toy units, and a single planet in the viewer.',
        'Add the convergence figure and the screenshot, and the Go further figures if you made them.',
      ],
      null,
      'A README whose central table is the measured convergence orders.',
      'This solver gets reused in Stage 4. Document its interface properly now so you are not reading your own code in two months.',
    ),
  ],
  done: [
    'Measured convergence slopes are within 0.05 of 1, 2 and 4.',
    'With the exact circular speed sqrt(0.2) the orbit radius holds to under 1e-9.',
    'The flyby speed gain never exceeds twice the planet speed, and the planet-frame speed changes by under 5%.',
    'A launch at 1.33 passes Jupiter, Saturn and Uranus and reaches Neptune after 25.1 years; three months late, the same launch misses.',
    'The viewer shows the Sun-frame speed jump while the planet-frame speed barely moves.',
    'Go further: the analytic turn angles 92.3, 49.6 and 30.9 degrees are reproduced within 2 degrees.',
  ],
  stuck: [
    ['RK4 shows order 1', 'Your k values are being evaluated at the wrong times, or you reused k1 where k2 belongs.'],
    ['The orbit spirals inward', 'Euler at too large a step. Check the drift test rather than guessing.'],
    ['The speed gain is enormous', 'The planet is responding to the probe. Keep it strictly on rails.'],
  ],
};

/* ====================================================== n3p2 Landing on a Comet */
const COMET_T1 = `import numpy as np
from src.body import surface_gravity, escape_speed, gravity_at

# Comet 67P: published mass 9.982e12 kg, mean radius about 1650 m.
M, R = 9.982e12, 1650.0

def test_surface_gravity_and_escape_speed():
    assert np.isclose(surface_gravity(M, R), 2.447e-4, rtol=0.01)
    assert np.isclose(escape_speed(M, R), 0.899, rtol=0.01)

def test_shape_gravity_reduces_to_a_point_far_away():
    # A cloud of mass elements must look like a point mass from ten radii out.
    pts = np.random.default_rng(0).normal(0.0, R / 3, (400, 3))
    far = np.array([10 * R, 0.0, 0.0])
    a_shape = np.linalg.norm(gravity_at(far, pts, M))
    a_point = 6.674e-11 * M / (10 * R) ** 2
    assert abs(a_shape - a_point) / a_point < 0.01

def test_drop_from_one_metre_takes_about_ninety_seconds():
    g = surface_gravity(M, R)
    assert np.isclose(np.sqrt(2 * 1.0 / g), 90.4, rtol=0.02)
    assert np.isclose(np.sqrt(2 * g * 1.0), 0.0221, rtol=0.02)
`;

export const COMET_GUIDE: Guide = {
  slug: 'landing-on-a-comet',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'ursina'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/body.py', 'the comet: its shape, its spin, and the gravity it makes'],
    ['src/lander.py', 'propagation, touchdown detection and bouncing'],
    ['src/shoot.py', 'finding release conditions that reach the target'],
    ['src/sensitivity.py', 'Go further: how much a millimetre per second costs you'],
    ['src/viewer.py', '3D comet with the trajectory and the bounces'],
    ['src/main.py', 'watch the descent, and the landing that stays'],
    ['tests/test_comet.py', 'the checks'],
  ],
  words: [
    ['Escape speed', 'how fast you must be going to never come back; under 1 m/s here'],
    ['Restitution', 'how much speed a bounce keeps; 0 is a dead stop, 1 is a perfect bounce'],
    ['Shooting method', 'guess the release, simulate, see where it lands, adjust, repeat'],
    ['Spin phase', 'where the comet has rotated to; your landing site is moving under you'],
  ],
  steps: [
    S(
      'Put the comet on screen',
      'You cannot reason about this body from intuition, so look at it first. It is not a sphere, and that turns out to matter.',
      [
        'Make the files above, then open **src/body.py** and build an irregular shape: two overlapping lumps, like 67P, made from a cloud of mass elements.',
        'Open **src/viewer.py** and draw it in 3D, rotating at its published period.',
        'Mark a target landing region on one of the lumps.',
        'Open **src/main.py**, import the scene, and run it.',
      ],
      'python -m src.main',
      'A 3D two-lobed comet slowly rotating, with your target region marked and moving as it spins.',
      'Build it from mass elements rather than a mesh. Those elements are what you sum gravity over two steps from now.',
    ),
    S(
      'Work out how weak the gravity actually is',
      'These numbers decide everything else in the project, and most people do not believe them until they compute them.',
      [
        "On paper, with 67P's published mass of 9.982e12 kg and a mean radius of 1650 m: compute the surface gravity, GM/R².",
        'Compute the escape speed, sqrt(2GM/R), and convert it to km/h.',
        'Work out what a 100 kg lander weighs on the surface, in grams.',
        'Paste the tests below and run them.',
      ],
      'python -m pytest -q tests/test_comet.py',
      'A red **ImportError** (body.py exists from step 1 but is still empty; the tests also need {{gravity_at}}, which is step 3, so this file only goes green then), and three numbers that should surprise you.',
      'VERIFIED: the surface gravity is 2.45e-4 m/s², about 25 millionths of Earth. Escape speed is 0.90 m/s, which is 3.2 km/h, so a brisk walk gets you off it. A 100 kg lander weighs 0.0245 N, about what 2.5 g weighs on Earth.',
      COMET_T1,
    ),
    S(
      'Make gravity come from a shape, not a point',
      'Over a lumpy body the pull does not point at the centre, and that bends the descent in ways your orbital intuition gets wrong.',
      [
        'Open **src/body.py**. Write {{gravity_at(position, elements, total_mass)}}: sum the pull of every mass element.',
        'Verify it reduces to GM/r² at ten radii out, which the test checks for you.',
        'Draw the field as short arrows on a plane cutting through the comet, and look at where it stops pointing at the centre.',
      ],
      'python -m pytest -q tests/test_comet.py',
      '**3 passed**, and an arrow field that leans noticeably away from the centre near the neck between the two lobes.',
      'That lean is real. On 67P some regions have an effective downhill that points sideways relative to the local surface, which is deeply counter-intuitive and entirely correct.',
    ),
    S(
      'Drop something and wait',
      'The slowest exciting thing in this curriculum. A one-metre drop takes a minute and a half.',
      [
        'Open **src/lander.py**. Propagate the lander with an adaptive RK4 step (step doubling, written in this step), using the shape gravity.',
        'Detect touchdown against the surface and record the arrival speed.',
        'Drop it from 1 m and from 10 m, and compare the times and speeds against your hand calculations.',
      ],
      'python -m src.main',
      'VERIFIED: a drop from 1 m takes about 90 seconds and arrives at 0.022 m/s. From 10 m it takes about 286 seconds.',
      'If your drop takes a fraction of a second, Earth gravity has crept in. It is the easiest mistake here and the hardest to catch by eye.',
    ),
    S(
      'Make it bounce, the way Philae did',
      'The failure that defines this mission. A landing is a collision, and if it keeps even a little speed it leaves again.',
      [
        'Add a restitution coefficient: on contact the normal velocity reverses and is multiplied by it.',
        'Verify against the analytic result: bounce height is restitution squared times drop height.',
        'Now arrive at 0.5 m/s with a restitution of 0.5 and see how far the lander travels before it comes down again.',
      ],
      'python -m src.main',
      'A lander that touches down, rises for a very long time, and arrives somewhere else entirely, possibly on the other lobe.',
      'Philae did exactly this in November 2014: its harpoons failed, it bounced, rose for nearly two hours, bounced again, and came to rest in shadow where it could not charge. Your simulation should make that feel inevitable rather than unlucky.',
    ),
    S(
      'Solve the mission backwards',
      'Now the useful question: what release conditions put the lander in the target region, slowly enough to stay there?',
      [
        'Open **src/shoot.py**. Define success: first touchdown inside the target, under a stated speed, and still there an hour later. Start with a release a few hundred metres above the target: from kilometres up the lander arrives too fast and always bounces away, because nothing in this model brakes it.',
        'Search over release position and velocity with a shooting method, using the bisection you wrote in Stage 1.',
        'Verify by feeding the answer back through the forward simulation.',
      ],
      'python -m src.shoot',
      'A release condition that lands in the target and stays, confirmed by the forward run.',
      'Search in millimetres per second. The whole descent happens at walking pace, so a coarse step will stride straight over every solution you have.',
    ),
    S(
      'Find out how precise you have to be',
      'This is the result: the number that tells a mission planner whether the release can be executed at all.',
      [
        'You already have the release that hits from step 6, and you watched it land and stay in step 7. Open **src/sensitivity.py**. Perturb the release velocity by 1 mm/s in each direction and measure how far the landing site moves.',
        'Do the same for release position, and for the comet spin phase in degrees.',
        'Report metres of landing error per millimetre per second, and per degree of spin.',
      ],
      'python -m src.sensitivity',
      'Your numbers. A reference run gives about 0.75 m per mm/s from 100 m up and about 5.7 m per mm/s from 2 km up, plus about 8 m per degree of spin. A release as far out as Philae\'s (about 22 km) gives far more.',
      'Compare that with what a real spacecraft can execute. If the required precision is finer than that, the honest conclusion is that the mission needs anchoring rather than better aim, which is exactly what Rosetta concluded.',
    ),
    S(
      'Land on the target and stay there',
      'The finish: the release you solved for in step 6, flown with every bounce and replayed on screen. It touches down on the target and stays, which is the whole mission. Then a short write-up.',
      [
        'Open **src/main.py**. Fly the step 6 answer once, before the window opens: release 100 m above the target with the bisected push, with bounces, logged.',
        'Replay the whole run in 20 seconds on screen, and turn the target green once the lander has settled inside it.',
        'Change the release to 2 km up and watch the same aim bounce away, then set it back.',
        'README: the landing first, then the checks (hand numbers, **3 passed**, the drop, the bounce rule), then **Limits**, with a screenshot of the green target.',
      ],
      'python -m src.main',
      'VERIFIED: from 100 m up a push of about −4.53 mm/s touches down on the target after 757 s at 0.219 m/s, hops 7 more times, and settles 27.9 m from the centre, inside the 50 m target, which turns green. From 2 km up the first touchdown is on the target too, but at 0.658 m/s, and it comes to rest 483 m away.',
      'Say plainly that the Philae sequence is a qualitative reference, not a validation. You are not reproducing their trajectory; you are showing why that class of outcome was likely. Go further: sensitivity then measures how far a 1 mm/s aiming error moves the landing.',
    ),
  ],
  done: [
    "67P's surface gravity comes out at 2.45e-4 m/s² and escape speed at 0.90 m/s from published figures.",
    'Shape gravity reduces to GM/r² within 1% at ten radii.',
    'A 1 m drop takes about 90 s and arrives at 0.022 m/s.',
    'Bounce height matches restitution squared times drop height.',
    'The shooting solution is confirmed by the forward simulation: released 100 m up, the lander settles 27.9 m from the target\'s centre and the target turns green; from 2 km up it bounces away.',
    'Go further (optional): sensitivity in metres of landing error per mm/s of aim, per metre of release position, and per degree of spin.',
  ],
  stuck: [
    ['The lander falls in a fraction of a second', 'Earth gravity has crept in. Print the acceleration magnitude: it should be about 2.4e-4.'],
    ['The search never finds a landing', 'Your velocity steps are far too large for a body with a 0.9 m/s escape speed. Work in millimetres per second.'],
    ['The lander tunnels through the surface', 'Your adaptive solver is taking steps larger than the contact region. Cap the step size near the surface.'],
  ],
};

/* ====================================================== n3p3 Cholera: Stop It Before It Reaches the Town */
const SIWR_T1 = `import numpy as np
from src.siwr import r0, simulate, reduces_to_sir

def test_r0_matches_the_hand_derivation():
    # R0 = beta_I / gamma + beta_W * xi / (gamma * delta)
    p = dict(beta_I=0.25, beta_W=0.5, gamma=0.25, xi=0.1, delta=0.2)
    assert np.isclose(r0(**p), 2.0, atol=1e-12)

def test_growth_threshold_agrees_with_r0():
    # R0 = 2 grows; R0 = 0.4 dies out.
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
  slug: 'cholera-stop-it',
  pip: ['numpy', 'scipy', 'pandas', 'pytest', 'matplotlib', 'pyvista'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/siwr.py', 'the SIWR model, R0, and the reduction to SIR'],
    ['src/network.py', 'several communities sharing a water network'],
    ['src/fit.py', 'fitting to a real outbreak, with a held-back period'],
    ['src/intervene.py', 'chlorination, vaccination and sanitation at equal cost (Go further: the chlorine policies)'],
    ['src/phase.py', 'Go further: the growth threshold, found by simulation'],
    ['src/ident.py', 'Go further: the identifiability study'],
    ['src/viewer.py', '3D town with wells, pipes and cases'],
    ['tests/test_siwr.py', 'the checks'],
    ['data/outbreak.csv', 'the published outbreak time series'],
    ['src/main.py', 'the 3D viewer'],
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
      'Put the town on screen',
      'Draw the town and its water before any equations. Where the pipes go is the whole reason this disease behaves differently from the ones you know.',
      [
        'Make the files above (not the Go further ones yet), then open **src/viewer.py**.',
        'Build a 3D scene: nine small settlements, a well at each, and pipes joining them into a network.',
        'Draw a cluster of houses around each well, all healthy for now.',
        'Open **src/main.py**, import the scene, and run it.',
      ],
      'python -m src.main',
      'A 3D town with wells and pipes and nothing wrong with it yet.',
      'Lay the network out so some settlements sit downstream of others. That asymmetry is what makes the intervention question interesting.',
    ),
    S(
      'Derive R0 on paper, then write the check',
      'R0 is not a formula to look up. Deriving it is how you understand why attacking the water works.',
      [
        'On paper: write the four SIWR equations. Susceptibles are infected by contact (beta_I) and by water (beta_W). Infected people shed into the water at rate xi, and bacteria decay at rate delta.',
        'Derive R0 as the sum of two routes: beta_I / gamma for person to person, and beta_W xi / (gamma delta) through the water.',
        'Open **tests/test_siwr.py** and paste the code below. Run it. It fails.',
      ],
      'python -m pytest -q tests/test_siwr.py',
      'A red **ImportError**: cannot import name \'r0\' from \'src.siwr\' (the file exists but is empty).',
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
      'You derived R0 algebraically. You already have {{simulate}} and {{r0}} from step 3; this Go further step confirms that R0 = 1 is really the boundary, by simulation.',
      [
        'Make **src/phase.py** and open it. Set beta_I = 0.1 (with the other rates as in step 2), so the person route alone is below 1 and the water route decides. With beta_I = 0.25 the person route is already exactly 1 and the threshold would sit at beta_W = 0.',
        'Scan beta_W across a range and record whether the outbreak grows: start I tiny, and compare a late day with a later one, because the first days always dip while the water is still clean.',
        'Find the value where growth starts, and compare it with the beta_W that makes your R0 formula equal 1.',
        'Report the agreement as a percentage.',
      ],
      'python -m src.phase',
      'Numerical and algebraic thresholds agreeing to within about 1%: scan in steps of 0.01, then draw a straight line between the last β_W that dies and the first that grows, and report that crossing.',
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
      'VERIFIED: **4 passed**, with bacteria conserved to about 1.6e-15 (the test allows 1e-10), and cases appearing downstream days later: settlement 1 on day 36, the bottom one on day 65.',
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
      'Two parameters that only ever appear multiplied together cannot be separated by the data, however good your optimiser is. You already have {{fit}} and its covariance from step 5, and {{split_params}} from step 6; this Go further step shows the data cannot tell the two routes apart.',
      [
        'Make **src/ident.py** and open it. Fix R0 and vary the split between the person-to-person and water routes, refitting each time.',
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
        'Your fit cannot pin down how much of R0 goes through the water, so hold R0 at 2 and rank the actions for every water share from 0 to 1.',
        'Report cases averted for each, with the uncertainty from your fitted parameters carried through.',
      ],
      'python -m src.intervene',
      'VERIFIED: in the test town (water share 0.5), cases per 10,000 are 7,968 with nothing, 4,546 with chlorination, 3,579 with vaccination and 6,421 with sanitation. Chlorination overtakes vaccination once the water share passes about 0.57.',
      'Make the dependence explicit: when the water route dominates, chlorination wins; when person-to-person dominates, vaccination does. That conditional answer is the honest one.',
    ),
    S(
      'Decide where the chlorine goes',
      'The model is only worth building if something is decided by it. You have enough chlorine for two wells a day and nine settlements. You already have the network from step 4 and the equal-cost actions from step 6; this Go further step tests three ways to choose the wells.',
      [
        'Open **src/intervene.py**. Treating a well raises its bacterial decay rate sharply for several days.',
        'Write three policies: treat the wells with the most cases, treat the wells with the highest bacterial load, and treat the wells upstream of the densest settlements.',
        'Score all three over 200 outbreaks on identical seeds, reporting total cases with confidence intervals.',
      ],
      'python -m src.intervene',
      'UNVERIFIED: your numbers. What must hold is identical seeds across policies, and the a paired comparison of the policies. Which one wins depends on how fast water moves compared with the local outbreak: say which conditions favour treating upstream.',
      'Do not assume the intuitive policy loses: test it. In a reference run treating where the cases are won, because a settlement\'s own well is where its bacteria are; upstream treatment pays only when water moves fast compared with the outbreak.',
    ),
    S(
      'Build the 3D town viewer',
      'The network is the insight. Seeing the pipes stain and the cases follow is what makes it obvious.',
      [
        'Open **src/viewer.py**. Draw the town in 3D: houses per community, wells, and pipes between them.',
        'Colour pipes and wells by bacterial concentration, and houses by infection level.',
        'Step through days with the case curve drawing underneath.',
        'Finish with a short **README.md**: the checks, the town, the fit with its held-back error, the intervention answer, a screenshot and one line of limits.',
      ],
      'python -m src.viewer',
      'VERIFIED: a 3D town where the stain runs down the pipes (well 1 passes W = 0.001 on day 29, the bottom well on day 57) and the houses redden days later (settlement 1 on day 36, the bottom one on day 65). The README tells the story: R0 = 2.0, **4 passed**, fit error 9.00 and held-back error 4.15 on the synthetic outbreak, and chlorination beating vaccination only above a water share of about 0.57.',
      'That delay is the model\'s signature. If cases appear instantly everywhere, your transport rates are far too high.',
    ),
    S(
      'Write it up',
      'The held-back test and the intervention answer are the content. You already have a short README from step 7; this Go further step turns it into a full report.',
      [
        'README: your R0 derivation, the SIR reduction, the fit with its held-back error, and the intervention ranking with its condition, plus whatever Go further steps you did: the numerical threshold agreement, the identifiability result, and the chlorine policies.',
        '**Limits**: no age structure, no seasonality, a synthetic network geometry, and parameters that are partly unidentifiable.',
        'Add the fit figure with the held-back period marked, next to the screenshot you already have.',
      ],
      null,
      'A README that reports prediction error on held-back data, not just fit quality.',
      'Cite the outbreak data source properly. Published epidemic series come with conditions and they matter.',
    ),
  ],
  done: [
    'R0 matches the hand derivation exactly for the test parameters (2.0).',
    'With the water route removed the model reproduces a standard SIR run to 1e-9.',
    'Bacteria mass is conserved on the network to 1e-10 with decay and shedding off.',
    'Fit quality is reported on a held-back third of the data.',
    'The interventions are ranked at equal cost for every water share, with chlorination overtaking vaccination at about 0.57.',
    'The 3D town shows contamination running down the pipes and cases following days later, and a short README tells the story.',
    'Go further: the numerical growth threshold agrees with R0 = 1 to about 1%.',
  ],
  stuck: [
    ['The outbreak explodes to infinity', 'Your water compartment has no decay, or you are adding shedding without dividing by a volume.'],
    ['The fit converges to absurd parameters', 'Add bounds, and fit on a log scale for rates. Also check your data is cases per day, not cumulative.'],
    ['SIR reduction fails', 'Set the initial water compartment to zero as well as the transmission rate.'],
  ],
};

/* ====================================================== n3p4 The Drug Is Losing */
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
  slug: 'the-drug-is-losing',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'pyvista'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/growth.py', 'multi-strain logistic growth with mutation'],
    ['src/pk.py', 'drug concentration over time, and the kill rate'],
    ['src/stiff.py', 'the stability limit, and an implicit solver'],
    ['src/schedule.py', 'monotherapy, cycling and combination'],
    ['src/sensitivity.py', 'Go further: how the best schedule depends on the parameters'],
    ['src/viewer.py', '3D colony with strains coloured by resistance'],
    ['tests/test_bug.py', 'the checks'],
    ['figures/', 'stability, schedule and sensitivity plots'],
    ['src/main.py', 'the 3D viewer'],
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
      'Put the colony on screen',
      'Before any equations, watch a colony grow. You need the picture of unchecked growth before you can see what the drug does to it.',
      [
        'Make the files above, then open **src/viewer.py**.',
        'Build a 3D scene: a dish, and a cloud of points that doubles on a fixed timer with nothing stopping it.',
        'Run it and watch it fill the dish and keep going, which is already wrong.',
        'Open **src/main.py**, import the scene, and run it.',
      ],
      'python -m src.main',
      'A 3D colony growing without limit and filling the whole view, which is exactly what the carrying capacity in the next step fixes.',
      'Keep this unbounded version. Putting it beside the logistic one is the clearest way to see what a carrying capacity does.',
    ),
    S(
      'Write the checks, starting with one strain',
      'The logistic curve has an exact solution. Build to that before any drugs or mutations exist.',
      [
        'Open **tests/test_bug.py** and paste the code below. Run it. It fails.',
        'The exact logistic solution: n(t) = K n0 e^(rt) / (K + n0 (e^(rt) - 1)).',
        'On paper: with r = 0.8 per hour, K = 1e9 and n0 = 1e6, roughly when does the population reach half of K?',
      ],
      'python -m pytest -q tests/test_bug.py',
      'A red **ImportError**: cannot import name logistic_exact from src.growth (the file exists but is empty).',
      'Half of K is reached when e^(rt) = K/n0, so t = ln(999)/0.8, about 8.6 hours. Knowing that in advance means you will spot a wrong simulation immediately.',
      BUG_T1,
    ),
    S(
      'Write multi-strain growth with mutation',
      'Several strains sharing one carrying capacity, with a trickle of mutation between them.',
      [
        'Open **src/growth.py**. Write {{logistic_exact}} and {{simulate_strains}}.',
        'All strains compete for the same capacity: each strain\'s growth is scaled by (1 - total / K).',
        'Mutation moves a small fraction from one strain to another each step, in both directions.',
        'Step with RK4, which you built in Voyager: the logistic check wants agreement to 1e-6, and plain Euler is about 50 times too far off at this step size.',
        'In **src/stiff.py**, add placeholder {{explicit_stability_limit}} and {{implicit_step}} that raise {{NotImplementedError}}: the test file imports them at the top, so without them no test can even load.',
        'Run the first two checks.',
      ],
      'python -m pytest -q tests/test_bug.py -k "logistic or costs"',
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
      'A sawtooth concentration curve with both MIC lines marked, and the time above each MIC (with these numbers it never reaches the resistant strain\'s MIC: the level only rises and falls by a factor of 4, and the two MICs are 16 times apart).',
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
        'Verify the implicit solver against the explicit one at a step small enough for both (dt = 1e-6 over the first 0.1 h), to within 1e-6, and time both for the same accuracy.',
      ],
      'python -m pytest -q tests/test_bug.py',
      '**4 passed**. The implicit solver stays stable at dt = 1.0 where the explicit one needs 0.002.',
      'That is a factor of 500 in step size for stability, not accuracy: at dt = 1.0 the implicit answer is stable but far off. Report the actual speed ratio at matched accuracy; at tight accuracy the implicit solver can even be slower, and it wins when a looser answer is enough.',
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
      'VERIFIED with the cards\' numbers: after 30 days drug A alone leaves 8.77e+08 cells, cycling every day 1.53e+08, every 3 or 7 days about as many as one drug, and combination about 0.764 cells; every schedule\'s survivors are 100.00% resistant. Report both numbers, since a schedule can lower the total while breeding resistance.',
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
        'Open the same viewer with combination therapy, the schedule that won in step 7, and watch the dish empty.',
        'Write a short summary at the top of the README: the checks, the 30-day result with both numbers, the limits, and that this is not clinical advice.',
      ],
      'python -m src.viewer',
      'VERIFIED: with drug A alone the blue colony shrinks, then an orange patch takes over: by hour 24, 7.76e+08 cells, 99.9% resistant. With combination the dots thin to 16 by hour 6 and the dish is empty from hour 17, on the way to about 0.764 cells at day 30.',
      'Spatial structure is not in your equations, so the 3D layout is illustrative. Say so on screen and in the README.',
    ),
    S(
      'Write it up',
      'You already have a one-screen summary from step 8. This turns it into a full report, with the sensitivity map as the headline if you made one.',
      [
        'README: the logistic validation, the measured stability limit, the implicit solver speed ratio, the schedule comparison with both metrics, and the sensitivity map if you did Go further: sensitivity map.',
        '**Limits**: no spatial structure, no immune system, a well-mixed population, and parameters from a model organism.',
        'Add the concentration figure, and the phase and sensitivity figures from any Go further steps you did.',
      ],
      null,
      'A full README whose headline is the sensitivity map (if you made it), not a single winning schedule.',
      'Do not present this as clinical advice. It is a dynamical systems study with real parameters, and saying so is what keeps it credible.',
    ),
  ],
  done: [
    'The single-strain run matches the analytic logistic solution to 1e-6.',
    'The explicit Euler stability limit is confirmed at 2/k, with divergence just above it.',
    'The implicit solver stays stable at a step 500 times larger, agrees with the explicit one at a small step to 1e-6, and the speed ratio at matched accuracy is reported.',
    'The schedule comparison reports total population and resistant fraction: after 30 days drug A alone leaves 8.77e+08 cells, combination about 0.764, and every schedule\'s survivors are 100% resistant.',
    'The 3D colony viewer shows the drug losing (by hour 24 drug A alone leaves 7.76e+08 cells, 99.9% resistant) and combination winning (the dish is empty from hour 17), with a short README summary.',
    'Go further (optional): the predator and prey side lab, the sensitivity map showing where each schedule wins, and a full write-up.',
  ],
  stuck: [
    ['Populations go negative', 'Your step is too large for the explicit solver, or the kill rate exceeds 1 per step. Clip at zero and reduce the step.'],
    ['Strains grow past the carrying capacity', 'The capacity term is using the strain population instead of the total.'],
    ['Newton will not converge in the implicit step', 'Start it from the explicit prediction, and cap the iterations with a fallback to a smaller step.'],
  ],
};

export const GUIDES_V3_STAGE3: Record<string, Guide> = {
  n3p1: ODE_GUIDE,
  n3p2: COMET_GUIDE,
  n3p3: SIWR_GUIDE,
  n3p4: BUG_GUIDE,
};
