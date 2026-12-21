/**
 * Lessons for project n3p2 (Landing on a Comet): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Numbers are checked in tests/lessons_n3p2.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, play, svgPic, word, board, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

const SVG_STATE = S(560, 170, DEFS +
  ['x', 'y', 'z', 'vx', 'vy', 'vz'].map((k, i) => R(20 + i * 88, 30, 76, 44, i < 3 ? '#58a6ff' : '#3fb950', i < 3 ? 'rgba(88,166,255,.12)' : 'rgba(63,185,80,.12)') + T(58 + i * 88, 58, k, '#e6edf3', 'middle', 15)).join('') +
  T(146, 22, 'where it is', '#58a6ff', 'middle', 13) + T(410, 22, 'how fast it moves', '#3fb950', 'middle', 13) +
  A(146, 80, 146, 112) + A(410, 80, 410, 112) +
  T(146, 132, 'rate: the velocity', '#e6edf3', 'middle', 13) + T(410, 132, 'rate: gravity_at(...)', '#e6edf3', 'middle', 13) +
  T(280, 162, 'f(t, state) returns the six rates', '#8b949e', 'middle', 13));

const SVG_TRAIN = S(560, 140, DEFS + `<line x1="20" y1="90" x2="540" y2="90" stroke="#8b949e" stroke-width="2"/>` +
  R(250, 60, 60, 30, '#e3b341', 'rgba(227,179,65,.15)') + T(280, 115, 'station', '#e3b341', 'middle', 13) +
  `<circle cx="130" cy="90" r="8" fill="#9d8cff"/><circle cx="430" cy="90" r="8" fill="#f85149"/>` +
  T(130, 50, '10:00 before', '#9d8cff', 'middle', 13) + T(430, 50, '10:01 after', '#f85149', 'middle', 13) + A(150, 80, 410, 80));

const SVG_PARK = S(560, 150, R(30, 30, 150, 80, '#3fb950', 'rgba(63,185,80,.10)') + T(105, 65, 'in the space', '#3fb950', 'middle', 13) + T(105, 90, 'gap < 0.3 m', '#e6edf3', 'middle', 13) +
  R(205, 30, 150, 80, '#3fb950', 'rgba(63,185,80,.10)') + T(280, 65, 'slowly', '#3fb950', 'middle', 13) + T(280, 90, 'speed < 1 m/s', '#e6edf3', 'middle', 13) +
  R(380, 30, 150, 80, '#3fb950', 'rgba(63,185,80,.10)') + T(455, 65, 'still there later', '#3fb950', 'middle', 13) + T(455, 90, 'moved < 1 cm', '#e6edf3', 'middle', 13) +
  T(280, 140, 'success only if all three are true', '#8b949e', 'middle', 13));

export const LESSONS: Lesson[][] = [
  // Step 1: put the comet on screen
  [
    { title: 'A comet made of small pieces', subject: 'Physics', screens: [
      ev('A sandcastle', 'A sandcastle is millions of grains of sand. Each grain is tiny, but together they make the shape. You will build the comet the same way: out of many small pieces, each one a point with some mass.'),
      word('Mass elements', 'Split the comet\'s whole mass **M** into **N** equal pieces. Each piece is a **mass element**: a point in space with mass **M ÷ N**. Two steps from now you add up the pull of every one of them.'),
      ev('Darts at a board', 'Throw darts blindfolded at a square board with a circle painted on it. Keep the darts that land inside the circle and pull out the rest. Throw enough and the kept darts fill the circle evenly.'),
      play('Darts that make a comet', 'Two overlapping circles make two lumps, like 67P. Add more tries and watch the shape fill in.', 'n3p2_lumps'),
      recall('From Project 2, step 1', 'A NumPy **array** holds numbers in rows and columns. N points in 3D is an array of **N rows and 3 columns**, written shape **(N, 3)**.'),
      code('In code', 'A generic example: keep the random points that land inside one circle of radius 1. {{inside}} is a list of True or False, one per row; {{pts[inside]}} keeps only the True rows.', 'import numpy as np\nrng = np.random.default_rng(0)\npts = rng.uniform(-1, 1, size=(1000, 2))\ninside = np.linalg.norm(pts, axis=1) <= 1.0\nkept = pts[inside]          # about 785 of 1000'),
      board('Two lumps', ['inside lump 1:  distance to centre 1 ≤ radius 1', 'inside lump 2:  distance to centre 2 ≤ radius 2', 'keep a point if it is inside lump 1 OR lump 2', 'in NumPy, "or" on True/False arrays is  |', 'a point inside both is still kept once']),
      turnN('67P has a mass of **9.982 × 10¹² kg**. You keep **2,000** elements. How many **billion** kg is each one?', 4.991, 0.001, '9.982 × 10¹² ÷ 2,000 = 4.991 × 10⁹ kg = **4.991 billion kg** each.'),
    ] },
    { title: 'Spin: the ground turns under you', subject: 'Physics', screens: [
      ev('A playground roundabout', 'Throw a ball to a friend sitting on a spinning roundabout. By the time the ball gets there, your friend has moved. You have to aim at where they will be.'),
      word('The word', 'The time for one full turn is the **period**. When Rosetta arrived in 2014, 67P turned once every **12.4 hours**. After t hours it has turned **360° × t ÷ 12.4**.'),
      play('Turn the comet', 'Seen from above. The orange dot is a target on the small lobe.', 'n3p2_spin'),
      recall('From Project 1, step 2', 'Make the comet one parent {{Entity}} and every element and the target its **children**. Turn the parent and everything turns with it.'),
      recall('From Project 3, step 9', 'Real time is too slow to watch, so play it faster: a **time-lapse**. At 1,000 times faster, one real hour passes in 3.6 seconds.'),
      board('How fast to turn it on screen', ['one turn: 12.4 h × 3,600 = 44,640 s', '1,000 times faster: 44,640 ÷ 1,000 = 44.64 s', 'degrees per screen second: 360 ÷ 44.64 = 8.06']),
      code('In code', 'A generic fan turning at 90 degrees every second, whatever the frame rate.', 'def update():\n    fan.rotation_y += 90 * time.dt'),
      turnN('With a period of **12.4 hours**, how many degrees does 67P turn in **one hour**?', 29.03, 0.05, '360 ÷ 12.4 = **29.03°** per hour.'),
    ] },
  ],
  // Step 2: work out how weak the gravity actually is
  [
    { title: 'How strong is the comet\'s pull?', subject: 'Physics', screens: [
      recall('From Project 3, step 4', 'Gravity\'s pull is **μ ÷ r²**, with μ = 3.986 × 10¹⁴ m³/s² for Earth. That μ was really two numbers multiplied together.'),
      word('G, the gravity constant', '**μ = G × M**. **G = 6.674 × 10⁻¹¹** is the same everywhere in the universe. Multiply it by any body\'s mass M and you get that body\'s μ, usually written **GM**.'),
      board('Multiplying powers of ten', ['10⁻¹¹ means divide by 1 with 11 zeros after it', 'in Python: 6.674e-11 and 9.982e12', 'multiply the front numbers: 6.674 × 9.982 = 66.62', 'add the powers: −11 + 12 = 1', 'GM = 66.62 × 10¹ = 666.2 m³/s²']),
      board('The pull at the surface', ['g = GM ÷ R²', 'R = 1,650 m, so R² = 2,722,500', 'g = 666.2 ÷ 2,722,500', 'g = 0.0002447 = 2.447 × 10⁻⁴ m/s²']),
      play('Compare it', 'Each mark on the ruler is 10 times the one before. Change the size and density of your own ball of rock.', 'n3p2_gscale'),
      board('Against Earth', ['9.81 ÷ 0.0002447 = 40,090', 'about forty thousand times weaker', 'or: 25 millionths of Earth\'s gravity']),
      turnN('Work out **g = GM ÷ R²** for 67P. Give the number in front of **× 10⁻⁴ m/s²**.', 2.447, 0.005, '666.2 ÷ 1,650² = 0.0002447, which is **2.447** × 10⁻⁴ m/s².'),
    ] },
    { title: 'Weighing a lander on a comet', subject: 'Physics', screens: [
      recall('From Project 1, step 5', '**Weight** is the force of gravity on a mass: **W = m × g**, in newtons.'),
      board('A 100 kg lander', ['W = 100 × 0.0002447', 'W = 0.02447 N', 'on Earth, which mass weighs 0.02447 N?', '0.02447 ÷ 9.81 = 0.0025 kg = 2.5 g', 'about half a sheet of printer paper']),
      word('Careful with the units', '0.0245 N is **24.5 milli-newtons**. It is easy to misread that as "24 grams". The honest comparison is the line above: the lander presses down like **2.5 g** does on Earth.'),
      turnN('What does a **100 kg** lander weigh on 67P, in newtons?', 0.0245, 0.0005, '100 × 0.0002447 = **0.0245 N**.'),
    ] },
    { title: 'Escape speed', subject: 'Physics', screens: [
      ev('Throwing a ball up', 'Throw a ball up gently and it comes back. Throw harder and it goes higher before it comes back. On a small enough world, a hard enough throw never comes back at all.'),
      play('Throw from 67P', 'Find the speed where the curve shoots off the top.', 'n3p2_escape'),
      recall('From Project 2, step 5', '**Energy** is the ability to do a job. Moving energy is **½ m v²** (Project 1). Climbing against gravity uses it up.'),
      word('The cost of climbing out', 'To climb from the surface all the way out, gravity takes **GM ÷ R** joules from every kilogram. (It is the weight times the distance, added up as gravity gets weaker with height.)'),
      board('Just enough to get out', ['moving energy per kg = cost per kg', '½ v² = GM ÷ R', 'v² = 2GM ÷ R', 'v = √(2 × 666.2 ÷ 1,650) = √0.8075 = 0.899 m/s']),
      word('The word', 'That speed is the **escape speed**: leave the surface faster than it and you never come back. For 67P it is **0.899 m/s**. A lander that bounces back up at more than this is lost.'),
      board('m/s to km/h', ['1 m/s = 3,600 m in an hour = 3.6 km/h', 'so multiply by 3.6', 'a slow walk is about 3 to 4 km/h']),
      turnN('Turn the escape speed, **0.899 m/s**, into km/h.', 3.24, 0.02, '0.899 × 3.6 = **3.24 km/h**: slower than a walk.'),
    ] },
  ],
  // Step 3: make gravity come from a shape, not a point
  [
    { title: 'Adding up many small pulls', subject: 'Physics', screens: [
      ev('Many ropes on one ring', 'Ten people pull a metal ring with ropes, each in a different direction. The ring moves one way only: the way all the pulls add up to.'),
      recall('From Project 3, step 4', 'Gravity as an arrow: **a = −μ r ÷ |r|³**, pointing from the object towards the centre. |r| is the length of r.'),
      word('The pull of one element', 'The lander is at **p**, element i at **rᵢ**. The arrow from the lander to the element is **rᵢ − p**. Its pull is **G m (rᵢ − p) ÷ |rᵢ − p|³**: the same formula, pointing at the element.'),
      board('Two elements, worked', ['made-up units: G m = 100 for each, lander at (0, 0)', 'A at (10, 0): 100 × (10, 0) ÷ 10³ = (1, 0)', 'B at (0, 5): 100 × (0, 5) ÷ 5³ = (0, 4)', 'total pull = (1, 0) + (0, 4) = (1, 4)', 'size = √(1² + 4²) = √17 = 4.12']),
      play('Two lobes, one pull', 'Move the lander. Each arrow is the summed pull of one lobe\'s elements; orange is the total.', 'n3p2_sumpull'),
      turnN('Add a third element **C at (0, −10)**, also with G m = 100. What is the size of the total pull now?', 3.162, 0.01, 'C pulls 100 × (0, −10) ÷ 10³ = (0, −1). Total (1, 4) + (0, −1) = (1, 3). Size √(1 + 9) = **3.162**.'),
    ] },
    { title: 'All the pulls in one NumPy line', subject: 'Programming', screens: [
      recall('From Project 4, step 4', '**Broadcasting**: NumPy stretches an array along a size-1 axis to match the other array.'),
      word('Two small tools', '{{np.linalg.norm(d, axis=1)}} gives one length for each row of d. {{k[:, None]}} turns N numbers into a column of shape (N, 1), so it can multiply every row of an (N, 3) array.'),
      code('In code', 'A generic example: three arrows, each with a weight, added up.', 'arrows = np.array([[1, 0, 0], [0, 2, 0], [0, 0, 3]])\nw = np.array([2.0, 1.0, 1.0])\ntotal = (arrows * w[:, None]).sum(axis=0)   # [2. 2. 3.]'),
      board('The shapes in gravity_at', ['elements: (N, 3)', 'd = elements − position: (N, 3)', 'r = norm(d, axis=1): (N,)', 'k = G m ÷ r³: (N,)', 'a = (d × k[:, None]).sum(axis=0): (3,), one arrow']),
      turnN('With **2,000** elements, how many numbers are in the array **d**?', 6000, 0, '2,000 rows × 3 columns = **6,000**.'),
    ] },
    { title: 'From far away, a lump is a dot', subject: 'Physics', screens: [
      ev('City lights from a plane', 'At night from a plane, a whole town is one small patch of light. Its streets and shape only show when you get close.'),
      play('How different is the shape?', 'The curve compares the shape\'s pull with one dot holding all the mass.', 'n3p2_farpoint'),
      board('The check at ten radii', ['r = 10 × 1,650 = 16,500 m', 'dot: GM ÷ r² = 666.2 ÷ 16,500²', '= 2.447 × 10⁻⁶ m/s²', '100 times weaker than at the surface: 10 times further, squared']),
      word('Why the test uses a round cloud', 'The guide\'s test fills a round blob, which looks like a dot sooner. Your long two-lobe comet is still about **1%** off at ten radii along its long axis, and under half a percent sideways. Both are correct physics.'),
      turnN('At ten radii, what is the dot\'s pull **GM ÷ r²**? Give the number in front of **× 10⁻⁶ m/s²**.', 2.447, 0.005, '666.2 ÷ 16,500² = 0.000002447, which is **2.447** × 10⁻⁶ m/s².'),
    ] },
    { title: 'Which way is down?', subject: 'Physics', screens: [
      ev('A plumb line', 'Hang a weight on a string and it points "down". On Earth it points at the centre. On a lumpy comet it does not have to.'),
      word('Centre of mass', 'The **centre of mass** is the average position of all the elements: {{elements.mean(axis=0)}}. A round ball pulls exactly towards it. A lumpy shape pulls a little to one side.'),
      play('The arrow field', 'Orange arrows lean away from the centre of mass. Find where they lean most.', 'n3p2_field'),
      word('Skip the inside', 'Right next to an element, |rᵢ − p| is tiny and 1 ÷ |rᵢ − p|² is enormous. Points inside the comet give nonsense arrows, so draw arrows only where the height above the surface is positive.'),
      code('Drawing arrows', 'A generic grid of arrows with matplotlib: X, Y are where they start, U, V are their parts.', 'import matplotlib.pyplot as plt\nX, Y = np.meshgrid(np.linspace(-2, 2, 9), np.linspace(-2, 2, 9))\nplt.quiver(X, Y, -X, -Y)   # every arrow points at the middle\nplt.gca().set_aspect(\'equal\'); plt.show()'),
      turnN('Read the picture\'s numbers: by how many degrees does the pull **above the neck** lean away from the centre of mass?', 12, 1, 'About **12°**. Above the middle of the big lobe it is under 9°.'),
    ] },
  ],
  // Step 4: drop something and wait
  [
    { title: 'Falling in slow motion', subject: 'Physics', screens: [
      recall('From Project 1, step 4', 'Falling from rest, the speed after t seconds is **g × t**.'),
      board('How far in t seconds', ['the speed grows steadily from 0 to g t', 'so the average speed is half of that: ½ g t', 'distance = average speed × time', 'h = ½ g t²']),
      board('Turn it round for the time', ['h = ½ g t²', 'multiply by 2, divide by g:  t² = 2h ÷ g', 't = √(2h ÷ g)', 'Earth, 1 m: √(2 ÷ 9.81) = 0.45 s', '67P, 1 m: √(2 ÷ 0.0002447) = 90.4 s']),
      play('Race them', 'Same drop, same moment. Move the clock.', 'n3p2_drop'),
      board('How fast it lands', ['v = g × t', '67P, 1 m: 0.0002447 × 90.4 = 0.0221 m/s', 'about 2 cm every second']),
      turnN('How long does a drop from **10 m** take on 67P, in seconds?', 285.9, 1.5, '√(2 × 10 ÷ 0.0002447) = √81,733 = **286 s**: nearly five minutes.'),
    ] },
    { title: 'The solver you already have', subject: 'Programming', screens: [
      recall('From Project 8, steps 3 and 4', 'Your solver takes {{f(t, y)}}, which returns how fast every number in the state y is changing, and steps it forward. An adaptive version picks its own step size (Project 8, Go further: adaptive step); you build one in this step.'),
      svgPic('The lander\'s state', 'Six numbers. Position changes at the velocity; velocity changes at the acceleration.', SVG_STATE),
      code('In code', 'A generic example: a ball on a spring. The state is position and velocity; f returns their rates.', 'def f(t, y):\n    x, v = y\n    return np.array([v, -4.0 * x])'),
      word('Why adaptive helps here', 'The lander spends hours drifting slowly far from the surface, then the last metres matter. Big steps far out, small steps near the ground. Cap the biggest step near the surface, or the lander can jump straight through it.'),
      turnR('In your lander\'s {{f(t, state)}}, what are the last three numbers it returns?', 'The acceleration: **gravity_at(position, elements, M)**, the summed pull of all the elements at the lander\'s position.'),
    ] },
    { title: 'Catching the touchdown', subject: 'Maths', screens: [
      ev('A train past a station', 'You glance out of the window once a minute. At 10:00 the station is ahead; at 10:01 it is behind. You never saw it, but you know you passed it in between.', SVG_TRAIN),
      word('Height above the surface', 'For two lumps: work out (distance to centre 1 − radius 1) and (distance to centre 2 − radius 2), and take the **smaller**. Positive is outside, negative is inside. Touchdown is where it changes sign.'),
      play('Steps through the ground', 'Make the step bigger and watch the last dot end up deeper.', 'n3p2_touchdown'),
      board('A straight line between the two steps', ['before the step: height +0.03 m', 'after the step: height −0.01 m', 'it went 0.03 + 0.01 = 0.04 m in the step', 'ground reached after 0.03 ÷ 0.04 = 0.75 of the step', 'step of 4 s: touchdown 3 s into it']),
      turnN('Height **+0.02 m** before a step and **−0.06 m** after it. The step is **8 s**. How many seconds into the step is the touchdown?', 2, 0.01, '0.02 ÷ (0.02 + 0.06) = 0.25 of the step. 0.25 × 8 = **2 s**.'),
    ] },
  ],
  // Step 5: make it bounce, the way Philae did
  [
    { title: 'What a bounce keeps', subject: 'Physics', screens: [
      ev('Dropping balls', 'Drop a tennis ball and it bounces most of the way back up. Drop a lump of clay and it stops dead. Same speed in, very different speed out.'),
      word('The word', 'The **coefficient of restitution**, **e**, is speed after ÷ speed before. **e = 0** is a dead stop, **e = 1** is a perfect bounce.'),
      board('Why the height goes as e²', ['from the last lesson: v = √(2 g h)', 'square both sides and divide by 2g:  h = v² ÷ 2g', 'the bounce multiplies v by e', 'so it multiplies v², and the height, by e²', 'e = 0.5: a quarter of the height']),
      play('Bounces on 67P', 'A 1 m drop. Change e. Read the time axis.', 'n3p2_bounce'),
      turnN('Dropped from **1 m** with **e = 0.6**. How high is the first bounce, in metres? This is the check the guide asks for.', 0.36, 0.001, '0.6² × 1 = **0.36 m**.'),
    ] },
    { title: 'Only the part into the ground bounces', subject: 'Maths', screens: [
      ev('Skimming a ball', 'Throw a ball at a slant at the floor. It keeps moving forward; only the down part turns into an up part.'),
      word('The normal', 'The **normal**, **n**, is an arrow of length 1 standing straight out of the surface. On a round lobe it points from the lobe\'s centre through the touchdown point: **n = (p − centre) ÷ |p − centre|**.'),
      word('The dot product', '**v · n = vx nx + vy ny + vz nz**: how much of v points along n. Negative means moving into the ground. In NumPy: {{np.dot(v, n)}}.'),
      board('Split, flip, shrink', ['v = (0.3, −0.4), flat ground n = (0, 1), e = 0.5', 'v · n = 0.3 × 0 + (−0.4) × 1 = −0.4', 'along the ground: v − (−0.4) n = (0.3, 0)', 'after: (0.3, 0) − 0.5 × (−0.4) n = (0.3, 0.2)']),
      play('On a slope', 'Tilt the ground and the arrival. Only the green part flips.', 'n3p2_split'),
      code('In code', 'A generic dot product.', 'a = np.array([1, 2, 3])\nb = np.array([4, 5, 6])\nnp.dot(a, b)    # 1×4 + 2×5 + 3×6 = 32'),
      turnN('**v = (0.2, −0.6)** on flat ground, **n = (0, 1)**, **e = 0.5**. What is the speed after the bounce, in m/s?', 0.3606, 0.002, 'v · n = −0.6. After: (0.2, 0) + (0, 0.3) = (0.2, 0.3). Speed √(0.04 + 0.09) = **0.361 m/s**.'),
    ] },
    { title: 'Why Philae flew for two hours', subject: 'Physics', screens: [
      ev('12 November 2014', 'Philae touched down on 67P. The harpoons meant to hold it did not fire. It bounced, flew for nearly two hours, touched down again, hopped once more, and stopped in a shadowy spot where its solar panels got little light.'),
      board('Up and down, gravity held at 2.447 × 10⁻⁴', ['arrives at 0.5 m/s, e = 0.5: leaves at 0.25 m/s', 'time going up = v ÷ g = 0.25 ÷ 0.0002447 = 1,022 s', 'the same time coming down: 2,043 s in the air', 'height v² ÷ 2g = 128 m', 'really a bit higher, 138 m: gravity weakens as it climbs']),
      play('Your own Philae', 'Arrive on top of the big lobe. Change the speed, the tilt and e.', 'n3p2_philae'),
      word('It may never stop', 'Each bounce keeps all of the speed along the ground, so with no friction the hops get shorter but never end. Give your code a rule: when the speed after a bounce is under, say, 1 mm/s, the lander has stopped.'),
      turnN('Leaving straight up at **0.25 m/s**, with g held at 0.0002447 m/s², how many **minutes** until it comes back down?', 34.06, 0.5, '2 × 0.25 ÷ 0.0002447 = 2,043 s ÷ 60 = **34.1 minutes**.'),
    ] },
  ],
  // Step 6: solve the mission backwards
  [
    { title: 'Working backwards: aim, miss, adjust', subject: 'Maths', screens: [
      ev('Paper into a bin', 'Your first throw lands short. The second lands long. You do not throw at random next: you aim between the two.'),
      recall('From Project 3, step 2', '**Bisection**: if f is negative at one end of a gap and positive at the other, a root is inside. Try the middle, keep the half where the sign still changes, repeat.'),
      word('The shooting method', 'Pick a release, fly it forward with your simulation, measure how far it misses, adjust, fly again. If you did Project 8\'s Go further: launch window, you have met it already. Here the thing you adjust is the sideways push, and the miss is **landing − target**.'),
      board('Two starting throws', ['sideways push 0 mm/s: lands 658 m short   (miss −658)', 'sideways push 200 mm/s: lands 625 m long   (miss +625)', 'the signs differ, so the right push is in between']),
      play('Halving the bracket', 'Add halvings one at a time.', 'n3p2_shoot'),
      board('The first halvings, in mm/s', ['[0, 200]: middle 100 lands 61 m short  →  [100, 200]', '[100, 200]: middle 150 lands 265 m long  →  [100, 150]', '[100, 150]: middle 125 lands 99 m long  →  [100, 125]', '[100, 125]: middle 112.5 lands 18 m long  →  ?']),
      turnN('Finish the last line. What is the middle of the **new** bracket, in mm/s?', 106.25, 0.01, '112.5 landed long, so the target is below it: the new bracket is [100, 112.5]. Its middle is **106.25 mm/s**.'),
    ] },
    { title: 'What counts as success', subject: 'Science', screens: [
      ev('Parking a car', 'A good parking job is in the space, done slowly, and the car is still there when you come back. Miss any one of those and it was not a success.', SVG_PARK),
      word('Three conditions at once', 'The guide\'s success: the first touchdown is **inside the target**, **slower than a speed you choose**, and the lander is **still there an hour later**. In Python, {{and}} is True only when both sides are True.'),
      code('In code', 'A generic example.', 'def parked_well(gap, speed, moved):\n    return gap < 0.3 and speed < 1.0 and moved < 0.01'),
      word('Check it forwards', 'When the search gives an answer, run that release through the forward simulation again, from scratch, and test all three conditions. If they fail, the search and the simulation disagree, and one of them has a bug.'),
      turnR('Why is "still there an hour later" part of success?', 'Because a touchdown inside the target can **bounce away**, as Philae did. Touching the target is not the same as staying on it.'),
    ] },
    { title: 'Search in millimetres per second', subject: 'Maths', screens: [
      word('A whole mission at walking pace', 'Escape speed is 0.9 m/s. In the picture the push that hits the target is about **110 mm/s**, and **1 mm/s = 0.001 m/s**. Steps of 0.1 m/s are far too coarse here.'),
      board('Stepping over the answer', ['in the picture, landings move 6.4 m for each 1 mm/s', 'a target 50 m wide: good pushes span 50 ÷ 6.4 = 7.8 mm/s', 'try every 10 mm/s: you can step right over it', 'try every 1 mm/s: you cannot miss it']),
      turnN('A target **30 m** wide, and landings move **6.4 m per mm/s**. How wide is the window of good pushes, in mm/s?', 4.69, 0.05, '30 ÷ 6.4 = **4.69 mm/s**.'),
    ] },
  ],
  // Step 7: find out how precise you have to be
  [
    { title: 'Sensitivity: how far does a small error move you?', subject: 'Maths', screens: [
      ev('A long putt', 'In golf, a tiny wobble of the club on a long putt misses the hole by a metre. The same wobble on a short putt still goes in. The longer the trip, the more a small error grows.'),
      recall('From Project 3, step 7', 'A **slope from two points**: the central difference (f(x + h) − f(x − h)) ÷ 2h estimates how fast f changes.'),
      word('The word', '**Sensitivity** is how much the answer moves for each unit you change one input. Here: metres of landing error per mm/s of push error.'),
      board('Measured in the picture', ['the push that hits: 109.6 mm/s, lands at 300 m', '+1 mm/s: lands at 306.4 m', '−1 mm/s: lands at 293.6 m', '(306.4 − 293.6) ÷ 2 = 6.4 m per mm/s']),
      play('Spread the landings', 'Change the push error, then raise the release point.', 'n3p2_sens'),
      board('Further away, more sensitive', ['release 3,500 m from the centre: 6.4 m per mm/s, 2 h flight', 'release 6,000 m: 11.4 m per mm/s, 4.8 h', 'release 10,000 m: 19.5 m per mm/s, 10 h', 'Philae was released about 22 km out: expect more']),
      turnN('At **+1 mm/s** the lander comes down at **412 m**; at **−1 mm/s** at **338 m**. What is the sensitivity, in m per mm/s?', 37, 0.1, '(412 − 338) ÷ 2 = **37 m per mm/s**.'),
    ] },
    { title: 'Spin phase: the target moves', subject: 'Physics', screens: [
      recall('From step 1', '67P turns once every 12.4 hours: **29.03°** every hour. Where it has turned to is its **spin phase**.'),
      word('Arc length', 'A point at distance **r** from the spin axis, turned by an angle in **radians**, moves **r × angle** along its circle. One degree is π ÷ 180 = 0.01745 radians.'),
      play('One degree late', 'Set the angle to 1° and read how far the target moved.', 'n3p2_spin', { deg: 1 }),
      board('What a degree costs', ['target 2,700 m from the axis', '1°: 2,700 × 0.01745 = 47.1 m', 'release 1 minute late: 29.03 ÷ 60 = 0.484°', '0.484° × 47.1 m = 22.8 m']),
      turnN('A target **1,650 m** from the axis. How far does it move for **1°** of spin, in metres?', 28.8, 0.1, '1,650 × π ÷ 180 = **28.8 m** per degree.'),
    ] },
    { title: 'Can a spacecraft aim that well?', subject: 'Science', screens: [
      word('Turn it round', 'Divide how far you may miss by the sensitivity. That gives the **largest error** the release can have and still land in the target.'),
      board('An example', ['target ±25 m', 'sensitivity 37 m per mm/s', 'largest push error = 25 ÷ 37 = 0.68 mm/s']),
      word('When aiming is not enough', 'If the error you can allow is smaller than the error a real thruster makes, better aiming cannot save the mission. You must stop the bounce instead: harpoons and ice screws to hold on. That is the plan Philae flew with.'),
      turnN('Target **±40 m**, sensitivity **20 m per mm/s**. What is the largest push error you can allow, in mm/s?', 2, 0.01, '40 ÷ 20 = **2 mm/s**.'),
    ] },
  ],
  // Step 8: write it up
  [
    { title: 'What you checked, and what you did not', subject: 'Science', screens: [
      recall('From Project 1, step 10', 'A report has a question, the model and its assumptions, **verification** (does the code do the maths right?), **validation** (is the maths a fair picture of reality?), results with uncertainty, and limits.'),
      word('Your verification', 'Hand numbers matching the code (g, escape speed, drop time), the shape pulling like a dot at ten radii, bounce height = e² × drop, and the shooting answer confirmed by a fresh forward run.'),
      word('Philae is not a validation', 'You did not use Philae\'s exact shape, release or surface. Its bounce shows the **same kind** of outcome your model predicts: a qualitative reference. Say that plainly.'),
      turnR('Your bounce height matches e² × the drop height. Is that verification or validation?', '**Verification**: it shows the code does the maths you intended. It says nothing about whether a real comet surface bounces like that.'),
    ] },
    { title: 'The headline and its limits', subject: 'Science', screens: [
      word('The headline', 'One result leads the report: **the release that lands and stays**. Give its height and push, the touchdown speed, and how far from the target\'s centre it came to rest. Then the finding that a higher release bounces away.'),
      word('The limits', 'A two-lobe shape, not the real one. Even density. No gas jets from the ice. One restitution for the whole surface. No friction. Each one could change the numbers; none changes why the landing is hard.'),
      turnN('A lander comes to rest **27.9 m** from the centre of a target **50 m** in radius. How many metres inside the edge is it?', 22.1, 0.05, '50 − 27.9 = **22.1 m** inside the edge.'),
    ] },
  ],
];
