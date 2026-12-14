/**
 * Build tasks for project n4p2 (How Many Seconds Can You Buy?): TASKS[i] splits guide step i into small task cards
 * (same order as the guide's steps). Written to the rules in docs/TASKS.md.
 *
 * The guide gives no code or test file, so the cards fix one design and keep its names in every step:
 * Julia in src/*.jl (met in Project 12), Python in py/*.py. Units: the solver works in metres and seconds,
 * the stations, the inversion and the viewer in kilometres.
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
  // Step 1: put the ground and the stations on screen
  [
    {
      task: 'Make the project folders and empty files from the guide\'s list, plus a folder **data** and one extra file **py/figures.py** for the plots.',
      where: 'A new project folder, **how-many-seconds**, with its own **.venv** switched on.',
      pattern: 'mkdir src test py figures data\ntouch src/wave.jl src/boundary.jl src/stations.jl src/invert.jl\ntouch test/test_wave.jl py/view.py py/timeline.py py/figures.py',
      patternNote: 'Pure setup, copy it. **py/figures.py** is not in the guide\'s list: it draws the dispersion and inversion plots from numbers Julia saves, so you need no plotting package in Julia.',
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
      task: 'At the top of **view.py**, write the units comment and the layout: the block, the quake, seven stations and the city.',
      where: '**py/view.py**, the first lines.',
      pattern: "# UNITS: km. x east, y north, z up; the surface is z = 0, so depth is negative.\nBLOCK = (0, 80, 0, 80, -50, 0)          # x min, x max, y min, y max, z min, z max\nQUAKE = (30, 40, -10)                    # 10 km deep below (30, 40)\nSTATIONS = {'A': (34, 43), 'B': (22, 36), 'C': (40, 28), 'D': (18, 56),\n            'E': (52, 50), 'F': (30, 66), 'G': (60, 20)}\nCITY = ('Kelby', 80, 40)                 # on the east edge of the block",
      patternNote: 'Pure setup, copy it exactly: every later check number uses this layout, and **stations.jl** repeats it in step 6.',
      check: 'Nothing to run yet.',
    },
    {
      task: 'Draw the block of ground as a see-through box, and the quake as a small sphere inside it.',
      where: '**py/view.py**, under the layout. {{import pyvista as pv}} at the top.',
      pattern: "p = pv.Plotter()\np.add_mesh(pv.Box(bounds=(-10, 10, -10, 10, -8, 0)), color='tan', opacity=0.25)\np.add_mesh(pv.Sphere(radius=0.6, center=(2, 3, -5)), color='gold')\np.show()",
      patternNote: 'The lesson\'s glass box. Yours uses {{BLOCK}} for the bounds, and {{QUAKE}} for the centre. Make the sphere about 1.5 km across so you can find it.',
      check: '{{python py/view.py}} opens a tan box 80 km wide and 50 km deep with a gold ball 10 km below the top.',
      hints: ["{{p.add_mesh(pv.Box(bounds=BLOCK), color='tan', opacity=0.2)}} and {{p.add_mesh(pv.Sphere(radius=1.5, center=QUAKE), color='gold')}}."],
      mistakes: [['**The ball sits above the box**', 'You gave the depth as +10. Down is negative here: {{(30, 40, -10)}}.']],
    },
    {
      task: 'Put the seven stations on the surface as cones with their letters, and the city as a red block.',
      where: '**py/view.py**, before {{p.show()}}.',
      pattern: "for name, (x, y) in SHOPS.items():\n    p.add_mesh(pv.Cone(center=(x, y, 0.5), direction=(0, 0, -1), height=1, radius=0.5), color='steelblue')\np.add_point_labels([(x, y, 2) for x, y in SHOPS.values()], list(SHOPS.keys()))",
      patternNote: 'Yours loops over {{STATIONS}}; make the cones about 2 km tall so they show at this size. The city is a {{pv.Cube(center=(80, 40, 1), x_length=4, y_length=4, z_length=2)}} in red, with its name as a label.',
      check: 'Seven blue cones on top, letters A to G above them, and a red block on the east edge.',
      mistakes: [['**No labels appear**', '{{add_point_labels}} wants a list of points and a list of strings of the same length. Pass {{list(STATIONS.keys())}}, not the dictionary.']],
    },
    {
      task: 'Check with numbers that the city is **behind** the near stations: print each station\'s distance along the ground from the epicentre, nearest first.',
      where: '**py/view.py**, before {{p.show()}}.',
      pattern: "import math\nd = math.hypot(x - 30, y - 40)     # along the ground, from the point above the quake",
      check: 'Nearest first: A **5.0**, B **8.9**, C **15.6**, D **20.0**, E **24.2**, F **26.0**, G **36.1** km. Kelby is **50.0** km away: every station is nearer than the city, and two (A and B) are within 10 km. That is what makes a warning possible.',
      hints: ["{{for name, (x, y) in sorted(STATIONS.items(), key=lambda s: math.hypot(s[1][0] - 30, s[1][1] - 40)):}} then {{print(name, round(math.hypot(x - 30, y - 40), 1))}}."],
    },
    GIT('Step 1: ground, quake, stations and city on screen', 'py/ src/ test/'),
  ],
  // Step 2: write the checks for travel time and dispersion
  [
    {
      task: 'Start **test/test_wave.jl**: load the Test library, include the solver file, and open one big test set that will hold every check.',
      where: '**test/test_wave.jl**, the top.',
      pattern: 'using Test\ninclude("../src/wave.jl")\n\n@testset "wave" begin\n\n# your test sets go here\n\nend',
      patternNote: 'Pure setup, copy it. The path in {{include}} is relative to the test file, so the command works from the project folder. The outer {{@testset}} makes Julia run **all** the checks and give one summary; without it Julia stops at the first test set that fails.',
      check: `{{${RUN_TESTS}}} prints a summary with **0** tests and no error.`,
    },
    {
      task: 'By hand first: what does the travel-time test expect, and what grid holds it?',
      check: '60 km ÷ 6 km/s = **10.0 s**, and 1% is 0.1 s, so the test passes from **9.9 to 10.1 s**. On a grid with 400 m cells, 60 km is **150 cells**.',
    },
    {
      task: 'Paste the travel-time test inside the outer test set.',
      where: '**test/test_wave.jl**, between {{@testset "wave" begin}} and its {{end}}.',
      pattern: `@testset "travel time: 60 km at 6 km/s takes 10 s" begin
    c = fill(6000.0, 151)                  # 151 cells deep, 6 km/s everywhere
    traces, _ = run_wave(c, 201, 151; dx=400.0, dt=0.03, nsteps=500,
                         src=(26, 76, 76), recs=[(176, 76, 76)], f=0.5)
    t0 = 1.5 / 0.5                         # the source peaks 3 s after the start
    arrival = peak_time(traces[:, 1], 0.03, t0 + 9.0, t0 + 11.0) - t0
    @test isapprox(arrival, 10.0; rtol=0.01)
end`,
      patternNote: 'The guide gives no test code, so this is it: copy it. The source is at cell 26 and the receiver at cell 176 on the same line: 150 cells, 60 km. {{peak_time}} only looks between 12 and 14 s, where the direct wave must be; later peaks are echoes off the grid\'s walls (step 5 deals with those). You write {{run_wave}} and {{peak_time}} in step 3.',
    },
    {
      task: 'Paste the dispersion test under it: the speed error at 16 points per wavelength must be smaller than at 8.',
      where: '**test/test_wave.jl**, under the first test set, still inside the outer one.',
      pattern: `@testset "speed error shrinks with points per wavelength" begin
    err8 = abs(apparent_speed(8) - 6000) / 6000
    err16 = abs(apparent_speed(16) - 6000) / 6000
    @test err16 < err8 / 1.5
    @test err16 < 0.02
end`,
      patternNote: 'Copy it. {{apparent_speed(ppw)}} is written in **step 4**, so this test set cannot pass before then.',
    },
    {
      task: 'Run the tests. Both test sets fail, because no functions exist yet.',
      where: 'The terminal, in the project folder.',
      pattern: RUN_TESTS,
      check: 'The summary shows **2 errored** (one per test set), with **UndefVarError: `run_wave` not defined** and **UndefVarError: `apparent_speed` not defined**, then **Some tests did not pass: 0 passed, 0 failed, 2 errored, 0 broken**. That is the right start. Each test set counts as one error because it stops at its first error.',
      mistakes: [['**could not open file .../src/wave.jl**', 'The file does not exist or you ran from another folder. Run from the project folder, and make sure step 1 created **src/wave.jl** (empty is fine).']],
    },
    GIT('Step 2: travel-time and dispersion tests (failing)'),
  ],
  // Step 3: write the 3D acoustic solver
  [
    {
      task: 'Write {{ricker(t, f)}}: the source kick, peak frequency f, with its peak at t = 0.',
      where: '**src/wave.jl**, at the top.',
      pattern: 'bump(t, w) = exp(-(t / w)^2)     # a one-line Julia function',
      patternNote: 'The Ricker formula: (1 − 2a) × e^(−a), with a = (π f t)².',
      check: 'In the Julia prompt after {{include("src/wave.jl")}}: {{ricker(0, 4)}} is **1.0** and {{ricker(0.1, 5)}} is **−0.33369**.',
      hints: ['{{pi}} is built into Julia.', '{{ricker(t, f) = (1 - 2 * (pi * f * t)^2) * exp(-(pi * f * t)^2)}}'],
    },
    {
      task: 'Write {{max_dt(dx, c)}}: the largest stable time step in 3D, from the lesson.',
      where: '**src/wave.jl**, under {{ricker}}.',
      check: '{{max_dt(100, 6000)}} is **0.009623** (the lesson\'s example). {{max_dt(400, 6000)}} is **0.03849**, so the test\'s dt = 0.03 is safe: c dt ÷ dx = **0.45**, below 0.577.',
      hints: ['{{max_dt(dx, c) = dx / (c * sqrt(3))}}'],
    },
    {
      task: 'Write {{step_wave!(pnew, p, pold, r2)}}: one time step for every point inside the grid. {{r2}} is a list, one value of (c dt ÷ dx)² per depth level k.',
      where: '**src/wave.jl**. The {{!}} in the name says "this function changes its first argument".',
      pattern: 'for j in 2:ny-1, i in 2:nx-1\n    new[i, j] = 0.25 * (now[i-1, j] + now[i+1, j] + now[i, j-1] + now[i, j+1])\nend',
      patternNote: 'The lesson\'s 2D loop, one dimension more. For each point: the six neighbours minus 6 × the centre, then the lesson\'s **new = 2 × now − old + r2 × that**. Put k first in the {{for}} line so i (the fastest-changing index in Julia\'s memory) is the innermost loop.',
      check: 'A 3 × 3 × 3 test: {{p = zeros(3,3,3); p[2,2,2] = 1.0; pn = zeros(3,3,3); step_wave!(pn, p, zeros(3,3,3), fill(0.25, 3)); pn[2,2,2]}} gives **0.5** (2 × 1 − 0 + 0.25 × (0 − 6)).',
      hints: ['{{nx, ny, nz = size(p)}}, then {{@inbounds for k in 2:nz-1, j in 2:ny-1, i in 2:nx-1}}.', '{{lap = p[i-1,j,k] + p[i+1,j,k] + p[i,j-1,k] + p[i,j+1,k] + p[i,j,k-1] + p[i,j,k+1] - 6 * p[i,j,k]}} then {{pnew[i,j,k] = 2 * p[i,j,k] - pold[i,j,k] + r2[k] * lap}}.'],
      mistakes: [['**The run takes minutes instead of seconds**', 'Your loops are in the slow order ({{for i ..., j ..., k ...}} makes k innermost). Julia stores i fastest: write {{for k in ..., j in ..., i in ...}}.']],
    },
    {
      task: 'Write {{run_wave(c, nx, ny; dx, dt, nsteps, src, recs, f, sponge=nothing)}}: three levels, a loop of steps, the source kick at {{src}}, a recording at every receiver. Return the recordings and the last field.',
      where: '**src/wave.jl**, under {{step_wave!}}. {{c}} is the list of speeds by depth, so {{nz = length(c)}}. Leave {{sponge}} unused until step 5.',
      pattern: 'temps = zeros(nx, ny)\ntrace = zeros(nsteps)\nfor n in 1:nsteps\n    update!(temps)\n    trace[n] = temps[5, 5]\nend',
      patternNote: 'The lesson\'s recording loop. Each step: {{step_wave!}}, then add the kick {{dt^2 * ricker(n * dt - t0, f)}} at {{pnew[src...]}} with {{t0 = 1.5 / f}}, then save {{pnew[r...]}} for each receiver into {{traces[n, m]}}, then move the levels along: {{pold, p, pnew = p, pnew, pold}}.',
      check: 'Memory for the test grid: 201 × 151 × 151 × 8 bytes = **37 MB** per level, about 110 MB for three. {{traces}} comes back with size **(500, 1)**.',
      hints: ['{{r2 = (c .* dt ./ dx) .^ 2}}. {{src...}} unpacks the tuple (26, 76, 76) into three indices.', '{{traces = zeros(nsteps, length(recs))}}, and inside the loop {{for (m, r) in enumerate(recs); traces[n, m] = pnew[r...]; end}}. End with {{return traces, p}}.'],
      mistakes: [
        ['**Every value is exactly 0**', 'You added the kick to {{p}} after the swap, or used {{t0}} so large the source has not started. Add it to {{pnew}} right after {{step_wave!}}.'],
        ['**The run eats all your memory**', 'You are keeping every step ({{push!}} of whole fields). Keep three levels and swap them: the lesson\'s 64 GB against 128 MB.'],
      ],
    },
    {
      task: 'Write {{peak_time(x, dt, tlo, thi)}}: the time of the biggest value of a trace between tlo and thi, refined with a parabola through the top three samples.',
      where: '**src/wave.jl**, at the bottom. Sample n of a trace is at time n × dt.',
      pattern: 'i = argmax(x)                  # index of the biggest value\nd = 0.5 * (x[i-1] - x[i+1]) / (x[i-1] - 2x[i] + x[i+1])   # how far the true top is from i, in samples',
      patternNote: 'Yours searches only the window: the indices from {{ceil(Int, tlo / dt)}} to {{floor(Int, thi / dt)}}.',
      check: 'Run the test\'s grid by hand: the peak is at **13.0067 s**, so the arrival is 13.0067 − 3 = **10.0067 s**: 0.07% late. The peak value is about **2.35e-6** (the size has no meaning; only the time matters).',
      hints: ['{{w = ceil(Int, tlo / dt):floor(Int, thi / dt)}} then {{i = w[argmax(x[w])]}}.', 'After the {{d}} line: {{return (i + d) * dt}}.'],
      mistakes: [['**The arrival comes out near 11.4 s**', 'You searched the whole trace. The biggest peak can be an echo from the walls (four walls\' echoes add up). Search only the window.']],
    },
    {
      task: 'Run the tests: the travel-time test passes, the dispersion test still errors.',
      pattern: RUN_TESTS,
      check: '**1 passed, 0 failed, 1 errored**: the error is **UndefVarError: `apparent_speed` not defined**, which you write in step 4. The run takes a few seconds.',
      mistakes: [['**MethodError: no method matching run_wave(...)**', 'The names after the {{;}} are keywords, so they must be spelt exactly {{dx, dt, nsteps, src, recs, f}}, with the semicolon before them in your {{function}} line.']],
    },
    GIT('Step 3: 3D acoustic solver passes the travel-time test'),
  ],
  // Step 4: measure numerical dispersion
  [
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
      check: '**3 passed**: one in the travel-time set, two in the dispersion set.',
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
      where: '**py/figures.py**. Run {{python py/figures.py}}.',
      pattern: "import numpy as np, matplotlib.pyplot as plt\nd = np.loadtxt('figures/table.csv', delimiter=',')\nplt.loglog(d[:, 0], d[:, 1], 'o-')\nplt.savefig('figures/table.png', dpi=150)",
      patternNote: 'Yours reads **figures/dispersion.csv**. For the reference line, plot {{1.946 * (8 / g)**2}} for g from 4 to 32, dashed, labelled "second order".',
      check: '**figures/dispersion.png**: three points (8, 16, 32) falling steeply. 8 to 16 drops by about **2×** (1.93 → 0.98), 16 to 32 by about **3.3×** (0.98 → 0.30): steeper and steeper towards the slope −2 line. Leave the 4 point out of the fit and say why.',
    },
    {
      task: 'Choose your resolution and write the sentence with numbers. The quake grid in step 6 uses 500 m cells and a 0.5 Hz source.',
      check: 'At the peak frequency, 5,800 ÷ 0.5 ÷ 500 = **23** points per wavelength, between your 16 (0.98%) and 32 (0.30%) runs, so under 1% slow. For the station 37 km away that is under 6.5 s × 0.01 = **0.06 s** late. The shortest wave (2.5 × f = 1.25 Hz) gets only **9.3** points: that is the honest limit to state.',
      mistakes: [['**The guide says 10 points per wavelength is the rule**', 'The guide marks it UNVERIFIED and tells you to measure. Your table is the evidence: quote it, not the rule.']],
    },
    GIT('Step 4: dispersion study', 'src/ test/ py/ figures/'),
  ],
  // Step 5: add absorbing boundaries
  [
    {
      task: 'Write {{sponge_profile(n, w, a)}}: a list of n factors, 1.0 in the middle and falling smoothly over the last w cells at each end, to {{exp(-a^2)}} at the wall.',
      where: '**src/boundary.jl**.',
      pattern: 'fade = [exp(-(2 * k / n)^2) for k in 0:n]   # 1.0 down to 0.018',
      patternNote: 'The lesson\'s fade. For a cell k cells into the sponge (k = 1 next to the inside, k = w at the wall) the factor is {{exp(-(a * k / w)^2)}}. Set it at both ends: index {{w + 1 - k}} and index {{n - w + k}}.',
      check: '{{g = sponge_profile(101, 30, 0.3)}}: {{g[1]}} and {{g[101]}} are **0.9139**, {{g[30]}} is **0.9999**, {{g[31]}} and {{g[51]}} are **1.0**.',
      hints: ['{{g = ones(n)}}, then {{for k in 1:w}} set the two ends.', '{{v = exp(-(a * k / w)^2); g[w + 1 - k] = v; g[n - w + k] = v}}, and {{return g}} after the loop.'],
    },
    {
      task: 'Write {{apply_sponge!(p, gx, gy, gz)}}: multiply every cell by its three factors.',
      where: '**src/boundary.jl**, under {{sponge_profile}}.',
      check: 'With {{p = ones(3,3,3)}} and all three lists {{[0.5, 1.0, 0.5]}}, {{p[1,1,1]}} becomes **0.125** and {{p[2,2,2]}} stays **1.0**.',
      hints: ['The same three loops as {{step_wave!}}, over every cell this time (1 to n).', '{{p[i, j, k] *= gx[i] * gy[j] * gz[k]}}'],
    },
    {
      task: 'Use the sponge in {{run_wave}}: when {{sponge}} is given, damp **both** {{pnew}} and {{p}} every step, before the swap. Include **boundary.jl** from **wave.jl**.',
      where: '**src/wave.jl**: {{include("boundary.jl")}} near the top; the damping inside the loop, right after the source kick.',
      pattern: 'if opts !== nothing\n    apply_sponge!(a, opts...)    # opts is a tuple (gx, gy, gz)\nend',
      patternNote: 'Damping only the new level makes a jump between the two levels the scheme uses, and the jump itself reflects.',
      check: `{{${RUN_TESTS}}} still gives **3 passed**: with {{sponge=nothing}} nothing changed.`,
      mistakes: [['**UndefVarError: `apply_sponge!` not defined**', 'The {{include("boundary.jl")}} line is missing from **wave.jl** (the path is relative to **wave.jl**, so no **src/**).']],
    },
    {
      task: 'Write {{reflection_db(w, a)}}: a cube with a source in the middle; the energy (sum of squares) inside the sponge-free part at 4 s, when the whole pulse is inside, over the energy left at 12 s, in decibels.',
      where: '**src/boundary.jl**, at the bottom.',
      pattern: 'n = 41 + 2w                     # 41 free cells across, plus a sponge each side\nh = n ÷ 2 + 1                   # the middle cell\ng = sponge_profile(n, w, a)\nenergy(p) = sum(abs2, p[w+1:end-w, w+1:end-w, w+1:end-w])',
      patternNote: 'Run {{run_wave(fill(6000.0, n), n, n; dx=400.0, dt=0.03, nsteps=133, src=(h, h, h), recs=Tuple{Int,Int,Int}[], f=0.5, sponge=(g, g, g))}}, then again with {{nsteps=400}}. Return {{10 * log10(energy(p133) / energy(p400))}}. The lesson\'s formula: incident over reflected.',
      check: '{{reflection_db(30, 0.3)}} is **39.9 dB**. With no sponge (pass {{sponge=nothing}} once by hand) the same measure gives only **10.5 dB**: the mirror box keeps the wave.',
      mistakes: [['**MethodError about recs**', 'An empty list needs a type: {{Tuple{Int,Int,Int}[]}}, not {{[]}}.']],
    },
    {
      task: 'Add the sponge test, run all the tests, then try a thinner and a stronger sponge to see why the ramp matters.',
      where: '**test/test_wave.jl**, a third test set inside the outer one.',
      pattern: '@testset "sponge: at least 30 dB less comes back" begin\n    @test reflection_db(30, 0.3) >= 30\nend',
      patternNote: 'Copy it. The guide\'s target is 30 dB.',
      check: '**4 passed**. Then by hand: {{reflection_db(20, 0.3)}} is only **23.7 dB** (too thin: 20 cells is less than one wavelength, 30 cells), and {{reflection_db(30, 0.5)}} only **23.8 dB** (too strong: the sudden squeeze itself reflects). Put all three numbers in your README.',
    },
    GIT('Step 5: sponge boundary, 39.9 dB'),
  ],
  // Step 6: add layers and record seismograms
  [
    {
      task: 'Write {{layer_speed(depth)}} (depth in metres) from the IASP91 model, and {{layered_c(nz, dx)}}: the speed at each depth level, with level 1 at the surface.',
      where: '**src/stations.jl**. Start the file with {{include("wave.jl")}} and a comment citing Kennett and Engdahl (1991).',
      pattern: 'band(age) = age < 13 ? "child" : (age < 20 ? "teen" : "adult")',
      patternNote: 'Two cut-offs, three answers: 5800 m/s above 20 km, 6500 m/s to 35 km, 8040 m/s below. Level k is at depth (k − 1) × dx.',
      check: '{{layer_speed(10000)}} is **5800**, {{layer_speed(25000)}} is **6500**, {{layer_speed(40000)}} is **8040**. {{c = layered_c(101, 500.0)}}: {{c[40]}} is 5800, {{c[41]}} is **6500** (exactly 20 km), {{c[71]}} is **8040**.',
      hints: ['{{layered_c(nz, dx) = [layer_speed((k - 1) * dx) for k in 1:nz]}}'],
    },
    {
      task: 'Copy the layout from **view.py** into Julia, and a helper that turns kilometres into a cell index on the 500 m grid.',
      where: '**src/stations.jl**, under the speeds.',
      pattern: 'const QUAKE = (30.0, 40.0, 10.0)        # km: x, y, depth (positive down here)\nconst STATIONS = [("A", 34.0, 43.0), ("B", 22.0, 36.0), ("C", 40.0, 28.0), ("D", 18.0, 56.0),\n                  ("E", 52.0, 50.0), ("F", 30.0, 66.0), ("G", 60.0, 20.0)]\ncell(km) = round(Int, km / 0.5) + 1',
      patternNote: 'Pure setup, copy it. Depth is **positive** in Julia (it is an index going down), negative in **view.py**.',
      check: 'The quake cell is {{(cell(30), cell(40), cell(10))}} = **(61, 81, 21)**. Station A is at **(69, 87)**.',
    },
    {
      task: 'Write {{sta_lta(x, nsta, nlta)}} from the lesson, with a floor under the LTA, and {{pick(x, dt; nsta=10, nlta=100, threshold=4.0)}}: the time of the first sample where the ratio passes the threshold.',
      where: '**src/stations.jl**.',
      pattern: 'a = abs.(x)\nsta = sum(a[n-nsta+1:n]) / nsta        # short window ending at sample n\nlta = sum(a[n-nlta+1:n]) / nlta        # long window ending at sample n',
      patternNote: 'Loop n from {{nlta}} to the end; leave the ratio 0 before that. A synthetic trace has no noise, so before the wave the LTA is almost 0 and the ratio explodes on tiny numbers. Divide by {{max(lta, floor)}} with {{floor = 1e-3 * maximum(a)}}: a pretend noise level, 1/1000 of the biggest wiggle.',
      check: 'A made-up trace: {{x = [zeros(200); ones(100)]}}. {{pick(x, 0.03)}} is **6.03**: sample 201, where STA 0.1 over LTA 0.01 gives 10.',
      hints: ['{{findfirst(>(threshold), r)}} gives the first index where r is above the threshold, or {{nothing}}.', '{{n = findfirst(>(threshold), r)}} then {{return n === nothing ? NaN : n * dt}}.'],
      mistakes: [['**Every station picks at exactly 3.0 s**', 'You left out the floor: the ratio of two tiny numbers passes 4 as soon as the LTA window is full. Pickers fail quietly.']],
    },
    {
      task: 'Make **stations.jl** runnable, and in it run the quake on the 500 m grid in a **homogeneous** 5,800 m/s block first, with the sponge on five sides and a free surface on top. Record one cell below the surface.',
      where: '**src/stations.jl**, inside {{if abspath(PROGRAM_FILE) == @__FILE__}} at the bottom.',
      pattern: 'gx = sponge_profile(161, 30, 0.3)\ngz = sponge_profile(101, 30, 0.3)\ngz[1:30] .= 1.0                     # no sponge at the top: the surface reflects\nrecs = [(cell(x), cell(y), 2) for (_, x, y) in STATIONS]',
      patternNote: 'Setup, copy it. Then {{run_wave(fill(5800.0, 101), 161, 161; dx=500.0, dt=0.03, nsteps=834, src=(61, 81, 21), recs=recs, f=0.5, sponge=(gx, gx, gz))}}: 80 × 80 × 50 km for 25 s. The top level stays 0 (the free surface for pressure), which is why you record at level 2.',
      check: '{{julia src/stations.jl}} runs a few seconds. dt = 0.03 is below {{max_dt(500, 8040)}} = **0.0359**, the limit for the fastest layer you add next.',
    },
    {
      task: 'Test the picker where you know the answer: for each station, print the pick and the pick minus slanted distance ÷ 5.8.',
      where: 'Same block, after the run.',
      check: 'Picks A to G: **3.06, 3.45, 4.35, 4.98, 5.64, 5.91, 7.56 s**. Pick minus distance ÷ speed is **1.11 to 1.15 s** at every station: the same within **0.05 s**. That constant is the source\'s delay (it peaks at 3 s, and the picker fires on its rising edge); step 7 absorbs it into the origin time.',
      mistakes: [['**The differences grow with distance**', 'You used the distance along the ground. Use the slanted one: {{sqrt((x - 30)^2 + (y - 40)^2 + 10^2)}}.']],
    },
    {
      task: 'Now run the **layered** model with the same everything, pick it, and save the picks to **data/picks.csv**.',
      where: 'Same block: {{layered_c(101, 500.0)}} in place of {{fill(5800.0, 101)}}.',
      pattern: 'writedlm("data/scores.csv", [(name, x, y, t) for (name, x, y, t) in rows], \',\')',
      patternNote: 'One row per station: {{x, y, pick}} (numbers only, so Python can read it easily).',
      check: 'The layered picks are **the same** as the homogeneous ones, to 0.01 s. Not a bug: all seven stations are within 37 km, and from a 10 km deep source the wave through the faster rock only overtakes the direct wave beyond about 120 km. Say this in your README: with this layout, the layers change later arrivals, not the first ones.',
    },
    {
      task: 'Plot one seismogram with its pick, to see what the picker saw.',
      where: '**src/stations.jl** saves {{writedlm("data/seismograms.csv", traces, \',\')}}; **py/figures.py** plots column 1 (station A) against time {{np.arange(1, 835) * 0.03}}, with a vertical line at 3.06 s.',
      check: 'A flat line, then a wiggle starting just before **3.1 s**, with the vertical line on its rising edge.',
    },
    GIT('Step 6: layered model, seismograms and picks', 'src/ test/ py/ data/picks.csv'),
  ],
  // Step 7: invert for the source
  [
    {
      task: 'Write {{travel(src, st, v)}} and check it against the lesson.',
      where: '**src/invert.jl**. {{using LinearAlgebra}} at the top gives you {{norm}}.',
      check: '{{2 + travel((0, 0, 10), (24, 0, 0), 6)}} is **6.333** (the lesson\'s board).',
      hints: ['{{travel(src, st, v) = norm(src .- st) / v}}'],
    },
    {
      task: 'Write {{locate(stations, obs, v, guess; iters=20)}}: Gauss-Newton. Each round builds one row per station and solves for a correction to (x, y, z, t0).',
      where: '**src/invert.jl**, under {{travel}}.',
      pattern: 'A = [1.0 0.0; 1.0 1.0; 1.0 2.0]   # columns: 1, x\nb = [1.1, 2.9, 5.0]\ncoef = A \\ b        # least squares: [1.05, 1.95]',
      patternNote: 'Row i: {{[(x − xi)/(v d), (y − yi)/(v d), (z − zi)/(v d), 1]}}; residual i: observed − (t0 + d/v). Solve {{J \\ r}}, add it to the guess, keep depth positive with {{m[3] = abs(m[3])}}, and stop when the correction is under 1e-6. Return the answer and the number of rounds.',
      check: "The lesson's quake: stations {{[(-30,-20,0), (25,-28,0), (32,18,0), (-22,30,0), (5,5,0), (-40,5,0)]}}, observed {{[2 + travel((8,-6,10), s, 6) for s in stations]}}, guess {{(0, 0, 5, 0)}}: it returns **(8.0, −6.0, 10.0, 2.0)** after **5** rounds.",
      hints: ['{{m = collect(Float64, guess)}}; inside the loop {{d = norm(m[1:3] .- s)}}.', '{{J[i, 1:3] = (m[1:3] .- s) ./ (v * d); J[i, 4] = 1.0; r[i] = obs[i] - (m[4] + d / v)}}, then {{step = J \\ r; m .+= step; m[3] = abs(m[3])}} and {{norm(step) < 1e-6 && return m, it}}.'],
      mistakes: [['**It ends at depth −10**', 'From the surface, +10 and −10 give the same times. Keep {{m[3] = abs(m[3])}} after each correction.']],
    },
    {
      task: 'Locate the simulated quake from **data/picks.csv**, with v = 5.8 km/s, and save the answer to **data/location.csv**.',
      where: '**src/invert.jl**, in an {{if abspath(PROGRAM_FILE) == @__FILE__}} block. Read with {{readdlm("data/picks.csv", \',\')}}; stations are {{(x, y, 0.0)}}.',
      patternNote: 'Guess the middle of the stations, 10 km deep, and 2 s before the first pick: {{(40, 43, 10, minimum(picks) - 2)}}.',
      check: '{{julia src/invert.jl}}: **(30.00, 40.06, 10.22)** km and t0 = **1.11 s**, after 6 rounds: **0.22 km** from the true hypocentre. t0 is not 0: it is the 1.1 s source delay you measured in step 6, which is exactly why t0 is an unknown.',
    },
    {
      task: 'Run 50 synthetic quakes: random sources, arrivals from the formula at 6 km/s, plus a random pick error of 0.05 s. Locate each with all seven stations and report the median and 90th percentile of the horizontal and the depth errors.',
      where: 'Same block. {{using Random, Statistics}}; {{rng = MersenneTwister(1)}}.',
      pattern: 'x = 15 + 50 * rand(rng)        # uniform from 15 to 65\nnoise = 0.05 * randn(rng)      # a pick error, about 0.05 s',
      patternNote: 'Sources: x and y from 15 to 65 km, depth from 5 to 20 km. 50 runs of the formula take a blink; 50 runs of the 3D solver would take minutes and need a travel-time formula for layers you do not have. Say so in the README.',
      check: 'Your random numbers differ from the reference\'s, so expect a range. Over 6 seeds, with 7 stations: horizontal median **0.4 to 0.6 km**, depth median **0.55 to 1.0 km**, depth 90th percentile **1.5 to 2.4 km**. Depth is the biggest error, as the guide says.',
      hints: ['{{median}} and {{quantile(errors, 0.9)}} come from Statistics.'],
    },
    {
      task: 'Repeat with only the first 4, 5 and 6 stations to report (the ones that picked first), and save the medians to **figures/stations.csv** for **py/figures.py** to plot.',
      where: 'Same block: sort the observed times and keep the first n.',
      check: 'Medians fall as stations are added: with 5 stations, horizontal about **0.5 km** and depth **0.9 to 1.4 km**. With **4** the medians are about 1 to 2 km but some runs fail outright: about **7 to 20 of the 50** end more than 10 km away. Four unknowns from four times leaves nothing to average out the pick errors.',
      mistakes: [['**Huge errors like 1e11 km with 4 stations**', 'Not your bug: with no spare station, Gauss-Newton can run away. Report how many of the 50 failed; plot the median, not the mean.']],
    },
    GIT('Step 7: Gauss-Newton location and the 50-quake study', 'src/ test/ py/ figures/ data/picks.csv data/location.csv'),
  ],
  // Step 8: build the warning timeline
  [
    {
      task: 'In **timeline.py**, read the picks and the location, and work out the alert time: the 4th pick after the origin time, plus 2 s of processing.',
      where: '**py/timeline.py**.',
      pattern: "import numpy as np\npicks = np.loadtxt('data/picks.csv', delimiter=',')\nx, y, z, t0 = np.loadtxt('data/location.csv', delimiter=',')",
      patternNote: 'Times after the quake started are pick − t0. Sort them and take the 4th (index 3).',
      check: 'Picks minus t0: **1.95, 2.34, 3.24, 3.87** ... The alert goes out at 3.87 + 2 = **5.87 s** after the quake.',
      hints: ["{{alert = np.sort(picks[:, 2] - t0)[3] + 2.0}}"],
    },
    {
      task: 'List the cities and work out each one\'s warning: S arrival from the located hypocentre at 3.5 km/s, minus the alert time.',
      where: '**py/timeline.py**, under the alert.',
      pattern: "rows = [('Ashby', 12.4), ('Brook', 3.1)]\nfor name, secs in rows:\n    print(f'{name:<10}{secs:6.1f} s')",
      patternNote: "Cities (km): {{CITIES = {'Hollin': (33, 44), 'Marsh': (55, 40), 'Kelby': (80, 40), 'Port Ewan': (150, 40)} }}. The S time is the slanted distance ÷ 3.5: your model is acoustic, so this speed is assumed, not simulated.",
      check: 'Warnings: Hollin **−2.6 s**, Marsh **1.9 s**, Kelby **8.7 s**, Port Ewan **28.5 s**. Negative means the shaking arrives before the alert.',
      hints: ["{{s = np.sqrt((cx - x)**2 + (cy - y)**2 + z**2) / 3.5}} then {{warn = s - alert}}."],
      mistakes: [['**Every warning is about 1.1 s too big**', 'You used the raw picks, which include the source delay. Subtract t0 first.']],
    },
    {
      task: 'Work out the blind zone radius, and mark the cities inside it in the table.',
      where: '**py/timeline.py**, at the bottom.',
      check: 'The S wave travels 3.5 × 5.87 = 20.5 km before the alert; √(20.5² − 10.2²) = **17.8 km**. Hollin (5 km out) is **BLIND**; the lesson\'s 17.4 km used a slightly different alert time.',
      hints: ["{{blind = np.sqrt((3.5 * alert)**2 - z**2)}}; print {{'BLIND'}} next to any city whose warning is negative."],
    },
    {
      task: 'Run the timeline and put the table in the README with the blind zone next to it.',
      pattern: 'python py/timeline.py',
      check: 'Four rows, warnings from −2.6 to 28.5 s, and a line **blind zone: 17.8 km**. Doubling the distance (Kelby 50 km to 100 km) more than doubles the warning: every extra 3.5 km buys a second.',
    },
    GIT('Step 8: warning timeline with blind zone', 'py/ src/ data/location.csv'),
  ],
  // Step 9: build the 3D volume animation and write it up
  [
    {
      task: 'Give {{run_wave}} a keyword {{snap_every=0}}: when it is above 0, every that many steps write the field, every 2nd cell, as 32-bit numbers to **data/snaps/**.',
      where: '**src/wave.jl**, inside the loop, after the swap.',
      pattern: 'open("data/frame_$(lpad(n, 4, \'0\')).bin", "w") do io\n    write(io, Float32.(field[1:2:end, 1:2:end, 1:2:end]))\nend',
      patternNote: 'Name yours {{"data/snaps/snap_$(lpad(n, 4, \'0\')).bin"}}, from the step number n. Then in **stations.jl** pass {{snap_every=20}} to the layered run (make the folder with {{mkpath("data/snaps")}} first).',
      check: '**41** files (834 ÷ 20), each 81 × 81 × 51 × 4 bytes = **1.34 MB**, about 55 MB in all. Every 2nd cell keeps it small; every cell would be about 430 MB. The tests still pass: {{snap_every}} is 0 there.',
      mistakes: [['**SystemError: opening file "data/snaps/..."**', 'The folder does not exist. {{mkpath("data/snaps")}} before the run.']],
    },
    {
      task: 'In **view.py**, load one frame into a PyVista grid and draw it as a volume, clear where it is quiet.',
      where: '**py/view.py**: a new function {{load_frame(path)}} and a volume in place of the solid block.',
      pattern: "grid = pv.ImageData(dimensions=(81, 81, 51), spacing=(1.0, 1.0, 1.0), origin=(0, 0, 0))\ngrid.point_data['p'] = np.fromfile(path, dtype=np.float32)\npl.add_volume(grid, scalars='p', cmap='coolwarm', clim=(-a, a), opacity=[1, 0.5, 0, 0.5, 1])",
      patternNote: 'Julia writes x fastest, which is exactly the order PyVista wants, so no reshaping. Every 2nd 500 m cell is 1 km, so spacing 1 lines up with your km layout. Depth points down in Julia and up in **view.py**: use {{origin=(0, 0, -50)}} and flip the z order with {{np.fromfile(...).reshape(51, 81, 81)[::-1].ravel()}}.',
      check: 'In **data/snaps/snap_0300.bin** (step 300, 9 s) a red and blue shell about **35 km** in radius (6 s after the source peak × 5.8 km/s), centred on the quake and cut flat by the surface. Choose {{a}} as about a tenth of the largest value in that frame, or only the source shows.',
    },
    {
      task: 'Animate it: one GIF frame per snapshot, a clock in the corner, and each station turning red once its pick time has passed.',
      where: '**py/view.py**, a loop over the files; picks from **data/picks.csv**.',
      pattern: "pl = pv.Plotter(off_screen=True)\npl.open_gif('figures/wave.gif')\nfor i, path in enumerate(paths):\n    vol.mapper.scalar_range = (-a, a)\n    pl.add_text(f't = {t:.1f} s', name='clock')\n    pl.write_frame()",
      patternNote: 'Each frame: replace the volume\'s data, update the clock (a {{name}} makes it replace the old text), and set each station cone\'s colour from {{t >= pick}}. Snapshot i is at t = i × 20 × 0.03 = 0.6 i s.',
      check: '**figures/wave.gif**: 41 frames, 0.6 s apart. A at 3.1 s, B at 3.5 s ... G last at 7.6 s. The last frame is step 820, **24.6 s**.',
    },
    {
      task: 'Write the README: the headline is the warning table, then the evidence behind it, then the limits.',
      where: '**README.md** in the project folder.',
      check: 'It has: the travel-time test (**10.007 s** for 10.0 s), the dispersion table (**1.93, 0.98, 0.30%**) with the figure, the sponge (**39.9 dB**, and 23.7 and 23.8 dB for the bad sponges), the simulated location (**0.22 km** off), the 50-quake errors with the station-count figure, and the warning table with the **17.8 km** blind zone.',
    },
    {
      task: 'Write the limits section honestly.',
      check: 'At least: **acoustic**, so S times come from an assumed 3.5 km/s; **layers** only, and with this layout they do not change the first arrivals; **synthetic** data and a picker with a pretend noise floor; the 50-quake study uses the formula, not the 3D solver; a **0.5 Hz** source with only 9.3 points on its shortest wave.',
    },
    GIT('Step 9: volume animation and write-up', 'src/ py/ figures/*.png figures/wave.gif README.md'),
  ],
];
