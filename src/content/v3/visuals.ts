/**
 * Concept visuals attached to v3 guide steps.
 *
 * These are aids for understanding a concept, not the project's own 3D output: the learner builds
 * that themselves in Python, Julia or C++. Each entry is keyed by the step's index in the guide.
 *
 * Widgets live in src/lab/v3/ and are registered into the VIZ registry on import.
 * All sixteen core-path projects are covered.
 */
import type { Visual } from '../stages';

export const V3_STEP_VISUALS: Record<string, Record<number, Visual>> = {
  /* ---------------------------------------------------------------- stage 0 */
  n0p1: {
    0: { widget: 'glideslope', caption: 'The scene you are about to build, and the three numbers it lives by: stall speed, glide ratio, and the sink rate on a 3-degree slope.', lead: true },
    1: { widget: 'glideslope', caption: 'The 3° line from your aircraft down to the threshold. 600 m up on a 3° slope puts you 11,449 m out.' },
    6: { widget: 'glideslope', caption: 'Check your paper answer here: 2,200 kg on a 16 m² wing at C_L 1.6 stalls at 37.10 m/s. Lower C_L and watch the stall speed rise.' },
    8: { widget: 'glideslope', caption: 'The sink rate is the speed times the sine of the slope: 70 m/s on 3° sinks at 3.664 m/s.' },
    10: { widget: 'landlearn', caption: 'What a bad controller looks like: it reaches the runway coming down too hard. Sink rate at touchdown is the number everything after this tries to bring down.', lead: true },
    12: { widget: 'pidtune', caption: 'Proportional alone sits below the slope, the derivative term damps it, the integral term finally lands it on the slope. Build the three terms in that order.', lead: true },
    13: { widget: 'pidtune', caption: 'Wind the gain up and watch the aircraft porpoise. Every controller has a gain that destroys what it is controlling, and this is how you find yours.', lead: true },
    14: { widget: 'landlearn', caption: 'The loop you are writing. Keep the best few, copy them with small changes, repeat. Watch the red dots turn green somewhere around generation thirty.', lead: true },
    15: { widget: 'mcconverge', caption: 'Why a thousand approaches and not ten: the uncertainty in your survival rate falls as one over the square root of the number you fly.' },
  },
  n0p2: {
    0: { widget: 'gripcircle', caption: 'The whole project in one picture. The circle is everything the tyres can do; the arrow is what you are asking for.', lead: true },
    1: { widget: 'gripcircle', caption: 'Set μ to 1.0 and a 50 m radius, then raise the speed. It holds at 22.1 m/s and slides at 22.2. Wet it to 0.4 and the limit drops to 14.0.' },
    2: { widget: 'gripcircle', caption: 'Now add braking. Every share of grip you spend slowing down is grip you no longer have to turn with, which is why you brake in a straight line.' },
    3: { widget: 'tyretemp', caption: 'Your first exponential process. The tyre closes the gap to its working temperature at a rate proportional to how far away it is.', lead: true },
    5: { widget: 'landlearn', caption: 'The same learning loop as the aircraft, and it behaves the same way: a spread of bad attempts, then the good ones take over.' },
  },
  n0p3: {
    0: { widget: 'terrainfly', caption: 'Why the terrain grid has to be right: a few metres of error in the height and your route goes through the ridge instead of over it.', lead: true },
    2: { widget: 'dropcurve', caption: 'The grey curve is the no-drag answer you are about to test against. The orange one is what actually happens.', lead: true },
    3: { widget: 'dropcurve', caption: 'Turn the drag to zero and the two curves must sit exactly on top of each other. That is the test in your file.' },
    7: { widget: 'terrainfly', caption: 'Raise the cruise altitude until the whole route is green, then ask what that cost in battery.' },
    9: { widget: 'aimlearn', caption: 'The wind is what the drone has to deduce; the miss is what it measures. Both feed the correction you are about to write.', lead: true },
    10: { widget: 'aimlearn', caption: 'Push the gain past the limit and the loop diverges in front of you, alternating sides and growing. That is the condition you derived, made visible.', lead: true },
  },

  /* ---------------------------------------------------------------- stage 1 */
  n1p1: {
    3: { widget: 'stepsize', caption: 'The V you are about to measure. Both methods get worse below their best step, because the subtraction loses digits.', lead: true },
    6: { widget: 'orbitshell', caption: 'The grid in action: only objects in neighbouring cells are compared. Watch the comparison count against what every pair would cost.', lead: true },
    7: { widget: 'orbitshell', caption: 'Raise the object count and watch the two numbers separate. That gap is your speedup table.' },
  },
  n1p2: {
    1: { widget: 'flock3d', caption: 'Each rule on its own, by turning the other two to zero. This is the behaviour your three functions have to produce.', lead: true },
    2: { widget: 'flock3d', caption: 'Set every weight to zero except the wind. The swarm should move at exactly the wind speed, which is the test you will write.' },
    5: { widget: 'flock3d', caption: 'Wind plus rules: the swarm holds together and still drifts. Both effects are visible at once.' },
  },

  /* ---------------------------------------------------------------- stage 2 */
  n2p1: {
    0: { widget: 'sonargeom', caption: 'The whole project in one picture. Four hydrophones, one submarine, and a timing error that turns into a position error.', lead: true },
    5: { widget: 'sonargeom', caption: 'Slide the hydrophones into a line and watch the condition number go to infinity. The solver will still give you an answer, and it will be hundreds of kilometres out.', lead: true },
    6: { widget: 'sonargeom', caption: 'Now move between the two extremes and watch the error ring grow. Ten times the condition number, roughly ten times the error.' },
    7: { widget: 'sonargeom', caption: 'The condition number this widget prints is exactly the ratio of the largest singular value to the smallest. The SVD step is where you prove that on your own matrix.', lead: true },
  },
  n2p2: {
    1: { widget: 'attenuation', caption: 'The exact case your Monte Carlo has to reproduce first: with absorption only, the dose behind the wall falls as exp(-mu x).', lead: true },
    4: { widget: 'attenuation', caption: 'Turn on secondary production and the curve stops falling. There is a best thickness, and past it you are adding mass for nothing.', lead: true },
    6: { widget: 'attenuation', caption: 'This is the knee your optimiser is looking for. Read it off here before you trust the one your code finds.' },
  },
  n2p3: {
    5: { widget: 'bridgeresonance', caption: 'The frequencies you just computed are where this curve peaks. That is what a natural frequency means in practice.', lead: true },
    6: { widget: 'bridgeresonance', caption: 'Drag the damping down toward 0.002 and watch the peak go through the roof. Tacoma had almost none, and that is the whole story.', lead: true },
    7: { widget: 'bridgeresonance', caption: 'This curve is what your FFT has to rediscover from a thirty-second record of the bridge moving, with no matrix in sight.', lead: true },
  },
  n2p4: {
    2: { widget: 'coverage', caption: 'The map your Dijkstra will produce: the area each station can actually reach in eight minutes, and the dark gaps between them.', lead: true },
    6: { widget: 'coverage', caption: 'Add stations one at a time and watch where the coverage goes. Greedy placement is exactly this, done by a loop instead of by eye.', lead: true },
  },
  /* ---------------------------------------------------------------- stage 3 */
  n3p1: {
    1: { widget: 'orderplot', caption: 'The three slopes your test demands: 1, 2 and 4. Computed live on y′ = −y, whose exact answer is 1/e.', lead: true },
    3: { widget: 'orderplot', caption: 'Note where the curves flatten at the bottom: below about 1e−12 the error stops shrinking because floating point has run out of digits.' },
    6: { widget: 'solverrace', caption: 'Same orbit, same step, two methods. Watch Euler gain energy out of nothing and spiral outward while RK4 stays on the circle.', lead: true },
    5: { widget: 'solverrace', caption: 'Watch the radius: RK4 holds the circle, which is what your drift test checks, while Euler spirals out. A solver that conserves nothing cannot be trusted over a long run.' },
    7: { widget: 'slingshot', caption: 'The analytic turn angle, live. Try v = 0.6 and r_p = 0.192: it should read 49.6°, which is one of the three cases in your test.', lead: true },
    8: { widget: 'slingshot', caption: 'The gain can never exceed twice the planet speed. Push the sliders and watch it approach that bound but never cross it.', lead: true },
  },
  n3p2: {
    0: { widget: 'cometbounce', caption: 'The two numbers that define this project: gravity at 25 millionths of Earth, and an escape speed you could beat on foot.', lead: true },
    4: { widget: 'cometbounce', caption: 'Raise the touchdown speed a little and watch the lander leave again. This is what happened to Philae, and it is why the harpoons mattered.', lead: true },
    6: { widget: 'cometbounce', caption: 'Drop the restitution toward zero and the bounce disappears. Everything in the mission design is an attempt to make that number small.' },
  },
  n3p3: {
    1: { widget: 'siwr', caption: 'Both routes to a new infection, side by side. Turn the water route to zero and the outbreak dies although nothing about the people changed.', lead: true },
    3: { widget: 'siwr', caption: 'Find the parameters where R₀ crosses 1. That threshold is the thing you are about to confirm numerically.' },
    4: { widget: 'watertown', caption: 'Contamination moving along pipes, with cases appearing downstream days later. That delay is the model’s signature.', lead: true },
    8: { widget: 'watertown', caption: 'Chlorination works on the pipes, vaccination on the houses. Which one wins depends on the picture in front of you.' },
  },
  n3p4: {
    5: { widget: 'stiffness', caption: 'Push the step just past the limit and the explicit solution does not degrade, it explodes. Verified: for k = 1000 the limit is 0.002.', lead: true },
    4: { widget: 'stiffness', caption: 'The implicit curve stays stable at every step you can set. That is the whole reason to pay for a solve each step.' },
    8: { widget: 'resistance', caption: 'Monotherapy clears the sensitive strain and breeds the resistant one. Switch to cycling and watch the orange curve lose ground.', lead: true },
    7: { widget: 'resistance', caption: 'Change the fitness cost and the best schedule changes with it. Go further: sensitivity map draws where each one wins.' },
  },

  /* ---------------------------------------------------------------- stage 4 */
  n4p1: {
    1: { widget: 'shoaling', caption: 'The two facts this project rests on: the wave is fast and flat in deep water, slow and tall at the coast, both from c = √(gh).', lead: true },
    4: { widget: 'cfl', caption: 'The limit, demonstrated. Below it the wave propagates; a few percent above it the solution is unbounded within a few dozen steps.', lead: true },
    6: { widget: 'shoaling', caption: 'Read the deep-water speed in km/h and the crossing time for 1700 km. Those are the numbers your arrival times must be near.' },
    7: { widget: 'shoaling', caption: 'Change the shelf depth and watch the height gain: that is Green’s law, which your measured exponent should be close to.' },
  },
  n4p2: {
    1: { widget: 'quakewave', caption: 'Two rings, one quake. The gap between them passing a city is the warning that city gets, and it is the whole product of this project.', lead: true },
    5: { widget: 'quakewave', caption: 'Stations light up as the fast wave reaches them. Your inversion has only those arrival times to work from.' },
    7: { widget: 'quakewave', caption: 'Move the speed ratio and watch the warning time change. Near the epicentre it goes to zero: that is the blind zone.' },
  },
  n4p3: {
    5: { widget: 'roomplume', caption: 'Buoyancy and a draught, fighting over where the aerosol goes. Open the window and the plume leaves the room instead of filling it.', lead: true },
    6: { widget: 'roomplume', caption: 'The exposure numbers are sums over each person, which is exactly what your Wells-Riley step needs as its input.' },
    7: { widget: 'roomplume', caption: 'Compare layouts by changing one thing at a time, with the same source. That discipline is what makes the ranking defensible.' },
  },

  /* ---------------------------------------------------------------- stage 5 */
  n5p1: {
    0: { widget: 'merger', caption: 'Two discs on a collision course, which is what step one draws before a single force exists. The tails come later, from the physics.', lead: true },
    3: { widget: 'octree', caption: 'Every green box is a group of stars treated as one mass. Widen the opening angle for fewer boxes, less work and more error.', lead: true },
    4: { widget: 'octree', caption: 'The force error and the operation count are both measured here against exact summation. That trade-off curve is your result.' },
    6: { widget: 'merger', caption: 'Tidal tails are not drawn in: they are what the force law does to stars on the far side of each disc.', lead: true },
  },
  n5p2: {
    0: { widget: 'crowdflow', caption: 'The hall you are about to evacuate, with the floor coloured by people per square metre. Red people are the ones who have stopped moving.', lead: true },
    3: { widget: 'crowdflow', caption: 'Raise the crowd size and watch walking speed collapse. That curve, measured rather than assumed, is the fundamental diagram this step asks for.' },
    4: { widget: 'crowdflow', caption: 'Door width is the only lever a planner really has. Change it here and watch the flow per metre and the clearance change together.', lead: true },
    5: { widget: 'crowdflow', caption: 'Watch the peak density, not the average. The dangerous cells are a metre or two across and they appear long before the hall is empty.' },
  },
  n5p3: {
    0: { widget: 'walklearn', caption: 'The creature, the ground and the joints, before anything has learned anything. Generation one falls over, which is the honest starting point.', lead: true },
    3: { widget: 'walklearn', caption: 'Hand tuning is this hard: four numbers, and most combinations fall over. Your best hand-tuned distance is the baseline to beat.' },
    4: { widget: 'gradcheck', caption: 'The gradient check you are about to write, as a picture. The flat bottom of the V is where your analytic gradient must agree to 1e-6.', lead: true },
    5: { widget: 'walklearn', caption: 'An evolution strategy at work: perturb the whole controller, keep what went further, and the gait improves generation by generation.', lead: true },
  },
  n5p4: {
    0: { widget: 'dronescan', caption: 'The view the model will actually get. Raise the altitude for width, lower it for detail, and watch what each pixel covers on the ground.', lead: true },
    8: { widget: 'dronescan', caption: 'Diseased plants turn blue when the model catches them. How many it catches depends on millimetres per pixel, not on your test-set score.' },
    9: { widget: 'dronescan', caption: 'The battery counter is the constraint that makes this a search problem. Flying higher covers more ground and finds fewer of them.', lead: true },
  },
  n5p5: {
    5: { widget: 'rootlocus', caption: 'Raise the gain and watch two closed-loop poles walk right across the imaginary axis. Left of it the booster settles; right of it every correction is bigger than the last.', lead: true },
    6: { widget: 'rootlocus', caption: 'Gain margin read off the same picture: the factor you could multiply your gain by before the poles reach the axis, in decibels.' },
  },
  n5p7: {
    0: { widget: 'grassgraze', caption: 'The rangeland you are about to model, with grass as colour on the ground and a herd standing on it. Everything after this is one equation per cell.', lead: true },
    2: { widget: 'grassgraze', caption: 'Rain arrives in pulses and the grass answers weeks later. Turn the rainfall down and watch the lag become the difference between green and bare.' },
    3: { widget: 'grassgraze', caption: 'Raise the herd size and watch the trail stop closing behind them. Cells grazed to the ground regrow at a third of the rate.', lead: true },
    8: { widget: 'grassgraze', caption: 'One piece of land, a herd that always moves to the greenest cell, and the bare ground that follows. That is the commons problem in one picture.' },
  },
};
