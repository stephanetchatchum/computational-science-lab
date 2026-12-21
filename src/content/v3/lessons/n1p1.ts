/**
 * Lessons for project n1p1 (Dodge the Debris): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Every number here is checked in tests/lessons_n1p1.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, pic, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

const SVG_VEC = S(560, 200, DEFS +
  `<line x1="60" y1="170" x2="520" y2="170" stroke="#8b949e" stroke-width="1.5"/><line x1="60" y1="170" x2="60" y2="20" stroke="#8b949e" stroke-width="1.5"/>` +
  A(60, 170, 330, 50) + `<circle cx="330" cy="50" r="6" fill="#9d8cff"/>` +
  T(345, 45, '(x, y, z)', '#9d8cff') + T(150, 95, 'length', '#f0883e', 'end') +
  T(300, 130, 'length = √(x² + y² + z²)', '#e6edf3', 'start', 15) + T(300, 155, 'Pythagoras, one more number', '#8b949e', 'start', 13));
const SVG_UNIT = S(560, 170, DEFS +
  `<circle cx="120" cy="90" r="60" fill="rgba(88,166,255,.25)" stroke="#58a6ff"/>` + A(120, 90, 162, 48) + T(150, 80, '1', '#f0883e', 'start', 13) +
  T(120, 165, 'direction: length 1', '#8b949e', 'middle', 13) +
  `<circle cx="400" cy="90" r="60" fill="rgba(88,166,255,.25)" stroke="#58a6ff"/>` + A(400, 90, 470, 20) + `<circle cx="470" cy="20" r="5" fill="#9d8cff"/>` +
  T(400, 165, 'direction × radius = position', '#8b949e', 'middle', 13) + T(245, 95, '× 1.063', '#e3b341', 'middle', 15));
const SVG_CLASS = S(560, 180, DEFS + R(20, 50, 170, 80, '#e3b341', 'rgba(227,179,65,.10)') + T(105, 85, 'class Debris', '#e3b341', 'middle', 15) + T(105, 110, 'the blueprint', '#8b949e', 'middle', 12) +
  A(195, 90, 255, 40) + A(195, 90, 255, 90) + A(195, 90, 255, 140) +
  [0, 1, 2].map(i => R(260, 20 + i * 50, 280, 40) + T(275, 45 + i * 50, ['bolt:    pos, vel', 'panel:   pos, vel', 'station: pos, vel'][i], '#e6edf3', 'start', 13)).join('') +
  T(400, 178, 'three objects, each with its own numbers', '#8b949e', 'middle', 12));
const SVG_LOOPVEC = S(560, 170, R(20, 20, 240, 130, '#f0883e', 'rgba(240,136,62,.08)') + T(140, 45, 'for each object:', '#f0883e', 'middle') +
  [0, 1, 2, 3].map(i => T(40, 75 + i * 20, `move object ${i + 1} ...`, '#e6edf3', 'start', 12)).join('') +
  R(300, 20, 240, 130, '#3fb950', 'rgba(63,185,80,.08)') + T(420, 45, 'pos = pos + vel * dt', '#3fb950', 'middle') +
  T(420, 90, 'all 20,000 rows at once', '#e6edf3', 'middle', 13) + T(420, 115, 'inside compiled NumPy code', '#8b949e', 'middle', 12));
const SVG_27 = S(560, 210, [0, 1, 2].map(i => [0, 1, 2].map(j => `<rect x="${40 + i * 50}" y="${30 + j * 50}" width="48" height="48" fill="${i === 1 && j === 1 ? 'rgba(240,136,62,.35)' : 'rgba(227,179,65,.15)'}" stroke="#e3b341"/>`).join('')).join('') +
  T(115, 200, '2D: 3 × 3 = 9 boxes', '#e3b341', 'middle', 13) +
  [0, 1, 2].map(k => [0, 1, 2].map(i => [0, 1, 2].map(j => `<rect x="${270 + k * 95 + i * 26}" y="${60 + j * 26}" width="24" height="24" fill="${k === 1 && i === 1 && j === 1 ? 'rgba(240,136,62,.35)' : 'rgba(227,179,65,.15)'}" stroke="#e3b341" stroke-width="1"/>`).join('')).join('') + T(309 + k * 95, 50, ['layer below', 'own layer', 'layer above'][k], '#8b949e', 'middle', 11)).join('') +
  T(405, 200, '3D: 3 layers × 9 = 27 boxes', '#e3b341', 'middle', 13));
const SVG_PIPE = S(560, 170, DEFS + R(10, 50, 160, 60) + T(90, 77, 'grid or tree', '#e6edf3', 'middle', 13) + T(90, 97, 'which pairs?', '#8b949e', 'middle', 12) +
  R(200, 50, 160, 60) + T(280, 77, 'root finder', '#e6edf3', 'middle', 13) + T(280, 97, 'exactly when?', '#8b949e', 'middle', 12) +
  R(390, 50, 160, 60, '#3fb950', 'rgba(63,185,80,.12)') + T(470, 77, 'warning table', '#e6edf3', 'middle', 13) + T(470, 97, 'how bad?', '#8b949e', 'middle', 12) +
  A(172, 80, 196, 80) + A(362, 80, 386, 80) + T(280, 150, 'each stage only handles what the last one passed on', '#8b949e', 'middle', 12));

export const LESSONS: Lesson[][] = [
  // Step 1: put the station and the catalogue on screen
  [
    { title: 'What is up there', subject: 'Science', screens: [
      ev('A crowded motorway', 'Picture a motorway where nobody can brake or steer much, and the cars are doing 8 km every second. Most never meet. But there are tens of thousands of them, and a few lanes cross.'),
      pic('The real picture', 'Each dot is a tracked object: old rocket parts, dead satellites, bolts. The red flashes are pairs that are close right now. Drag to turn it.', 'orbitshell'),
      word('The words', 'An **orbit** is the path an object takes round the Earth. Its **altitude** is its height above the ground. The list of every tracked object is the **catalogue**. Your station flies at about **400 km** altitude.'),
      board('Picking a unit for the screen', ['Earth\'s radius is 6,371 km', 'call that 1 unit on screen', 'the station is 6,371 + 400 = 6,771 km from the centre', 'on screen: 6,771 ÷ 6,371 = 1.063 units', 'a thin shell, just outside the sphere']),
      turnN('An object is **800 km** up. How many screen units is it from the centre of the Earth? (Earth\'s radius = 6,371 km = 1 unit.)', 1.1256, 0.002, '(6,371 + 800) ÷ 6,371 = 7,171 ÷ 6,371 = **1.1256** units.'),
    ] },
    { title: 'Direction and distance', subject: 'Maths', screens: [
      recall('From Project 1, step 4', 'The length of an arrow with two parts comes from Pythagoras: speed = √(vz² + vy²). In 3D there is one more part, and the same idea works.', ),
      svgPic('Length of a 3D arrow', 'An arrow from the centre to (x, y, z) has a length. Add the squares of all three numbers, then take the square root.', SVG_VEC),
      word('Length 1: a pure direction', 'Divide each part of an arrow by its length and you get an arrow of length **1** pointing the same way. It is called a **unit vector**: a direction with no size. Multiply it by any distance to go that far in that direction.'),
      svgPic('Placing an object', 'Pick a random direction, make its length 1, then stretch it to the object\'s distance from the centre.', SVG_UNIT),
      code('In code', 'A random direction from three random numbers, then stretched. Shown on a single point.', 'import numpy as np\nrng = np.random.default_rng(1)\nd = rng.normal(size=3)        # three random numbers\nd = d / np.linalg.norm(d)     # now length 1\nposition = d * 1.063          # 400 km up, in Earth units'),
      turnN('How long is the arrow to the point **(2, 3, 6)**?', 7, 0, '√(4 + 9 + 36) = √49 = **7**.'),
    ] },
    { title: 'Thousands of points, one object', subject: 'Programming', screens: [
      ev('A sheet of stickers', 'Peeling 2,000 stickers one at a time takes all afternoon. One printed sheet with 2,000 dots on it goes on in a second. The computer feels the same way about drawing.'),
      word('Why spheres stall', 'Every Ursina {{Entity}} is drawn separately, with its own shape. Two thousand sphere entities means two thousand separate jobs every frame. A **mesh** is one shape built from a list of corner points, called **vertices**. One mesh drawn as points is one job, however many points.'),
      code('In code', 'Hand Ursina a list of positions and ask for points. The station is its own entity so it can have its own colour.', "from ursina import Entity, Mesh, color\n\ndots = Entity(model=Mesh(vertices=positions, mode='point', thickness=3))\nstar = Entity(model='sphere', scale=0.02, position=(1.063, 0, 0), color=color.red)"),
      turnN('You draw **2,000** objects as one point mesh, plus one sphere for the station and one for Earth. How many entities is that?', 3, 0, 'One mesh for all 2,000 dots, one station, one Earth: **3** entities instead of 2,002.'),
    ] },
  ],
  // Step 2: write the checks for root-finding
  [
    { title: 'What a root is', subject: 'Maths', screens: [
      ev('When does the ball land?', 'Throw a ball up. Its height changes with time. "When does it land?" means "at what time is the height zero?" Many questions turn into "where does this become zero?"'),
      word('The word', 'A **root** of a function f is an input x where **f(x) = 0**. For f(x) = x² − 2 the root is √2 = 1.41421..., because 1.41421² − 2 is zero.'),
      word('Why this project needs roots', 'Two objects are closest at the moment their distance stops shrinking. "The rate of change of the distance is zero" is a root. So you build a root finder first, and test it on x² − 2, where you already know the answer.'),
      board('A sign change traps a root', ['f(x) = x² − 2', 'f(1) = 1 − 2 = −1      negative', 'f(2) = 4 − 2 = 2       positive', 'a smooth curve from below zero to above zero must cross zero', 'so a root lies between 1 and 2']),
      turnN('f(x) = x² − 2. What is **f(1.5)**?', 0.25, 0.001, '1.5² − 2 = 2.25 − 2 = **0.25**: positive, so the root is below 1.5.'),
    ] },
    { title: 'Bisection: halve the gap', subject: 'Maths', screens: [
      ev('Guess my number', 'I pick a number from 1 to 100. You say 50; I say "lower". You say 25. Each guess throws away half of what is left, and you never lose track of where the number is.'),
      word('The words', 'Two points where f has opposite signs make a **bracket**: the root must be between them. **Bisection** checks the middle, keeps the half where the sign still changes, and repeats.'),
      play('Watch it close in', 'Add halvings one at a time. The band is the bracket.', 'n1p1_bisect'),
      board('Two steps on paper, between 0 and 2', ['f(0) = −2 (neg),  f(2) = 2 (pos)', 'middle 1:  f(1) = −1, negative like f(0)  →  keep [1, 2]', 'middle 1.5:  f(1.5) = 0.25, positive like f(2)  →  keep [1, 1.5]', 'width: 2 → 1 → 0.5']),
      word('Each step halves the width', 'After n steps the width is the start width ÷ 2ⁿ. That is slow but certain: it can never lose a root that is inside the bracket.'),
      turnN('Start with a bracket **2** wide. How many halvings until it is narrower than **10⁻¹²** (0.000000000001)?', 41, 0, '2 ÷ 2ⁿ < 10⁻¹² needs 2ⁿ > 2 × 10¹². 2⁴⁰ is about 1.1 × 10¹², too small; 2⁴¹ is about 2.2 × 10¹². So **41** halvings.'),
    ] },
    { title: 'Tests that expect an error', subject: 'Programming', screens: [
      recall('From Project 1, step 7', 'A test runs your code on a case where you know the answer and uses {{assert}} to fail loudly if it is wrong. {{np.isclose}} compares decimals.'),
      word('A function with no name', 'The tests write {{f = lambda x: x * x - 2.0}}. A **lambda** is a one-line function: inputs before the colon, the answer after it. It is the same as a {{def}} with one {{return}}. You can hand it to another function, like {{bisect(f, 0.0, 2.0, tol=1e-12)}}.'),
      ev('Testing a fire alarm', 'You test a fire alarm by holding smoke under it. The test passes when it **does** go off. Some code should also refuse to carry on, and a test can check that it refuses.'),
      word('Errors on purpose', 'When code meets a situation it cannot handle it should stop with an **exception**. {{raise ValueError(\'no sign change\')}} stops and names the problem. {{try:}} runs code that might stop; {{except ValueError:}} catches that stop.'),
      code('In code', 'A generic example: a test that passes only if the error happens.', "def test_sqrt_refuses_negatives():\n    try:\n        safe_sqrt(-4)\n    except ValueError:\n        return                       # it refused: pass\n    raise AssertionError('should refuse')"),
      word('Reading 1e-12', '**1e-12** is Python for 1 × 10⁻¹²: a decimal point followed by eleven zeros and a 1. **1e-9** is 0.000000001. The number after the e says how many places to move the decimal point.'),
      turnN('{{f = lambda x: 3 * x + 1}}. What is {{f(4)}}?', 13, 0, '3 × 4 + 1 = **13**.'),
    ] },
  ],
  // Step 3: write bisection and Newton
  [
    { title: 'Bisection in code', subject: 'Programming', screens: [
      recall('From step 2', 'Bisection keeps a bracket [a, b] where f changes sign, checks the middle, and keeps the half that still has the sign change.'),
      word('Same sign, quickly', 'f(a) and f(m) have opposite signs exactly when **f(a) × f(m) < 0**: a negative times a positive is negative. If f(a) × f(b) > 0 at the start there is no bracket, so raise a {{ValueError}}.'),
      code('A while loop that halves', 'A different job with the same shape: halve a number until it is small, counting the steps.', 'x = 100.0\nsteps = 0\nwhile x > 1.0:\n    x = x / 2\n    steps += 1\nprint(steps)   # 7'),
      turnN('A bracket from **0 to 4**, and you stop when the width is under **0.01**. How many halvings?', 9, 0, '4 ÷ 2⁸ = 0.0156, not yet. 4 ÷ 2⁹ = 0.0078, under 0.01. So **9**.'),
    ] },
    { title: 'Newton\'s method: follow the slope', subject: 'Maths', screens: [
      ev('Down a hill in fog', 'You cannot see the valley, but you can feel the slope under your feet. Assume the ground keeps that slope, work out where it would reach the bottom, and walk there. Then feel again.'),
      recall('From the maths check', 'A derivative f′(x) is a rate of change: the slope of the curve at x. For f(x) = x² − 2 it is f′(x) = 2x.'),
      word('The word', 'The **tangent** is the straight line that just touches the curve at one point, with the curve\'s slope there. Newton\'s method follows the tangent down to zero and uses that spot as the next guess.'),
      play('Slide down the tangent', 'Add steps. Each orange line is a tangent; where it meets zero is the next guess.', 'n1p1_newton'),
      board('Where the tangent hits zero', ['the tangent at x drops f(x) over a run, with slope f′(x)', 'slope = rise ÷ run, so run = f(x) ÷ f′(x)', 'next x = x − f(x) ÷ f′(x)', 'x = 1:  1 − (−1) ÷ 2 = 1.5', 'x = 1.5:  1.5 − 0.25 ÷ 3 = 1.41667']),
      board('The correct digits double', ['guess 1        off by 0.086', 'guess 1.5      off by 0.0025', 'guess 1.41667  off by 0.000002', 'next           off by 0.0000000000016', 'a few steps reach full accuracy']),
      turnN('Do one Newton step on x² − 2 from **x = 1.5**. What is the next guess? (Give 4 decimal places.)', 1.4167, 0.0005, '1.5 − (1.5² − 2) ÷ (2 × 1.5) = 1.5 − 0.25 ÷ 3 = **1.4167**.'),
    ] },
    { title: 'When Newton fails', subject: 'Maths', screens: [
      ev('Fast but fragile', 'A sports car is quick on a good road and useless in a ploughed field. Newton is the sports car; bisection is the tractor.'),
      play('Start in the wrong place', 'Set x₀ to 0 and take a step.', 'n1p1_newton', { x0: 0, n: 1 }),
      word('Why it fails there', 'At x = 0 the slope is 0. The tangent is flat and never reaches zero, and x − f(x) ÷ 0 divides by zero. Near a flat spot the next guess is thrown far away instead.'),
      word('Guard it', 'Count the steps. If they pass a limit, say 50, without the change getting smaller than tol, **raise** an error rather than return a wrong answer. Return the root **and** the step count, so the test can check it was fast.'),
      code('In code', 'A capped loop, on a generic job.', "for it in range(1, 51):\n    x_new = improve(x)\n    if abs(x_new - x) < tol:\n        return x_new, it\n    x = x_new\nraise RuntimeError('did not converge')"),
      turnN('For f(x) = x² − 2, what is the slope **f′(0)**?', 0, 0, 'f′(x) = 2x, so f′(0) = **0**: a flat tangent, and Newton divides by zero.'),
    ] },
  ],
  // Step 4: measure the best step size for a derivative
  [
    { title: 'A slope from two points', subject: 'Maths', screens: [
      ev('Average speed', 'Your speed right now is hard to measure. Distance gone in the next second, divided by one second, is easy and nearly right. A shorter interval would be closer still.'),
      word('The words', 'Estimating a derivative from nearby values is a **finite difference**. The **forward difference** looks one step **h** ahead: (f(x+h) − f(x)) ÷ h. The **central difference** looks one step each way: (f(x+h) − f(x−h)) ÷ 2h.'),
      play('Two estimates of one slope', 'f = sin, at x = 1. The true slope is cos 1 = 0.5403. Shrink h.', 'n1p1_slope'),
      board('With h = 0.1', ['forward: (sin 1.1 − sin 1) ÷ 0.1 = 0.4974', 'central: (sin 1.1 − sin 0.9) ÷ 0.2 = 0.5394', 'true: cos 1 = 0.5403', 'forward error 0.0429,  central error 0.0009']),
      turnN('At h = 0.1, the forward difference gives **0.4974** and the truth is **0.5403**. What is the error?', 0.0429, 0.0002, '0.5403 − 0.4974 = **0.0429**.'),
    ] },
    { title: 'Truncation error: when h is too big', subject: 'Maths', screens: [
      recall('From Project 1, Go further: step size', 'Every step of your flight was slightly wrong because it pretended something stayed the same over the step: **truncation error**. Halving dt halved it: **first order**.'),
      board('Halve h and watch', ['h = 0.1:   forward 0.0429,   central 0.00090', 'h = 0.05:  forward 0.0213,   central 0.00023', 'forward: halved  →  first order', 'central: quartered  →  second order']),
      word('Second order', 'The central difference\'s errors on the two sides cancel each other out, mostly. What is left shrinks with **h²**: make h 10 times smaller and the error is 100 times smaller. This is called **second order**.'),
      turnN('The central error is **0.0009** at h = 0.1. Roughly what is it at **h = 0.01**? (Give it as a decimal.)', 0.000009, 0.000001, 'h is 10 times smaller, so the error is 10² = 100 times smaller: 0.0009 ÷ 100 = **0.000009**.'),
    ] },
    { title: 'The computer\'s smallest step', subject: 'Programming', screens: [
      recall('From Project 1, Go further: stall test', '0.1 + 0.2 gives 0.30000000000000004: the computer stores decimals slightly rounded.'),
      ev('A ruler with millimetre marks', 'With a millimetre ruler you cannot measure a tenth of a millimetre. Anything smaller than one mark just disappears.'),
      word('The word', 'A computer number keeps about 16 significant digits. The gap between 1 and the next number it can store is **machine epsilon**, **ε = 2.2 × 10⁻¹⁶**. Add less than half of that to 1 and nothing changes: {{1 + 1e-17 == 1}} is {{True}}.'),
      board('Why tiny h goes wrong', ['h = 1e-12:  sin(1 + h) and sin(1) agree in their first 12 digits', 'subtracting them leaves only about 4 good digits', 'then dividing by a tiny h blows the noise up', 'the rounding error is roughly ε ÷ h: smaller h, bigger error']),
      turnR('Does {{1 + 1e-17 == 1}} give True or False, and why?', '**True**. 1e-17 is smaller than half of machine epsilon (about 1.1e-16), so 1 + 1e-17 rounds back to exactly 1.'),
    ] },
    { title: 'The best h: two errors fighting', subject: 'Maths', screens: [
      word('Two errors, opposite ways', 'Truncation error shrinks as h shrinks. Rounding error, about ε ÷ h, grows as h shrinks. The total is smallest where the two are about equal.'),
      word('Log axes', 'The errors run from 0.1 down to 0.00000000001. On ordinary axes all but the biggest would sit on the floor. **Log axes** space powers of ten evenly: 1e-12, 1e-11, 1e-10 are equal steps apart. Plot with {{plt.loglog(h_values, errors)}}.'),
      play('Find the bottom of each V', 'Move h from right to left.', 'n1p1_vcurve'),
      board('What theory predicts', ['forward: best h ≈ √ε = √(2.2 × 10⁻¹⁶) ≈ 1.5 × 10⁻⁸', 'central: best h ≈ cube root of ε ≈ 6 × 10⁻⁶', 'measured on sin at x = 1:', 'forward best at h = 1e-8, error 3.0e-9', 'central best at h = 1e-5, error 1.1e-11']),
      code('A list of powers of ten', 'Make the h values with a list comprehension, a loop written inside square brackets.', 'hs = [10.0 ** -k for k in range(1, 17)]   # 1e-1 ... 1e-16'),
      turnN('For the forward difference the best h is about √ε, with ε = 2.2 × 10⁻¹⁶. That is about 1.5 × 10 to what power?', -8, 0, '√(2.2 × 10⁻¹⁶) ≈ 1.5 × 10⁻⁸, so the power is **−8**.'),
    ] },
  ],
  // Step 5: write one object, the slow way
  [
    { title: 'Why an orbit does not fall down', subject: 'Physics', screens: [
      ev('Throwing a stone harder', 'Throw a stone sideways and it lands a few metres away. Throw harder and it lands further. Now imagine a throw so fast that by the time it has fallen a metre, the round Earth has curved away by a metre below it.'),
      play('Newton\'s cannon', 'Change the sideways speed. Find the one that goes round in a circle.', 'n1p1_cannon'),
      word('The words', 'Gravity pulls every object towards Earth\'s centre. Its strength is **μ ÷ r²**, where r is the distance from the centre and **μ = 3.986 × 10¹⁴ m³/s²** is Earth\'s gravity constant. An orbit is falling all the time and always missing.'),
      word('Going round a circle', 'To go round a circle of radius r at speed v, something must pull you towards the centre with an acceleration of **v² ÷ r**. Swing a ball on a string: faster or tighter needs a harder pull.'),
      board('The circular speed', ['pull needed = pull of gravity', 'v² ÷ r = μ ÷ r²', 'multiply both sides by r:  v² = μ ÷ r', 'v = √(μ ÷ r)', 'r = 6,771,000 m:  v = 7,672.6 m/s, one lap in 92.4 min']),
      turnN('What is the circular speed at **800 km** altitude, in m/s? (r = 6,371,000 + 800,000 m.)', 7455.5, 2, '√(3.986 × 10¹⁴ ÷ 7,171,000) = **7,455.5 m/s**. Slower than at 400 km: a lower orbit is a faster orbit.'),
    ] },
    { title: 'Classes: one blueprint, many objects', subject: 'Programming', screens: [
      ev('A cookie cutter', 'One cutter, many cookies. Each cookie is its own, with its own icing, but they all have the same shape because they came from the same cutter.'),
      svgPic('Blueprint and objects', 'The class is written once. Each object made from it carries its own numbers.', SVG_CLASS),
      recall('From Project 1, step 4', 'An **attribute** is a value stored on an object, like {{aircraft.vy}}. A class is how you make your own kind of object with its own attributes.'),
      word('The words', 'A **class** is the blueprint. {{__init__}} runs once when an object is made and sets its attributes. Inside the class, **self** means "this particular object". A function inside a class is a **method**: {{bolt.step(1.0)}} runs {{step}} on the bolt.'),
      code('In code', 'A generic example: a counter that remembers its own total.', 'class Counter:\n    def __init__(self, start):\n        self.total = start\n\n    def add(self, n):\n        self.total = self.total + n\n\nc = Counter(10)\nc.add(5)\nprint(c.total)   # 15'),
      turnN('Using that class: {{c = Counter(3)}}, then {{c.add(4)}} twice. What is {{c.total}}?', 11, 0, '3 + 4 + 4 = **11**.'),
    ] },
    { title: 'Gravity as an arrow, and a step that keeps the circle', subject: 'Physics', screens: [
      recall('From step 1', 'A **unit vector** is a direction of length 1: divide an arrow by its length. The pull of gravity points from the object to the centre, so its direction is −r ÷ |r|, where |r| means the length of r.'),
      board('Gravity as an arrow', ['size: μ ÷ |r|²', 'direction: −r ÷ |r|', 'together: a = −μ × r ÷ |r|³', 'one line of NumPy:  a = -MU * r / np.linalg.norm(r)**3']),
      recall('From Project 1, step 8', 'A fixed time step dt moves the state forward a little at a time. Each step is slightly wrong.'),
      play('Plain Euler against leapfrog', 'Both use the same gravity. Change the step.', 'n1p1_integrators'),
      word('Leapfrog', 'Plain Euler moves with the old speed, and every step adds a little energy, so the orbit spirals out. **Leapfrog** does: half the speed change (**half kick**), the move with that speed (**drift**), then the other half of the speed change using the new position. It keeps the circle round.'),
      board('The numbers, dt = 1 s, one 90-minute run', ['plain Euler: the radius drifts by 95 km', 'leapfrog: the radius drifts by 4 m', 'the guide\'s test allows 1 km', 'only leapfrog passes']),
      turnN('How strong is gravity at the station, in m/s²? Use μ ÷ r² with r = **6,771,000 m**.', 8.69, 0.02, '3.986 × 10¹⁴ ÷ 6,771,000² = **8.69 m/s²**, almost as strong as on the ground. Astronauts float because they are falling round the Earth, not because gravity is gone.'),
    ] },
  ],
  // Step 6: now do twenty thousand at once
  [
    { title: 'One line for every object', subject: 'Programming', screens: [
      recall('From Project 2, Blood Over the Ridge', 'A NumPy **array** holds many numbers in a grid, and {{a * 2}} works on every number at once.'),
      ev('Hand-writing invitations', 'Writing 20,000 invitations by hand takes weeks. Printing them takes an afternoon. Same words, a different way of making them.', SVG_LOOPVEC),
      word('The words', 'Replacing a Python loop over objects with one operation on a whole array is **vectorising**. The catalogue becomes two arrays of **shape (N, 3)**: N rows, one per object, and 3 columns, x, y and z.'),
      word('Lengths of every row', '{{np.linalg.norm(pos, axis=1, keepdims=True)}} gives the length of each row. **axis=1** means "across each row". **keepdims=True** keeps the answer as shape (N, 1), a column, so it divides each row of pos by its own length.'),
      code('In code', 'A generic example: move many balls at once.', 'pos = np.zeros((5, 3))          # 5 balls, x y z\nvel = np.ones((5, 3))\npos = pos + vel * 0.1           # all 5 move, no loop'),
      turnN('How many numbers are in a position array of shape **(20000, 3)**?', 60000, 0, '20,000 × 3 = **60,000**.'),
    ] },
    { title: 'Timing code, and checking it agrees', subject: 'Programming', screens: [
      ev('A stopwatch', 'To compare two runners you time both, on the same track, more than once. One lucky run proves nothing.'),
      code('Timing in Python', '{{time.perf_counter()}} reads a precise clock. Run the code a few times and keep the fastest, which has the least disturbance from other programs.', 'import time\nbest = 1e9\nfor _ in range(5):\n    t0 = time.perf_counter()\n    do_the_work()\n    best = min(best, time.perf_counter() - t0)'),
      word('The word', '**Speedup** is the slow time divided by the fast time. A speedup of 100 means the fast version does in one second what the slow one does in 100.'),
      recall('From Project 1, step 7', '{{np.isclose}} checks two decimals are close. {{np.allclose(a, b, atol=1e-9)}} does the same for every number in two arrays at once.'),
      word('Why the check matters', 'A fast answer that is wrong is worthless. The test that the loop version and the array version give the same positions, to 1e-9, is what makes your speedup mean anything.'),
      turnN('One step takes **2.4 s** with the loop and **0.016 s** with arrays. What is the speedup?', 150, 0.5, '2.4 ÷ 0.016 = **150** times.'),
    ] },
  ],
  // Step 7: find close pairs three ways
  [
    { title: 'How many pairs?', subject: 'Maths', screens: [
      ev('Handshakes at a party', 'Four people meet and everyone shakes everyone\'s hand. That is 6 handshakes. With 40 people it is 780. The number of pairs grows much faster than the number of people.'),
      play('Count the lines', 'Each line is one pair to check.', 'n1p1_pairs'),
      board('Why n(n − 1) ÷ 2', ['each of n objects pairs with the n − 1 others', 'that counts every pair twice: A with B, and B with A', 'pairs = n × (n − 1) ÷ 2', '4 objects: 4 × 3 ÷ 2 = 6', '20,000 objects: 199,990,000']),
      word('The name', 'Checking every pair is **brute force**. It is simple and certainly right, which makes it the reference the clever methods must match.'),
      turnN('How many pairs does brute force check for **2,000** objects?', 1999000, 0, '2,000 × 1,999 ÷ 2 = **1,999,000**.'),
    ] },
    { title: 'A grid of boxes', subject: 'Programming', screens: [
      ev('Sorting post by street', 'A postman does not compare every letter with every house. Letters are sorted by street first, and each letter is only matched with houses on its own street.'),
      play('Only look next door', 'Move the object and the warning distance.', 'n1p1_grid'),
      word('The rule', 'Make each box exactly as wide as the warning distance R. Then a partner closer than R can be at most one box away, in any direction, including the diagonals.'),
      svgPic('9 in 2D, 27 in 3D', 'The object\'s own box plus every box touching it.', SVG_27),
      word('The words', 'Sorting objects into boxes by position is **spatial hashing**. The box number on each axis is **floor(position ÷ R)**. Store the boxes in a dictionary: the key is the tuple of box numbers, like {{(2, -1, 0)}}, the value is the list of objects inside.'),
      board('The trap with negative positions', ['floor rounds DOWN:  floor(−0.3) = −1', 'int() chops towards zero:  int(−0.3) = 0', 'with int(), −0.3 and +0.3 land in the same box', 'use np.floor or math.floor']),
      turnN('Box side R = **50,000 m**. Which box number does x = **125,000 m** fall in?', 2, 0, 'floor(125,000 ÷ 50,000) = floor(2.5) = **2**.'),
    ] },
    { title: 'Sets: each pair once', subject: 'Programming', screens: [
      ev('A guest list', 'A guest list has each name once. Write a name twice and it is still one guest. Order does not matter either.'),
      word('The word', 'A Python **set** holds things with no repeats and no order: {{{(1, 2), (3, 4)} }}. Two sets are equal if they hold the same things, in any order. That is how the test compares your three methods.'),
      word('One way round', '(1, 2) and (2, 1) are different tuples but the same pair. Always store the smaller index first: {{(min(i, j), max(i, j))}}. Then the grid, the tree and brute force write each pair the same way.'),
      turnN('How many items are in {{{(1, 2), (1, 2), (3, 4)} }}?', 2, 0, 'The repeated (1, 2) is kept once, so **2** items.'),
    ] },
    { title: 'A k-d tree', subject: 'Programming', screens: [
      ev('Twenty questions', '"Is it bigger than a breadbox?" Each yes-or-no question cuts the possibilities in half. Twenty questions can pick one thing out of a million.'),
      play('Cut and cut again', 'Add levels of cuts.', 'n1p1_kdtree'),
      word('The word', 'A **k-d tree** cuts space at the middle object, then cuts each half the other way, and so on. To find neighbours you skip every box that is too far away. SciPy has one built in: {{cKDTree}}.'),
      code('In code', 'A generic example on 100 random points in 2D. {{query_pairs}} returns a set of (i, j) with i < j.', 'from scipy.spatial import cKDTree\npts = np.random.default_rng(0).random((100, 2))\nclose = cKDTree(pts).query_pairs(r=0.05)'),
      turnN('Each level of cuts halves the objects per box. How many levels until **1,024** objects are down to one per box?', 10, 0, '2¹⁰ = 1,024, so **10** levels.'),
    ] },
  ],
  // Step 8: time all three and make the table
  [
    { title: 'How cost grows: big-O', subject: 'Maths', screens: [
      ev('Coats and handshakes', 'Double the guests at a party and the coats to hang up double. The handshakes go up four times. Same party, two very different kinds of growth.'),
      play('Watch the gap open', 'Slide N up.', 'n1p1_growth'),
      word('The words', 'How the work grows with the size N is written in **big-O**. Brute force is **O(N²)**: double N, four times the work. The grid and tree are about **O(N log N)**: double N, a bit more than twice the work.'),
      board('Predicting brute force', ['O(N²): time × (new N ÷ old N)²', '5,000 → 20,000 is 4 times N', 'so 4² = 16 times the time', 'useful when a run would take too long to wait for']),
      turnN('Brute force takes **2 s** for 5,000 objects. Roughly how long for **20,000**, in seconds?', 32, 0.5, '4 times N gives 4² = 16 times the time: 2 × 16 = **32 s**.'),
    ] },
    { title: 'Reading the power from a log-log plot', subject: 'Maths', screens: [
      recall('From Go further: step size', 'Log axes space powers of ten evenly, so 1e-12 to 1e-11 is the same step as 1e-2 to 1e-1.'),
      recall('From the maths check', 'y = mx + c is a straight line with slope m.'),
      play('Bend or straight line', 'Switch between ordinary and log axes.', 'n1p1_loglog'),
      board('Why the slope is the power', ['time = c × Nᵖ', 'take log of both sides:  log t = p × log N + log c', 'that is y = mx + c with y = log t, x = log N', 'so the slope of the line is p']),
      code('Fitting the slope', 'np.polyfit fits a straight line and returns slope then intercept. Shown on generic numbers.', 'N = np.array([1000, 2000, 4000])\nt = np.array([0.5, 1.0, 2.0])\nslope, icept = np.polyfit(np.log10(N), np.log10(t), 1)   # slope = 1.0'),
      turnN('A method takes **0.3 s** at N = 1,000 and **4.8 s** at N = 4,000. What is the slope on a log-log plot?', 2, 0.05, 'log(4.8 ÷ 0.3) ÷ log(4,000 ÷ 1,000) = log 16 ÷ log 4 = **2**: brute force behaviour.'),
    ] },
  ],
  // Step 9: find the exact moment of closest approach
  [
    { title: 'Relative motion', subject: 'Physics', screens: [
      ev('Overtaking on a motorway', 'You drive at 110 km/h and a lorry ahead does 100 km/h. From your seat the lorry creeps back towards you at 10 km/h. Only the difference matters to whether you hit it.'),
      word('The words', 'The **relative position** is where B is seen from A: position of B minus position of A. The **relative velocity** is velocity of B minus velocity of A. Their distance is the length of the relative position.'),
      play('Closer, closer, then apart', 'Slide the time and watch the slope of the distance.', 'n1p1_approach'),
      word('The words', 'The moment they are nearest is the **closest approach**, or **conjunction**. The distance then is the **miss distance**.'),
      board('A case you can do by hand', ['two circles in the same plane, 6,771 km and 6,791 km from the centre', 'they are nearest when lined up on the same side', 'then the gap is 6,791 − 6,771 = 20 km', 'the lower one is faster: 7,672.6 against 7,661.3 m/s', 'so it catches up, slowly, 11.3 m/s faster']),
      turnN('In that hand case, what is the miss distance in **metres**?', 20000, 0, '6,791 − 6,771 = 20 km = **20,000 m**. Your code must reproduce it to within 1 m.'),
    ] },
    { title: 'Finding the moment with a root finder', subject: 'Maths', screens: [
      ev('The bottom of a valley', 'Walking through a valley, the ground goes down, flattens, then goes up. The lowest point is exactly where the slope changes from downhill to uphill.'),
      word('Use the squared distance', 'Squared distance is smallest at the same moment as distance, and it needs no square root, which saves time in a loop run millions of times. Call it D(t).'),
      word('The function to find a root of', 'The rate of change of D is negative while they close and positive once they part. Call it g(t). Work it out with a **central difference**: look a tiny time h each way and divide the change by 2h, **g(t) ≈ (D(t + h) − D(t − h)) ÷ 2h**. Closest approach is the root of g.'),
      board('The recipe', ['1. sample g every 60 s until its sign goes from − to +', '2. that pair of times is a bracket: bisect it', '3. a few Newton steps polish the answer', '4. report the miss distance, the time, and the relative speed']),
      turnN('g is **−40** at t = 180 s and **+25** at t = 240 s. Where does bisection look first, in seconds?', 210, 0, 'The middle of the bracket: (180 + 240) ÷ 2 = **210 s**.'),
    ] },
  ],
  // Step 10: report a warning, with the energy
  [
    { title: 'How fast do they hit?', subject: 'Physics', screens: [
      recall('From step 7', 'What matters for a collision is the **relative velocity**: velocity of B minus velocity of A.'),
      ev('Two cars at a junction', 'Two cars at the same speed side by side on the same road barely touch. The same two cars meeting head on is a disaster. Same speeds, different directions.'),
      play('Change the crossing angle', 'Both objects do 7.67 km/s. The white arrow is how fast B moves as seen from A.', 'n1p1_crossing'),
      board('The relative speed', ['two speeds v, paths crossing at an angle', 'the difference arrow makes an isosceles triangle', 'relative speed = 2 × v × sin(angle ÷ 2)', '90°: 2 × 7.67 × sin 45° = 10.85 km/s', '180°, head on: 15.35 km/s']),
      turnN('Two objects at **7.67 km/s** cross at **60°**. What is their relative speed in km/s?', 7.67, 0.02, '2 × 7.67 × sin 30° = 2 × 7.67 × 0.5 = **7.67 km/s**.'),
    ] },
    { title: 'The energy of a hit', subject: 'Physics', screens: [
      recall('From Project 1 and Project 2', 'Energy of motion is **½ × m × v²**, in joules. Speed counts twice: double the speed, four times the energy.'),
      board('How heavy is a 1 cm bolt?', ['treat it as a steel ball 1 cm across, radius 0.5 cm', 'volume of a ball = 4/3 × π × r³ = 0.524 cm³', 'steel is 7.8 g per cm³', 'mass = 0.524 × 7.8 = 4.08 g = 0.00408 kg']),
      board('Its energy at 10 km/s', ['½ × 0.00408 × 10,000²', '= ½ × 0.00408 × 100,000,000', '= 204,000 J = 204 kJ']),
      word('Grams of TNT', 'One gram of TNT explosive releases **4,184 J**. Dividing by 4,184 turns joules into something an operator can picture.'),
      turnN('A **204,000 J** hit is how many grams of TNT?', 48.8, 0.2, '204,000 ÷ 4,184 = **48.8 g** of TNT, from a bolt you could hold between two fingers.'),
    ] },
    { title: 'A warning someone can act on', subject: 'Programming', screens: [
      ev('A weather warning', '"Storm coming" is no use. "Gusts of 120 km/h, Thursday 3 pm, your area" lets you decide what to do.'),
      svgPic('From pairs to warnings', 'Your pipeline narrows millions of pairs down to a short table.', SVG_PIPE),
      recall('From Project 1', '{{sorted(rows, key=...)}} orders a list, and f-strings such as {{f\'{x:.1f}\'}} format numbers. Sort the warnings by miss distance, closest first.'),
      turnN('The table covers the next **7 days**. How many seconds is that?', 604800, 0, '7 × 24 × 60 × 60 = **604,800 s**.'),
    ] },
  ],
  // Step 11: build the 3D viewer
  [
    { title: 'Time-lapse: speeding up the sky', subject: 'Programming', screens: [
      ev('A time-lapse film', 'A flower opening takes a day; a time-lapse shows it in ten seconds by skipping most of the time between pictures.'),
      recall('From Project 1, step 3', 'Ursina runs {{update()}} once per frame. Whatever you change there is what moves on screen.'),
      word('Simulated seconds per frame', 'Each frame, advance the catalogue by a fixed simulated time, say 60 s. At 30 frames a second, the screen runs 60 × 30 = **1,800** times faster than real life.'),
      board('How long one lap looks', ['one lap at 400 km: 5,545 s', 'screen speed: 1,800 simulated seconds every real second', '5,545 ÷ 1,800 = 3.08 s on screen']),
      turnN('At **60 s** of simulation per frame and **30 frames** a second, how many real seconds does one **5,545 s** lap take on screen?', 3.08, 0.02, '5,545 ÷ (60 × 30) = **3.08 s**.'),
    ] },
    { title: 'Moving points and a flash', subject: 'Programming', screens: [
      word('Updating the mesh', 'Every frame, give the point mesh its new positions, divided by Earth\'s radius so Earth stays 1 unit, then call {{generate()}} so Ursina redraws it.'),
      code('In code', 'A generic example: a mesh of points that drifts right.', 'def update():\n    pts[:, 0] += 0.01\n    dots.model.vertices = pts.tolist()\n    dots.model.generate()'),
      word('A flash that fades', 'For a warning, place a red marker at the pair and give it a timer attribute, such as {{marker.life = 0.5}}. Each frame take away {{time.dt}}; when it reaches zero, hide it. Count the live markers for the on-screen counter.'),
      play('What you are building', 'The red flashes are close pairs. Raise the object count.', 'orbitshell'),
      turnN('A flash lasts **0.5 s** and the screen runs at **60** frames a second. For how many frames is it visible?', 30, 0, '0.5 × 60 = **30** frames.'),
    ] },
  ],
  // Step 12: write it up
  [
    { title: 'The claim and what backs it', subject: 'Science', screens: [
      recall('From Project 1, step 10', 'A report has a question, a model with assumptions, verification, validation, results with uncertainty, and limits.'),
      word('Your central claims', 'Your headline is the warning table, and it is backed by the hand-computed closest approach. If you did Go further: timing study, the speedup is a second claim: the grid and tree are many times faster than brute force, and grow more slowly. It only counts because a test proves all three return **exactly the same pairs**. Say both in the same paragraph.'),
      word('Limits, in plain words', 'Real Earth is slightly fat at the equator, which slowly turns orbits round (the **J2** effect). Low orbits are slowed by thin air (**drag**). Your catalogue is generated, not real tracking data. Each of these is a limit to state.'),
      word('Why it matters: Kessler syndrome', 'Each collision makes thousands of new fragments, which make more collisions. If that chain runs away, some orbits become unusable for generations. This cascade is called **Kessler syndrome**, and warnings like yours are how it is held off.'),
      turnN('At 20,000 objects brute force takes **18 s** and the grid **0.12 s**. What speedup goes in your table?', 150, 0.5, '18 ÷ 0.12 = **150** times faster, with the same pairs found.'),
    ] },
  ],
];

