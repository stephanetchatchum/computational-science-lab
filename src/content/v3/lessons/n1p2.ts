/**
 * Lessons for project n1p2 (Locust War: Save the Harvest): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Every number is checked in tests/lessons_n1p2.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

const SVG_AGENTS = S(560, 180, DEFS +
  [0, 1, 2].map(i => R(20 + i * 185, 30, 150, 80) + T(95 + i * 185, 62, `locust ${i + 1}`, '#e6edf3', 'middle') + T(95 + i * 185, 90, 'look, decide, move', '#8b949e', 'middle', 12)).join('') +
  A(170, 70, 203, 70) + A(355, 70, 388, 70) +
  T(280, 150, 'same small rules in every locust; no locust sees the whole swarm', '#f0883e', 'middle', 13));

const SVG_ARRAY = S(560, 200, R(40, 30, 260, 140) +
  T(80, 22, 'x', '#58a6ff', 'middle') + T(160, 22, 'y', '#3fb950', 'middle') + T(240, 22, 'z', '#f0883e', 'middle') +
  [['12.0', '4.5', '30.2'], ['9.8', '6.1', '28.7'], ['15.3', '2.2', '31.0'], ['...', '...', '...']].map((r, i) => r.map((v, j) => T(80 + j * 80, 62 + i * 30, v, '#e6edf3', 'middle', 15)).join('')).join('') +
  T(320, 62, '← locust 0', '#8b949e', 'start', 13) + T(320, 92, '← locust 1', '#8b949e', 'start', 13) + T(320, 122, '← locust 2', '#8b949e', 'start', 13) +
  T(320, 160, 'shape (2000, 3)', '#9d8cff', 'start', 15));

const SVG_NAN = S(560, 190, DEFS +
  R(10, 30, 160, 70, '#f85149', 'rgba(248,81,73,.10)') + T(90, 58, 'no neighbours', '#e6edf3', 'middle', 13) + T(90, 82, '0 ÷ 0 = nan', '#f85149', 'middle', 14) +
  A(172, 65, 198, 65) +
  R(200, 30, 160, 70, '#f85149', 'rgba(248,81,73,.10)') + T(280, 58, 'its position', '#e6edf3', 'middle', 13) + T(280, 82, 'becomes nan', '#f85149', 'middle', 14) +
  A(362, 65, 388, 65) +
  R(390, 30, 160, 70, '#f85149', 'rgba(248,81,73,.10)') + T(470, 58, 'its neighbours\'', '#e6edf3', 'middle', 13) + T(470, 82, 'averages: nan', '#f85149', 'middle', 14) +
  T(280, 150, 'anything + nan = nan, so one bad locust spreads to the whole swarm', '#8b949e', 'middle', 13));

const SC_COLS = [40, 150, 290, 430];
const SVG_SCORECARD = S(560, 190, `<rect x="20" y="15" width="520" height="160" rx="10" fill="#0d1117" stroke="#30363d"/>` +
  [['lead', 'model MAE', 'baseline MAE', 'skill'], ['7 days', '35 km', '40 km', '0.13'], ['14 days', '80 km', '110 km', '0.27'], ['30 days', '210 km', '240 km', '0.13']]
    .map((row, i) => row.map((v, k) => T(SC_COLS[k], 45 + i * 30, v, i === 0 ? '#9d8cff' : '#e6edf3', 'start', 14)).join('')).join('') +
  T(40, 163, 'made-up numbers: yours come from your own runs', '#8b949e', 'start', 12));

export const LESSONS: Lesson[][] = [
  // Step 1: put a swarm on screen
  [
    { title: 'A swarm made of rule-followers', subject: 'Science', screens: [
      ev('A crowd leaving a stadium', 'Nobody plans how a crowd leaves a stadium. Each person just avoids bumping into others and follows the people in front. Yet the crowd forms streams and queues all by itself.'),
      svgPic('One small program per locust', 'Your model works the same way. Each locust looks at the locusts near it, decides, and moves. Nothing controls the swarm as a whole.', SVG_AGENTS),
      word('The words', 'Each locust in the model is an **agent**: a thing that follows its own simple rules. A model built from many agents is an **agent-based model**. When the whole group does something no single rule asked for, like forming a swarm, that is called **emergence**.'),
      ev('First, no rules at all', 'In this step every locust only takes small random steps. Think of 2,000 people in a dark field, each shuffling about at random. Do they stay together?'),
      play('Watch the cloud', 'Each dot takes a random step every tick. Change the step size σ.', 'n1p2_randomwalk'),
      word('The word', 'Random movement that spreads a cloud out is **diffusion**. Every step makes the cloud a little wider, and nothing ever pulls it back. So a swarm with no rules thins out into nothing. That is the picture you build in this step.'),
      board('How fast it spreads', ['one random step of size σ each tick', 'after n steps the spread is σ × √n', 'σ = 1 m,  n = 100  →  1 × √100 = 10 m', 'σ = 1 m,  n = 400  →  1 × √400 = 20 m', 'four times the steps, twice the spread']),
      turnN('Random steps of **σ = 0.5 m**. How wide is the spread after **400** steps, in metres?', 10, 0.01, '0.5 × √400 = 0.5 × 20 = **10 m**.'),
    ] },
    { title: '2,000 locusts in one array', subject: 'Programming', screens: [
      recall('From Project 2, Blood Over the Ridge', 'A NumPy array is a grid of numbers you can work on all at once. In Project 2, step 2, you loaded elevation into one and read heights from it. You will use the same kind of elevation grid for the terrain under the swarm.'),
      svgPic('One row per locust', 'Store every position in one array: a row for each locust, a column for each of x, y and z.', SVG_ARRAY),
      word('The word', 'The size of an array is its **shape**, written (rows, columns). Two thousand locusts with three coordinates each is shape **(2000, 3)**. {{pos[7]}} is locust 7\'s row; {{pos[:, 2]}} is every locust\'s z.'),
      recall('From Project 3, Dodge the Debris', 'In step 6 you moved twenty thousand objects with one NumPy line instead of a loop. The same line moves every locust: {{pos = pos + vel * dt}}.'),
      code('In code', 'A generic example: 5 random points in 2D, then their centre. {{axis=0}} means "average down the rows", one answer per column.', 'import numpy as np\nrng = np.random.default_rng(1)\npts = rng.normal(0, 1, (5, 2))   # shape (5, 2)\nmiddle = pts.mean(axis=0)         # shape (2,)'),
      board('The centre of a swarm', ['three locusts at (0, 0, 0), (2, 4, 0), (4, 2, 0)', 'average the x column: (0 + 2 + 4) ÷ 3 = 2', 'average the y column: (0 + 4 + 2) ÷ 3 = 2', 'centre = (2, 2, 0)']),
      turnN('An array of positions has shape **(2000, 3)**. How many numbers does it hold?', 6000, 0, '2,000 rows × 3 columns = **6,000** numbers.'),
    ] },
  ],
  // Step 2: write the checks for the three rules
  [
    { title: 'Three rules make a swarm', subject: 'Science', screens: [
      ev('Walking with friends in a busy street', 'You do three things without thinking. You keep a little space so you do not bump. You walk the same way and speed as your friends. And if you fall behind, you catch up.'),
      word('Rule 1: separation', '**Separation**: steer away from neighbours that are too close. It stops locusts piling on top of each other.'),
      word('Rule 2: alignment', '**Alignment**: steer to match the average velocity of your neighbours, their direction and speed. It makes the swarm fly the same way.'),
      word('Rule 3: cohesion', '**Cohesion**: steer towards the centre of your neighbours. It stops the swarm drifting apart, the problem you saw in step 1.'),
      word('Who counts as a neighbour', 'A **neighbour** is any other locust closer than a set distance, the **radius**. Locusts further away are ignored. Each locust only ever looks at its neighbours, never at the whole swarm.'),
      play('Switch the rules on and off', 'Turn each rule down to 0 and watch what it was holding together. Nothing in the code says "make a swarm".', 'flock3d'),
      turnR('You set cohesion to zero but keep the other two. What do you expect to see?', 'The locusts still fly the same way and keep their space, but nothing pulls stragglers back, so the swarm slowly **spreads out and splits** into loose groups.'),
    ] },
    { title: 'Each rule is an arrow', subject: 'Maths', screens: [
      recall('From Project 1, step 4', 'A vector is an arrow with a size and a direction, stored as its components, like (x, y, z). You add vectors by adding their components.'),
      board('Cohesion: towards the centre', ['me at (0, 0, 0)', 'neighbours at (4, 0, 0) and (6, 0, 0)', 'their centre = ((4 + 6) ÷ 2, 0, 0) = (5, 0, 0)', 'cohesion = centre − me = (5, 0, 0)', 'positive x: pulled towards x = 5']),
      board('Alignment: match their velocity', ['neighbour velocities (0, 2, 0) and (2, 0, 0)', 'average = (1, 1, 0)', 'my velocity = (1, 0, 0)', 'alignment = average − mine = (0, 1, 0)', 'if I already match, the steer is zero']),
      board('Separation: away, harder when close', ['for each close neighbour add (me − other) ÷ distance²', 'neighbour at (1, 0, 0), distance 1:', '   (−1, 0, 0) ÷ 1² = (−1, 0, 0)', 'neighbour at (0.5, 0, 0), distance 0.5:', '   (−0.5, 0, 0) ÷ 0.5² = (−2, 0, 0)', 'half the distance, twice the push']),
      play('See the three arrows', 'You are the big purple dot. Move the orange neighbour and read the arrows.', 'n1p2_rules'),
      word('What the tests check', 'Each test sets up a tiny case where you know which way the arrow must point. Separation with a neighbour at +x must point to −x. Cohesion with neighbours at 4 and 6 must point to +x. You check the **sign**, not the exact number.'),
      turnN('Me at **(2, 0, 0)**. Neighbours at **(4, 0, 0)**, **(6, 3, 0)** and **(8, 0, 0)**. What is the x part of the cohesion arrow?', 4, 0, 'Centre = ((4 + 6 + 8) ÷ 3, (0 + 3 + 0) ÷ 3, 0) = (6, 1, 0). Cohesion = (6, 1, 0) − (2, 0, 0) = (4, 1, 0), so x is **4**.'),
    ] },
    { title: 'The empty case: no neighbours', subject: 'Programming', screens: [
      ev('An average of nothing', 'A teacher asks for the average mark of a class with no pupils. There are no marks to add and nobody to divide by. The question has no answer.'),
      board('What NumPy does with it', ['np.mean of an empty array', '= 0 ÷ 0', '= nan, "not a number", with only a warning', 'nan + 5 = nan,   nan × 0 = nan']),
      svgPic('How one nan eats the swarm', 'A lonely locust gets a nan position. Every locust that counts it as a neighbour then averages a nan.', SVG_NAN),
      code('In code: check first', 'A generic example. Test for the empty case before dividing, and return a sensible value.', 'def average_mark(marks):\n    if len(marks) == 0:\n        return 0.0\n    return sum(marks) / len(marks)'),
      word('What zero neighbours should give', 'A locust with nobody nearby has no one to avoid, match or follow. So every rule must return the zero arrow, {{np.zeros(3)}}. The fourth test hands each rule {{np.zeros((0, 3))}}: an array with three columns and no rows at all.'),
      turnR('Why write the empty-neighbour check first, before the rules themselves?', 'Because the bug does not crash: it quietly turns one locust into **nan**, and the nan spreads through the averages until the whole swarm is nan minutes later, far from the real cause.'),
    ] },
  ],
  // Step 3: write the rules and the slow version
  [
    { title: 'Finding neighbours: distance in 3D', subject: 'Maths', screens: [
      recall('From Project 1, step 4', 'Pythagoras gave the length of an arrow from its parts: √(vz² + vy²). Distance works the same way.'),
      board('Distance between two locusts', ['a = (0, 0, 0),  b = (2, 3, 6)', 'differences: 2, 3, 6', 'distance = √(2² + 3² + 6²)', '= √(4 + 9 + 36) = √49 = 7']),
      code('In code', '{{np.linalg.norm}} does the squares, the sum and the root for you. A generic example:', 'import numpy as np\na = np.array([1.0, 1.0, 1.0])\nb = np.array([4.0, 5.0, 1.0])\nd = np.linalg.norm(b - a)   # 5.0'),
      word('Do not count yourself', 'When locust i compares itself with every locust, one of them is itself, at distance 0. Skip it ({{if j == i: continue}}), or separation divides by zero.'),
      board('How many comparisons', ['each of N locusts checks the other N − 1', 'N = 2,000  →  2,000 × 1,999 = 3,998,000 checks', 'every single time step', 'this is why step 5 needs something faster']),
      turnN('How far apart are **(0, 0, 0)** and **(2, 3, 6)**, in metres?', 7, 0, '√(4 + 9 + 36) = √49 = **7 m**.'),
    ] },
    { title: 'One time step: weights, velocity, position', subject: 'Physics', screens: [
      ev('A mixing desk', 'A sound engineer has one slider per instrument. The song is the sum of them all, each turned up or down. Your three rules are the instruments.'),
      word('The word', 'Each rule gets a **weight**: a number saying how strongly it counts. The steer is the weighted sum: **steer = w_sep × separation + w_ali × alignment + w_coh × cohesion**. Keep the weights together in one dictionary at the top of the file.'),
      recall('From Project 1, step 4', 'The heart of every simulation: first the velocity changes by acceleration × dt, then the position moves by velocity × dt. Here the steer plays the part of the acceleration.'),
      board('One locust, one step (x only)', ['weights: sep 1.5, ali 1.0, coh 0.5', 'rules (x parts): sep −2, ali 0, coh 4', 'steer = 1.5 × (−2) + 1.0 × 0 + 0.5 × 4', '      = −3 + 0 + 2 = −1', 'vel = 3 + (−1) × 0.5 = 2.5      (dt = 0.5)', 'pos = 10 + 2.5 × 0.5 = 11.25']),
      code('Weights in one place', 'A generic dictionary of settings, read wherever they are needed.', "SETTINGS = {'speed': 1.2, 'volume': 0.8}\n\nloud = SETTINGS['volume'] * 2"),
      turnN('Weights **sep 2**, **ali 1**, **coh 0.5**. Rule x parts: separation **−1**, alignment **0.5**, cohesion **6**. What is the x part of the steer?', 1.5, 0.001, '2 × (−1) + 1 × 0.5 + 0.5 × 6 = −2 + 0.5 + 3 = **1.5**.'),
    ] },
    { title: 'A speed limit', subject: 'Maths', screens: [
      ev('Why a cap', 'Cohesion keeps pulling, alignment keeps matching, and each step adds a little more speed. Left alone, some locusts would end up faster than any insect could fly.'),
      play('Shrink it back to the circle', 'Push the arrow outside the limit and watch it come back along the same line.', 'n1p2_speedcap'),
      board('Keep the direction, change the length', ['velocity (6, 8, 0)', 'speed = √(36 + 64) = 10', 'limit 5: multiply by 5 ÷ 10 = 0.5', 'capped velocity = (3, 4, 0), speed 5', 'same direction, half the length']),
      turnN('Velocity **(9, 12, 0)** m/s, limit **5 m/s**. What is the x part after capping?', 3, 0.001, 'Speed = √(81 + 144) = 15. Multiply by 5 ÷ 15: (3, 4, 0). The x part is **3 m/s**.'),
    ] },
  ],
  // Step 4: the fast version, and proving it is the same model
  [
    { title: 'Broadcasting: every pair in one line', subject: 'Programming', screens: [
      recall('From Project 3, step 6', 'One NumPy line on a whole array is far faster than a Python loop over its items, because the loop runs inside compiled code.'),
      ev('A times table', 'A times table is a grid: one row for each number, one column for each number, and every cell filled. You do not write a loop for each cell; the layout does the pairing.'),
      play('A table of differences', 'One coordinate per locust, to keep it small. Every cell is one pair.', 'n1p2_pairs'),
      word('The word', '**Broadcasting**: NumPy stretches an array along a size-1 axis to match the other. Shape (N, 1, 3) minus shape (1, N, 3) gives shape **(N, N, 3)**: every locust minus every locust, all at once.'),
      code('In code', 'A generic times table, built with the same trick.', 'import numpy as np\na = np.arange(1, 4)            # [1, 2, 3]\ntable = a[:, None] * a[None, :]\n# [[1 2 3]\n#  [2 4 6]\n#  [3 6 9]]'),
      turnN('The test uses **200** locusts. How many rows × columns does the table of pairs have?', 40000, 0, '200 × 200 = **40,000** pairs, each one a 3-number difference.'),
    ] },
    { title: 'Same model, not a similar one', subject: 'Science', screens: [
      ev('Two cooks, one recipe', 'Two cooks follow the same recipe. One is quick, one is slow, but the cakes must taste the same. If they differ, one cook changed the recipe.'),
      recall('From Project 1, step 7', 'Decimals are stored slightly rounded: 0.1 + 0.2 = 0.30000000000000004. So you check closeness with {{np.isclose}}, not {{==}}.'),
      board('The order of adding matters a tiny bit', ['(0.1 + 0.2) + 0.3 = 0.6000000000000001', '0.1 + (0.2 + 0.3) = 0.6', 'a difference of about 1e-16', '1e-12 = 0.000000000001', 'far bigger than rounding, far smaller than a real bug']),
      board('The update-order bug', ['version A: velocity first, then position', 'version B: position first, then velocity', 'v = 2 m/s, acceleration 1 m/s², dt = 0.1 s', 'A moves (2 + 0.1) × 0.1 = 0.21 m', 'B moves 2 × 0.1 = 0.20 m', 'the gap grows by a × dt² = 0.01 m every step']),
      turnN('With that bug the gap grows by **0.01 m** every step. How far apart are the two versions after **100** steps, in metres?', 1, 0.001, '100 × 0.01 = **1 m**, far outside the 1e-12 the test allows.'),
    ] },
  ],
  // Step 5: the neighbour grid and the speedup
  [
    { title: 'The neighbour grid, in 3D', subject: 'Programming', screens: [
      recall('From Project 3, Dodge the Debris', 'In step 7 you split space into cells and only compared objects in nearby cells: spatial hashing. Your locusts need exactly the same idea.'),
      word('Why the cell is one radius wide', 'Make each cell as wide as the neighbour radius. A neighbour is at most one radius away, so it can never be more than **one cell over** in any direction. Search your own cell and the cells touching it, and you miss nobody.'),
      board('How many cells to search', ['on a flat map: 3 × 3 = 9 cells', 'in 3D, add a layer above and below:', '3 × 3 × 3 = 27 cells']),
      play('When the grid saves time', 'Make the swarm wide, then make it only 3 radii wide.', 'n1p2_gridcost'),
      board('The saving', ['swarm L wide, cells R wide: (L/R)³ cells', 'each search covers 27 of them', 'saving ≈ (L/R)³ ÷ 27', 'L = 3R:  27 ÷ 27 = 1, no saving at all']),
      turnN('The swarm is **30** radii wide. About how many times fewer checks does the grid need than all pairs?', 1000, 1, '30³ ÷ 27 = 27,000 ÷ 27 = **1,000** times fewer.'),
    ] },
    { title: 'Measuring the speedup', subject: 'Programming', screens: [
      recall('From Project 3, step 8', 'You timed three methods with {{time.perf_counter()}} and saw that all-pairs work grows like N²: ten times the objects, a hundred times the time.'),
      board('Why all-pairs arrays hit a wall', ['the (N, N, 3) table: N × N × 3 numbers', 'each number takes 8 bytes', 'N = 5,000:  0.6 GB', 'N = 50,000:  60 GB', 'more memory than most computers have']),
      word('The word', '**Speedup** = slow time ÷ fast time. A speedup of 40 means the fast version does in 1 second what the slow one does in 40. Always time both on the **same** swarm, and check they give the same answer first.'),
      code('Timing, generically', 'Run it a few times and keep the best, so a busy moment on your computer does not spoil one run.', 'import time\nbest = 1e9\nfor _ in range(3):\n    t0 = time.perf_counter()\n    work()\n    best = min(best, time.perf_counter() - t0)'),
      turnN('The loop version takes **12 s** per step; the grid version takes **0.3 s**. What is the speedup?', 40, 0.01, '12 ÷ 0.3 = **40** times faster.'),
    ] },
  ],
  // Step 6: add real wind
  [
    { title: 'Wind is a field of arrows', subject: 'Physics', screens: [
      ev('A weather map', 'A TV weather map has little arrows all over the country: here the wind blows north, there it blows east, stronger near the coast. One arrow for every place.'),
      word('The word', 'A quantity with an arrow at **every** place is a **vector field**. Wind data gives you the arrow on a grid of points, every few hours: an east part and a north part, in m/s.'),
      play('Ride the wind', 'These locusts follow only the wind. Add a swirl and watch the trails bend.', 'n1p2_windfield'),
      board('m/s into km per day', ['a day is 24 × 60 × 60 = 86,400 s', 'wind 1 m/s for a day: 86,400 m = 86.4 km', 'locusts riding the wind can cross a country in days']),
      turnN('A steady wind of **3 m/s** blows for one day. How far does it carry a swarm, in km?', 259.2, 0.1, '3 × 86,400 = 259,200 m = **259.2 km**.'),
    ] },
    { title: 'Reading wind data between the grid points', subject: 'Maths', screens: [
      recall('From Project 2, steps 1 and 2', 'Bilinear interpolation reads a value between four grid points: blend along x twice, then along y once. At a grid point it gives back the stored value exactly.'),
      word('One more direction: time', 'Wind data comes every 6 hours, but your locusts move every few minutes. So you also blend between the **two nearest times**, the same way, along a straight line.'),
      play('Slide through two days', 'The dots are the data. Read the wind between them.', 'n1p2_timeinterp'),
      board('Halfway is not always the answer', ['06:00 → 4 m/s,  12:00 → 10 m/s', 'at 08:00 you are 2 of the 6 hours along:  2 ÷ 6 = 1/3', 'wind = 4 + 1/3 × (10 − 4) = 4 + 2 = 6 m/s']),
      word('xarray', '**xarray** is NumPy with labels. Instead of remembering that axis 0 is time and axis 2 is longitude, you ask by name: {{wind.sel(time=..., lat=..., lon=...)}}. Wind files from NASA POWER or ERA5 open straight into it.'),
      code('A generic example', 'Temperatures with named axes. {{.sel}} picks by label; {{.interp}} blends between labels.', "import xarray as xr\ntemp = xr.open_dataset('temps.nc')['t2m']\nat_noon = temp.sel(time='2024-03-01T12:00')\nat_ten = temp.interp(time='2024-03-01T10:00')"),
      turnN('Wind is **4 m/s** at 06:00 and **10 m/s** at 12:00. What is it at **10:00**, in m/s?', 8, 0.01, '10:00 is 4 of the 6 hours along: 4 + 4/6 × 6 = 4 + 4 = **8 m/s**.'),
    ] },
    { title: 'Carried along, plus a wobble', subject: 'Physics', screens: [
      recall('From Project 1, step 17', 'With a crosswind, the aircraft\'s velocity through the air plus the wind gave its velocity over the ground. A locust is the same: its own flight plus the wind.'),
      word('The word', 'Being carried along by a flow is **advection**. In code: each step, add the wind at the locust\'s position to its movement. The small random part on top is the diffusion from step 1.'),
      play('Wind and wobble together', 'Rules switched off. Turn the wobble up: the cloud spreads, but its centre still rides the wind.', 'n1p2_advect'),
      recall('From Project 1, step 16', 'Averages settle down: with many random wobbles, the ups and downs cancel. That is why, with diffusion on, the centre of a big cloud moves at almost exactly the wind speed. The test switches diffusion off, so it can demand exactly.'),
      board('The pure-advection test', ['rules off, every locust starts still at x = 0', 'wind (3, 0, 0) m/s, one step of dt = 1 s', 'every locust moves 3 × 1 = 3 m', 'so the centre moves 3 m: exactly wind × time', 'anything else: wrong sign or wrong scale']),
      turnN('Rules off, no wobble. Wind **3 m/s**, **10** steps of **dt = 1 s**. Where is the swarm centre, in metres from the start?', 30, 0, '3 × 1 × 10 = **30 m**.'),
    ] },
  ],
  // Step 7: breeding driven by rain
  [
    { title: 'Multiplying each generation', subject: 'Maths', screens: [
      ev('Why locusts are frightening', 'After good rains, desert locusts can multiply about twentyfold in one generation, roughly three months. A small group in a wet season can become a plague within a year.'),
      board('Spot the pattern', ['start: 1,000 locusts, multiplier 20', 'generation 1: 1,000 × 20 = 20,000', 'generation 2: 20,000 × 20 = 400,000', 'generation 3: 400,000 × 20 = 8,000,000', 'after g generations: N = 1,000 × 20^g']),
      word('The word', 'Multiplying by the same number every generation is **exponential growth**: **N = N₀ × R^g**. **R** is the **multiplier** per generation. R above 1 grows, R = 1 stays level, R below 1 shrinks. A dry season has R below 1.'),
      turnN('**500** locusts, multiplier **R = 10**. How many after **3** generations?', 500000, 0, '500 × 10 × 10 × 10 = **500,000**.'),
    ] },
    { title: 'Nothing grows forever: logistic growth', subject: 'Maths', screens: [
      ev('A field only feeds so many', 'One goat in a big field has plenty. Twenty goats eat it bare. The more there are, the less each one gets, and the slower the herd grows.'),
      word('The word', 'The most the land can feed is the **carrying capacity**, **K**. Growth that is fast when numbers are small and slows to a stop at K is **logistic growth**. Its curve is an S: slow start, steep middle, flat top.'),
      board('Logistic, one generation at a time', ['N next = R × N ÷ (1 + (R − 1) × N ÷ K)', 'check N tiny:  ÷ (1 + 0), so R × N: plain exponential', 'check N = K:  R × K ÷ (1 + R − 1)', '            = R × K ÷ R = K: no growth', 'both ends behave: that is how to trust a formula']),
      play('Exponential against logistic', 'Both start at 1,000. Change R and K.', 'n1p2_breed'),
      code('In code, generically', 'A loop that keeps every generation, so you can plot it.', 'sizes = [1000.0]\nfor g in range(6):\n    n = sizes[-1]\n    sizes.append(R * n / (1 + (R - 1) * n / K))'),
      turnN('**R = 20**, **K = 1,000,000**, and now **N = 100,000**. How many locusts next generation?', 689655, 2, '20 × 100,000 ÷ (1 + 19 × 0.1) = 2,000,000 ÷ 2.9 = **689,655**. Not 2,000,000: the ceiling is already biting.'),
    ] },
    { title: 'Rain, then green, then locusts', subject: 'Science', screens: [
      ev('A garden after rain', 'Seeds do not sprout the moment it rains. The garden turns green a few weeks later. Locusts lay eggs in damp ground and their young eat the new green plants.'),
      word('The word', 'A delay between a cause and its effect is a **lag**. Your model turns rain into a **vegetation index**, a number for how green the land is, a few weeks later. Then the multiplier R depends on that greenness, not on the rain itself.'),
      play('Slide the lag', 'Blue is rain, green is vegetation.', 'n1p2_lag'),
      word('A choice, not a measurement', 'The lag and the link from greenness to R are **assumptions**. Pick values, say where they came from (cite a paper or report), and write in the README the range you think is believable.'),
      code('Shifting a list, generically', 'Copy the series a few places later and fill the start with zeros.', 'import numpy as np\nlag = 3\nlater = np.zeros_like(rain)\nlater[lag:] = rain[:-lag]'),
      code('Swarm size with rain underneath', 'Two plots stacked, sharing one time axis.', "import matplotlib.pyplot as plt\nfig, (top, bottom) = plt.subplots(2, 1, sharex=True)\ntop.plot(weeks, sizes)\nbottom.bar(weeks, rain)\nplt.show()"),
      turnN('Rain peaks in **week 10** and the lag is **3 weeks**. In which week does the vegetation peak?', 13, 0, '10 + 3 = week **13**.'),
    ] },
  ],
  // Step 8: forecast, and score it against a baseline
  [
    { title: 'A forecast must beat the simple answer', subject: 'Science', screens: [
      ev('The lazy weather forecast', '"Tomorrow will be like today" is right surprisingly often. A weather service that cannot beat that lazy guess is worth nothing, however clever its computer.'),
      word('The word', 'The simplest sensible forecast you must beat is the **baseline**. Here it is **pure wind drift**: move today\'s swarm centre with the wind, no flocking and no breeding. Your model only has **skill** if it does better.'),
      word('Where the truth comes from', 'Real swarm tracks are rare. So you run your full model once with one seed and **hold it back** as the truth. Then you forecast it with different seeds, because a real forecaster never knows the swarm\'s random wobbles in advance.'),
      play('Truth, baseline and model', 'Slide the lead time: how many days ahead you forecast.', 'n1p2_leadtime'),
      turnR('The guide says to forecast at 7, 14 and 30 days. Why not only at 7?', 'Because errors grow with lead time, and a model can beat the baseline at one lead time but not at another. Reporting all three shows **where** the skill holds.'),
    ] },
    { title: 'Scoring a forecast: MAE and RMSE', subject: 'Statistics', screens: [
      recall('From Project 1, step 12', 'An error is the gap between what you wanted and what you got. Here: the distance, by Pythagoras, from the forecast centre to the true centre.'),
      word('Mean absolute error', 'Average the sizes of the misses: **MAE = (|e₁| + |e₂| + … + |eₙ|) ÷ n**. Every kilometre counts the same. It answers "how far off am I, usually?"'),
      word('Root mean square error', 'Square each miss, average, then take the square root: **RMSE = √((e₁² + … + eₙ²) ÷ n)**. Squaring makes big misses count far more. It is never smaller than the MAE.'),
      play('One big miss', 'Four forecasts are fixed. Drag the fifth.', 'n1p2_scores'),
      board('Worked example', ['misses: 10, 20, 30, 40, 100 km', 'MAE = 200 ÷ 5 = 40 km', 'squares: 100 + 400 + 900 + 1,600 + 10,000 = 13,000', 'RMSE = √(13,000 ÷ 5) = √2,600 = 51.0 km']),
      board('Skill against the baseline', ['skill = 1 − model error ÷ baseline error', 'model MAE 60 km, baseline MAE 80 km', 'skill = 1 − 0.75 = 0.25', '0: no better than the baseline', 'below 0: worse;  1: perfect']),
      turnN('Model MAE **45 km**, baseline MAE **60 km**. What is the skill?', 0.25, 0.001, '1 − 45 ÷ 60 = 1 − 0.75 = **0.25**.'),
    ] },
    { title: 'How sure is your score?', subject: 'Statistics', screens: [
      recall('From Project 1, steps 15 and 16', 'σ, the standard deviation, measures how spread out results are. A rate from more trials wobbles less: its standard error shrinks like 1 ÷ √n.'),
      word('The same idea for an average', 'Your MAE is an average over n withheld runs. Run the study again with other seeds and it would come out a little different. Its **standard error** is **σ ÷ √n**, where σ is the spread of the single-run errors.'),
      board('Worked example', ['20 runs, errors spread with σ = 40 km', 'standard error = 40 ÷ √20 = 40 ÷ 4.47 = 8.9 km', 'report: MAE 120 ± 8.9 km', 'want half the wobble? four times the runs: 80']),
      turnN('**20** withheld runs, spread **σ = 30 km**. What is the standard error of the mean, in km?', 6.71, 0.02, '30 ÷ √20 = 30 ÷ 4.472 = **6.71 km**.'),
    ] },
  ],
  // Step 9: send the spray planes
  [
    { title: 'Aiming where the swarm will be', subject: 'Science', screens: [
      ev('Passing to a running friend', 'In football you pass to where your teammate will be when the ball arrives, not where they are now. Pass to where they stand and the ball lands behind them.'),
      word('The setup', 'A spray run covers a long, narrow **strip**. Any locust inside it when the plane passes dies. You choose today where the strips go, and the planes fly **tomorrow**, so you are aiming at a forecast.'),
      play('Three ways to aim', 'Policy 0 aims where the swarm is now, 1 at wind drift, 2 at your model. Compare the kill.', 'n1p2_spray'),
      board('Inside a strip?', ['strip centre (cx, cy), lying east-west', 'length 40 km, width 4 km', 'inside if |x − cx| ≤ 20 and |y − cy| ≤ 2', 'strip at (0, 0), locust at (12, 1.5):', '   12 ≤ 20 and 1.5 ≤ 2  → inside', 'locust at (12, 2.5):  2.5 > 2  → missed']),
      turnN('A strip is centred at **(0, 0)**, **40 km** long east-west and **4 km** wide. A locust is at **(−18, 1.9)**. Type 1 if it is inside, 0 if not.', 1, 0, '|−18| = 18 ≤ 20 and |1.9| ≤ 2, so it is inside: **1**.'),
    ] },
    { title: 'Spending a limited resource', subject: 'Science', screens: [
      ev('Three fire engines, six fires', 'With more fires than engines, the question is not "how do we fight a fire" but "which fires do we fight". Sending an engine to a small fire leaves a big one burning.'),
      word('The words', 'Deciding where scarce things go is **allocation**. A simple, often good method is **greedy**: give the first plane to the place where it does the most good, the next plane to the best place left, and so on.'),
      play('Greedy planes', 'The numbers are thousands of locusts forecast in each strip of land.', 'n1p2_greedy'),
      board('Why each plane is worth less', ['plane 1 takes 90, plane 2 takes 70, plane 3 takes 60', 'plane 4 would add only 50', 'the best targets go first', 'so a forecast matters most when planes are few']),
      turnN('Forecast counts per strip: **40, 90, 70, 20, 60, 10** thousand. With **3** planes, greedy, how many thousand locusts are sprayed?', 220, 0, 'The three biggest: 90 + 70 + 60 = **220** thousand.'),
    ] },
    { title: 'A fair comparison of policies', subject: 'Statistics', screens: [
      recall('From Project 1, step 16', 'Computers make random numbers from a seed; the same seed gives the same numbers. That makes a run repeatable.'),
      word('Same seasons for every policy', 'Give all three policies the **same 100 seeds**: the same weather and the same swarms. Then a difference in the kill comes from the policy, not from one policy getting easier seasons.'),
      word('The word', 'A **95% confidence interval** is the mean ± 1.96 standard errors. It is the range the true average very likely sits in. If two policies\' intervals overlap a lot, you cannot claim either is better.'),
      board('Worked example', ['100 seasons, average kill 42%, σ = 15 points', 'standard error = 15 ÷ √100 = 1.5 points', '95% interval: 42 ± 1.96 × 1.5 = 42 ± 2.9', 'so between 39.1% and 44.9%']),
      recall('From Project 1, step 18', 'Two results closer than about two standard errors cannot be told apart. Say so honestly rather than claiming a winner.'),
      turnN('100 seasons, spread **σ = 20** percentage points. What is the ± half-width of the 95% interval?', 3.92, 0.01, 'Standard error 20 ÷ √100 = 2. Then 1.96 × 2 = **3.92** points.'),
    ] },
  ],
  // Step 10: build the 3D swarm view
  [
    { title: 'Drawing 100,000 points at once', subject: 'Programming', screens: [
      ev('A painter and a spray can', 'Painting 100,000 dots one by one takes all day. A spray can covers them in one push. Drawing works the same way: one big request beats 100,000 small ones.'),
      word('The words', 'Your graphics card, the **GPU**, is built to draw millions of points at once. **VisPy** sends your whole positions array to it in one go. Every frame you hand over the new array and it redraws everything.'),
      code('In code', 'A generic VisPy point cloud: random points, redrawn 30 times a second.', "import numpy as np\nfrom vispy import app, scene\ncanvas = scene.SceneCanvas(keys='interactive', show=True)\nview = canvas.central_widget.add_view()\nview.camera = 'turntable'\ndots = scene.visuals.Markers(parent=view.scene)\npts = np.random.rand(1000, 3).astype(np.float32)\ndots.set_data(pts, size=3)\n\ndef tick(event):\n    dots.set_data(pts + 0.01 * np.random.randn(1000, 3).astype(np.float32), size=3)\n\ntimer = app.Timer(interval=1/30, connect=tick, start=True)\napp.run()"),
      board('How much data each frame', ['100,000 points × 3 coordinates', '= 300,000 numbers', 'float32 uses 4 bytes per number', '300,000 × 4 = 1,200,000 bytes = 1.2 MB per frame']),
      turnN('At **30 frames a second**, with **1.2 MB** per frame, how many MB go to the graphics card each second?', 36, 0.01, '1.2 × 30 = **36 MB** each second: easy for a GPU.'),
    ] },
    { title: 'Colour carries a number', subject: 'Science', screens: [
      ev('A temperature map', 'On a weather map, blue means cold and red means hot. You read the temperature of a whole country at a glance, without reading a single number.'),
      play('Grey against colour', 'Switch the colouring between none, height and speed.', 'n1p2_colour'),
      word('The word', 'A **colour map** turns a number into a colour. First squeeze the number into 0 to 1: **(value − smallest) ÷ (largest − smallest)**. Then 0 gets one end of the colour bar and 1 the other.'),
      board('Worked example', ['heights from 200 m to 800 m', 'a locust at 350 m', '(350 − 200) ÷ (800 − 200) = 150 ÷ 600 = 0.25', 'a quarter of the way up the colour bar']),
      turnN('Speeds range from **2** to **12 m/s**. Where on the 0-to-1 colour bar does a locust at **6 m/s** sit?', 0.4, 0.001, '(6 − 2) ÷ (12 − 2) = 4 ÷ 10 = **0.4**.'),
    ] },
    { title: 'Putting the date on screen', subject: 'Programming', screens: [
      ev('A calendar on the wall', 'Counting "day 45 of the season" means nothing to a farmer. "15 April" does. The model counts in days; the screen should show dates.'),
      code('In code', 'Python\'s {{datetime}} adds days for you, months of different lengths and all. A generic example:', "from datetime import date, timedelta\nstart = date(2026, 1, 1)\nlater = start + timedelta(days=40)\nprint(later.strftime('%d %B'))   # 10 February"),
      turnR('The season starts on **1 March**. What date is it on day **45**?', '**15 April**: March has 31 days, so day 31 is 1 April, and 14 more days is 15 April. {{date(2026, 3, 1) + timedelta(days=45)}} gives the same.'),
    ] },
  ],
  // Step 11: write it up
  [
    { title: 'What your checks prove, and what they do not', subject: 'Science', screens: [
      recall('From Project 1, step 19', '**Verification**: does the code do the maths right? **Validation**: is the maths a good enough picture of the real world? They are different questions.'),
      board('Sort your evidence', ['loop and array versions agree  →  verification', 'centre moves at the wind speed  →  verification', '   (it checks code against an exact answer)', 'beats wind drift on held-back runs', '   →  skill, but against your own model', 'match real swarm tracks  →  validation: not done']),
      word('Synthetic truth', 'Your truth runs came from your own model. Beating the baseline on them shows the forecasting machinery works. It does **not** show that real locusts flock with your weights. Say this plainly in the Limits section.'),
      turnR('Your model beats pure wind drift on 20 held-back runs. Does that prove it would forecast real swarms better?', 'No. The truth was **synthetic**, made by the same model. It shows the forecast method works on its own world; real swarms might follow different rules, so that is a limit to state.'),
    ] },
    { title: 'The scorecard', subject: 'Statistics', screens: [
      ev('A school report', 'A good report puts each mark next to the class average. "72%" means little; "72%, class average 60%" tells you something.'),
      svgPic('One table, baseline beside model', 'Every forecast number sits next to the baseline it must beat.', SVG_SCORECARD),
      word('What goes in the README', 'The agreement test, the measured speedups (with where the grid started to win), the pure-advection check, and the scorecard with its spreads. Then the limits: flocking weights not fitted to real swarms, an assumed vegetation lag, and synthetic truth.'),
      turnN('At **30 days** the model MAE is **210 km** and the baseline MAE is **240 km**. What is the skill?', 0.125, 0.001, '1 − 210 ÷ 240 = 1 − 0.875 = **0.125**.'),
    ] },
  ],
];
