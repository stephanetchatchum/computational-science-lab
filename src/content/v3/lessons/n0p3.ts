/**
 * Lessons for project n0p3 (Blood Over the Ridge): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Every number here is computed in src/lab/v3/lessons/n0p3.ts or checked in
 * tests/lessons_n0p3.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, pic, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

const P1 = 'Project 1, Nobody Is Flying It';

const SVG_SHEET = S(560, 190, R(30, 30, 260, 130, '#58a6ff', 'rgba(88,166,255,.08)') +
  [0, 1, 2].map(r => [0, 1, 2, 3].map(k => T(65 + k * 60, 70 + r * 35, String([[12, 15, 19, 22], [14, 18, 25, 21], [13, 17, 20, 18]][r][k]), '#e6edf3', 'middle', 16)).join('')).join('') +
  T(320, 80, 'a spreadsheet of numbers', '#8b949e', 'start', 13) + T(320, 105, 'with no words, only rows', '#8b949e', 'start', 13) + T(320, 130, 'and columns: an array', '#8b949e', 'start', 13));
const SVG_PIXELS = S(560, 180, [0, 1, 2, 3, 4, 5].map(i => [0, 1, 2, 3].map(j => `<rect x="${30 + i * 34}" y="${25 + j * 34}" width="32" height="32" fill="rgba(${80 + 25 * ((i * 3 + j * 5) % 7)},${120 + 12 * ((i + j) % 5)},${200 - 20 * ((i * 2 + j) % 6)},.75)"/>`).join('')).join('') +
  T(260, 60, 'a photo: each square is a colour', '#8b949e', 'start', 13) + T(260, 90, 'an elevation tile: each square', '#e6edf3', 'start', 13) + T(260, 112, 'is a height in metres', '#e6edf3', 'start', 13));
const SVG_BELIEF = S(560, 180, DEFS + `<line x1="20" y1="120" x2="540" y2="120" stroke="#8b949e" stroke-width="2"/>` +
  `<circle cx="250" cy="120" r="9" fill="#3fb950"/>` + T(250, 150, 'true: 250 m', '#3fb950', 'middle', 13) +
  `<circle cx="254" cy="70" r="9" fill="none" stroke="#f0883e" stroke-width="3"/>` + T(254, 45, 'believed: 254 m', '#f0883e', 'middle', 13) +
  T(370, 40, 'the drone acts on', '#8b949e', 'start', 13) + T(370, 60, 'what it believes;', '#8b949e', 'start', 13) + T(370, 150, 'the package lands', '#8b949e', 'start', 13) + T(370, 168, 'where it truly is', '#8b949e', 'start', 13));
const SVG_MESH = S(560, 220, DEFS +
  `<polygon points="60,40 200,40 200,180" fill="rgba(157,140,255,.25)" stroke="#9d8cff" stroke-width="2"/>` +
  `<polygon points="60,40 200,180 60,180" fill="rgba(63,185,80,.20)" stroke="#3fb950" stroke-width="2"/>` +
  T(50, 32, '0', '#e6edf3', 'end') + T(210, 32, '1', '#e6edf3', 'start') + T(50, 195, '2', '#e6edf3', 'end') + T(210, 195, '3', '#e6edf3', 'start') +
  T(245, 70, 'one grid cell = 4 points, 2 triangles', '#e6edf3', 'start', 13) + T(245, 100, 'triangle A: points 0, 1, 3', '#9d8cff', 'start', 13) +
  T(245, 125, 'triangle B: points 0, 3, 2', '#3fb950', 'start', 13) + T(245, 160, 'a triangle is just three point numbers', '#8b949e', 'start', 13));
const SVG_BUCKET = S(560, 200, DEFS + R(200, 40, 120, 130, '#9d8cff', 'rgba(157,140,255,.06)') + `<rect x="202" y="100" width="116" height="68" fill="rgba(157,140,255,.35)"/>` +
  T(260, 30, 'battery', '#9d8cff', 'middle') + A(110, 80, 195, 80, '#e3b341') + T(60, 75, 'sun in', '#e3b341', 'middle', 13) + T(60, 95, '(lose 10%)', '#8b949e', 'middle', 12) +
  A(325, 150, 420, 150) + T(470, 145, 'flight out', '#f0883e', 'middle', 13) + T(470, 165, '300 Wh', '#f0883e', 'middle', 12) +
  T(330, 55, '← full: extra sun is wasted', '#8b949e', 'start', 12));

export const LESSONS: Lesson[][] = [
  // Step 1: write the checks for the terrain
  [
    { title: 'Arrays: numbers in rows and columns', subject: 'Programming', screens: [
      ev('A spreadsheet with no words', 'Picture a spreadsheet filled with numbers only. To point at one number you say which row and which column. That is all a grid of numbers is.', SVG_SHEET),
      word('The word', 'Python\'s add-on **NumPy** stores such a grid as an **array**. A grid with rows and columns is a **2D array**. You make one from a list of rows: {{np.array([[0, 10], [20, 30]])}}. Each inner list is one row.'),
      board('Row first, then column', ['grid = np.array([[0, 10], [20, 30]])', 'row 0 is [0, 10]     row 1 is [20, 30]', 'grid[0, 1]  →  row 0, column 1  →  10', 'grid[1, 0]  →  row 1, column 0  →  20', 'counting starts at 0, and the row always comes first']),
      code('In code', 'Arrays can do maths on every number at once. {{.shape}} tells you rows and columns.', 'import numpy as np\nprices = np.array([[3, 5, 2], [4, 1, 6]])\nprint(prices.shape)    # (2, 3): 2 rows, 3 columns\nprint(prices[1, 2])    # 6\nprint(prices * 2)      # every number doubled'),
      turnN('{{grid = np.array([[0, 10], [20, 30]])}}. What is {{grid[1, 1]}}?', 30, 0, 'Row 1 is [20, 30]; column 1 of it is **30**.'),
    ] },
    { title: 'A map made of heights', subject: 'Science', screens: [
      ev('A tray of sugar cubes', 'Stack sugar cubes on a tray: one stack per square, some tall, some short. Look from the side and you see hills. Write down each stack\'s height and you have a map of the hills.'),
      word('The words', 'An **elevation grid** is a 2D array where each number is the height of the ground, in metres, at one spot. The spots are evenly spaced; the gap between them is the **spacing**.'),
      play('Pick a spot', 'The middle column is a ridge. Pick a row and a column and see where that spot is on the ground.', 'n0p3_grid'),
      board('From grid to ground', ['x goes along the columns, y goes along the rows', 'x = column × spacing', 'y = row × spacing', 'so height_at(grid, x=1, y=0, ...) reads grid[0, 1]: row 0, column 1', 'the test checks exactly this']),
      turnN('Spacing **30 m**. A spot is in **column 4**, **row 2**. What is its x, in metres?', 120, 0, 'x = column × spacing = 4 × 30 = **120 m**. (Its y is 2 × 30 = 60 m.)'),
    ] },
    { title: 'Reading between two points', subject: 'Maths', screens: [
      ev('The temperature at 9:30', 'At 9:00 it was 20 °C and at 10:00 it was 30 °C. What was it at 9:30? You would say about 25 °C without thinking. You just assumed it rose steadily in between.'),
      word('The word', 'Guessing a value between two known ones by assuming a straight line is **linear interpolation**. You only need how far across you are, a number **f** from 0 (at the first point) to 1 (at the second).'),
      board('Spot the pattern', ['from 20 to 30 is a rise of 10', 'halfway, f = 0.5:  20 + 0.5 × 10 = 25', 'a tenth of the way, f = 0.1:  20 + 0.1 × 10 = 21', 'value = a + f × (b − a)']),
      play('Play with it', 'Set a and b, then move f. Say the answer before you look.', 'n0p3_lerp'),
      turnN('a = **20**, b = **30**, f = **0.3**. What is the value?', 23, 0, '20 + 0.3 × (30 − 20) = 20 + 3 = **23**.'),
    ] },
    { title: 'Bilinear: across, then down', subject: 'Maths', screens: [
      ev('Between four points', 'On a map the spot you want usually sits inside a square of four grid points, not on a line between two. So you interpolate twice.'),
      pic('The idea', 'Go across the top edge and across the bottom edge by the same amount. Then go down between those two answers.', 'n0p3_bilinear'),
      word('The word', 'This is **bilinear interpolation**: three straight-line interpolations, two across and one down. At a corner f is 0 or 1, so you get that corner\'s value exactly. That is the first thing your test checks.'),
      board('Worked example: x = 0.25, y = 0.5', ['corners: top 0 → 10, bottom 20 → 30', 'across the top:     0 + 0.25 × (10 − 0) = 2.5', 'across the bottom:  20 + 0.25 × (30 − 20) = 22.5', 'down between them:  2.5 + 0.5 × (22.5 − 2.5) = 12.5']),
      recall('Tests first', `In ${P1}, step 7, a test ran your code on a case with a known answer. Here you write the tests before the code, so they fail at first with **ModuleNotFoundError**: there is no terrain.py yet. That red is expected.`),
      turnN('Same corners. What does bilinear interpolation give at the middle, **x = 0.5, y = 0.5**? This is the number your second test expects.', 15, 0, 'Top: 0 + 0.5 × 10 = 5. Bottom: 20 + 0.5 × 10 = 25. Down: 5 + 0.5 × 20 = **15**: the average of all four corners.'),
    ] },
  ],
  // Step 2: load real elevation and read heights from it
  [
    { title: 'From metres to a grid cell', subject: 'Maths', screens: [
      ev('Fence posts', 'Fence posts stand every 30 m. You are 100 m along the fence. Which two posts are you between, and how far from the left one?'),
      board('Divide by the spacing', ['100 ÷ 30 = 3.333', 'the whole part, 3: you are past post 3', 'the rest, 0.333: a third of the way to post 4', 'cell i = floor(x ÷ spacing)   f = x ÷ spacing − i']),
      word('The word', '**floor** rounds down to the whole number below: floor(3.7) is 3. In NumPy it is {{np.floor}}; turn the result into a whole number with {{int(...)}} before using it as an index.'),
      play('Play with it', 'Move the position and the spacing. The purple cell is the one interpolation uses.', 'n0p3_cell'),
      code('In code', 'One line per direction. Do the same for y to get the row.', 'p = 75 / 30          # 2.5\ni = int(np.floor(p))  # 2\nf = p - i             # 0.5'),
      turnN('Spacing **30 m**, position **x = 100 m**. What is f, how far across the cell? (Two decimal places.)', 0.333, 0.01, '100 ÷ 30 = 3.333, so the cell is 3 and f = **0.33**.'),
    ] },
    { title: 'Loading a data file', subject: 'Programming', screens: [
      ev('A photo is a grid', 'Zoom right into a photo and you see little squares, each one colour. Swap colours for heights and you have an elevation tile.', SVG_PIXELS),
      word('The words', '**SRTM** is a free map of heights for most of the Earth, measured from the Space Shuttle in 2000. It comes in square **tiles**, saved as **GeoTIFF** files: an image whose squares are heights. The package **rasterio** opens them.'),
      code('In code', 'The {{with}} block opens the file and closes it again when the block ends. {{read(1)}} gives the first layer as a NumPy array.', "import rasterio\nwith rasterio.open('data/rainfall.tif') as f:\n    rain = f.read(1)          # a 2D NumPy array\n    print(rain.shape, f.res)  # rows, columns, and the spacing"),
      board('How big is one tile?', ['a 1-arc-second SRTM tile: 3,601 × 3,601 points', 'spacing about 30 m', '3,601 points have 3,600 gaps', 'width = 3,600 × 30 m']),
      turnN('Finish the board: how wide is the tile from its first column to its last, in metres?', 108000, 0, '3,600 gaps × 30 m = **108,000 m**, about 108 km.'),
    ] },
    { title: 'No internet? Make a ridge', subject: 'Maths', screens: [
      recall('The bell curve', `Many small random nudges added together make a bell shape: tall in the middle, falling away on both sides (${P1}, Go further: learning, shows it happening). The same shape makes a good hill.`),
      word('The word', '**exp** is a function that turns a negative number into something between 0 and 1: exp(0) = 1, exp(−0.5) = 0.61, exp(−2) = 0.14. In NumPy it is {{np.exp}}. The bump A × exp(−x² ÷ (2w²)) is A tall at x = 0 and fades away beyond its width w.'),
      play('Build a ridge', 'A is the height, w the width, the tilt lifts one side. Move the probe.', 'n0p3_ridge'),
      board('One width from the crest', ['A = 300 m, w = 500 m, x = 500 m', 'x² ÷ (2w²) = 250,000 ÷ 500,000 = 0.5', 'exp(−0.5) = 0.607', 'bump = 300 × 0.607']),
      turnN('Finish the board: how tall is the bump 500 m from the crest, in metres?', 181.96, 0.5, '300 × 0.607 = **182 m** above the base.'),
    ] },
    { title: 'Is the data sensible?', subject: 'Science', screens: [
      ev('A bathroom scale that says 300 kg', 'If a scale says you weigh 300 kg you do not believe it; you check the scale. A quick look at whether a number is even possible catches most mistakes.'),
      code('Three numbers to print', 'Compare them with what you know about the place: the highest hill, the valley floor.', 'print(grid.min(), grid.max(), grid.mean())'),
      word('Two silent mistakes', 'Some files store heights in **feet**: 1 ft = 0.3048 m. And swapping x and y reads the map sideways; nothing crashes, the heights are just wrong. Check a spot you know.'),
      turnN('Your tile says the top is **9,843**, but the mountain is about 3,000 m. If those are feet, how many metres is that?', 3000, 2, '9,843 × 0.3048 = **3,000 m**. The file is in feet.'),
    ] },
  ],
  // Step 3: write the checks for the package drop
  [
    { title: 'Falling and moving forward at once', subject: 'Physics', screens: [
      ev('A ball rolled off a table', 'Roll a ball off a table. It keeps moving forward while it falls, and it hits the floor at the same moment as a ball simply dropped from the same height.'),
      recall('Falling', `In ${P1}, step 4: gravity adds 9.81 m/s of downward speed every second. Speed after t seconds is g × t.`),
      pic('Watch a drop', 'Drag is set to 0, so the orange path sits exactly on the grey no-air curve. Change the height and speed.', 'dropcurve', { k: 0 }),
      word('Two separate motions', 'With no air, the forward motion and the fall do not affect each other. Forward: the package keeps the drone\'s speed v. Down: it falls as if dropped. The distance fallen after t seconds is **½ × g × t²**.'),
      board('How long is the fall?', ['h = ½ × g × t²', 'multiply both sides by 2:   2h = g × t²', 'divide both by g:   t² = 2h ÷ g', 'square root:   t = √(2h ÷ g)', 'forward distance = v × t']),
      board('Example: h = 45 m, v = 10 m/s', ['2 × 45 ÷ 9.81 = 9.174', 't = √9.174 = 3.029 s', 'forward = 10 × 3.029 = 30.29 m']),
      turnN('The test: **h = 100 m**, **v = 20 m/s**. How far forward does the package travel, in metres?', 90.305, 0.05, '2 × 100 ÷ 9.81 = 20.39; √20.39 = 4.5152 s; 20 × 4.5152 = **90.305 m**.'),
    ] },
    { title: 'Why test the case with no air', subject: 'Science', screens: [
      ev('A known weight', 'To check a kitchen scale you put a 1 kg bag of sugar on it. You know the answer, so any difference is the scale\'s fault.'),
      word('The words', 'An **exact solution** is one you can write as a formula, like √(2h ÷ g). Real drag has none, so your code will step instead. Turning drag to zero gives a case with an exact answer to compare against.'),
      word('The second test', 'It checks a direction, not a number: **drag must shorten the range**. If drag ever makes the package go further, the drag is pointing the wrong way.'),
      turnR('Your code says the no-drag range from 100 m at 20 m/s is **408 m**. What went wrong?', 'You forgot the square root. 2h ÷ g = 20.39 is t², not t: 20 × 20.39 = 408. The fall time is √20.39 = 4.52 s, giving 90.3 m.'),
    ] },
  ],
  // Step 4: drop the package with drag
  [
    { title: 'Drag as an acceleration', subject: 'Physics', screens: [
      recall('Drag', `In ${P1}, step 7: drag D = ½ × ρ × v² × S × C_D, and it points backwards along the motion.`),
      board('Divide by mass to get acceleration', ['a = D ÷ m = (ρ × S × C_D ÷ 2m) × v²', 'call everything in brackets k', 'drag acceleration = k × v²', 'k holds the air, the shape and the mass in one number']),
      word('Why it matters', 'Double the speed and drag is four times stronger. A falling package speeds up until drag equals gravity, then stops speeding up. In your code {{drag}} is this k.'),
      turnN('k = **0.01**, speed **20 m/s**. How big is the drag acceleration, in m/s²?', 4, 0, '0.01 × 20² = 0.01 × 400 = **4 m/s²**, about 40% of gravity.'),
    ] },
    { title: 'Drag in two directions', subject: 'Maths', screens: [
      ev('Running in the rain', 'Run through rain and it hits your face, not just the top of your head. The air pushes against the way you are moving, whichever way that is.'),
      play('Velocity and drag', 'Green is the velocity, orange the drag. Change the velocity and watch the drag turn with it.', 'n0p3_dragvec'),
      board('Splitting the drag', ['speed s = √(vx² + vy²)   (Pythagoras)', 'drag along x = −k × s × vx', 'drag along y = −k × s × vy', 'ax = −k s vx       ay = −g − k s vy', 'the minus signs make it point against the motion']),
      word('The two equations are tied together', 'Both use the whole speed s. So how fast the package falls changes how hard the air slows it forward, and the other way round. These are **coupled equations**: you cannot solve one without the other.'),
      board('Example: vx = 20, vy = −15, k = 0.01', ['s = √(400 + 225) = 25', 'ax = −0.01 × 25 × 20 = −5.00 m/s²', 'ay = −9.81 − 0.01 × 25 × (−15) = −9.81 + 3.75 = −6.06 m/s²']),
      turnN('vx = **12**, vy = **−16** m/s, k = **0.02**. What is ax, in m/s²?', -4.8, 0.01, 's = √(144 + 256) = 20. ax = −0.02 × 20 × 12 = **−4.8 m/s²**.'),
    ] },
    { title: 'Stepping the fall', subject: 'Programming', screens: [
      recall('A fixed step', `In ${P1}, step 8: move with the current speed for a short time dt, then change the speed. Smaller dt, smaller error.`),
      code('In code', 'A ball thrown upwards, with no drag. Yours has four numbers to update and the drag in the accelerations.', 'y, vy, dt = 0.0, 12.0, 0.01\nwhile y >= 0:\n    y = y + vy * dt\n    vy = vy - 9.81 * dt'),
      word('The last step goes underground', 'The loop stops one step after the package passes y = 0, slightly below the ground. Use interpolation from step 1: with heights y_old above and y_new below, the ground is f = y_old ÷ (y_old − y_new) of the way through that step.'),
      play('Try it', 'With drag at 0 the dots should sit on the grey curve. Make dt smaller. Then turn drag on.', 'n0p3_dropstep'),
      word('Checking against 1e-9', 'With dt = 0.001 the stepped no-drag range is 90.315 m against the exact 90.305 m. The test wants them equal to 1e-9 m, closer than any sensible dt. So when drag is 0, return the exact formula, and add a test of your own that the stepper, called directly, agrees within 0.05 m.'),
      turnN('Stepped **90.315 m**, exact **90.305 m**. How far off is the stepper, in centimetres?', 1, 0.05, '90.315 − 90.305 = 0.010 m = **1 cm**. Halve dt and it halves.'),
    ] },
    { title: 'Finding the release point by halving', subject: 'Maths', screens: [
      ev('Higher or lower', 'A friend thinks of a number from 1 to 100. You guess 50: "lower". 25: "higher". 37... Each guess throws away half of what is left. Seven guesses are always enough.'),
      word('The word', 'That is **bisection**. Keep a **bracket**, a low and a high value with the answer between them. Try the middle. Simulate the drop from there: short means the answer is in the upper half, long means the lower half. Repeat.'),
      play('Watch it close in', 'The pad is at 200 m. Add halvings.', 'n0p3_bisect'),
      board('How fast it closes', ['each halving halves the bracket', '200 m → 100 → 50 → 25 → ...', 'after 10 halvings: 200 ÷ 2¹⁰ = 200 ÷ 1,024 = 0.195 m', 'stop when the bracket is smaller than you care about']),
      word('Why not a formula?', 'On flat ground in still air, release point = pad − range. But with hills under the pad or wind on the way down, no formula exists. Bisection only needs to simulate and ask "short or long?". Project 3 goes deeper into this kind of search.'),
      turnN('A bracket **100 m** wide. How many halvings until it is narrower than **1 cm**?', 14, 0, '100 ÷ 2¹³ = 1.2 cm: not yet. 100 ÷ 2¹⁴ = 0.6 cm: **14** halvings.'),
    ] },
  ],
  // Step 5: build the energy budget
  [
    { title: 'Energy and power', subject: 'Physics', screens: [
      ev('Running up stairs', 'Walk up the stairs or run up them: you end at the same height, so the job is the same. Running feels harder because you do it faster.'),
      word('Energy', '**Energy** is the ability to do a job, measured in **joules (J)**. Pushing with a force over a distance uses energy: **work = force × distance**. 1 newton over 1 metre is 1 joule.'),
      word('Power', '**Power** is how fast energy is used: joules per second, called **watts (W)**. A 400 W drone uses 400 J every second. **energy = power × time**.'),
      board('Battery units', ['batteries are labelled in watt-hours, Wh', '1 Wh = 1 W for 1 hour = 1 × 3,600 s = 3,600 J', '200 Wh = 200 × 3,600 = 720,000 J', 'joules ÷ 3,600 = Wh']),
      turnN('A drone uses **400 W**. How many minutes does a **200 Wh** battery last?', 30, 0, '200 Wh ÷ 400 W = 0.5 hours = **30 minutes**.'),
    ] },
    { title: 'Power grows with speed cubed', subject: 'Physics', screens: [
      board('Power against drag', ['power = force × speed  (work per second)', 'drag force grows with v²', 'power to beat drag = v² × v = v³', 'twice the speed: 2³ = 8 times the power']),
      word('A simple power model', 'Two parts: **P0**, the power to stay up and run the electronics, and **c × v³** for the drag. **P = P0 + c × v³**. Find real numbers for a small delivery drone and say where you got them. Here we use P0 = 400 W and c = 0.1 as examples.'),
      play('The cheapest speed', 'Slow costs time, fast costs drag. Find the bottom of the lower curve.', 'n0p3_power'),
      turnN('P0 = **400 W**, c = **0.1**. What power at **15 m/s** air speed, in W?', 737.5, 0.5, '15³ = 3,375. 400 + 0.1 × 3,375 = **737.5 W**.'),
    ] },
    { title: 'Wind: air speed and ground speed', subject: 'Physics', screens: [
      recall('Arrows add', `Velocities are vectors and add as arrows: the motion through the air plus the wind gives the motion over the ground. (${P1}, Go further: crosswind, is built on this.)`),
      board('Straight into the wind', ['you want 15 m/s over the ground', 'headwind 8 m/s pushes you back', 'air speed needed = 15 + 8 = 23 m/s', 'tailwind 8 m/s: air speed = 15 − 8 = 7 m/s']),
      play('Any wind direction', 'Set the ground speed you want and the wind. Purple is what the drone must fly.', 'n0p3_windtri'),
      word('The rule for your code', 'Wind is an arrow, not a number added to speed. **air velocity = ground velocity − wind**, done separately along x and along y. Then air speed = √(x² + y²), and the power model uses that.'),
      turnN('Ground speed **15 m/s** east, wind **8 m/s** straight across, to the north. What air speed must the drone fly, in m/s?', 17, 0.01, 'Air velocity = (15, 0) − (0, 8) = (15, −8). √(225 + 64) = √289 = **17 m/s**.'),
    ] },
    { title: 'Adding up a route, and a reserve', subject: 'Maths', screens: [
      recall('Adding up', `In ${P1}, step 9: an integral is area built up slice by slice. Energy is power added up over time.`),
      word('Leg by leg', 'Split the route into straight **legs**. On each leg the air speed is constant, so the power is constant and energy = power × time, with time = length ÷ ground speed. Add the legs.'),
      board('5 km out against 8 m/s, then back (P0 = 400, c = 0.1, ground 15 m/s)', ['time each way: 5,000 ÷ 15 = 333.3 s', 'out, air 23 m/s:  1,616.7 W × 333.3 s = 149.7 Wh', 'back, air 7 m/s:  434.3 W × 333.3 s = 40.2 Wh', 'total 189.9 Wh; in still air it would be 2 × 68.3 = 136.6 Wh', 'the tailwind never pays back the headwind']),
      word('Reserve', 'Never plan to empty the battery. Keep a **reserve**, say 20%, for a gust or a missed approach. {{can_return}} refuses any trip that needs more than the rest. Stating the reserve is part of the answer.'),
      turnN('Battery **200 Wh**, reserve **20%**. How many Wh may a round trip use? (The trip above needs 189.9 Wh: is it flown?)', 160, 0, '200 × (1 − 0.2) = **160 Wh**. 189.9 is more, so the trip is refused.'),
    ] },
  ],
  // Step 6: side lab, the power budget
  [
    { title: 'Sunlight as power', subject: 'Physics', screens: [
      ev('Sun on your skin', 'Stand in midday sun and you feel the warmth; at dusk you barely do. Sunlight carries power, and how much depends on the hour and the clouds.'),
      word('The words', '**Irradiance** is the sunlight power landing on each square metre, in **W/m²**. Clear midday sun gives about 1,000 W/m². A panel turns a share of it into electricity: its **efficiency**, about 0.2 (20%).'),
      board('Panel power', ['panel power = area × efficiency × irradiance', '2 m² × 0.2 × 800 W/m² = 320 W', 'NASA POWER gives you irradiance for every hour at your site']),
      turnN('A **1.5 m²** panel, efficiency **0.2**, in **900 W/m²** sun. How many watts?', 270, 0, '1.5 × 0.2 × 900 = **270 W**.'),
    ] },
    { title: 'A battery as a bucket', subject: 'Physics', screens: [
      ev('A water tank', 'A tank fills from a tap and empties into a hose. It cannot hold more than its size, and a little leaks on the way in.', SVG_BUCKET),
      word('The words', '**Capacity** is the battery\'s size in Wh. **State of charge** is how much is in it now. **Round-trip efficiency** is the share you get back: put in 100 Wh, get 90 out, so 0.9.'),
      board('One hour at a time', ['charge = charge + sun Wh × 0.9', 'if charge > capacity: charge = capacity', 'at flight time: if charge ≥ 300 fly and take 300, else the flight is missed']),
      play('A week at the clinic', 'Days 3 to 5 are cloudy. Change the panel and the battery until no flight is missed.', 'n0p3_battery'),
      turnN('The battery holds **500 Wh**. The panel gives **200 Wh** this hour, round-trip efficiency **0.9**. How much is in the battery after the hour?', 680, 0, '500 + 200 × 0.9 = 500 + 180 = **680 Wh**.'),
    ] },
    { title: 'Grid search: try them all', subject: 'Maths', screens: [
      ev('Choosing a phone plan', 'You want the cheapest plan with enough data. You list every plan, cross out the ones with too little data, and pick the cheapest that is left.'),
      word('The words', 'What you want small, the price, is the **objective**. A rule that must hold, never missing a flight, is a **constraint**. Finding the best choice that obeys the rules is **constrained optimisation**. Trying every choice on a grid is a **grid search**.'),
      play('Every pair, simulated', 'Each square is one week simulated. Find the gold ring.', 'n0p3_gridsearch'),
      code('In code', 'Two loops, one inside the other. Shown for a generic box with a fixed volume.', "best = None\nfor w in [1, 2, 3, 4]:\n    for h in [1, 2, 3, 4]:\n        if w * h * 2 >= 12:                 # the constraint\n            cost = 2 * w + 3 * h            # the objective\n            if best is None or cost < best[0]:\n                best = (cost, w, h)"),
      turnN('**20** panel sizes and **15** battery sizes. How many weeks must you simulate?', 300, 0, '20 × 15 = **300**: one per pair.'),
    ] },
  ],
  // Step 7: add sensor noise
  [
    { title: 'True and believed', subject: 'Science', screens: [
      ev('A watch that runs fast', 'Your watch is 3 minutes fast. You believe it is 10:03 when it is really 10:00, and you act on what you believe: you leave early.'),
      svgPic('Two positions', 'From now on the drone has two positions.', SVG_BELIEF),
      word('The words', 'The **true** position is where the drone really is. The **believed** position is what its sensors say. The sensors\' mistake is **measurement noise**. The drone decides with the believed position; the landing is scored with the true one.'),
      recall('Noise and seeds', `Random variation is noise, and a fixed seed makes it repeat exactly (${P1}, Go further: noisy world, uses this). Use one seeded generator here.`),
      turnN('The GPS says the drone is **4 m further along** than it truly is. It releases when it believes it is at the release point. How many metres short of the pad does the package land?', 4, 0, 'It releases 4 m too early in truth, so it lands **4 m** short.'),
    ] },
    { title: 'Jitter or drift', subject: 'Statistics', screens: [
      ev('A shaky hand and a wandering one', 'A shaky hand trembles fast around the same spot. A sleepy hand drifts slowly to one side and stays there a while before drifting back.'),
      play('Two kinds of noise', 'Same spread, different memory. Move τ.', 'n0p3_drift'),
      word('The word', 'GPS errors drift: this second\'s error is close to last second\'s. The time the error takes to forget itself is the **correlation time**, **τ** (tau). Each second you keep a share r = exp(−dt ÷ τ) of the old error and add a small fresh nudge.'),
      code('In code', 'A generic wandering value. The nudge size keeps the overall spread equal to sigma.', 'r = np.exp(-dt / tau)\nerr = r * err + rng.normal(0, sigma * np.sqrt(1 - r**2))'),
      turnN('dt = **1 s**, τ = **10 s**. What share r of the old error is kept each second? (Three decimal places.)', 0.905, 0.002, 'exp(−1 ÷ 10) = exp(−0.1) = **0.905**.'),
    ] },
    { title: 'Averaging measurements', subject: 'Statistics', screens: [
      ev('Weighing yourself three times', 'Step on a cheap scale three times and get three slightly different numbers. Their average is a better guess than any one of them.'),
      pic('Averages settle', 'Each dot is one noisy reading; the line is the average so far.', 'lln'),
      recall('From Project 1', `From ${P1}, Go further: noisy world: the wobble of an average shrinks like 1 ÷ √n. Four times the readings, half the error.`),
      word('The catch', 'That only works when each reading\'s error is fresh. With drift, ten readings in ten seconds share nearly the same error, so averaging them barely helps. Averaging works across times longer than τ.'),
      turnN('Each GPS reading has σ = **4 m** and the errors are fresh each time. What is the error of the average of **16** readings, in metres?', 1, 0, '4 ÷ √16 = 4 ÷ 4 = **1 m**.'),
    ] },
  ],
  // Step 8: work out the wind from the drone itself
  [
    { title: 'One leg, one line of possible winds', subject: 'Physics', screens: [
      ev('A boat on a river at night', 'You row north at a known speed. By the shore lights you can see you are drifting a little west of north, but not how fast you are moving. The current could be weak or strong; you only know the direction you end up going.'),
      word('What the drone knows', 'Its **heading** and **air speed** give its air velocity. GPS gives the direction of its **ground track**. It does not trust its ground speed. Since **wind = ground velocity − air velocity**, and the ground velocity lies somewhere along the track, the wind lies somewhere on a line.'),
      play('Two lines cross', 'Each leg gives one line. Change the second heading, then add track error.', 'n0p3_windlines'),
      word('Two legs, two unknowns', 'The wind has two unknown numbers, east and north. One leg gives one equation, a line: not enough. Two legs on different headings give two lines that cross at one point. On the same heading the lines are the same, and you learn nothing new.'),
      turnR('Why should the two legs be at least 45° apart?', 'When the headings are close, the two lines are nearly parallel. A tiny error in either track then slides the crossing point a long way, so the wind estimate is poor.'),
    ] },
    { title: 'Solving two equations together', subject: 'Maths', screens: [
      ev('Two clues', 'Two numbers add to 10, and one is 4 more than the other. One clue alone allows many answers; both together allow only one: 7 and 3.'),
      board('Substitute one into the other', ['a + b = 10     a − b = 4', 'second one: a = 4 + b', 'put that into the first: (4 + b) + b = 10', '2b = 6, so b = 3, and a = 4 + 3 = 7']),
      word('The words', 'Equations that must all be true at once are **simultaneous equations**. Two unknowns need two equations. NumPy solves them with {{np.linalg.solve}}. Project 5 shows how it works inside.'),
      code('In code', 'Write the numbers in front of the unknowns as rows, and the right-hand sides as a list.', 'A = np.array([[1, 1],     # a + b = 10\n              [1, -1]])   # a - b = 4\nprint(np.linalg.solve(A, [10, 4]))   # [7. 3.]'),
      board('The wind, from two legs (air speed 15 m/s)', ['leg 1, heading east: ground = (15 + wx, wy); track: 1 m north per 2 m east', 'so 2 wy = 15 + wx,  that is  −wx + 2 wy = 15', 'leg 2, heading north: ground = (wx, 15 + wy); track: 1 m west per 4 m north', 'so 4 wx = −(15 + wy),  that is  4 wx + wy = −15', 'second: wy = −15 − 4 wx.  First: −wx − 30 − 8 wx = 15, so wx = −5, wy = 5']),
      turnN('The wind is **(−5, 5) m/s**. How fast is it, in m/s?', 7.07, 0.02, '√(25 + 25) = √50 = **7.07 m/s**, blowing towards the north-west.'),
    ] },
  ],
  // Step 9: let it correct its own aim
  [
    { title: 'Learning from each miss', subject: 'Control', screens: [
      ev('Throwing darts', 'Your dart lands 10 cm left. Next throw you aim a bit right; not all 10 cm, because you are not sure how much your arm moves the dart.'),
      recall('From Project 1', `From ${P1}, Go further: breaking gain: moving the aim by k × the miss multiplies the miss by (1 − k a) each try, and the loop only settles while 0 < k a < 2.`),
      word('What a is here', 'Your drop solver uses a drag coefficient that is a guess. So moving the release point by 1 m moves the landing by **a** metres, not exactly 1. If your model is 20% off, a = 0.8. You do not know a; the loop must work anyway.'),
      board('Deriving the limit', ['miss now: e', 'move the release by −k × e', 'the landing moves by −k × a × e', 'next miss = e − k a e = (1 − k a) × e', 'shrinks only if −1 < 1 − k a < 1, that is 0 < k a < 2']),
      play('Miss against flight', 'Set a = 0.8 and raise k. Watch the bars flip side, then grow.', 'n0p3_misschart'),
      turnN('a = **0.8**. What is the largest gain k that still converges?', 2.5, 0.01, 'k a < 2, so k < 2 ÷ 0.8 = **2.5**.'),
    ] },
    { title: 'Flipping sides', subject: 'Control', screens: [
      play('See it fly', 'The same loop, in the air. Wind k up past the limit.', 'aimlearn'),
      board('a = 0.8, first miss 10 m', ['k = 1:    × 0.2   →  2.0, 0.4, 0.08: settles from one side', 'k = 2.2:  × −0.76 →  −7.6, 5.8, −4.4, 3.3: flips side, but shrinks', 'k = 3:    × −1.4  →  −14, 19.6, −27.4: flips side and grows']),
      recall('Plotting', `In ${P1}, step 9: {{plt.plot}} draws a list against another. Plot miss against flight number, one line per gain.`),
      turnN('a = **0.8**, k = **2.2**, this miss **+10 m**. What is the next miss, in metres? (Keep the sign.)', -7.6, 0.01, '10 × (1 − 2.2 × 0.8) = 10 × (−0.76) = **−7.6 m**: the other side, but smaller.'),
    ] },
  ],
  // Step 10: run a thousand flights
  [
    { title: 'Monte Carlo: run it many times', subject: 'Statistics', screens: [
      ev('How often does a die show six?', 'You could work it out, or you could roll it 6,000 times and count. When the maths is too tangled, counting works.'),
      word('The word', 'Running a simulation many times with random inputs and counting what happens is a **Monte Carlo** study, named after the casino. Each run draws a new wind and new sensor noise from one seeded generator.'),
      code('In code', 'A generic example: how often two dice add to more than 9.', 'rng = np.random.default_rng(1)\nwins = 0\nfor _ in range(1000):\n    if rng.integers(1, 7) + rng.integers(1, 7) > 9:\n        wins += 1\nprint(wins / 1000)'),
      recall('How sure?', `From ${P1}, Go further: noisy world: a fraction p from n trials wobbles by √(p(1 − p) ÷ n).`),
      turnN('**37** of **1,000** flights are refused for energy. What is the standard error of that fraction? (Three decimal places.)', 0.006, 0.0005, 'p = 0.037. √(0.037 × 0.963 ÷ 1,000) = **0.006**, so 3.7% ± 0.6 points.'),
    ] },
    { title: 'Histograms and percentiles', subject: 'Statistics', screens: [
      ev('Exam results', 'A teacher sorts 100 papers into piles by mark: 0 to 10, 10 to 20, and so on. The heights of the piles show at a glance how the class did.'),
      word('The words', 'A **histogram** does exactly that: it splits the range into **bins** and draws a bar for how many results fell in each. {{plt.hist(misses, bins=30)}} draws one.'),
      play('1,000 landings', 'The bars lean right: most land close, a few far out.', 'n0p3_histogram'),
      word('The word', 'The **95th percentile** is the value that 95% of results are below. Sort 1,000 misses and it is about the 950th. {{np.percentile(misses, 95)}} gives it. The pad must catch the bad days, so plan with this, never the mean.'),
      board('Why the mean is not enough (σ = 2 m each way)', ['mean miss: 1.25 × σ = 2.51 m', '95th percentile: 2.45 × σ = 4.90 m', 'a pad built for the mean misses far more than half the time']),
      turnN('The spread is σ = **2 m** in each direction, and the 95th percentile is **2.448 × σ**. What pad radius, in metres, catches 95% of drops?', 4.9, 0.05, '2.448 × 2 = **4.9 m**.'),
    ] },
    { title: 'How many runs is enough?', subject: 'Statistics', screens: [
      pic('The 1 ÷ √N rule', 'Each dot is a run with N flights. The error falls along a straight line of slope −½.', 'mcconverge'),
      word('Your check', 'Run 100, 400, 1,600 flights and print the error of the mean miss each time. Each four-fold increase should halve it. If it does not, something in your random draws is not independent.'),
      turnN('With **1,000** flights the mean miss has an error of **0.08 m**. Roughly what is it with **4,000**?', 0.04, 0.002, 'Four times the flights, half the error: **0.04 m**.'),
    ] },
  ],
  // Step 11: build the 3D flight view
  [
    { title: 'A landscape made of triangles', subject: 'Programming', screens: [
      ev('A net over the hills', 'Throw a fishing net over a hill. Its knots sit on the ground and the strings between them trace the shape. A 3D landscape is built the same way.'),
      svgPic('One cell, two triangles', 'Screens draw everything as triangles. Each grid cell becomes two.', SVG_MESH),
      word('The words', 'A **mesh** is a list of **vertices**, the points, and a list of **triangles**, each three vertex numbers. The vertex for row r, column c of a grid with C columns is number **r × C + c**.'),
      recall('Positions in Ursina', `In ${P1}, step 1: y is up. So a grid point becomes (column × spacing, height, row × spacing): rows run along z.`),
      code('In code', 'A generic Ursina mesh: one square from two triangles.', "from ursina import Entity, Mesh\nverts = [(0, 0, 0), (1, 0, 0), (0, 0, 1), (1, 0, 1)]\ntris = [(0, 1, 3), (0, 3, 2)]\nEntity(model=Mesh(vertices=verts, triangles=tris))"),
      turnN('A grid of **100 × 100** points. How many triangles? (Cells: 99 × 99, two triangles each.)', 19602, 0, '2 × 99 × 99 = **19,602** triangles.'),
    ] },
    { title: 'Stretch the heights to see them', subject: 'Science', screens: [
      ev('Maps of mountains', 'Relief models of mountains are almost always stretched upwards. At true scale the Alps would look like crumpled paper.'),
      play('True scale is flat', 'A 300 m ridge, 4 km wide, with a drone 20 m above the crest. Stretch it.', 'n0p3_exaggerate'),
      word('The word', 'Multiplying only the heights when drawing is **vertical exaggeration**. Use it to see clearance while debugging, and say so on screen. Never feed the stretched heights back into the physics.'),
      recall('The dashboard', `In ${P1}, step 8: a {{Text}} entity and an f-string show live numbers. Show battery left, the wind and every miss.`),
      turnN('Spacing **30 m**, exaggeration **×3**. A grid point at row 4, column 10 is **250 m** high. What is its y in the scene?', 750, 0, 'y = height × exaggeration = 250 × 3 = **750**. (x = 300, z = 120.)'),
    ] },
  ],
  // Step 12 (page 9): watch it correct its aim, and write it up
  [
    { title: 'What you checked and what you assumed', subject: 'Science', screens: [
      recall('Report structure', `In ${P1}, step 10: question, model and assumptions, verification, validation, results with uncertainty, limits.`),
      word('Verified here', 'The no-drag drop against √(2h ÷ g), the terrain at grid points, the refused round trip, and the stability limit of the correction. Each has a test. (If you did Go further: wind, add the wind solved from two legs with noise off.)'),
      word('Assumed here', 'Constant wind on each leg, a two-part power model, Gaussian sensor noise, no obstacles, and a correction that learns one number. Say each one plainly; a reader can only trust what you admit.'),
      word('Report the right number', 'The headline is the result you can show: the miss on the first pass, and how many passes the correction needs to land on the pad. If you did Go further: thousand flights, add the **95th percentile** miss, off and on, from the same seeds. If published figures from real drone services differ a lot from yours, say so.'),
      turnN('The first pass misses by **6.2 m**, and after one correction the next misses by **3.1 m**. By what percentage did the correction cut it?', 50, 0, '(6.2 − 3.1) ÷ 6.2 = 0.5 = **50%**: with K = 0.5, every pass halves the miss.'),
    ] },
  ],
];
