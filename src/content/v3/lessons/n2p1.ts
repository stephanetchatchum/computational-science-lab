/**
 * Lessons for project n2p1 (Find the Submarine): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Numbers are checked in tests/lessons_n2p1.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, pic, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

void turnR;

const SVG_SCENE = S(560, 230, DEFS +
  `<rect x="20" y="40" width="520" height="150" fill="rgba(88,166,255,.10)"/>` +
  `<line x1="20" y1="40" x2="540" y2="40" stroke="#58a6ff" stroke-width="2"/>` + T(30, 30, 'sea surface   z = 0', '#58a6ff', 'start', 13) +
  `<line x1="20" y1="190" x2="540" y2="190" stroke="#8b949e" stroke-width="3"/>` + T(30, 215, 'sea floor   z = −3000', '#8b949e', 'start', 13) +
  [90, 210, 350, 470].map(x => `<circle cx="${x}" cy="184" r="7" fill="#e3b341"/>`).join('') + T(470, 168, 'hydrophones', '#e3b341', 'middle', 13) +
  `<ellipse cx="260" cy="105" rx="42" ry="11" fill="#9d8cff"/><rect x="252" y="88" width="14" height="10" fill="#9d8cff"/>` + T(260, 138, 'submarine', '#9d8cff', 'middle', 13) +
  `<line x1="120" y1="120" x2="420" y2="95" stroke="#9d8cff" stroke-width="1.5" stroke-dasharray="6 5"/>`);

const SVG_FWD = S(560, 190, DEFS +
  R(20, 60, 190, 60) + T(115, 86, 'where the sub is', '#e6edf3', 'middle', 14) + T(115, 106, '(x, y, z)', '#8b949e', 'middle', 13) +
  R(350, 60, 190, 60, '#3fb950', 'rgba(63,185,80,.12)') + T(445, 86, 'arrival times', '#e6edf3', 'middle', 14) + T(445, 106, 'at each hydrophone', '#8b949e', 'middle', 13) +
  A(215, 70, 345, 70) + T(280, 50, 'forward: easy', '#f0883e', 'middle', 13) +
  `<line x1="345" y1="112" x2="222" y2="112" stroke="#9d8cff" stroke-width="2.5"/><path d="M215 112 L226 106 L226 118 z" fill="#9d8cff"/>` + T(280, 145, 'inverse: what you want', '#9d8cff', 'middle', 13) +
  T(280, 178, 'the forward direction is a formula; the inverse needs solving', '#8b949e', 'middle', 12));

const SVG_RAY = S(560, 210, DEFS +
  [0, 1, 2, 3].map(i => `<rect x="20" y="${20 + i * 42}" width="520" height="42" fill="rgba(88,166,255,${0.06 + i * 0.05})"/>` + T(530, 46 + i * 42, `${[1520, 1505, 1490, 1480][i]} m/s`, '#8b949e', 'end', 12)).join('') +
  `<path d="M60 40 Q 245 210 430 50" fill="none" stroke="#f0883e" stroke-width="2.5"/>` +
  `<line x1="60" y1="40" x2="430" y2="50" stroke="#e6edf3" stroke-width="1.5" stroke-dasharray="6 5"/>` +
  `<circle cx="60" cy="40" r="7" fill="#9d8cff"/><circle cx="430" cy="50" r="7" fill="#e3b341"/>` +
  T(245, 14, 'straight line: what your code assumes', '#e6edf3', 'middle', 12) + T(245, 160, 'real path: bends towards the slower water', '#f0883e', 'middle', 12) +
  T(20, 205, 'slower water deeper down (a simple made-up profile)', '#8b949e', 'start', 12));

export const LESSONS: Lesson[][] = [
  // Step 1: put the ocean on screen
  [
    { title: 'Where everything sits', subject: 'Maths', screens: [
      ev('Draw before you solve', 'A detective pins a map to the wall and sticks every clue on it before guessing anything. Seeing where the clues sit often shows the answer, or shows why there cannot be one yet.'),
      recall('From Project 1', 'A place in 3D is three numbers, **(x, y, z)**, and you choose what one unit means. Here, as there, **1 unit = 1 metre** (Project 1, Nobody Is Flying It, step 1).'),
      word('Which way is up', 'In this project **z is up**. Put the sea surface at **z = 0**, so everything underwater has a negative z. The sea floor, 3 km down, is at **z = −3000**. (Ursina had y up; PyVista, which you use here, has z up.)'),
      svgPic('The scene, seen from the side', 'Four microphones on the floor, a submarine between surface and floor, and the path it will take.', SVG_SCENE),
      word('Hydrophone', 'A **hydrophone** is a microphone that works underwater. You will put four of them on the sea floor, spread out. Where they sit turns out to be the whole story of this project.'),
      board('How far apart are two hydrophones?', ['H1 at (−3000, −3000),  H3 at (0, 3000), both on the floor', 'across: 0 − (−3000) = 3,000 m', 'along: 3000 − (−3000) = 6,000 m', 'Pythagoras: √(3,000² + 6,000²) = √45,000,000', '= 6,708 m']),
      turnN('Two hydrophones on the floor at **(−3000, −3000)** and **(3000, −3000)** (x and y only; same depth). How far apart are they, in metres?', 6000, 1, 'Only x differs: 3000 − (−3000) = **6,000 m**.'),
    ] },
    { title: 'PyVista: a 3D window in a few lines', subject: 'Programming', screens: [
      ev('A model railway', 'You lay down a baseboard, put a few shapes on it, and look at it from any angle. PyVista does that on the screen: you add shapes to a window, and you can turn it with the mouse.'),
      word('The words', 'A **Plotter** is the window. A shape is a **mesh**: {{pv.Plane}} is a flat sheet, {{pv.Sphere}} a ball, {{pv.Line}} a line between two points. {{add_mesh}} puts a shape in the window, with a colour.'),
      code('In code: a floor and a ball', 'A generic example, not your ocean. {{i_size}} and {{j_size}} are the sheet\'s width in x and y.', "import pyvista as pv\n\np = pv.Plotter()\nfloor = pv.Plane(center=(0, 0, -10), i_size=40, j_size=40)\np.add_mesh(floor, color='grey')\nball = pv.Sphere(radius=2, center=(5, 0, -4))\np.add_mesh(ball, color='orange')\np.add_mesh(pv.Line((0, 0, -10), (5, 0, -4)), color='white')\np.show()"),
      word('Make small things visible', 'The ocean is kilometres wide; a hydrophone is tiny. Draw hydrophones as spheres of radius about 100 m, or you will never see them.'),
      turnN('Your sea floor is {{pv.Plane(center=(0, 0, -3000), i_size=10000, j_size=10000)}}. How far from the centre does it reach in x, in metres?', 5000, 0, 'The width is 10,000 m, centred on 0, so it reaches **5,000 m** each way.'),
    ] },
  ],
  // Step 2: write the checks for your own solver
  [
    { title: 'Two unknowns, two clues', subject: 'Maths', screens: [
      ev('Coffee and cake', 'Two receipts. "2 coffees and 1 cake: 7 pounds." "1 coffee and 1 cake: 4 pounds." Neither receipt alone tells you the price of a coffee. Together they do.'),
      word('The words', 'Each receipt is an **equation**. The prices you do not know are the **unknowns**, usually called x and y. Several equations that must all be true at once are a **system of equations**. Solving it means finding the x and y that fit every one.'),
      play('Each equation is a line', 'Every point on a line makes that equation true. The point that makes both true is where the lines cross.', 'n2p1_twolines'),
      word('When there is no single answer', 'Make the lines parallel and they never cross: no answer. Make them the same line and every point fits: no **single** answer. Either way, the clues did not carry enough information. Remember this; it comes back in step 6.'),
      turnN('Set equation 2 to **x + y = 4** (a = 1, b = 1, c = 4). Equation 1 is 2x + y = 7. Where do they cross? Give **x**.', 3, 0, 'They cross at (3, 1), so x = **3**. A coffee costs 3 pounds, a cake 1.'),
    ] },
    { title: 'Matrices and vectors', subject: 'Maths', screens: [
      ev('A table of numbers', 'A bus timetable is a grid: rows are stops, columns are times. The grid itself is the useful thing; you read along a row to answer a question.'),
      word('Vector', 'A **vector** here is just a list of numbers in order, like the unknowns **x = (x, y)** or the right-hand sides **b = (7, 23)**. You met vectors as arrows in Project 1; a list of numbers is the same thing written down.'),
      word('Matrix', 'A **matrix** is a grid of numbers in rows and columns. A system\'s matrix holds the numbers in front of the unknowns, one row per equation. 2x + y = 7 and 4x + 5y = 23 give the matrix with rows **(2, 1)** and **(4, 5)**.'),
      board('Matrix times vector: row times column', ['A has rows (2, 1) and (4, 5).   x = (2, 3)', 'row 1:  2 × 2 + 1 × 3 = 7', 'row 2:  4 × 2 + 5 × 3 = 23', 'so  A x = (7, 23)', 'that is exactly the left-hand sides of the two equations']),
      word('A x = b', 'So the whole system is three symbols: **A x = b**. A (the matrix) and b (the right-hand sides) are known; x is the unknown vector. Solving the system means finding the x that A turns into b.'),
      play('Play with it', 'Change the matrix and the vector. Check one entry of A x in your head before you look.', 'n2p1_matvec'),
      code('In NumPy', '{{@}} multiplies a matrix by a vector. {{np.linalg.solve}} goes the other way: given A and b, it finds x.', "import numpy as np\nA = np.array([[1.0, 2.0], [0.0, 3.0]])\nx = np.array([1.0, 1.0])\nprint(A @ x)                  # [3. 3.]\nprint(np.linalg.solve(A, A @ x))   # back to [1. 1.]"),
      turnN('A has rows **(1, 2)** and **(3, 4)**; x = **(5, 6)**. What is the **second** entry of A x?', 39, 0, 'Row 2 times x: 3 × 5 + 4 × 6 = 15 + 24 = **39**.'),
    ] },
    { title: 'Solving by elimination', subject: 'Maths', screens: [
      ev('Subtract one receipt from the other', '"2 coffees + 1 cake = 7" minus "1 coffee + 1 cake = 4" leaves "1 coffee = 3". The cake vanished, because both receipts had one.'),
      recall('From Project 1', 'You may do the same thing to both sides of an equation and it stays true, like a balance scale (Project 1, Go further: stall test). Subtracting one whole equation from another is the same idea.'),
      word('Row operation', 'Taking a multiple of one equation (one **row**) away from another is a **row operation**. Choose the multiple that makes one unknown vanish. That is **elimination**.'),
      board('Example', ['2x + y = 7', '4x + 5y = 23', 'row 2 − 2 × row 1:   (4 − 4)x + (5 − 2)y = 23 − 14', '3y = 9,  so  y = 3', 'put y = 3 back in row 1:  2x + 3 = 7,  so  x = 2']),
      word('Back substitution', 'The last line has one unknown, so you solve it. Then you put that answer **back** into the line above, which now has one unknown left. Working upwards like this is **back substitution**.'),
      turnN('Solve **x + y = 10** and **2x + 3y = 26** by elimination. What is **x**?', 4, 0, 'Row 2 − 2 × row 1: y = 26 − 20 = 6. Back into row 1: x = 10 − 6 = **4**. Your two row operations: "row 2 − 2 × row 1", then back substitution into row 1.'),
    ] },
    { title: 'Testing a solver on random systems', subject: 'Programming', screens: [
      recall('From Project 1', 'Tests compare your answer with one you already trust, using {{np.isclose}} because decimals round (Go further: stall test). A fixed **seed** makes random numbers repeat exactly (Go further: noisy world).'),
      word('Trusting a solver', 'One hand-made example can pass by luck. A hundred random systems, each checked against NumPy\'s own solver, cannot. {{np.allclose}} is {{np.isclose}} for whole arrays: every entry must be close.'),
      word('The identity matrix', '{{np.eye(n)}} is the n × n matrix with 1s down the **diagonal** (top left to bottom right) and 0s everywhere else. Multiplying by it changes nothing, so it is called the **identity**.'),
      word('Why add a big diagonal', 'The tests add {{n * np.eye(n)}} to each random matrix. That makes the diagonal numbers big, which keeps the system far from the "parallel lines" case. These are the gentle systems on purpose; the nasty ones arrive in step 6.'),
      code('In code', 'A generic check of NumPy against itself, to show the pieces.', "import numpy as np\nrng = np.random.default_rng(0)\nA = rng.normal(0.0, 1.0, (3, 3)) + 3 * np.eye(3)\nb = rng.normal(0.0, 1.0, 3)\nx = np.linalg.solve(A, b)\nassert np.allclose(A @ x, b)"),
      turnN('What is the **second** entry of {{(3 * np.eye(2)) @ np.array([1, 2])}}?', 6, 0, '3 × the identity just multiplies every entry by 3: (3, 6). The second is **6**.'),
    ] },
  ],
  // Step 3: write Gaussian elimination and LU
  [
    { title: 'Elimination for any size', subject: 'Maths', screens: [
      recall('From step 2', 'For two equations you took a multiple of row 1 from row 2 to clear an unknown, then worked back up. Bigger systems use exactly the same move, many times.'),
      play('Watch it on three equations', 'Slide through the moves. The numbers turn green as they become zero.', 'n2p1_elim'),
      word('Pivot and multiplier', 'The number on the diagonal you clear with is the **pivot**. To clear a number below it, divide that number by the pivot: that is the **multiplier**. Then do row − multiplier × pivot row, right-hand side included.'),
      board('The whole method, in words', ['for each column k, left to right:', '    for each row i below row k:', '        m = A[i, k] ÷ A[k, k]', '        row i = row i − m × row k   (and b[i] = b[i] − m × b[k])', 'then back substitution from the bottom row up']),
      board('Back substitution, as a rule', ['last row:  x3 = b3 ÷ U33', 'row above:  x2 = (b2 − U23 × x3) ÷ U22', 'top row:  x1 = (b1 − U12 × x2 − U13 × x3) ÷ U11', 'each line uses only answers you already have']),
      code('NumPy pieces you will need', 'A generic example: {{M[2, :]}} is the whole of row 2, so a row operation is one line. Rows count from 0.', "import numpy as np\nM = np.array([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]])\nM[2, :] -= 5 * M[0, :]     # row 2 minus 5 × row 0\nprint(list(range(1, 3)))  # [1, 2]: the rows below row 0"),
      turnN('Row 2 is **0  1  1 | 2** and row 3 is **0  3  5 | 8**. The pivot is the 1. What multiplier clears the 3?', 3, 0, '3 ÷ 1 = **3**. Row 3 − 3 × row 2 gives 0  0  2 | 2.'),
    ] },
    { title: 'Swapping rows: pivoting', subject: 'Maths', screens: [
      ev('Dividing by almost nothing', 'Share a pizza between 0.000001 people and each "person" gets a million pizzas. Dividing by a tiny number makes a giant one, and giants swamp everything else in the sum.'),
      word('The danger', 'The multiplier is a number divided by the pivot. A pivot of **zero** stops the method dead. A pivot that is merely **tiny** is worse: the method runs, and the computer\'s rounding quietly destroys the answer.'),
      play('See it happen', 'The same two equations, solved with and without a row swap.', 'n2p1_pivot'),
      word('Partial pivoting', 'Before clearing column k, look down that column from row k. Swap the row with the **biggest number, ignoring its sign**, up into the pivot place. Swapping rows is safe: it only changes the order you write the equations in.'),
      turnN('Before clearing column 1, its numbers in rows 1, 2, 3 are **0.001, −7, 3**. Which row number gets swapped to the top?', 2, 0, 'Ignoring signs the sizes are 0.001, 7 and 3. The biggest is 7, in row **2**.'),
    ] },
    { title: 'LU: keep the multipliers', subject: 'Maths', screens: [
      ev('Write the moves down', 'Solving a Rubik\'s cube once is hard. If you write down every move, solving the same scramble again is quick. Elimination is the same: the multipliers depend only on A, not on b.'),
      word('Triangular matrices', 'A matrix with only zeros above the diagonal is **lower triangular**, **L**. Only zeros below is **upper triangular**, **U**. Elimination turns A into a U. The multipliers, written below a diagonal of 1s, make an L.'),
      board('LU of the example from step 2', ['A has rows (2, 1) and (4, 5)', 'the one multiplier: 4 ÷ 2 = 2', 'L has rows (1, 0) and (2, 1)', 'U has rows (2, 1) and (0, 3)', 'check: L × U has rows (2, 1) and (2×2 + 1×0, 2×1 + 1×3) = (4, 5)  ✓']),
      word('P: the swaps', 'If you swapped rows, record it in a **permutation matrix P**: the identity with its rows swapped the same way. Then **P A = L U**. That is exactly what the test checks.'),
      board('Solving with L and U', ['P A x = P b   becomes   L U x = P b', 'first solve  L y = P b   from the top down', 'then solve   U x = y     from the bottom up', 'two easy triangle solves; no elimination needed again']),
      turnN('Find U for the matrix with rows **(2, 1)** and **(6, 8)**. What is the bottom-right number of U?', 5, 0, 'Multiplier 6 ÷ 2 = 3. Bottom-right: 8 − 3 × 1 = **5**.'),
    ] },
    { title: 'Do not scribble on the caller\'s arrays', subject: 'Programming', screens: [
      ev('Borrowed notes', 'A friend lends you their notes. You work through them with a pen, crossing things out. They get them back ruined. You should have made a photocopy.'),
      word('Two names, one array', 'In Python, {{b = a}} does **not** copy an array. It gives the same array a second name. Elimination changes the matrix as it goes, so if you work on the caller\'s array you wreck their data.'),
      code('In code', 'Copy first. {{astype(float)}} also matters: a whole-number array would store 2.5 as 2.', "import numpy as np\na = np.array([1, 2, 3])\nb = a            # same array\nc = a.astype(float).copy()   # a separate array of decimals\nb[0] = 9\nprint(a)   # [9 2 3]  a changed too\nprint(c)   # [1. 2. 3.]"),
      turnN('{{a = np.array([1, 2])}}, then {{b = a}}, then {{b[0] = 9}}. What is {{a[0]}}?', 9, 0, '**9**: a and b are the same array.'),
    ] },
  ],
  // Step 4: hear the submarine
  [
    { title: 'Sound takes time', subject: 'Physics', screens: [
      ev('Counting after lightning', 'You see lightning, then count until the thunder. Light arrives at once; sound takes about 3 seconds per kilometre in air. The count tells you how far away the storm is.'),
      word('Speed of sound in the sea', 'Sound travels about **343 m/s** in air but about **1,500 m/s** in seawater, more than four times faster. The time it takes to get from the source to a listener is its **time of flight**.'),
      recall('From Project 1', 'distance = speed × time, so **time = distance ÷ speed** (Project 1, step 3).'),
      board('Examples', ['3,000 m away:  3,000 ÷ 1,500 = 2 s', '750 m away:  750 ÷ 1,500 = 0.5 s', 'the other way round: a clock 1 ms (0.001 s) wrong', 'is a range wrong by 1,500 × 0.001 = 1.5 m']),
      turnN('Your clock is **4 ms** (0.004 s) out. How wrong is the range, in metres?', 6, 0, '1,500 × 0.004 = **6 m**.'),
    ] },
    { title: 'Distance in 3D', subject: 'Maths', screens: [
      recall('From Project 1', 'Two parts at right angles combine by Pythagoras: length = √(a² + b²) (Project 1, step 4).'),
      board('Add the third direction', ['in 3D there are three gaps: dx, dy and dz', 'distance = √(dx² + dy² + dz²)', 'sub at (800, −400, −2000), hydrophone at (0, 0, 0)', '√(800² + 400² + 2000²) = √4,800,000', '= 2,190.9 m']),
      play('The sound front', 'Every hydrophone hears the same sound, at a different time. Nearer hears first.', 'n2p1_soundfront'),
      recall('From Project 3', 'One NumPy line on whole arrays beats a Python loop (Project 3, Dodge the Debris, step 5).'),
      code('All the distances at once', 'A generic example: the distance from one point to many. {{axis=1}} means "one length per row".', "import numpy as np\npoints = np.array([[3.0, 4.0, 0.0], [0.0, 0.0, 2.0]])\np = np.array([0.0, 0.0, 0.0])\nprint(np.linalg.norm(points - p, axis=1))   # [5. 2.]"),
      turnN('The sub is **2,190.9 m** from the hydrophone at (0, 0, 0). How many seconds until it hears the sound?', 1.4606, 0.001, '2,190.9 ÷ 1,500 = **1.4606 s**.'),
    ] },
  ],
  // Step 5: invert it, with perfect data first
  [
    { title: 'Working backwards', subject: 'Science', screens: [
      ev('Footprints in sand', 'Given a person and a path, drawing their footprints is easy. Given only footprints, working out who walked there and where is the hard, interesting job.'),
      svgPic('Forward and inverse', 'Step 4 went left to right. Now you go right to left.', SVG_FWD),
      word('Inverse problem', 'Going from causes to what you measure is the **forward problem**. Going from measurements back to causes is an **inverse problem**. Medical scanners, earthquake locators and GPS all solve one.'),
      word('Trilateration', 'Each arrival time gives a distance, the **range**. The submarine sits somewhere on a sphere of that radius around the hydrophone. Finding the one point on all the spheres is **trilateration**.'),
      play('On a flat map', 'Drawn flat, each sphere is a circle. Where the circles meet is the submarine.', 'n2p1_trilat'),
      turnN('A hydrophone hears the sub **2 s** after it made the sound. How big is that sphere\'s radius, in metres?', 3000, 0, '1,500 × 2 = **3,000 m**.'),
    ] },
    { title: 'The subtraction trick', subject: 'Maths', screens: [
      word('A circle as an equation', 'A point (x, y) is on the circle of radius r around (a, b) when **(x − a)² + (y − b)² = r²**. That is Pythagoras again. The squares make it hard to solve directly.'),
      board('Two circles, on the map', ['A at (0, 0):        x² + y² = 5,000,000', 'B at (4000, 0):  (x − 4000)² + y² = 13,000,000', 'open B\'s bracket:  x² − 8000x + 16,000,000 + y² = 13,000,000', 'subtract A\'s line:  −8000x + 16,000,000 = 8,000,000', 'the squares are gone:  x = 1000']),
      word('Why it works', 'Every circle\'s equation has the same x² + y² in it. Subtract one from another and those cancel, leaving a straight-line equation. Straight-line equations are exactly what **A x = b** and your LU solve.'),
      board('The same, written for your code', ['choose hydrophone 0 as the reference', 'for each other hydrophone i, one row:', '2 (hᵢ − h₀) · s  =  |hᵢ|² − |h₀|² − rᵢ² + r₀²', 'hᵢ is where hydrophone i is, rᵢ = 1,500 × its time', '|hᵢ|² = x² + y² + z² of hydrophone i', 's = the unknown position'], 'The dot means "multiply matching entries and add", the same as one row times a vector.'),
      turnN('Hydrophone C is at **(0, 3000)** and its range squared is **2,000,000**. Subtract A\'s equation, x² + y² = 5,000,000, from C\'s. What is **y**?', 2000, 0, 'C: x² + y² − 6000y + 9,000,000 = 2,000,000. Subtract A: −6000y + 9,000,000 = −3,000,000, so 6000y = 12,000,000 and y = **2,000**.'),
    ] },
    { title: 'A flat array and the depth', subject: 'Maths', screens: [
      word('The catch', 'The test\'s hydrophones all have **z = 0**. When you subtract, z² cancels like x² and y², but the z terms cancel too: the z column of A is all zeros. Those equations cannot tell you the depth.'),
      recall('From step 2', 'A system that cannot pin down an unknown has no single answer, like parallel lines. Here the missing piece is the depth.'),
      board('Get x and y first, then depth', ['use two subtracted equations: a 2 × 2 system for x and y', 'solve it with your own LU', 'then one sphere gives the depth:', 'z² = r₀² − (x − x₀)² − (y − y₀)²']),
      word('Two mirror answers', 'A square root has two answers, + and −. A flat array cannot tell a sound from above from its mirror image below. Keep the one on the water side: in the test, below the hydrophones, so **z is negative**.'),
      turnN('You found x = 800, y = −400. Hydrophone (0, 0, 0) has range **2,190.89 m**. How far below the hydrophones is the submarine, in metres?', 2000, 1, 'z² = 2,190.89² − 800² − 400² = 4,800,000 − 640,000 − 160,000 = 4,000,000. √ = **2,000 m**, so z = −2000.'),
    ] },
  ],
  // Step 6: break it on purpose
  [
    { title: 'Unit vectors: direction only', subject: 'Maths', screens: [
      ev('A signpost', 'A signpost points the way to town. It does not tell you how far. Pure direction, no distance.'),
      word('Unit vector', 'Divide a vector by its own length and you get a vector of **length 1** pointing the same way. That is a **unit vector**: pure direction.'),
      board('Example', ['d = (3000, 0, 4000)', 'length = √(3000² + 0² + 4000²) = 5,000', 'unit vector = d ÷ 5,000 = (0.6, 0, 0.8)', 'check: √(0.36 + 0 + 0.64) = 1  ✓']),
      code('In code', 'Generic, one vector.', "import numpy as np\nd = np.array([6.0, 8.0, 0.0])\nu = d / np.linalg.norm(d)   # [0.6 0.8 0. ]"),
      turnN('What is the **first** entry of the unit vector of **(−1200, 0, 1600)**?', -0.6, 0.001, 'Length √(1,440,000 + 2,560,000) = 2,000. −1200 ÷ 2000 = **−0.6**.'),
    ] },
    { title: 'What each hydrophone can feel', subject: 'Physics', screens: [
      ev('Walking around a friend', 'Walk straight towards a friend and the distance shrinks by a metre every metre. Walk in a circle around them and the distance does not change at all. They cannot tell, by distance alone, that you moved.'),
      word('The geometry matrix', 'Build a matrix with one row per hydrophone: the **unit vector from the submarine to that hydrophone**. Each row says which way of moving changes that hydrophone\'s range. Moving across it, at right angles, changes nothing.'),
      play('Spread out or in a line', 'Slide the hydrophones into a straight line. The purple lines are the rows of the geometry matrix.', 'n2p1_layout'),
      word('The blind direction', 'With the four in a line along x and the submarine below, every direction lies in one upright sheet through the line. Moving sideways, across the sheet, is at right angles to all of them: no range changes. No hydrophone can feel it.'),
      turnN('Line along x, submarine straight below. The submarine moves **10 m in y**. To a first approximation, by how many metres does any range change?', 0, 0, '**0**. y is at right angles to every row of the geometry matrix, so no range changes and no clock can see it.'),
    ] },
    { title: 'The condition number', subject: 'Maths', screens: [
      ev('A long lever', 'Nudge one end of a long lever by a centimetre and the far end swings a metre. Some set-ups take a small wobble and make it a big one.'),
      word('Condition number', 'The **condition number** of a matrix says how much it can multiply an error in the data into an error in the answer. **1** is perfect. **1,000** means a small timing error can become a thousand times bigger. It depends only on the geometry, not your code.'),
      word('Singular', 'An **infinite** condition number means the matrix is **singular**: no single answer, like the parallel lines in step 2. A solver often does not notice. It divides by a tiny rounding leftover and hands you a huge wrong number with no warning.'),
      code('In code', 'Generic: two rows that are nearly the same.', "import numpy as np\nA = np.array([[1.0, 1.0], [1.0, 1.0001]])\nprint(np.linalg.cond(A))   # about 40,000"),
      turnN('Set the layout picture to **0%** (fully spread). What is the condition number? (Two decimals.)', 1.44, 0.01, 'About **1.44**: errors are barely magnified. At 100% it is infinite.'),
    ] },
  ],
  // Step 7: measure how bad it gets
  [
    { title: 'Many noisy trials', subject: 'Statistics', screens: [
      recall('From earlier projects', 'Noise is random error added on purpose, drawn from a bell curve of width σ, with a fixed seed (Project 1, Go further: noisy world). Running many noisy trials and summarising them is a Monte Carlo study (Project 2, Blood Over the Ridge, Go further: thousand flights).'),
      word('Timing noise', 'Real clocks are slightly off. Add a random error of σ = 1 ms to each arrival time, locate, and see how far the fix lands from the truth. Do it 500 times for each layout.'),
      play('Watch the fixes scatter', 'Each dot is one fix. Slide towards a line and watch the cloud stretch, and the scale grow.', 'n2p1_cloud'),
      recall('From Project 4', 'The **root mean square** error: square each miss, average, then square root (Project 4, Locust War, step 6). It is the typical size of a miss.'),
      code('In code', 'Generic: noise on a list of numbers, and an RMS.', "import numpy as np\nrng = np.random.default_rng(1)\ntimes = np.array([1.0, 2.0, 3.0])\nnoisy = times + rng.normal(0.0, 0.001, size=3)   # σ = 1 ms\nmisses = np.array([3.0, 4.0])\nrms = np.sqrt(np.mean(misses**2))   # 3.54"),
      turnN('Timing noise of **σ = 2 ms**. What is the range noise, in metres?', 3, 0, '1,500 × 0.002 = **3 m**.'),
    ] },
    { title: 'Reading a log-log plot', subject: 'Maths', screens: [
      recall('From Project 3', 'On **log-log** axes each tick is ten times the last, on both axes (Project 3, Dodge the Debris, Go further: step size, the step-size plot).'),
      word('Why it suits this', 'Condition numbers run from about 1 to thousands. On ordinary axes the small ones would be squashed into a corner. On log-log axes "ten times bigger" is always the same step, and a straight line means one quantity grows in step with the other.'),
      play('Error against condition number', 'Each dot is a layout, 500 noisy fixes each. Change the timing error.', 'n2p1_loglog'),
      board('What the dots say', ['condition 1.44  →  typical error 2.4 m', 'condition 19.6  →  18.9 m', 'condition 201  →  203 m', 'ten times the condition number, about ten times the error', 'rule of thumb: error ≈ condition number × range error']),
      code('In code', 'Generic: {{loglog}} is {{plot}} with both axes in tens.', "import matplotlib.pyplot as plt\nplt.loglog([1, 10, 100], [2, 20, 200], 'o')\nplt.xlabel('condition number'); plt.ylabel('error, m')\nplt.show()"),
      turnN('At condition number **20** your typical error is **19 m**. Roughly what do you expect at condition number **200**, in metres?', 190, 20, 'Ten times the condition number, about ten times the error: **190 m**. (The picture measured 203 m at 201.)'),
    ] },
  ],
  // Step 8: look inside the matrix with the SVD
  [
    { title: 'Circles into ellipses', subject: 'Maths', screens: [
      ev('Squashing a ball', 'Press a rubber ball between your hands. It stretches out one way and flattens the other. You can describe the squash by two numbers: how much it grew, and how much it shrank.'),
      play('What a matrix does to a circle', 'Every arrow of length 1 goes in; an ellipse comes out.', 'n2p1_svd2d'),
      word('Singular values', 'The ellipse\'s longest and shortest half-widths are the matrix\'s **singular values**, **σ1** and **σ2** (sigma). They are its stretch factors. A 3-column matrix has three.'),
      word('Singular vectors', 'The arrows on the circle that get those stretches are the **right singular vectors**. The one with the smallest stretch is the direction the matrix nearly flattens: for your hydrophones, the direction they cannot see.'),
      board('The condition number, explained', ['condition number = biggest stretch ÷ smallest stretch', 'σ1 = 2.781,  σ2 = 0.719  →  2.781 ÷ 0.719 = 3.87', 'smallest stretch near 0  →  condition number huge', 'smallest stretch exactly 0  →  singular']),
      turnN('Your spread layout has singular values **1.307, 1.214 and 0.905**. What is its condition number? (Two decimals.)', 1.44, 0.01, '1.307 ÷ 0.905 = **1.44**: the same number as step 6.'),
    ] },
    { title: 'The SVD in code', subject: 'Programming', screens: [
      word('The SVD', 'Any matrix can be split into three: turn, stretch, turn. Written **A = U Σ Vᵀ**. Σ holds the singular values; V holds the right singular vectors. This split is the **singular value decomposition**, the **SVD**.'),
      code('In NumPy', 'A generic matrix. The values come out biggest first, so the last row of Vt is the weakest direction.', "import numpy as np\nA = np.array([[1.0, 0.0], [0.0, 0.01], [0.0, 0.0]])\nU, S, Vt = np.linalg.svd(A)\nprint(S)        # [1.   0.01]\nprint(Vt[-1])   # [0. 1.]: the direction A barely sees\nprint(S[0] / S[-1])   # 100.0, the condition number"),
      pic('The weakest direction on your map', 'Nearly a straight line of hydrophones. The green arrow is the last row of Vt: the noisy fixes stretch exactly along it.', 'n2p1_cloud', { s: 95, w: 1 }),
      turnN('{{S}} comes out as **[2.0, 1.0, 0.004]**. What is the condition number?', 500, 0, '2.0 ÷ 0.004 = **500**.'),
    ] },
    { title: 'Transpose and the normal equations', subject: 'Maths', screens: [
      word('Transpose', 'The **transpose** of A, written **Aᵀ**, swaps rows and columns: row 1 becomes column 1. A 4 × 3 matrix becomes 3 × 4. In NumPy it is {{A.T}}.'),
      board('Example', ['A has rows (1, 2) and (3, 4) and (5, 6)', 'Aᵀ has rows (1, 3, 5) and (2, 4, 6)', 'AᵀA is 2 × 2: row of Aᵀ times column of A', 'top left: 1×1 + 3×3 + 5×5 = 35']),
      word('The normal equations', 'Multiply both sides of A x = b by Aᵀ: **AᵀA x = Aᵀb**. These are the **normal equations**. AᵀA is always square, so it looks like an easy way to solve. Go further: rescue uses them.'),
      word('The hidden cost', 'AᵀA applies the stretches twice, so its singular values are the **squares** of A\'s. So its condition number is **squared**: 1,000 becomes 1,000,000. That is why careful least squares uses the SVD, not AᵀA.'),
      turnN('A has condition number **300**. What is the condition number of **AᵀA**?', 90000, 0, '300² = **90,000**.'),
    ] },
  ],
  // Step 9: rescue the bad geometry
  [
    { title: 'More equations than unknowns', subject: 'Maths', screens: [
      ev('Three tape measures', 'Three people measure a table: 2.01 m, 1.98 m, 2.04 m. No single length matches all three. The sensible answer is a compromise that misses each a little: the average.'),
      word('The words', 'More equations than unknowns is **overdetermined**. With noisy data no x fits every equation. What is left over in each, b − A x, is the **residual**: how far that equation misses.'),
      play('Find the best compromise', 'Six points, two unknowns (slope and starting height). Make the total of the squares small.', 'n2p1_lsq'),
      word('Least squares', 'Choose the x that makes the **sum of the squared residuals** as small as possible. That is **least squares**. Squaring stops misses above and below cancelling, and punishes big misses most. With more hydrophones than unknowns, each extra one averages the noise down.'),
      code('In code', 'Generic. {{lstsq}} solves least squares through the SVD, safely.', "import numpy as np\nA = np.array([[1.0], [1.0], [1.0]])\nb = np.array([2.01, 1.98, 2.04])\nx = np.linalg.lstsq(A, b, rcond=None)[0]   # [2.01], the average"),
      turnN('Three equations for one unknown: **x = 9.8**, **x = 10.1**, **x = 10.4**. What is the least-squares x?', 10.1, 0.001, 'For one unknown, least squares is the average: (9.8 + 10.1 + 10.4) ÷ 3 = **10.1**.'),
    ] },
    { title: 'Regularisation: prefer a sensible answer', subject: 'Maths', screens: [
      ev('Vague directions', 'A friend says "the café is about 200 m north, I am not sure how far east". You assume it is on the main street unless something says otherwise. You fill the gap with a sensible guess.'),
      word('Tikhonov regularisation', 'Solve **(AᵀA + λI) x = Aᵀb** instead of AᵀA x = Aᵀb. The extra λI (lambda times the identity) gently pulls x towards zero. Along directions the data sees well it barely matters; along the blind direction it stops wild answers.'),
      board('One unknown, a weak equation', ['0.01 x = 0.3   (a tiny stretch: a weak direction)', 'plain:  x = 0.3 ÷ 0.01 = 30', 'with λ = 0.0003:  (0.01² + 0.0003) x = 0.01 × 0.3', '0.0004 x = 0.003,  so  x = 7.5', 'λ pulled the answer towards 0']),
      word('Zero must make sense', 'λ pulls towards zero, so zero must be a sensible guess. Solve for the **change** from a first guess, such as the middle of the array, rather than the raw position.'),
      play('The trade, in one picture', 'Sweep λ for a bad layout and a good one.', 'n2p1_lambda'),
      code('Sweeping λ', 'Generic: 30 values of λ, each ten times bigger every few steps.', "import numpy as np\nlams = np.logspace(-6, 1, 30)   # 1e-6 up to 10\nfor lam in lams:\n    M = A.T @ A + lam * np.eye(A.shape[1])"),
      turnN('Same equation, **0.01 x = 0.3**, with **λ = 0.0001**. What is x?', 15, 0, '(0.0001 + 0.0001) x = 0.003, so x = 0.003 ÷ 0.0002 = **15**.'),
    ] },
  ],
  // Step 10 (Go further: refraction): sound bends
  [
    { title: 'Sound bends', subject: 'Physics', screens: [
      ev('A straw in a glass', 'A straw in a glass of water looks broken at the surface. Light changes direction when its speed changes. Sound does the same.'),
      word('Refraction', 'Bending because the speed changes is **refraction**. Sound in the sea is slower in some layers than others, and it bends towards the slower water. So the real path is curved, a little longer than your straight line, and its average speed is not quite 1,500 m/s.'),
      svgPic('A bent path', 'Your code assumes the dashed line at 1,500 m/s.', SVG_RAY),
      board('The bias it causes', ['true range 3,000 m, true average speed 1,490 m/s', 'time = 3,000 ÷ 1,490 = 2.0134 s', 'your code: 2.0134 × 1,500 = 3,020.1 m', 'every fix is pushed about 20 m: not random, always the same way']),
      word('Bias', 'An error that always points the same way is a **bias**. More data does not average it out, unlike noise. Name it in your limits.'),
      turnN('True range **3,000 m**, true average speed **1,490 m/s**, your code assumes 1,500. How many metres too long is your range?', 20.1, 0.1, '3,000 ÷ 1,490 × 1,500 − 3,000 = **20.1 m**.'),
    ] },
    { title: 'Predict, then correct', subject: 'Control', screens: [
      ev('Following a friend in a crowd', 'You lose sight of a friend in a crowd. You guess where they are now from where they were and how fast they were walking. When you glimpse them, you correct your guess, but not all the way if the glimpse was blurry.'),
      word('Predict, then correct', 'Each second: **predict** where the submarine is from its last position and speed. Then **correct** part of the way towards the new fix: **guess = prediction + α × (fix − prediction)**. α between 0 and 1 says how much you trust the fix.'),
      play('Smoothing a track', 'Small α smooths the noise; too small and it lags on the bends.', 'n2p1_track'),
      word('Kalman filter', 'A **Kalman filter** is this idea done carefully: it keeps track of how unsure the prediction is and how noisy the fix is, and chooses α itself each step.'),
      board('One step', ['prediction 1,000 m, new fix 1,040 m, α = 0.3', 'fix − prediction = 40 m', 'guess = 1,000 + 0.3 × 40 = 1,012 m']),
      turnN('Prediction **2,000 m**, fix **2,050 m**, **α = 0.4**. What is the new guess, in metres?', 2020, 0, '2,000 + 0.4 × 50 = **2,020 m**.'),
    ] },
  ],
  // Step 11 (page 8): track the submarine, and write it up
  [
    { title: 'Reporting the bad moments', subject: 'Statistics', screens: [
      recall('From Project 2', 'The **95th percentile** is the value 95 out of 100 results come in under (Project 2, Blood Over the Ridge, Go further: thousand flights). {{np.percentile(errors, 95)}} computes it.'),
      word('Why not only the mean', 'A tracker can be 10 m off on average and still lose the submarine by a kilometre for a few seconds every time it passes the badly placed hydrophones. The mean hides that; the 95th percentile shows it.'),
      turnN('Your track has **200** fixes. How many of them are allowed to be worse than the 95th percentile?', 10, 0, '5% of 200 = **10** fixes.'),
    ] },
    { title: 'The practical conclusion', subject: 'Science', screens: [
      recall('From Project 1', 'A report states the question, the model and its assumptions, verification, validation, results with their uncertainty, and limits (Project 1, step 10).'),
      word('Your headline', 'Your headline is the track and its two numbers. Behind it stands one figure: position error against condition number. From it you can answer a real question: for the clock you have, how well must the hydrophones be laid out, or for the layout you have, how good must the clock be?'),
      board('Working it backwards', ['want: position error of 5 m', 'spread layout, condition number 1.44', 'range error allowed ≈ 5 ÷ 1.44 = 3.47 m', 'clock error allowed ≈ 3.47 ÷ 1,500 = 0.0023 s', 'about 2.3 ms']),
      word('Limits to state', 'Straight sound paths. A point source. Hydrophone positions known exactly. Timing errors on a bell curve by assumption. Each one could make the real error bigger than your figure says.'),
      turnN('Same goal, **5 m**, but a layout with condition number **10**. Roughly how good must the clock be, in milliseconds?', 0.333, 0.01, '5 ÷ 10 = 0.5 m of range error; 0.5 ÷ 1,500 = 0.000333 s = **0.333 ms**. A worse layout demands a far better clock.'),
    ] },
  ],
];
