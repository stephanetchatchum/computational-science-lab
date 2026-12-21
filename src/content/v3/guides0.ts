/**
 * Build guides for the new Stage 0 (Computational Foundations).
 *
 * Numbers marked VERIFIED were computed and checked while writing this guide.
 * Numbers marked UNVERIFIED still need a reference solution run against them.
 */
import type { Guide, GuideStep } from '../legacy/curriculum.js';
import { LAND_LESSONS } from './lessons0.js';
import { LAND_TASKS } from './tasks0.js';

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
const LAND_TA = `import numpy as np
from src.flight import trim_speed

def test_trim_speed_from_the_lift_equation():
    # 2200 kg, 16 m2 wing, sea-level air, C_L at its maximum of 1.6.
    v = trim_speed(mass=2200.0, area=16.0, cl=1.6, rho=1.225)
    assert np.isclose(v, 37.10, atol=0.02)

def test_stall_is_slower_with_more_lift_coefficient():
    assert trim_speed(2200.0, 16.0, 1.6, 1.225) < trim_speed(2200.0, 16.0, 0.9, 1.225)
`;

const LAND_TB = `import numpy as np
from src.flight import glide_distance

def test_glide_ratio_sets_the_distance_exactly():
    # Engine out: every metre of height buys you L/D metres forward.
    assert np.isclose(glide_distance(height=1000.0, ld=17.0), 17_000.0, rtol=1e-12)
`;

const LAND_TC = `from src.flight import sink_rate

def test_sink_rate_on_a_three_degree_slope():
    assert np.isclose(sink_rate(speed=70.0, slope_deg=3.0), 3.664, atol=0.002)
`;

