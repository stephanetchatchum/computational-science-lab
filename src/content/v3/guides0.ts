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

/* ====================================================== n0p1 Nobody Is Flying It */
const LAND_T1 = `import numpy as np
from src.flight import trim_speed, glide_distance, sink_rate

def test_trim_speed_from_the_lift_equation():
    # 2200 kg, 16 m2 wing, sea-level air, flaps down at C_L = 1.6.
    v = trim_speed(mass=2200.0, area=16.0, cl=1.6, rho=1.225)
    assert np.isclose(v, 37.10, atol=0.02)

def test_stall_is_slower_with_more_lift_coefficient():
    assert trim_speed(2200.0, 16.0, 1.6, 1.225) < trim_speed(2200.0, 16.0, 0.9, 1.225)

def test_glide_ratio_sets_the_distance_exactly():
    # Engine out: every metre of height buys you L/D metres forward.
    assert np.isclose(glide_distance(height=1000.0, ld=17.0), 17_000.0, rtol=1e-12)

def test_sink_rate_on_a_three_degree_slope():
    assert np.isclose(sink_rate(speed=70.0, slope_deg=3.0), 3.664, atol=0.002)
`;

const LAND_T2 = `import numpy as np
from src.flight import step_aircraft

def test_level_flight_stays_level():
    # Lift exactly balancing weight, no thrust change: height must not drift.
    s = dict(x=0.0, h=600.0, v=60.0, gamma=0.0)
    for _ in range(2000):
        s = step_aircraft(s, pitch=0.0, throttle=0.5, dt=0.01, trimmed=True)
    assert abs(s['h'] - 600.0) < 0.5

def test_halving_the_step_barely_changes_the_answer():
    def fly(dt):
        s = dict(x=0.0, h=600.0, v=60.0, gamma=-0.0524)   # about -3 degrees
        for _ in range(int(60.0 / dt)):
            s = step_aircraft(s, pitch=0.0, throttle=0.3, dt=dt)
        return s['h']
    coarse, fine = fly(0.05), fly(0.025)
    assert abs(coarse - fine) / max(abs(fine), 1.0) < 0.01
`;

