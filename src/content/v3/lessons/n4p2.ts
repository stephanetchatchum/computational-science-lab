/**
 * Lessons for project n4p2 (How Many Seconds Can You Buy?): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Every number is computed in src/lab/v3/lessons/n4p2.ts or checked in tests/lessons_n4p2.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, pic, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

const SVG_WARN = S(560, 190, DEFS +
  T(40, 108, 'quake', '#e3b341', 'middle', 13) + `<circle cx="40" cy="60" r="9" fill="#e3b341"/>` +
  R(110, 40, 130, 44, '#58a6ff', 'rgba(88,166,255,.12)') + T(175, 67, 'near stations', '#58a6ff', 'middle', 13) +
  R(300, 40, 110, 44, '#9d8cff') + T(355, 67, 'computer', '#9d8cff', 'middle', 13) +
  R(460, 40, 80, 44, '#3fb950', 'rgba(63,185,80,.12)') + T(500, 67, 'city', '#3fb950', 'middle', 13) +
  A(52, 62, 106, 62) + A(244, 62, 296, 62) + A(414, 62, 456, 62) +
  T(78, 34, 'P wave', '#58a6ff', 'middle', 12) + T(270, 34, 'cable', '#8b949e', 'middle', 12) + T(435, 34, 'radio', '#8b949e', 'middle', 12) +
  `<path d="M40 75 Q290 200 500 92" fill="none" stroke="#f85149" stroke-width="2.5" stroke-dasharray="6 5"/>` +
  T(290, 180, 'the slow S wave takes the long way in time', '#f85149', 'middle', 13));

const SVG_STENCIL = S(560, 230, DEFS +
  `<line x1="280" y1="115" x2="280" y2="35" stroke="#8b949e" stroke-width="2"/><line x1="280" y1="115" x2="280" y2="195" stroke="#8b949e" stroke-width="2"/>` +
  `<line x1="280" y1="115" x2="190" y2="115" stroke="#8b949e" stroke-width="2"/><line x1="280" y1="115" x2="370" y2="115" stroke="#8b949e" stroke-width="2"/>` +
  `<line x1="280" y1="115" x2="330" y2="75" stroke="#8b949e" stroke-width="2"/><line x1="280" y1="115" x2="230" y2="155" stroke="#8b949e" stroke-width="2"/>` +
  `<circle cx="280" cy="115" r="12" fill="#f0883e"/>` +
  [[280, 35], [280, 195], [190, 115], [370, 115], [330, 75], [230, 155]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#9d8cff"/>`).join('') +
  T(300, 40, 'up', '#9d8cff', 'start', 12) + T(300, 200, 'down', '#9d8cff', 'start', 12) + T(180, 105, 'left', '#9d8cff', 'end', 12) + T(385, 120, 'right', '#9d8cff', 'start', 12) +
  T(345, 72, 'back', '#9d8cff', 'start', 12) + T(215, 168, 'front', '#9d8cff', 'end', 12) +
  T(440, 180, 'centre ×6 is', '#f0883e', 'start', 12) + T(440, 198, 'taken away', '#f0883e', 'start', 12));

const SVG_FWD = S(560, 150, DEFS +
  R(20, 40, 200, 60) + T(120, 66, 'where and when', '#e6edf3', 'middle', 13) + T(120, 86, '(x, y, z, start time)', '#8b949e', 'middle', 12) +
  R(340, 40, 200, 60, '#58a6ff', 'rgba(88,166,255,.12)') + T(440, 66, 'arrival times', '#e6edf3', 'middle', 13) + T(440, 86, 'at each station', '#8b949e', 'middle', 12) +
  A(225, 55, 335, 55) + T(280, 45, 'forward: easy', '#f0883e', 'middle', 12) +
  `<line x1="335" y1="88" x2="230" y2="88" stroke="#3fb950" stroke-width="2.5"/><path d="M222 88 L232 83 L232 93 z" fill="#3fb950"/>` + T(280, 125, 'inverse: this step', '#3fb950', 'middle', 12));

export const LESSONS: Lesson[][] = [
  // Step 1: put the ground and the stations on screen
  [
    { title: 'Where an earthquake starts', subject: 'Science', screens: [
      ev('A ruler that snaps', 'Bend a plastic ruler slowly. It stores the bend, then suddenly snaps, and your hand stings from the shaking. Rock does the same. Two blocks are pushed for years until they slip all at once, and the slip sends shaking out through the ground in every direction.'),
      word('Hypocentre and epicentre', 'The point underground where the rock breaks is the **hypocentre**. The point on the surface straight above it is the **epicentre**. A **seismic station** is an instrument on the surface that records the ground shaking.'),
      pic('A slice through the ground', 'The shaking travels the slanted line, from the hypocentre to the station.', 'n4p2_hypo'),
      recall('From Project 5', 'Distance in 3D is Pythagoras with three gaps: √(dx² + dy² + dz²) (Find the Submarine, step 4). Here the depth is one of the gaps.'),
      board('A station 30 km away', ['along the ground: 30 km', 'depth: 40 km', 'slanted distance = √(30² + 40²)', '= √(900 + 1,600) = √2,500 = 50 km']),
      turnN('A station is **24 km** along the ground from the epicentre. The quake is **10 km** deep. How far does the shaking travel to reach it, in km?', 26, 0.05, '√(24² + 10²) = √(576 + 100) = √676 = **26 km**.'),
    ] },
    { title: 'Two waves: P and S', subject: 'Physics', screens: [
      ev('A slinky and a rope', 'Push one end of a slinky and a squeeze runs along it. Shake one end of a rope sideways and a wiggle runs along it. Rock can carry both kinds, and the squeeze travels faster.'),
      word('P and S waves', 'The squeeze wave is the **P wave** (primary): it arrives first and shakes gently. The sideways wave is the **S wave** (secondary): slower, and it does the damage. In the top of the crust P travels about **6 km/s** and S about **3.5 km/s**.'),
      play('Watch them race', 'Move the city further out and watch the gap grow.', 'n4p2_race'),
      recall('From Project 5', 'Time of flight: **time = distance ÷ speed** (Find the Submarine, step 4). The same rule, with rock instead of sea water.'),
      board('A city 60 km away', ['P: 60 ÷ 6 = 10.0 s', 'S: 60 ÷ 3.5 = 17.1 s', 'gap: 17.1 − 10.0 = 7.1 s', 'further away, bigger gap']),
      svgPic('Where the warning comes from', 'Stations near the quake feel the P wave early. A computer locates the quake and sends an alert by cable and radio, which is almost instant. The city hears before its S wave arrives.', SVG_WARN),
      turnN('A city is **120 km** away. How many seconds pass between its P wave and its S wave? (P 6 km/s, S 3.5 km/s.)', 14.29, 0.05, 'P: 120 ÷ 6 = 20.0 s. S: 120 ÷ 3.5 = 34.29 s. Gap: **14.29 s**.'),
    ] },
    { title: 'Drawing the ground in 3D', subject: 'Programming', screens: [
      recall('From Project 5', 'PyVista: a {{Plotter}} is the window, shapes are meshes, {{add_mesh}} puts them in (Find the Submarine, step 1).'),
      word('Pick units and a direction', 'Work in **kilometres**. Put the surface at **z = 0** and make down negative, so a quake 10 km deep below the point (20, 30) sits at **(20, 30, −10)**. Write this choice as a comment at the top of view.py.'),
      code('A see-through block', 'A generic example: a glass box with a ball inside and a cone on top. {{bounds}} is (x min, x max, y min, y max, z min, z max). {{opacity}} below 1 lets you see inside.', "import pyvista as pv\n\np = pv.Plotter()\nbox = pv.Box(bounds=(-10, 10, -10, 10, -8, 0))\np.add_mesh(box, color='tan', opacity=0.25)\np.add_mesh(pv.Sphere(radius=0.6, center=(2, 3, -5)), color='gold')\np.add_mesh(pv.Cone(center=(6, 0, 0.5), direction=(0, 0, -1), height=1, radius=0.5), color='steelblue')\np.show()"),
      turnN('Your block has {{bounds=(-50, 50, -50, 50, -40, 0)}}. The quake is **12 km** deep below the surface point (5, −8). What z do you give its marker?', -12, 0, 'Down is negative, so z = **−12**.'),
    ] },
  ],
  // Step 2: write the checks for travel time and dispersion
  [
    { title: 'A test you can check by hand', subject: 'Physics', screens: [
      ev('Checking a stopwatch', 'To check a stopwatch you time something you already know, such as a 60-second clip. If it says 60.4 s you might accept it; if it says 75 s it is broken.'),
      word('Homogeneous', 'A **homogeneous** block has the same wave speed everywhere. There, the wave goes in a straight line, so the arrival time is exactly distance ÷ speed. It is the one case where you know the answer before running anything.'),
      board('Within 1%', ['60 km at 6 km/s: 60 ÷ 6 = 10.0 s', '1% of 10.0 s is 0.1 s', 'pass if the grid says between 9.9 and 10.1 s', 'this "fraction of the answer" is a relative tolerance']),
      recall('From Project 12', 'Julia tests: {{@testset}} groups checks, {{@test}} fails loudly if something is false (Beat the Wave, step 2).'),
      code('A relative tolerance in Julia', 'Generic numbers. {{rtol=0.01}} means "within 1% of the expected value".', '@testset "a known answer" begin\n    x = 2.0 * 5.04            # 10.08\n    @test isapprox(x, 10.0; rtol=0.01)   # passes: 0.8% off\nend'),
      turnN('Speed **6 km/s**, station **45 km** away in a homogeneous block. What arrival time does your test expect, in seconds?', 7.5, 0.001, '45 ÷ 6 = **7.5 s**. With 1% tolerance it passes from 7.425 to 7.575 s.'),
    ] },
    { title: 'Wavelength, and points per wavelength', subject: 'Physics', screens: [
      ev('Ripples on a pond', 'Drop a stone in a pond. Rings of crests spread out, evenly spaced. The gap from one crest to the next is the same all the way round.'),
      word('Wavelength and frequency', 'The gap from crest to crest is the **wavelength**, λ (lambda). How many crests pass a point each second is the **frequency**, f, in **hertz** (Hz). They are tied to the speed: **λ = c ÷ f**.'),
      board('A 5 Hz wave in rock', ['c = 6,000 m/s, f = 5 Hz', 'λ = 6,000 ÷ 5 = 1,200 m']),
      play('How many dots per wave?', 'The grid only knows the wave at its points. Change how many there are per wavelength.', 'n4p2_ppw'),
      word('Points per wavelength', 'Divide the wavelength by the grid spacing, dx, and you get the **points per wavelength**. Too few and the grid cannot draw the wave properly, so it moves it at the wrong speed. Your second test checks that the speed error shrinks as this number grows.'),
      board('Example', ['λ = 1,200 m, dx = 100 m', 'points per wavelength = 1,200 ÷ 100 = 12']),
      turnN('c = **6,000 m/s**, f = **3 Hz**, dx = **250 m**. How many points per wavelength?', 8, 0, 'λ = 6,000 ÷ 3 = 2,000 m. 2,000 ÷ 250 = **8**.'),
    ] },
    { title: 'One wave or two?', subject: 'Physics', screens: [
      ev('Sound in air', 'You can squeeze air, so sound travels through it as a squeeze wave. You cannot grab air and shear it sideways, so air carries no sideways wave. Air has only one kind of wave.'),
      word('Acoustic and elastic', 'An **acoustic** wave equation has one number at each point (the pressure) and one speed: it behaves like the P wave only. An **elastic** equation tracks how the rock moves in all three directions and gives both P and S, with many more numbers per point.'),
      word('Start acoustic', 'Get one speed right before you add the second. The acoustic solver is smaller, faster and has fewer places for bugs. The guide warns that doing both at once is how this project stalls.'),
      turnR('Your solver is acoustic. How can you still say when the S wave reaches a city?', 'Use the S speed directly: S arrival = distance ÷ 3.5 km/s. Your grid only computes the P-like wave, so say clearly that the S times come from the formula.'),
    ] },
  ],
  // Step 3: write the 3D acoustic solver
  [
    { title: 'The wave equation, in words', subject: 'Physics', screens: [
      ev('A washing line', 'Pluck a tight washing line. A bit of line sitting higher than its neighbours is pulled back down. The sharper the bend, the harder the pull. That pull is what makes the bump travel.'),
      recall('From Projects 3 and 12', 'A slope from two nearby points is a **finite difference** (Dodge the Debris, step 7). Beat the Wave put a whole equation on a grid this way.'),
      word('Curvature', 'How sharply a line bends is its **curvature**: how fast the slope changes. It is the **second derivative**. On a grid you measure it by comparing a point with its two neighbours: the **second difference**.'),
      board('The second difference', ['(left − 2 × middle + right) ÷ dx²', 'values 1, 3, 2 with dx = 1:', '1 − 6 + 2 = −3', 'negative: the middle sticks up, so it gets pulled down']),
      word('The wave equation', '**acceleration of p = c² × curvature of p**, where p is the pressure and c the wave speed. Written in symbols: ∂²p/∂t² = c² ∂²p/∂x². In 3D you add the curvature in all three directions.'),
      play('Let a bump go', 'This picture uses exactly that rule on a line of points.', 'n4p2_string'),
      turnN('Three neighbouring values are **2, 5, 4**, dx = 1. What is the second difference?', -4, 0, '2 − 2 × 5 + 4 = **−4**: the middle is a peak.'),
    ] },
    { title: 'Stepping in time with two levels', subject: 'Maths', screens: [
      recall('From Project 8', '**Leapfrog** stepped an orbit by alternating kicks and drifts, and kept the energy steady (Voyager, Go further: energy drift). The wave scheme here is the same idea written for a whole grid.'),
      board('One step at one point', ['new = 2 × now − old + (c dt)² × second difference', 'old = 0.0, now = 0.1, (c dt)² × second difference = −0.05', 'new = 0.2 − 0.0 − 0.05 = 0.15']),
      word('Only two levels', 'To make **new** you need only **now** and **old**. After each step the levels move along: old becomes now, now becomes new. Earlier steps are never needed again.'),
      board('Why that matters', ['a 200 × 200 × 200 grid = 8,000,000 points', '8 bytes each: 64 MB per level', 'keep 1,000 steps of history: 64 GB', 'keep two levels: 128 MB']),
      code('Moving the levels along in Julia', 'Generic: a 2D grid smoothed step after step. Note {{for j in ..., i in ...}} for two loops, and the swap on the last line.', 'old = zeros(nx, ny); now = copy(start)\nfor step in 1:100\n    new = similar(now)\n    for j in 2:ny-1, i in 2:nx-1\n        new[i, j] = 0.25 * (now[i-1, j] + now[i+1, j] + now[i, j-1] + now[i, j+1])\n    end\n    old, now = now, new\nend'),
      turnN('One level of a **300 × 300 × 300** grid, 8 bytes per number. How many megabytes?', 216, 0, '300³ = 27,000,000. × 8 = 216,000,000 bytes = **216 MB**.'),
    ] },
    { title: 'Three dimensions, six neighbours', subject: 'Maths', screens: [
      svgPic('The 3D stencil', 'Each point looks at six neighbours: left, right, front, back, up and down.', SVG_STENCIL),
      board('Curvature in 3D', ['(sum of the six neighbours − 6 × centre) ÷ dx²', 'neighbours all 1, centre 2, dx = 1:', '(6 − 12) ÷ 1 = −6']),
      recall('From Project 12', 'The **CFL condition**: in one step the wave must not cross more than one cell, or the scheme explodes (Beat the Wave, step 5).'),
      word('The 3D limit', 'With six neighbours the limit is tighter: **c × dt ÷ dx ≤ 1 ÷ √3**, about **0.577**. Pick dt a little below it.'),
      board('Example', ['c = 6,000 m/s, dx = 100 m', 'dt ≤ 100 ÷ (6,000 × √3)', 'dt ≤ 0.00962 s']),
      turnN('c = **6,000 m/s**, dx = **50 m**. What is the largest stable dt, in seconds?', 0.00481, 0.00002, '50 ÷ (6,000 × 1.732) = **0.00481 s**. Half the spacing, half the step.'),
    ] },
    { title: 'A source with a known pitch', subject: 'Physics', screens: [
      ev('A clap and a hum', 'A hum has one steady pitch. A clap is short and sharp, and a short sharp sound contains a spread of pitches. The shorter the sound, the higher the pitches inside it.'),
      word('The Ricker wavelet', 'A **Ricker wavelet** is a standard short kick used as a seismic source. One number sets it: its **peak frequency** f. You know exactly which frequencies it contains, so you know how fine your grid must be.'),
      pic('Its shape and its pitches', 'Top: the kick over time. Bottom: how much of each frequency it holds.', 'n4p2_ricker'),
      board('The shortest wave you must carry', ['almost nothing is left above 2.5 × f (3.3% of the peak)', 'f = 4 Hz → highest about 10 Hz', 'shortest wavelength = c ÷ 10 = 6,000 ÷ 10 = 600 m', 'count points per wavelength on THIS wave']),
      turnN('Peak frequency **5 Hz**, c = **6,000 m/s**. What is the shortest wavelength your grid must carry, in metres?', 480, 0, 'Highest frequency 2.5 × 5 = 12.5 Hz. 6,000 ÷ 12.5 = **480 m**.'),
    ] },
  ],
  // Step 4: measure numerical dispersion
  [
    { title: 'When the grid slows the wave down', subject: 'Physics', screens: [
      ev('A circle from a few dots', 'Draw a circle using only six dots joined by straight lines and you get a hexagon. With sixty dots it looks round. A grid draws waves the same way.'),
      word('Numerical dispersion', 'On a coarse grid, short waves travel **slower** than they should. A pulse is made of many wavelengths, so its short parts fall behind and trail as ripples. This is **numerical dispersion**: the grid, not the rock, changing the speed.'),
      play('Exact against grid', 'Change the points per wavelength.', 'n4p2_dispersion'),
      board('The formula for this scheme, with C = 0.5', ['4 points per wavelength: 7.979% slow', '8 points: 1.946% slow', '16 points: 0.483% slow', '32 points: 0.121% slow']),
      turnN('From the board: how many times smaller is the error at **16** points than at **8**?', 4.03, 0.05, '1.946 ÷ 0.483 = **4.03**, about 4.'),
    ] },
    { title: 'Measuring the speed on your grid', subject: 'Maths', screens: [
      word('Apparent speed', 'Put two receivers on a line from the source. Pick the pulse at each. **Apparent speed = distance between them ÷ difference in arrival times.** Using two receivers cancels the source\'s own delay.'),
      board('Example', ['receivers 3,000 m apart', 'the pulse reaches the second 0.5050 s after the first', 'speed = 3,000 ÷ 0.5050 = 5,940.6 m/s', 'error = (6,000 − 5,940.6) ÷ 6,000 = 0.99%']),
      recall('From Projects 3 and 8', 'On a **log-log plot** a power law is a straight line, and the slope is the power. The slope told you a method\'s **order** (Voyager, step 4).'),
      play('Error against points per wavelength', 'Log scales on both axes. Read the slope.', 'n4p2_disperr'),
      word('Second order', 'The line has slope **−2**: double the points per wavelength and the error falls by four. That is what second order in space and time means. Your measured dots will not sit exactly on the line, because a pulse holds many wavelengths.'),
      turnN('You measure **2.0%** error at 8 points per wavelength. Roughly what do you expect at **16**, in %?', 0.5, 0.05, 'Second order: double the points, error ÷ 4. 2.0 ÷ 4 = **0.5%**.'),
    ] },
    { title: 'Choosing your grid', subject: 'Science', screens: [
      board('What a speed error does to an arrival', ['100 km at 6 km/s: 16.67 s', '1% slow: about 16.67 × 0.01 = 0.17 s late', 'a pick 0.17 s late shifts the location']),
      board('The price of a finer grid', ['halve dx in 3D: 2 × 2 × 2 = 8 times the points', 'the CFL limit halves dt: 2 times the steps', '8 × 2 = 16 times the work']),
      word('Make the choice with a number', 'Pick the points per wavelength for the **shortest** wave in your source, then write the speed error it implies and the arrival-time error that follows. That sentence goes in your README.'),
      turnN('Your grid is **0.5%** slow. The city is **120 km** away at 6 km/s. About how late is the arrival, in seconds?', 0.1, 0.003, '120 ÷ 6 = 20 s. 20 × 0.005 = **0.1 s**.'),
    ] },
  ],
  // Step 5: add absorbing boundaries
  [
    { title: 'A box with mirrors for walls', subject: 'Physics', screens: [
      ev('An empty hall', 'Clap in an empty hall and the echoes go on and on. Hang thick curtains and the echo dies. The curtains swallow the sound instead of sending it back.'),
      word('Absorbing boundary', 'A grid has to stop somewhere. A plain edge acts as a mirror. An **absorbing boundary** lets waves leave. A simple one is a **sponge layer**: a band of cells near the edge that shrinks the wave a little every step.'),
      play('Wall or sponge', 'Set the strength to 0 first, then turn it up.', 'n4p2_sponge'),
      turnR('Why does an echo off the edge of the grid spoil a station\'s seismogram?', 'The echo arrives later and adds to the real signal. It looks like a wave from inside the Earth, so it could be picked as an arrival, or hide one.'),
    ] },
    { title: 'Decibels', subject: 'Maths', screens: [
      word('Energy goes with amplitude squared', 'A wave\'s **energy** grows with the square of its height (its **amplitude**). Shrink the height to 0.1 and the energy drops to 0.1² = 0.01.'),
      recall('From Project 3', '**log10** counts powers of ten: log10(1,000) = 3 (Dodge the Debris, Go further: timing study).'),
      word('Decibels', 'Engineers state big ratios in **decibels** (dB): **dB = 10 × log10(incident energy ÷ reflected energy)**. Bigger means less comes back.'),
      board('Reading decibels', ['10 times less energy: 10 dB', '100 times less: 20 dB', '1,000 times less: 30 dB, the guide\'s target', 'amplitude: √1,000 = 31.6 times smaller, so 3.2% comes back']),
      turnN('The reflected energy is **0.0005** of the incident energy. How many decibels is that?', 33.0, 0.05, '1 ÷ 0.0005 = 2,000. 10 × log10(2,000) = **33.0 dB**. That passes.'),
    ] },
    { title: 'How a sponge works', subject: 'Programming', screens: [
      ev('Braking', 'Brake gently from far away and you stop smoothly. Slam on the brakes and everything in the car flies forward. A sponge must slow the wave gently too.'),
      word('A smooth ramp', 'Each step, every cell in the sponge is multiplied by a factor. The factor is 1 at the inner edge and falls smoothly towards the wall. A sudden change in the factor reflects waves just like a wall does.'),
      board('Small shrinks add up', ['factor 0.98 each step', 'after 2 steps: 0.98² = 0.960', 'after 100 steps: 0.98¹⁰⁰ = 0.133']),
      code('A fade in Julia', 'Generic: fading out the end of a sound. {{.*=}} multiplies element by element.', 'n = 50\nfade = [exp(-(2 * k / n)^2) for k in 0:n]   # 1.0 down to 0.018\nsound[end-n:end] .*= fade'),
      word('Measure it', 'Run the same source twice, sponge off and sponge on. Add up the squares of the field inside the grid after the wave should have left. The ratio, in dB, is your number.'),
      turnN('A cell is multiplied by **0.98** every step. What is left after **100** steps? (Three decimal places.)', 0.133, 0.002, '0.98¹⁰⁰ = **0.133**.'),
    ] },
  ],
  // Step 6: add layers and record seismograms
  [
    { title: 'Layers in the ground', subject: 'Science', screens: [
      ev('A layer cake', 'Cut a layer cake and you see bands. The Earth\'s crust is layered too, and deeper rock is squeezed harder, so waves travel faster in it.'),
      word('A velocity model', 'A table of wave speed against depth is a **velocity model**. Use a published one and cite it. The widely used **IASP91** model (Kennett and Engdahl, 1991) gives P speeds of **5.80 km/s** to 20 km deep, **6.50 km/s** from 20 to 35 km, and **8.04 km/s** below.'),
      board('Straight down through two layers', ['20 km at 5.80 km/s: 3.448 s', '15 km at 6.50 km/s: 2.308 s', 'total to 35 km: 5.756 s']),
      turnN('Using that model, how long does a P wave take to go straight down **35 km**, in seconds?', 5.756, 0.01, '20 ÷ 5.8 + 15 ÷ 6.5 = 3.448 + 2.308 = **5.756 s**.'),
    ] },
    { title: 'Bending at a boundary: Snell\'s law', subject: 'Physics', screens: [
      recall('From Project 5', '**Refraction**: a wave bends where its speed changes (Find the Submarine, Go further: refraction). Now you get the exact rule.'),
      ev('A trolley onto grass', 'Push a trolley at an angle off a path onto grass. The wheel that reaches the grass first slows first, so the trolley turns. Going from slow ground to fast ground, it turns the other way.'),
      play('Bend it', 'Change the angle and the two speeds.', 'n4p2_snell'),
      word('Snell\'s law', 'Measure angles from the line straight across the boundary. Then **sin θ₁ ÷ v₁ = sin θ₂ ÷ v₂**. Into faster rock, the angle grows. Past the **critical angle**, where sin θ₂ would be above 1, nothing crosses and the wave all reflects.'),
      board('5.80 into 6.50 km/s', ['θ₁ = 30°:  sin θ₂ = 0.5 × 6.50 ÷ 5.80 = 0.560', 'θ₂ = 34.1°', 'critical: sin θc = 5.80 ÷ 6.50 = 0.892', 'θc = 63.2°']),
      turnN('A wave hits the boundary from **6.50 km/s** rock into **8.04 km/s** rock at **20°**. What is its new angle, in degrees?', 25.03, 0.1, 'sin θ₂ = sin 20° × 8.04 ÷ 6.50 = 0.342 × 1.237 = 0.423. θ₂ = **25.0°**.'),
    ] },
    { title: 'Seismograms', subject: 'Science', screens: [
      ev('A heart monitor', 'A heart monitor draws one wiggly line: the heart\'s signal against time. You read events off it, such as each beat.'),
      word('Seismogram', 'A **seismogram** is the ground motion at one station against time. In your simulation it is the field at one grid point, saved once every time step. Each saved value is a **sample**; the time between samples is the **sampling interval**.'),
      code('Recording one point over time in Julia', 'Generic: save one entry of a changing array every step. Make the array first, then fill it.', 'nsteps = 1000\ntrace = zeros(nsteps)\nfor n in 1:nsteps\n    update!(temps)\n    trace[n] = temps[5]\nend'),
      board('How many samples?', ['record 60 s with dt = 0.005 s', '60 ÷ 0.005 = 12,000 samples per station']),
      turnN('dt = **0.004 s** and you record **40 s**. How many samples per station?', 10000, 0, '40 ÷ 0.004 = **10,000**.'),
    ] },
    { title: 'Picking the first arrival', subject: 'Statistics', screens: [
      ev('A whisper in a quiet room', 'In a silent room you notice a whisper. In a noisy café you notice only a shout. You judge a sound against the background you were just hearing.'),
      word('STA/LTA', 'Average the size of the signal over a short recent window: the **STA** (short-term average). Average it over a long window: the **LTA** (long-term average). Their ratio sits near 1 in noise and jumps when a wave arrives. The **pick** is the first sample where it passes a threshold.'),
      play('Set the threshold', 'Try 4, then try 1.3.', 'n4p2_stalta'),
      word('Test it where you know the answer', 'Run the picker on the homogeneous case, where the true arrival is distance ÷ speed. Only trust it on the layered case once it passes there. Pickers fail quietly.'),
      turnN('STA = **0.36**, LTA = **0.06**. What is the ratio? With a threshold of 4, does it trigger?', 6, 0, '0.36 ÷ 0.06 = **6**. That is above 4, so yes, it triggers.'),
    ] },
  ],
  // Step 7: invert for the source
  [
    { title: 'Running the quake backwards', subject: 'Science', screens: [
      recall('From Project 5', 'An **inverse problem** goes from measurements back to causes. You found a submarine from arrival times (Find the Submarine, step 5).'),
      svgPic('Forward and inverse', 'You already have the forward direction. This step goes the other way.', SVG_FWD),
      word('Four unknowns', 'The submarine\'s start time was known. A quake\'s is not. So there are four unknowns: x, y, depth z and the **origin time** t0. Each station gives one equation: **arrival = t0 + distance ÷ speed**. Four unknowns need at least four stations.'),
      board('A predicted arrival', ['source (0, 0, 10 km deep), station (24, 0, 0)', 'distance = √(24² + 10²) = 26 km', 'travel = 26 ÷ 6 = 4.33 s', 'with t0 = 2 s: arrival = 6.33 s']),
      turnN('Origin time **1.5 s**, distance **30 km**, speed **6 km/s**. When does the wave arrive, in seconds?', 6.5, 0.001, '1.5 + 30 ÷ 6 = **6.5 s**.'),
    ] },
    { title: 'Residuals and the misfit', subject: 'Statistics', screens: [
      recall('From Project 5', 'A **residual** is how far one equation misses. **Least squares** picks the answer with the smallest sum of squared residuals (Find the Submarine, Go further: rescue).'),
      play('Find the brightest spot', 'Move your guess until the bars shrink.', 'n4p2_locate'),
      word('The best start time', 'For any trial position, the best origin time has a shortcut: work out **observed − travel time** at each station and take the **average**.'),
      board('Example', ['observed: 5.3, 6.1, 7.4 s', 'travel times for your guess: 4.2, 5.0, 6.4 s', 'differences: 1.1, 1.1, 1.0', 'best t0 = 3.2 ÷ 3 = 1.067 s']),
      turnN('Four residuals: **0.2, −0.1, 0.3, −0.2** s. What is the misfit (sum of squares)?', 0.18, 0.001, '0.04 + 0.01 + 0.09 + 0.04 = **0.18**.'),
    ] },
    { title: 'Improving a guess, step by step', subject: 'Maths', screens: [
      recall('From Project 3', '**Newton\'s method**: from a guess, use the slope to jump closer, and repeat (Dodge the Debris, step 3).'),
      word('Sensitivities', 'Ask: if the source moves 1 km in x, how much does a station\'s arrival change? For the straight-line distance d to a station at xᵢ: **∂t/∂x = (x − xᵢ) ÷ (v × d)**. The same for y and z, and 1 for t0.'),
      board('Example', ['source (0, 0, 10), station (24, 0, 0), v = 6, d = 26', '∂t/∂x = (0 − 24) ÷ (6 × 26) = −0.154 s per km', 'move 1 km towards the station: 0.154 s earlier']),
      word('Gauss-Newton', 'One row per station: [∂t/∂x, ∂t/∂y, ∂t/∂z, 1]. Solve rows × correction = residuals by least squares, add the correction to the guess, and repeat until the correction is tiny. This is **Gauss-Newton**: Newton\'s method for many unknowns.'),
      code('Least squares in Julia', 'Generic: a straight line through three points. With more rows than columns, {{A \\ b}} gives the least-squares answer.', 'A = [1.0 0.0; 1.0 1.0; 1.0 2.0]   # columns: 1, x\nb = [1.1, 2.9, 5.0]\ncoef = A \\ b        # [1.05, 1.95]'),
      turnN('Source **(0, 0, 6)**, station **(0, 8, 0)**, v = **6 km/s**. What is ∂t/∂y, in seconds per km?', -0.1333, 0.001, 'd = √(8² + 6²) = 10. (0 − 8) ÷ (6 × 10) = **−0.1333**.'),
    ] },
    { title: 'Depth, and judging 50 quakes', subject: 'Statistics', screens: [
      play('Deeper and earlier', 'Move the trial depth away from 10 km.', 'n4p2_depth'),
      word('A trade-off', 'Seen only from the surface, a deeper quake that started a little earlier gives almost the same arrival times. The data can barely tell them apart. That is a **trade-off**, and it is why depth error usually dominates.'),
      board('Numbers from the picture', ['stations 30 to 60 km away, true depth 10 km', 'try 14 km: best start 0.18 s earlier', 'typical residual: 0.044 s, smaller than a 0.05 s pick error', 'add a station 3 km away: 0.19 s, easy to spot']),
      recall('From Project 2', 'Report a spread with **percentiles**: the median is the middle value once sorted (Blood Over the Ridge, Go further: thousand flights).'),
      board('Report a distribution', ['run 50 quakes with known sources', 'location error for each', 'report the median and the 90th percentile', 'repeat with 4, 5, 6 ... stations']),
      turnN('Nine location errors in km: **1.2, 0.8, 3.5, 2.1, 0.6, 1.9, 4.8, 1.4, 2.6**. What is the median?', 1.9, 0, 'Sorted: 0.6, 0.8, 1.2, 1.4, 1.9, 2.1, 2.6, 3.5, 4.8. The middle (5th) is **1.9 km**.'),
    ] },
  ],
  // Step 8: build the warning timeline
  [
    { title: 'Counting the seconds', subject: 'Science', screens: [
      ev('A text before the noise', 'A crowd at the far end of a long street gets a text: "a lorry is coming". The text arrives almost at once; the lorry takes a minute. That minute is the warning.'),
      word('Alert time', 'The alert can go out only once enough stations have picked the P wave, say four, and the computer has located the quake. **Alert time = P travel time to the 4th station + processing time.**'),
      board('Example: depth 10 km', ['4th station 20 km away: √(20² + 10²) = 22.36 km', 'P: 22.36 ÷ 6 = 3.73 s', 'plus 2 s processing: alert at 5.73 s', 'city 100 km away: S at √(100² + 10²) ÷ 3.5 = 28.71 s', 'warning: 28.71 − 5.73 = 23.0 s']),
      recall('From Project 1', 'f-strings put numbers in text: {{f\'{x:.1f}\'}} shows one decimal place (Nobody Is Flying It, step 8).'),
      code('A table in Python', 'Generic numbers. {{:<10}} pads a name to 10 characters so columns line up.', "rows = [('Ashby', 12.4), ('Brook', 3.1)]\nfor name, secs in rows:\n    print(f'{name:<10}{secs:6.1f} s')"),
      turnN('Same quake and alert (**5.73 s**). A city **60 km** from the epicentre. How many seconds of warning?', 11.65, 0.05, 'S: √(60² + 10²) ÷ 3.5 = 60.83 ÷ 3.5 = 17.38 s. 17.38 − 5.73 = **11.65 s**.'),
    ] },
    { title: 'The blind zone', subject: 'Science', screens: [
      play('The whole timeline', 'Move the city in towards the quake.', 'n4p2_timeline'),
      word('Blind zone', 'Close to the quake the S wave arrives **before** the alert. Those places get no warning at all. The area is the **blind zone**. Every real early-warning system has one.'),
      board('How big is it?', ['the S wave has 5.73 s before the alert', 'in that time it travels 3.5 × 5.73 = 20.04 km', 'take off the depth: √(20.04² − 10²)', 'blind zone radius = 17.4 km']),
      word('Say it plainly', 'Report the blind zone next to the warning times. Leaving it out would make the system look better than it is, and the people nearest the quake are the ones it fails.'),
      turnN('Alert at **8 s**, S speed **3.5 km/s**, depth **10 km**. What is the blind zone radius, in km?', 26.15, 0.05, '3.5 × 8 = 28 km. √(28² − 10²) = √684 = **26.15 km**.'),
    ] },
  ],
  // Step 9: build the 3D volume animation and write it up
  [
    { title: 'Looking inside a block of ground', subject: 'Programming', screens: [
      ev('Fog', 'In light fog you see the trees nearby and dimly the ones behind. Thick patches hide what is behind them. A volume picture works like coloured fog.'),
      word('Volume rendering', 'Drawing a whole 3D block of numbers as coloured fog is **volume rendering**. Each value gets a colour and an **opacity**: how see-through it is. Make quiet ground see-through and strong waves solid, or the block is just a brick.'),
      play('See-through where it is quiet', 'Move the cut-off.', 'n4p2_opacity'),
      word('A colour map with a middle', 'The field is positive and negative. Use a colour map that is white or clear at zero, red one way and blue the other, with limits the same size each side: **clim = (−a, a)**.'),
      code('Volume and animation in PyVista', 'Generic. The opacity list runs from the lowest value to the highest: solid, clear in the middle, solid. {{write_frame}} adds one picture to the GIF.', "import pyvista as pv\ngrid = pv.ImageData(dimensions=field.shape)\ngrid.point_data['p'] = field.ravel(order='F')\npl = pv.Plotter(off_screen=True)\npl.add_volume(grid, scalars='p', cmap='coolwarm', clim=(-a, a), opacity=[1, 0.5, 0, 0.5, 1])\npl.open_gif('wave.gif')\npl.write_frame()"),
      board('How long is the film?', ['20 s of simulation, a frame every 0.1 s: 200 frames', 'played at 25 frames per second: 8 s of film']),
      turnN('You save a frame every **0.05 s** of a **30 s** simulation and play it at **30** frames per second. How many seconds long is the film?', 20, 0, '30 ÷ 0.05 = 600 frames. 600 ÷ 30 = **20 s**.'),
    ] },
    { title: 'Writing it up honestly', subject: 'Science', screens: [
      recall('From Project 1', 'A report states the question, the model, **verification** (the code does the maths right), **validation** (the maths fits reality), results with uncertainty, and limits (Nobody Is Flying It, step 10).'),
      word('Your headline', 'The warning timeline is the result: seconds per city, with the blind zone marked. Behind it sit the travel-time test, the dispersion study, the boundary reflection in dB and the location error spread over 50 quakes.'),
      word('Your limits', 'Say what you simplified: an **acoustic** model, not elastic, so S times come from a formula; **layers** instead of real 3D structure; **synthetic** data; a simple picker; and the grid\'s speed error.'),
      turnR('Your model is acoustic. Why must the README say so clearly?', 'Real early warning rests on the P and S waves being separate. An acoustic grid only makes the P-like wave, so your S arrivals and warning times depend on an assumed S speed, not on the simulation.'),
    ] },
  ],
];
