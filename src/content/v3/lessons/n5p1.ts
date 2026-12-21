/**
 * Lessons for project n5p1 (Galaxy Collision): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Numbers are checked in tests/lessons_n5p1.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

const SVG_CPP = S(560, 150, DEFS +
  R(10, 45, 120, 50) + T(70, 75, 'direct.cpp', '#e6edf3', 'middle', 13) + A(132, 70, 168, 70) +
  R(172, 45, 130, 50, '#e3b341', 'rgba(227,179,65,.12)') + T(237, 68, 'compiler', '#e3b341', 'middle', 13) + T(237, 86, 'g++ -O2', '#8b949e', 'middle', 12) + A(304, 70, 340, 70) +
  R(344, 45, 110, 50, '#3fb950', 'rgba(63,185,80,.12)') + T(399, 75, 'program', '#e6edf3', 'middle', 13) + A(456, 70, 492, 70) + T(525, 75, 'run', '#3fb950', 'middle', 14) +
  T(280, 130, 'change the .cpp file, compile again, then run', '#8b949e', 'middle', 13));

const cells = (x: number, y: number, labels: string[], cols: string[]) => labels.map((l, i) => `<rect x="${x + i * 30}" y="${y}" width="28" height="26" rx="3" fill="${cols[i]}" opacity=".85"/>` + T(x + i * 30 + 14, y + 18, l, '#0b0f16', 'middle', 11)).join('');
const PCOL = ['#58a6ff', '#58a6ff', '#58a6ff', '#8b949e', '#8b949e', '#8b949e', '#e3b341'];
const SVG_AOS = S(560, 230,
  T(10, 22, 'array of structures: particle by particle', '#9d8cff', 'start', 13) +
  cells(10, 32, ['x', 'y', 'z', 'vx', 'vy', 'vz', 'm'], PCOL) + cells(226, 32, ['x', 'y', 'z', 'vx', 'vy', 'vz', 'm'], PCOL) + T(450, 50, '...', '#8b949e') +
  T(10, 85, 'the force loop wants only x, y, z, m: the grey velocities ride along', '#8b949e', 'start', 12) +
  T(10, 122, 'structure of arrays: one row per quantity', '#9d8cff', 'start', 13) +
  cells(10, 132, ['x', 'x', 'x', 'x', 'x', 'x', 'x', 'x'], new Array(8).fill('#58a6ff')) + T(258, 150, 'all x together', '#8b949e', 'start', 12) +
  cells(10, 162, ['y', 'y', 'y', 'y', 'y', 'y', 'y', 'y'], new Array(8).fill('#58a6ff')) + T(258, 180, 'all y together', '#8b949e', 'start', 12) +
  T(10, 214, '... and z, m in their own rows. Every byte fetched is one you need.', '#8b949e', 'start', 12));

export const LESSONS: Lesson[][] = [
  // Step 1: put the two galaxies on the screen
  [
    { title: 'A galaxy made of dots', subject: 'Science', screens: [
      ev('A crowd from the stadium roof', 'From the roof of a stadium you cannot see faces, only a pattern of dots. Yet you can still tell where the crowd is thick, where it thins, and which way it is moving.'),
      word('The word', 'A real galaxy has around a hundred billion stars. No computer follows them all. Each dot in your simulation, a **particle**, stands for a large group of stars moving together. It has a position (x, y, z), a velocity and a mass.'),
      word('The shape', 'A spiral galaxy is mostly a **disc**: very wide and very thin, like a pancake. Your first job is to draw two of them.'),
      recall('From Project 4, step 7', '**VisPy** sends a whole positions array to the graphics card in one go, so thousands of points draw as one job. Its {{turntable}} camera lets you drag to orbit round the scene.'),
      board('Random points in a circle: the trap', ['pick u from 0 to 1 at random, and an angle from 0 to 2π', 'try  radius = R × u', 'then half the dots land inside R/2', 'but the circle inside R/2 has only a quarter of the area', 'fix:  radius = R × √u.  Inside R/2 needs u < 1/4: a quarter of the dots']),
      play('See it', 'Switch the radius rule. Then turn the thickness up and look at the side view.', 'n5p1_disc'),
      word('Thin means thin', 'Give each particle a height z from a small random nudge, a few percent of the radius. The guide warns that a disc which is secretly a ball hides every later bug, so orbit the camera and look from the side.'),
      turnN('With radius = R × √u, what percent of the dots land inside **R/3**?', 11.1, 0.2, 'Inside R/3 needs √u < 1/3, so u < 1/9: about **11.1%**, the same as the share of the area, (1/3)² = 1/9.'),
    ] },
    { title: 'Spinning like a record', subject: 'Physics', screens: [
      ev('A record player', 'On a spinning record every point goes round once in the same time. A point near the edge travels a much bigger circle in that time, so it moves faster.'),
      word('The word', '**Angular speed**, written **ω** (omega), is how many radians the disc turns each second. One lap is 2π radians, so a disc that takes T seconds per lap has **ω = 2π ÷ T**. Every point shares the same ω.'),
      play('Watch the two speeds', 'Change the lap time and read the two speeds.', 'n5p1_spin'),
      board('Moving one point', ['each step the angle grows:  φ = φ + ω × dt', 'the new position:  x = r cos φ,  y = r sin φ', 'speed = distance per lap ÷ time per lap', '= 2πr ÷ T = ω × r']),
      word('Rigid, for now', 'Turning the whole disc at one ω is called **rigid rotation**. Real galaxies do not turn like that: inner stars finish their laps sooner. For step 1 it only has to show your drawing moves. Gravity sets the real speeds in step 5.'),
      turnN('A disc takes **10 s** per lap. How fast does a point at **r = 5** move, in units per second?', 3.14, 0.01, 'ω = 2π ÷ 10 = 0.628 radians per second, so the speed is 0.628 × 5 = **3.14** units per second.'),
    ] },
    { title: 'Two galaxies on a collision course', subject: 'Programming', screens: [
      recall('From Project 4, step 4', '**Broadcasting**: NumPy stretches a smaller array to match a bigger one. Adding a shape (3,) array to a shape (N, 3) array adds it to every row.'),
      word('One velocity for a whole galaxy', 'Each galaxy has a centre and a velocity. Moving the galaxy is one line: every particle\'s position plus velocity × dt. The spin is added on top of that.'),
      code('In code', 'A generic example: move 1,000 points together.', 'import numpy as np\npos = np.zeros((1000, 3))\nvel = np.array([0.5, 0.0, 0.0])\ndt = 0.1\npos = pos + vel * dt   # every row moves 0.05 in x'),
      word('Not quite head-on', 'Aim the two centres so they would just miss: shift one sideways a little. Exact hits are rare in the sky, and a near miss pulls out the best tails later. With no gravity yet, the two discs simply pass through each other.'),
      turnN('Galaxy A starts at x = **−20** moving at **+0.5** per time unit. Galaxy B starts at x = **+20** moving at **−0.5**. After how many time units are their centres level?', 40, 0, 'The gap is 40 and it closes by 0.5 + 0.5 = 1 each time unit: **40** time units.'),
    ] },
  ],
  // Step 2: write direct summation and verify against Stage 3
  [
    { title: 'Every star pulls on every star', subject: 'Physics', screens: [
      recall('From Project 8, step 5', 'The pull of one body at r_body on something at r is **G × m × (r_body − r) ÷ d³**, where d is the distance between them. With several bodies, work out each arrow and add them up.'),
      ev('No Sun in the middle', 'In the Solar System the Sun does nearly all the pulling. In a galaxy there is no single boss: every star pulls on every other star, and is pulled by all of them.'),
      word('The words', 'Following many bodies that all pull on each other is the **N-body problem**. Working out each pull, one pair at a time, and adding them all up is **direct summation**. It is slow but certainly right, so every faster method is checked against it.'),
      board('The sum for star i', ['a_i = G × Σ m_j × (r_j − r_i) ÷ d_ij³', 'Σ means: add up over every other star j', 'd_ij is the distance from star i to star j', 'j pulls on i exactly as hard as i pulls on j', 'so each pair can be worked out once and used twice']),
      recall('From Project 3, step 6', 'Checking every pair costs **N(N − 1) ÷ 2** pairs. Double N and the work goes up four times: **O(N²)**.'),
      play('Count the pairs', 'Each line is one pull to work out, every single step.', 'n1p1_pairs', { n: 12 }),
      turnN('Step 4 tests the tree on **10,000** particles. How many pairs does direct summation work out each step?', 49995000, 0, '10,000 × 9,999 ÷ 2 = **49,995,000**: fifty million, every step.'),
    ] },
    { title: 'Softening: no infinite pulls', subject: 'Physics', screens: [
      ev('Magnets snapping together', 'Two magnets barely tug when far apart, then snap together hard at the last moment. Gravity grows the same way, as 1 ÷ d². As d shrinks towards zero, the pull heads towards infinity.'),
      word('Why that breaks a simulation', 'Two particles passing very close get an enormous kick in one time step and fly off at absurd speed. The energy jumps. And each particle stands for many stars spread through space, so that huge pull is not even real.'),
      word('The fix: softening', 'Add a small length **ε** (epsilon), the **softening length**, inside the distance: use **d² + ε²** in place of d². Far away nothing changes. Close in, the pull levels off and falls back to zero instead of blowing up.'),
      play('Two curves', 'Change ε and see where the curves part.', 'n5p1_soften'),
      board('Close in, with ε = 0.05', ['d = 0.01:  plain pull 1 ÷ d² = 10,000', 'softened:  d ÷ (d² + ε²)^1.5', '= 0.01 ÷ (0.0001 + 0.0025)^1.5 = 75.4', 'far out the two agree; close in the kick stays small']),
      word('Choosing ε', 'No formula gives the right ε. The guide asks you to report your value and show that the energy drift hardly changes when you halve it. That shows your answer does not hang on your choice.'),
      turnN('At distance d = ε exactly, the softened pull is what fraction of the plain one? (Try ε = 1.)', 0.354, 0.002, 'Plain: 1 ÷ 1² = 1. Softened: 1 ÷ (1 + 1)^1.5 = 1 ÷ 2.828 = **0.354**. At d = ε the pull is already cut to about a third.'),
    ] },
    { title: 'Leapfrog, and a test you can trust', subject: 'Maths', screens: [
      recall('From Project 3, step 4, and Project 8, Go further: energy drift', '**Leapfrog**: a half kick (half the velocity change), a drift (move with that velocity), then another half kick using the new position. Over many orbits its energy error swings but does not grow.'),
      word('One force calculation per step', 'The second half kick needs the pull at the new position. Keep it: the next step\'s first half kick uses that very same pull. So each leapfrog step costs one direct summation. An RK4 step costs four.'),
      code('The shape of the loop', 'Generic, for any acceleration function {{accel}}.', 'a = accel(x)\nfor step in range(n):\n    v += 0.5 * dt * a\n    x += dt * v\n    a = accel(x)      # the only force calculation\n    v += 0.5 * dt * a'),
      board('A two-body circle to test with, G = 1', ['two masses m = 0.5, a distance d = 1 apart', 'each circles the middle at radius 0.5', 'pull needed for the circle = pull of gravity:  m v² ÷ 0.5 = m × m ÷ d²', 'v² = m ÷ (2d) = 0.25, so v = 0.5', 'one lap: 2π × 0.5 ÷ 0.5 = 2π = 6.283']),
      word('Matching to 1e-6', 'Start the same two bodies in your Project 8 solver (the guide calls it Stage 3) and in your new code. Run one lap and compare positions with a tolerance of 1e-6. Switch softening **off** for this test: softening changes the force, so the orbit would no longer be the exact circle.'),
      turnN('The same two masses of 0.5, but **d = 2** apart (G = 1). How long is one lap? Use v² = m ÷ (2d).', 17.77, 0.02, 'v² = 0.5 ÷ 4 = 0.125, so v = 0.354. Each circles at radius 1: a lap takes 2π × 1 ÷ 0.354 = **17.77**.'),
    ] },
    { title: 'C++ for a Python programmer', subject: 'Programming', screens: [
      ev('A speech or a printed book', 'An interpreter translates a speech sentence by sentence as it is given. A translated, printed book is done once, before anyone reads it, and then reads fast. Python is the speech; C++ is the book.'),
      word('The words', 'The translator is the **compiler**. It turns your {{.cpp}} file into a **program** the processor runs directly. You must compile again after every change. {{make}} runs the compile commands for you.'),
      svgPic('From file to running program', 'Three stages, every time you change the code.', SVG_CPP),
      code('Python and C++ side by side', 'Every variable has a declared **type**, such as {{double}} for a decimal. Lines end with {{;}}. Blocks sit inside curly brackets. Arrays start at 0, as in Python.', '#include <vector>\n\ndouble sum_squares(const std::vector<double>& a) {\n    double total = 0.0;\n    for (size_t i = 0; i < a.size(); i++) {\n        total += a[i] * a[i];\n    }\n    return total;\n}'),
      word('Memory is yours', 'Python frees memory for you. In C++ you are in charge. Use {{std::vector}}, which frees itself when it is no longer needed, and never read past its end: C++ will not stop you, it reads rubbish or crashes.'),
      word('One long array', 'Positions often go in one long {{std::vector<double>}} of length 3N: x, y, z of particle 0, then of particle 1, and so on. Particle i\'s x sits at index 3i, its y at 3i + 1, its z at 3i + 2.'),
      turnN('In that long array, at what index is the **z** of particle **7**?', 23, 0, '3 × 7 + 2 = **23**. Particle 0 uses 0, 1 and 2, so particle 7 starts at 21.'),
    ] },
  ],
  // Step 3: measure energy conservation
  [
    { title: 'A ball of stars to test with', subject: 'Science', screens: [
      ev('A swarm of bees', 'A resting swarm hangs as a ball: thick in the middle, thinning at the edge. Every bee keeps moving, yet the ball keeps its shape.'),
      word('The word', 'A **Plummer sphere** is a standard ball of stars in balance: dense in the middle, thinning smoothly outwards. One length, the scale **a**, sets its size. It should keep its shape for ever, so any change you see is your code\'s doing.'),
      recall('From Project 6, step 3', '**Inverse-transform sampling**: take a uniform random number u and run the curve backwards, to get values with the shape you need.'),
      board('The radius of one star', ['fraction of the mass inside r:  u = r³ ÷ (r² + a²)^1.5', 'run it backwards:  r = a ÷ √(u^(−2/3) − 1)', 'u = 0.5:  r = a ÷ √(1.587 − 1) = 1.305 a', 'half the mass lies within 1.305 a']),
      play('Make one', 'Change the scale a and the number of stars.', 'n5p1_plummer'),
      word('Speeds as well as places', 'Each star also needs a velocity, drawn so the ball neither collapses nor flies apart. The standard recipe is a short loop published by Aarseth, Hénon and Wielen in 1974. Copy it from there and cite it, rather than inventing one.'),
      word('Dynamical time', 'A **dynamical time** is roughly how long a typical star takes to cross the cluster. One common estimate is **√(a³ ÷ (G M))**. With G = M = a = 1, it is 1. "Many dynamical times" means tens to hundreds of them.'),
      turnN('G = M = a = 1, dt = **0.01**, and you want **100** dynamical times. How many steps is that?', 10000, 0, '100 ÷ 0.01 = **10,000** steps, each one a full force calculation.'),
    ] },
    { title: 'The energy of a whole cluster', subject: 'Physics', screens: [
      recall('From Project 8, Go further: energy drift', 'Kinetic energy is **½ m v²**. Gravitational potential energy between two masses is **−G m₁ m₂ ÷ d**. Drift is reported as **(E − E₀) ÷ |E₀|**.'),
      word('Adding it all up', 'Add ½ m v² over every particle. Then add −G m_i m_j ÷ d over every **pair**, once each. With softening, use √(d² + ε²) in place of d: the same softening as the forces, or the energy will not match the motion.'),
      board('The two-body test pair', ['m = 0.5 each, d = 1, both moving at v = 0.5', 'kinetic: 2 × ½ × 0.5 × 0.5² = 0.125', 'potential: −0.5 × 0.5 ÷ 1 = −0.25', 'total E = 0.125 − 0.25 = −0.125']),
      word('Record it every step', 'Save E at every step to a file, then plot drift against time. A slow, steady slide is a different problem from sudden jumps: jumps usually mean two particles came too close for your ε and dt.'),
      turnN('A cluster starts at E₀ = **−0.2500**. After 100 time units E = **−0.2498**. What is the drift, in percent?', 0.08, 0.002, '(−0.2498 + 0.2500) ÷ 0.25 = 0.0008 = **0.08%**.'),
    ] },
    { title: 'Why leapfrog keeps its energy', subject: 'Maths', screens: [
      ev('Stepping back into your footprints', 'Walk across fresh snow, turn round, and step exactly into your own footprints. You end up precisely where you began. Some step rules can do that; most cannot.'),
      word('Time-reversible', 'Leapfrog is **time-reversible**: run it forwards, flip every velocity, run the same number of steps, and you land back on the start, up to rounding. Its two half kicks sit evenly around the drift, so a step backwards exactly undoes a step forwards.'),
      board('A spring, a = −x, from x = 1: 10 steps of dt = 0.5, flip the speed, 10 steps back', ['leapfrog ends at x = 1.0000', 'RK4 ends at x = 0.9979', 'Euler ends at x = 9.31', 'only leapfrog retraces its steps']),
      word('Why that stops the slide', 'A method that undoes itself cannot keep piling its errors up in one direction. So leapfrog\'s energy error wobbles around a fixed level instead of sliding. It belongs to a family called **symplectic** integrators. RK4 is more accurate per step, but its small errors all lean the same way, and they add up.'),
      play('Same cost, long run', 'Switch between same step and same cost, and change dt.', 'n5p1_drift'),
      word('A fair race', 'RK4 does four force calculations per step, leapfrog one. "Same cost" means RK4 takes steps four times longer, so both do the same work. That is the comparison the guide asks for, and the one that matters when forces are the expensive part.'),
      turnN('Leapfrog runs with dt = **0.01**. What step should RK4 use so both cost the same?', 0.04, 0.0001, 'RK4 does four force calculations per step, so it gets a step four times longer: 4 × 0.01 = **0.04**.'),
    ] },
  ],
  // Step 4: build the Barnes-Hut octree
  [
    { title: 'Far away, a group is one mass', subject: 'Physics', screens: [
      recall('From Project 9, step 3', 'From far away a lumpy shape pulls almost like one dot holding all its mass, placed at its **centre of mass**: the average position of its pieces.'),
      ev('A seesaw', 'A light child far out on a seesaw can balance a heavy one sitting close in. The balance point sits nearer the heavy one.'),
      play('Find the balance point', 'Change the right-hand mass and where it sits.', 'n5p1_com'),
      board('Centre of mass when masses differ', ['multiply each position by its mass, add them, divide by the total mass', 'x_c = (m₁x₁ + m₂x₂ + ...) ÷ (m₁ + m₂ + ...)', '1 kg at x = 0, 3 kg at x = 4:', '(0 + 12) ÷ 4 = 3', 'in 3D, do x, y and z the same way']),
      turnN('2 kg at x = **1** and 6 kg at x = **5**. Where is the centre of mass?', 4, 0, '(2 × 1 + 6 × 5) ÷ 8 = 32 ÷ 8 = **4**.'),
    ] },
    { title: 'Boxes inside boxes: the octree', subject: 'Programming', screens: [
      recall('From Project 3, step 6', 'A **k-d tree** sorted objects by splitting space again and again, so a search could skip whole regions at once.'),
      ev('Addresses', 'A country splits into regions, regions into towns, towns into streets. For a parcel going far away, the region is enough. For one going next door, you need the street.'),
      play('Watch the splitting', 'Slide the levels up, one at a time.', 'n5p1_tree'),
      word('The words', 'Start with one cube around every particle. Any cube holding more than one particle splits into **8** smaller cubes, half as wide. Repeat. The result is an **octree** (octo means eight). Each cube is a **node**; the first is the **root**; ones that stop splitting are **leaves**.'),
      word('What each node stores', 'Each node keeps its **total mass** and its **centre of mass**. Work them out **after** every particle is inserted, from the leaves upwards: a parent\'s values come from its 8 children. Working them out during insertion gives wrong forces.'),
      code('A function that calls itself', 'Tree code is **recursive**: a function that calls itself on smaller pieces of the problem. A generic example: the total size of a folder.', 'def total_size(folder):\n    size = folder.own_files\n    for sub in folder.subfolders:\n        size += total_size(sub)   # the same job, one level down\n    return size'),
      turnN('The root cube is **100** wide. After splitting **5** times, how wide is a cube?', 3.125, 0.001, 'Each split halves the width: 100 ÷ 2⁵ = 100 ÷ 32 = **3.125**.'),
    ] },
    { title: 'The opening angle', subject: 'Maths', screens: [
      ev('A forest from a hill', 'From a hill, a distant forest looks like one green patch. Walk closer and it becomes separate trees. How close counts as close depends on how big the forest is.'),
      word('The rule', 'Walking the tree for one particle, ask at each node: is **size ÷ distance < θ**? Size is the node\'s width; distance is to its centre of mass. If yes, use the whole node as one mass. If no, open it and ask the same of its children. **θ** (theta) is the **opening angle**. This is the **Barnes-Hut** method.'),
      play('Open it, or use it whole', 'Change θ. At θ = 0 everything is opened.', 'n5p1_bh'),
      board('Worked example, θ = 0.3', ['a node 2 wide, its centre of mass 10 away', 'size ÷ distance = 2 ÷ 10 = 0.2', '0.2 < 0.3: use it as one mass', 'the same node 5 away: 2 ÷ 5 = 0.4, so open it']),
      word('Checking it', 'Work out the force on each particle twice: with the tree, and with your direct summation from step 2. The relative error is **|a_tree − a_direct| ÷ |a_direct|**. At θ = 0 the tree must agree with direct summation to rounding.'),
      turnN('A node is **2** wide and θ = **0.3**. How far away must its centre of mass be before the node is used as one mass?', 6.67, 0.01, 'size ÷ distance < 0.3 means distance > 2 ÷ 0.3 = **6.67**.'),
    ] },
    { title: 'Accuracy against speed', subject: 'Science', screens: [
      recall('From Project 3, Go further: timing study', 'Direct summation is **O(N²)**. A tree is about **O(N log N)**: double N and the work only a little more than doubles.'),
      play('The trade-off curve', 'Slide θ and read both numbers.', 'n5p1_tradeoff'),
      board('What this curve says (1,000 stars, flat)', ['θ = 0.1:  681 interactions per star, error 0.018%', 'θ = 0.3:  279 interactions, error 0.41%', 'θ = 0.7:  95 interactions, error 2.7%', 'less work always costs accuracy']),
      word('Your own curve', 'This picture uses a flat cluster and a 2D tree, so your 3D octree will give different numbers. The guide asks for 0.1% at θ = 0.3. Measure the whole curve, error and time against θ, and report it: the curve is the result.'),
      turnN('About how many times less work is N log₂ N than N² for N = **10,000**? (log₂ 10,000 ≈ 13.3.)', 753, 5, 'N² = 100,000,000. N log₂ N ≈ 10,000 × 13.29 = 132,877. 100,000,000 ÷ 132,877 ≈ **753**.'),
    ] },
  ],
  // Step 5: profile before optimising
  [
    { title: 'Measure before you change anything', subject: 'Programming', screens: [
      ev('A slow morning', 'You are late every morning and blame the shower. You time it: four minutes. Hunting for your keys: fifteen. A faster shower would never have fixed it.'),
      word('The words', 'A **profiler** measures where a running program spends its time, part by part. The part taking the most time is the **hot spot**. Measuring first and then working on the hot spot is called **profiling** before optimising.'),
      recall('From Project 3, step 5', '**Speedup** is the old time divided by the new time.'),
      play('Speed up one part', 'Pick a part and make it 10 times faster. Compare the overall speedups.', 'n5p1_profile'),
      board('The guide\'s warning, in numbers', ['tree build is 5% of the time', 'make it infinitely fast: the other 95% is still there', 'best possible speedup = 100 ÷ 95 = 1.05', 'a week of work for at most 5%']),
      word('Amdahl\'s law', 'If a share s of the time is untouched and the rest runs k times faster, the overall speedup is **1 ÷ (s + (1 − s) ÷ k)**. It is named after Gene Amdahl. However big k gets, the speedup can never pass 1 ÷ s.'),
      turnN('Walking the tree is **70%** of the time. You make it **4** times faster. What is the overall speedup?', 2.11, 0.01, '1 ÷ (0.3 + 0.7 ÷ 4) = 1 ÷ 0.475 = **2.11** times.'),
    ] },
    { title: 'How to profile C++', subject: 'Programming', screens: [
      ev('Photos of a kitchen', 'Someone photographs your kitchen once a minute all morning. Count the photos showing you at the sink and you know how much of the morning went on washing up, without ever using a stopwatch.'),
      word('Sampling', 'A **sampling profiler**, such as {{perf}} on Linux, does the same. It pauses your program thousands of times a second and notes which function was running. The share of samples in a function is its share of the time.'),
      code('Two ways to measure', 'Compile with optimisation on, plus {{-g}} so the profiler can name your functions. Or time each part yourself with a clock. A generic example.', 'g++ -O2 -g direct.cpp -o direct\nperf record ./direct\nperf report\n\n// or inside the code:\n#include <chrono>\nauto t0 = std::chrono::steady_clock::now();\nbuild_tree();\nauto t1 = std::chrono::steady_clock::now();\ndouble ms = std::chrono::duration<double, std::milli>(t1 - t0).count();'),
      word('Profile what you will really run', 'Profile the optimised build ({{-O2}}) with a realistic number of particles. A tiny run, or a build without optimisation, can put the hot spot somewhere else entirely.'),
      turnN('The profiler took **2,000** samples, and **1,400** were inside the tree walk. What percent of the time is the tree walk?', 70, 0, '1,400 ÷ 2,000 = 0.7 = **70%**.'),
    ] },
  ],
  // Step 6: optimise in stages, verifying each one
  [
    { title: 'Memory layout', subject: 'Programming', screens: [
      ev('Shopping by aisle', 'A shopping list sorted by aisle gets you round the shop in one pass. A list in random order sends you back and forth across the shop.'),
      word('Cache lines', 'The processor never fetches one number from memory. It fetches a block of **64 bytes**, a **cache line**, into the **cache**: a small, fast memory right beside it. If the next numbers you need are in that block, they are almost free.'),
      svgPic('Two ways to store particles', 'Array of structures keeps each particle\'s values together. Structure of arrays keeps each quantity together.', SVG_AOS),
      word('Why it matters for forces', 'The force loop reads x, y, z and m, particle after particle. In an **array of structures**, every cache line also carries velocities you do not need. In a **structure of arrays**, every byte fetched gets used, and the processor can work on neighbours together, as the next lessons show.'),
      turnN('A double takes **8** bytes. How many doubles fit in one **64**-byte cache line?', 8, 0, '64 ÷ 8 = **8** doubles: with structure of arrays, that is 8 particles\' x values in one fetch.'),
    ] },
    { title: 'Threads: many cores at once', subject: 'Programming', screens: [
      ev('Checkout tills', 'One till serves a queue of 100 people slowly. Eight tills serve it nearly eight times faster, as long as nobody needs two tills at once and the door does not jam.'),
      word('Cores and threads', 'Your processor has several **cores**, each able to run code on its own. A **thread** is one stream of work given to a core. **OpenMP** shares a loop out among threads with a single line placed above it.'),
      code('In code', 'A generic example: each thread takes a share of the i values.', '#pragma omp parallel for\nfor (int i = 0; i < n; i++) {\n    out[i] = slow_function(in[i]);\n}\n// compile with:  g++ -O2 -fopenmp'),
      word('The trap: two threads, one number', 'If two threads add to the same number at the same moment, one addition can be lost: a **race condition**. In step 2 each pair was used twice, adding to both i and j. With threads, let each i add up its own pull from every j, and write only to its own a[i].'),
      play('Speedup and efficiency', 'Change the serial share and the number of threads.', 'n5p1_threads'),
      word('Efficiency', '**Efficiency** is speedup ÷ threads. 8 threads giving a speedup of 8 is 100%. The guide says scaling will fall short of that: report what you measured, and say where the time went instead.'),
      turnN('8 threads give a measured speedup of **5.6**. What is the efficiency, in percent?', 70, 0, '5.6 ÷ 8 = 0.7 = **70%**.'),
    ] },
    { title: 'SIMD and the GPU', subject: 'Programming', screens: [
      ev('A stamp with four heads', 'A stamp with four heads prints four labels in one press. Same effort, four times the labels, as long as the labels sit side by side.'),
      word('SIMD', '**SIMD** means single instruction, multiple data: one instruction works on several numbers held side by side in a wide **register**. With **AVX2** a register is 256 bits wide. The compiler does this itself (try {{-O3 -march=native}}) when data sits in neat rows: one reason structure of arrays came first.'),
      board('Counting lanes', ['a double is 64 bits', 'AVX2 register: 256 bits', '256 ÷ 64 = 4 doubles per instruction', 'a float is 32 bits: 256 ÷ 32 = 8 floats']),
      word('The GPU', 'A graphics card has thousands of small cores. For forces, give each particle its own GPU thread: it loops over all the others and adds up its own pull. **CUDA** (NVIDIA cards only) and **OpenCL** are the usual languages. Copying particles to the card and back takes time too, so include it when you measure.'),
      turnN('An AVX-512 register is **512** bits wide. How many doubles (64 bits each) does one instruction work on?', 8, 0, '512 ÷ 64 = **8**.'),
    ] },
    { title: 'The same answer at every stage', subject: 'Science', screens: [
      recall('From Project 1, Go further: stall test', 'Decimals are stored slightly rounded: 0.1 + 0.2 gives 0.30000000000000004.'),
      board('The order of adding matters', ['(10¹⁶ + 1) − 10¹⁶ = 0', '(10¹⁶ − 10¹⁶) + 1 = 1', 'the 1 was lost when it was added to the big number first', 'threads, SIMD and GPUs all add in a different order']),
      word('So compare with a tolerance', 'After each stage, run 100 steps and compare every position with the reference run. Exactly equal is not possible; agreement within a tolerance is. Choose it, state it in your table, and expect floats on a GPU to need a looser one than doubles.'),
      board('An example speedup table', ['reference:            120 s', 'structure of arrays:   80 s   1.5×', 'OpenMP, 8 threads:     14 s   5.7×', 'SIMD:                  6 s   2.3×', 'GPU:                 1.5 s   4×']),
      turnN('In that example, what is the total speedup from the reference to the GPU?', 80, 0, '120 ÷ 1.5 = **80** times. Check: 1.5 × 5.7 × 2.3 × 4 is about 80.'),
    ] },
  ],
  // Step 7: run the galaxy merger
  [
    { title: 'An exponential disc', subject: 'Science', screens: [
      ev('A city at night', 'Fly over a city at night: the centre is a blaze of light, the suburbs dimmer, the edge a scatter of single lamps. A galaxy\'s disc fades outwards the same way.'),
      word('The words', 'In an **exponential disc**, the number of stars per square kpc falls by the same factor, e (about 2.72), every **scale length R_d** further out. A **kpc**, a kiloparsec, is about 3,260 light years. The Milky Way\'s R_d is roughly 2.6 kpc.'),
      board('How many stars inside R', ['fraction inside R:  1 − (1 + R/R_d) e^(−R/R_d)', 'R = R_d:  1 − 2 ÷ e = 0.264', 'R = 3 R_d:  1 − 4 ÷ e³ = 0.801', 'no neat way to run it backwards: find R from u by bisection (Project 3)']),
      play('Make one', 'Change the scale length.', 'n5p1_expdisc'),
      turnN('What fraction of the stars lie inside **2 R_d**?', 0.594, 0.002, '1 − 3 ÷ e² = 1 − 3 × 0.1353 = **0.594**: about 59%.'),
    ] },
    { title: 'The dark halo, and the right speeds', subject: 'Physics', screens: [
      ev('Held together by something unseen', 'If a wheel spun so fast its spokes should fly off, but they never did, you would guess something heavy and unseen was holding it together.'),
      word('The word', 'Galaxies behave as if they sit inside a much bigger, invisible ball of mass: a **dark matter halo**. It gives off no light; we only see its pull. In your model it is a ball of extra particles, or a fixed pull, around each disc, several times the disc\'s mass.'),
      recall('From Project 3, step 4', 'An object on a circle needs exactly the circular speed **v = √(G M ÷ r)**, where M is the mass pulling it inwards.'),
      word('Speeds for disc stars', 'Each disc particle needs the circular speed for **all** the mass inside its radius, disc plus halo: **v = √(G × (disc inside + halo inside) ÷ R)**, pointing round the disc. Get this wrong and the disc collapses or flies apart before the galaxies meet. Run one galaxy alone first and check it holds.'),
      turnN('G = 1. At R = **4**, the disc mass inside is **0.4** and the halo mass inside is **1.6**. What circular speed should a star there get?', 0.707, 0.002, '√((0.4 + 1.6) ÷ 4) = √0.5 = **0.707**.'),
    ] },
    { title: 'Collision, tides and tails', subject: 'Physics', screens: [
      ev('Tides', 'The Moon pulls the near side of the Earth a little harder than the far side. That difference stretches the oceans into two bulges: the tides.'),
      word('Tidal tails', 'When two galaxies pass close, each pulls the near edge of the other harder than its centre, and its centre harder than its far edge. Stars are stretched into long curved streams: **tidal tails**. Discs spinning the same way as the pass throw out the longest ones.'),
      play('Two galaxies meet', 'Watch a whole pass. Nobody draws the tails: they come out of the pulls.', 'n5p1_merger'),
      word('What to write down', 'For every run: the number of particles, the step dt, the number of steps and the softening ε. Then the energy drift over the whole run. The guide asks for under 0.1%. Start small, a few thousand particles and a short run, and grow it only once that works.'),
      turnN('A merger run starts at E₀ = **−2.5000** and ends at **−2.4985**. What is the drift, in percent?', 0.06, 0.002, '(−2.4985 + 2.5000) ÷ 2.5 = 0.0006 = **0.06%**: under 0.1%, so it passes.'),
    ] },
  ],
  // Step 8: compare rotation curves with observations
  [
    { title: 'What a rotation curve is', subject: 'Science', screens: [
      recall('From Project 8, step 1', 'Planets further from the Sun move more slowly: **v = √(G M ÷ r)** when nearly all the mass sits in the middle.'),
      board('The Solar System slows down outwards', ['Earth, 1 AU:  29.8 km/s', 'Neptune, 30.07 AU:  5.4 km/s', '30 times further out, √30 ≈ 5.5 times slower']),
      word('The word', 'Plot the circular speed of stars against their distance from a galaxy\'s centre: that is its **rotation curve**. If the stars we can see were all the mass, the curve would rise, peak, then fall like the planets.'),
      play('Disc alone, or with a halo', 'Start with no halo, then turn the halo speed up.', 'n5p1_rotcurve', { vh: 0 }),
      word('What astronomers saw', 'In the 1970s Vera Rubin, Kent Ford and others measured spiral galaxies and found their curves stay roughly **flat** far beyond the bright disc. Flat means the mass inside keeps growing with radius even where the light runs out. That missing mass is the classic evidence for **dark matter**.'),
      turnN('With all the mass inside 10 kpc, a star there moves at **200 km/s**. Without dark matter, how fast should a star at **40 kpc** move?', 100, 0, 'v falls as 1 ÷ √r. Four times further out is √4 = 2 times slower: 200 ÷ 2 = **100 km/s**. Real galaxies stay near 200.'),
    ] },
    { title: 'Measuring it, in real units', subject: 'Physics', screens: [
      ev('A racetrack with many lanes', 'To find the typical lap speed on a wide track, average the cars lane by lane. Inside lanes and outside lanes behave differently, so one average over all of them hides the story.'),
      word('Measuring it in your run', 'Sort the disc particles into rings by radius, say 1 kpc wide. In each ring, average the speed **around** the centre: the part of the velocity at right angles to the radius. Plot ring speed against ring radius, for the disc with its halo and without.'),
      word('Units', 'Your code uses G = 1. Choose 1 length unit = 1 kpc and 1 mass unit = 10¹⁰ suns. In kpc, km/s and suns, G = 4.30 × 10⁻⁶. So 1 speed unit = √(G × 10¹⁰ ÷ 1) = **207.4 km/s**, and 1 time unit = **4.71 million years**.'),
      board('A billion years in an afternoon', ['1 time unit = 4.71 million years', '1,000 million years ÷ 4.71 = 212 time units', 'with dt = 0.01: about 21,200 steps', 'that is the billion years in the project\'s title']),
      word('Comparing with a real galaxy', 'Take an observed curve from a published source, and cite it. The **SPARC** database (Lelli, McGaugh and Schombert, 2016) has rotation curves for 175 galaxies. Pick one of similar size and plot it on your axes: km/s against kpc.'),
      turnN('A ring speed of **0.85** code units, with 1 unit = **207.4 km/s**. What is it in km/s?', 176.3, 0.2, '0.85 × 207.4 = **176.3 km/s**.'),
    ] },
  ],
  // Step 9: build the interactive 3D viewer and write it up
  [
    { title: 'A million stars you can turn', subject: 'Programming', screens: [
      recall('From Project 4, step 7', 'VisPy hands the whole positions array to the graphics card in one go. A {{float32}} number takes 4 bytes.'),
      word('Colour by where it started', 'Give each particle a colour from the galaxy it began in: blue for one, orange for the other. Make the colour array once, one row per particle. After the merger, the tails show at a glance which galaxy lost which stars.'),
      code('In code', 'A generic example: two groups, two colours, one call.', 'import numpy as np\ncolours = np.zeros((n, 4), dtype=np.float32)\ncolours[:n // 2] = (0.35, 0.65, 1.0, 0.8)   # first group: blue\ncolours[n // 2:] = (1.0, 0.55, 0.25, 0.8)   # second group: orange\nmarkers.set_data(pos.astype(np.float32), face_color=colours, size=2, edge_width=0)'),
      word('Run once, watch many times', 'Do not run the simulation inside the viewer. Save snapshots during the run with {{np.save}}, then let the viewer load them and step through. Turning the camera stays smooth, even with a million points.'),
      turnN('One million particles, 3 coordinates each, as float32 (4 bytes). How many MB is one snapshot of positions?', 12, 0, '1,000,000 × 3 × 4 = 12,000,000 bytes = **12 MB**.'),
    ] },
    { title: 'Writing it up, with its limits', subject: 'Science', screens: [
      recall('From Project 1, step 10', 'A report has a question, the model and its assumptions, verification, validation, results with uncertainty, and limits.'),
      word('Your verification is a chain', 'The two-body orbit against your Project 8 solver. Leapfrog\'s energy against RK4\'s. Tree forces against direct summation. Each link makes the next believable. The merger is your headline because the code behind it was checked, link by link.'),
      word('Your limits', '**Collisionless**: particles only pull, they never hit. **No gas**, so no new stars form. A **halo of heavy particles**, which slowly thickens the disc. **Idealised starts**: perfect discs on a chosen path. Each is a choice to state, not a flaw to hide.'),
      word('Name the machine', 'A run time means little without the hardware. Write the processor, the number of cores, the compiler and its flags next to how long the merger took. Someone else needs all of that to compare their run with yours.'),
      turnR('A reader on an older laptop needs 15 minutes for your merger, not your 5. Is your result wrong?', 'Not necessarily. Different hardware takes different times, which is exactly why you record the machine. What must match on every machine is the physics: the same tests passing, an energy drift of the same size, and tails forming at the same times.'),
    ] },
  ],
];