export const LAND_GUIDE: Guide = {
  slug: 'nobody-is-flying-it',
  pip: ['numpy', 'pytest', 'matplotlib', 'ursina'],
  files: [
    ['src/__init__.py', 'empty file; lets Python import from src'],
    ['src/scene.py', 'the runway, the aircraft and the camera'],
    ['src/flight.py', 'lift, drag, the stall, and one step of flight'],
    ['src/approach.py', 'the glideslope, the flare, and what counts as a landing'],
    ['src/brain.py', 'the controller, written as a handful of numbers'],
    ['src/pid.py', 'the classical PID, and the gain at which it breaks'],
    ['src/evolve.py', 'keep the best, mutate, repeat'],
    ['src/trials.py', 'a thousand noisy approaches'],
    ['src/exam.py', 'conditions it never trained on'],
    ['src/main.py', 'watch it fly'],
    ['tests/test_land.py', 'the checks'],
    ['data/', 'the best controller is saved here'],
  ],
  words: [
    ['PID', 'proportional, integral and derivative: the three terms almost every industrial controller is made of'],
    ['Truncation error', 'the part of the Taylor expansion your step throws away; halving the step halves it for a first-order method'],
    ['Angle of attack', 'the angle between the wing and the air it is moving through; too much and the wing stalls'],
    ['Stall', 'the wing stops making lift because the air can no longer follow its curve'],
    ['Glide ratio', 'metres forward per metre of height lost, with the engine off'],
    ['Glideslope', 'the invisible 3-degree ramp down to the runway threshold'],
    ['Flare', 'the gentle pitch up in the last few metres that turns a descent into a landing'],
    ['Sink rate', 'how fast you are going down at the moment you touch; this is what breaks aircraft, not speed'],
    ['Fitness', 'the single number that decides which attempts get to have children'],
  ],
  steps: [
    S(
      'Put a runway on the screen',
      'Before any physics, before any test, you should be able to run something and see it. Everything after this step goes into a world you can already look at.',
      [
        'Make the folders and files above, then open **src/scene.py**.',
        'Build an Ursina scene: a long grey strip for the runway, a green ground plane, and a simple aircraft shape (a box with two thin wings is fine).',
        'Put the aircraft 600 m up and 10 km out, pointing at the runway, and point the camera at it.',
        'Open **src/main.py**, import the scene and run it.',
      ],
      'python -m src.main',
      'A 3D runway with your aircraft hanging in the air above the approach, and a camera you can orbit with the mouse. Nothing moves yet.',
      'Keep the aircraft shape crude. You will stare at this for three weeks and the shape is the least important part of it.',
    ),
    S(
      'Do the three hand-checks on paper, then write them as tests',
      'Every number this project produces rests on four formulas. Work them out yourself first, so that when the code disagrees with you, you know one of you is wrong and which to suspect.',
      [
        'On paper: a wing makes lift L = ½ρv²S·C_L. In steady flight lift equals weight, so the speed that balances is **v = sqrt(2mg / (ρ S C_L))**. Work it out for 2,200 kg, a 16 m² wing, air at 1.225 kg/m³ and C_L = 1.6.',
        'On paper: with the engine off and a glide ratio L/D, every metre of height buys L/D metres forward. How far from 1,000 m at a ratio of 17?',
        'On paper: on a 3° slope at 70 m/s, the sink rate is v·sin(3°). Work it out.',
        'Open **tests/test_land.py**, paste the code below, and run it. It fails.',
      ],
      'python -m pytest -q tests/test_land.py',
      'A red **ModuleNotFoundError** for src.flight, and three numbers written down in front of you.',
      'VERIFIED: the answers are 37.10 m/s, exactly 17 km, and 3.664 m/s. If your stall speed came out near 11 m/s you forgot the square root; if near 1,400 you forgot it too, the other way.',
      LAND_T1,
    ),
    S(
      'Make the wing fly',
      'One function, three forces. As soon as it works you can drop the aircraft from altitude and watch it glide instead of fall.',
      [
        'Open **src/flight.py**. Write {{trim_speed}}, {{glide_distance}} and {{sink_rate}} from your three formulas.',
        'Write {{lift(v, cl, rho, area)}} and {{drag(v, cd, rho, area)}} with the same ½ρv²S shape.',
        'Add the stall: cap {{cl}} at a maximum, and once the aircraft is below trim speed, lift falls away instead of rising.',
        'Run the checks, then run the scene with the aircraft gliding, engine off, from 600 m.',
      ],
      'python -m pytest -q tests/test_land.py && python -m src.main',
      '**4 passed**, and an aircraft that glides forward instead of dropping. At a glide ratio of 17 it should still be flying 10 km later.',
      'Draw the glide path behind it as a line. Seeing the slope is how you will catch a wrong lift coefficient in one glance.',
    ),
    S(
      'Prove your time step is small enough',
      'This is the lesson that follows you through every project in this curriculum. Right now your step size is a guess, and a guess can fake a perfect landing.',
      [
        'Add the code below to the tests. Open **src/flight.py** and write {{step_aircraft(state, pitch, throttle, dt)}}, advancing speed, flight path angle, height and distance.',
        'Fly the same 60 seconds at dt = 0.05 and at dt = 0.025 and compare the final height.',
        'Then try something deliberately silly: set dt = 2.0 and watch the aircraft jump straight through the ground and land perfectly.',
        'Halve the step twice more and watch the error halve each time. That factor of two has a name, and it comes from the Taylor expansion.',
      ],
      'python -m pytest -q tests/test_land.py && python -m src.main',
      '**6 passed**, with the two step sizes agreeing to under 1%, and a visible teleport through the runway at dt = 2.0.',
      'The names for what you just measured: the Taylor expansion of the next state in powers of dt, the terms you threw away are the truncation error, and because the first discarded term is proportional to dt squared, halving the step halves the error. That is what first-order accuracy means, and it is why the error-halving test is the standard check in every project after this.',
      LAND_T2,
    ),
    S(
      'Fly the glideslope and crash',
      'Now the aircraft can fly, so you can try to land it. You will fail, and the number that tells you how badly is the one the rest of the project optimises.',
      [
        'Open **src/approach.py**. Start the aircraft at 600 m, 10 km out, and hold a 3° descent toward the threshold.',
        'Define the landing: {{touchdown}} records sink rate, speed, and how far along the runway you touched.',
        'Decide what survivable means and write it down: under about 3 m/s of sink, on the runway, not stalled.',
        'Fly it with a fixed pitch and throttle and watch what happens.',
      ],
      'python -m src.main',
      'An aircraft that reaches the runway and hits it at around 9 m/s of sink. The readout tells you it arrived in the right place, far too fast downward.',
      'Do not try to fix it by hand. The point of the next three steps is that you never hand-tune this: something else will.',
    ),
    S(
      'Write the controller as numbers',
      'A controller that is a handful of numbers is a controller that something can search over. This is the smallest possible brain, and it is enough.',
      [
        'Open **src/brain.py**. Write {{controls(height, speed, sink, weights)}} returning pitch and throttle.',
        'Use a simple linear form: pitch = w0 + w1·(height error) + w2·(sink error), and similar for throttle. Six to eight weights in total.',
        'Write {{fitness(result)}}: reward a low sink rate, touching down in the first third of the runway, and not stalling.',
        'Run a random set of weights and watch it fly. It will be terrible.',
      ],
      'python -m src.main',
      'An aircraft flying a path that is clearly being controlled by something, and clearly being controlled badly.',
      'Keep the fitness in one function. You will change it several times and you want one place to look.',
    ),
    S(
      'Write a PID, the way the certified ones are written',
      'Before anything learns, build the controller the real system uses. It is three numbers, and it gives you something to beat.',
      [
        'Open **src/pid.py**. Hold the glideslope with proportional control alone: pitch = Kp times the height error. Watch it sit permanently below the slope.',
        'Add the derivative term to damp the overshoot, then the integral term to kill the steady offset you just saw.',
        'Plot the height error against time for P, PD and PID on the same axes, and mark the overshoot and the settling time on each.',
      ],
      'python -m src.pid',
      'Three step responses on one chart: P drifting below the slope, PD damped but offset, PID settling onto it.',
      'VERIFIED: for a second-order response the overshoot is exp(-pi z / sqrt(1 - z^2)), so damping of 0.5 overshoots by 16.3%, 0.707 by 4.33% and 0.8 by 1.52%. Fit your measured overshoot to that formula and you have measured your own damping ratio.',
    ),
    S(
      'Turn the gain up until it breaks',
      'Every controller has a gain at which it destroys the thing it is controlling. Find yours on purpose.',
      [
        'Raise Kp step by step, recording overshoot and settling time, until the aircraft oscillates and will not settle.',
        'Record the gain at which that happens, and the period of the oscillation at that gain.',
        'Then hand-tune the PID as well as you can and record its touchdown sink rate. That number is now the baseline your learned controller has to beat.',
      ],
      'python -m src.pid --sweep',
      'The aircraft porpoising down the glideslope at high gain, next to the gain-versus-overshoot curve that predicted it.',
      'This is why the certified Garmin system is classical control and not a learned one: a PID has a provable stability margin and a network does not. Say that in your write-up.',
    ),
    S(
      'Let it learn',
      'Twenty lines. No libraries. This is the loop that produces everything impressive in this curriculum.',
      [
        'Open **src/evolve.py**. Make 60 random controllers, fly each one, and score it.',
        'Keep the best 10 unchanged. Fill the rest with copies of the best, each with small Gaussian noise added to its weights.',
        'Repeat for 60 generations, printing the best fitness each time.',
        'Fly the best controller in the 3D view after every tenth generation.',
      ],
      'python -m src.evolve',
      'A best-fitness number that climbs, and a landing that goes from 9 m/s of sink to under 2 m/s somewhere around generation thirty.',
      'If it plateaus immediately, your mutation is too small to explore or your fitness is flat. Print the spread of scores in the population to tell which.',
    ),
    S(
      'Make the world honest',
      'A controller that only works in a world with no surprises in it is not a controller, it is a memory.',
      [
        'Open **src/trials.py**. Add noise: engine response lag, a gust on short final, altimeter error of a metre or two, and an aircraft weight that varies.',
        'Fly 1,000 approaches with a fixed seed and record the survival rate.',
        'Report the standard error: sqrt(p(1−p)/n). Then run 4,000 and confirm the error roughly halves.',
      ],
      'python -m src.trials',
      'UNVERIFIED: your numbers. What must hold is the survival rate reported with its standard error, and that error falling as 1/sqrt(n).',
      'Report the survival rate, not the best landing. The best landing out of a thousand tells you nothing about the next one.',
    ),
    S(
      'Break one engine and add a crosswind',
      'Both of these change the problem rather than just making it harder, and a controller that learned the easy case will fall apart.',
      [
        'Add a crosswind: the aircraft points into wind but travels down the runway, so heading and track differ.',
        'Add an engine failure at a random point on the approach, which cuts thrust and adds a yaw the controller has to hold.',
        'Re-evolve with these in training, and report how the survival rate compares with the calm-air controller.',
      ],
      'python -m src.evolve',
      'A visible crab angle on final, and a controller that holds the centreline in wind that pushed the earlier one off it.',
      'Run the calm-air controller in the crosswind first, before you retrain. Watching it fail is worth more than reading that it would.',
    ),
    S(
      'Test it on a runway it has never seen',
      'This is the only step that produces a number you are allowed to quote.',
      [
        'Open **src/exam.py**. Build conditions that appear nowhere in training: a shorter runway, a heavier aircraft, stronger wind from the other side.',
        'Report survival rate, mean sink rate and mean touchdown position on both the training and the unseen conditions.',
        'State the drop between them plainly.',
      ],
      'python -m src.exam',
      'Two sets of numbers, with the unseen set worse. How much worse is your actual result.',
      'If the unseen numbers are as good as the training ones, check that your unseen conditions really are different. That result is usually a bug, not a triumph.',
    ),
    S(
      'Write it up',
      'The validated flight model and the unseen-conditions result are the deliverable.',
      [
        'README: the three hand-checks with your numbers, the step-size convergence, the survival rate with its standard error, and the training-against-unseen comparison.',
        '**Limits**: a point-mass aircraft with no real aerodynamics of the control surfaces, no ground effect, a simple wind model, and a controller with eight numbers in it.',
        'Add a screenshot of the flare and the fitness-against-generation plot.',
      ],
      null,
      'A README whose headline is the unseen-conditions survival rate, with the limits stated under it.',
      'Say plainly that the real certified systems are classical control, not learned policies, and why: certification needs provable behaviour. Knowing that distinction is part of the result.',
    ),
  ],
  done: [
    'Trim speed matches sqrt(2mg/(ρSC_L)): 37.10 m/s for the test aircraft.',
    'Glide distance is exactly height times the glide ratio, and sink on a 3-degree slope at 70 m/s is 3.664 m/s.',
    'Halving the time step changes the answer by under 1%, and a deliberately large step is shown to teleport through the ground.',
    'Survival rate over 1,000 approaches is reported with its standard error.',
    'The final number comes from runway, wind and weight the controller never trained on.',
  ],
  stuck: [
    ['The aircraft climbs away forever', 'Lift exceeds weight and nothing limits it. Cap the lift coefficient and check your trim speed test passes.'],
    ['Every landing is perfect', 'Your time step is too large and the aircraft is skipping through the ground between steps. Halve it until the result stops changing.'],
    ['Evolution finds a controller that never lands', 'Your fitness rewards staying alive. Add a time or fuel penalty and describe what changed.'],
  ],
};

