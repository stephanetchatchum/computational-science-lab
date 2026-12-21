/**
 * Build tasks for project n4p2 (How Many Seconds Can You Buy?): TASKS[i] splits guide step i into small task cards
 * (same order as the guide's steps). Written to the rules in docs/TASKS.md: every main-path card starts with
 * "What we want" (goal), then one idea at a time (how), and says what every name in the pattern is (names).
 *
 * One week, about ten hours: the main path is guide steps 1, 2, 3, 5, 6, 7, 8, 9 (pages 1 to 8). Guide step 4
 * (the dispersion study) is an optional Go further step (src/content/v3/extras/n4p2.ts), called by name:
 * "Go further: dispersion". Card text uses page numbers. The dispersion test moved out of page 2 into that step.
 *
 * The guide gives no code or test file, so the cards fix one design and keep its names in every step:
 * Julia in src/*.jl (met in Project 12), Python in py/*.py. Units: the solver works in metres and seconds,
 * the stations, the inversion and the viewer in kilometres.
 *
 * Names used across the steps (keep them the same everywhere):
 *   src/wave.jl       ricker, max_dt, step_wave!, run_wave (sponge=, snap_every=), peak_time; apparent_speed (Go further)
 *   src/boundary.jl   sponge_profile, apply_sponge!, reflection_db
 *   src/stations.jl   layer_speed, layered_c, QUAKE, STATIONS, cell, sta_lta, pick
 *   src/invert.jl     travel, locate
 *   py/view.py        BLOCK, QUAKE, STATIONS, CITY, load_frame;  py/timeline.py  CITIES, alert;  py/figures.py  the plots
 *
 * Julia was not installable where these cards were written, so every check number comes from a NumPy reference
 * that runs exactly the same scheme (same grid, same stencil, same source timing, same sponge, same picker, same
 * Gauss-Newton) and is pinned in tests/tasks_n4p2.test.ts. Numbers that depend on random numbers (the 50-quake
 * study) are given as ranges seen over several seeds, because Julia's random numbers differ from NumPy's.
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const GIT = (msg: string, files = 'src/ test/ py/'): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'The terminal, in the project folder.',
  pattern: `git add ${files}\ngit commit -m "${msg}"\ngit push`,
  check: '{{git status}} afterwards says **nothing to commit**. Never add **.venv** or the big files in **data/snaps**.',
});

const RUN_TESTS = 'julia test/test_wave.jl';

export const TASKS: BuildTask[][] = [
  // Step 1 (page 1): put the ground and the stations on screen
  [
    {
      task: 'Make the project folders and empty files from the guide\'s list, plus **data** and **py/figures.py**.',
      where: 'A new project folder, **how-many-seconds**, with its own **.venv** switched on.',
      pattern: 'mkdir src test py figures data\ntouch src/wave.jl src/boundary.jl src/stations.jl src/invert.jl\ntouch test/test_wave.jl py/view.py py/timeline.py py/figures.py',
      patternNote: 'Pure setup, copy it. **py/figures.py** is not in the guide\'s list: it draws the seismogram (step 5) and the station-count plot (step 6) from numbers Julia saves, so you need no plotting package in Julia.',
      check: '{{ls src}} lists **boundary.jl  invert.jl  stations.jl  wave.jl**. {{ls py}} lists **figures.py  timeline.py  view.py**.',
    },
    {
      task: 'Install the Python packages: the guide\'s four, plus matplotlib for the figures.',
      where: 'The terminal, with **(.venv)** showing.',
      pattern: 'pip install numpy scipy pyvista pytest matplotlib',
      patternNote: 'Pure setup, copy it. Julia needs no extra packages in this project: {{Test}}, {{LinearAlgebra}}, {{Statistics}}, {{Random}}, {{Printf}} and {{DelimitedFiles}} come with it.',
      check: '{{python -c "import pyvista, matplotlib; print(\'ok\')"}} prints **ok**. {{julia --version}} prints a version (you installed Julia in Project 12).',
    },
    {
      task: 'At the top of **view.py**, write the units comment and the layout.',
      goal: 'One layout that every later number comes from: a block of ground **80 × 80 km** and **50 km** deep, a quake **10 km** down, seven seismic stations on top, and the city of Kelby on the east edge, **50 km** from the point above the quake.',
      how: [
        'Units are **kilometres**. x points east, y north, z **up**, and the surface is z = 0, so anything underground has a **negative** z.',
        '{{BLOCK}} is the box as (x min, x max, y min, y max, z min, z max): the order PyVista wants for a box.',
        '{{STATIONS}} is a dictionary: a letter for each station, and its (x, y) on the surface.',
        'Copy the numbers exactly: every check in this project uses them, and **stations.jl** repeats them in step 5.',
      ],
      where: '**py/view.py**, the first lines.',
      pattern: "# UNITS: km. x east, y north, z up; the surface is z = 0, so depth is negative.\nBLOCK = (0, 80, 0, 80, -50, 0)          # x min, x max, y min, y max, z min, z max\nQUAKE = (30, 40, -10)                    # 10 km deep below (30, 40)\nSTATIONS = {'A': (34, 43), 'B': (22, 36), 'C': (40, 28), 'D': (18, 56),\n            'E': (52, 50), 'F': (30, 66), 'G': (60, 20)}\nCITY = ('Kelby', 80, 40)                 # on the east edge of the block",
      patternNote: 'Pure setup: this is the layout itself, so copy it as it is.',
      check: '{{python py/view.py}} runs and prints nothing: nothing is drawn yet.',
    },
    {
      task: 'Draw the block of ground as a see-through box, and the quake as a small ball inside it.',
      goal: 'A first picture: a glass block of ground with a gold ball **10 km** under the surface where the quake starts. See-through, so you can see the ball inside.',
      how: [
        'A {{pv.Plotter()}} is the window; {{add_mesh}} puts a shape in it; {{show()}} opens it. The lesson showed this.',
        '{{pv.Box(bounds=...)}} takes the six numbers of {{BLOCK}}. {{opacity=0.2}} makes it 80% see-through.',
        '{{pv.Sphere(center=...)}} takes the three numbers of {{QUAKE}}. Make the radius **1.5** km, or a ball in an 80 km block is too small to find.',
      ],
      where: '**py/view.py**, under the layout. {{import pyvista as pv}} at the top.',
      pattern: "p = pv.Plotter()\np.add_mesh(pv.Box(bounds=(-10, 10, -10, 10, -8, 0)), color='tan', opacity=0.25)\np.add_mesh(pv.Sphere(radius=0.6, center=(2, 3, -5)), color='gold')\np.show()",
      names: [['(-10, 10, -10, 10, -8, 0)', 'your {{BLOCK}}'], ['(2, 3, -5)', 'your {{QUAKE}}'], ['radius=0.6', '{{radius=1.5}}']],
      check: '{{python py/view.py}} opens a tan box 80 km wide and 50 km deep with a gold ball 10 km below the top.',
      hints: ["{{p.add_mesh(pv.Box(bounds=BLOCK), color='tan', opacity=0.2)}} and {{p.add_mesh(pv.Sphere(radius=1.5, center=QUAKE), color='gold')}}."],
      mistakes: [['**The ball sits above the box**', 'You gave the depth as +10. Down is negative here: {{(30, 40, -10)}}.']],
    },
    {
      task: 'Put the seven stations on the surface as blue cones, with their letters above them.',
      goal: 'Seven markers on the ground that you can tell apart, so later you can watch each one trigger as the wave reaches it.',
      how: [
        'Loop over {{STATIONS.items()}}: each item gives a letter and an (x, y).',
        'A cone pointing down ({{direction=(0, 0, -1)}}) looks like a pin stuck in the ground. Make it about **2** km tall so it shows at this size, and put its centre half its height above the surface (z = 1).',
        '{{add_point_labels}} wants two lists of the same length: the points, and the strings. Put the labels at z = 3, just above the cones.',
      ],
      where: '**py/view.py**, before {{p.show()}}.',
      pattern: "for name, (x, y) in SHOPS.items():\n    p.add_mesh(pv.Cone(center=(x, y, 0.5), direction=(0, 0, -1), height=1, radius=0.5), color='steelblue')\np.add_point_labels([(x, y, 2) for x, y in SHOPS.values()], list(SHOPS.keys()))",
      names: [['SHOPS', 'your {{STATIONS}}'], ['center=(x, y, 0.5), height=1, radius=0.5', '{{center=(x, y, 1)}}, {{height=2}}, {{radius=1}}'], ['(x, y, 2)', '{{(x, y, 3)}}']],
      check: 'Seven blue cones on top of the box, letters A to G above them.',
      mistakes: [['**No labels appear**', '{{add_point_labels}} wants a list of points and a list of strings of the same length. Pass {{list(STATIONS.keys())}}, not the dictionary.']],
    },
    {
      task: 'Put the city on the east edge as a red block with its name.',
      goal: 'The thing you are protecting. Kelby is **50 km** east of the point above the quake: the warning is the time between the alert and the shaking reaching it.',
      how: [
        '{{pv.Cube}} takes a centre and three side lengths. A **4 × 4 × 2** km block standing on the surface has its centre at z = 1.',
        '{{CITY}} holds the name and the position: {{name, cx, cy = CITY}} unpacks it.',
        'Label it the same way as the stations, with a list of one point and a list of one name.',
      ],
      where: '**py/view.py**, before {{p.show()}}.',
      pattern: "label, hx, hy = HOUSE\np.add_mesh(pv.Cube(center=(hx, hy, 1), x_length=4, y_length=4, z_length=2), color='green')\np.add_point_labels([(hx, hy, 3)], [label])",
      names: [['HOUSE', 'your {{CITY}}'], ['label, hx, hy', 'the name and (80, 40)'], ["color='green'", "{{color='red'}}"]],
      check: 'A red block with **Kelby** above it on the east edge, level with the quake.',
    },
    {
      task: 'Check with numbers that the city is **behind** the near stations.',
      goal: 'A warning is possible only if stations near the quake feel it well before the city does. Print each station\'s distance along the ground from the epicentre (the point above the quake), nearest first, and compare with Kelby\'s **50 km**.',
      how: [
        'The distance along the ground is Pythagoras with two gaps: {{math.hypot(x - 30, y - 40)}}. (Depth comes in later, in step 5.)',
        '{{sorted(..., key=...)}} sorts the stations by that distance, so the nearest prints first.',
      ],
      where: '**py/view.py**, before {{p.show()}}. {{import math}} at the top.',
      pattern: "for name, (x, y) in sorted(TOWNS.items(), key=lambda s: math.hypot(s[1][0] - 1, s[1][1] - 2)):\n    print(name, round(math.hypot(x - 1, y - 2), 1))",
      names: [['TOWNS', 'your {{STATIONS}}'], ['1, 2', 'the epicentre, {{30, 40}}']],
      check: 'Nearest first: A **5.0**, B **8.9**, C **15.6**, D **20.0**, E **24.2**, F **26.0**, G **36.1** km. Kelby is **50.0** km away: every station is nearer than the city, and two (A and B) are within 10 km. That is what makes a warning possible.',
    },
    GIT('Step 1: ground, quake, stations and city on screen', 'py/ src/ test/'),
  ],
  // Step 2 (page 2): write the travel-time check
  [
    {
      task: 'Start **test/test_wave.jl**: load the Test library, include the solver, and open one big test set.',
      where: '**test/test_wave.jl**, the top.',
      pattern: 'using Test\ninclude("../src/wave.jl")\n\n@testset "wave" begin\n\n# your test sets go here\n\nend',
      patternNote: 'Pure setup, copy it. The path in {{include}} is relative to the test file, so the command works from the project folder. The outer {{@testset}} makes Julia run **all** the checks and give one summary; without it Julia stops at the first test set that fails.',
      check: `{{${RUN_TESTS}}} prints a summary with **0** tests and no error.`,
    },
    {
      task: 'By hand first: work out what the travel-time test expects, and the grid that holds it.',
      goal: 'A test you can check on paper. In rock where the wave travels at **6 km/s**, a receiver **60 km** away must be reached in exactly **10 s**. Your solver passes if it gets within 1%.',
      how: [
        'Time = distance ÷ speed: 60 ÷ 6 = 10.0 s. 1% of 10 s is 0.1 s, so anything from 9.9 to 10.1 s passes.',
        'The grid has cells **400 m** wide. 60 km = 60,000 m, and 60,000 ÷ 400 = 150 cells between the source and the receiver.',
        'The source is not a sudden bang: it rises and peaks **3 s** after the start (the test sets that). So the peak reaches the receiver at 3 + 10 = **13 s** on the clock, and the test subtracts the 3 s.',
      ],
      check: '**10.0 s**, so the test passes from **9.9 to 10.1 s**. On a grid with 400 m cells, 60 km is **150 cells**.',
    },
    {
      task: 'Paste the travel-time test inside the outer test set.',
      goal: 'The one check everything in this project rests on: a wave on your grid must arrive when distance ÷ speed says.',
      how: [
        'The source is at cell 26 and the receiver at cell 176 on the same line: 150 cells apart, 60 km.',
        '{{peak_time}} only looks between 12 and 14 s, where the direct wave must be. Later peaks are echoes off the grid\'s walls (step 4 deals with those).',
        'You write {{run_wave}} and {{peak_time}} in step 3. Until then the test cannot run.',
      ],
      where: '**test/test_wave.jl**, between {{@testset "wave" begin}} and its {{end}}.',
      pattern: `@testset "travel time: 60 km at 6 km/s takes 10 s" begin
    c = fill(6000.0, 151)                  # 151 cells deep, 6 km/s everywhere
    traces, _ = run_wave(c, 201, 151; dx=400.0, dt=0.03, nsteps=500,
                         src=(26, 76, 76), recs=[(176, 76, 76)], f=0.5)
    t0 = 1.5 / 0.5                         # the source peaks 3 s after the start
    arrival = peak_time(traces[:, 1], 0.03, t0 + 9.0, t0 + 11.0) - t0
    @test isapprox(arrival, 10.0; rtol=0.01)
end`,
      patternNote: 'The guide gives no test code, so this is it: copy it exactly.',
    },
    {
      task: 'Run the test. It errors, because no solver exists yet.',
      goal: 'See the test fail first, for the right reason: the function it calls does not exist. When it passes in step 3, you know your code made it pass.',
      how: [
        'Julia counts a test set that crashes as **errored**, not failed: it never reached the {{@test}} line.',
        'The message names the first missing function, {{run_wave}}.',
      ],
      where: 'The terminal, in the project folder.',
      pattern: RUN_TESTS,
      check: 'The summary shows **1 errored**, with **UndefVarError: `run_wave` not defined**, then **Some tests did not pass: 0 passed, 0 failed, 1 errored, 0 broken**. That is the right start.',
      mistakes: [['**could not open file .../src/wave.jl**', 'The file does not exist or you ran from another folder. Run from the project folder, and make sure step 1 created **src/wave.jl** (empty is fine).']],
    },
    GIT('Step 2: travel-time test (failing)'),
  ],
  // Step 3 (page 3): write the 3D acoustic solver
  [
    {
      task: 'Write {{ricker(t, f)}}: the source kick, with peak frequency f and its peak at t = 0.',
      goal: 'A source whose pitch you know. The Ricker wavelet is one sharp bump with a dip each side; at t = 0 it is exactly **1**, and its main frequency is f. The quake in step 5 uses f = **0.5 Hz**.',
      how: [
        'The formula from the lesson: **(1 − 2a) × e^(−a)**, with **a = (π f t)²**.',
        'In Julia a one-line function is {{name(args) = expression}}, and {{pi}} is built in.',
      ],
      where: '**src/wave.jl**, at the top.',
      pattern: 'bump(t, w) = exp(-(t / w)^2)     # a one-line Julia function',
      names: [['bump(t, w)', '{{ricker(t, f)}}'], ['exp(-(t / w)^2)', 'the Ricker formula above']],
      check: 'In the Julia prompt after {{include("src/wave.jl")}}: {{ricker(0, 4)}} is **1.0** and {{ricker(0.1, 5)}} is **−0.33369**.',
      hints: ['Work out {{a = (pi * f * t)^2}} first, then the formula.', '{{ricker(t, f) = (1 - 2 * (pi * f * t)^2) * exp(-(pi * f * t)^2)}}'],
    },
    {
      task: 'Write {{max_dt(dx, c)}}: the largest stable time step in 3D.',
      goal: 'A time step too big makes the scheme explode. The lesson\'s 3D limit is **dt ≤ dx ÷ (c √3)**. Writing it as a function lets you check every grid you use.',
      how: [
        'In one step the wave must not jump past a cell. In 3D the limit has a √3 in it, because a cell has neighbours in three directions.',
        'The test grid uses dx = 400 m, c = 6,000 m/s and dt = 0.03 s. The number c dt ÷ dx (here 0.45) must stay below 1 ÷ √3 = 0.577.',
      ],
      where: '**src/wave.jl**, under {{ricker}}.',
      pattern: 'cfl_limit(h, v) = h / (v * sqrt(2))   # the 2D version',
      names: [['cfl_limit(h, v)', '{{max_dt(dx, c)}}'], ['sqrt(2)', '{{sqrt(3)}}: three dimensions']],
      check: '{{max_dt(100, 6000)}} is **0.009623** (the lesson\'s example). {{max_dt(400, 6000)}} is **0.03849**, so the test\'s dt = 0.03 is safe: c dt ÷ dx = **0.45**, below 0.577.',
      hints: ['{{max_dt(dx, c) = dx / (c * sqrt(3))}}'],
    },
    {
      task: 'Write {{step_wave!(pnew, p, pold, r2)}}: one time step for every point inside the grid.',
      goal: 'The heart of the solver. From the field now ({{p}}) and one step ago ({{pold}}), work out the field one step later ({{pnew}}) at every point that is not on the edge.',
      how: [
        'For each point: add its **six** neighbours (left, right, front, back, up, down) and take away 6 × the point itself. That is the lesson\'s 3D Laplacian.',
        'Then the lesson\'s update: **new = 2 × now − old + r2 × that**.',
        '{{r2}} is a list with one number per depth level k: (c dt ÷ dx)². Speed can change with depth (the layers in step 5), so {{r2[k]}}.',
        'The {{!}} in the name is a Julia habit: it says "this function changes its first argument".',
        '**The catch:** Julia stores i fastest in memory. Put k first in the {{for}} line so i is the innermost loop, or the run is many times slower.',
      ],
      where: '**src/wave.jl**, under {{max_dt}}.',
      pattern: 'for j in 2:ny-1, i in 2:nx-1\n    new[i, j] = 0.25 * (now[i-1, j] + now[i+1, j] + now[i, j-1] + now[i, j+1])\nend',
      names: [['new, now', '{{pnew}}, {{p}} (and {{pold}} for one step ago)'], ['j in 2:ny-1, i in 2:nx-1', '{{k in 2:nz-1, j in 2:ny-1, i in 2:nx-1}}'], ['0.25 * (...)', '{{2 * p[i,j,k] - pold[i,j,k] + r2[k] * lap}}, with {{lap}} the six neighbours minus 6 × the centre']],
      check: 'A 3 × 3 × 3 test: {{p = zeros(3,3,3); p[2,2,2] = 1.0; pn = zeros(3,3,3); step_wave!(pn, p, zeros(3,3,3), fill(0.25, 3)); pn[2,2,2]}} gives **0.5** (2 × 1 − 0 + 0.25 × (0 − 6)).',
      hints: ['{{nx, ny, nz = size(p)}}, then {{@inbounds for k in 2:nz-1, j in 2:ny-1, i in 2:nx-1}}.', '{{lap = p[i-1,j,k] + p[i+1,j,k] + p[i,j-1,k] + p[i,j+1,k] + p[i,j,k-1] + p[i,j,k+1] - 6 * p[i,j,k]}} then {{pnew[i,j,k] = 2 * p[i,j,k] - pold[i,j,k] + r2[k] * lap}}.'],
      mistakes: [['**The run takes minutes instead of seconds**', 'Your loops are in the slow order ({{for i ..., j ..., k ...}} makes k innermost). Julia stores i fastest: write {{for k in ..., j in ..., i in ...}}.']],
    },
    {
      task: 'Write {{run_wave(c, nx, ny; dx, dt, nsteps, src, recs, f, sponge=nothing)}}: the whole run.',
      goal: 'Run the wave for {{nsteps}} steps, kick it at the source, and record the field at every receiver, like a seismometer. Return the recordings and the last field.',
      how: [
        'Keep **three** levels (old, now, new), never the whole history: the test grid is 201 × 151 × 151 cells, **37 MB** per level, about 110 MB for three.',
        'Each step: {{step_wave!}}, then add the kick {{dt^2 * ricker(n * dt - t0, f)}} at {{pnew[src...]}}, with {{t0 = 1.5 / f}} so the source starts gently and peaks at t0.',
        'Then save {{pnew[r...]}} for each receiver into {{traces[n, m]}}, then move the levels along: {{pold, p, pnew = p, pnew, pold}}.',
        '{{c}} is the list of speeds by depth, so {{nz = length(c)}} and {{r2 = (c .* dt ./ dx) .^ 2}}. Leave {{sponge}} unused until step 4.',
      ],
      where: '**src/wave.jl**, under {{step_wave!}}.',
      pattern: 'temps = zeros(nx, ny)\ntrace = zeros(nsteps)\nfor n in 1:nsteps\n    update!(temps)\n    trace[n] = temps[5, 5]\nend',
      names: [['temps', 'your three levels {{pold, p, pnew}}, each {{zeros(nx, ny, nz)}}'], ['update!(temps)', '{{step_wave!(pnew, p, pold, r2)}}, then the kick'], ['trace[n] = temps[5, 5]', 'one column per receiver: {{traces[n, m] = pnew[r...]}}']],
      check: '{{traces}} comes back with size **(500, 1)** for the test\'s one receiver.',
      hints: ['{{src...}} unpacks the tuple (26, 76, 76) into three indices.', '{{traces = zeros(nsteps, length(recs))}}, and inside the loop {{for (m, r) in enumerate(recs); traces[n, m] = pnew[r...]; end}}. End with {{return traces, p}}.'],
      mistakes: [
        ['**Every value is exactly 0**', 'You added the kick to {{p}} after the swap, or used {{t0}} so large the source has not started. Add it to {{pnew}} right after {{step_wave!}}.'],
        ['**The run eats all your memory**', 'You are keeping every step ({{push!}} of whole fields). Keep three levels and swap them: the lesson\'s 64 GB against 128 MB.'],
      ],
    },
    {
      task: 'Write {{peak_time(x, dt, tlo, thi)}}: the time of the biggest value of a trace between tlo and thi.',
      goal: 'Turn a recording into one arrival time. Find the biggest wiggle inside a time window, then refine it between samples with a parabola, so the answer is not stuck on the 0.03 s sample grid.',
      how: [
        'Sample n of a trace is at time n × dt, so the window is the indices from {{ceil(Int, tlo / dt)}} to {{floor(Int, thi / dt)}}.',
        'Search **only** the window: later peaks can be bigger, because echoes off the walls add up.',
        'A parabola through the top sample and its two neighbours says how far the true top is from it, as a fraction of a sample: that is {{d}} in the pattern.',
      ],
      where: '**src/wave.jl**, at the bottom.',
      pattern: 'i = argmax(x)                  # index of the biggest value\nd = 0.5 * (x[i-1] - x[i+1]) / (x[i-1] - 2x[i] + x[i+1])   # how far the true top is from i, in samples',
      names: [['argmax(x)', 'the biggest inside the window: {{w[argmax(x[w])]}}'], ['d', 'the same line, then {{return (i + d) * dt}}']],
      check: 'Run the test\'s grid by hand: the peak is at **13.0067 s**, so the arrival is 13.0067 − 3 = **10.0067 s**: 0.07% late. The peak value is about **2.35e-6** (the size has no meaning; only the time matters).',
      hints: ['{{w = ceil(Int, tlo / dt):floor(Int, thi / dt)}} then {{i = w[argmax(x[w])]}}.', 'After the {{d}} line: {{return (i + d) * dt}}.'],
      mistakes: [['**The arrival comes out near 11.4 s**', 'You searched the whole trace. The biggest peak can be an echo from the walls (four walls\' echoes add up). Search only the window.']],
    },
    {
      task: 'Run the test: the travel-time test passes.',
      goal: 'Proof that your solver moves a wave at the right speed: **10.0067 s** against the **10.0 s** you worked out by hand.',
      how: [
        'The test runs a 500-step wave on a grid of 4.6 million cells, so it takes a few seconds.',
        'When every test passes, Julia prints a **Test Summary** table with a Pass column instead of an error.',
      ],
      pattern: RUN_TESTS,
      check: '**1 passed**: the summary shows **Pass 1, Total 1** for **wave**.',
      mistakes: [['**MethodError: no method matching run_wave(...)**', 'The names after the {{;}} are keywords, so they must be spelt exactly {{dx, dt, nsteps, src, recs, f}}, with the semicolon before them in your {{function}} line.']],
    },
    GIT('Step 3: 3D acoustic solver passes the travel-time test'),
  ],
  // Step 4 (Go further: dispersion): measure numerical dispersion
  [
    {
      task: 'Paste the dispersion test into the outer test set.',
      goal: 'You already have {{run_wave}} and {{peak_time}} from step 3, and the travel-time test passing. This Go further step measures how fine the grid must be before you can believe the arrival times. It starts with the test: the speed error at 16 points per wavelength must be smaller than at 8.',
      where: '**test/test_wave.jl**, under the test sets you have, still inside the outer one.',
      pattern: `@testset "speed error shrinks with points per wavelength" begin
    err8 = abs(apparent_speed(8) - 6000) / 6000
    err16 = abs(apparent_speed(16) - 6000) / 6000
    @test err16 < err8 / 1.5
    @test err16 < 0.02
end`,
      patternNote: 'Copy it. Running it now errors with **UndefVarError: `apparent_speed` not defined**: you write that next.',
    },
    {
      task: 'Write {{apparent_speed(ppw)}}: on a grid with 100 m cells and c = 6,000 m/s, send a pulse with that many points per wavelength past two receivers 4 wavelengths apart, and return distance ÷ time difference.',
      where: '**src/wave.jl**, under {{peak_time}}.',
      pattern: "L = ppw                         # one wavelength, in cells\nnx, ny = 12L + 1, 6L + 1        # the box grows with the wavelength\nsrc = (2L + 1, 3L + 1, 3L + 1)\nrecs = [(6L + 1, 3L + 1, 3L + 1), (10L + 1, 3L + 1, 3L + 1)]",
      patternNote: 'Copy this geometry: walls 3 wavelengths to the side keep their echoes out of the windows. Then {{dt = 0.5 * dx / c}} (C = 0.5, as in the lesson), {{f = c / (ppw * dx)}}, {{nsteps = 22L}}, and window each receiver ±half a period ({{0.5 / f}}) around {{t0 + distance / c}}.',
      check: '{{apparent_speed(8)}} is about **5884 m/s** (1.93% slow) and {{apparent_speed(16)}} about **5941 m/s** (0.98% slow).',
      hints: ['Expected times: {{e1 = t0 + 4L * dx / c}} and {{e2 = t0 + 8L * dx / c}}.', '{{t1 = peak_time(traces[:, 1], dt, e1 - 0.5 / f, e1 + 0.5 / f)}}, the same for {{t2}}, then {{return 4L * dx / (t2 - t1)}}.'],
      mistakes: [['**The speed comes out far above 6000**', 'A window is wrong, so a wall echo is picked. Check each window is centred on its own receiver\'s expected time.']],
    },
    {
      task: 'Run the tests.',
      pattern: RUN_TESTS,
      check: '**4 passed** after the whole main path: the travel-time and sponge tests, plus two in the dispersion set. (**3 passed** if you do this straight after step 3, before the sponge test exists.)',
    },
    {
      task: 'Make **wave.jl** runnable: when run as a program, measure 4, 8, 16 and 32 points per wavelength, print the % error, and save them to **figures/dispersion.csv**.',
      where: '**src/wave.jl**, at the very bottom, inside a block that runs only when the file is run, never when the tests include it.',
      pattern: 'using DelimitedFiles\n\nif abspath(PROGRAM_FILE) == @__FILE__\n    rows = [(g, 100 * g^2) for g in [1, 2, 3]]\n    writedlm("figures/table.csv", rows, \',\')\nend',
      patternNote: 'Julia\'s version of Python\'s {{if __name__ == \'__main__\':}}. Put {{using DelimitedFiles}} at the top of the file. Each row is {{(ppw, error in %)}}.',
      check: '{{julia src/wave.jl}}: 8 → **1.93%**, 16 → **0.98%**, 32 → **0.30%** slow. The 32 run is the big one (385 × 193 × 193 cells): about half a minute and 350 MB. 4 gives about **3.2%**, but look at that trace: the pulse has broken into zigzags from cell to cell, so there is no clean peak to time.',
      mistakes: [['**The tests now take ages**', 'Your loop is outside the {{if abspath(PROGRAM_FILE) == @__FILE__}} block, so it runs every time the test file includes **wave.jl**.']],
    },
    {
      task: 'Plot the speed error against points per wavelength on log-log axes, with the lesson\'s slope-−2 line for comparison, and save it.',
      where: '**py/figures.py**, under the plots you already have. Run {{python py/figures.py}}.',
      pattern: "import numpy as np, matplotlib.pyplot as plt\nd = np.loadtxt('figures/table.csv', delimiter=',')\nplt.loglog(d[:, 0], d[:, 1], 'o-')\nplt.savefig('figures/table.png', dpi=150)",
      patternNote: 'Yours reads **figures/dispersion.csv**, in a new {{plt.figure()}}. For the reference line, plot {{1.946 * (8 / g)**2}} for g from 4 to 32, dashed, labelled "second order".',
      check: '**figures/dispersion.png**: three points (8, 16, 32) falling steeply. 8 to 16 drops by about **2×** (1.93 → 0.98), 16 to 32 by about **3.3×** (0.98 → 0.30): steeper and steeper towards the slope −2 line. Leave the 4 point out of the fit and say why.',
    },
    {
      task: 'Choose your resolution and write the sentence with numbers. The quake grid in step 5 uses 500 m cells and a 0.5 Hz source.',
      check: 'At the peak frequency, 5,800 ÷ 0.5 ÷ 500 = **23** points per wavelength, between your 16 (0.98%) and 32 (0.30%) runs, so under 1% slow. For the station 37 km away that is under 6.5 s × 0.01 = **0.06 s** late. The shortest wave (2.5 × f = 1.25 Hz) gets only **9.3** points: that is the honest limit to state. Add the table and the figure to your README under a **Go further: dispersion** heading.',
      mistakes: [['**The guide says 10 points per wavelength is the rule**', 'The guide marks it UNVERIFIED and tells you to measure. Your table is the evidence: quote it, not the rule.']],
    },
    GIT('Go further, dispersion: dispersion study', 'src/ test/ py/ figures/'),
  ],
  // Step 5 (page 4): add absorbing boundaries
  [
    {
      task: 'Write {{sponge_profile(n, w, a)}}: one damping factor per cell along one side of the grid.',
      goal: 'A sponge: a band of cells near each wall that quietly shrinks the wave, so it fades out instead of bouncing back. Along one direction, the factor is **1.0** in the middle and falls smoothly over the last **w** cells at each end, to **e^(−a²)** at the wall.',
      how: [
        'Start with {{ones(n)}}: 1.0 means "leave this cell alone".',
        'For a cell k cells into the sponge (k = 1 next to the inside, k = w at the wall) the factor is {{exp(-(a * k / w)^2)}}: the lesson\'s smooth fade.',
        'Set it at **both** ends: index {{w + 1 - k}} at the start and index {{n - w + k}} at the end.',
        'Why so gentle (a = 0.3 makes the wall factor only 0.9139)? It is applied every step, hundreds of times, and a sudden squeeze reflects too.',
      ],
      where: '**src/boundary.jl**.',
      pattern: 'fade = [exp(-(2 * k / n)^2) for k in 0:n]   # 1.0 down to 0.018',
      names: [['2 * k / n', '{{a * k / w}}'], ['for k in 0:n', '{{for k in 1:w}}, writing into both ends of {{g = ones(n)}}']],
      check: '{{g = sponge_profile(101, 30, 0.3)}}: {{g[1]}} and {{g[101]}} are **0.9139**, {{g[30]}} is **0.9999**, {{g[31]}} and {{g[51]}} are **1.0**.',
      hints: ['{{g = ones(n)}}, then {{for k in 1:w}} set the two ends.', '{{v = exp(-(a * k / w)^2); g[w + 1 - k] = v; g[n - w + k] = v}}, and {{return g}} after the loop.'],
    },
    {
      task: 'Write {{apply_sponge!(p, gx, gy, gz)}}: multiply every cell by its three factors.',
      goal: 'Damp the whole field at once. A cell near a corner sits in two or three sponges, so it gets all of their factors multiplied together.',
      how: [
        '{{gx}}, {{gy}}, {{gz}} are three {{sponge_profile}} lists, one per direction.',
        'Cell (i, j, k) is multiplied by {{gx[i] * gy[j] * gz[k]}}. In the middle all three are 1.0, so nothing changes there.',
        'Use the same loop order as {{step_wave!}} (k first), over every cell this time, 1 to n.',
      ],
      where: '**src/boundary.jl**, under {{sponge_profile}}.',
      pattern: 'for j in 1:ny, i in 1:nx\n    img[i, j] *= fx[i] * fy[j]\nend',
      names: [['img', '{{p}}'], ['fx[i] * fy[j]', '{{gx[i] * gy[j] * gz[k]}}, with a third loop for k']],
      check: 'With {{p = ones(3,3,3)}} and all three lists {{[0.5, 1.0, 0.5]}}, {{p[1,1,1]}} becomes **0.125** and {{p[2,2,2]}} stays **1.0**.',
      hints: ['{{nx, ny, nz = size(p)}} then {{for k in 1:nz, j in 1:ny, i in 1:nx}}.', '{{p[i, j, k] *= gx[i] * gy[j] * gz[k]}}'],
    },
    {
      task: 'Use the sponge in {{run_wave}}: when {{sponge}} is given, damp {{pnew}} and {{p}} every step.',
      goal: 'Switch the sponge on with one keyword: {{sponge=(gx, gy, gz)}}. Leave it as {{nothing}} and the solver behaves exactly as before, so the travel-time test must still pass.',
      how: [
        'Put {{include("boundary.jl")}} near the top of **wave.jl**. The path is relative to **wave.jl**, so no **src/**.',
        'Damp inside the loop, right after the source kick and before the swap.',
        '**The catch:** damp **both** {{pnew}} and {{p}}. The scheme uses two levels; damping only the new one makes a jump between them, and the jump itself reflects.',
      ],
      where: '**src/wave.jl**: the {{include}} near the top; the damping inside {{run_wave}}\'s loop.',
      pattern: 'if opts !== nothing\n    apply_sponge!(a, opts...)    # opts is a tuple (gx, gy, gz)\nend',
      names: [['opts', 'your {{sponge}} keyword'], ['apply_sponge!(a, opts...)', 'two lines: one for {{pnew}}, one for {{p}}']],
      check: `{{${RUN_TESTS}}} still gives **1 passed**: with {{sponge=nothing}} nothing changed.`,
      mistakes: [['**UndefVarError: `apply_sponge!` not defined**', 'The {{include("boundary.jl")}} line is missing from **wave.jl** (the path is relative to **wave.jl**, so no **src/**).']],
    },
    {
      task: 'Write {{reflection_db(w, a)}}: how much less energy comes back with a sponge, in decibels.',
      goal: 'A number for how well the sponge works. Fire a pulse in the middle of a cube. At **4 s** the whole pulse is still inside; at **12 s** it should have left. Energy then ÷ energy left, in decibels: the guide asks for at least **30 dB**, a thousand times less.',
      how: [
        'The cube has 41 free cells across, plus {{w}} sponge cells each side: {{n = 41 + 2w}}. The source is in the middle cell, {{h = n ÷ 2 + 1}}.',
        'Energy is the sum of squares of the field, counted only in the sponge-free middle, so the sponge cells do not count.',
        'Run {{run_wave(fill(6000.0, n), n, n; dx=400.0, dt=0.03, nsteps=133, src=(h, h, h), recs=Tuple{Int,Int,Int}[], f=0.5, sponge=(g, g, g))}}: 133 × 0.03 = 4 s. Then again with {{nsteps=400}}: 12 s.',
        'Decibels, from the lesson: {{10 * log10(incident / reflected)}}.',
      ],
      where: '**src/boundary.jl**, at the bottom.',
      pattern: 'n = 41 + 2w                     # 41 free cells across, plus a sponge each side\nh = n ÷ 2 + 1                   # the middle cell\ng = sponge_profile(n, w, a)\nenergy(p) = sum(abs2, p[w+1:end-w, w+1:end-w, w+1:end-w])',
      patternNote: 'Setup for the function: copy these four lines into it, then add the two runs and the return line.',
      check: '{{reflection_db(30, 0.3)}} is **39.9 dB**. With no sponge (pass {{sponge=nothing}} once by hand) the same measure gives only **10.5 dB**: the mirror box keeps the wave.',
      hints: ['{{_, p133 = run_wave(...; nsteps=133, ...)}} and {{_, p400 = run_wave(...; nsteps=400, ...)}}.', '{{return 10 * log10(energy(p133) / energy(p400))}}'],
      mistakes: [['**MethodError about recs**', 'An empty list needs a type: {{Tuple{Int,Int,Int}[]}}, not {{[]}}.']],
    },
    {
      task: 'Paste the sponge test into the outer test set, and run all the tests.',
      goal: 'Lock in the guide\'s target: the sponge must cut the returning energy by at least **30 dB**. Your 39.9 dB passes with room to spare.',
      how: [
        'The test runs two small 4 s and 12 s waves, so the suite now takes a few seconds longer.',
        'With the travel-time test that makes two tests.',
      ],
      where: '**test/test_wave.jl**, a second test set inside the outer one.',
      pattern: '@testset "sponge: at least 30 dB less comes back" begin\n    @test reflection_db(30, 0.3) >= 30\nend',
      patternNote: 'Copy it.',
      check: '**2 passed**.',
    },
    {
      task: 'Try a thinner and a stronger sponge, to see why the ramp matters.',
      goal: 'See that a sponge can fail two ways: too thin to soak the wave up, or so strong that its edge acts like a wall.',
      how: [
        'A wave at 0.5 Hz and 6 km/s is 12 km long: **30** cells of 400 m. A sponge thinner than one wavelength cannot soak it up.',
        'A bigger {{a}} squeezes harder at the wall. Squeeze too suddenly and the squeeze itself reflects.',
      ],
      where: 'The Julia prompt, after {{include("src/wave.jl")}}.',
      pattern: 'reflection_db(20, 0.3)\nreflection_db(30, 0.5)',
      patternNote: 'Two calls to type in: the thin sponge, then the strong one.',
      check: '{{reflection_db(20, 0.3)}} is only **23.7 dB** (too thin), and {{reflection_db(30, 0.5)}} only **23.8 dB** (too strong). Both fail the 30 dB target. Put all three numbers in your README.',
    },
    GIT('Step 4: sponge boundary, 39.9 dB'),
  ],
  // Step 6 (page 5): add layers and record seismograms
  [
    {
      task: 'Write the speed model: {{layer_speed(depth)}} and the list {{layered_c(nz, dx)}}.',
      goal: 'Real ground is layered: rock gets faster with depth. The IASP91 model (Kennett and Engdahl, 1991) has **5,800 m/s** down to 20 km, **6,500 m/s** to 35 km, and **8,040 m/s** below. {{run_wave}} wants one speed per depth level, so {{layered_c}} turns the model into that list.',
      how: [
        'Two cut-offs give three answers. Julia\'s {{cond ? a : b}} picks a if the condition is true, b if not; nest two of them.',
        'Depth is in **metres** here, like the solver.',
        'Level 1 is the surface, and level k is at depth (k − 1) × dx. So on the 500 m grid level 41 is exactly 20 km down, where the second layer starts.',
      ],
      where: '**src/stations.jl**. Start the file with {{include("wave.jl")}} and a comment citing Kennett and Engdahl (1991).',
      pattern: 'band(age) = age < 13 ? "child" : (age < 20 ? "teen" : "adult")',
      names: [['band(age)', '{{layer_speed(depth)}}'], ['13, 20', 'the cut-offs, 20000 and 35000 m'], ['"child", "teen", "adult"', '5800.0, 6500.0, 8040.0']],
      check: '{{layer_speed(10000)}} is **5800**, {{layer_speed(25000)}} is **6500**, {{layer_speed(40000)}} is **8040**. {{c = layered_c(101, 500.0)}}: {{c[40]}} is 5800, {{c[41]}} is **6500** (exactly 20 km), {{c[71]}} is **8040**.',
      hints: ['{{layered_c(nz, dx) = [layer_speed((k - 1) * dx) for k in 1:nz]}}'],
    },
    {
      task: 'Copy the layout from **view.py** into Julia, with a helper that turns kilometres into a cell index.',
      goal: 'The same quake and stations as your picture, on a grid of **500 m** cells. A helper turns any distance in km into the cell it falls in, so the quake 30 km east lands in cell **61**.',
      how: [
        'Depth is **positive** in Julia (it is an index going down), negative in **view.py**.',
        '{{cell(km)}}: km ÷ 0.5 counts the cells, and + 1 because Julia counts from 1. 0 km is cell 1.',
      ],
      where: '**src/stations.jl**, under the speeds.',
      pattern: 'const QUAKE = (30.0, 40.0, 10.0)        # km: x, y, depth (positive down here)\nconst STATIONS = [("A", 34.0, 43.0), ("B", 22.0, 36.0), ("C", 40.0, 28.0), ("D", 18.0, 56.0),\n                  ("E", 52.0, 50.0), ("F", 30.0, 66.0), ("G", 60.0, 20.0)]\ncell(km) = round(Int, km / 0.5) + 1',
      patternNote: 'Pure setup: the layout from step 1, copy it.',
      check: 'The quake cell is {{(cell(30), cell(40), cell(10))}} = **(61, 81, 21)**. Station A is at **(69, 87)**.',
    },
    {
      task: 'Write {{sta_lta(x, nsta, nlta)}}: the short-term over long-term average ratio, with a floor.',
      goal: 'A detector that notices when a trace suddenly gets louder than it has been. The short window (STA, 10 samples) jumps when the wave arrives; the long window (LTA, 100 samples) remembers how quiet it was. Their ratio jumps.',
      how: [
        'At sample n, STA is the mean of {{abs.(x)}} over the last {{nsta}} samples and LTA over the last {{nlta}}. Loop n from {{nlta}} to the end; leave the ratio 0 before that.',
        '**The catch:** a synthetic trace has no noise, so before the wave the LTA is almost 0, and the ratio explodes on tiny numbers.',
        '**The fix:** divide by {{max(lta, floor)}} with {{floor = 1e-3 * maximum(a)}}: a pretend noise level, 1/1000 of the biggest wiggle.',
      ],
      where: '**src/stations.jl**.',
      pattern: 'a = abs.(x)\nsta = sum(a[n-nsta+1:n]) / nsta        # short window ending at sample n\nlta = sum(a[n-nlta+1:n]) / nlta        # long window ending at sample n',
      names: [['sta, lta', 'the same; then {{r[n] = sta / max(lta, floor)}} into a list {{r = zeros(length(x))}}, and {{return r}}']],
      check: 'A made-up trace: {{x = [zeros(200); ones(100)]}}. {{maximum(sta_lta(x, 10, 100))}} is **10.0**: at sample 201 STA is 0.1 and LTA 0.01.',
      mistakes: [['**Every station picks at exactly 3.0 s**', 'You left out the floor: the ratio of two tiny numbers passes 4 as soon as the LTA window is full. Pickers fail quietly.']],
    },
    {
      task: 'Write {{pick(x, dt; nsta=10, nlta=100, threshold=4.0)}}: the time the ratio first passes the threshold.',
      goal: 'The arrival time at a station: the first moment the trace is **4** times louder than before. These times are what the location in step 6 works from.',
      how: [
        'Call {{sta_lta}} with the keywords, then find the first index above the threshold.',
        '{{findfirst(>(threshold), r)}} gives that index, or {{nothing}} if it never happens.',
        'Sample n is at time n × dt. Return {{NaN}} when nothing passes, so a silent station is easy to spot.',
      ],
      where: '**src/stations.jl**, under {{sta_lta}}.',
      pattern: 'i = findfirst(>(100), prices)\ni === nothing ? NaN : i * 0.5',
      names: [['100', '{{threshold}}'], ['prices', 'the ratio list {{r}}'], ['0.5', '{{dt}}']],
      check: 'The same made-up trace: {{pick(x, 0.03)}} is **6.03**: sample 201 × 0.03 s.',
      hints: ['{{r = sta_lta(x, nsta, nlta)}} first.', '{{n = findfirst(>(threshold), r)}} then {{return n === nothing ? NaN : n * dt}}.'],
    },
    {
      task: 'Make **stations.jl** runnable, and run the quake in a **homogeneous** 5,800 m/s block first.',
      goal: 'The quake on the 500 m grid: 80 × 80 × 50 km for **25 s**, the sponge on five sides, and the top left as a free surface that reflects like real ground. All one speed first, so you know exactly when each station should hear it.',
      how: [
        'The grid is 161 × 161 × 101 cells: 80 km ÷ 0.5 + 1 and 50 km ÷ 0.5 + 1. 834 steps of 0.03 s is 25 s.',
        '{{gz[1:30] .= 1.0}} switches the sponge off at the top. The top level stays 0 (a free surface for pressure), so the stations record one level down, at level 2.',
        'dt = 0.03 is below {{max_dt(500, 8040)}} = **0.0359**: safe even in the fastest layer you add next.',
        'The {{if abspath(PROGRAM_FILE) == @__FILE__}} block runs only when you run the file, not when another file includes it.',
      ],
      where: '**src/stations.jl**, inside {{if abspath(PROGRAM_FILE) == @__FILE__}} at the bottom.',
      pattern: 'gx = sponge_profile(161, 30, 0.3)\ngz = sponge_profile(101, 30, 0.3)\ngz[1:30] .= 1.0                     # no sponge at the top: the surface reflects\nrecs = [(cell(x), cell(y), 2) for (_, x, y) in STATIONS]',
      patternNote: 'Setup, copy it. Then {{traces, _ = run_wave(fill(5800.0, 101), 161, 161; dx=500.0, dt=0.03, nsteps=834, src=(61, 81, 21), recs=recs, f=0.5, sponge=(gx, gx, gz))}}.',
      check: '{{julia src/stations.jl}} runs in a few seconds and prints nothing yet. {{traces}} has size **(834, 7)**: one column per station.',
    },
    {
      task: 'Test the picker where you know the answer: print each pick minus the straight-line time.',
      goal: 'In one-speed rock you know when the wave should arrive: slanted distance ÷ 5.8 km/s. If the picker works, every pick minus that time is the **same** number at every station.',
      how: [
        'The slanted distance goes from the quake 10 km down to the station on the surface: Pythagoras with three gaps, {{sqrt((x - 30)^2 + (y - 40)^2 + 10^2)}}.',
        'Pick each column: {{pick(traces[:, m], 0.03)}}.',
        'The difference is not 0, and should not be: the source peaks 3 s after the start, and the picker fires on its rising edge. That delay is the same everywhere.',
      ],
      where: 'Same block, after the run.',
      pattern: 'for (m, (name, x, y)) in enumerate(STATIONS)\n    t = pick(traces[:, m], 0.03)\n    println(name, " ", round(t, digits=2))\nend',
      patternNote: 'Add the difference to the {{println}}: {{t - sqrt((x - 30)^2 + (y - 40)^2 + 10^2) / 5.8}}.',
      check: 'Picks A to G: **3.06, 3.45, 4.35, 4.98, 5.64, 5.91, 7.56 s**. Pick minus distance ÷ speed is **1.11 to 1.15 s** at every station: the same within **0.05 s**. That constant is the source\'s delay; step 6 absorbs it into the origin time.',
      mistakes: [['**The differences grow with distance**', 'You used the distance along the ground. Use the slanted one, with the 10 km depth.']],
    },
    {
      task: 'Run the **layered** model with the same everything, and save its picks to **data/picks.csv**.',
      goal: 'The real input for the location: one row per station with its position and its pick. And a surprise to explain: the layers do not change the first arrivals here.',
      how: [
        'Swap {{fill(5800.0, 101)}} for {{layered_c(101, 500.0)}}. Everything else stays the same.',
        'Put {{using DelimitedFiles}} at the top of **stations.jl**. Each row is {{x, y, pick}}: numbers only, so Python can read it easily.',
        'Why no change? All seven stations are within 37 km. From a 10 km deep source, the wave through the faster rock below only overtakes the direct wave beyond about **120 km**.',
      ],
      where: 'Same block.',
      pattern: 'writedlm("data/scores.csv", [(x, y, t) for (_, x, y, t) in rows], \',\')',
      names: [['data/scores.csv', '**data/picks.csv**'], ['rows', 'your stations with their layered picks']],
      check: 'The layered picks are **the same** as the homogeneous ones, to 0.01 s. Not a bug: say in your README that with this layout the layers change later arrivals, not the first ones.',
    },
    {
      task: 'Plot one seismogram with its pick, to see what the picker saw.',
      goal: 'Look at the raw data once: station A\'s recording, with a line where the picker fired. If the line is not on the start of the wiggle, the picker is fooling you.',
      how: [
        'In **stations.jl**, save the layered traces: {{writedlm("data/seismograms.csv", traces, \',\')}}.',
        'Sample n is at n × 0.03 s, so the time axis is {{np.arange(1, 835) * 0.03}}: 834 samples.',
        '{{plt.axvline}} draws the vertical line at the pick, 3.06 s.',
      ],
      where: '**py/figures.py**. Run {{python py/figures.py}}.',
      pattern: "import numpy as np, matplotlib.pyplot as plt\nd = np.loadtxt('data/sales.csv', delimiter=',')\nplt.plot(np.arange(1, 13), d[:, 0])\nplt.axvline(6.5, color='red')\nplt.savefig('figures/sales.png', dpi=150)",
      names: [['data/sales.csv', '**data/seismograms.csv**'], ['np.arange(1, 13)', '{{np.arange(1, 835) * 0.03}}'], ['6.5', '3.06'], ['figures/sales.png', '**figures/seismogram.png**']],
      check: 'A flat line, then a wiggle starting just before **3.1 s**, with the red line on its rising edge.',
    },
    GIT('Step 5: layered model, seismograms and picks', 'src/ test/ py/ figures/ data/picks.csv'),
  ],
  // Step 7 (page 6): invert for the source
  [
    {
      task: 'Write {{travel(src, st, v)}}: the time a wave takes from the source to a station.',
      goal: 'The forward model: where the quake is gives the arrival times. The location turns it round. Distance in 3D ÷ speed, in km and km/s.',
      how: [
        '{{src .- st}} subtracts the two positions number by number; {{norm}} is the length of the result: Pythagoras in 3D.',
        '{{norm}} comes from {{using LinearAlgebra}}, which comes with Julia.',
      ],
      where: '**src/invert.jl**. {{using LinearAlgebra, DelimitedFiles}} at the top.',
      pattern: 'walk(a, b, speed) = norm(a .- b) / speed',
      names: [['walk(a, b, speed)', '{{travel(src, st, v)}}']],
      check: '{{2 + travel((0, 0, 10), (24, 0, 0), 6)}} is **6.333** (the lesson\'s board).',
      hints: ['{{travel(src, st, v) = norm(src .- st) / v}}'],
    },
    {
      task: 'Write {{locate(stations, obs, v, guess; iters=20)}}: Gauss-Newton for (x, y, z, t0).',
      goal: 'Find the quake from its arrival times. Four unknowns: where (x, y, depth) and when (t0). From a guess, each round works out how wrong the times are, fixes the guess by least squares, and repeats until the fix is tiny.',
      how: [
        'One row per station: how its arrival time changes if x, y, z or t0 change. That row is {{[(x − xi)/(v d), (y − yi)/(v d), (z − zi)/(v d), 1]}}, with d the distance from the guess to station i.',
        'The residual for station i: observed − (t0 + d/v).',
        'Julia\'s {{J \\ r}} solves the least-squares problem in one go. Add that correction to the guess.',
        '**The catch:** from the surface, +10 km and −10 km deep give the same times. Keep {{m[3] = abs(m[3])}} after each correction.',
        'Stop when the correction is under 1e-6, and return the answer and the number of rounds.',
      ],
      where: '**src/invert.jl**, under {{travel}}.',
      pattern: 'A = [1.0 0.0; 1.0 1.0; 1.0 2.0]   # columns: 1, x\nb = [1.1, 2.9, 5.0]\ncoef = A \\ b        # least squares: [1.05, 1.95]',
      names: [['A', '{{J}}: one row per station, four columns'], ['b', '{{r}}: the residuals'], ['coef', 'the correction {{step}}, added to {{m}}']],
      check: "The lesson's quake: stations {{[(-30,-20,0), (25,-28,0), (32,18,0), (-22,30,0), (5,5,0), (-40,5,0)]}}, observed {{[2 + travel((8,-6,10), s, 6) for s in stations]}}, guess {{(0, 0, 5, 0)}}: it returns **(8.0, −6.0, 10.0, 2.0)** after **5** rounds.",
      hints: ['{{m = collect(Float64, guess)}}; inside the loop {{d = norm(m[1:3] .- s)}}.', '{{J[i, 1:3] = (m[1:3] .- s) ./ (v * d); J[i, 4] = 1.0; r[i] = obs[i] - (m[4] + d / v)}}, then {{step = J \\ r; m .+= step; m[3] = abs(m[3])}} and {{norm(step) < 1e-6 && return m, it}}.'],
      mistakes: [['**It ends at depth −10**', 'You forgot {{m[3] = abs(m[3])}} after each correction.']],
    },
    {
      task: 'Locate the simulated quake from **data/picks.csv**, and save the answer to **data/location.csv**.',
      goal: 'The real test: locate the quake your 3D solver made, from the picks alone, as if you did not know where it was. The true answer is (30, 40, 10).',
      how: [
        'Use v = 5.8 km/s, the top layer\'s speed: the first arrivals all travel through it.',
        'Read with {{readdlm("data/picks.csv", \',\')}}. Stations are {{(x, y, 0.0)}}: on the surface.',
        'Guess the middle of the stations, 10 km deep, and 2 s before the first pick: {{(40, 43, 10, minimum(picks) - 2)}}.',
        't0 will not be 0: it is the 1.1 s source delay you measured in step 5. That is exactly why t0 is an unknown.',
      ],
      where: '**src/invert.jl**, in an {{if abspath(PROGRAM_FILE) == @__FILE__}} block.',
      pattern: 'd = readdlm("data/marks.csv", \',\')\npts = [(d[i, 1], d[i, 2], 0.0) for i in 1:size(d, 1)]',
      names: [['data/marks.csv', '**data/picks.csv**'], ['pts', 'your stations; the picks are {{d[:, 3]}}']],
      check: '{{julia src/invert.jl}}: **(30.00, 40.06, 10.22)** km and t0 = **1.11 s**, after 6 rounds: **0.22 km** from the true hypocentre. Save it with {{writedlm("data/location.csv", m\', \',\')}}.',
    },
    {
      task: 'Run 50 synthetic quakes and report the median and 90th percentile of the location errors.',
      goal: 'One good answer could be luck. Fifty quakes at random places, located with all seven stations, show how big the errors usually are, and which direction is worst.',
      how: [
        'Sources: x and y from 15 to 65 km, depth from 5 to 20 km. Arrivals from {{travel}} at 6 km/s, plus a random pick error of about **0.05 s**.',
        'Use the formula, not the 3D solver: 50 runs of the formula take a blink, 50 of the solver would take minutes and need a travel-time formula for layers you do not have. Say so in the README.',
        'Report the horizontal error and the depth error separately, each as a median and a 90th percentile.',
      ],
      where: 'Same block. {{using Random, Statistics}}; {{rng = MersenneTwister(1)}}.',
      pattern: 'x = 15 + 50 * rand(rng)        # uniform from 15 to 65\nnoise = 0.05 * randn(rng)      # a pick error, about 0.05 s',
      patternNote: 'The same two lines give y; depth is {{5 + 15 * rand(rng)}}.',
      check: 'Your random numbers differ from the reference\'s, so expect a range. Over 6 seeds, with 7 stations: horizontal median **0.4 to 0.6 km**, depth median **0.55 to 1.0 km**, depth 90th percentile **1.5 to 2.4 km**. Depth is the biggest error, as the guide says.',
      hints: ['{{median}} and {{quantile(errors, 0.9)}} come from Statistics.'],
    },
    {
      task: 'Repeat with only the first 4, 5 and 6 stations to report, and save the medians to **figures/stations.csv**.',
      goal: 'A warning cannot wait for every station. How good is the location with only the first few times in? Fewer stations should mean bigger errors.',
      how: [
        'For each quake, sort the observed times and keep the first n stations: the ones that picked first.',
        'One row per n (4, 5, 6, 7): {{n, horizontal median, depth median}}.',
        'With 4 stations there is no spare time to average out the pick errors: four unknowns from four times.',
      ],
      where: 'Same block, around the 50-quake loop.',
      pattern: 'order = sortperm(times)\nfirst_n = order[1:n]',
      names: [['times', 'the observed times for one quake'], ['first_n', 'the stations you keep']],
      check: 'Medians fall as stations are added: with 5 stations, horizontal about **0.5 km** and depth **0.9 to 1.4 km**. With **4** the medians are about 1 to 2 km but some runs fail outright: about **7 to 20 of the 50** end more than 10 km away.',
      mistakes: [['**Huge errors like 1e11 km with 4 stations**', 'Not your bug: with no spare station, Gauss-Newton can run away. Report how many of the 50 failed; plot the median, not the mean.']],
    },
    {
      task: 'Plot the location error against the number of stations.',
      goal: 'The figure the guide asks for: error falling as more stations report.',
      how: [
        'Two lines on one chart: horizontal and depth median, against n from 4 to 7.',
        'A log y axis keeps the 4-station point from squashing the others.',
      ],
      where: '**py/figures.py**, under the seismogram plot, in a new {{plt.figure()}}.',
      pattern: "d = np.loadtxt('figures/scores.csv', delimiter=',')\nplt.figure()\nplt.semilogy(d[:, 0], d[:, 1], 'o-', label='first')\nplt.semilogy(d[:, 0], d[:, 2], 's-', label='second')\nplt.legend(); plt.savefig('figures/scores.png', dpi=150)",
      names: [['figures/scores.csv', '**figures/stations.csv**'], ["'first', 'second'", "{{'horizontal'}}, {{'depth'}}"], ['figures/scores.png', '**figures/stations.png**']],
      check: '**figures/stations.png**: two lines falling from left to right, depth above horizontal at every n.',
    },
    GIT('Step 6: Gauss-Newton location and the 50-quake study', 'src/ test/ py/ figures/ data/picks.csv data/location.csv'),
  ],
  // Step 8 (page 7): build the warning timeline
  [
    {
      task: 'In **timeline.py**, read the picks and the location, and work out the alert time.',
      goal: 'When does the alert go out? Once **4** stations have picked (enough to locate: four unknowns), plus **2 s** for the computer and the radio. Measured from the moment the quake started, t0.',
      how: [
        'Times after the quake started are pick − t0. Sort them and take the 4th: index 3, because Python counts from 0.',
        'Add 2.0 s of processing.',
      ],
      where: '**py/timeline.py**.',
      pattern: "import numpy as np\npicks = np.loadtxt('data/picks.csv', delimiter=',')\nx, y, z, t0 = np.loadtxt('data/location.csv', delimiter=',')",
      patternNote: 'Setup: these three lines read your files. Then the alert line.',
      check: 'Picks minus t0: **1.95, 2.34, 3.24, 3.87** ... The alert goes out at 3.87 + 2 = **5.87 s** after the quake.',
      hints: ["{{alert = np.sort(picks[:, 2] - t0)[3] + 2.0}}"],
    },
    {
      task: 'List the cities, and work out each one\'s warning.',
      goal: 'The product: how many seconds each city gets. The damaging shear (S) wave travels at about **3.5 km/s**; the warning is when it reaches the city minus when the alert went out.',
      how: [
        'The S time is the slanted distance from the **located** hypocentre (not the true one: a real system only has its own estimate) ÷ 3.5.',
        'Your model is acoustic, with one kind of wave, so this S speed is assumed, not simulated. Say so in the README.',
        'Negative means the shaking arrives before the alert.',
      ],
      where: '**py/timeline.py**, under the alert.',
      pattern: "rows = [('Ashby', 12.4), ('Brook', 3.1)]\nfor name, secs in rows:\n    print(f'{name:<10}{secs:6.1f} s')",
      names: [['rows', "{{CITIES = {'Hollin': (33, 44), 'Marsh': (55, 40), 'Kelby': (80, 40), 'Port Ewan': (150, 40)} }}, in km"], ['secs', 'the warning, {{s - alert}}']],
      check: 'Warnings: Hollin **−2.6 s**, Marsh **1.9 s**, Kelby **8.7 s**, Port Ewan **28.5 s**.',
      hints: ["{{s = np.sqrt((cx - x)**2 + (cy - y)**2 + z**2) / 3.5}} then {{warn = s - alert}}."],
      mistakes: [['**Every warning is about 1.1 s too big**', 'You used the raw picks, which include the source delay. Subtract t0 first.']],
    },
    {
      task: 'Work out the blind zone radius, and mark the cities inside it.',
      goal: 'The honest limit of every warning system: close to the quake, the shaking arrives before any alert can. Find how far that zone reaches.',
      how: [
        'By the alert time the S wave has travelled 3.5 × 5.87 = 20.5 km from the hypocentre.',
        'That is a slanted distance from 10.2 km down. Along the ground it reaches Pythagoras backwards: √(20.5² − 10.2²).',
        'Any city with a negative warning is inside it: print **BLIND** next to it.',
      ],
      where: '**py/timeline.py**, at the bottom.',
      pattern: 'reach = np.sqrt(hyp**2 - height**2)',
      names: [['hyp', '{{3.5 * alert}}'], ['height', 'the located depth {{z}}']],
      check: '**17.8 km**. Hollin (5 km out) is **BLIND**. The lesson\'s 17.4 km used a slightly different alert time.',
      hints: ["{{blind = np.sqrt((3.5 * alert)**2 - z**2)}}; print {{'BLIND'}} next to any city whose warning is negative."],
    },
    {
      task: 'Run the timeline and put the table in the README, with the blind zone next to it.',
      goal: 'The headline result of the project, in one table you can read at a glance.',
      how: [
        'Copy the printed table into **README.md**, under a heading such as **Warning times**.',
        'Notice the pattern: every extra 3.5 km of distance buys about one more second.',
      ],
      pattern: 'python py/timeline.py',
      check: 'Four rows, warnings from −2.6 to 28.5 s, and a line **blind zone: 17.8 km**. Doubling Kelby\'s distance (50 km to 100 km) more than doubles its warning.',
    },
    GIT('Step 7: warning timeline with blind zone', 'py/ src/ data/location.csv README.md'),
  ],
  // Step 9 (page 8): build the 3D volume animation and write it up
  [
    {
      task: 'Give {{run_wave}} a keyword {{snap_every=0}} that saves the field every that many steps.',
      goal: 'Snapshots of the whole wave to animate. Every **20** steps (0.6 s), write the field to a file in **data/snaps/**, keeping every 2nd cell as 32-bit numbers so the files stay small.',
      how: [
        'Do nothing when {{snap_every}} is 0, so the tests are untouched.',
        'Inside the loop, after the swap, {{p}} is the field at step n. When {{n % snap_every == 0}}, write {{Float32.(p[1:2:end, 1:2:end, 1:2:end])}}.',
        'Name the files by step: {{"data/snaps/snap_$(lpad(n, 4, \'0\')).bin"}} gives **snap_0300.bin** for n = 300, so they sort in order.',
        'In **stations.jl**, pass {{snap_every=20}} to the layered run, after {{mkpath("data/snaps")}} makes the folder.',
      ],
      where: '**src/wave.jl**, inside {{run_wave}}\'s loop, after the swap.',
      pattern: 'open("data/frame_$(lpad(n, 4, \'0\')).bin", "w") do io\n    write(io, Float32.(field[1:2:end, 1:2:end, 1:2:end]))\nend',
      names: [['data/frame_', '**data/snaps/snap_**'], ['field', '{{p}}']],
      check: '**41** files (834 ÷ 20), each 81 × 81 × 51 × 4 bytes = **1.34 MB**, about 55 MB in all. Every cell would be about 430 MB. The tests still pass: {{snap_every}} is 0 there.',
      mistakes: [['**SystemError: opening file "data/snaps/..."**', 'The folder does not exist. {{mkpath("data/snaps")}} before the run.']],
    },
    {
      task: 'In **view.py**, write {{load_frame(path)}} and draw one frame as a volume.',
      goal: 'See the wave inside the ground: a 3D cloud, red where the ground is squeezed, blue where it is stretched, and clear where it is quiet.',
      how: [
        'A PyVista {{ImageData}} is a box of points. Every 2nd 500 m cell is **1 km**, so spacing 1 lines up with your km layout.',
        'Julia writes x fastest, which is the order PyVista wants. But depth points **down** in Julia and **up** in **view.py**: use {{origin=(0, 0, -50)}} and flip the z order with {{np.fromfile(path, dtype=np.float32).reshape(51, 81, 81)[::-1].ravel()}}.',
        'The opacity list makes big values (either sign) solid and values near 0 clear.',
        'Choose {{a}} as about a tenth of the largest value in the frame, or only the source shows.',
      ],
      where: '**py/view.py**: the new function near the top; the volume in place of the solid block.',
      pattern: "grid = pv.ImageData(dimensions=(11, 11, 6), spacing=(1.0, 1.0, 1.0), origin=(0, 0, -5))\ngrid.point_data['p'] = values\npl.add_volume(grid, scalars='p', cmap='coolwarm', clim=(-a, a), opacity=[1, 0.5, 0, 0.5, 1])",
      names: [['(11, 11, 6)', '{{(81, 81, 51)}}'], ['origin=(0, 0, -5)', '{{origin=(0, 0, -50)}}'], ['values', 'the flipped numbers from the file'], ['pl', 'your plotter {{p}}']],
      check: 'For **data/snaps/snap_0300.bin** (9 s): a red and blue shell about **35 km** in radius (6 s after the source peak × 5.8 km/s), centred on the quake and cut flat by the surface.',
    },
    {
      task: 'Animate it: one GIF frame per snapshot, with a clock and stations that turn red when they pick.',
      goal: 'The wave spreading through the block, and each station lighting up as the wave reaches it: the picture that explains the whole project.',
      how: [
        'Each snapshot\'s time comes from its file name: {{n = int(path[-8:-4])}} and {{t = n * 0.03}}. So the frames run 0.6, 1.2 ... 24.6 s.',
        'Each frame: replace the volume\'s data, update the clock (giving {{add_text}} a {{name}} makes it replace the old text), and colour each station cone red once {{t >= pick}}.',
        '{{off_screen=True}} draws without a window, which is what writing a GIF needs.',
      ],
      where: '**py/view.py**, a loop over {{sorted(glob.glob(\'data/snaps/*.bin\'))}}; picks from **data/picks.csv**.',
      pattern: "pl = pv.Plotter(off_screen=True)\npl.open_gif('figures/wave.gif')\nfor path in paths:\n    grid.point_data['p'] = load_frame(path)\n    pl.add_text(f't = {t:.1f} s', name='clock')\n    pl.write_frame()",
      names: [['pl', 'your plotter'], ['paths', 'the sorted snapshot files']],
      check: '**figures/wave.gif**: 41 frames, 0.6 s apart. A and B turn red in the **3.6 s** frame (picks 3.06 and 3.45 s), G last in the **7.8 s** frame (pick 7.56 s). The last frame is **24.6 s**.',
      mistakes: [['**Every station is red from the first frame**', 'You compared with the frame number, not its time. Use {{t = n * 0.03}}.']],
    },
    {
      task: 'Add the alert and Kelby\'s countdown to the animation.',
      goal: 'The finish: watch the alert go out, then Kelby wait **8.7 s** before the shaking reaches it. The animation clock is the solver\'s clock, which started **t0 = 1.11 s** before the quake\'s origin, so add t0 to the timeline\'s times: the alert at 1.11 + 5.87 = **6.98 s**, the S wave at Kelby at 1.11 + 14.58 = **15.69 s**.',
      how: [
        'Read t0 from **data/location.csv**, and work out the alert and Kelby\'s S time the same way as in **timeline.py**; then add t0 to both.',
        'From the alert on, show **ALERT SENT** in big letters, and turn Kelby orange.',
        'From the S time on, turn Kelby red and show **Kelby shaking: 8.7 s after the alert**.',
        'Frames are 0.6 s apart, so the alert first shows in the **7.2 s** frame and the shaking in the **16.2 s** frame.',
      ],
      where: '**py/view.py**, inside the frame loop, after the stations.',
      pattern: "if t >= ALERT_AT:\n    pl.add_text('ALERT SENT', position='upper_right', font_size=18, name='alert')\n    city.prop.color = 'orange'",
      names: [['ALERT_AT', 't0 + your alert time, **6.98 s**'], ['city', 'the mesh actor for Kelby, kept from {{add_mesh}}']],
      check: 'In **figures/wave.gif**: ALERT SENT appears in the **7.2 s** frame, Kelby goes orange, and turns red in the **16.2 s** frame. The front you see passed Kelby long before: it is the fast P wave, and the S wave is the assumed 3.5 km/s one, not drawn.',
    },
    {
      task: 'Write the short README: the warning table first, then the evidence, then the limits.',
      goal: 'One page someone else can read in two minutes: what you built, the answer, why to believe it, and what it does not do.',
      how: [
        '**Headline**: the warning table from step 7 (Kelby **8.7 s**, Port Ewan **28.5 s**, a **17.8 km** blind zone) and **figures/wave.gif**.',
        '**Evidence**, one line each: the travel-time test (**10.007 s** for 10.0 s, **2 passed** with the sponge test), the sponge (**39.9 dB**, against 23.7 and 23.8 dB for the bad ones), the located quake (**0.22 km** off), and the 50-quake errors with **figures/stations.png**.',
        '**Limits**: **acoustic**, so S times come from an assumed 3.5 km/s; **layers** only, and here they do not change the first arrivals; **synthetic** data and a picker with a pretend noise floor; the 50-quake study uses the formula, not the 3D solver; a **0.5 Hz** source whose shortest wave (1.25 Hz) gets only 5,800 ÷ 1.25 ÷ 500 = **9.3** cells per wavelength.',
      ],
      where: '**README.md** in the project folder.',
      check: 'Three short sections. If you did Go further: dispersion, its table goes under its own heading.',
    },
    GIT('Step 8: volume animation and write-up', 'src/ py/ figures/*.png figures/wave.gif README.md'),
  ],
];
