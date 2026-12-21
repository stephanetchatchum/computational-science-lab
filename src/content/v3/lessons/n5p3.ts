/**
 * Lessons for project n5p3: LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Numbers are checked in tests/lessons_n5p3.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, pic, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

/* The creature from the side: one torso, four legs of two boxes each (two legs hidden behind). */
const SVG_BODY = S(560, 220, DEFS +
  R(150, 40, 260, 40, '#58a6ff', 'rgba(88,166,255,.15)') + T(280, 66, 'torso', '#58a6ff', 'middle') +
  [170, 390].map(x => `<line x1="${x}" y1="80" x2="${x + 20}" y2="135" stroke="#d0d7e2" stroke-width="9"/><line x1="${x + 20}" y1="135" x2="${x}" y2="190" stroke="#d0d7e2" stroke-width="9"/>` +
    `<circle cx="${x}" cy="80" r="7" fill="#e3b341"/><circle cx="${x + 20}" cy="135" r="7" fill="#e3b341"/><circle cx="${x}" cy="190" r="6" fill="#3fb950"/>`).join('') +
  `<line x1="40" y1="196" x2="520" y2="196" stroke="rgba(200,210,225,.55)" stroke-width="2"/>` +
  T(200, 112, 'thigh', '#d0d7e2', 'start', 13) + T(200, 170, 'shin', '#d0d7e2', 'start', 13) +
  T(425, 130, 'gold = joints', '#e3b341', 'start', 12) + T(425, 150, 'green = feet', '#3fb950', 'start', 12) +
  T(280, 20, 'side view: two more legs hide behind these two', '#8b949e', 'middle', 12));

/* Example generalisation table. The drops are computed from the distances (see the test). */
export const GEN_ROWS: [string, number][] = [['flat (trained on)', 8.0], ['10° slope up', 6.4], ['5 cm steps', 4.0], ['friction cut by a third', 5.2]];
const SVG_GEN = S(560, 190, T(20, 28, 'condition', '#8b949e') + T(300, 28, 'distance', '#8b949e') + T(430, 28, 'drop', '#8b949e') +
  GEN_ROWS.map(([n, d], i) => T(20, 60 + i * 34, n, '#e6edf3') + T(300, 60 + i * 34, `${d.toFixed(1)} m`, '#e6edf3') +
    T(430, 60 + i * 34, i ? `${Math.round((100 * (GEN_ROWS[0][1] - d)) / GEN_ROWS[0][1])}%` : '—', i ? '#f0883e' : '#8b949e')).join(''));

/* Forward pass, then backward pass, as a strip of boxes. */
const SVG_BACK = S(560, 170, DEFS +
  ['x', 'w1·x', 'tanh', '× w2', 'loss'].map((t, i) => R(10 + i * 110, 40, 90, 40) + T(55 + i * 110, 66, t, '#e6edf3', 'middle', 13)).join('') +
  [0, 1, 2, 3].map(i => A(102 + i * 110, 52, 118 + i * 110, 52, '#3fb950')).join('') +
  [0, 1, 2, 3].map(i => A(118 + i * 110, 70, 102 + i * 110, 70, '#f0883e')).join('') +
  T(280, 25, 'forward: compute and keep every value', '#3fb950', 'middle', 13) +
  T(280, 112, 'backward: multiply the local slopes, right to left', '#f0883e', 'middle', 13) +
  T(280, 140, 'each weight\'s gradient = signal arriving × what came in', '#8b949e', 'middle', 12));