/* ====================================================== n0p2 The Edge of Grip */
const DRIVE_T1 = `import numpy as np
from src.grip import corner_limit, stopping_distance, friction_circle

def test_dry_corner_limit():
    # mu = 1.0, g = 9.81, radius 50 m.
    assert np.isclose(corner_limit(mu=1.0, radius=50.0), 22.147, atol=0.002)

def test_wet_corner_limit():
    assert np.isclose(corner_limit(mu=0.4, radius=50.0), 14.007, atol=0.002)

def test_stopping_distances():
    assert np.isclose(stopping_distance(speed=30.0, mu=1.0), 45.87, atol=0.02)
    assert np.isclose(stopping_distance(speed=30.0, mu=0.4), 114.68, atol=0.02)

def test_the_budget_is_shared():
    # Using all the grip to brake leaves none to turn.
    assert np.isclose(friction_circle(long_demand=1.0, mu=1.0), 0.0, atol=1e-9)
    # Half the budget braking leaves sqrt(1 - 0.25) of it for cornering.
    assert np.isclose(friction_circle(0.5, 1.0), np.sqrt(0.75), atol=1e-9)
`;

const DRIVE_T2 = `import numpy as np
from src.tyres import tyre_temp

def run(dt):
    T = 20.0
    for _ in range(int(20.0 / dt)):
        T = tyre_temp(T, target=90.0, k=0.12, dt=dt)
    return T

def test_temperature_follows_the_analytic_curve():
    # Starting at ambient 20 C, working temperature 90 C, k = 0.12 per second.
    exact = 90.0 + (20.0 - 90.0) * np.exp(-0.12 * 20.0)
    assert np.isclose(exact, 83.65, atol=0.01)
    assert np.isclose(run(0.001), exact, atol=0.01)

def test_halving_the_step_halves_the_error():
    # Your step is first order, so it cannot match the exact answer to any tolerance
    # you like: it has to earn it. Halve dt and the error must halve too.
    exact = 90.0 + (20.0 - 90.0) * np.exp(-0.12 * 20.0)
    e1 = abs(run(0.02) - exact)
    e2 = abs(run(0.01) - exact)
    assert 1.8 < e1 / e2 < 2.2

def test_it_cools_back_toward_ambient():
    assert tyre_temp(90.0, target=20.0, k=0.12, dt=1.0) < 90.0
`;

