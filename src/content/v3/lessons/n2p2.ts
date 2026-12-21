/**
 * Lessons for project n2p2 (Radiation Shield): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Every number here is checked in tests/lessons_n2p2.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, pic, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

void pic;

const P1 = 'Project 1, Nobody Is Flying It';
const P2 = 'Project 2, Blood Over the Ridge';
const P3 = 'Project 3, Dodge the Debris';
const P4 = 'Project 4, Locust War';

const SVG_HULL = S(560, 200, DEFS +
  `<rect x="200" y="20" width="40" height="150" fill="rgba(160,170,185,.35)" stroke="#8b949e"/>` + T(220, 14, 'hull', '#8b949e', 'middle', 13) +
  A(40, 45, 196, 45) + A(40, 85, 212, 85) + `<circle cx="214" cy="85" r="4" fill="#f0883e"/>` + A(40, 125, 226, 125) + `<circle cx="228" cy="125" r="4" fill="#f0883e"/>` +
  `<line x1="40" y1="155" x2="340" y2="155" stroke="#f85149" stroke-width="2.5"/><circle cx="340" cy="155" r="5" fill="#f85149"/>` +
  `<line x1="200" y1="45" x2="330" y2="45" stroke="#f85149" stroke-width="2.5"/><circle cx="330" cy="45" r="5" fill="#f85149"/>` +
  T(30, 16, 'particles from space', '#f0883e', 'start', 13) + `<circle cx="420" cy="100" r="22" fill="none" stroke="#3fb950" stroke-width="2.5"/>` + T(420, 145, 'crew', '#3fb950', 'middle', 13) +
  T(540, 190, 'orange: stopped in the wall.  red: got through', '#8b949e', 'end', 12));

const SVG_UNROLL = S(560, 190, DEFS +
  `<ellipse cx="70" cy="40" rx="30" ry="10" fill="none" stroke="#9d8cff" stroke-width="2"/><ellipse cx="70" cy="150" rx="30" ry="10" fill="none" stroke="#9d8cff" stroke-width="2"/>` +
  `<line x1="40" y1="40" x2="40" y2="150" stroke="#9d8cff" stroke-width="2"/><line x1="100" y1="40" x2="100" y2="150" stroke="#9d8cff" stroke-width="2"/>` +
  T(70, 178, 'radius r, length L', '#8b949e', 'middle', 12) + A(130, 95, 200, 95) + T(165, 80, 'cut and unroll', '#f0883e', 'middle', 12) +
  R(230, 40, 300, 110) + T(380, 30, 'all the way round: 2 × π × r', '#e3b341', 'middle', 13) + T(540, 100, 'L', '#e3b341', 'start', 13) +
  T(380, 100, 'area = 2πr × L', '#e6edf3', 'middle', 16));

const SVG_STACK = S(560, 200, DEFS +
  [0, 1, 2].map(i => R(40, 130 - i * 40, 170, 34, '#9d8cff', 'rgba(157,140,255,.12)') + T(125, 152 - i * 40, ['primary', 'secondary 1', 'secondary 2'][i], '#e6edf3', 'middle', 13)).join('') +
  A(215, 67, 300, 67) + T(310, 72, 'pop: take the top one and follow it', '#f0883e', 'start', 13) +
  `<path d="M300 150 L230 150" stroke="#3fb950" stroke-width="2.5"/>` + T(310, 155, 'append: it made new ones, put them on top', '#3fb950', 'start', 13) +
  T(40, 192, 'the loop runs until the pile is empty', '#8b949e', 'start', 13));

export const LESSONS: Lesson[][] = [
  // Step 1: put the habitat on screen
  [
    { title: 'What the crew needs shielding from', subject: 'Science', screens: [
      ev('Sunburn', 'Stay too long in strong sun and your skin burns. Something invisible from the Sun did real damage to your cells. On Earth the air and the planet\'s magnetic field block most of what comes from space. Between planets nothing does.'),
      svgPic('Tiny bullets', 'Space is full of particles moving at nearly the speed of light, from the Sun and from exploded stars far away. Some stop in the hull. Some get through to the crew.', SVG_HULL),
      word('The words', 'These particles are **radiation**. The steady rain from deep space is **cosmic rays**. A burst from the Sun is a **solar storm**. The wall between the crew and space is the **shield**.'),
      word('The mission you will model', 'Curiosity\'s instrument RAD measured the radiation all the way to Mars. Your reference trip: **180 days** out, **500 days** on the surface, **180 days** back.'),
      turnN('How many days does the whole reference mission last?', 860, 0, '180 + 500 + 180 = **860 days**.'),
    ] },
    { title: 'A habitat made of a tube', subject: 'Maths', screens: [
      recall(`From ${P1}, step 1`, 'A position is three numbers, **(x, y, z)**, and you choose what one unit means. Here **1 unit = 1 metre**.'),
      ev('A drinks can', 'A can is a tube with two flat ends. Two numbers describe it: how wide it is and how long. The metal is a thin layer between the inside and the outside.'),
      word('The words', 'A tube shape is a **cylinder**. Its **radius** is the distance from the middle line, the **axis**, out to the wall. The wall sits between the **inner radius** and the **outer radius**: **wall thickness = outer − inner**.'),
      board('Is a point inside?', ['the tube lies along x, so only y and z matter', 'distance from the axis = √(y² + z²)   (Pythagoras)', 'point (4, 1.5, 1.0):  √(2.25 + 1.00) = √3.25 = 1.80 m', 'inner radius 2 m:  1.80 < 2, so it is inside']),
      play('Move the crew member', 'Slide y and z until the dot leaves the cabin. Then change x: it slides along the tube but never leaves it.', 'n2p2_habitat'),
      board('Mind the units', ['inner radius 2.00 m, outer radius 2.05 m', 'wall = 2.05 − 2.00 = 0.05 m', '1 m = 1,000 mm, so 0.05 m = 50 mm'], 'Particles are measured in millimetres later. Write the unit next to every number in habitat.py.'),
      turnN('A crew member stands at **(4, 1.5, 1.0)**. How far are they from the axis, in metres? (Two decimal places.)', 1.8, 0.01, '√(1.5² + 1.0²) = √3.25 = **1.80 m**, inside the 2 m cabin.'),
    ] },
    { title: 'Drawing in 3D with PyVista', subject: 'Programming', screens: [
      ev('A model under glass', 'A museum model of a ship sits in a glass case. You walk round it and look from every side. That is what you want for the habitat: a model you can turn.'),
      word('The tool', '**PyVista** is a Python package that draws 3D shapes in a window you can turn with the mouse. A shape is a **mesh**. A **Plotter** is the window: you add meshes to it, then call {{show()}}.'),
      code('In code', 'A generic example: a can lying along x, and one marble inside. {{opacity}} makes the can see-through, 0 is invisible and 1 is solid.', "import numpy as np\nimport pyvista as pv\n\npl = pv.Plotter()\ncan = pv.Cylinder(center=(0, 0, 0), direction=(1, 0, 0), radius=1.0, height=3.0)\npl.add_mesh(can, color='white', opacity=0.3)\nmarble = np.array([[0.5, 0.2, 0.0]])\npl.add_points(marble, color='red', point_size=14, render_points_as_spheres=True)\npl.show()"),
      recall(`From ${P1}, step 1`, 'Keep the numbers in one place: a dictionary such as {{{\'radius\': 2.0, \'wall\': 0.05} }} in habitat.py, and the drawing code in viewer.py reads from it. Run with {{python -m src.main}}.'),
      turnR('The hull is drawn solid and you cannot see the crew. Which one setting fixes it?', 'Give the hull mesh an **opacity** below 1, for example {{opacity=0.3}}, so you can see through it.'),
    ] },
  ],
  // Step 2: work out the two exact facts, then write them as tests
  [
    { title: 'Chance as a number', subject: 'Statistics', screens: [
      ev('A weather forecast', '"70% chance of rain" means: on days like this, it rains on about 7 out of 10. Nobody knows which days. But over many days the share is reliable.'),
      word('The word', 'A **probability** is a chance written as a number from **0** (never) to **1** (always). 70% is 0.7. The chance it does **not** happen is **1 − p**: 0.3.'),
      board('Chances in a row multiply', ['a coin lands heads: 0.5', 'heads twice in a row: 0.5 × 0.5 = 0.25', 'heads three times: 0.5 × 0.5 × 0.5 = 0.125', 'each try must succeed, so multiply']),
      board('A particle and a thin slice of wall', ['chance a 1 mm slice stops it: 0.05', 'chance it gets through that slice: 1 − 0.05 = 0.95', 'through 2 slices: 0.95 × 0.95 = 0.9025']),
      turnN('Each 1 mm slice lets a particle through with chance **0.95**. What is the chance it gets through **3** slices? (Three decimal places.)', 0.857, 0.001, '0.95 × 0.95 × 0.95 = **0.857**.'),
    ] },
    { title: 'How many get through a wall', subject: 'Physics', screens: [
      recall(`From ${P4}, Go further: breeding`, 'Multiplying by the same number again and again is **exponential**. There it was a growth factor above 1. Here it is a survival factor below 1, so the number shrinks.'),
      play('Cut the wall into slices', 'Each slice lets through the same share of what reaches it. Add slices and watch the steps turn into a smooth curve.', 'n2p2_slices'),
      board('Thinner and thinner slices, 20 mm of wall', ['20 slices of 1 mm:  0.95²⁰ = 0.3585', '200 slices of 0.1 mm:  0.995²⁰⁰ = 0.3670', '2,000 slices:  0.9995²⁰⁰⁰ = 0.3678', 'the answer settles on 0.36788...']),
      word('The number e', 'That settling value is **e⁻¹**, where **e = 2.718...** is a fixed number like π. With infinitely thin slices, the fraction getting past depth x is **e^(−μx)**, said "e to the minus mu x". In Python: {{np.exp(-mu * x)}}.'),
      word('The words', '**μ** (mu) is the **attenuation coefficient**: the chance per millimetre that a particle interacts. **Attenuation** means weakening. Bigger μ, thicker-feeling wall.'),
      turnN('μ = **0.05** per mm. What fraction gets past **20 mm**, as a percentage? (One decimal place.)', 36.8, 0.1, 'e^(−0.05 × 20) = e⁻¹ = 0.368 = **36.8%**. That is your second number on paper.'),
    ] },
    { title: 'Mean free path', subject: 'Physics', screens: [
      ev('A crowded pavement', 'Walk down a busy pavement and you bump into someone every so often. The more crowded it is, the shorter you get between bumps.'),
      word('The word', 'The average distance a particle goes before it interacts is its **mean free path**. If the chance is 1 in 20 per millimetre, it goes **20 mm** on average. In general: **mean free path = 1 / μ**.'),
      play('Watch it happen', 'Each line is one particle. Read the average path in the numbers under the picture, and compare it with 1/μ.', 'n2p2_slab'),
      recall(`From ${P1}, step 7`, 'A test runs your code on a case where you know the answer and fails if it is wrong. Random answers are never exact, so the test allows a **tolerance**.'),
      board('Reading the first test', ['mu = 0.05, so 1/mu = 20 mm', 'tolerance 0.05 / mu = 1 mm', 'the average of 200,000 paths must land between 19 and 21 mm', 'a mistake such as using mu instead of 1/mu fails at once']),
      turnN('μ = **0.05** per mm. What is the mean free path, in mm?', 20, 0, '1 / 0.05 = **20 mm**. That is your first number on paper.'),
    ] },
  ],
  // Step 3: fire the first particles
  [
    { title: 'ln: the button that undoes e', subject: 'Maths', screens: [
      ev('Undo', 'Squaring and square roots undo each other: square 7 to get 49, take the root of 49 to get 7 back. Every useful operation has an undo.'),
      word('The word', 'The undo for **e to the power** is the **natural log**, written **ln**. If **u = e^(−a)**, then **ln(u) = −a**. In Python: {{np.log(u)}}. (In NumPy, {{log}} means ln.)'),
      board('Some values', ['ln(1) = 0          because e⁰ = 1', 'ln(e⁻¹) = −1', 'ln(0.5) = −0.693', 'any u between 0 and 1 gives a negative ln', 'ln(0) does not exist: e to any power never reaches 0']),
      turnN('What is **−ln(0.5) / 0.05**, in mm? (One decimal place.)', 13.9, 0.05, '−ln(0.5) = 0.693. 0.693 / 0.05 = **13.9 mm**: half of all particles stop before this depth.'),
    ] },
    { title: 'Turning a fair random number into a path', subject: 'Statistics', screens: [
      ev('A fair spinner', 'A spinner with a scale from 0 to 1 is equally likely to stop anywhere. Particles are not like that: most stop early. You need a way to turn the fair spinner into the unfair particle.'),
      word('The word', 'A random number that is equally likely to be anywhere between 0 and 1 is called **uniform**. Every computer can make them. The trick is to bend them into the shape you need.'),
      play('Read the curve backwards', 'Pick u, go across to the curve, then down. That depth is one particle. The ticks along the bottom are 300 particles made this way.', 'n2p2_inverse'),
      board('Why it works: rearrange', ['the curve:  u = e^(−μx)', 'take ln of both sides:  ln(u) = −μx', 'divide both sides by −μ:  x = −ln(u) / μ'], 'This is called **inverse-transform sampling**: you run the survival curve backwards.'),
      turnN('u = **0.25** and μ = **0.05** per mm. How far does this particle travel, in mm? (One decimal place.)', 27.7, 0.05, '−ln(0.25) = 1.386. 1.386 / 0.05 = **27.7 mm**.'),
    ] },
    { title: 'Firing thousands in code', subject: 'Programming', screens: [
      recall(`From ${P1}, Go further: noisy world`, 'A random generator made with a **seed** gives the same numbers every run: {{rng = np.random.default_rng(seed)}}.'),
      word('The zero trap', '{{rng.random(n)}} gives n uniform numbers from 0 up to, but not including, 1. Once in a long while it gives exactly 0, and ln(0) is minus infinity. **1 − u** runs from just above 0 up to 1, which is safe.'),
      code('In code', 'A generic example with heights. A comparison on a whole array gives True or False for each one, and the mean of those is the fraction that were True.', 'rng = np.random.default_rng(1)\nu = 1.0 - rng.random(10_000)      # in (0, 1]: never exactly 0\nheights = 150 + 40 * u\nprint(np.mean(heights > 180))      # fraction taller than 180'),
      recall(`From ${P2}, Go further: thousand flights`, 'Running a simulation many times with random inputs is a **Monte Carlo** study, and a **histogram** shows where the results fell. Plot one of your path lengths: it should look like the curve.'),
      turnN('You fire **200,000** particles with μ = **0.05** per mm. About how many get past **40 mm**? (Use e^(−μx).)', 27067, 300, 'e^(−0.05 × 40) = e⁻² = 0.1353. 200,000 × 0.1353 = **27,067**.'),
    ] },
  ],
  // Step 4: report the uncertainty
  [
    { title: 'How sure is each number?', subject: 'Statistics', screens: [
      recall(`From ${P1}, Go further: noisy world, and ${P2}, Go further: thousand flights`, 'A fraction p from N trials wobbles by its **standard error**, √(p(1 − p) / N). Four times the trials halves it.'),
      play('Run it 25 times, three sizes', 'Each dot is a full run. Each column has four times the particles of the one before.', 'n2p2_spread'),
      board('Fraction past 20 mm, p = 0.368', ['N = 20,000:  √(0.368 × 0.632 / 20,000) = 0.0034', 'N = 80,000:  0.0017', 'four times the particles, half the error']),
      word('Why it has to halve', 'If the error does not halve when N goes up four times, the particles are not independent, usually because the seed is reused inside the loop. This check catches it.'),
      turnN('With N particles the error in a cell is **0.8%**. What is it with **16N**, in %?', 0.2, 0.001, '16 = 4 × 4, so the error halves twice: 0.8 → 0.4 → **0.2%**.'),
    ] },
    { title: 'Sum and sum of squares', subject: 'Maths', screens: [
      ev('Keeping score in pencil', 'You can keep a running total of a long game without writing down every round. Two totals are enough for an average and its spread.'),
      recall(`From ${P1}, Go further: learning`, '**σ** (sigma), the standard deviation, measures how spread out values are around their average.'),
      word('The two totals', 'For each cell keep **S1 = sum of the values** and **S2 = sum of the squares**. Then **mean = S1 / N**, **σ² = S2 / N − mean²**, and the **standard error = σ / √N**.'),
      board('Worked example, 8 values', ['2, 4, 4, 4, 5, 5, 7, 9', 'S1 = 40,  mean = 40 / 8 = 5', 'S2 = 232,  S2 / N = 29', 'σ² = 29 − 5² = 4,  σ = 2', 'standard error = 2 / √8 = 0.707']),
      code('In code', 'A generic example: rain gauges, adding one day at a time. One {{+=}} per total per day.', 'S1 = np.zeros(3); S2 = np.zeros(3)\nfor day in rain:                 # rain: one row per day, one column per gauge\n    S1 += day\n    S2 += day * day\nmean = S1 / len(rain)\nse = np.sqrt((S2 / len(rain) - mean**2) / len(rain))'),
      turnN('Values **1, 3, 3, 5**. S1 = 12 and S2 = 44. What is σ?', 1.414, 0.005, 'mean = 12 / 4 = 3. S2 / N = 11. σ² = 11 − 9 = 2. σ = √2 = **1.414**.'),
    ] },
    { title: 'Relative error: where to trust the map', subject: 'Statistics', screens: [
      ev('A survey of four people', '"50% of people love the new bus timetable" sounds solid, until you learn two people out of four said so. The same 50% from 4,000 people means something.'),
      word('The word', 'The **relative error** is the standard error divided by the value: **se / value**. It says how big the wobble is compared with the number itself. 0.01 means 1%.'),
      play('Front and back of the wall', 'Cells deep in the wall get few particles. Their dots look just as certain, but the colours tell the truth.', 'n2p2_relerr'),
      board('20,000 particles, μ = 0.05', ['at 20 mm: p = 0.368, 7,358 arrive, relative error 0.93%', 'at 150 mm: p = 0.00055, about 11 arrive', 'relative error √((1 − p) / (pN)) = 0.30 = 30%']),
      word('What to report', 'Quote the error where the dose is high: in the cells where the crew are. Ignore the huge relative errors in near-empty cells; they are honest, but they are not where the danger is.'),
      turnN('With **20,000** particles, what is the relative error at **150 mm**, in %? (Use the board.)', 30, 0.5, '√((1 − 0.00055) / (0.00055 × 20,000)) = 0.30 = **30%**. Only about 11 particles got that far.'),
    ] },
  ],
  // Step 5: add scattering, and find where shielding backfires
  [
    { title: 'Scattering: bouncing off in a new direction', subject: 'Physics', screens: [
      ev('Pinball', 'A pinball does not stop when it hits a bumper. It flies off in a new direction and carries on until it drains or hits the next one.'),
      word('The words', 'So far every interaction stopped the particle: it was **absorbed**. Often instead it **scatters**: it flies off in a new direction, usually with less energy, and you keep following it.'),
      play('Turn scattering on', 'At 0 you get the plain exponential back. Raise it and some particles bounce back out of the wall the way they came.', 'n2p2_scatter'),
      recall(`From ${P1}, step 7`, 'A slanted distance splits into parts: along = distance × cos θ, across = distance × sin θ.'),
      board('One scattered step, seen from the side', ['the particle is 10 mm into the wall', 'it scatters to 60° from straight in, and goes 20 mm', 'depth gained = 20 × cos 60° = 20 × 0.5 = 10 mm', 'new depth = 10 + 10 = 20 mm']),
      turnN('A particle at depth **10 mm** goes **20 mm** at **60°** from straight in. What is its new depth, in mm?', 20, 0, '10 + 20 × cos 60° = 10 + 10 = **20 mm**.'),
    ] },
    { title: 'Moving a particle in 3D', subject: 'Maths', screens: [
      recall(`From ${P1}, step 4`, 'A velocity is a vector: one arrow with components, one per direction. Its length comes from Pythagoras.'),
      word('The word', 'A **direction** is an arrow of length exactly 1, called a **unit vector**, such as **(0.6, 0, 0.8)**: √(0.36 + 0 + 0.64) = 1. Multiply it by a distance and you get the move.'),
      board('One step', ['new position = old position + distance × direction', 'old (0, 0, 10) mm, direction (0.6, 0, 0.8), distance 20 mm', 'move = (12, 0, 16)', 'new position = (12, 0, 26) mm']),
      code('A random direction in 3D', 'Picking x, y and z at random bunches the arrows towards the corners. This recipe spreads them evenly over a sphere. Generic example:', 'z = rng.uniform(-1, 1)\nphi = rng.uniform(0, 2 * np.pi)\ns = np.sqrt(1 - z * z)\ndirection = np.array([s * np.cos(phi), s * np.sin(phi), z])   # length 1'),
      turnN('A particle at **(0, 0, 10)** mm moves **20 mm** in direction **(0.6, 0, 0.8)**. What is its new z, in mm?', 26, 0, '10 + 20 × 0.8 = **26 mm**.'),
    ] },
    { title: 'Secondaries: when the shield makes radiation', subject: 'Physics', screens: [
      ev('The break in snooker', 'One white ball hits the pack and a dozen balls fly off. One fast thing became many slower things, going in many directions.'),
      word('The word', 'A very fast particle can smash a nucleus in the wall and make several new, slower particles, called **secondaries**. The original is the **primary**. Secondaries can reach the crew too.'),
      board('Energy shrinks each time', ['each scatter keeps 60% of the energy', 'start 1.0, then 0.6, 0.36, 0.216, 0.130, 0.078', 'below 0.1 it can do no harm: stop following it', 'that took 5 scatters']),
      play('A thicker wall, a worse dose', 'A teaching model. Soft particles are stopped by the wall; hard ones go through and make secondaries on the way. Find the thickness with the lowest total.', 'n2p2_buildup'),
      word('Why it matters', 'This is why heavy metal walls are poor cosmic-ray shields and hydrogen-rich materials like water and plastic are better: they make fewer secondaries. If your dose rises from the very first millimetre, your secondary rate is far too high.'),
      turnN('In the picture with the slider at **0.3**, what wall thickness gives the lowest dose, in mm?', 61.4, 2, 'Read the green dot: about **61 mm**. Thicker than that, the secondaries win.'),
    ] },
    { title: 'A pile of particles to follow', subject: 'Programming', screens: [
      ev('A to-do pile', 'You keep jobs on a pile of cards. Take the top card and do it. Sometimes a job creates new jobs: put those cards on top. You are done when the pile is empty.'),
      svgPic('The same, in code', 'A list used this way is called a **stack**.', SVG_STACK),
      code('In code', '{{pop()}} takes the last item off the list; {{append}} puts one on. A generic example: folders that contain folders.', "to_do = ['home']\ncount = 0\nwhile to_do:                      # stops when the list is empty\n    folder = to_do.pop()\n    count += 1\n    for sub in subfolders(folder):\n        to_do.append(sub)"),
      recall(`From ${P1}, Go further: breaking gain`, 'A **sweep** runs the same experiment for a list of settings and keeps every result. Here: one run per wall thickness, then plot dose against thickness.'),
      turnN('One primary makes **3** secondaries, and each of those makes **2** more, which make none. How many particles does the loop follow in total?', 10, 0, '1 + 3 + 3 × 2 = 1 + 3 + 6 = **10**.'),
    ] },
  ],
  // Step 6: put the crew in it for a real mission
  [
    { title: 'Dose: energy per kilogram', subject: 'Physics', screens: [
      ev('Hot water', 'A cup of boiling water poured into a bath barely warms it. Poured on your hand, it burns. Same energy; what matters is how much body it lands in.'),
      recall(`From ${P2}, step 5`, 'Energy is measured in **joules (J)**.'),
      word('The word', 'The **absorbed dose** is energy deposited divided by the mass it lands in: joules per kilogram. 1 J/kg is called a **gray (Gy)**. Space doses are small, so you will see **mGy**: a thousandth of a gray.'),
      board('Worked example', ['0.7 J deposited in a 70 kg person', 'dose = 0.7 / 70 = 0.01 Gy', '= 10 mGy']),
      turnN('**3.5 J** is deposited in a **70 kg** person. What is the dose, in mGy?', 50, 0, '3.5 / 70 = 0.05 Gy = **50 mGy**.'),
    ] },
    { title: 'Sievert: weighting the harm', subject: 'Physics', screens: [
      ev('Rain and hail', 'The same weight of water falling as rain or as hailstones does very different damage. Heavy, slow particles break cells more than light, fast ones carrying the same energy.'),
      word('The word', 'To count harm, multiply the dose by a **weighting factor** for the kind of particle: 1 for X-rays, 2 for protons, 20 for heavy ions. The result is in **sieverts (Sv)**, or **mSv**.'),
      word('What a sievert means', 'About **1 Sv** raises a person\'s lifetime risk of dying of cancer by about **5%**. ESA uses **1 Sv** as an astronaut\'s career limit.'),
      board('What RAD measured on the way to Mars', ['about 0.481 mGy per day', 'average weighting about 3.82', '0.481 × 3.82 = 1.84 mSv per day', 'your guide rounds this to 1.8']),
      turnN('**2 mGy** from protons (factor **2**) plus **1 mGy** from heavy ions (factor **20**). What is the total, in mSv?', 24, 0, '2 × 2 + 1 × 20 = 4 + 20 = **24 mSv**.'),
    ] },
    { title: 'From simulation to a mission dose', subject: 'Maths', screens: [
      word('Scaling to real life', 'Your code counts energy per particle fired, not per day. Fix the scale once: the bare hull must give RAD\'s **1.8 mSv per day**. Every other arrangement is then a **ratio** of the bare hull, times 1.8.'),
      board('Scaling, and its error', ['the shelter gets 0.60 ± 0.02 of the bare-hull dose', 'rate = 0.60 × 1.8 = 1.08 mSv per day', 'the error scales too:  0.02 × 1.8 = 0.036', 'shelter: 1.08 ± 0.04 mSv per day']),
      play('Add up the trip', 'Steep in deep space, gentle on Mars, where the planet blocks half the sky. RAD measured about 0.64 mSv a day there.', 'n2p2_mission'),
      board('The reference mission', ['cruise: 360 days × 1.8 = 648 mSv', 'surface: 500 days × 0.64 = 320 mSv', 'total = 968 mSv = 0.968 Sv', 'published estimate: about 1.01 Sv']),
      word('Close enough?', 'Your goal is to land **within a factor of two** of the published 1.01 Sv: between about 0.5 and 2 Sv. If you are far outside that, check the scaling before the transport code.'),
      turnN('Using **1.8 mSv/day** cruising and **0.64 mSv/day** on the surface, what is the total mission dose, in Sv? (Three decimal places.)', 0.968, 0.001, '360 × 1.8 + 500 × 0.64 = 648 + 320 = 968 mSv = **0.968 Sv**.'),
    ] },
  ],
  // Step 7: spend the mass budget
  [
    { title: 'What a shield weighs', subject: 'Physics', screens: [
      ev('Wrapping a present', 'The paper you need for a box depends on its surface, not what is inside. A shield is the same: a layer spread over a surface.'),
      word('The word', '**Density** is mass per cubic metre: aluminium **2,700 kg/m³**, water **1,000 kg/m³**. For a thin layer, **mass = area × thickness × density**.'),
      svgPic('The area of a tube', 'Cut the side of a tube along its length and unroll it: a rectangle. Each flat end adds a circle, π × r².', SVG_UNROLL),
      board('The hull', ['radius 2 m, length 8 m', 'side area = 2 × π × 2 × 8 = 100.5 m²', '10 mm of aluminium = 0.01 m', 'mass = 100.5 × 0.01 × 2,700 = 2,714 kg']),
      board('Small shelter or whole hull?', ['shelter: radius 1 m, length 2 m, ends included: 18.85 m²', 'whole hull, ends included: 125.7 m²', '5 cm of water round the shelter: 942 kg', 'the same round the whole hull: 6,283 kg']),
      turnN('A shelter has **18.85 m²** of surface. How heavy is a **5 cm** layer of water (density **1,000 kg/m³**) round it, in kg?', 942.5, 1, '18.85 × 0.05 × 1,000 = **942.5 kg**.'),
    ] },
    { title: 'Where the crew spend their time', subject: 'Maths', screens: [
      ev('Shade on a sunny day', 'You cannot carry shade everywhere, but you can sit under the tree for the hottest hours. The shelter works like that: the crew sleep in it.'),
      word('The word', 'A **time-weighted average** counts each place by how long you spend there: (hours in A × rate in A + hours in B × rate in B) ÷ total hours.'),
      board('Sleeping in the shelter', ['hull 1.8 mSv/day, shelter 0.9 mSv/day', '8 hours in the shelter, 16 in the hull', '(16 × 1.8 + 8 × 0.9) ÷ 24', '= (28.8 + 7.2) ÷ 24 = 1.5 mSv/day']),
      turnN('Hull **1.8 mSv/day**, shelter **0.9 mSv/day**, **8 hours** a day in the shelter. What is the crew\'s daily dose, in mSv?', 1.5, 0.001, '(16 × 1.8 + 8 × 0.9) ÷ 24 = 36 ÷ 24 = **1.5 mSv/day**.'),
    ] },
    { title: 'Least mass under a limit', subject: 'Maths', screens: [
      recall(`From ${P2}, Go further: power budget`, 'A **constrained optimisation** finds the best setting that still obeys a rule. The simplest way is to try every setting on a grid.'),
      word('Letting SciPy search', 'With three or more knobs a grid gets slow. {{scipy.optimize.minimize}} walks downhill instead. You give it a **cost** to make small, **bounds** on each knob, and **constraints**: functions that must stay at or above zero.'),
      code('In code', 'A generic example: make x + 2y as small as possible, but x × y must be at least 8. Write the rule as "x × y − 8 ≥ 0". {{lambda}} is the one-line function from Project 3.', "from scipy.optimize import minimize\ncost = lambda v: v[0] + 2 * v[1]\nrule = {'type': 'ineq', 'fun': lambda v: v[0] * v[1] - 8}\nres = minimize(cost, x0=[1, 1], bounds=[(0, 10), (0, 10)], constraints=[rule])\nprint(res.x)   # about [4, 2]"),
      word('Your rule', 'The dose limit becomes **limit − dose ≥ 0**. Give every thickness an upper bound, or the optimiser may pile all the mass in one impossible place.'),
      turnN('In the example the answer is **x = 4**, **y = 2**. What is the cost, x + 2y?', 8, 0, '4 + 2 × 2 = **8**. And 4 × 2 = 8, so the rule is only just met: that is typical.'),
    ] },
    { title: 'The knee: when mass stops paying', subject: 'Maths', screens: [
      ev('Buying insurance', 'The first bit of cover protects you from the big disasters. Each extra level costs the same but covers rarer and rarer things. At some point it is not worth it.'),
      board('Every 20 mm of wall cuts the dose by 63%', ['0 mm: 100', '20 mm: 36.8   (saved 63.2)', '40 mm: 13.5   (saved 23.3)', '60 mm: 5.0    (saved 8.6)', 'same mass each time, less saved each time']),
      play('Find the least mass', 'A teaching model with a floor: hard particles and their secondaries are never stopped. Move the limit and read the least mass.', 'n2p2_knee'),
      word('The word', 'Where the curve bends from steep to flat is the **knee**. Past it, each kilogram buys almost nothing. Mark it on your plot of dose against mass.'),
      turnN('In the picture, with the limit at **0.60 Sv**, what is the least extra mass that meets it, in kg?', 2008, 30, 'Read the green dot: about **2,008 kg**. Solve 0.968 × (0.4 + 0.6 e^(−m/2,000)) = 0.6 for m.'),
    ] },
  ],
  // Step 8: render the dose map and write it up
  [
    { title: 'A cloud of numbers in 3D', subject: 'Programming', screens: [
      ev('A hospital scan', 'A CT scan cuts the body into thousands of tiny boxes and gives each one a number. The screen turns the numbers into a see-through cloud you can turn around.'),
      recall(`From ${P2}, step 1`, 'A 2D NumPy array is a grid of numbers by row and column. A 3D array adds a third index: {{dose[i, j, k]}}.'),
      word('The word', 'Drawing every cell of a 3D grid as glowing, partly see-through colour is **volume rendering**. In PyVista: put the numbers on a grid called {{ImageData}}, then call {{add_volume}}.'),
      code('In code', 'A generic example: a warm blob in a box. {{order=\'F\'}} lays the numbers out in the order PyVista counts the cells.', "grid = pv.ImageData(dimensions=(30, 30, 30), spacing=(0.1, 0.1, 0.1))\nx, y, z = grid.points.T\ngrid.point_data['heat'] = np.exp(-((x - 1.5)**2 + (y - 1.5)**2 + (z - 1.5)**2))\npl = pv.Plotter()\npl.add_volume(grid, scalars='heat', cmap='inferno')\npl.show()"),
      turnN('Your dose grid is **40 × 40 × 80** cells. How many cells is that?', 128000, 0, '40 × 40 × 80 = **128,000** cells.'),
    ] },
    { title: 'Colours for numbers that span powers of ten', subject: 'Maths', screens: [
      recall(`From ${P4}, step 7`, 'A **colour map** turns a number into a colour by squeezing it into 0 to 1 first.'),
      recall(`From ${P3}, Go further: step size`, 'Log axes space powers of ten evenly: 0.001 to 0.01 gets the same room as 0.1 to 1.'),
      play('Linear against log', 'The same thirty cells, coloured two ways.', 'n2p2_logcolour'),
      word('The rule', 'Dose falls by a factor of thousands through a shield. Colour by **log₁₀ of the dose** and every factor of ten gets its own colours. PyVista does this with {{log_scale=True}}. Say on the picture that the scale is logarithmic.'),
      turnN('What is **log₁₀(0.001)**?', -3, 0, '0.001 = 10⁻³, so log₁₀(0.001) = **−3**.'),
    ] },
    { title: 'Writing it up honestly', subject: 'Science', screens: [
      recall(`From ${P1}, step 10`, '**Verification**: does the code do the maths right? **Validation**: is the maths a good enough picture of reality?'),
      board('Sort your checks', ['mean path = 1/μ: verification', 'no scattering matches e^(−μx): verification', 'error halves with 4N: verification', 'mission dose against the published 1.01 Sv: validation']),
      word('The headline', 'Lead with the dose-against-mass curve, its error bars, and the knee. That is the number a mission designer would act on.'),
      word('Limits', 'Say plainly: simplified physics with no real nuclear model, one kind of particle, a steady space environment, a simple shape. Real work uses codes like **GEANT4** or **HZETRN**. Yours is a teaching model.'),
      turnR('Your mission dose comes out at 0.97 Sv and the published figure is 1.01 Sv. Is that comparison verification or validation, and does it prove your shield design is right?', '**Validation**: it compares with a real measurement. It does not prove the design right; it shows your bare-hull model is in the right range. Your shield results still rest on a simplified model.'),
    ] },
  ],
];