export const LESSONS: Lesson[][] = [
  // Step 1: put the creature on the ground
  [
    { title: 'Rigid bodies: shapes that do not bend', subject: 'Physics', screens: [
      ev('A brick and a jelly', 'Push a brick and the whole brick moves; every part keeps its distance from every other part. Push a jelly and it wobbles and squashes. Your creature will be made of bricks.'),
      word('The word', 'A **rigid body** is a shape that never bends or squashes. To know everything about one you need only its **position**, which way it is turned (its **orientation**), and its **mass**.'),
      svgPic('Your creature', 'One torso and four legs. Each leg is two boxes: a thigh and a shin.', SVG_BODY),
      board('Count the parts', ['torso: 1 body', '4 legs × 2 segments = 8 bodies', 'total: 9 rigid bodies', 'each leg has a hip and a knee: 4 × 2 = 8 joints']),
      board('Each box needs a mass', ['mass = density × volume', 'a thigh 0.4 m long, 0.08 m wide, 0.08 m deep', 'volume = 0.4 × 0.08 × 0.08 = 0.00256 m³', 'density of water, 1,000 kg/m³: mass = 2.56 kg']),
      turnN('A shin box is **0.4 m × 0.05 m × 0.05 m**, with density **1,000 kg/m³**. What is its mass, in kg?', 1, 0.001, '0.4 × 0.05 × 0.05 = 0.001 m³. × 1,000 = **1 kg**.'),
    ] },
    { title: 'Joints: hinges that hold bodies together', subject: 'Physics', screens: [
      ev('Your knee', 'Your knee bends forwards and back, but not sideways. It turns about one line running across your leg. That line is the only freedom it has.'),
      word('The words', 'A **joint** ties two bodies together and lets them move only in certain ways. A **hinge joint** allows turning about one line, its **axis**. All eight of your creature\'s joints are hinges.'),
      recall('From Project 1, step 2', 'A child\'s position is measured from its parent. Here the thigh hangs from the torso, and the shin hangs from the thigh.'),
      play('Bend the leg', 'The knee\'s place depends on the hip angle. The foot\'s place depends on both angles.', 'n5p3_leg'),
      board('Where is the foot?', ['angles measured from straight down', 'knee height = hip height − thigh × cos(hip angle)', 'foot height = knee height − shin × cos(hip angle + knee angle)', 'hip 0.8 m, thigh and shin 0.4 m, both angles 0:', 'foot = 0.8 − 0.4 − 0.4 = 0: just touching']),
      word('Touching the ground', 'A foot is in **contact** when its height is 0 or less. That is one {{if}} per foot, and it decides the dot\'s colour in your viewer. A joint drawn in the wrong place makes these heights wrong, so check them now.'),
      turnN('Hip at **0.8 m**, thigh and shin **0.4 m**, hip angle **30°**, knee angle **−30°**. How high is the foot above the ground, in cm?', 5.36, 0.05, 'Knee: 0.8 − 0.4 × cos 30° = 0.8 − 0.3464 = 0.4536. The shin points at 30° − 30° = 0°, straight down: 0.4536 − 0.4 = 0.0536 m = **5.36 cm**. Not touching.'),
    ] },
  ],
  // Step 2: prove the physics before you trust it
  [
    { title: 'Torque: a force that turns', subject: 'Physics', screens: [
      recall('From Project 1, Go further: crosswind', 'How strongly a force turns something is its **moment**: force × distance from the turning point, in newton-metres.'),
      word('The word', 'For joints and wheels the same thing is usually called **torque**. Only the **sideways** distance between the pin and the force\'s line counts. A force pointing straight at the pin does not turn anything.'),
      play('Gravity twists a leg', 'A segment hangs from a pin. Tilt it and watch the torque.', 'n5p3_torque'),
      board('Torque from gravity', ['the weight m g pulls straight down', 'the sideways distance is d × sin θ  (SOH)', 'torque = m g d sin θ', 'hanging straight down: sin 0° = 0, no torque']),
      turnN('**2 kg** at **0.5 m** from the pin, tilted **30°**. What is the torque, in N·m?', 4.905, 0.01, '2 × 9.81 × 0.5 × sin 30° = 9.81 × 0.5 = **4.905 N·m**.'),
    ] },
    { title: 'Turning needs its own kind of mass', subject: 'Physics', screens: [
      ev('A broom', 'Spin a broom about its middle: easy. Spin it holding the very end: much harder. Same mass, but more of it is far from where you turn it.'),
      word('The word', 'How hard a body is to spin is its **moment of inertia**, **I**, in kg·m². For a small heavy weight at distance r: **I = m r²**. Twice as far is four times as hard.'),
      board('Turning has its own F = m a', ['pushing:  acceleration = force ÷ mass', 'turning:  angular acceleration = torque ÷ I', 'α (alpha), in radians per second per second', '2 kg at 0.5 m:  I = 2 × 0.5² = 0.5 kg·m²', 'at 30°:  α = 4.905 ÷ 0.5 = 9.81 rad/s²']),
      board('A uniform stick is different', ['its mass is spread from the pin to the end', 'stick of length L about its end:  I = m L² ÷ 3', '2 kg, 0.5 m:  I = 2 × 0.25 ÷ 3 = 0.167 kg·m²', 'a third of the weight-at-the-end value']),
      turnN('A **3 kg** weight at **0.4 m** from the pin. What is its moment of inertia, in kg·m²?', 0.48, 0.001, '3 × 0.4² = 3 × 0.16 = **0.48 kg·m²**.'),
    ] },
    { title: 'The pendulum test', subject: 'Physics', screens: [
      ev('A playground swing', 'A swing on long chains swings slowly; on short chains it swings fast. A heavy child and a light child on the same swing take the same time.'),
      word('The word', 'The time for one full swing, there and back, is the **period**, **T**. For small swings with all the mass at the end: **T = 2π √(L ÷ g)**. The mass is not in it.'),
      board('Your test number', ['L = 0.5 m, g = 9.81 m/s²', 'L ÷ g = 0.05097', '√0.05097 = 0.22576', 'T = 2π × 0.22576 = 1.4185 s']),
      play('Measure it', 'Time two swings through the middle and compare.', 'n5p3_pendulum'),
      word('Small means small', 'The formula assumes **sin θ ≈ θ** (in radians), true only for small angles. At 5° the measured period is 0.7 ms longer; at 20°, 11 ms longer. Test at a small swing, like 5°.'),
      word('Your segment is a stick', 'A uniform stick of the same length swings faster: **T = 2π √(I ÷ (m g d))**, with d the distance to its centre. For 0.5 m that is 1.158 s. To test against 2π √(L ÷ g), put the mass at the end, or use this formula. A wrong I shows up here.'),
      turnN('With all the mass at the end, what is the period of a **2 m** pendulum, in seconds?', 2.837, 0.003, '2π √(2 ÷ 9.81) = 2π × 0.4515 = **2.837 s**. Four times the length, twice the period.'),
    ] },
    { title: 'Energy drift: the check that catches a bad step', subject: 'Physics', screens: [
      recall('From Project 8, Go further: energy drift', 'With no friction and no motors, total energy must stay fixed. Any change the solver makes is **drift**, reported as a fraction of the start. Leapfrog (Project 3, step 4) keeps it small for a long time.'),
      word('A pendulum\'s energy', 'Turning has its own kinetic energy: **½ I ω²**, where **ω** (omega) is the turning speed in radians per second. Add the height energy, **m g h**. Their sum is what you track.'),
      play('Three ways to step', 'Same pendulum, 10,000 steps each.', 'n5p3_energy'),
      board('At dt = 0.001 s', ['plain Euler: +21%  (it adds energy every step)', 'kick then move: 0.01% at the end, 0.2% at worst', 'leapfrog: 0.0000003%', 'the target is under 0.1%: use leapfrog']),
      turnN('Energy starts at **2.000 J** and ends at **2.0016 J**. What is the drift, in percent?', 0.08, 0.002, '(2.0016 − 2.000) ÷ 2.000 = 0.0008 = **0.08%**. Under 0.1%, so it passes.'),
    ] },
  ],
  // Step 3: make the ground real
  [
    { title: 'The normal force: the ground pushes back', subject: 'Physics', screens: [
      ev('Standing on a mattress', 'Stand on a soft mattress and you sink until it pushes up as hard as you weigh. A hard floor does the same, but sinks so little you never see it.'),
      word('The word', 'The ground\'s push is the **normal force**. Normal here means "at right angles to the surface". It only pushes, never pulls, and only while something is touching.'),
      word('A floor made of springs', 'A simple way to compute it: treat the floor as a very stiff spring. Push = **k × depth**, where **k** is the stiffness in N/m. Add a damper, **− c × speed**, so feet do not bounce forever.'),
      play('Drop a box', 'A 2 kg box falls 10 cm onto the spring floor.', 'n5p3_contact'),
      board('Stiffer needs smaller steps', ['resting: k × depth = m g, so depth = m g ÷ k', 'the spring bounces at ω = √(k ÷ m) radians per second', 'the step blows up past about dt = 2 ÷ ω', 'k = 20,000, m = 2:  ω = 100, so dt under 0.02 s', 'four times stiffer: ω doubles, dt must halve']),
      turnN('A **2 kg** box rests on a floor with **k = 20,000 N/m**. How far does it sink, in mm?', 0.981, 0.002, 'depth = 2 × 9.81 ÷ 20,000 = 0.000981 m = **0.981 mm**.'),
    ] },
    { title: 'Friction: how much sideways push the ground allows', subject: 'Physics', screens: [
      ev('Pushing a heavy box', 'Push a heavy box gently and it does not move: the floor pushes back just as hard. Push harder and at some point it gives. A heavier box needs a harder push.'),
      word('The words', '**Coulomb friction**: the sideways force the ground can give is at most **μ × N**, where N is the normal force. **μ** (mu) is the **friction coefficient**: about 0.6 to 0.8 for rubber on a dry floor.'),
      recall('From Project 1, step 7', 'A slanted force splits into two parts with sin and cos. On a ramp, the weight splits into a part along the slope and a part into the slope.'),
      play('Tilt the ramp', 'Find the angle where the box starts to slide.', 'n5p3_ramp'),
      board('Where it slips', ['pull down the slope: m g sin θ', 'normal force: m g cos θ, so friction holds up to μ m g cos θ', 'slides when m g sin θ > μ m g cos θ', 'divide by m g cos θ:  tan θ > μ', 'slip angle = arctan μ.  μ = 0.8:  38.66°']),
      code('In code', '{{np.arctan}} gives radians; {{np.degrees}} turns them into degrees.', 'import numpy as np\nnp.degrees(np.arctan(1.0))   # 45.0'),
      turnN('With **μ = 0.6**, at what angle should the box start to slide, in degrees?', 30.96, 0.02, 'arctan 0.6 = **30.96°**. Your test must land within a degree of this.'),
    ] },
  ],
  // Step 4: drive it by hand and watch it fall
  [
    { title: 'Sine waves as motor commands', subject: 'Maths', screens: [
      ev('Swinging your arms', 'When you walk your arms swing forward and back, again and again, at a steady rhythm. Left and right do the same thing, half a swing apart.'),
      word('The words', 'A smooth back-and-forth is a **sine wave**: angle = **A sin(2π f t + φ)**. **A** is the **amplitude**, how far it swings. **f** is the **frequency**, swings per second, in hertz (Hz). **φ** (phi) is the **phase**, how far along the cycle it starts.'),
      play('Two joints', 'Change the phase of joint 2. At 180° the two swing exactly opposite.', 'n5p3_sine'),
      board('Reading it', ['A = 30°, f = 2 Hz, φ = 0', 'one swing takes 1 ÷ f = 0.5 s', 'at t = 0.125 s:  30 × sin(2π × 2 × 0.125) = 30 × sin 90° = 30°', 'a quarter swing in, it is at the top']),
      turnN('**A = 30°**, **f = 2 Hz**, **φ = 0**. What angle is commanded at **t = 0.1 s**, in degrees?', 28.53, 0.05, '2π × 2 × 0.1 = 1.2566 rad (72°). 30 × sin 72° = 30 × 0.9511 = **28.53°**.'),
    ] },
    { title: 'Balance: why it falls over', subject: 'Physics', screens: [
      ev('A three-legged stool', 'A stool with three legs stands. Lean your weight past the line between two legs and it tips. A one-legged stool only stays up while you balance it.'),
      word('The words', 'The **centre of mass** is the average position of all the mass. The **support area** is the shape you get by joining the feet that are on the ground. Standing still works only while the centre of mass is above that shape.'),
      play('Seen from above', 'Lift feet and move the centre of mass.', 'n5p3_balance'),
      board('Finding the centre of mass', ['multiply each mass by its position, add, divide by the total mass', 'torso 8 kg at 0 m, front legs 3 kg at +0.5 m, back legs 3 kg at −0.5 m', '(0 + 1.5 − 1.5) ÷ 14 = 0: right in the middle']),
      turnN('Add a **2 kg** head at **+0.7 m** to that creature. Where is the centre of mass now, in cm forward of the middle?', 8.75, 0.05, '(0 + 1.5 − 1.5 + 1.4) ÷ 16 = 0.0875 m = **8.75 cm**.'),
    ] },
    { title: 'A baseline: the number to beat', subject: 'Science', screens: [
      ev('A personal best', 'A runner\'s new shoes are only "faster" if they beat the time she ran without them, on the same track.'),
      word('The word', 'A **baseline** is the result of the simple way, measured before the clever way. Your best hand-tuned sine gait is the baseline. A learned controller that cannot beat it has learned nothing useful.'),
      word('Measuring it', '**Distance** = how far the torso moved forward, end minus start. **Fallen** = the torso dropped below a height you choose, say 0.3 m. Stop the run when it falls, and record both.'),
      code('In code', 'A loop that stops early with {{break}}.', 'x0 = torso.x\nfor step in range(2000):\n    advance(creature, dt)\n    if torso.y < 0.3:\n        break\ndistance = torso.x - x0'),
      turnN('The torso starts at **x = 0.4 m** and ends at **x = 2.15 m** when it falls. What distance do you record, in metres?', 1.75, 0.001, '2.15 − 0.4 = **1.75 m**.'),
    ] },
  ],
  // Step 5: write the controller and check its gradients
  [
    { title: 'A neuron: weigh, add, squash', subject: 'AI', screens: [
      recall('From Project 1, Go further: controller as numbers', 'An autopilot can be **C_L = w0 + w1 × error**: inputs times weights, plus a starting number. That is already one neuron, without the squash.'),
      ev('Deciding about an umbrella', 'Dark clouds count a lot. The forecast counts a bit. Sunshine counts against. You weigh each clue, add them up, and decide.'),
      word('The words', 'A **neuron** multiplies each input by its own **weight**, adds them, and adds one more number, the **bias**. Call that sum **s**.'),
      word('The squash', 'Then it passes s through **tanh**, a curve that turns any number into one between −1 and +1. Big positive s gives nearly +1. This is the **activation**. It keeps motor commands in a safe range.'),
      play('Play with one', 'Change the inputs and weights; follow s onto the tanh curve.', 'n5p3_neuron'),
      board('Worked example', ['inputs x = (2, 0.5), weights w = (0.5, −1), bias 0.1', 's = 0.5 × 2 + (−1) × 0.5 + 0.1', 's = 1 − 0.5 + 0.1 = 0.6', 'output = tanh(0.6) = 0.537']),
      turnN('Inputs **(1, −2)**, weights **(0.8, 0.3)**, bias **0**. What is s?', 0.2, 0.001, '0.8 × 1 + 0.3 × (−2) + 0 = 0.8 − 0.6 = **0.2**. The output would be tanh(0.2) = 0.197.'),
    ] },
    { title: 'A network: layers of neurons', subject: 'AI', screens: [
      ev('An office', 'Eight clerks read the sensors. Sixteen managers each read every clerk\'s note and write their own. Four directors each read every manager\'s note and give an order.'),
      word('The words', 'A **layer** is a row of neurons that all read the same inputs. A **network** is layers in a chain. Layers in the middle are **hidden**. Your **policy** is a network from what the creature senses to the joint angles it should aim for.'),
      play('Count the weights', 'Every line is one weight to learn.', 'n5p3_network'),
      recall('From Project 5, step 2', 'A matrix times a vector multiplies each row by the vector and adds. One row per output.'),
      word('A layer is a matrix', 'Put each neuron\'s weights in one row of a matrix **W**. Then the whole layer is **tanh(W x + b)**: one line of NumPy, with the bias vector **b**.'),
      board('Why the squash matters', ['two layers with no tanh:  y = 2 × (3 × x)', 'that is just y = 6x: still one straight line', 'stacking straight lines only ever gives a straight line', 'tanh between layers lets the network bend']),
      code('In code', 'A generic example: 3 inputs, 5 hidden, 2 outputs.', 'import numpy as np\nrng = np.random.default_rng(0)\nW1, b1 = rng.normal(0, 0.5, (5, 3)), np.zeros(5)\nW2, b2 = rng.normal(0, 0.5, (2, 5)), np.zeros(2)\nh = np.tanh(W1 @ x + b1)\ny = np.tanh(W2 @ h + b2)'),
      turnN('A network with **8** inputs, **16** hidden and **4** outputs. How many weights and biases does it have in total?', 212, 0, '8 × 16 + 16 = 144 for the first layer. 16 × 4 + 4 = 68 for the second. 144 + 68 = **212**.'),
    ] },
    { title: 'Loss and gradients: which way is downhill', subject: 'Maths', screens: [
      ev('Lost in fog on a hill', 'You cannot see the valley. But you can feel which way the ground slopes under your feet. Step downhill, feel again, step again.'),
      word('Loss', 'A **loss** is one number saying how wrong the network is: smaller is better, the opposite of a fitness. A common one is the squared miss, **(output − target)²**, averaged over examples. It is the least-squares idea from Project 5.'),
      word('Gradient', 'Nudge one weight up a tiny bit, keep the others fixed, and see how the loss changes. That rate is the loss\'s **slope** for that weight. The list of slopes for every weight is the **gradient**.'),
      play('One weight, one slope', 'Move w. The orange line is the slope there.', 'n5p3_slope'),
      ev('Gears', 'Gear A turns 3 times for each turn of B. B turns 2 times for each turn of C. So A turns 3 × 2 = 6 times for each turn of C.'),
      word('The chain rule', 'When one thing feeds another, multiply their rates. If L depends on y and y depends on w, then **slope of L for w = (slope of L for y) × (slope of y for w)**. This is the **chain rule**.'),
      board('Three slopes you need', ['u²  has slope  2u            (u = 3: 2 × 3 = 6)', 'tanh(s)  has slope  1 − tanh(s)²', 'w × x  has slope  x  for w', 'check any of them with a finite difference']),
      board('One weight, all the way', ['x = 1, w = 0.5, target t = 0', 'y = tanh(0.5) = 0.4621', 'L = (y − t)²:  slope for y = 2 × 0.4621 = 0.9242', 'tanh:  × (1 − 0.4621²) = × 0.7864', 'w × x:  × x = × 1', 'slope of L for w = 0.9242 × 0.7864 × 1 = 0.7269']),
      turnN('Same network, but **t = 0.5** (and x = 1, w = 0.5). What is the slope of L for w? (y = 0.4621 as before.)', -0.0596, 0.0005, '2 × (0.4621 − 0.5) = −0.0758. × 0.7864 = **−0.0596**. Negative: raising w would lower the loss.'),
    ] },
    { title: 'Backpropagation and the gradient check', subject: 'AI', screens: [
      word('The word', '**Backpropagation** is the chain rule done for every weight at once. Run the network forward and keep every value. Then go backwards, multiplying by each piece\'s slope as you pass it.'),
      svgPic('Forward, then backward', 'Each weight\'s gradient reuses the work done for the layer after it.', SVG_BACK),
      board('Two weights, x = 1, w1 = 0.5, w2 = 2, t = 1', ['forward:  h = tanh(0.5) = 0.4621,  y = 2 × 0.4621 = 0.9242', 'loss slope for y:  2 × (0.9242 − 1) = −0.1515', 'for w2:  −0.1515 × h = −0.0700', 'back into h:  −0.1515 × w2 = −0.3031', 'through tanh:  −0.3031 × 0.7864 = −0.2383,  for w1: × x = −0.2383']),
      recall('From Project 3, Go further: step size', 'The **central difference** [f(x+h) − f(x−h)] ÷ 2h estimates a slope. Too big an h gives truncation error, too small gives rounding error; plotted on log axes the total is a V.'),
      pic('The gradient check', 'The same V, for one weight in a network. Your exact gradient is the reference.', 'gradcheck'),
      word('Choosing h', 'Do not guess h. Run the check for h from 1e-1 down to 1e-12, plot the difference, and pick h at the bottom of the V (between 1e-7 and 1e-5 for typical networks; the picture above shows one). There the two must agree to **1e-6**. If they do not, your backpropagation has a bug.'),
      code('In code', 'A generic check of one slope, the same shape as your test.', 'def slope_check(f, w, exact, h=1e-6):\n    fd = (f(w + h) - f(w - h)) / (2 * h)\n    return abs(fd - exact)'),
      turnN('Check the board\'s **w2** slope: the loss is **0.0057397** at w2 = 2.00001 and **0.0057411** at w2 = 1.99999. What is the central difference?', -0.07, 0.003, '(0.0057397 − 0.0057411) ÷ 0.00002 = −0.0000014 ÷ 0.00002 = **−0.070**, matching backpropagation.'),
    ] },
  ],
  // Step 6: teach it by evolution first
  [
    { title: 'Evolution strategies: nudge everything, average the winners', subject: 'AI', screens: [
      recall('From Project 1, Go further: learning', 'An evolutionary algorithm: a **population** of controllers, score each with a **fitness**, keep the best, make copies with small random **mutations** drawn from a bell curve of width σ.'),
      ev('Searching a foggy field', 'Twenty friends stand round you in the fog and each takes a random step. They shout their heights. You walk towards the ones who climbed most, the best a little more.'),
      word('The words', 'An **evolution strategy** keeps one **centre**: one full set of weights. Each generation it makes nudged copies (all 212 weights nudged at once), runs each, and moves the centre to a **weighted average** of the best ones.'),
      play('Watch the centre climb', 'A made-up map of two controller numbers.', 'n5p3_es'),
      word('Weights by rank, not by score', 'Rank the kept copies. The best gets the biggest share. With 2 kept: 2/3 and 1/3. Ranks keep one freak score from taking over, and negative scores cause no trouble.'),
      board('One generation, one number', ['centre 1.0, σ = 0.2, nudges +1.5, −0.5, +0.5, −1.0', 'copies: 1.3, 0.9, 1.1, 0.8', 'distances: 2.4, 1.1, 2.0, 0.7 m', 'keep the best 2: 1.3 (share 2/3), 1.1 (share 1/3)', 'new centre = 2/3 × 1.3 + 1/3 × 1.1 = 1.233']),
      code('In code', 'A generic step for any list of numbers.', 'eps = rng.normal(0, 1, (pop, n))\ncands = centre + sigma * eps\nscores = np.array([run(c) for c in cands])\nbest = np.argsort(scores)[::-1][:keep]\nshares = np.arange(keep, 0, -1) / (keep * (keep + 1) / 2)\ncentre = shares @ cands[best]'),
      turnN('Kept copies, best first: **0.5** and **0.2**, with rank shares 2/3 and 1/3. What is the new centre?', 0.4, 0.001, '2/3 × 0.5 + 1/3 × 0.2 = 0.3333 + 0.0667 = **0.4**.'),
    ] },
    { title: 'Reward: you get what you pay for', subject: 'AI', screens: [
      recall('From Project 1, Go further: controller as numbers', 'The search chases the number, not what you meant. Forget to punish something bad and it will find controllers that do it.'),
      ev('Paying for weeds', 'Pay a child per weed pulled and you may find the flowers pulled too. They earned the money exactly as you said.'),
      word('The word', 'In learning control the fitness is usually called the **reward**. Pay for joint movement and the creature learns to **vibrate**. Pay for distance alone and it may learn to **dive forward** once and fall.'),
      board('An example reward', ['reward = metres forward − 5 if it fell − 0.01 × joules of motor energy', '4.0 m, did not fall, 120 J:', '4.0 − 0 − 1.2 = 2.8']),
      turnN('With that reward: **6.5 m**, it fell, **150 J**. What is the reward?', 0, 0.001, '6.5 − 5 − 1.5 = **0**. Falling cost it almost everything.'),
    ] },
    { title: 'The honest cost: simulated steps', subject: 'Science', screens: [
      ev('Two cooks', 'To compare two recipes fairly you count the eggs each one used, not the minutes: one cook may have a faster oven.'),
      word('The words', '**Wall-clock time** is time on your watch; it depends on your computer. The honest cost of a training method is the number of **simulated steps**: every physics step of every run.'),
      board('Counting', ['one run: 10 s at dt = 0.005 s = 2,000 steps', 'one generation: 50 runs × 2,000 = 100,000 steps', '300 generations: 30,000,000 steps']),
      turnN('Population **40**, **500** generations, runs of **2,000** steps. How many simulated steps in total?', 40000000, 0, '40 × 500 × 2,000 = **40,000,000**.'),
    ] },
  ],
  // Step 7: teach it with gradients, and compare fairly
  [
    { title: 'Gradient descent: small steps downhill', subject: 'Maths', screens: [
      recall('From step 5', 'The **gradient** says, for every weight, how fast the loss rises when that weight goes up.'),
      word('The words', '**Gradient descent**: move every weight a little against its slope, **w_new = w − η × slope**. The size of the step, **η** (eta), is the **learning rate**.'),
      board('By hand', ['L = (w − 3)², slope 2(w − 3), η = 0.1, start w = 0', 'slope −6:  w = 0 − 0.1 × (−6) = 0.6', 'slope −4.8:  w = 0.6 + 0.48 = 1.08', 'slope −3.84:  w = 1.464  ...creeping towards 3']),
      play('Too small, too big', 'Raise η until it zig-zags, then until it flies off.', 'n5p3_descent'),
      word('Why it flies off', 'Each step multiplies the gap to the bottom by **(1 − 2η)** here. Above η = 1 that factor is bigger than 1 in size, so the gap grows: the same limit as the over-steering in Project 1, Go further: breaking gain.'),
      turnN('L = (w − 3)², start at **w = 1**, **η = 0.25**. What is w after one step?', 2, 0.001, 'Slope 2 × (1 − 3) = −4. w = 1 − 0.25 × (−4) = **2**.'),
    ] },
    { title: 'Gradients through the physics', subject: 'AI', screens: [
      word('The idea', 'Distance depends on the last position, which depends on every step before, which depends on the network. The chain rule runs through it all: **differentiate through the simulator**. Then gradient descent can train the network directly.'),
      play('Where it breaks', 'Contact is on or off. Look at the slope on the flat part.', 'n5p3_kink'),
      word('The problem', 'A foot either touches or it does not. Where nothing touches, the slope is **zero**, and gradient descent gets no direction at all. At the moment of contact the slope jumps.'),
      word('Policy gradient', 'The way round it: add random noise to the actions, see which noisy runs did well, and change the network to make those actions more likely. You need gradients of the **network**, not of the physics. Like evolution, it learns from averages over nudges.'),
      turnR('Your contacts are hard on/off switches. Which gradient method should you use, and why?', 'A **policy gradient**. Differentiating through on/off contact gives zero or jumping slopes; a policy gradient only needs the network\'s gradient and learns from the noisy runs that did well.'),
    ] },
    { title: 'Checking against PyTorch', subject: 'Programming', screens: [
      word('The word', '**PyTorch** is a library that does backpropagation for you, called **autograd**. If your hand-written gradients and PyTorch\'s agree on the same weights and inputs, both are very likely right.'),
      word('Use 64-bit numbers', 'PyTorch uses 32-bit numbers by default: about 7 good digits. Agreement to 1e-6 then sits right at the edge of what 32-bit can show: it may pass by luck or fail for no real reason. Make every tensor with {{dtype=torch.float64}}.'),
      code('In code', 'A generic example: y = w² × x.', 'import torch\nw = torch.tensor(3.0, dtype=torch.float64, requires_grad=True)\nx = torch.tensor(2.0, dtype=torch.float64)\ny = w ** 2 * x\ny.backward()\nprint(w.grad)   # the slope of y for w'),
      turnN('What does {{w.grad}} print in that example?', 12, 0, 'The slope of w² × x for w is 2 × w × x = 2 × 3 × 2 = **12**.'),
    ] },
    { title: 'Comparing fairly: seeds, median and spread', subject: 'Statistics', screens: [
      recall('From Project 1, Go further: noisy world, and Project 4, Go further: spray planes', 'A seed fixes the random numbers, so a run can be repeated. Give every method the same seeds, and never call two results different when they are closer than their spread.'),
      ev('One great game', 'Judging a player on their best game of the season tells you about luck. Their typical game tells you about the player.'),
      word('The words', 'Train each method with several seeds. Report the **median**: the middle value when sorted. Report the **spread**: here, worst seed to best. Put both methods on the same x axis: simulated steps.'),
      play('Seeds side by side', 'Made-up curves. Change the number of seeds.', 'n5p3_seeds'),
      turnN('Five seeds end at **4.1, 6.3, 2.2, 5.0, 5.8 m**. What is the median, in metres?', 5, 0.001, 'Sorted: 2.2, 4.1, 5.0, 5.8, 6.3. The middle one is **5.0 m**. The spread is 2.2 to 6.3 m.'),
    ] },
  ],
  // Step 8: change the world and see what it really learned
  [
    { title: 'Learned to walk, or learned one floor?', subject: 'AI', screens: [
      recall('From Project 1, Go further: unseen runway', 'Doing well on the training conditions but badly on new ones is **overfitting**. The honest score comes from **unseen** conditions.'),
      ev('One tennis court', 'A player who has only ever played on one grass court may fall apart on clay. The ball bounces differently, and nothing they learned prepared them.'),
      word('The word', '**Generalisation** is doing well on conditions never seen in training. For your creature: slopes, steps, and slippery floors.'),
      board('What changes on a slope', ['a 16 kg creature on a 10° slope uphill', 'weight along the slope: 16 × 9.81 × sin 10° = 27.3 N', 'a steady pull backwards it never felt on flat ground']),
      board('Friction cut by a third', ['μ = 0.8 becomes 0.8 × 2/3 = 0.533', 'slip angle: arctan 0.8 = 38.7°  →  arctan 0.533 = 28.1°', 'feet that held before may now slide']),
      turnN('Training used **μ = 0.6**. Cut it by a third. At what slope angle does a foot now start to slip, in degrees?', 21.8, 0.05, '0.6 × 2/3 = 0.4. arctan 0.4 = **21.8°**, down from 31.0°.'),
    ] },
    { title: 'Training on many worlds', subject: 'AI', screens: [
      word('The word', '**Domain randomisation**: give every training run a random world, with its own slope, friction and steps. The controller cannot memorise one floor, so it has to learn something that works on many.'),
      word('It has a cost', 'A controller trained on many worlds is usually a little worse on the flat ground than one trained only on flat ground. Report both numbers: what generalisation bought, and what it cost.'),
      svgPic('Your table', 'Made-up numbers. Drop = (flat − condition) ÷ flat.', SVG_GEN),
      turnN('Flat ground **8.0 m**, low friction **5.2 m**. What is the drop, in percent?', 35, 0.01, '(8.0 − 5.2) ÷ 8.0 = 0.35 = **35%**.'),
    ] },
  ],
  // Step 9: write it up with its limits
  [
    { title: 'Limits, and the reality gap', subject: 'Science', screens: [
      recall('From Project 1, step 10', 'Passing tests is **verification**: the code does your maths right. Whether the maths matches the real world is **validation**.'),
      ev('A flight simulator', 'Hours in a good simulator help a pilot, but the first real landing still feels different. The simulator left things out.'),
      word('The word', 'The difference between how a controller does in simulation and on a real robot is the **reality gap**. Your limits list names what you left out: rigid bodies, no muscles or tendons, point feet, no sensing delay.'),
      board('Sensing delay, in numbers', ['real sensors report late, say 40 ms', 'at 1 m/s, the creature moves 1 × 0.04 = 0.04 m before it knows', 'your simulated creature never has this problem']),
      turnN('The creature walks at **1.5 m/s** and its sensors are **40 ms** late. How far does it move before it senses where it is, in cm?', 6, 0.01, '1.5 × 0.04 = 0.06 m = **6 cm**.'),
    ] },
    { title: 'Discovery or exploit?', subject: 'Science', screens: [
      ev('A speedrunner', 'Video-game speedrunners find walls they can walk through. It is clever, but it tells you about the game\'s bugs, not about running.'),
      word('The word', 'An **exploit** is a behaviour that only works because of a flaw in your simulator: feet sunk into a soft floor and fired out, or friction that grips too well. A **discovery** would work in the real world too.'),
      word('How to tell', 'Change the simulator, not the controller: halve dt, stiffen the floor, change the contact model. A real gait survives. An exploit vanishes or breaks.'),
      turnR('Your creature hops forward using a trick that stops working when you halve dt. Discovery or exploit?', 'An **exploit**. A behaviour that depends on the step size is using an error in the simulation, not real physics.'),
    ] },
  ],
];
