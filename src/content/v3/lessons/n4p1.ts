/**
 * Lessons for project n4p1 (Beat the Wave): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md.
 * Every number is computed by the functions in src/lab/v3/lessons/n4p1.ts and checked in tests/lessons_n4p1.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

const P1 = 'Project 1, Nobody Is Flying It', P2 = 'Project 2, Blood Over the Ridge', P3 = 'Project 3, Dodge the Debris', P4 = 'Project 4, Locust War';
const P5 = 'Project 5, Find the Submarine', P7 = 'Project 7, Ambulance Rush', P8 = 'Project 8, Voyager', P10 = 'Project 10, Cholera', P11 = 'Project 11, The Drug Is Losing';
const BLUE = '#58a6ff', GREEN = '#3fb950', GREY = '#8b949e', GOLD = '#e3b341', BROWN = '#8b7a5a';

const SVG_BLOCKS = S(560, 230,
  R(10, 10, 260, 210, BLUE, 'rgba(88,166,255,.08)') + T(140, 34, 'Python', BLUE, 'middle', 15) +
  T(24, 66, 'def total(n):', '#e6edf3', 'start', 13) + T(24, 90, '&#160;&#160;&#160;&#160;s = 0', '#e6edf3', 'start', 13) + T(24, 114, '&#160;&#160;&#160;&#160;for i in range(1, n + 1):', '#e6edf3', 'start', 13) +
  T(24, 138, '&#160;&#160;&#160;&#160;&#160;&#160;&#160;&#160;s += i', '#e6edf3', 'start', 13) + T(24, 162, '&#160;&#160;&#160;&#160;return s', '#e6edf3', 'start', 13) + T(24, 204, 'blocks end when indent ends', GREY, 'start', 12) +
  R(290, 10, 260, 210, GREEN, 'rgba(63,185,80,.08)') + T(420, 34, 'Julia', GREEN, 'middle', 15) +
  T(304, 66, 'function total(n)', '#e6edf3', 'start', 13) + T(304, 90, '&#160;&#160;&#160;&#160;s = 0', '#e6edf3', 'start', 13) + T(304, 114, '&#160;&#160;&#160;&#160;for i in 1:n', '#e6edf3', 'start', 13) +
  T(304, 138, '&#160;&#160;&#160;&#160;&#160;&#160;&#160;&#160;s += i', '#e6edf3', 'start', 13) + T(304, 162, '&#160;&#160;&#160;&#160;end', GOLD, 'start', 13) + T(304, 186, '&#160;&#160;&#160;&#160;return s', '#e6edf3', 'start', 13) + T(304, 204, 'end', GOLD, 'start', 13));

const SVG_INDEX = S(560, 170,
  [10, 20, 30, 40].map((v, i) => R(100 + i * 95, 55, 85, 56, '#9d8cff', 'rgba(157,140,255,.12)') + T(142 + i * 95, 90, String(v), '#e6edf3', 'middle', 18) +
    T(142 + i * 95, 40, String(i), BLUE, 'middle', 15) + T(142 + i * 95, 136, String(i + 1), GREEN, 'middle', 15)).join('') +
  T(90, 40, 'Python a[ ]', BLUE, 'end', 13) + T(90, 136, 'Julia a[ ]', GREEN, 'end', 13) +
  T(280, 164, 'In Julia a[1] is 10 and a[end] is 40', GOLD, 'middle', 13));

const SVG_MASK = S(560, 220, DEFS + (() => {
  let s = ''; const land = (i: number, j: number) => i + (j % 2) * 0.4 >= 6.6;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) s += `<rect x="${30 + i * 46}" y="${20 + j * 40}" width="44" height="38" fill="${land(i, j) ? BROWN : 'rgba(88,166,255,.35)'}" stroke="#0b0f16"/>`;
  s += `<line x1="${30 + 7 * 46 - 1}" y1="60" x2="${30 + 7 * 46 - 1}" y2="98" stroke="#f85149" stroke-width="5"/>`;
  return s;
})() + T(470, 50, 'sea', BLUE, 'start', 13) + T(470, 74, 'land', GOLD, 'start', 13) + T(470, 98, 'wall:', '#f85149', 'start', 13) + T(470, 118, 'flux = 0', '#f85149', 'start', 13) +
  T(30, 205, 'Every face between a sea cell and a land cell is a wall.', GREY, 'start', 13));

const SVG_PIPE = S(560, 150, DEFS +
  R(10, 40, 150, 60, GREEN, 'rgba(63,185,80,.12)') + T(85, 66, 'Julia solver', '#e6edf3', 'middle', 13) + T(85, 86, 'shallow.jl', GREY, 'middle', 12) +
  R(205, 40, 150, 60, GOLD, 'rgba(227,179,65,.10)') + T(280, 66, 'files on disk', '#e6edf3', 'middle', 13) + T(280, 86, 'frame_0001.npy …', GREY, 'middle', 12) +
  R(400, 40, 150, 60, BLUE, 'rgba(88,166,255,.12)') + T(475, 66, 'Python viewer', '#e6edf3', 'middle', 13) + T(475, 86, 'view.py', GREY, 'middle', 12) +
  A(162, 70, 201, 70) + A(357, 70, 396, 70) + T(280, 135, 'one fast program writes, another draws', GREY, 'middle', 13));

export const LESSONS: Lesson[][] = [
  // Step 1: put the ocean on screen
  [
    { title: 'What a tsunami is', subject: 'Science', screens: [
      ev('A wave the full depth of the sea', 'Wind waves only stir the top few metres of the sea. An earthquake under the sea floor shoves the whole floor up, so the whole column of water above it, kilometres tall, is lifted too. That bump of sea spreads out as a tsunami.'),
      word('The words', 'A **tsunami** is a set of waves made by a sudden shove of the sea floor. The **wavelength** is the distance from one crest to the next. A tsunami\'s wavelength can be hundreds of kilometres, while the ocean is only about 4 km deep.'),
      word('Why the numbers matter', 'A wave much longer than the water is deep moves the whole column of water at once, from the surface to the floor. That is what makes one simple set of equations work for tsunamis. You will meet them in step 3.'),
      turnN('A tsunami with a wavelength of **300 km** crosses water **4 km** deep. How many times longer is the wave than the sea is deep?', 75, 0, '300 ÷ 4 = **75** times. Very long and very flat.'),
    ] },
    { title: 'A sea floor you can see', subject: 'Science', screens: [
      word('Bathymetry', '**Bathymetry** is a map of how deep the sea is: a 2D grid of numbers, one depth per cell, just like the height grid of Project 2. If you have no data yet, make one: a deep flat basin that rises up a **shelf** near the coast.'),
      play('True scale is a line', 'A 2,000 km basin, 4 km deep. Start at ×1, then stretch.', 'n4p1_scale'),
      recall(`From ${P2}, step 8`, 'Multiplying only the heights when drawing is **vertical exaggeration**. Say so on screen, and never feed the stretched heights into the physics.'),
      board('How thin is the ocean?', ['basin 2,000 km wide, 4 km deep', 'on a screen 1,000 pixels wide:', 'depth = 4 ÷ 2,000 × 1,000 = 2 pixels', 'stretch × 50:  100 pixels. Now you can see it.']),
      turnN('Basin **2,000 km** wide, **4 km** deep. You want the drawn depth to be **a tenth** of the width. What exaggeration do you need?', 50, 0, 'A tenth of 2,000 km is 200 km. 200 ÷ 4 = **50**. Print "depth × 50" on screen.'),
    ] },
    { title: 'PyVista: a surface from a grid', subject: 'Programming', screens: [
      recall(`From ${P5}, step 1`, 'In PyVista a **Plotter** is the window and {{add_mesh}} puts a shape in it, with a colour. You can turn the view with the mouse.'),
      word('A surface from three grids', '{{np.meshgrid(x, y)}} turns a row of x positions and a row of y positions into two 2D grids, X and Y, one value per point. Add a grid Z of heights and {{pv.StructuredGrid(X, Y, Z)}} makes a surface you can draw.'),
      code('In code: a hill, not your ocean', 'Heights are stretched × 5 and the label says so. {{scalars}} colours the surface by the real height.', "import numpy as np\nimport pyvista as pv\n\nx = np.linspace(0, 10_000, 101)      # metres\ny = np.linspace(0, 8_000, 81)\nX, Y = np.meshgrid(x, y)\nZ = 300 * np.exp(-((X - 5000)**2 + (Y - 4000)**2) / 2e6)\n\nhill = pv.StructuredGrid(X, Y, Z * 5)\np = pv.Plotter()\np.add_mesh(hill, scalars=Z.ravel(order='F'), cmap='terrain')\np.add_points(np.array([[2000.0, 1000.0, 0.0]]), color='red', point_size=12)\np.add_text('heights x 5', position='upper_left')\np.show()"),
      word('Towns and the quake', 'A town is a point at the coast; the quake is a point over deep water. Keep them in a dictionary by name, {{towns = {\'Harbour\': (1700e3, 1000e3)} }}, so step 7 can read the sea at exactly those places.'),
      turnN('{{np.linspace(0, 10_000, 101)}} makes 101 evenly spaced points from 0 to 10,000 m. How far apart are they, in metres?', 100, 0, '101 points make 100 gaps. 10,000 ÷ 100 = **100 m**.'),
    ] },
  ],
  // Step 2: set up Julia and write the checks
  [
    { title: 'Meet Julia', subject: 'Programming', screens: [
      ev('Why another language', 'A tsunami run updates about a million cells, thousands of times. Python is pleasant to write but slow at loops like that. **Julia** reads almost like Python, but turns each function into fast machine code the first time you call it.'),
      recall(`From ${P3}, step 5`, 'A plain Python loop over 20,000 objects was far slower than one NumPy line doing the same sum.'),
      board('How slow is slow?', ['1,000 × 1,000 cells = 1,000,000 cells', '× 10,000 time steps = 10,000,000,000 cell updates', 'Python loop, roughly 1 µs each: 10,000 s, about 2.8 hours', 'Julia loop, roughly 10 ns each: 100 s'], 'Rough speeds, but the gap is real. In Julia you may write plain loops and still be fast.'),
      word('Running it', 'Install Julia from julialang.org. Run a file with {{julia test/test_shallow.jl}}. Type {{julia}} alone for an interactive prompt, the **REPL**. Press {{]}} there to add a package, for example {{add Plots}}. The first run of anything is slow while Julia compiles; later runs are fast.'),
      turnN('**1,000,000** cells, **10,000** steps, about **1 µs** per cell update in a Python loop. How many hours is that?', 2.78, 0.05, '10¹⁰ × 10⁻⁶ s = 10,000 s. 10,000 ÷ 3,600 = **2.78 hours**.'),
    ] },
    { title: 'Blocks end with end', subject: 'Programming', screens: [
      svgPic('The same function twice', 'Left: Python. Right: Julia. Look for what closes each block.', SVG_BLOCKS),
      word('The differences', 'A function starts with {{function}} instead of {{def}}, and has no colon. Every block (function, for, if) closes with {{end}}; the indentation is only for people. A range includes both ends: {{1:4}} is 1, 2, 3, 4. Powers are {{x^2}}, not {{x**2}}.'),
      code('Two more habits', 'A one-line function, and underscores to make big numbers readable.', 'square(x) = x^2          # a whole function in one line\nsquare(3.0)              # 9.0\n\nfor k in 1:10_000        # 10_000 is just 10000\n    # ...\nend'),
      word('Named arguments', 'In {{function step_sw(h, hu, hv; dx, dt)}} everything after the **semicolon** is a keyword argument. You must name it when you call: {{step_sw(h, hu, hv, dx=1000.0, dt=1.0)}}. Forgetting the names is a common first error.'),
      turnN('Using the Julia {{total}} on the left, what does {{total(5)}} return?', 15, 0, '{{1:5}} includes the 5: 1 + 2 + 3 + 4 + 5 = **15**.'),
    ] },
    { title: 'Arrays from 1, and the dot', subject: 'Programming', screens: [
      recall(`From ${P2}, step 1`, 'NumPy arrays hold numbers in rows and columns; {{h[i, j]}} is the value in row i, column j.'),
      svgPic('Counting starts at 1', 'The same four numbers. Python calls the first one 0; Julia calls it 1.', SVG_INDEX),
      word('Making and reading arrays', '{{a[1]}} is the first element and {{a[end]}} the last. {{fill(100.0, 64, 64)}} is a 64 × 64 grid full of 100.0; {{zeros(64, 64)}} is full of 0.0. {{h[i, j]}} works as in NumPy.'),
      recall(`From ${P4}, step 4`, 'In NumPy, {{h - 100.0}} quietly works on every element at once. That is broadcasting.'),
      word('The dot', 'Julia only works element by element when you ask, with a **dot**: {{h .- 100.0}} takes 100 from every element, and {{abs.(x)}} applies abs to each one. Forget the dot and Julia stops with an error.'),
      board('Reading one line of your test', ['maximum(abs.(h .- 100.0)) < 1e-13', 'h .- 100.0   how far each cell is from 100 m', 'abs.( )      drop the sign', 'maximum( )   the worst cell', '< 1e-13      even the worst is tiny']),
      turnN('{{a = [3.0, -7.0, 2.0]}}. What is {{maximum(abs.(a .- 1.0))}}?', 8, 0, '{{a .- 1.0}} is [2, −8, 1]. {{abs.}} gives [2, 8, 1]. The maximum is **8**.'),
    ] },
    { title: 'Tests in Julia', subject: 'Programming', screens: [
      recall(`From ${P1}, step 7`, 'A test runs your code on a case where you already know the answer. Decimals are checked for being close, never for being exactly equal.'),
      code('A generic test file', 'Not your tests: a circle. Read it line by line, then compare with your own test code.', 'using Test\ninclude("../src/geometry.jl")      # run that file so its functions exist here\n\n@testset "circle area" begin\n    @test isapprox(circle_area(1.0), 3.1416, atol = 1e-4)\n    @test circle_area(0.0) == 0.0\nend'),
      word('The words', '{{using Test}} loads the testing tools. {{include}} runs another file. {{@testset}} groups checks under a name; {{@test}} is Python\'s assert. {{isapprox(a, b, atol = 0.01)}} is {{np.isclose}}.'),
      word('Red first', 'Your tests call {{step_sw}}, {{wave_speed}}, {{cfl_dt}} and {{dam_break_analytic}}, which do not exist yet. Julia stops with **UndefVarError**. That is the right start: each later step turns some red into green.'),
      turnN('Your CFL test is {{isapprox(cfl_dt(1000.0, 4000.0), 5.048, atol = 0.01)}}. What is the smallest value of {{cfl_dt}} that still passes?', 5.038, 0.0005, '5.048 − 0.01 = **5.038**. Anything from 5.038 to 5.058 passes.'),
    ] },
  ],
  // Step 3: write the still-lake case first
  [
    { title: 'Depending on place and time', subject: 'Maths', screens: [
      recall(`From ${P8}, step 2`, 'A differential equation such as dy/dt = f(t, y) is a rule for how one quantity changes with time. A solver steps it forward.'),
      ev('A gauge and a photograph', 'A tide gauge records the sea at one place, minute by minute. A photo from a plane shows the whole sea at one moment. The sea\'s height needs both: where, and when.'),
      play('Two inputs, one height', 'Move the time, then move the gauge.', 'n4p1_pde'),
      word('The words', 'The height η (eta) depends on place and time: η(x, t). **∂η/∂t** (say "partial") is how fast it changes in time at one fixed place. **∂η/∂x** is how steep it is along x at one fixed moment. An equation linking them is a **partial differential equation**, or **PDE**.'),
      recall(`From ${P3}, step 7`, 'A **finite difference** estimates a slope from two nearby values: (f(x + h) − f(x)) ÷ h.'),
      turnN('Two neighbouring cells, **1,000 m** apart, have depths **100.0 m** and **100.5 m**. What is the slope ∂h/∂x between them?', 0.0005, 0.00001, '(100.5 − 100.0) ÷ 1,000 = **0.0005**: half a millimetre of rise per metre.'),
    ] },
    { title: 'Cells, faces and flux', subject: 'Physics', screens: [
      recall(`From ${P10}, step 4`, 'A **conserved** quantity is only moved, never made or destroyed, so the total stays the same.'),
      ev('Tanks joined by pipes', 'A row of water tanks joined by pipes. Watch one tank: its water changes only by what flows in through its pipes minus what flows out. No difference, no change.'),
      play('Water moving between cells', 'Watch the arrows and the total at the top.', 'n4p1_cells'),
      word('Finite volume', 'Split the sea into **cells** and keep the water in each. The wall between two cells is a **face**. What crosses a face each second is the **flux**. A solver built this way is a **finite volume** solver.'),
      board('One cell, one step', ['new h = h − dt/dx × (flux at right face − flux at left face)', 'flux of water = h × u, in m²/s', 'each face flux is subtracted from one cell', 'and added to its neighbour', 'so the total cannot change']),
      word('A conservation law', 'An equation of the shape **∂(amount)/∂t + ∂(flux)/∂x = 0** is a **conservation law**: the amount in a place changes only because the flux in and the flux out differ.'),
      turnN('A cell **1,000 m** wide holds water **100 m** deep. For **2 s**, **50 m²/s** flows in at its left face and **30 m²/s** leaves at its right. What is its new depth, in metres?', 100.04, 0.001, '100 − 2/1,000 × (30 − 50) = 100 + 0.04 = **100.04 m**.'),
    ] },
    { title: 'The shallow-water equations', subject: 'Physics', screens: [
      ev('A heap of water spreads', 'Tip a bucket into a bath. The heap of water does not stay; it slumps and spreads, because deeper water pushes harder on its sides.'),
      word('What you track', 'In every cell: the depth **h**, and **hu**, depth × speed in x (and **hv** for y). Think of hu as "how much water is moving, and how fast"; its unit is m²/s. Track hu, not u, because hu is the conserved one.'),
      board('Water: the mass equation', ['∂h/∂t + ∂(hu)/∂x = 0', 'the depth changes only when the flow in and out differ', 'the flux of h is hu']),
      board('Motion: the momentum equation', ['∂(hu)/∂t + ∂(hu² + ½ g h²)/∂x = 0', 'hu²: moving water carries its motion with it', '½ g h²: the push from the water\'s weight', 'a deeper side pushes harder, so water flows towards the shallow side']),
      word('In 2D', 'Add the same along y: hv moves water in y, and every equation gets a y part as well. Your {{step_sw}} works through the x faces, then the y faces, and adds both changes.'),
      turnN('A still lake: h = **100 m** and u = 0. What is the momentum flux hu² + ½ g h² at a face? (g = 9.81)', 49050, 1, '0 + ½ × 9.81 × 100² = **49,050**. Every face has the same value, so nothing changes: still water stays still.'),
    ] },
    { title: 'The face flux and the still lake', subject: 'Maths', screens: [
      word('Two sides disagree', 'At a face, the cell on the left and the cell on the right have different h and hu, so they give different fluxes. The solver needs **one** number per face.'),
      word('How fast can news travel?', 'A ripple on water of depth h moves at **√(g h)**. Water flowing at u carries ripples with it, so the fastest any change can travel is **a = |u| + √(g h)**.'),
      board('The Rusanov face flux', ['flux = the average of the two sides\' fluxes', '      − ½ × a × (right value − left value)', 'a = the bigger of the two sides\' |u| + √(g h)', 'the second part smooths sharp jumps so they cannot wobble', 'in a still lake: both sides equal, the jump is 0']),
      word('Compute each face once', 'Work out each face flux **once**, then take it from one cell and give it to the other. If two cells each compute "their" copy slightly differently, water leaks. This is what the guide means by an antisymmetric flux.'),
      code('Faces in a loop: a generic example', 'Sand on a conveyor, not water. n cells have n + 1 faces; face i sits between cell i − 1 and cell i. The two end faces stay 0: walls.', 'function step_sand(q; dx, dt, speed)\n    n = length(q)\n    F = zeros(n + 1)                 # one flux per face\n    for i in 2:n\n        F[i] = speed * q[i - 1]      # sand carried in from the left cell\n    end\n    qnew = similar(q)\n    for i in 1:n\n        qnew[i] = q[i] - dt / dx * (F[i + 1] - F[i])\n    end\n    return qnew\nend'),
      word('Walls at the edges', 'For now, put a mirror cell outside each edge: same depth, opposite velocity. Then no water crosses the edge. Step 6 uses the same trick for land.'),
      recall(`From ${P1}, Go further: stall test`, 'Decimals are stored slightly rounded, about 1e-16 per sum. That is why 10,000 steps may leave 1e-13, but never more.'),
      turnN('A row of **64** cells, with a wall face at each end. How many faces?', 65, 0, 'One more than the cells: **65**.'),
    ] },
  ],
  // Step 4: validate against the dam break
  [
    { title: 'How fast a tsunami travels', subject: 'Physics', screens: [
      recall('From step 3', 'A ripple on water of depth h moves at √(g h).'),
      play('Deeper is faster', 'Read the speed at 4,000 m, then near the coast.', 'n4p1_speed'),
      board('At 4,000 m', ['√(9.81 × 4,000) = √39,240 = 198.09 m/s', '× 3.6 = 713 km/h: as fast as a jet airliner', 'at 10 m deep: √98.1 = 9.9 m/s: a sprinter']),
      code('A one-line function', 'Generic: the speed of something dropped from height h.', 'fall_speed(h) = sqrt(2 * 9.81 * h)\nfall_speed(5.0)        # 9.90...'),
      turnN('What is the wave speed in water **1,000 m** deep, in m/s?', 99.05, 0.02, '√(9.81 × 1,000) = √9,810 = **99.05 m/s**.'),
    ] },
    { title: 'The CFL condition', subject: 'Maths', screens: [
      ev('Passing a note along a row', 'In class a note can only pass to the next person each time the teacher looks away. If the gossip really moves three seats in that time, the note cannot keep up.'),
      play('How far in one step?', 'Make dt bigger until the arrow passes the next cell.', 'n4p1_courant'),
      word('The CFL condition', 'Each step your solver only lets a cell hear from its neighbours. So in one step a real wave must not travel further than one cell: **c × dt ≤ dx**, or **dt ≤ dx ÷ c**. This is the **CFL condition**, after Courant, Friedrichs and Lewy.'),
      word('The Courant number', '**c × dt ÷ dx** is the **Courant number**: how many cells a wave crosses in one step. Keep it below 1. In a 1D run use 0.9 × the limit, worked out from the fastest |u| + √(g h) anywhere in the grid. In 2D, where x and y are updated in the same step, about 0.45.'),
      board('Your test', ['dx = 1,000 m, depth 4,000 m', 'c = 198.09 m/s', 'dt limit = 1,000 ÷ 198.09 = 5.048 s']),
      turnN('dx = **2,000 m**, depth **1,000 m**. What is the dt limit, in seconds?', 20.19, 0.02, 'c = √(9.81 × 1,000) = 99.05 m/s. 2,000 ÷ 99.05 = **20.19 s**.'),
    ] },
    { title: 'The dam break: an exact answer', subject: 'Physics', screens: [
      ev('A dam bursts', 'A wall holds back 10 m of water, with dry ground beyond it. Take the wall away. Water rushes out with its front racing ahead, while the lake behind drops.'),
      play('Exact against solver', 'Move the time; watch the depth at the dashed line.', 'n4p1_ritter'),
      word('Why it matters', 'In 1892 August Ritter worked out the exact shape. Almost nothing else in this project has an exact answer, so this is the one place you can measure your solver\'s error directly.'),
      board('Ritter\'s numbers for h0 = 10 m', ['c0 = √(g h0) = √(9.81 × 10) = 9.9045 m/s', 'depth at the dam: 4/9 × h0 = 4.4444 m, at every moment', 'water speed at the dam: 2/3 × c0 = 6.6030 m/s', 'the front races ahead at 2 × c0 = 19.809 m/s', 'the lake starts dropping c0 × t behind the dam']),
      code('Returning three numbers', 'A Julia function can return several values, like Python, and you unpack them the same way.', 'function circle(r)\n    area = pi * r^2\n    edge = 2 * pi * r\n    return area, edge\nend\n\na, e = circle(2.0)'),
      turnN('A lake **2.5 m** deep. What depth stays at the dam, in metres?', 1.111, 0.001, '4/9 × 2.5 = **1.111 m**.'),
    ] },
    { title: 'Checking against the exact answer', subject: 'Programming', screens: [
      word('Dry cells', 'On dry ground h = 0, and u = hu ÷ h would divide by zero. The rule: if h is below a tiny number, say 1e-6 m, the cell is **dry**: set u to 0 and never divide.'),
      recall(`From ${P11}, step 2`, 'A **relative error** is the gap as a fraction of the right answer: |yours − exact| ÷ exact.'),
      board('Cells matter', ['the solver in the picture, depth at the dam after 10 s:', '200 cells: 6.8% off', '400 cells: 4.4% off', '1,600 cells: 1.6% off, inside 2%', 'a simple solver needs many cells near a sharp start']),
      word('The front', 'The water\'s edge is where simple solvers struggle. They smear sharp edges a little every step, called **numerical dissipation**, so the front lags. In the picture, 1,600 cells put it about 164 m out after 10 s instead of 198 m. Report that; do not tune it away.'),
      code('A plot in Julia', 'Generic. {{plot!}} with a ! adds to the plot already open.', 'using Plots\nx = range(-5, 5, length = 101)\nplot(x, sin.(x), label = "mine")\nplot!(x, cos.(x), label = "exact", linestyle = :dash)\nsavefig("figures/compare.png")'),
      turnN('Exact **4.4444 m**, yours **4.36 m**. What is the relative error, in percent?', 1.9, 0.02, '(4.4444 − 4.36) ÷ 4.4444 = 0.019 = **1.90%**. Inside 2%: it passes.'),
    ] },
  ],
  // Step 5: demonstrate the CFL limit
  [
    { title: 'Why too big a step explodes', subject: 'Maths', screens: [
      recall(`From ${P11}, step 5`, 'Past its limit, explicit Euler multiplies the error by a number bigger than 1 every step, so the error grows and grows.'),
      play('0.9 against your choice', 'Start at 1.1, then slide down to 1.0 and below.', 'n4p1_blowup'),
      board('Multiplying, not adding', ['each step multiplies the smallest wiggles by about the same number', 'below the limit: less than 1, so they fade', 'above it: say 1.2', 'after 10 steps: 1.2¹⁰ = 6.2 times', 'after 50 steps: 1.2⁵⁰ = 9,100 times']),
      word('A hard limit', 'This is why the CFL condition is not advice. At 1.1 × the limit, the wiggles grow by a fixed fraction every step until depths go negative and the numbers turn into **NaN**, "not a number". The divergence is sudden on an ordinary axis and a straight climb on a log axis.'),
      turnN('A wiggle **0.001 m** high is multiplied by **1.2** every step. How high is it after **50** steps, in metres?', 9.1, 0.05, '0.001 × 1.2⁵⁰ = 0.001 × 9,100 = **9.1 m**.'),
    ] },
    { title: 'Recording a history', subject: 'Programming', screens: [
      code('Growing a list', 'Generic. {{Float64[]}} is an empty list of decimals; {{push!}} is Python\'s append.', 'peaks = Float64[]\nx = 1.0\nfor k in 1:100\n    x = x * 1.05\n    push!(peaks, x)\nend\nplot(peaks, yscale = :log10, label = "growth")'),
      word('The ! in push!', 'A function name ending in **!** warns you that it changes what you pass in. {{push!(peaks, x)}} changes {{peaks}}. Julia does not enforce it; it is a habit everyone follows, so follow it in your own names.'),
      recall(`From ${P3}, Go further: step size`, 'On a log axis each step up is ten times the last. Growth by multiplying draws a straight line.'),
      word('Running a file as a program', 'Python uses {{if __name__ == "__main__":}}. Julia uses {{if abspath(PROGRAM_FILE) == @__FILE__}} ... {{end}}. Put the CFL demonstration inside it, so that {{include}} in your tests does not run it.'),
      turnN('A wiggle is multiplied by **1.2** every step. After how many steps has it grown at least **1,000** times?', 38, 0, '1.2³⁷ = 851, not yet. 1.2³⁸ = 1,021. **38** steps.'),
    ] },
  ],
  // Step 6: load real bathymetry and go 2D
  [
    { title: 'Water follows its surface, not the floor', subject: 'Physics', screens: [
      ev('A tilted bath', 'Tilt a bath a little with water in it. The bottom slopes, but the water\'s surface settles flat. Water moves only while its surface is tilted.'),
      word('Surface and floor', 'Let **z** be the height of the sea floor and **η = h + z** the height of the surface. Over a rising floor the depth h shrinks, so ½ g h² changes from cell to cell even in perfectly still water.'),
      play('Two pushes that cancel', 'Start flat, then tilt the surface.', 'n4p1_surface'),
      board('The extra term', ['from the depth:  − g h × ∂h/∂x', 'from the floor:  − g h × ∂z/∂x   (new in step 6)', 'together:  − g h × ∂(h + z)/∂x = − g h × ∂η/∂x', 'flat surface: no push, whatever the floor does']),
      word('The test', 'Run the still lake again over a bumpy floor with a flat surface. If it moves, the two pushes are not cancelling exactly in your code. A common fix is to compare surfaces, not depths, at each face; it is called **hydrostatic reconstruction**.'),
      turnN('Depth h = **100 m**, the floor rises **1 m every 100 m**, and the surface is flat. How big is the floor push, g × h × slope?', 9.81, 0.01, '9.81 × 100 × 0.01 = **9.81**. The push from the depth is 9.81 the other way, so the net push is 0.'),
    ] },
    { title: 'Loading a sea-floor grid', subject: 'Programming', screens: [
      recall(`From ${P2}, step 2`, 'Load a data file into a 2D array, then check it is sensible: the right size, the right units, no missing values.'),
      word('GEBCO', 'GEBCO publishes the world\'s sea floor as a grid of **elevations**: negative under the sea, positive on land, in metres. Download a tile as a **NetCDF** file (.nc). Depth = −elevation.'),
      code('Reading NetCDF in Julia', 'Generic file name. Add the package first: {{] add NCDatasets}}.', 'using NCDatasets\nds = NCDataset("data/some_tile.nc")\nelev = ds["elevation"][:, :]     # 2D, metres\nlon = ds["lon"][:]\nlat = ds["lat"][:]\nclose(ds)\n\nis_land = elev .>= 0             # true where dry'),
      board('Degrees are not metres', ['1° of latitude = 2π × 6,371 km ÷ 360 = 111.19 km', '1° of longitude = 111.19 km × cos(latitude)', 'a cell of 1/60° = 1.853 km north to south', 'mix degrees and metres and your arrivals come out hours wrong']),
      turnN('At latitude **60°**, how many km is one degree of longitude?', 55.6, 0.1, '111.19 × cos 60° = 111.19 × 0.5 = **55.6 km**.'),
    ] },
    { title: 'Land walls and the water budget', subject: 'Maths', screens: [
      svgPic('Land cells are walls', 'Sea and land on one grid. The red face is one wall.', SVG_MASK),
      word('Zero flux into land', 'A face between a sea cell and a land cell is a wall: its water flux is zero, and the flow bounces back, exactly like the mirror cells at the edges in step 3. A face between two land cells is skipped.'),
      board('The water budget', ['volume = sum of h × dx × dy over the sea cells', '200 × 200 cells of 2 km × 2 km, mean depth 3,000 m', '= 40,000 × 4,000,000 m² × 3,000 m = 4.8e14 m³', 'a change of 1e-10 of that is 48,000 m³']),
      code('In code, generically', 'Record the volume at the start, step, and compare as a fraction.', 'v0 = sum(depth) * dx * dy\n# ... run many steps ...\nv1 = sum(depth) * dx * dy\n@test abs(v1 - v0) / v0 < 1e-10'),
      turnN('A grid of **100 × 100** cells, each **1 km × 1 km**, mean depth **4,000 m**. What is the water volume in km³?', 40000, 0, '10,000 cells × 1 km² × 4 km = **40,000 km³**.'),
    ] },
  ],
  // Step 7: compute arrival times and compare with observations
  [
    { title: 'Starting the tsunami', subject: 'Physics', screens: [
      ev('A kick from below', 'A quake lifts part of the sea floor a few metres in under a minute. The water has no time to flow away, so the sea surface lifts by the same amount.'),
      word('Initial condition', 'So your run starts with a bump on the surface, shaped like the floor\'s uplift, and the water still. The values at t = 0 are the **initial condition**. A smooth bump: **A × exp(−r² ÷ 2σ²)**, where r is the distance from the epicentre.'),
      recall(`From ${P1}, Go further: learning`, 'This is the bell shape of the normal distribution. σ (sigma) sets its width.'),
      board('Height at r = σ', ['A = 2 m', 'exp(−σ² ÷ 2σ²) = exp(−0.5) = 0.607', 'height = 2 × 0.607 = 1.21 m']),
      turnN('A = **3 m**. How high is the bump at **r = 2σ**, in metres?', 0.406, 0.001, 'exp(−4σ² ÷ 2σ²) = exp(−2) = 0.135. 3 × 0.135 = **0.406 m**.'),
    ] },
    { title: 'When did it arrive?', subject: 'Programming', screens: [
      ev('A finish-line camera', 'A race camera records the moment a runner crosses the line. A tide gauge does the same for the sea: the wave arrives the first moment the water passes a mark.'),
      play('Pick the mark', 'Try 0.02 m, then 0.1 m, then 0.5 m.', 'n4p1_gauge'),
      word('The mark', 'Too low and ordinary sea noise "arrives" early. Too high and you miss a small wave or arrive late. Pick a mark a few times bigger than the noise, and write it down next to your results.'),
      code('findfirst', '{{v -> v > 0.05}} is a function without a name, like Python\'s {{lambda v: v > 0.05}}. {{findfirst}} gives the index of the first value where it is true, or {{nothing}}.', 'record = [0.01, -0.02, 0.03, 0.08, 0.20]\ni = findfirst(v -> v > 0.05, record)     # 4\nt = (i - 1) * dt                          # index 1 is t = 0'),
      turnN('Samples every **5 s**, the first at t = 0. {{findfirst}} returns **1441**. When did the wave arrive, in minutes?', 120, 0, '(1441 − 1) × 5 = 7,200 s = **120 minutes**. Index 1 is t = 0, so subtract 1 first.'),
    ] },
    { title: 'Checking against what really happened', subject: 'Science', screens: [
      recall(`From ${P1}, step 10`, '**Verification** asks whether the code does the maths right. **Validation** asks whether the maths matches the real world.'),
      board('A rough check first', ['1,700 km at 713 km/h', '= 2.38 hours = 143 minutes', 'real oceans are shallower in places, so slower']),
      word('Validating', 'Published tide-gauge records give real arrival times for past tsunamis. Compare yours with them, town by town, and report **yours − observed** in minutes. That table is the headline of this project.'),
      recall(`From ${P4}, step 6`, '**RMSE**: square each miss, average, take the square root. One number for the typical miss.'),
      word('From Julia to Python', 'Save the arrivals from Julia as a CSV: {{using DelimitedFiles}}, then {{writedlm("arrivals.csv", table, \',\')}}. In py/compare.py read it with {{np.loadtxt("arrivals.csv", delimiter=",")}}.'),
      turnN('Three towns: yours − observed = **+12**, **−6** and **+9** minutes. What is the RMSE, in minutes?', 9.33, 0.01, '√((144 + 36 + 81) ÷ 3) = √87 = **9.33 minutes**.'),
    ] },
  ],
  // Step 8: add shoaling and report run-up
  [
    { title: 'Shoaling: slower and taller', subject: 'Physics', screens: [
      ev('Traffic at roadworks', 'Cars on a motorway reach a slow stretch. Each one slows, the ones behind keep arriving, and the gaps close up. A wave does the same when the sea gets shallow.'),
      word('Shoaling and Green\'s law', 'The wave carries its energy forward. As it slows, that energy bunches into a shorter, taller wave: **shoaling**. On a gentle slope this gives **Green\'s law**: amplitude ∝ h^(−1/4).'),
      board('From 4,000 m into 100 m', ['depth ratio 4,000 ÷ 100 = 40', 'amplitude grows by 40^(1/4) = √(√40) = 2.51 times', 'speed falls by √40 = 6.3 times']),
      play('A simulated shelf', 'Start at 400 km, then try 10 km.', 'n4p1_shoal'),
      turnN('A wave **0.5 m** high in **4,000 m** of water. By Green\'s law, how high is it in **10 m** of water?', 2.24, 0.01, '0.5 × (4,000 ÷ 10)^(1/4) = 0.5 × 400^(1/4) = 0.5 × 4.47 = **2.24 m**.'),
    ] },
    { title: 'Measuring the exponent', subject: 'Maths', screens: [
      recall(`From ${P3}, Go further: timing study`, 'If y = c × xᵖ, then on log-log axes it is a straight line whose **slope is p**.'),
      recall(`From ${P5}, Go further: rescue`, '**Least squares** finds the line that misses all the points by the least in total.'),
      code('A slope fit in Julia', 'Generic x and y. The backslash {{\\}} solves a least-squares problem, like {{np.linalg.lstsq}}.', 'x = [1.0, 2.0, 4.0, 8.0]\ny = [3.0, 4.2, 6.0, 8.5]\nA = [ones(length(x)) log.(x)]    # two columns\ncoef = A \\ log.(y)\np = coef[2]                       # the slope'),
      word('Which points to use', 'Use only cells on the slope, before the wave reaches the coast and bounces back. Cells in the deep flat part all have the same depth and say nothing about the exponent.'),
      turnN('Amplitude **1.0 m** at **1,000 m** depth and **1.6 m** at **100 m**. What slope does that give?', -0.204, 0.003, 'log(1.6 ÷ 1.0) ÷ log(100 ÷ 1,000) = 0.470 ÷ (−2.303) = **−0.204**. Near −0.25, but not equal.'),
    ] },
    { title: 'Run-up, and where Green\'s law fails', subject: 'Physics', screens: [
      word('Run-up', '**Run-up** is the height above normal sea level that the water reaches on land. It is usually bigger than the wave just offshore, because the water keeps climbing the beach.'),
      word('What your model cannot do', 'Your cells are either sea or land: there is no **wetting and drying**, so water never climbs onto land. Report the biggest amplitude in the last sea cell, and call it what it is: the wave at the coast, not the run-up.'),
      word('Steep slopes', 'Green\'s law assumes the floor changes slowly compared with the wave\'s length. On a steep slope part of the wave reflects instead of growing. In the simulated shelf, a 10 km slope gives about −0.06 instead of −0.25.'),
      turnR('You measure −0.06 on a 10 km slope. Is your solver wrong?', 'Not necessarily. 10 km is steep for a wave about 100 km long, so much of it reflects and Green\'s law does not apply. Say which slope you measured, then check that a gentle slope gives close to **−0.25**.'),
    ] },
  ],
  // Step 9: build the 3D animated ocean
  [
    { title: 'Handing frames from Julia to Python', subject: 'Programming', screens: [
      svgPic('Two programs, one pipeline', 'Julia computes; Python draws. Files sit in between.', SVG_PIPE),
      word('Save every k-th step', 'The solver takes thousands of steps; a film needs a few hundred frames. Save the surface η every k steps, with numbered names: {{"frame_" * lpad(k, 4, \'0\') * ".npy"}} gives frame_0007.npy. In Julia {{*}} joins text.'),
      code('Writing and reading .npy', 'Julia writes NumPy\'s own format with the NPZ package; Python reads it with one line.', '# Julia\nusing NPZ\nnpzwrite("out/frame_0007.npy", eta)\n\n# Python\neta = np.load("out/frame_0007.npy")'),
      board('How big?', ['200 × 200 cells × 8 bytes = 320,000 bytes per frame', '500 frames = 160 MB', 'save Float32 instead: half that']),
      turnN('A **400 × 300** grid of 8-byte numbers. How many MB is one frame? (1 MB = 1,000,000 bytes)', 0.96, 0.001, '400 × 300 × 8 = 960,000 bytes = **0.96 MB**.'),
    ] },
    { title: 'An honest animation', subject: 'Science', screens: [
      recall('From step 1', 'Stretch only the heights, and print the factor on screen.'),
      word('Warping one surface', 'Make the surface once. For each frame, overwrite its heights with η × the exaggeration, then save the frame. Changing one mesh is far faster than building a new one 500 times.'),
      code('An animated bump, generically', 'Any 2D array works; here a bump slides across.', "p = pv.Plotter(off_screen=True)\nsurf = pv.StructuredGrid(X, Y, np.zeros_like(X))\np.add_mesh(surf, cmap='coolwarm', clim=[-1, 1])\np.open_movie('movie.mp4')\nfor k in range(200):\n    eta = np.exp(-((X - 50 * k)**2) / 1e5)\n    surf.points[:, 2] = eta.ravel(order='F') * 1000\n    p.add_text(f't = {k * 10} s   heights x 1000', name='clock')\n    p.write_frame()\np.close()"),
      word('Why the label matters', 'In deep water a real tsunami is often under a metre high and hundreds of kilometres long. Without the factor on screen, your film suggests a wall of water crossing the ocean.'),
      turnN('A wave **1 m** high in a **2,000 km** wide basin. What exaggeration makes it **1%** of the width on screen?', 20000, 0, '1% of 2,000 km = 20 km = 20,000 m. 20,000 ÷ 1 = **20,000**.'),
    ] },
    { title: 'The arrival-time map', subject: 'Science', screens: [
      ev('Rings on a pond', 'Drop a stone in a pond: each ring shows where the wave has reached at one moment. Photograph them all at once and you have a map of when the wave reached every spot.'),
      play('Lines of equal arrival', 'Move the quake. Watch the lines over the shelf.', 'n4p1_arrivals'),
      word('The words', 'For every cell, store the first time the surface passed your mark. Colour the map by that time, and draw lines joining equal times. Each line is a **wavefront**: where the wave was at that moment. Lines crowd where the water is shallow and the wave slow.'),
      recall(`From ${P7}, step 2`, 'The picture was made with **Dijkstra**: each cell is a node, and a step between neighbours costs distance ÷ √(g h). Your map comes from the solver instead; use the picture to check that yours looks similar.'),
      recall(`From ${P4}, step 7`, 'A **colour map** turns a number into a colour: squeeze it into 0 to 1 first, then look up the colour.'),
      turnN('Lines are drawn every **20 minutes**. A town is first reached after **2 hours**. How many lines lie between the quake and the town, counting the one through the town?', 6, 0, '120 ÷ 20 = **6**.'),
    ] },
  ],
  // Step 10: write it up
  [
    { title: 'What the model leaves out', subject: 'Science', screens: [
      word('Shallow means long', 'Your equations assume the wave is much longer than the sea is deep. A common rule is a wavelength at least **20 × the depth**. For shorter waves the shallow-water model is wrong.'),
      play('When the rule breaks', 'Set the depth to 4,000 m and shorten the wave.', 'n4p1_disp'),
      word('Dispersion', 'Short water waves travel slower than √(g h), and the shorter, the slower. So a group of waves spreads out as it travels: **dispersion**. Your model sends every wavelength at √(g h), so it has none.'),
      word('The other limits', '**No wetting and drying**: no flooding onto land. **A simplified source**: a smooth bump, not the real fault. **Coarse bathymetry**: the grid smooths the floor. In the README, say what each one might shift.'),
      turnN('A wave **20 km** long in water **4,000 m** deep. What is wavelength ÷ depth?', 5, 0, '20,000 ÷ 4,000 = **5**, far below 20. The model would send it at 198 m/s; the true speed is about 163 m/s.'),
    ] },
    { title: 'Grid size and the headline', subject: 'Science', screens: [
      recall(`From ${P1}, Go further: step size`, 'In a **first-order** method, halving the step halves the error. If halving barely changes the answer, the step is small enough.'),
      word('The grid moves arrivals', 'A coarse grid averages the sea floor: it fills trenches and flattens ridges, so the wave runs at the wrong speed in places. Next to every arrival time, write the dx that produced it.'),
      board('A grid check', ['dx = 4 km:  arrival 143 min', 'dx = 2 km:  arrival 139 min, a change of 4 min', 'first order: halving again changes it about 2 min more']),
      recall(`From ${P1}, step 10`, 'A report has six parts: question, model and assumptions, verification, validation, results with uncertainty, and limits.'),
      word('The headline', 'Lead with the table: town, your arrival, the observed arrival, the difference in minutes, and dx. Then the evidence you can trust the solver: still lake, Ritter within 2%, the CFL demonstration, volume to 1e-10, and the shoaling exponent.'),
      turnN('Arrivals: **150 min** at dx = 8 km, **144 min** at dx = 4 km. For a first-order method, roughly what would you expect at dx = 2 km?', 141, 0.5, 'Halving dx changed it by 6 min; the next halving should change it by about half that: 144 − 3 = **141 min**.'),
    ] },
  ],
];
