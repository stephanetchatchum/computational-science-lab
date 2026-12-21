/**
 * Lessons for project n4p3 (Clear the Air): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Every number here is checked in tests/lessons_n4p3.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, pic, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

void pic;

const P1 = 'Project 1, Nobody Is Flying It';
const P2 = 'Project 2, Blood Over the Ridge';
const P3 = 'Project 3, Dodge the Debris';
const P4 = 'Project 4, Locust War';
const P5 = 'Project 5, Find the Submarine';
const P6 = 'Project 6, Radiation Shield';
const P10 = 'Project 10, Cholera';
const P11 = 'Project 11, The Drug Is Losing';
const P12 = 'Project 12, Beat the Wave';

const SVG_COUGH = S(560, 190, DEFS +
  `<circle cx="70" cy="95" r="26" fill="none" stroke="#f0883e" stroke-width="2.5"/>` + T(70, 145, 'cough', '#f0883e', 'middle', 13) +
  `<circle cx="150" cy="150" r="9" fill="#58a6ff"/>` + `<circle cx="140" cy="170" r="7" fill="#58a6ff"/>` + T(175, 175, 'big drops: fall within a metre or two', '#58a6ff', 'start', 13) +
  [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${130 + i * 45}" cy="${70 - (i % 3) * 14}" r="2.5" fill="#e6edf3"/>`).join('') +
  T(175, 110, 'tiny drops (aerosol): float, ride the air', '#e6edf3', 'start', 13) + A(100, 85, 120, 75));

const SVG_COMPILE = S(560, 150, DEFS + R(20, 45, 140, 56) + T(90, 79, 'fluid.cpp', '#e6edf3', 'middle') + A(164, 73, 206, 73) +
  R(210, 45, 140, 56, '#e3b341', 'rgba(227,179,65,.12)') + T(280, 79, 'compiler', '#e3b341', 'middle') + A(354, 73, 396, 73) +
  R(400, 45, 140, 56, '#3fb950', 'rgba(63,185,80,.12)') + T(470, 79, 'program', '#3fb950', 'middle') +
  T(280, 130, 'translate the whole file first, then run it fast', '#8b949e', 'middle', 13));

const SVG_STAGGER = S(560, 220, DEFS + `<rect x="200" y="40" width="160" height="140" fill="rgba(157,140,255,.10)" stroke="#9d8cff" stroke-width="2"/>` +
  T(280, 116, 'p', '#e6edf3', 'middle', 18) + T(280, 136, 'pressure: middle', '#8b949e', 'middle', 12) +
  A(176, 110, 224, 110, '#58a6ff') + A(336, 110, 384, 110, '#58a6ff') + T(170, 98, 'u left', '#58a6ff', 'end', 13) + T(390, 98, 'u right', '#58a6ff', 'start', 13) +
  `<line x1="280" y1="200" x2="280" y2="168" stroke="#3fb950" stroke-width="2.5"/><line x1="280" y1="52" x2="280" y2="20" stroke="#3fb950" stroke-width="2.5"/>` +
  T(292, 196, 'v bottom', '#3fb950', 'start', 13) + T(292, 30, 'v top', '#3fb950', 'start', 13) +
  T(20, 214, 'speeds live on the faces, pressure in the middle', '#8b949e', 'start', 13));

const SVG_ORDER = S(560, 150, DEFS + ['add forces', 'advect', 'diffuse', 'project'].map((t, i) => R(10 + i * 138, 40, 118, 48, i === 3 ? '#3fb950' : '#9d8cff', i === 3 ? 'rgba(63,185,80,.12)' : 'rgba(157,140,255,.12)') + T(69 + i * 138, 70, t, '#e6edf3', 'middle', 14)).join('') +
  A(130, 64, 146, 64) + A(268, 64, 284, 64) + A(406, 64, 422, 64) +
  `<path d="M480 92 L480 125 L69 125 L69 94" fill="none" stroke="#f0883e" stroke-width="2.5" marker-end="url(#ah)"/>` + T(275, 145, 'one time step; then repeat', '#8b949e', 'middle', 13));

const SVG_CELLS = S(560, 200, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [0, 1, 2, 3, 4].map(j => {
  const wall = i === 0 || i === 9 || j === 0 || j === 4, inlet = i === 0 && j === 3, outlet = i === 9 && (j === 1 || j === 2), person = (i === 3 || i === 6) && (j === 1 || j === 2);
  const col = inlet ? '#58a6ff' : outlet ? '#3fb950' : person ? '#f0883e' : wall ? '#8b949e' : 'rgba(157,140,255,.18)';
  return `<rect x="${30 + i * 34}" y="${20 + (4 - j) * 30}" width="32" height="28" fill="${col}" opacity="${wall && !inlet && !outlet ? 0.6 : 0.9}"/>`;
}).join('')).join('') +
  T(375, 40, 'blue: inlet (window)', '#58a6ff', 'start', 13) + T(375, 70, 'green: outlet (door)', '#3fb950', 'start', 13) + T(375, 100, 'orange: person, solid', '#f0883e', 'start', 13) +
  T(375, 130, 'grey: wall', '#8b949e', 'start', 13) + T(375, 160, 'purple: air', '#9d8cff', 'start', 13));

export const LESSONS: Lesson[][] = [
  // Step 1: put the waiting room on screen
  [
    { title: 'Why the air in a room matters', subject: 'Science', screens: [
      ev('Toast in the kitchen', 'Burn some toast and five minutes later you can smell it upstairs. Nobody carried the smell; the air did. Open a window and it clears faster.'),
      svgPic('A cough, up close', 'A cough throws out drops of every size. The big ones fall to the floor near the cougher. The tiny ones are so light they float for minutes or hours and go wherever the air goes.', SVG_COUGH),
      word('The word', 'Those tiny floating drops are an **aerosol**. Some carry viruses. In a waiting room, who breathes them in depends on how the air moves: where the windows and the door are, and how warm the people are.'),
      word('What you will build', 'A program that works out how the air moves in the room, carries the aerosol with it, and turns what each person breathes into a chance of infection. Then you change the windows and see which change helps most.'),
      turnR('Why does a big drop matter less than an aerosol for someone across the room?', 'A big drop falls to the floor within a metre or two. An aerosol floats and rides the air, so it can reach someone **across the room**.'),
    ] },
    { title: 'A room made of boxes', subject: 'Programming', screens: [
      recall(`From ${P6}, step 1`, '**PyVista** draws 3D meshes in a window you can turn. Add meshes to a {{Plotter}}, then call {{show()}}. {{opacity}} below 1 makes a mesh see-through.'),
      ev('A shoebox doll\'s house', 'A doll\'s house can be made from shoeboxes: one big box for the room, small boxes for chairs and people. Nobody mistakes it for a real house, but you can see where everything is.'),
      word('A box by its edges', 'A box with flat sides is fixed by six numbers, its **bounds**: (x_min, x_max, y_min, y_max, z_min, z_max). Here z is **up**, as in most science code, and 1 unit = 1 metre.'),
      play('The room from above', 'This is the room you will build: 8 m by 6 m, two windows on one wall, a door on another, four people. Choose who coughs.', 'n4p3_room'),
      code('In code', 'A generic example: a shelf and one book on it. Draw the room the same way: walls see-through, people solid.', "import pyvista as pv\n\npl = pv.Plotter()\nshelf = pv.Box(bounds=(0, 2, 0, 0.3, 1.0, 1.05))\nbook = pv.Box(bounds=(0.5, 0.55, 0, 0.25, 1.05, 1.3))\npl.add_mesh(shelf, color='white', opacity=0.3)\npl.add_mesh(book, color='orange')\npl.show()"),
      turnN('The room is **8 m** long, **6 m** wide and **3 m** high. What is its volume in m³? (You will use it in step 5.)', 144, 0, '8 × 6 × 3 = **144 m³**.'),
    ] },
  ],
  // Step 2: write the divergence check first
  [
    { title: 'A velocity field', subject: 'Physics', screens: [
      recall(`From ${P4}, step 5`, 'A **vector field** gives an arrow at every place, like wind on a weather map. Each arrow has parts, here **u** (along x) and **v** (along y).'),
      play('Air in a room', 'Four patterns. Move the probe and read u, v and the speed.', 'n4p3_field'),
      word('The words', 'The air\'s velocity at every point is the **velocity field**. Your solver stores it on a grid: one u and one v (and in 3D a **w**, up) for every cell.'),
      recall(`From ${P1}, step 4`, 'Speed from the parts is Pythagoras: **speed = √(u² + v²)**.'),
      turnN('At one point **u = 0.3 m/s** and **v = 0.4 m/s**. What is the air speed there, in m/s?', 0.5, 0.001, '√(0.09 + 0.16) = √0.25 = **0.5 m/s**.'),
    ] },
    { title: 'Divergence: is air piling up?', subject: 'Maths', screens: [
      ev('A corridor of people', 'People walk through a corridor. If more walk in at one end than walk out at the other, the corridor gets more and more crowded. If the numbers match, it stays the same.'),
      play('One cell', 'Set the speed through each face. When as much leaves as arrives, the cell balances.', 'n4p3_divcell'),
      word('The word', '**Divergence** is how much more flows **out** of a cell than **in**, per second. Positive: the cell is emptying. Negative: air is piling up. In a grid cell of size dx: **(u_right − u_left + v_top − v_bottom) ÷ dx**.'),
      recall(`From ${P3}, step 7`, 'A slope from two points: the change divided by the gap. Divergence is two of these added: how u changes across x, plus how v changes across y.'),
      word('Incompressible', 'At room speeds, air cannot be squeezed into less space, nor stretched. So no cell can fill up or empty: the divergence must be **zero everywhere**. A flow like that is **incompressible**.'),
      board('Worked example, dx = 0.1 m', ['u_left = 0.2,  u_right = 0.5  →  0.3 more leaves sideways', 'v_bottom = 0.1,  v_top = 0.1  →  balanced up-down', 'divergence = (0.3 + 0) ÷ 0.1 = 3 per second', 'not zero: this cell is emptying, so this field is wrong']),
      word('Your test', 'After your solver\'s clean-up step (step 3), every cell\'s divergence must be below **1e-6**, which means 0.000001. Exactly zero is impossible with rounded decimals; 1e-6 is "zero for all practical purposes".'),
      turnN('u_left = **0.6**, u_right = **0.2**, v_bottom = **0**, v_top = **0.1**, dx = **0.1 m**. What is the divergence, per second?', -3, 0.001, '(0.2 − 0.6 + 0.1 − 0) ÷ 0.1 = −0.3 ÷ 0.1 = **−3** per second: air is piling up.'),
    ] },
    { title: 'C++ for someone who knows Python', subject: 'Programming', screens: [
      ev('Translating a book', 'An interpreter at a meeting translates each sentence as it is spoken. A translator of a book translates the whole thing first; then anyone can read it quickly. Python is the interpreter. C++ is the book translator.', SVG_COMPILE),
      word('The words', 'A **compiler** turns your whole .cpp file into a **program** before anything runs. That takes a moment, but the program then runs many times faster than Python, which matters when a room has 144,000 cells.'),
      recall(`From ${P12}, step 2`, 'Julia also turned your code into fast machine code, and also cared about types. C++ is stricter: you must write every type yourself.'),
      code('Python next to C++', 'Every variable has a declared type: {{int}} for whole numbers, {{double}} for decimals. Lines end with {{;}}. Blocks use {} braces, not indentation. Indices start at 0, as in Python.', '// Python:  total = 0.0\n//          for i in range(10): total += i * 0.5\ndouble total = 0.0;\nfor (int i = 0; i < 10; i++) {\n    total += i * 0.5;\n}'),
      word('make, and failing first', 'A **Makefile** lists the commands that compile your files. {{make test}} compiles the tests and runs them. Write the divergence test first: it fails to **link** (the compiler cannot find a {{project}} function, because you have not written it). That failure is your starting point.'),
      recall(`From ${P1}, step 7`, 'A test runs code on a case where you know the answer and fails loudly if it is wrong. Here: "after projection, every |divergence| < 1e-6".'),
      turnR('You run {{make test}} and get "undefined reference to project". Is something broken?', 'No. The test calls {{project}}, which **does not exist yet**. The link failure is the expected starting point; it goes away when you write the function in step 3.'),
    ] },
    { title: 'A grid in one long row', subject: 'Programming', screens: [
      ev('Seats in a cinema', 'Cinema seats are in rows, but the ticket system can number them 0, 1, 2... along row 0, then carry on along row 1. Seat number = column + (seats per row × row).'),
      play('Grid and memory', 'Pick a cell. See where it sits in the single line C++ stores.', 'n4p3_flat'),
      word('The rule', 'C++ keeps a grid as one flat line of numbers. In 2D: **index = i + nx × j**. In 3D add the layers: **index = i + nx × (j + ny × k)**. Write this once, as a small function {{idx(i, j, k)}}, and use it everywhere.'),
      code('In code', 'A generic example: a 4 × 3 grid of zeros, and setting one cell. {{std::vector}} is C++\'s growable array; it frees its own memory.', '#include <vector>\nint nx = 4, ny = 3;\nstd::vector<double> f(nx * ny, 0.0);\nauto idx = [&](int i, int j) { return i + nx * j; };\nf[idx(2, 1)] = 5.0;   // column 2, row 1 -> box 6'),
      turnN('A 3D grid has **nx = 10**, **ny = 8**. What is the flat index of cell **i = 3, j = 2, k = 1**?', 103, 0, '3 + 10 × (2 + 8 × 1) = 3 + 10 × 10 = **103**.'),
    ] },
  ],
  // Step 3: write Stable Fluids in 2D first
  [
    { title: 'Advection: looking back along the flow', subject: 'Physics', screens: [
      recall(`From ${P4}, step 5`, 'Being carried along by a flow is **advection**. There you moved each locust forward with the wind.'),
      ev('Where did this water come from?', 'Stand on a bridge over a river. The water under you now was, two seconds ago, a little upstream. To know what is under you now, look back upstream.'),
      word('Semi-Lagrangian', 'On a grid you do not push values forward. For each cell, trace **backwards**: the air here now was at **x − u × dt** one step ago. Read the old value there. This is **semi-Lagrangian advection**.'),
      recall(`From ${P2}, step 1`, 'The traced point is usually between grid points, so read it by **interpolation**: in 1D a straight-line blend, in 2D bilinear: across, then up.'),
      play('Watch it', 'A puff drifting right. Make dt big.', 'n4p3_backtrace'),
      word('Why it is called stable', 'You always read a value that already exists, between old values, so nothing can grow out of control. It works even when the flow moves more than one cell per step. Bigger steps cost accuracy (the puff smears out) but never blow up. In ' + P12 + ' you met the CFL limit: this method has none.'),
      board('Worked example, in 1D', ['cell at x = 2.0 m, u = 0.5 m/s, dt = 0.4 s', 'look back to x = 2.0 − 0.5 × 0.4 = 1.8 m', 'old values: 10 at x = 1.5, 20 at x = 2.0', '1.8 is 0.3 of the 0.5 m gap:  0.3 ÷ 0.5 = 0.6 of the way', 'new value = 10 + 0.6 × (20 − 10) = 16']),
      turnN('Same old values (**10** at x = 1.5, **20** at x = 2.0). Now **u = 0.25 m/s**, dt = **0.4 s**, cell at x = 2.0. What is the new value?', 18, 0.001, 'Look back to 2.0 − 0.25 × 0.4 = 1.9 m, which is 0.4 ÷ 0.5 = 0.8 of the way. 10 + 0.8 × 10 = **18**.'),
    ] },
    { title: 'Diffusion: spreading out, solved by sweeps', subject: 'Maths', screens: [
      ev('Ink in still water', 'Drop ink into a glass of still water. With no current at all, it still slowly spreads: the dark spot fades and grows.'),
      word('The words', 'That spreading is **diffusion**. For velocity it is **viscosity**: fast air drags its slow neighbours along. Its size is **ν** (nu), in m²/s. Each step a cell moves towards the average of its neighbours, by **a = ν × dt ÷ dx²**.'),
      recall(`From ${P11}, steps 5 and 6`, 'Explicit steps blow up past a limit (stiffness). **Backward Euler** uses the value where you land instead, and stays stable for any step.'),
      play('Explicit against implicit', 'Push a past 0.5 and watch.', 'n4p3_diffuse'),
      board('The implicit step in 2D, one cell', ['new = old + a × (sum of 4 new neighbours − 4 × new)', 'move the new terms to one side:', 'new × (1 + 4a) = old + a × (sum of 4 new neighbours)', 'new = (old + a × sum) ÷ (1 + 4a)', 'the neighbours are unknown too, so guess, update every cell, repeat']),
      word('Jacobi iteration', 'Updating every cell from the last guess of its neighbours, then repeating, is **Jacobi iteration**. Each repeat is a **sweep**. Twenty sweeps is usually plenty for diffusion. You will use the same trick for pressure next.'),
      turnN('a = **1**, old value **10**, the current guess of the four neighbours adds up to **8**. What is the new value after one Jacobi sweep?', 3.6, 0.001, '(10 + 1 × 8) ÷ (1 + 4) = 18 ÷ 5 = **3.6**.'),
    ] },
    { title: 'Pressure: the push that stops the squeeze', subject: 'Physics', screens: [
      ev('A crowd at a door', 'When too many people push into one spot, they push back on each other and spill out sideways. Nobody plans it; the crowding itself pushes them apart.'),
      word('The word', 'Air does the same. Where it would pile up, **pressure** rises and pushes it away; where it would empty, pressure falls and pulls air in. Air is pushed from **high pressure towards low**.'),
      svgPic('Where things are stored', 'Put the speeds on the cell faces and the pressure in the middle. This **staggered grid** makes the divergence a plain in-minus-out count, and lets the test reach 1e-6.', SVG_STAGGER),
      play('Projection', 'Add sweeps and watch the pressure build and the outward part vanish.', 'n4p3_project'),
      word('Projection', 'Advection and forces leave the field with some divergence. **Projection** fixes it: find the pressure p that would undo it, then subtract its push from every face: **u = u − (p_right − p_left)**. What is left has zero divergence. (The time step and the air\'s density are folded into p.)'),
      turnR('After projection your divergence test still fails in the cells next to the walls only. Where do you look?', 'At the **boundary**: the wall faces must keep zero velocity (never corrected by pressure), and the pressure update must only use neighbours that are not walls.'),
    ] },
    { title: 'The Poisson equation and how many sweeps', subject: 'Maths', screens: [
      word('The equation', 'Asking "which p makes the divergence zero?" gives one equation per cell: **(sum of neighbouring p − 4 × p) ÷ dx² = divergence**. This is the **Poisson equation**.'),
      recall(`From ${P5}, step 2`, 'Many equations, many unknowns: that is **Ax = b**. Here there is one unknown per cell, 144,000 in your room. Elimination would take far too long, so you iterate.'),
      board('Jacobi again: solve for the middle p', ['sum − 4p = dx² × div', 'p = (sum − dx² × div) ÷ 4', 'neighbours 1, 2, 3, 4  →  sum = 10', 'dx = 0.1, div = 20  →  dx² × div = 0.2', 'p = (10 − 0.2) ÷ 4 = 2.45']),
      play('How many sweeps?', 'The leftover divergence after each sweep, on three grids.', 'n4p3_jacobi'),
      word('Measure, do not guess', 'Twenty sweeps looks fine on screen but leaves real divergence. On a 32 × 32 grid this field needs about 1,000 sweeps to pass 1e-6, and many real fields never get there with plain Jacobi: a checkerboard pattern can bounce back and forth for ever. Updating cells in place as you go (Gauss-Seidel) fixes that, and over-relaxing makes it about ten times faster. Loop until the measured divergence is below your limit, with a maximum count so it cannot run forever.'),
      svgPic('The whole step', 'Stable Fluids is these four parts, every time step.', SVG_ORDER),
      play('All together', 'The 2D room. Switch projection off.', 'n4p3_smoke'),
      turnN('In 3D a cell has **6** neighbours. Their p add up to **12**, dx = **0.1**, div = **30**. What is the new p? Use p = (sum − dx² × div) ÷ 6.', 1.95, 0.001, '(12 − 0.01 × 30) ÷ 6 = 11.7 ÷ 6 = **1.95**.'),
    ] },
  ],
  // Step 4: validate against two exact cases
  [
    { title: 'Smooth or chaotic: the Reynolds number', subject: 'Physics', screens: [
      ev('Smoke from a candle', 'Smoke from a snuffed candle rises in a smooth thread, then suddenly breaks into curls and swirls. Same smoke; it got faster and the flow changed character.'),
      word('The words', 'Smooth flow in layers is **laminar**. Chaotic, swirling flow is **turbulent**. Which you get depends on one number with no units, the **Reynolds number**: **Re = U × L ÷ ν**, speed times size divided by viscosity.'),
      play('Where flows sit', 'Your room air, and the benchmark.', 'n4p3_reynolds'),
      board('Two cases', ['room: U = 0.2 m/s, L = 3 m, air ν = 1.5e-5 m²/s', 'Re = 0.2 × 3 ÷ 0.000015 = 40,000: turbulent', 'benchmark box: U = 1, L = 1, Re = 100', 'ν = U × L ÷ Re = 0.01: laminar']),
      word('What this means for you', 'Your grid is too coarse to resolve turbulence, so your room is effectively laminar. That is a **limit** to write down, not a bug. The tests below use low Re, where the exact answers are known.'),
      turnN('To run the cavity at **Re = 100** with lid speed **U = 1** and box size **L = 1**, what ν do you set?', 0.01, 0.0001, 'ν = U × L ÷ Re = 1 × 1 ÷ 100 = **0.01**.'),
    ] },
    { title: 'Poiseuille flow: a parabola to hit', subject: 'Physics', screens: [
      ev('A river', 'A river runs fastest in the middle and slowest at the banks. The water touching the bank barely moves.'),
      word('No-slip', 'A fluid touching a wall moves with the wall: at a still wall, speed zero. This is the **no-slip** condition. Your walls must set it.'),
      play('Between two plates', 'Pushed steadily between two plates, the speed makes an exact parabola.', 'n4p3_poiseuille'),
      board('Reading the formula', ['u(y) = 4 × u_max × y × (H − y) ÷ H²', 'at y = 0 or y = H: u = 0 (the walls)', 'at y = H/2: 4 × u_max × ¼ = u_max', 'at y = H/4: 4 × u_max × ¼ × ¾ = 0.75 × u_max']),
      word('How close is close', 'Away from the inlet, your solver\'s profile must be within **2%** of this parabola. Measure the error as a share of u_max, at every height, and report the biggest.'),
      turnN('u_max = **0.4 m/s**. What is the exact speed at a quarter of the height, in m/s?', 0.3, 0.001, '0.75 × 0.4 = **0.3 m/s**.'),
    ] },
    { title: 'The lid-driven cavity benchmark', subject: 'Science', screens: [
      ev('Stirring with a lid', 'Fill a square box with syrup and slide its lid sideways. The syrup under the lid is dragged along, hits the far wall, goes down, and comes back along the bottom: one big swirl.'),
      word('A benchmark', 'This **lid-driven cavity** has no formula answer, but Ghia, Ghia and Shin (1982) solved it very carefully on a fine grid and published tables. Every CFD code in the world is compared against them. That is a **benchmark**.'),
      play('The published numbers', 'Gold dots: their u down the centre line at Re = 100. Switch the band.', 'n4p3_cavity'),
      word('5% of what?', 'Near the middle the true u crosses zero. 5% of 0.00332 is a band nobody can hit. Measure errors as a share of the **lid speed**, and say so in your README, with the table number and the Re.'),
      recall(`From ${P1}, step 10`, 'Comparing with a trusted answer from outside your own code is **validation**. Your divergence test was **verification**.'),
      turnN('The benchmark gives **−0.2109** at height 0.4531. Your solver gives **−0.2000**. What is the error as a % of the lid speed (1)?', 1.09, 0.01, '|−0.2000 − (−0.2109)| ÷ 1 = 0.0109 = **1.09%**: a pass. As a share of 0.2109 it would be 5.2%, a fail.'),
    ] },
  ],
  // Step 5: go to 3D with a real room
  [
    { title: 'Walls, windows and doors as cells', subject: 'Physics', screens: [
      ev('A garden hose and a bucket', 'Water runs into a bucket from a hose and leaves through a hole. The sides only hold it in. Three kinds of edge: one lets water in, one lets it out, one does neither.'),
      svgPic('Every cell gets a type', 'A slice of the room. Each cell is air, wall, inlet, outlet or part of a person.', SVG_CELLS),
      word('Boundary conditions', 'What happens at the edges is the **boundary condition**. **Wall** and **person**: no air through the face, speed zero beside it. **Inlet**: the face speed is fixed, air blows in. **Outlet**: air may leave; the pressure there is held at zero.'),
      word('Flow rate', 'How much air crosses an opening each second is the **flow rate Q** = speed × area, in m³/s. A window open 1.0 m by 0.6 m with air coming in at 0.25 m/s lets in **0.15 m³/s**.'),
      board('Mass in equals mass out', ['in through the window: 0.15 m³/s', 'the air cannot be squeezed, so the same must leave', 'door 0.9 m × 2.0 m = 1.8 m²', 'speed out = 0.15 ÷ 1.8 = 0.083 m/s']),
      turnN('The same **0.15 m³/s** leaves through a door opening of **0.9 m × 1.0 m**. What is the speed out, in m/s?', 0.1667, 0.001, '0.15 ÷ 0.9 = **0.1667 m/s**.'),
    ] },
    { title: 'Air changes per hour', subject: 'Science', screens: [
      ev('Changing the bath water', 'Run fresh water into a bath while it drains. How often the whole bath\'s worth has been replaced tells you how fresh it is.'),
      word('The word', '**Air changes per hour (ACH)** = how many room-volumes of fresh air come in each hour: **ACH = Q × 3600 ÷ V**. Ventilation advice is written in it, or in litres per second per person.'),
      recall(`From ${P6}, step 2`, 'A fixed share lost per step gives **e^(−μx)**. A well-mixed room loses a fixed share of its aerosol per hour, so what is left after t hours is **e^(−ACH × t)**.'),
      play('Flushing the room', 'Change the air changes per hour.', 'n4p3_flush'),
      board('Your room against WHO guidance', ['0.15 m³/s × 3600 ÷ 144 m³ = 3.75 ACH', 'WHO (2009), outpatient areas: 60 L/s per patient', '4 people × 60 = 240 L/s = 0.24 m³/s', '0.24 × 3600 ÷ 144 = 6.0 ACH: you are short']),
      turnN('A window lets in **0.15 m³/s** to the **144 m³** room. What is the air change rate, per hour?', 3.75, 0.01, '0.15 × 3600 ÷ 144 = **3.75** air changes per hour.'),
    ] },
    { title: 'From 2D to 3D', subject: 'Programming', screens: [
      word('What changes', 'One more index, k, and one more velocity part, **w**, on the top and bottom faces. Divergence gains a third pair: **+ (w_top − w_bottom)**. In Jacobi each cell has **6** neighbours, so you divide by 6. Nothing else in the method changes.'),
      recall(`From ${P3}, Go further: timing study`, 'Cost grows with size. Halve the cell size in 3D and you get 2 × 2 × 2 = 8 times the cells, and Jacobi needs more sweeps on top.'),
      board('Cells in your room', ['8 m × 6 m × 3 m at 0.1 m cells', '80 × 60 × 30 = 144,000 cells', 'at 0.05 m cells: 160 × 120 × 60 = 1,152,000', 'eight times the work for each sweep']),
      word('Check the balance', 'At steady state, add up the flow through every inlet face and every outlet face. They must match. Report both numbers in m³/s.'),
      turnN('How many cells does the room have at **0.2 m** cells?', 18000, 0, '40 × 30 × 15 = **18,000** cells. A good size to get it working before going finer.'),
    ] },
  ],
  // Step 6: add buoyancy and the aerosol
  [
    { title: 'Warm air rises: buoyancy', subject: 'Physics', screens: [
      ev('Above a radiator', 'Hold your hand above a radiator and you feel warm air rising. A seated person is a 100-watt heater: a slow column of warm air rises above every head.'),
      recall(`From ${P1}, step 5`, 'Net force = mass × acceleration. Warm air is a little lighter than the air around it, so its weight does not quite balance the push of the air around it.'),
      word('The word', 'That upward push on lighter fluid is **buoyancy**. For small temperature differences: **upward acceleration = g × ΔT ÷ T**, with ΔT the warming and T the room temperature in **kelvin** (°C + 273; 20 °C is 293 K).'),
      board('Air 3 °C warmer than the room', ['g = 9.81 m/s², ΔT = 3 K, T = 293 K', 'a = 9.81 × 3 ÷ 293', 'a = 0.100 m/s² upward', 'small, but it acts every second, for hours']),
      play('Plumes above people', 'Turn the draught off, then buoyancy off.', 'n4p3_smoke', { draught: 0 }),
      word('In your solver', 'Temperature is one more number per cell, advected like everything else. People cells are held warm. In "add forces", each up-down face gets **w += dt × g × ΔT ÷ T**, using the average of the two cells it separates.'),
      turnN('Air **2 °C** warmer than a **20 °C** room (293 K). What is its upward acceleration, in m/s²?', 0.0670, 0.0005, '9.81 × 2 ÷ 293 = **0.0670 m/s²**.'),
    ] },
    { title: 'The aerosol as a number in every cell', subject: 'Physics', screens: [
      ev('Food colouring in a stream', 'Drip food colouring into a stream. The colour goes wherever the water goes, but it is far too little to change how the water flows.'),
      word('Passive scalar', 'Your aerosol is a **concentration** c in every cell: how much is in each m³. It is carried and spread by the air but does not push back. One number per cell that rides the flow is a **scalar**; one that does not affect the flow is **passive**.'),
      word('The source', 'Each step, the coughing person adds an amount to the cell at their mouth. Added amount ÷ cell volume = rise in concentration. A 0.1 m cell holds 0.001 m³, so a little added there is a big concentration.'),
      code('Reuse what you wrote', 'A generic example. The aerosol uses the same advection and diffusion functions as the velocity: write them once, for any field.', 'advect(c, u, v, w, dt);        // the same function as for temperature\ndiffuse(c, D, dt, 20);         // D: how fast it spreads on its own\nc[idx(i, j, k)] += rate * dt / cell_volume;'),
      turnN('A cough adds **0.002** units into one cell of **0.1 m** sides (0.001 m³). How much does that cell\'s concentration rise, in units per m³?', 2, 0.001, '0.002 ÷ 0.001 = **2** units per m³.'),
    ] },
    { title: 'Conservation: none may vanish', subject: 'Maths', screens: [
      recall(`From ${P10}, step 4`, 'A quantity that is only moved, never made or destroyed, is **conserved**: what leaves one place must arrive somewhere else.'),
      word('Your test', 'Close the window and door. Release a known amount. Total in the room = **sum of c × cell volume** over all cells. It must equal what was released, to a relative error of **1e-6**.'),
      board('Relative error', ['released: 2 units/s for 30 s = 60 units', 'total in the room: 59.99997', 'error: 0.00003 ÷ 60 = 0.0000005 = 5e-7', 'below 1e-6: pass']),
      word('Where it leaks', 'Semi-Lagrangian advection reads blended values, so it is not exactly conservative. Most loss comes from traces that leave the room and get clamped at a wall. If the test fails, print the total after every step and find the step where it first drops.'),
      turnN('Released **50** units; the total in the room is **49.9999**. What is the relative error? (Give it as a decimal.)', 0.000002, 0.0000001, '0.0001 ÷ 50 = **0.000002** = 2e-6. Above 1e-6: a fail.'),
    ] },
  ],
  // Step 7: compute exposure and infection risk
  [
    { title: 'Dose: what you breathe adds up', subject: 'Physics', screens: [
      ev('A smoky room', 'Sit in a smoky room for five minutes and you smell of it a little. Sit there all evening and your clothes reek. Closer to the smoke, or longer, means more taken in.'),
      recall(`From ${P1}, step 9`, 'An **integral** is the area built up under a curve, slice by slice: **I = I + value × dt** each step.'),
      word('The word', 'Your **dose** is breathing rate × the area under the concentration curve at your seat: **dose = p × Σ c × dt**. **p** is how much air you breathe per hour, about 0.5 m³/h sitting.'),
      play('The area grows', 'One infectious person, well-mixed room. Change ventilation and time.', 'n4p3_dose'),
      board('A steady example', ['concentration at the seat: 0.05 quanta/m³', 'breathing: 0.5 m³/h,  stay: 1 hour', 'dose = 0.5 × 0.05 × 1 = 0.025 quanta']),
      turnN('Concentration **0.1 quanta/m³**, breathing **0.5 m³/h**, for **2.5 hours**. What is the dose, in quanta?', 0.125, 0.0001, '0.5 × 0.1 × 2.5 = **0.125** quanta.'),
    ] },
    { title: 'Wells-Riley: from dose to chance', subject: 'Statistics', screens: [
      word('A quantum', 'Infectious aerosol is counted in **quanta**: one quantum is the amount that would infect, on average, 63% of people who breathe it in. It is defined by what it does, not by counting viruses.'),
      recall(`From ${P6}, step 2`, 'The chance a particle gets through a wall is **e^(−μx)**. Each slice gives the same small chance of being stopped.'),
      word('The model', 'Each bit of dose gives the same small chance of infection, so the chance of escaping is **e^(−dose)**, and the chance of infection is **P = 1 − e^(−dose)**. This is the **Wells-Riley** model.'),
      play('Dose to chance', 'Small doses: the chance is almost the dose.', 'n4p3_wr'),
      board('The well-mixed formula, for checking', ['P = 1 − e^(−I × q × p × t ÷ Q)', 'I infectious people, q quanta/h each, breathing p, time t, ventilation Q in m³/h', 'I = 1, q = 25, p = 0.5, t = 1, Q = 3.75 × 144 = 540', 'P = 1 − e^(−0.0231) = 2.3%']),
      word('Honest about it', 'q is uncertain by a large factor and depends on the disease, the person and whether they talk. Take it from a published source and cite it. Your absolute risks are **unverified**; the differences between seats in one run are what mean something.'),
      turnN('Your dose is **0.125** quanta. What is the chance of infection, in %? (One decimal place.)', 11.8, 0.05, '1 − e^(−0.125) = 1 − 0.8825 = 0.1175 = **11.8%**.'),
    ] },
    { title: 'Carrying the uncertainty through', subject: 'Statistics', screens: [
      recall(`From ${P2}, Go further: thousand flights`, '**Monte Carlo**: run the same calculation many times with inputs drawn at random, then report percentiles of the results.'),
      play('2,000 values of q', 'The spread of the answer comes from the spread of q.', 'n4p3_riskmc'),
      word('Spread over powers of ten', 'q could be 10 or 60. Draw it so it varies by a **factor**, not by a fixed amount: draw **ln q** from a bell curve, then take e of it. This is a **log-normal** spread.'),
      code('In code', 'A generic example: a quantity known to within about a factor of two, drawn 2,000 times.', 'rng = np.random.default_rng(1)\nq = 25 * np.exp(rng.normal(0, 0.8, size=2000))\nrisk = 1 - np.exp(-q * 0.5 * 1 / 540)\nprint(np.percentile(risk, [5, 50, 95]))'),
      turnN('With **q = 100** quanta/h, **p = 0.5**, **t = 1 h**, **Q = 540 m³/h**, what is the chance of infection, in %? (One decimal place.)', 8.8, 0.05, '100 × 0.5 × 1 ÷ 540 = 0.0926. 1 − e^(−0.0926) = 0.0885 = **8.8%**.'),
    ] },
  ],
  // Step 8: compare ventilation layouts
  [
    { title: 'A fair contest between layouts', subject: 'Science', screens: [
      recall(`From ${P1}, Go further: breaking gain`, 'Change one thing at a time; keep everything else fixed, or you cannot tell what caused the difference.'),
      word('What must stay identical', 'Same cougher, same cough times, same q and breathing rate, same grid and time step, same length of run. Only the window, fan or seats change. Store all of these in one settings dictionary that every run reads.'),
      word('Risk reduction', 'Compare each layout with the closed room: **reduction = (P_closed − P_layout) ÷ P_closed**. 75% means three quarters of the risk is gone.'),
      board('Worked example', ['closed room: 12% chance', 'cross-ventilation: 3% chance', 'reduction = (12 − 3) ÷ 12 = 0.75 = 75%']),
      turnN('Closed room **16%**, one window open **4%**. What is the risk reduction, in %?', 75, 0.01, '(16 − 4) ÷ 16 = 0.75 = **75%**.'),
    ] },
    { title: 'Same draws, sharp answer', subject: 'Statistics', screens: [
      recall(`From ${P10}, Go further: chlorine policies`, 'Give every policy the **same random draws** and compare draw by draw: a **paired comparison**. The differences vary far less than the totals.'),
      play('Fuzzy risks, sharp reduction', 'Same 2,000 values of q in both rooms.', 'n4p3_paired'),
      word('Why it works', 'A high q makes both rooms riskier by almost the same factor. Dividing one by the other cancels most of it. So report the reduction with its 5th to 95th percentile, and treat the absolute risks with suspicion.'),
      board('From the picture, 6 air changes against 0.5', ['closed: median 16.0%, from 4.5% to 48.3%', 'reduction: median 91.0%', 'from 88.9% to 91.5%', 'the ranking is far surer than either risk']),
      turnN('Well-mixed, q = 25, p = 0.5, t = 1 h. Closed room **Q = 72 m³/h**; with cross-ventilation **Q = 864 m³/h**. What is the reduction, in %? (Nearest whole number.)', 91, 0.5, 'Closed: 1 − e^(−12.5 ÷ 72) = 15.9%. Open: 1 − e^(−12.5 ÷ 864) = 1.44%. (15.9 − 1.44) ÷ 15.9 = **91%**.'),
    ] },
  ],
  // Step 9: check yourself against Fluent
  [
    { title: 'What a commercial CFD code does', subject: 'Science', screens: [
      ev('A second opinion', 'A doctor unsure of a scan asks a colleague. If both agree, more confidence. If they disagree, nobody assumes the senior one is right: they check against the textbook.'),
      word('The words', '**CFD** means computational fluid dynamics. **Ansys Fluent** is a commercial CFD code. It splits space into a **mesh** of cells and balances what flows into and out of each one, a **finite volume** method: your divergence check, built in.'),
      word('Residuals', 'Fluent solves for the **steady state** by iterating, like your Jacobi sweeps. After each iteration it reports **residuals**: how far the equations are from balanced. Stop when they have fallen by several powers of ten and the answers you care about stop changing.'),
      board('Will it fit the free licence?', ['student licence: up to 1,000,000 cells', 'cavity on Ghia\'s grid: 129 × 129 = 16,641 cells', 'room: 144 m³ ÷ 1,000,000 = 0.000144 m³ per cell', 'cube root: 0.052 m cells at the finest']),
      turnN('Your room at **0.1 m** cells has how many cells, and does it fit in 1,000,000? Give the number of cells.', 144000, 0, '80 × 60 × 30 = **144,000** cells: it fits easily.'),
    ] },
    { title: 'Three curves on one chart', subject: 'Statistics', screens: [
      recall(`From ${P4}, step 6`, '**RMSE**: square each error, average them, take the square root. One number for how far a curve is from another.'),
      word('Compare both with the benchmark', 'Do not measure your solver against Fluent. Measure **each** against Ghia\'s table: one RMSE for yours, one for Fluent\'s, both as a share of the lid speed. Then plot all three on one chart.'),
      board('A tiny example', ['your errors at three heights: 0.01, −0.02, 0.02', 'squares: 0.0001, 0.0004, 0.0004', 'average: 0.0009 ÷ 3 = 0.0003', 'RMSE = √0.0003 = 0.0173']),
      word('The room', 'For the room there is no benchmark. Compare the air change rate (one number each) and the pattern: where the air goes in, where it rises, where it stalls. Say where they differ and which assumptions might explain it.'),
      turnN('Errors at four heights: **0.03, −0.01, 0.01, −0.03**. What is the RMSE?', 0.0224, 0.0005, 'Squares 0.0009 + 0.0001 + 0.0001 + 0.0009 = 0.002. ÷ 4 = 0.0005. √0.0005 = **0.0224**.'),
    ] },
  ],
  // Step 10: build the 3D volume rendering and write it up
  [
    { title: 'Seeing a cloud: volume rendering', subject: 'Programming', screens: [
      recall(`From ${P6}, step 7`, '**Volume rendering** draws every cell of a 3D grid as partly see-through colour: {{pv.ImageData}}, then {{add_volume}}. Colour by log₁₀ when values span powers of ten.'),
      ev('Fog', 'In fog you can see a car 20 m away but not 200 m away. Each metre of fog lets through a share of the light. Thin fog, far; thick fog, near.'),
      play('One ray', 'Each cell blocks a share α of the light reaching it.', 'n4p3_ray'),
      word('Opacity', 'How much each cell blocks is its **opacity** α, from 0 (clear) to 1 (solid). The mapping from concentration to opacity is your choice, and it decides what the viewer sees. Say it in the caption, and keep it the same for every layout you show side by side.'),
      word('Memory order', 'Your C++ index i + nx × (j + ny × k) runs x fastest, then y, then z. PyVista\'s {{ImageData}} counts points in the same order. So a flat file from C++ goes straight in: no reshaping, no transposing.'),
      turnN('Light passes **10** cells, each with **α = 0.1**. What share of the light gets through, in %? (One decimal place.)', 34.9, 0.05, '0.9 multiplied 10 times: 0.9¹⁰ = 0.3487 = **34.9%**.'),
    ] },
    { title: 'Writing it up, limits first', subject: 'Science', screens: [
      recall(`From ${P1}, step 10`, 'Question, model and assumptions, verification, validation, results with uncertainty, limits.'),
      word('Your headline', 'The ranking of layouts, each with its risk reduction and 5th to 95th percentile. Then the evidence: divergence test, both validations with their references, air change rate, conservation test.'),
      board('One limit, with a number: drops fall', ['a 10 micrometre drop of water settles at about 3 mm/s', '(Stokes: ρ × g × d² ÷ (18 × air viscosity))', 'from 1.5 m: 1.5 ÷ 0.003 = 500 s, about 8 minutes', 'your passive scalar never settles at all']),
      word('The other limits', 'Coarse grid. Laminar at your Re, though the room is turbulent. Wells-Riley parameters uncertain by a large factor. And say plainly: this is a fluid dynamics study with a health-relevant output, **not** a clinical risk assessment.'),
      turnR('A clinic manager reads "Seat 3: 4.1% risk" in your README. What is wrong with presenting it that way?', 'The **absolute** number depends on q and other uncertain parameters and is unverified. Report **comparisons** under identical parameters (reductions, rankings) with their ranges, and say the absolute value is uncertain by a large factor.'),
    ] },
  ],
];