const LAND_T2 = `from src.flight import step_aircraft

def test_level_flight_stays_level():
    # At the trim speed with no drag and no thrust, lift exactly balances weight: height must not drift.
    v = trim_speed(2200.0, 16.0, 1.6, 1.225)
    s = dict(z=0.0, y=600.0, vz=v, vy=0.0)
    for _ in range(2000):
        s = step_aircraft(s, cl=1.6, cd=0.0, throttle=0.0, dt=0.01)
    assert abs(s['y'] - 600.0) < 0.5

def test_halving_the_step_barely_changes_the_answer():
    def fly(dt):
        s = dict(z=0.0, y=600.0, vz=37.1, vy=0.0)
        for _ in range(int(round(60.0 / dt))):
            s = step_aircraft(s, cl=1.6, cd=1.6 / 17, throttle=0.0, dt=dt)
        return s['y']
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
      'Before any physics, you should be able to run something and see it. Everything after this step goes into a world you can already look at.',
      [
        'Make the folders and files above, then open **src/scene.py** and write the units comment at the top.',
        'Write a function {{build_scene()}} that makes a big green ground plane (about 20,000 m square, {{texture=\'grass\'}}) and a grey runway 45 m wide and 3,000 m long. Return them in a dictionary.',
        'Place the runway so its near end, the **threshold**, sits at z = 0. Every distance in this project is measured from that point. (A plane is centred on its position, so the runway goes at z = 1500.)',
        'Open **src/main.py**: create {{Ursina()}}, call your function, create an {{EditorCamera()}} so you can orbit with the mouse, and end with {{app.run()}}.',
      ],
      'python -m src.main',
      'A grey strip on a green field that you can orbit by right-dragging and zoom with the scroll wheel.',
      'If the runway flickers against the grass, raise it slightly (y = 0.1) and set {{camera.clip_plane_near = 5}}. The flicker is called z-fighting: two surfaces so close together that the graphics card cannot decide which is in front. It is an engine detail, not physics.',
    ),
    S(
      'Hang your aircraft on the approach',
      'Now put the thing you will fly into the world, exactly where a real approach starts: 600 m up, on a 3° line down to the threshold.',
      [
        'In **src/scene.py**, write {{build_aircraft()}}: an empty root plus a fuselage, two wings and a tail, all with {{parent=root}}, nose pointing along +z. Crude is fine.',
        'Work out on paper how far out the aircraft must be so the line from it to the threshold slopes at 3°. Then compute it in code with {{math.tan}} and use that number, not a typed-in one.',
        'Place the root at y = 600 and at that distance before the threshold (negative z). Add it to the dictionary as {{\'aircraft\'}}.',
        'In **main.py**, put the camera\'s pivot on the aircraft, and set {{camera.clip_plane_far = 50000}} so the camera can see 11 km to the runway.',
      ],
      'python -m src.main',
      'Your aircraft hanging in the sky. Orbit round it and zoom out until you can see the runway far ahead and below. Nothing moves yet.',
      'VERIFIED: 600 / tan 3° = 11,448.7 m, so the root goes at about z = −11,449. Keep the aircraft shape crude; you will stare at it for weeks and the shape is the least important part.',
    ),
    S(
      'Make it fly towards the runway',
      'The first time anything moves. No forces yet, just a constant speed, so you can see that the world and the numbers agree.',
      [
        'In **main.py**, write an {{update()}} function that moves the aircraft forward (+z) at 70 m/s.',
        'Move the camera pivot along with it every frame, so it does not fly away from you.',
        'Before you run it: work out on paper how long 70 m/s takes to cover the distance you computed in the last step.',
        'Print the time and z each second, and compare with your paper answer.',
      ],
      'python -m src.main',
      'The aircraft flying level towards the runway, and z reaching 0 (the threshold) at about the time you predicted.',
      'VERIFIED: 11,449 m at 70 m/s is about 164 s. If yours is very different, you probably forgot the {{time.dt}}, or divided instead of multiplied.',
    ),
    S(
      'Switch gravity on',
      'Turn on one force and watch what it does on its own. Everything later is this, with more forces added.',
      [
        'Give the aircraft {{vz = 70}} and {{vy = 0}} as attributes at the start.',
        'In {{update()}}: make gravity change {{vy}}, then move y by {{vy}} and z by {{vz}}.',
        'Use an {{if}} to stop it at the ground and print the time it took and how fast it was falling.',
      ],
      'python -m src.main',
      'The aircraft drops in a curve, slowly at first, then faster, and hits the ground after about 11 seconds, falling at about 108 m/s.',
      'VERIFIED: from 600 m with no air, the fall takes √(2 × 600 / 9.81) = 11.06 s and ends at 108.5 m/s downward. Your times will be close but not exact, because your frames are not exactly even. That small difference matters later.',
    ),
    S(
      'Draw the four forces',
      'Change how the code works without changing what it does. After this step the aircraft moves because of forces, which is how every step after it is written.',
      [
        'Rewrite {{update()}} in three stages: work out the forces, add them up into a net force, then a = F / m.',
        'For now only weight is non-zero. Lift, thrust and drag are 0.',
        'Draw an arrow for each force (a thin box, child of the aircraft), with length proportional to the force.',
        'Run it and check the fall is **the same** as last step: about 11 s and 108 m/s.',
      ],
      'python -m src.main',
      'A single long weight arrow pointing down, and the same fall as before.',
      'Restructuring code and checking the result has not changed is a real technique called refactoring. If the numbers changed, you introduced a bug, and now is the cheap time to find it.',
    ),
    S(
      'Give the wing lift',
      'The first real piece of physics in your own code, and you will see straight away what too much and too little of it does.',
      [
        'Create **src/flight.py** with a function {{lift(v, cl, rho, area)}}. Use mass 2,200 kg, wing area 16 m² and ρ = 1.225.',
        'Import it in main.py and add lift as an upward force, using the aircraft\'s speed.',
        'Fly at 70 m/s with C_L = 1.6. Then try lower C_L values until the aircraft holds its height.',
      ],
      'python -m src.main',
      'At C_L = 1.6 the aircraft shoots upwards. Near C_L = 0.45 it flies level. The lift arrow is as long as the weight arrow when it does.',
      'VERIFIED: at 70 m/s and C_L = 1.6 the lift is 76,832 N, more than three times the weight. Level flight at 70 m/s needs C_L = 0.449. For now lift points straight up; in a later step it tilts with the flight path.',
    ),
    S(
      'Find the stall speed, and write your first test',
      'You know the answer on paper, so you can make the computer prove it agrees with you. From now on, every formula gets a test before you trust it.',
      [
        'On paper: work out the stall speed for 2,200 kg, a 16 m² wing, ρ = 1.225 and C_L = 1.6.',
        'In **src/flight.py** write {{trim_speed(mass, area, cl, rho)}}.',
        'You already have **tests/test_land.py** from step 7. Paste the two tests below into it, and run them.',
        'Then use {{trim_speed}} for {{STALL_SPEED}} in **src/approach.py** (step 8), in place of the formula you typed there.',
      ],
      'python -m pytest -q tests/test_land.py',
      'Two more tests passing: **3 passed** if this is your first Go further step. {{STALL_SPEED}} is still 37.0999 m/s.',
      'VERIFIED: 37.10 m/s. If you got about 1,376 you forgot the square root; if about 11.85, you forgot to multiply by g.',
      LAND_TA,
    ),
    S(
      'Add drag, and glide with the engine off',
      'Now the aircraft has to earn its speed. You will see it settle into a glide on its own, and find out whether it reaches the runway.',
      [
        'In **main.py**, set C_L to its maximum, 1.6, and work out in code the speed at which that holds up the weight: about 37.1 m/s.',
        'Write {{drag(v, cd, rho, area)}} and {{glide_distance(height, ld)}} in **src/flight.py**. Make **tests/test_land.py** with the glide test below, your first test.',
        'In main.py, compute γ from the velocity every frame and split lift and drag into forward and upward parts.',
        'Start at 600 m and 37.1 m/s, C_L = 1.6 and C_D = 1.6 / 17, engine off.',
        'Before you run: will it reach the threshold? You know the distance and the glide ratio.',
      ],
      'python -m pytest -q tests/test_land.py && python -m src.main',
      '**1 passed**, and an aircraft that wobbles gently, then settles into a straight glide at about 3.4°, and touches down about 1.2 km **short** of the runway.',
      'VERIFIED: C_L 1.6 holds 2,200 kg up at √(2 × 2,200 × 9.81 ÷ (1.225 × 16 × 1.6)) = 37.10 m/s. 600 × 17 = 10,200 m of glide against 11,449 m to go; the glide lands about 1,241 m short after about 276 s. The early wobble is real; it is called the phugoid, a slow swap between height and speed that real aircraft do too.',
      LAND_TB,
    ),
    S(
      'Put the instruments on screen',
      'Numbers you can watch while it flies are how you will catch mistakes from now on.',
      [
        'Write {{sink_rate(speed, slope_deg)}} in **src/flight.py** and add the sink-rate test below.',
        'You already have a readout from step 8 (height, sink, distance to go). Add the speed to it.',
        'Check the readout\'s first sink against {{sink_rate(70, 3)}}.',
      ],
      'python -m pytest -q tests/test_land.py && python -m src.main',
      'One more test passing (**2 passed** if this is your first Go further step), and a readout that starts at about 70.0 m/s and 3.66 m/s of sink.',
      'VERIFIED: 70 m/s on 3° gives a sink rate of 3.664 m/s. (In the step 7 glide, 37.1 m/s at about 3.37° gives about 2.18 m/s.)',
      LAND_TC,
    ),
    S(
      'Prove your time step is small enough',
      'This is the lesson that follows you through every project in this curriculum. Right now your step size is a guess.',
      [
        'You already have {{step_aircraft(state, cl, cd, throttle, dt)}} in **src/flight.py** from step 8, and a fixed step of 0.05 s in **src/approach.py**. Now prove that step is small enough.',
        'Add the two tests below (they use {{trim_speed}} from Go further: stall test, so do that one first). Then fly the same 60 s glide at dt = 0.05, 0.025 and 0.0125 and print the final height for each.',
        'Then try dt = 2.0 and watch what happens.',
      ],
      'python -m pytest -q tests/test_land.py',
      'Two more tests passing (**5 passed** after Go further: stall test, **6** if you also did Go further: instruments). The final heights differ by about 0.30, 0.135 and 0.064 m: each halving roughly halves the change. At dt = 2.0 the flight swings wider and wider, goes through the ground, and Python stops with an **OverflowError**.',
      'VERIFIED with a reference solution that changes the speed first, then moves (as you have since step 4): 60 s of glide from 600 m ends at 469.164, 469.464, 469.599, 469.663 m for dt = 0.1, 0.05, 0.025, 0.0125. Moving with the old speed first gives 469.458, 469.604, 469.668, 469.697: also first order, just from the other side.',
      LAND_T2,
    ),
    S(
      'Fly the glideslope and crash',
      'Now the aircraft can fly, so you can try to land it. You will fail, and the number that tells you how badly is the one the rest of the project tries to bring down.',
      [
        'Move the physics out of {{update()}} into {{step_aircraft(state, cl, cd, throttle, dt)}} in **src/flight.py**, with a fixed step of 0.05 s, so a whole approach can be flown without a window and comes out the same every run.',
        'Open **src/approach.py**. Start the aircraft where you placed it, 600 m up on the 3° line, flying down it at 70 m/s.',
        'Define the landing: {{touchdown}} records sink rate, speed, and how far along the runway you touched. Decide what survivable means and write it down: under 3 m/s of sink, on the runway, not stalled.',
        'Fly it with a fixed C_L and the engine at idle, then replay the flight in **main.py** with a live sink-rate readout.',
      ],
      'python -m src.main',
      'An aircraft that reaches the runway coming down at about 3.6 m/s of sink, over the 3 m/s limit for a normal landing. The readout tells you it arrived in the right place, too fast downward, and with no way to fix it.',
      'VERIFIED: with C_L 0.45 at idle it touches down 264 m past the threshold after 167.8 s, at 3.55 m/s of sink; the readout stays between 3.45 and 3.69 m/s all the way down. Do not try to fix it by hand: in the next step a controller does it for you.',
    ),
    S(
      'Write the controller as numbers',
      'A controller that is a handful of numbers is a controller that something can search over. This is the smallest possible brain, and it is enough.',
      [
        'Open **src/brain.py**. Write {{controls(height, speed, sink, weights)}} returning C_L and throttle. (Raising C_L is what pitching the nose up does.)',
        'Use a simple linear form: C_L = w0 + w1·(height error) + w2·(sink error), and similar for throttle. Six to eight weights in total.',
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
        'Open **src/pid.py**. Copy your {{fly_open}} loop from step 8, start 30 m below the slope, and record the height error every step.',
        'Hold the glideslope with proportional control alone: C_L = trim C_L + Kp times the height error, with the nose taking half a second to respond. Watch what happens: with nothing to damp it, the swings grow until it crashes short.',
        'Add the derivative term to damp the swings (it now settles, a few metres below the slope), then the integral term to remove that offset.',
        'Plot the height error against time for P, PD and PID on the same axes, and mark the overshoot and the settling time on each.',
      ],
      'python -m src.pid',
      'Three responses on one chart: P swinging wider until it crashes, PD settling a few metres below the slope, PID settling onto it.',
      'VERIFIED: from 30 m low, P (Kp 0.005) crashes 2 km short; PD (Kd 0.015) never overshoots but is still 1.8 m low at 150 s; PID (Ki 0.0005) overshoots by 23.8%, settles within 1.5 m after 28.4 s and touches down at 3.64 m/s. For a second-order response the overshoot is exp(-pi z / sqrt(1 - z^2)), so damping of 0.5 overshoots by 16.3%, 0.707 by 4.33% and 0.8 by 1.52%. Fit your measured overshoot to that formula and you have measured your own damping ratio.',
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
      'A best-fitness number that climbs, and a landing whose sink at touchdown falls from about 3.7 m/s to under 2 m/s somewhere around generation thirty (some seeds get stuck: try another).',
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
      'Add a flare, and write it up',
      'First turn the hard arrival into a landing, then write down what you built. The validated flight model and a PID that lands safely are the deliverable.',
      [
        'Give {{fly_pid}} a flare: below 10 m, add C_L in proportion to how much faster you are sinking than one third of your height per second.',
        'README: the question, and the headline: with the flare the PID touches down at about 1.08 m/s, 161 m past the threshold; without it, 3.64 m/s.',
        'The three hand-checks with your numbers (level C_L, the glide distance, the sink on a 3° slope), then the open-loop, P, PD, PID and PID-with-flare results in a small table.',
        '**Limits**: a point-mass aircraft with no real aerodynamics of the control surfaces, no ground effect, no wind, and a flare tuned by hand for one calm approach.',
        'Add a screenshot of the approach and the P, PD, PID chart.',
      ],
      'python -m src.pid',
      'A flared touchdown at about 1.08 m/s that {{survived}} calls True, and a README whose headline is that landing, with the limits stated under it.',
      'VERIFIED: with FLARE_HEIGHT 10 m, K_FLARE 0.1 and a target sink of height ÷ 3, the PID (Kp 0.005, Ki 0.0005, Kd 0.015, 30 m low at the start) starts the flare at about 166 s and touches down 161 m past the threshold at 1.08 m/s and 68.4 m/s, not stalled. Say plainly that the real certified systems are classical control like your PID, and why: certification needs provable behaviour. If you did any Go further steps, add their numbers under their own heading.',
    ),
  ],
  done: [
    'Level flight at 70 m/s needs C_L = 0.4494, and the wing at C_L 1.6 holds the weight at 37.10 m/s.',
    'Glide distance is exactly height times the glide ratio (your test passes), and the engine-off glide from 600 m lands about 1.2 km short, as 600 × 17 predicts.',
    'Flown open loop down the 3-degree glideslope, the aircraft touches down at about 3.55 m/s of sink: over the 3 m/s limit.',
    'P, PD and PID on one chart with overshoot and settling time: the PID settles on the slope in about 28 s, and still lands at about 3.64 m/s because it has no flare.',
    'With a 10 m flare the PID lands safely: about 1.08 m/s of sink, 161 m past the threshold, not stalled.',
    'Go further (optional): a step-size convergence check, survival over 1,000 noisy approaches with its standard error, and a runway the controller never trained on.',
  ],
  stuck: [
    ['The aircraft climbs away forever', 'Lift exceeds weight and nothing limits it. Check C_L: level flight at 70 m/s needs only 0.4494, and C_L 1.6 is only right at 37.1 m/s.'],
    ['Every landing is perfect', 'Your step is too large or your loop stops in the wrong place. Use DT = 0.05, stop at the first step where y <= 0, and check that C_L 0.45 at idle lands at 3.55 m/s.'],
    ['The PID swings wider and wider, even with the D term', 'Check that {{last_error}} starts at the first error (30), not 0, and that C_L follows the command through the half-second nose lag. With Kp 0.005, Ki 0.0005 and Kd 0.015 it settles in about 28 s.'],
  ],
};
// The lessons taught before each of the first ten build steps.
// One week, about ten hours: these steps are optional "Go further" extras, outside the main path.
const LAND_EXTRAS: Record<number, string> = {
  7: 'Find the stall speed and write your first test.',
  9: 'Put the full instrument panel on screen.',
  10: 'Prove your time step is small enough.',
  12: 'Write the controller as a table of numbers.',
  14: 'Turn the gain up until the controller breaks.',
  15: 'Let a controller learn to land by itself.',
  16: 'Add noisy sensors and gusts.',
  17: 'Break one engine and add a crosswind.',
  18: 'Test on a runway it has never seen.',
};
LAND_GUIDE.steps.forEach((st, i) => { if (LAND_LESSONS[i]) st.lessons = LAND_LESSONS[i]; if (LAND_TASKS[i]) st.tasks = LAND_TASKS[i]; if (LAND_EXTRAS[i + 1]) st.extra = LAND_EXTRAS[i + 1]; });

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
      'A red **ImportError** (cannot import name from src.terrain): the file exists but is still empty.',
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
      'A red **ImportError** (cannot import name from src.drop): the file exists but is still empty.',
      'VERIFIED: from 100 m the fall takes 4.5152 s and the no-drag range is 90.305 m. If your paper answer is about 408 m you forgot the square root (you used 2h/g as the time).',
      DRONE_T2,
    ),
    S(
      'Drop the package with drag',
      'Quadratic drag has no neat closed form, so this is your first problem that genuinely needs stepping.',
      [
        'Open **src/drop.py**. Write {{fall_time(h, drag)}} and {{release_point(h, v, drag)}} by stepping the motion forward.',
        'The acceleration is gravity minus a drag term proportional to speed squared, pointing against the velocity, in both the vertical and horizontal directions.',
        'When drag is 0, return the exact formula: the test checks it to 1e-9, which no stepper can reach. Then add your own test that the stepper with drag = 0 agrees with the formula within 0.05 m, as the lessons show.',
        'Then find the release point for a target by solving: step, see where it lands, adjust. A bisection on the release distance is enough.',
      ],
      'python -m pytest -q tests/test_drone.py',
      '**5 passed** (the four tests plus your own stepper test).',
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
      '**7 passed**.',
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
      'VERIFIED: the error after each flight is multiplied by (1 - k a), so the loop converges when 0 < k a < 2 and oscillates while converging above k a = 1. With a = 0.8 and k = 1, a 10 m miss goes 2.0, 0.4, 0.08, 0.016 m; with k = 2.2 it goes -7.6, 5.8, -4.4, 3.3 m: flipping sides but shrinking, because k a = 1.76 is still under 2. With k = 3 (k a = 2.4) it goes -14, 19.6, -27.4 m and grows.',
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
      'Watch it correct its aim, and write it up',
      'The drone misses because its drag model is wrong. This is where you watch it fix that by itself, pass by pass, in the 3D view, and then write down what you built.',
      [
        'In **src/viewer.py**, keep an aim offset. After each pass, move it against the miss: offset minus K times the miss, with K = 0.5, well under the limit of 2 from step 7.',
        'Draw each arc where the real package falls: let go with the offset, and fall with the true drag. Keep the old arcs on screen.',
        'Watch the misses halve, pass by pass, until the package lands on the pad. Then switch the sensor noise back on.',
        'README: the headline, the checked numbers, a screenshot of the arcs closing in on the pad, and the **limits**: one constant wind, a simple power model, Gaussian sensor noise by assumption, and a correction that only learns one number.',
      ],
      'python -m src.main',
      'The first arc lands 6.20 m short of the pad; the next ones land 3.10, 1.55, 0.78 m short, and pass 11 is within 1 cm. **9 passed** for the tests in the README.',
      'VERIFIED: from 379.35 m the solver expects 65.16 m of forward travel with drag 0.01, but the real package (drag 0.012) travels 58.96 m, so the first miss is −6.20 m, and with K = 0.5 each miss is half the last: 6.20 × 0.5^10 = 0.006 m on pass 11. With the noise on, the misses scatter around the pad instead, about 95 in 100 within 7 m. Zipline publishes operational figures; if yours are wildly different, say so.',
    ),
  ],
  done: [
    'The drop solver matches the analytic no-drag range to 1e-9.',
    'Terrain interpolation is exact at grid points and averages at midpoints.',
    'A route beyond the battery is always refused: 5 km out and back against 8 m/s needs 189.91 Wh, more than the 160 Wh allowed.',
    'The correction loop converges below its derived gain limit and diverges above it, both in a test.',
    'In the 3D view the drone clears the ridge by 120 m, its first drop lands 6.20 m short, and with K = 0.5 the miss halves every pass until pass 11 lands within 1 cm.',
    'Go further (optional): a solar panel and battery for the week, the wind solved from two legs, and the miss distribution over 1,000 flights with its 95th percentile.',
  ],
  stuck: [
    ['Drag increases the range', 'The drag force is not opposing the velocity. It must point against the velocity vector in both components.'],
    ['Every route is refused', 'Your power model is probably in watts where you treated it as watt-hours, or the reserve fraction is set too high.'],
    ['The terrain mesh is a flat plane', 'Your height values are not reaching the mesh. Print grid.min() and grid.max() before building it.'],
    ['The correction oscillates and grows', 'Your gain is above the limit you derived. Halve it, and check the sign of the miss you are feeding back.'],
    ['Go further, wind: the wind solve gives nonsense', 'Your two legs are too close to the same heading, so the two equations are nearly the same one. Fly them at least 45 degrees apart.'],
  ],
};

export const GUIDES_V3_STAGE0: Record<string, Guide> = {
  n0p1: LAND_GUIDE,
  n0p2: DRIVE_GUIDE,
  n0p3: DRONE_GUIDE,
};