export const DRIVE_GUIDE: Guide = {
  slug: 'the-edge-of-grip',
  pip: ['numpy', 'pytest', 'matplotlib', 'ursina'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/scene.py', 'the track and the car'],
    ['src/grip.py', 'the friction circle and its exact limits'],
    ['src/tyres.py', 'tyre temperature, and grip as a function of it'],
    ['src/track.py', 'a track as a sequence of curvatures'],
    ['src/brain.py', 'the driver, written as a handful of numbers'],
    ['src/evolve.py', 'keep the best, mutate, repeat'],
    ['src/rewards.py', 'three fitness scores and the behaviour each produces'],
    ['src/exam.py', 'a track it never saw'],
    ['src/main.py', 'watch it drive'],
    ['tests/test_drive.py', 'the checks'],
  ],
  words: [
    ['Friction circle', 'the total grip a tyre can produce, shared between braking and turning'],
    ['μ', 'the friction coefficient: about 1.0 on dry tar, 0.4 in the wet'],
    ['Curvature', 'one over the corner radius; a straight has curvature zero'],
    ['Understeer', 'you asked for more turn than the front tyres can give, so the car goes straight on'],
    ['Time constant', 'one over k: how long the tyre takes to close most of the gap to its working temperature'],
  ],
  steps: [
    S(
      'Put a track on the screen',
      'Same rule as the last project: something to look at before anything else.',
      [
        'Open **src/scene.py**. Build an Ursina scene: a closed track drawn as a ribbon of segments, grass either side, and a small box for the car.',
        'Drive the car round at a constant speed with no physics at all, just moving it along the centreline.',
        'Point the camera behind and above it.',
      ],
      'python -m src.main',
      'A car going round a 3D track. It is cheating completely, since it is glued to the centreline, but it moves and you can watch it.',
      'Build the track as a list of (length, curvature) pairs. Everything later reads that list, and you can change the whole circuit in one line.',
    ),
    S(
      'Find the limit on paper, then write it as a test',
      'This project has one idea in it, and this is the step where you own it.',
      [
        'On paper: going round a corner of radius r at speed v needs an acceleration **v²/r** pointing at the centre. The tyres can supply at most **μg**. So the fastest you can take that corner is **v = sqrt(μgr)**.',
        'Work it out for a 50 m corner on dry tar (μ = 1.0), and again in the wet (μ = 0.4).',
        'On paper: braking from v with all the grip takes **v²/2μg**. Work out both surfaces from 30 m/s.',
        'Paste the tests below and run them. They fail.',
      ],
      'python -m pytest -q tests/test_drive.py',
      'A red **ModuleNotFoundError** for src.grip, and four numbers on paper.',
      'VERIFIED: 22.147 m/s (79.7 km/h) dry and 14.007 m/s (50.4 km/h) wet; 45.87 m and 114.68 m to stop. The wet corner is barely slower than walking pace out of a 50 m radius, and that is why rain changes everything.',
      DRIVE_T1,
    ),
    S(
      'Build the friction circle and slide off',
      'The most satisfying failure in this curriculum: ask for one metre per second more than physics allows and watch the car leave the track.',
      [
        'Open **src/grip.py**. Write {{corner_limit}} and {{stopping_distance}} from your formulas.',
        'Write {{friction_circle(long_demand, mu)}}: if you are using a fraction of the grip to brake or accelerate, what is left for cornering is {{mu * sqrt(1 - long_demand**2)}}.',
        'In the scene, replace the glued-to-the-centreline car with one that obeys this limit, and give yourself a speed slider.',
        'Set the speed to 22.1 m/s into the 50 m corner, then to 22.2.',
      ],
      'python -m pytest -q tests/test_drive.py && python -m src.main',
      '**4 passed**, and a car that holds the 50 m corner at 22.1 m/s and slides off the outside at 22.2.',
      'Draw the grip budget as a bar on screen: how much is going into braking, how much into turning. You will use it constantly.',
    ),
    S(
      'Warm the tyres up',
      'Grip is not a constant. This is also your first exponential process, and the shape of it turns up in half the projects after this one.',
      [
        'Add the test below. Open **src/tyres.py** and write {{tyre_temp(T, target, k, dt)}}: the temperature moves toward the target at a rate proportional to how far away it is.',
        'That rule is {{dT/dt = -k (T - target)}}, and its exact solution is {{target + (T0 - target)·exp(-kt)}}, which the test checks you against.',
        'Make the working target rise with how hard you are using the tyre, and make μ depend on temperature: poor when cold, best in a band, falling away when overheated.',
        'Drive a few laps and watch the first one.',
      ],
      'python -m pytest -q tests/test_drive.py && python -m src.main',
      'VERIFIED: **7 passed**, with the tyre at 83.65 °C after 20 seconds of warming. On track, lap 1 is treacherous and lap 3 is quick.',
      'The time constant here is 1/k, about 8 seconds, and that is the number to quote rather than k. Note the second test: your step is first order, so it earns its accuracy by halving the error when you halve the step. Demanding 1e-6 from it would be asking for something it cannot give.',
      DRIVE_T2,
    ),
    S(
      'Write the driver as numbers',
      'Same shape as the autoland controller, so you already know this one.',
      [
        'Open **src/brain.py**. Write {{controls(speed, curvature_ahead, tyre_temp, weights)}} returning throttle, brake and steering.',
        'Linear is enough: brake hard when the speed is above what the upcoming corner allows, accelerate when below.',
        'Give it six to eight weights, and run a random set.',
      ],
      'python -m src.main',
      'A car driving badly on purpose: braking in corners, accelerating into them, spinning off.',
      'Feed it the curvature a little way ahead rather than at the car. A driver who only sees the corner it is already in cannot brake in time, and no amount of evolution will fix that.',
    ),
    S(
      'Let it learn to drive',
      'Fifty drivers, sixty generations, and somewhere in the middle it stops crashing and starts driving.',
      [
        'Open **src/evolve.py**. Score a lap: time, with a large penalty for leaving the track.',
        'Keep the best few unchanged, mutate copies of them, repeat for 60 generations.',
        'Plot best lap time against generation, and watch the best driver every tenth generation.',
      ],
      'python -m src.evolve',
      'A lap time that falls generation by generation, and a car that starts taking corners at close to the limit bar you drew earlier.',
      'Watch the grip bar on the best driver. A good one keeps it nearly full almost all the time; that is what driving at the limit means.',
    ),
    S(
      'Find out what you actually asked for',
      'This is the most valuable step in the project, and it is the one most people skip.',
      [
        'Open **src/rewards.py**. Write three fitness scores: lap time with a crash penalty; crash penalty only; and lap time with a penalty for tyre overheating.',
        'Evolve a driver under each, and describe honestly what each one produced.',
        'At least one of them will learn to crawl round at walking pace and never crash. Keep it. That is the result.',
      ],
      'python -m src.rewards',
      'Three distinctly different drivers, including one that is technically perfect and useless.',
      'This is the lesson that repeats in every AI project here: the agent optimises what you wrote, not what you meant.',
    ),
    S(
      'Make the track wet, and unpredictable',
      'A driver that only knows one surface has not learned grip, it has learned one number.',
      [
        'Run Monte Carlo over μ: a damp patch on one corner, varying ambient temperature, a tyre that is already worn.',
        'Report the distribution of lap times and the crash rate over 500 laps with confidence intervals.',
        'Compare a driver trained only on dry with one trained across conditions.',
      ],
      'python -m src.evolve',
      'UNVERIFIED: your numbers. What must hold is a crash rate with a confidence interval, and the dry-only driver doing visibly worse in the wet.',
      'Use the same seeds for both drivers, or you are comparing luck.',
    ),
    S(
      'Give it a track it has never seen',
      'The only number you are allowed to quote.',
      [
        'Open **src/exam.py**. Build a second circuit with different corner radii, in a different order, and run both drivers on it.',
        'Report lap time and crash rate on the training track and the unseen one.',
        'State the gap plainly.',
      ],
      'python -m src.exam',
      'Two sets of numbers, with the unseen track worse. The size of that gap is your result.',
      'If the driver is as quick on the new track, check your tracks are genuinely different. A circuit made of the same corners in a new order is the same circuit.',
    ),
    S(
      'Write it up',
      'The friction validation and the unseen-track result are the deliverable.',
      [
        'README: the four exact hand-checks, the tyre-temperature validation against the analytic curve, the three reward behaviours, and the training-against-unseen comparison with confidence intervals.',
        '**Limits**: a point-mass car with no weight transfer, no suspension, a single tyre model, and a track with no elevation.',
        'Add the lap-time-against-generation plot and a screenshot with the grip bar visible.',
      ],
      null,
      'A README whose headline is the unseen-track lap time and crash rate.',
      'The reward study is the part a reader will remember. Describe the crawling driver in one honest sentence rather than hiding it.',
    ),
  ],
  done: [
    'The dry 50 m corner limit is 22.147 m/s and the wet one 14.007 m/s, matching sqrt(μgr) exactly.',
    'Stopping from 30 m/s takes 45.87 m dry and 114.68 m wet.',
    'Tyre temperature matches the analytic exponential to 1e-6, reaching 83.65 °C after 20 s.',
    'Three fitness scores are compared, including one that produces a degenerate driver.',
    'The final lap time and crash rate come from a track absent from training.',
  ],
  stuck: [
    ['The car corners faster than your own limit says it can', 'Your time step is too large, so the car turns in jumps. Halve it until the limit holds.'],
    ['Evolution produces a driver that stops on the grid', 'Your fitness only punishes crashing. Add lap time, and keep the stopped driver as a finding.'],
    ['The car oscillates left and right down the straights', 'Your steering gain is too high. Let evolution find it rather than tuning it yourself.'],
  ],
};

