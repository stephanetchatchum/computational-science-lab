/**
 * Build tasks for project n4p1 (Beat the Wave): TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Numbers are checked in tests/tasks_n4p1.test.ts.
 * Julia was not available while writing: the 1D numbers were recomputed with the lesson solver (src/lab/v3/lessons/n4p1.ts),
 * the 2D numbers come from a NumPy reference with exactly the same scheme (Rusanov, mirror walls, hydrostatic reconstruction).
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const GIT = (msg: string): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'Git Bash, in the project folder.',
  pattern: `git add -A\ngit commit -m "${msg}"\ngit push`,
  patternNote: 'Pure setup. {{-A}} adds everything except what **.gitignore** lists, so check that file holds **.venv/** and **out/** first. **Project.toml** and **Manifest.toml** do go in.',
  check: '{{git status}} afterwards says **nothing to commit**, and {{git log --stat -1}} shows no file from **.venv** or **out**.',
});

export const TASKS: BuildTask[][] = [
  // Step 1: put the ocean on screen
  [
    {
      task: 'Make the folders and empty files from the guide, a Python environment with the packages, and a {{.gitignore}}.',
      where: 'Git Bash, in your new project folder.',
      pattern: 'mkdir -p src test py data figures out\ntouch src/shallow.jl src/bathymetry.jl src/arrival.jl test/test_shallow.jl py/view.py py/compare.py\npython -m venv .venv\nsource .venv/Scripts/activate\npip install numpy pyvista pytest matplotlib\nprintf ".venv/\\nout/\\n" > .gitignore',
      patternNote: 'Pure setup, copy it. **matplotlib** is not in the guide\'s list: you will draw the validation plots with it. **out/** holds big generated files that never go into Git.',
      check: '{{ls src}} lists **arrival.jl  bathymetry.jl  shallow.jl**, and {{ls py}} lists **compare.py  view.py**.',
    },
    {
      task: 'Write {{make_basin(n)}}: a 2,000 km square basin, 4,000 m deep, a shelf rising to 100 m between x = 1,500 and 1,800 km, and land (depth 0) from 1,800 km on. Return the cell centres and the depth grid.',
      where: '**py/view.py**, under {{import numpy as np}}.',
      pattern: 'def make_pool(n, L=50.0):\n    dx = L / n\n    x = (np.arange(n) + 0.5) * dx              # cell centres\n    d = np.where(x < 40, 2.0, 0.0)             # 2 m deep, dry from 40 m on\n    depth = np.repeat(d[:, None], n, axis=1)   # same along y: depth[i, j], i along x\n    return x, depth',
      patternNote: 'Your depth has three pieces, so nest two {{np.where}}. Keep {{depth[i, j]}} with **i along x**: Julia will use the same order.',
      check: 'For n = 200: {{depth.shape}} is **(200, 200)**, {{depth[0, 0]}} is **4000.0**, {{depth[165, 0]}} is **1985.0**, {{depth[179, 0]}} is **165.0**, and {{(depth == 0).sum()}} is **4000** land cells.',
      hints: ['On the shelf the depth falls by 3,900 m over 300 km: 4000 − 3900 × (x − 1500e3) / 300e3.', "{{d = np.where(x < 1500e3, 4000.0, np.where(x < 1800e3, 4000.0 - 3900.0 * (x - 1500e3) / 300e3, 0.0))}} with {{L=2000e3}}"],
      mistakes: [['**depth[165, 0] is about 1972**', 'You used the cell edges {{np.arange(n) * dx}} instead of the centres. Add the 0.5.'], ['**Everything is land, or nothing is**', 'Kilometres and metres mixed: write 1500e3, not 1500.']],
    },
    {
      task: 'Draw the sea floor in 3D with PyVista, heights stretched × 50, coloured by depth, with the factor written on screen.',
      where: '**py/view.py**, inside {{if __name__ == "__main__":}} at the bottom, so {{compare.py}} can import {{make_basin}} later without opening a window.',
      pattern: "X, Y = np.meshgrid(x, x, indexing='ij')      # 'ij': X[i, j] = x[i], same order as depth\nfloor = pv.StructuredGrid(X, Y, -depth * EXAG)\np = pv.Plotter()\np.add_mesh(floor, scalars=depth.ravel(order='F'), cmap='viridis')\np.add_text(f'heights x {EXAG}', position='upper_left')\np.show()",
      patternNote: 'The same shape of code as the lesson\'s hill. Put {{EXAG = 50}} near the top: the lesson\'s answer for a 2,000 km basin 4 km deep.',
      check: 'Run {{python py/view.py}}. A shallow tray: a deep flat floor, a ramp up on one side, and a flat strip of land. **heights x 50** in the corner.',
      mistakes: [['**The ramp is along the bottom edge, not the right side**', 'You used the default {{np.meshgrid(x, x)}}, which gives Y[i, j] = x[i]: the picture is turned. Add {{indexing=\'ij\'}}.'], ['**An error about the number of scalars or points**', 'The colours must be one per point, in PyVista\'s order: {{depth.ravel(order=\'F\')}}.']],
    },
    {
      task: 'Mark four coastal towns and the quake as labelled points on the surface.',
      where: '**py/view.py**: the dictionaries near the top, outside any function; the drawing lines before {{p.show()}}.',
      pattern: "PLACES = {'Shed': (10.0, 5.0), 'Gate': (40.0, 20.0)}\npts = np.array([[x, y, 0.0] for x, y in PLACES.values()])\np.add_point_labels(pts, list(PLACES), point_size=12, point_color='yellow')",
      patternNote: "Yours: {{TOWNS = {'Southend': (1790e3, 300e3), 'Harbour': (1790e3, 900e3), 'Bayview': (1790e3, 1300e3), 'Northport': (1790e3, 1700e3)} }} and {{QUAKE = (600e3, 900e3)}}, in metres. Draw the quake in red the same way. Steps 7 and 9 use these exact names.",
      check: 'Print the straight-line distance from the quake to each town: **Southend 1332.7**, **Harbour 1190.0**, **Bayview 1255.4**, **Northport 1433.9** km.',
      hints: ['{{np.hypot(x - QUAKE[0], y - QUAKE[1]) / 1e3}}'],
      mistakes: [['**The towns sit on dry land**', 'x = 1,800 km is already land. 1,790 km is inside the last sea cell.']],
    },
    {
      task: 'Run the viewer and orbit it until you can see the whole basin, the shelf and all five markers.',
      check: 'Left-drag turns it, scroll zooms. The town labels line the edge of the shelf; the red quake is a third of the way across the deep floor. Nothing moves yet.',
      hints: ['Press **r** in the PyVista window to reset the camera if you lose the basin.'],
    },
    GIT('Step 1: basin, towns and quake on screen'),
  ],
  // Step 2: set up Julia and write the checks
  [
    {
      task: 'Install Julia, then check it runs from Git Bash.',
      where: 'Git Bash (any folder). Afterwards **close and reopen** Git Bash.',
      pattern: 'winget install --name Julia --id 9NJNWW8PVKMN -e -s msstore\n# close Git Bash, open it again, then:\njulia --version',
      patternNote: 'Pure setup. This installs **juliaup**, which keeps Julia up to date. Like installing Python once for the whole computer.',
      check: '{{julia --version}} prints **julia version 1.** followed by a number (1.10 or newer is fine).',
      mistakes: [['**julia: command not found**', 'Git Bash was open while you installed, so it still has the old PATH. Close every Git Bash window and open a new one.']],
    },
    {
      task: 'Try the three Python habits that change in Julia: counting from 1, {{end}}, and the dot.',
      where: 'The Julia prompt: type {{julia}} in Git Bash. Leave it with {{exit()}}.',
      pattern: '# Python                 # Julia\na = [10, 20, 30, 40]      a = [10, 20, 30, 40]\na[0], a[-1]               a[1], a[end]\nnp.array(a) - 1           a .- 1\nfor k in range(1, 5):     for k in 1:4\n    print(k)                  println(k)\n                          end',
      check: '{{a[1]}} gives **10**, {{a[end]}} gives **40**, {{a .- 1}} gives **[9, 19, 29, 39]**. {{maximum(abs.(fill(100.0, 3, 3) .- 100.0))}} gives **0.0**.',
      mistakes: [['**BoundsError: attempt to access 4-element Vector{Int64} at index [0]**', 'There is no element 0 in Julia. The first is {{a[1]}}.'], ['**MethodError: no method matching -(::Vector{Int64}, ::Int64)**', 'You wrote {{a - 1}}. Julia only works element by element when you ask: {{a .- 1}}.']],
    },
    {
      task: 'Make a Julia **project environment** in your project folder and add the one package you will need later (NPZ, for step 9).',
      where: 'Git Bash, in the project folder.',
      pattern: '# Python                               # Julia\npython -m venv .venv                     julia --project=.\nsource .venv/Scripts/activate            # (the flag is the "activate")\npip install numpy                        ]            <- press ], the prompt turns blue\n                                         add NPZ\n                                         <Backspace>, then exit()',
      patternNote: 'The same idea as a venv, but Julia keeps the list in two small files, **Project.toml** and **Manifest.toml**, which do go into Git. The same in code: {{using Pkg; Pkg.activate("."); Pkg.add("NPZ")}}.',
      check: 'The pkg prompt shows your **folder name** in brackets, and {{cat Project.toml}} shows a {{[deps]}} section with **NPZ** in it.',
      mistakes: [['**The pkg prompt says (@v1.12) or similar**', 'You started plain {{julia}}, so the package went into the global environment. Type {{activate .}} at the pkg prompt and add it again.'], ['**Package NPZ not found when you run a script later**', 'Run scripts that use packages with {{julia --project=. file.jl}}. The test file and **shallow.jl** use no packages, so the guide\'s shorter {{julia test/test_shallow.jl}} works for them.']],
    },
    {
      task: 'Paste the guide\'s test code into the test file, leave **shallow.jl** empty, and run it.',
      where: '**test/test_shallow.jl**. Run from the project folder.',
      pattern: 'julia test/test_shallow.jl',
      patternNote: '{{include("../src/shallow.jl")}} is read **from the test file\'s own folder**, so it finds **src/shallow.jl** wherever you run from.',
      check: 'You see an **Error During Test** with **UndefVarError** about {{step_sw}}, a summary line for **a lake at rest stays at rest** with **Error 1, Total 1**, and finally **Some tests did not pass: 0 passed, 0 failed, 1 errored, 0 broken**. The other three test sets **do not run at all**: Julia stops after the first top-level test set that fails. Red is the right start.',
      mistakes: [['**SystemError: opening file ... shallow.jl: No such file or directory**', 'The empty **src/shallow.jl** does not exist yet, or you put the tests somewhere other than **test/**.'], ['**UndefVarError: @testset not defined**', 'The first line {{using Test}} is missing.'], ['**Only one test set reported, not four**', 'Normal, see the check. Each later step turns one more test set green and lets the next one run.']],
    },
    GIT('Step 2: Julia project and the tests (red)'),
  ],
  // Step 3: write the still-lake case first
  [
    {
      task: 'Put the two fixed numbers at the top of **shallow.jl**: gravity and the dry depth.',
      where: '**src/shallow.jl**, lines 1 and 2.',
      pattern: 'const g = 9.81      # Python: G = 9.81  (const = it never changes)\nconst DRY = 1e-6    # below this depth a cell counts as dry (needed in step 4)',
      patternNote: 'Pure setup, copy it. Use exactly 9.81: the test numbers were computed with it.',
      check: 'Nothing to run yet.',
    },
    {
      task: 'Write {{face_flux(hL, qL, pL, hR, qR, pR)}}: the Rusanov flux from the lesson for one face. q is the momentum **across** the face, p the momentum **along** it. Return three numbers: the flux of h, of q and of p.',
      where: '**src/shallow.jl**, under the constants.',
      pattern: 'function cost(price, qty; tax = 0.2)   # def cost(price, qty, tax=0.2):\n    net = qty > 0 ? price * qty : 0.0  # Python: x if cond else y\n    big = max(net, 1.0)\n    return net, big * tax              # several values, like Python\nend',
      patternNote: 'Three things from the lesson board: u = q ÷ h (0 if h ≤ DRY), a = the bigger of |u| + √(g h) on each side, and flux = average of the two sides − ½ a × (right − left). Powers are {{^}}.',
      check: '{{julia}}, then {{include("src/shallow.jl")}}, then {{face_flux(100.0, 0.0, 0.0, 100.0, 0.0, 0.0)}} gives **(0.0, 49050.0, 0.0)**, and {{face_flux(2.0, 1.0, 0.0, 1.0, 0.0, 0.0)}} gives about **(2.96472, 14.97722, 0.0)**.',
      hints: ['The physical fluxes are h u, h u² + ½ g h², and h u v (v = p ÷ h).', 'Guard the square root: {{sqrt(g * max(hL, 0.0))}}. In Julia a negative number under {{sqrt}} is an error, not a NaN.', '{{a = max(abs(uL) + sqrt(g * max(hL, 0.0)), abs(uR) + sqrt(g * max(hR, 0.0)))}}, then {{Fh = 0.5 * (hL*uL + hR*uR) - 0.5 * a * (hR - hL)}}, {{Fq = 0.5 * (hL*uL^2 + 0.5*g*hL^2 + hR*uR^2 + 0.5*g*hR^2) - 0.5 * a * (qR - qL)}}, {{Fp = 0.5 * (hL*uL*vL + hR*uR*vR) - 0.5 * a * (pR - pL)}}, {{return Fh, Fq, Fp}}'],
      mistakes: [['**The second example gives about (−1.96, …)**', 'The jump term has the wrong sign: it is {{- 0.5 * a * (hR - hL)}}, right minus left.'], ['**A syntax error pointing at a double star**', 'Julia\'s power is {{^}}: {{uL^2}}, not {{uL**2}}.'], ['**UndefVarError: `face_flux` not defined after editing**', 'The REPL keeps the old file. Run {{include("src/shallow.jl")}} again after every save.']],
    },
    {
      task: 'Write {{step_sw(h, hu, hv; dx, dt)}}: loop over the x faces, compute each face flux **once**, take it from the cell on the left and give it to the cell on the right. Outside the grid use a mirror cell.',
      where: '**src/shallow.jl**, under {{face_flux}}. Start with {{nx, ny = size(h)}} and three zero arrays {{dh, dq, dp}} for the changes.',
      pattern: '# 1D generic: n cells, n + 1 faces; face i sits between cell i - 1 and cell i\nfor i in 1:n+1\n    left  = i == 1     ? -q[1] : q[i-1]     # mirror outside the left wall\n    right = i == n + 1 ? -q[n] : q[i]\n    F = 0.5 * (left + right)\n    if i > 1;  change[i-1] -= dt / dx * F; end   # leaves the cell on the left\n    if i <= n; change[i]   += dt / dx * F; end   # enters the cell on the right\nend',
      patternNote: 'Yours does this for every row j ({{for j in 1:ny, i in 1:nx+1}}), with three values per side. The mirror cell has the same h and p, and **minus** the q.',
      check: 'Nothing to test yet: the y faces come next.',
      hints: ['Left state: {{hL, qL, pL = i == 1 ? (h[1, j], -hu[1, j], hv[1, j]) : (h[i-1, j], hu[i-1, j], hv[i-1, j])}}. Right state the same with {{i == nx + 1}} and cell {{nx}} / cell {{i}}.', '{{Fh, Fq, Fp = face_flux(hL, qL, pL, hR, qR, pR)}}, then {{dh[i-1, j] -= dt/dx*Fh}} (same for dq with Fq, dp with Fp) when {{i > 1}}, and {{+=}} on cell {{[i, j]}} when {{i <= nx}}.'],
      mistakes: [['**BoundsError ... at index [65, 1]**', 'There are nx + 1 faces but only nx cells: guard the cell updates with {{i > 1}} and {{i <= nx}}.']],
    },
    {
      task: 'Add the y faces in the same function, then return the new arrays. Along y, **hv** is the momentum across the face and **hu** the one along it.',
      where: 'Inside {{step_sw}}, after the x loop. End with {{return h .+ dh, hu .+ dq, hv .+ dp}}.',
      pattern: '# the same flux function, with the two momenta swapped\nFh, Fv, Fu = face_flux(hB, pB, qB, hT, pT, qT)   # p = hv first, then q = hu',
      patternNote: 'Loop {{for i in 1:nx, j in 1:ny+1}}; face j sits between cell j − 1 and cell j. Fv changes hv and Fu changes hu.',
      check: 'A moving test in the REPL: {{h = fill(100.0, 64, 1); h[30:34, 1] .= 101.0}} (that is **5** cells: Julia ranges include both ends). Step 100 times with {{dx=1000.0, dt=1.0}}: {{sum(h)}} stays **6405.0** (to about 1e-12), {{h[32, 1]}} is about **100.38922**, {{maximum(h)}} about **100.43111**. The same bump along y ({{fill(100.0, 1, 64)}}, {{h[1, 30:34] .= 101.0}}) gives the same numbers in {{h[1, 32]}}.',
      hints: ['Start with {{hu = zeros(64, 1); hv = zeros(64, 1)}}, then {{for k in 1:100; h, hu, hv = step_sw(h, hu, hv, dx=1000.0, dt=1.0); end}} typed at the REPL. (In a script file, put such a loop inside a function.)'],
      mistakes: [['**The bump grows instead of spreading, or NaN**', 'A sign in the update: the cell on the **left** of a face loses the flux ({{-=}}), the one on the **right** gains it ({{+=}}).'], ['**The y-bump gives different numbers from the x-bump**', 'In the y loop you passed hu where hv belongs. Across a y face, hv is the normal momentum.'], ['**MethodError: no method matching step_sw(::Matrix{Float64}, ...; ...)**', 'Named arguments need their names: {{step_sw(h, hu, hv, dx=1000.0, dt=1.0)}}, and the definition needs the semicolon before them.']],
    },
    {
      task: 'Run the tests. Only the still lake needs to pass; do not move on until it does.',
      pattern: 'julia test/test_shallow.jl',
      check: 'The first summary says **a lake at rest stays at rest | 2 2** (2 passed out of 2). Then the next test set errors with **UndefVarError** about {{wave_speed}} and Julia stops: that is step 4. In the REPL, the still lake after 10,000 steps has {{maximum(abs.(h .- 100.0))}} exactly **0.0**: each face sees identical sides, so its flux cancels exactly.',
      mistakes: [['**The lake drifts by 1e-10 or more**', 'Each face flux is being computed twice (once per cell), slightly differently. Compute it once per face and use it for both cells.'], ['**It takes minutes**', 'Code at the top level of the file, outside a function, is slow in Julia. Keep the loops inside {{step_sw}}.']],
    },
    GIT('Step 3: shallow-water step, still lake passes'),
  ],
  // Step 4: validate against the dam break
  [
    {
      task: 'Write {{wave_speed(depth)}} and {{cfl_dt(dx, depth)}} as one-line functions.',
      where: '**src/shallow.jl**, under the constants.',
      pattern: 'fall_speed(h) = sqrt(2 * g * h)     # def fall_speed(h): return ...',
      check: '{{wave_speed(4000.0)}} gives **198.09088823063013**; {{cfl_dt(1000.0, 4000.0)}} gives **5.048187773461523**. The tests now get one test set further.',
      hints: ['The CFL limit is dt = dx ÷ c, with c the wave speed.', '{{wave_speed(depth) = sqrt(g * depth)}} and {{cfl_dt(dx, depth) = dx / wave_speed(depth)}}'],
      mistakes: [['**wave_speed gives 198.057 and the test fails**', 'You used g = 9.80665. The test values use 9.81, and 0.034 is outside its tolerance of 0.02.'], ['**cfl_dt gives 4.543**', 'You put the 0.9 safety factor inside {{cfl_dt}}. The function is the **limit**; the factor goes where you choose dt.']],
    },
    {
      task: 'Write {{dam_break_analytic(h0)}}: Ritter\'s depth and water speed at the dam, and the front speed, returned as three numbers.',
      where: '**src/shallow.jl**, under {{cfl_dt}}.',
      pattern: 'function circle(r)\n    return pi * r^2, 2 * pi * r\nend\na, e = circle(2.0)',
      check: '{{dam_break_analytic(10.0)}} gives **(4.444444444444445, 6.603029607687671, 19.809088823063014)**. Run the tests: all **four** test sets pass, with **2, 1, 1 and 3** passes.',
      hints: ['From the lesson board: 4/9 × h0, 2/3 × c0, 2 × c0, with c0 = √(g h0).', '{{c0 = wave_speed(h0)}}, then {{return 4/9 * h0, 2/3 * c0, 2 * c0}}'],
    },
    {
      task: 'Make the solver safe on dry ground: after the update, no negative depth, and no momentum in a dry cell.',
      where: 'The {{return}} line of {{step_sw}}: build the new arrays first, fix them, then return.',
      pattern: 'level = max.(level, 0.0)                    # dot: max on every element\nflow[level .<= DRY] .= 0.0                  # set flow to 0 wherever the level is tiny',
      check: '{{h = reshape([10.0, 10.0, 0.0, 0.0], 4, 1)}} with zero hu, hv; one {{step_sw}} with {{dx=1.0, dt=0.01}} gives h about **[10.0, 9.50477, 0.49523, 0.0]** and hu **[0.0, 2.4525, 2.4525, 0.0]**. No NaN.',
      hints: ['{{face_flux}} already avoids dividing by a dry depth (step 3). This task is only about the result.', '{{hn = max.(h .+ dh, 0.0); qn = hu .+ dq; pn = hv .+ dp; qn[hn .<= DRY] .= 0.0; pn[hn .<= DRY] .= 0.0; return hn, qn, pn}}'],
      mistakes: [['**NaN everywhere after one step**', 'Somewhere u = q ÷ h divides 0 by 0 in a dry cell. Use {{h > DRY ? q / h : 0.0}}.'], ['**DomainError with -1.2e-5: sqrt was called with a negative real argument**', 'A depth went slightly negative. Julia stops instead of making NaN. Clip with {{max.(…, 0.0)}} and guard {{sqrt(g * max(h, 0.0))}}.']],
    },
    {
      task: 'Write {{fastest(h, hu, hv)}} and {{dam_break_run(n; h0 = 10.0, t_end = 10.0)}}: a 1,000 m channel from −500 to 500 m as an n × 1 grid, lake on the left, dry on the right, stepping with dt = 0.45 × dx ÷ fastest until 10 s.',
      where: '**src/shallow.jl**, under {{step_sw}}. Return {{x, h, hu}} (as columns: {{h[:, 1]}}).',
      pattern: 'x = [-5.0 + (i - 0.5) * dx for i in 1:n]      # centres; Python: (np.arange(n) + 0.5) * dx\nt = 0.0\nwhile t < t_end - 1e-12\n    dt = min(0.45 * dx / fastest(h, hu, hv), t_end - t)   # never step past the end\n    # ... step, then t += dt\nend',
      patternNote: 'A grid with one column is a 1D channel: the y faces are walls with nothing moving, so they change nothing. Why 0.45, not 0.9: the same function runs 2D grids later, where the limit is half (step 5).',
      check: 'With n = 200: **61** steps; the depth at the dam (the mean of cells {{n ÷ 2}} and {{n ÷ 2 + 1}}) is about **4.7456 m**, **6.77%** above 4.4444; the water speed there (mean of hu ÷ h in those cells) about **6.0368 m/s**, **8.58%** below 6.6030.',
      hints: ['{{fastest}}: the biggest {{max(abs(u), abs(v)) + sqrt(g * h)}} over all cells, with u = 0 in dry cells.', 'Julia\'s {{÷}} (type {{\\div}} then Tab) is Python\'s {{//}}. With 1-based counting, the two cells beside x = 0 are {{n ÷ 2}} and {{n ÷ 2 + 1}}; in Python they were {{n//2 - 1}} and {{n//2}}.', '{{h = reshape([xi < 0 ? h0 : 0.0 for xi in x], n, 1)}}, {{hu = zeros(n, 1)}}, {{hv = zeros(n, 1)}}'],
      mistakes: [['**The step count is 1 more, and the numbers differ a little**', 'Without the {{- 1e-12}} in the while test, rounding can leave a tiny extra step at the end.'], ['**Depth at the dam is 10 or 0**', 'You read one cell, off by one. Print {{x[n ÷ 2]}} and {{x[n ÷ 2 + 1]}}: about −2.5 and +2.5 for n = 200.']],
    },
    {
      task: 'Add a fifth test set: the solver\'s depth and speed at the dam within **2%** of Ritter, with **1,600** cells.',
      where: 'Bottom of **test/test_shallow.jl**.',
      pattern: '@testset "my model matches the book" begin\n    mine = 4.36; exact = 4.4444\n    @test abs(mine - exact) / exact < 0.02\nend',
      check: 'With 1,600 cells: depth **4.5153 m (1.60%)**, speed **6.4776 m/s (1.90%)**, 580 steps. The tests now show **five** test sets, **9** passes in all (2 + 1 + 1 + 3 + 2), not the four the guide mentions.',
      mistakes: [['**Fails with 800 cells: 2.68% and 3.25%**', 'Not a bug: a first-order solver smears the corner where the dam stood. 200 cells: 6.8% / 8.6%; 400: 4.4% / 5.4%; 1,600 passes both.'], ['**The speed passes but only just**', 'Expected: 1.90% against a 2% limit. Do not loosen the test to 3% to feel safe; 3,200 cells give 0.93% and 1.09% if you want margin.']],
    },
    {
      task: 'Save the 1,600-cell profile to a CSV and plot it against Ritter\'s exact shape in Python.',
      where: 'A function {{dam_break_demo()}} in **shallow.jl**, called inside {{if abspath(PROGRAM_FILE) == @__FILE__ ... end}} at the very bottom; a function {{plot_dam_break()}} in **py/compare.py**.',
      pattern: '# Python: if __name__ == "__main__":\nif abspath(PROGRAM_FILE) == @__FILE__\n    mkpath("out")                                   # os.makedirs(..., exist_ok=True)\n    open("out/table.csv", "w") do io                # with open(...) as io:\n        println(io, "x,y")\n        for i in eachindex(xs)\n            println(io, xs[i], ",", ys[i])\n        end\n    end\nend',
      patternNote: 'The guard keeps the demo out of your tests ({{include}} would otherwise run it). Write columns **x,h,u** to **out/dam_break.csv**. Plotting in Python keeps Julia free of packages, so the tests stay fast. In {{plot_dam_break}} read it with {{np.loadtxt(..., delimiter=",", skiprows=1)}} and draw the exact depth (2c0 − x/t)² ÷ 9g between −c0 t and 2c0 t; save **figures/dam_break.png**.',
      check: 'Run {{julia src/shallow.jl}}, then {{python py/compare.py}}. The curves agree in the middle; at the front, the exact water reaches **198 m** while yours ends (h > 1 mm) near **164 m**. Write that in your notes: it is numerical dissipation, not something to tune away.',
      mistakes: [['**Running the tests now also writes the CSV**', 'The demo is outside the {{if abspath(PROGRAM_FILE) == @__FILE__}} block.']],
    },
    GIT('Step 4: wave speed, CFL, Ritter; dam break within 2%'),
  ],
  // Step 5: demonstrate the CFL limit
  [
    {
      task: 'Write {{cfl_history(ratio; steps = 150)}}: 200 cells of 1 km, 4,000 m deep, a 1 m bump, a **fixed** dt = ratio × {{cfl_dt(1000.0, 4000.0)}}. After each step record the highest point above 4,000 m; stop early if it passes 1e6 m or is not a number.',
      where: '**src/shallow.jl**, above the {{if abspath(...)}} block.',
      pattern: 'peaks = Float64[]                 # Python: peaks = []\nfor k in 1:steps\n    # ... step ...\n    m = maximum(level) - 10.0\n    push!(peaks, m)                # peaks.append(m)\n    (!isfinite(m) || m > 1e6) && break\nend',
      patternNote: 'The bump is {{4000.0 + exp(-((x - 100e3) / 2e3)^2)}} with {{x = (i - 1) * dx}}: the lesson\'s picture counts from x = 0, so subtract 1 from the Julia index.',
      check: '{{length(cfl_history(0.9))}} is **150**; its first value about **0.8009** and last about **0.1790**. {{cfl_history(1.1)}} stops after **83** steps: it creeps for about 30 steps, passes 10 m at step **52**, 1,000 m at step **77**, and 1e6 m at step **83**.',
      hints: ['{{h = reshape([4000.0 + exp(-(((i - 1) * 1000.0 - 100e3) / 2e3)^2) for i in 1:200], 200, 1)}}', '{{dt = ratio * cfl_dt(1000.0, 4000.0)}}, outside the loop.'],
      mistakes: [['**1.1 never blows up**', 'You choose dt from {{fastest}} each step with 0.45. This demo needs the fixed dt from the ratio.'], ['**0.9 blows up too**', 'You ran it on a 2D grid (200 × 200). With x and y fluxes added in one step, the 2D limit is **half** the 1D one: 0.9 diverges within a few dozen steps there. This demo is 1D (200 × 1).'], ['**DomainError from sqrt**', 'The blown-up depth went negative. Keep the clip from step 4 ({{max.(…, 0.0)}}).']],
    },
    {
      task: 'Run both and write each history to a CSV, from the main block.',
      where: 'Inside the {{if abspath(PROGRAM_FILE) == @__FILE__}} block, next to {{dam_break_demo()}}.',
      pattern: 'for r in (0.9, 1.1)\n    p = cfl_history(r)\n    println("ratio $r: $(length(p)) steps, last peak $(p[end])")   # f-string: "$name" and "$(expr)"\nend',
      patternNote: 'Write **out/cfl_0.9.csv** and **out/cfl_1.1.csv** with columns **step,peak**, the same way as the dam-break CSV.',
      check: '{{julia src/shallow.jl}} prints **ratio 0.9: 150 steps** and **ratio 1.1: 83 steps** with a last peak of about **1.7e6** m. {{julia test/test_shallow.jl}} still shows 5 test sets and prints nothing from the demo.',
    },
    {
      task: 'Plot both histories on a log axis and save the picture for the README.',
      where: '**py/compare.py**, a new function {{plot_cfl()}}, called at the bottom.',
      pattern: "plt.semilogy(steps, peaks, label='0.9 x limit')\nplt.xlabel('step'); plt.ylabel('highest point above 4,000 m (m)')\nplt.savefig('figures/cfl.png', dpi=150)",
      check: '**figures/cfl.png**: the 0.9 curve stays below 1 m for all 150 steps; the 1.1 curve wobbles near 1 m, then climbs in an almost straight line on the log axis and leaves the chart at step 83.',
    },
    {
      task: 'Write the CFL paragraph of your README while the numbers are fresh.',
      where: 'A new **README.md** in the project folder, section **CFL limit**.',
      check: 'It names the limit **5.048 s** (dx = 1 km, 4,000 m), the two runs (0.9: bounded, peak 0.18 m after 150 steps; 1.1: past 1e6 m at step 83), the picture, and one sentence: in 2D the safe factor is about 0.5, which is why your runs use 0.45.',
      hints: ['Embed the picture with {{![CFL demonstration](figures/cfl.png)}}.'],
    },
    GIT('Step 5: CFL demonstration, 0.9 bounded and 1.1 diverging'),
  ],
  // Step 6: load real bathymetry and go 2D
  [
    {
      task: 'Write {{make_basin(n; L = 2000e3)}} in Julia: the same basin as in step 1, returning {{depth, dx}}. Then include the file at the top of **shallow.jl**.',
      where: '**src/bathymetry.jl**; and {{include("bathymetry.jl")}} as the first line of **src/shallow.jl** (paths are read from shallow.jl\'s own folder).',
      pattern: 'function make_pool(n; L = 50.0)\n    dx = L / n\n    depth = zeros(n, n)\n    for j in 1:n, i in 1:n\n        x = (i - 0.5) * dx            # Python: (i + 0.5) * dx with i from 0\n        depth[i, j] = x < 40 ? 2.0 : 0.0\n    end\n    return depth, dx\nend',
      patternNote: 'Same three pieces as your Python version, with {{if / elseif / else / end}}.',
      check: 'For n = 200: {{dx}} is **10000.0**; {{depth[1, 1]}} is **4000.0**, {{depth[166, 1]}} **1985.0**, {{depth[180, 1]}} **165.0**, {{count(depth .== 0)}} **4000**. Every index is one more than in Python ({{depth[165, 0]}} there).',
      hints: ['GEBCO is optional: if you use a tile, read it with NCDatasets as in the lesson, add {{using NCDatasets}} at the top of bathymetry.jl, and from then on run everything with {{julia --project=.}}.'],
      mistakes: [['**depth[165, 1] is 1985 instead of depth[166, 1]**', 'You kept Python\'s (i + 0.5). In Julia the first cell is i = 1, so its centre is (i − 0.5) × dx.']],
    },
    {
      task: 'Give {{step_sw}} two optional keywords, the floor height {{z}} and a {{sea}} mask, and treat every face next to a land cell as a wall (mirror the sea cell). Land cells never change.',
      where: 'The {{function step_sw}} line and the two places where you pick the left and right states.',
      pattern: 'function area(w; h = w, scale = ones(size(w)))   # a default can use an earlier argument\n    ...\nend',
      patternNote: 'Your line: {{function step_sw(h, hu, hv; dx, dt, z = zeros(size(h)), sea = trues(size(h)))}}. The old tests pass no z or sea, so they keep working. A face between two land cells gets flux 0.',
      check: '{{julia test/test_shallow.jl}}: still 5 test sets, 9 passes. Nothing changed for the old cases.',
      hints: ['A land neighbour is treated like the edge of the grid: use the mirror of the sea cell (same h and z, minus the normal momentum).', 'After the update: {{hn[.!sea] .= 0.0}} and the same for the momenta.'],
    },
    {
      task: 'Add **hydrostatic reconstruction** at every face, so still water stays still over a sloping floor.',
      where: 'Inside both face loops of {{step_sw}}, between choosing the two sides and calling {{face_flux}}.',
      pattern: '# at one face, left side L and right side R, floor heights zL and zR\nzs  = max(zL, zR)\nhLs = max(0.0, hL + zL - zs)          # depth seen above the higher floor\nhRs = max(0.0, hR + zR - zs)\n# flux of the starred states, same velocities as before\nFh, Fq, Fp = face_flux(hLs, hLs * uL, hLs * vL, hRs, hRs * uR, hRs * vR)\nFq_left  = Fq + 0.5 * g * (hL^2 - hLs^2)   # what the left cell loses\nFq_right = Fq + 0.5 * g * (hR^2 - hRs^2)   # what the right cell gains',
      patternNote: 'This is the general recipe, copy it. Only the momentum across the face gets the two different values; the water flux Fh stays one number per face, so water is still conserved exactly.',
      check: 'Add a sixth test set: {{depth, dx = make_basin(50)}}, {{h = copy(depth)}}, zero momenta, {{z = -depth}}, {{sea = depth .> 0}}, 100 steps with dt = 0.45 × dx ÷ fastest, then {{@test maximum(abs.(h .- depth)) < 1e-10}}. Reference: exactly **0.0**, with stray momentum about **5e-11**.',
      mistakes: [['**The still lake moves by kilometres**', 'Without reconstruction (or without passing {{z}}) the 4,000 m water simply pours onto the shelf: about **3,620 m** of change after 100 steps in the reference.'], ['**It moves by about 1e-6**', 'You gave both cells the same momentum flux. Each side needs its own correction term.']],
    },
    {
      task: 'Add a seventh test set: total water conserved to 1e-10 while a wave crosses the basin with land walls.',
      where: 'Bottom of **test/test_shallow.jl**.',
      pattern: 'v0 = sum(depth) * dx * dy\n# ... run many steps ...\nv1 = sum(depth) * dx * dy\n@test abs(v1 - v0) / v0 < 1e-10',
      patternNote: 'Use {{make_basin(50)}}, a 2 m bump {{2 * exp(-r^2 / (2 * 40e3^2))}} around (600 km, 900 km) on the sea cells, and 100 steps.',
      check: 'Reference relative change: **0.0** (any rounding left is around 1e-16). The tests now show **seven** test sets, **11** passes.',
      mistakes: [['**Relative change around 1e-4**', 'Water is leaking through land faces or the edges. Check that a face next to land uses the mirror and that land cells are reset to 0 only when they were land to begin with.']],
    },
    {
      task: 'Add {{basin_demo()}} to the main block: the 200 × 200 basin, the 2 m bump at the quake, two hours of simulated time; print the volume change and where the wave is after one hour.',
      where: '**src/shallow.jl**, a function above the main block, called inside it.',
      check: '{{julia src/shallow.jl}}: the first dt is about **22.71 s**; two hours take **317** steps; volume change **0.0**. After the first hour (step **159**), the highest point in row **91** (the quake\'s row) is about **0.067 m** at x ≈ **1,355 km**: from 600 km at roughly 713 km/h, plus half the bump\'s width.',
      mistakes: [['**NaN after about 30 steps**', 'You used 0.9 × dx ÷ fastest. In 2D use 0.45.']],
    },
    GIT('Step 6: 2D basin with land walls, still lake and volume tests'),
  ],
  // Step 7: compute arrival times and compare with observations
  [
    {
      task: 'Start **arrival.jl**: include the solver, copy the towns and the quake from **view.py**, and write {{start_bump(depth, dx; A = 2.0, sigma = 40e3)}} that returns the starting h.',
      where: '**src/arrival.jl**. First line: {{include("shallow.jl")}}.',
      pattern: "towns = Dict('Shed' => (10.0, 5.0), 'Gate' => (40.0, 20.0))   # Python: {'Shed': (10.0, 5.0), ...}\nfor (name, (x, y)) in towns\n    i = floor(Int, x / dx) + 1    # +1: Julia counts cells from 1\nend",
      patternNote: 'In Julia, text in double quotes: {{"Harbour" => (1790e3, 900e3)}}. The bump is the lesson\'s A × exp(−r² ÷ 2σ²), added to the depth on sea cells only.',
      check: 'For n = 200 the bump\'s highest cell is **[60, 90]** with **1.969 m** (the quake sits on a cell corner), and its volume {{sum(h .- depth) * dx^2}} is about **2.0106e10 m³** = 2π σ² A. Harbour is cell **[180, 91]**.',
      mistakes: [['**Harbour is cell [179, 90]**', 'The Python index. Add 1 in Julia.']],
    },
    {
      task: 'Write {{run_arrivals(n; mark = 0.02, t_end = 3 * 3600)}}: step the basin, and for every town record the first time η = h − depth passes the mark, the highest η, and when it happened.',
      where: '**src/arrival.jl**, under {{start_bump}}.',
      pattern: 'arrived = Dict(name => NaN for name in keys(towns))   # NaN = not yet\nif isnan(arrived[name]) && eta > mark\n    arrived[name] = t\nend',
      check: 'n = 200 takes **476** steps. First arrival (minutes): **Southend 113.6, Harbour 100.7, Bayview 107.1, Northport 123.4**. Highest η and its time: **0.080 m at 128.0**, **0.092 at 115.5**, **0.086 at 121.5**, **0.073 at 137.1**.',
      hints: ['Record after each step, using the time after the step: {{t += dt}} first, then the checks.'],
      mistakes: [['**A town never arrives with mark = 0.05**', 'On a coarse grid the solver flattens the wave: with n = 100 the peaks are only 0.04 to 0.05 m. Use 0.02 and write the mark next to your results.']],
    },
    {
      task: 'Write the results to **out/arrivals.csv** from a main block in **arrival.jl**.',
      where: 'Bottom of **src/arrival.jl**, inside {{if abspath(PROGRAM_FILE) == @__FILE__ ... end}}.',
      check: '{{julia --project=. src/arrival.jl}} writes a CSV with header **town,first_min,peak_m,peak_min** and four rows. {{julia src/shallow.jl}} does **not** run it: the guard in shallow.jl compares with its own file name.',
    },
    {
      task: 'In **compare.py**, read the CSV and compare each town with a travel-time estimate: the time along the straight line from the quake, adding up distance ÷ √(g h) over small pieces.',
      where: '**py/compare.py**, a function {{compare_arrivals()}}. Import {{make_basin}}, {{TOWNS}} and {{QUAKE}} from **view.py** ({{from view import TOWNS, QUAKE}} works because Python adds **py/** to the path).',
      pattern: 's = np.linspace(0, 1, 20001)\npath_x = x0 + s * (x1 - x0)       # 20,000 small pieces along the line\nspeed = np.sqrt(9.81 * depth_along_path)\nminutes = np.trapezoid(1 / speed, s) * length / 60',
      check: 'Estimates: **Southend 128.9, Harbour 115.1, Bayview 121.4, Northport 138.7** min. Your **peak** times land within about 2 minutes of them (−0.9, +0.4, +0.1, −1.6). Your **first** arrivals come about 14 to 15 min earlier: the leading edge of a 40 km wide bump, smeared further ahead by the solver.',
      mistakes: [['**Estimates hours out**', 'Kilometres used as metres somewhere: depth and distance must both be in metres.']],
    },
    {
      task: 'Add the published observations, or say honestly that there are none.',
      where: '**data/observed.csv** (town,observed_min,source) and the README.',
      check: 'If you used a GEBCO tile and a real event (for example Sumatra 2004), list each observed time with its source, and {{compare.py}} prints **yours − observed** in minutes. With the generated basin there is no real event: the table compares with the estimate above, and the README says so in one sentence.',
      hints: ['The guide\'s anchor: at 4,000 m, 1,700 km takes about 2.4 hours (143 min). Real arrivals in Sri Lanka in 2004 were around 2 hours.'],
    },
    GIT('Step 7: arrival times and comparison table'),
  ],
  // Step 8: add shoaling and report run-up
  [
    {
      task: 'Write {{shoaling_run(slope_km; dx = 500.0)}}: a 1D channel (n × 1) of 300 km at 4,000 m, a slope of {{slope_km}} up to 50 m, then 150 km of shelf, with a 0.5 m bump moving right. Record the highest η in every cell.',
      where: '**src/shallow.jl**, above the main block.',
      pattern: 'eta = 0.5 * exp(-((x - 150e3) / 30e3)^2)\nh  = depth + eta\nhu = h * eta * sqrt(g / depth)      # a wave that only moves to the right',
      patternNote: 'Do it for every cell with dots, or in a comprehension. Floor {{z = -depth}}. This is 1D, so dt = 0.9 × dx ÷ fastest is allowed. Stop when η in the cell 40 km before the end passes 5% of 0.5 m: {{probe = round(Int, (L - 40e3) / dx) + 1}}.',
      check: 'With a 100 km slope and dx = 500 m it stops after about **2,582** steps; the highest η on the first slope cell is about **0.515 m**, on the last about **1.163 m**.',
      mistakes: [['**The wave splits in two and half goes left**', 'You started with hu = 0. A still bump splits; give it the right-moving momentum above.']],
    },
    {
      task: 'Fit the exponent: the slope of log(highest η) against log(depth), using only the cells on the slope.',
      where: 'End of {{shoaling_run}}; return the exponent.',
      pattern: 'A = [ones(length(x)) log.(x)]     # two columns\ncoef = A \\ log.(y)                 # least squares, like np.polyfit\np = coef[2]',
      check: '100 km slope, dx = 500 m: about **−0.244**, close to Green\'s **−0.25**.',
      hints: ['On the slope means {{L0 < x < L0 + Ls}}: {{on = (x .> 300e3) .& (x .< 300e3 + slope_km * 1e3)}}.'],
    },
    {
      task: 'Check how much the grid and the slope matter, and write all of it down.',
      check: '100 km slope: dx 1,000 m gives **−0.226**, 500 m **−0.244**, 250 m **−0.253**. A long 400 km slope at dx = 1,000 m gives only **−0.111** (−0.167 at 500 m, −0.204 at 250 m): over a longer trip the first-order solver flattens the wave more. A steep 10 km slope gives **−0.080**: reflection, as the lesson says.',
      mistakes: [['**You get about −0.11 and think the solver is broken**', 'It is numerical dissipation on a long trip, the same thing that slowed the dam-break front. Halve dx and watch the exponent move towards −0.25.']],
    },
    {
      task: 'Report the exponent, and the wave height at the coast instead of run-up.',
      where: 'README, section **Shoaling and coast heights**.',
      check: 'The section gives the exponent with its slope length and dx (for example **−0.244, 100 km slope, dx = 500 m**), the grid study above, and the highest η in each town\'s cell from step 7 (**0.073 to 0.092 m** at n = 200), labelled "wave height in the last sea cell, not run-up: the model has no wetting and drying".',
    },
    GIT('Step 8: shoaling exponent and coast heights'),
  ],
  // Step 9: build the 3D animated ocean
  [
    {
      task: 'Make {{run_arrivals}} save η every 5 steps as numbered .npy frames, plus the depth and the frame times.',
      where: '**src/arrival.jl**: {{using NPZ}} at the top, the saving inside the step loop.',
      pattern: 'if k % every == 0\n    f += 1\n    name = "out/frames/frame_" * lpad(f, 4, \'0\') * ".npy"   # * joins text in Julia\n    npzwrite(name, Float32.(eta))\nend',
      patternNote: '{{mkpath("out/frames")}} once first. Also {{npzwrite("out/depth.npy", depth)}} and a CSV of frame times. From now on run it with {{julia --project=. src/arrival.jl}}.',
      check: 'A 3-hour run at n = 200 has 476 steps, so **95** frames, **frame_0001.npy** to **frame_0095.npy**, each about **160 kB** (200 × 200 × 4 bytes).',
      mistakes: [['**ArgumentError: Package NPZ not found**', 'Run with {{--project=.}}, or add NPZ to this project (step 2).']],
    },
    {
      task: 'Check that Python reads the frames the right way round.',
      where: 'A Python prompt in the project folder.',
      pattern: "import numpy as np\neta = np.load('out/frames/frame_0020.npy')\nprint(eta.shape, eta[100, 90], eta[90, 100])",
      check: 'Shape **(200, 200)**. Frame 20 is after step 100 (t ≈ 2,271 s): Julia {{eta[101, 91]}} ≈ **0.0036** and {{eta[91, 101]}} ≈ **−0.0610**; Python {{eta[100, 90]}} and {{eta[90, 100]}} must give the same two numbers.',
      mistakes: [['**The two numbers come out swapped**', 'The array arrived transposed. Use {{eta.T}} in Python, and say so in a comment.']],
    },
    {
      task: 'Animate the sea surface in **view.py**: one mesh, warped by η × 20,000, coloured by η, with a clock and the factor on screen; write a movie.',
      where: '**py/view.py**, a new function {{animate()}}, called from the main block instead of the floor view (keep the floor code in its own function).',
      pattern: "p = pv.Plotter(off_screen=True)\nsurf = pv.StructuredGrid(X, Y, np.zeros_like(X))\np.add_mesh(surf, cmap='coolwarm', clim=[-0.1, 0.1])\np.open_movie('figures/ocean.mp4')\nfor f, t in enumerate(times, start=1):\n    eta = np.load(f'out/frames/frame_{f:04d}.npy')\n    surf.points[:, 2] = eta.ravel(order='F') * EXAG_SEA\n    p.add_text(f't = {t / 60:.0f} min   sea heights x {EXAG_SEA}', name='clock')\n    p.write_frame()\np.close()",
      patternNote: 'The lesson\'s answer: a 1 m wave in a 2,000 km basin needs × 20,000 to be 1% of the width. This is a different factor from the floor\'s × 50, so never draw both in one view without two labels.',
      check: '**figures/ocean.mp4**: a ring spreads from the quake, slows and bunches over the shelf, and reflects off the coast. The label reads **sea heights x 20000**.',
      mistakes: [['**An error about imageio or ffmpeg**', 'Movies need two more packages: {{pip install imageio imageio-ffmpeg}}.'], ['**The colours never change**', 'Update the scalars too: {{surf[\'eta\'] = eta.ravel(order=\'F\')}} and colour by that name.']],
    },
    {
      task: 'Make the arrival-time map: in Julia keep, for every sea cell, the first time η passed the mark; save it; draw it as a second view with lines every 20 minutes.',
      where: 'Julia: {{amap = fill(NaN, n, n)}} in {{run_arrivals}}, saved as **out/arrival_map.npy** in minutes. Python: {{plot_arrival_map()}} in **view.py** (matplotlib {{contourf}} and {{contour}} are fine), saved to **figures/arrival_map.png**.',
      check: 'Every one of the **36,000** sea cells is reached within 3 hours. Quake cell [61, 91]: **0.4** min (the first step); Harbour [180, 91]: **100.7**; corner [1, 1]: **74.6**; the last, [180, 200]: **136.3** min. The lines bunch up over the shelf.',
      mistakes: [['**Land is coloured as arriving at 0**', 'Land cells must stay NaN; matplotlib leaves NaN blank.']],
    },
    GIT('Step 9: animated ocean and arrival-time map'),
  ],
  // Step 10: write it up
  [
    {
      task: 'Rerun the arrivals at n = 100 and n = 400, so every arrival time has its grid next to it.',
      where: 'Call {{run_arrivals(100)}} and {{run_arrivals(400)}} (save to differently named CSVs).',
      check: 'Harbour first arrival: **98.4** (dx = 20 km), **100.7** (10 km), **102.0** min (5 km): each halving changes it by about half as much as the last, as a first-order method should. Harbour\'s peak time barely moves (113.6, 115.5, 114.9), while its height grows (0.051, 0.092, 0.148 m).',
    },
    {
      task: 'Write the README headline: the arrival-time table.',
      where: '**README.md**, first section.',
      check: 'A table with one row per town: first arrival, peak time, estimate or observed time, the difference in minutes, the mark (0.02 m) and dx (10 km). Harbour reads **100.7 / 115.5 / 115.1 / +0.4 (peak)**.',
    },
    {
      task: 'Write the evidence sections, each with its number.',
      check: 'Still lake: **0.0** after 10,000 steps. Ritter: **1.60%** and **1.90%** at 1,600 cells, front **164 m** instead of 198 m. CFL: 0.9 bounded, 1.1 past 1e6 m at step **83**, and 0.5 as the 2D factor. Volume: **0.0** relative change. Shoaling: your exponent with slope and dx.',
    },
    {
      task: 'Write the **Limits** section: shallow-water approximation, no wetting and drying, no dispersion, a simplified source, coarse bathymetry. For each, one sentence on what it might shift.',
      check: 'Five short paragraphs. For example: no dispersion, so a 20 km wave in 4,000 m would travel at 198 m/s here but about 163 m/s in reality; a coarse grid flattens the wave and moves first arrivals by a few minutes (your grid study).',
    },
    {
      task: 'Add the pictures and check the README shows them.',
      pattern: '![Arrival-time map](figures/arrival_map.png)',
      check: '{{ls figures}} lists **arrival_map.png  cfl.png  dam_break.png  ocean.mp4** (plus a shoaling plot if you made one), and each picture appears in the README preview.',
    },
    GIT('Step 10: write-up'),
  ],
];