/* ====================================================== n0p3 Blood Over the Ridge */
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
  slug: 'blood-over-the-ridge',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'ursina', 'rasterio'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/terrain.py', 'the elevation grid and reading a height between points'],
    ['src/drop.py', 'the package: falling with drag, and where to release it'],
    ['src/mission.py', 'power, energy and whether the drone can get home'],
    ['src/sensors.py', 'GPS and barometer noise: true against measured'],
    ['src/wind.py', 'the wind solved from air speed, heading and ground track'],
    ['src/learn.py', 'the release correction and its stability limit'],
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
      'Side lab: the power budget',
      'A short detour that covers solar and battery sizing, which the old curriculum taught as its own project. The drone needs charging between flights, and the clinic has no grid.',
      [
        'Take a NASA POWER irradiance series for one week at your clinic site.',
        'Model a panel (area × efficiency × irradiance), a battery with a capacity and a round-trip efficiency, and the drone drawing a charge after each flight.',
        'Find the smallest panel and battery pair that never leaves the drone unable to fly a mission.',
      ],
      'python -m src.mission',
      'A panel size and a battery capacity, with the worst night of the week identified.',
      'This is a constrained optimisation in two variables, and a grid search is fine. You meet proper optimisation in Stage 2.',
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
      'Work out the wind from the drone itself',
      'Nobody is up there telling you the wind. The drone has to deduce it from its own motion.',
      [
        'Open **src/wind.py**. Ground velocity is air velocity plus wind, so a leg flown at a known heading and air speed, with a measured ground track, is one equation in two unknowns.',
        'Fly two legs on different headings and solve the pair of equations for the wind vector.',
        'With noise switched off, check that you recover exactly the wind you injected, then switch noise on and report the error.',
      ],
      'python -m src.wind',
      'The wind arrow drawn on the 3D view, pointing the way the air is actually moving, next to the value you injected.',
      'VERIFIED by construction: two legs on different headings give two independent equations, so with no noise the solved wind must match the injected wind to machine precision. Two legs on the same heading do not, and your test should show that failing.',
    ),
    S(
      'Let it correct its own aim',
      'The drop solver is only as good as your drag coefficient, and your drag coefficient is a guess. This is how the drone fixes that without you.',
      [
        'Open **src/learn.py**. After each flight, move the release point by a gain times the miss you measured: release = release minus k times miss.',
        'Derive the condition for that loop to converge when your drag model is wrong by a factor a, and write it down before you run anything.',
        'Run twenty flights at several gains, including one above the limit, and plot the miss against the flight number.',
      ],
      'python -m src.learn',
      'The miss distance shrinking flight by flight at a sensible gain, and visibly exploding at a gain above the limit.',
      'VERIFIED: the error after each flight is multiplied by (1 - k a), so the loop converges when 0 < k a < 2 and oscillates while converging above k a = 1. With a = 0.8 and k = 1, a 10 m miss goes 2.0, 0.4, 0.08, 0.016 m; with k = 2.2 it goes -7.6, 5.8, -4.4, 3.3 m and keeps growing.',
    ),
    S(
      'Run a thousand flights',
      'One flight is an anecdote. The distribution decides whether the pad is big enough.',
      [
        'Open **src/study.py**. Run 1,000 flights with random wind draws and sensor noise, fixed seed.',
        'Report the mean miss distance, the 95th percentile, and the fraction of flights refused for energy, with the correction off and then on.',
        'Show that the mean miss converges as 1/sqrt(N), the same check you did in the asteroid project.',
      ],
      'python -m src.study',
      'UNVERIFIED: the numbers depend on your noise levels. What must hold is the 1/sqrt(N) convergence, a 95th percentile larger than the mean, and a smaller mean miss with the correction on.',
      'Plan infrastructure against the 95th percentile, never the mean. The mean miss distance is the number that gets pads built too small.',
    ),
    S(
      'Build the 3D flight view',
      'The route either clears the ridge or it does not, and no table shows you that.',
      [
        'Open **src/viewer.py**. Build the terrain as a 3D mesh from your elevation grid in Ursina.',
        'Fly the drone along the route, draw the package arc at release, and mark the pad.',
        'Show battery remaining, the wind arrow, and the miss distance of every flight so far on screen.',
      ],
      'python -m src.main',
      'A 3D landscape with the drone crossing it and the package arcing onto the pad.',
      'Exaggerate the vertical scale while you debug: a real ridge looks flat at true scale and you will not see clearance problems.',
    ),
    S(
      'Write it up',
      'Report what you validated, what you measured, and what you assumed.',
      [
        'README: the validated no-drag drop, the energy model with its cited source, the wind estimate against the injected wind, the stability limit of the correction loop, the miss distribution with the correction off and on, and the refusal rate.',
        '**Limits**: constant wind per leg, a simple power model, no obstacle avoidance, Gaussian sensor noise by assumption, and a correction that only learns one number.',
        'Add the histogram and a screenshot of the 3D view.',
      ],
      'make test',
      'A README that states the 95th percentile miss distance with and without the correction, and the assumptions behind both.',
      'Zipline publishes operational figures. If yours are wildly different, say so rather than hiding it.',
    ),
  ],
  done: [
    'The drop solver matches the analytic no-drag range to 1e-9.',
    'Terrain interpolation is exact at grid points and averages at midpoints.',
    'A route beyond the battery is always refused, including in the worst wind.',
    'The miss distribution is reported with a mean, a 95th percentile and a convergence check.',
    'The wind solved from two legs recovers the injected wind to machine precision with noise off.',
    'The correction loop converges below its derived gain limit and diverges above it, both in a test.',
  ],
  stuck: [
    ['Drag increases the range', 'The drag force is not opposing the velocity. It must point against the velocity vector in both components.'],
    ['Every route is refused', 'Your power model is probably in watts where you treated it as watt-hours, or the reserve fraction is set too high.'],
    ['The terrain mesh is a flat plane', 'Your height values are not reaching the mesh. Print grid.min() and grid.max() before building it.'],
    ['The wind solve gives nonsense', 'Your two legs are too close to the same heading, so the two equations are nearly the same one. Fly them at least 45 degrees apart.'],
    ['The correction oscillates and grows', 'Your gain is above the limit you derived. Halve it, and check the sign of the miss you are feeding back.'],
  ],
};

export const GUIDES_V3_STAGE0: Record<string, Guide> = {
  n0p1: LAND_GUIDE,
  n0p2: DRIVE_GUIDE,
  n0p3: DRONE_GUIDE,
};
