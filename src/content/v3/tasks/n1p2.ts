/**
 * Build tasks for project n1p2: TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Numbers are checked in tests/tasks_n1p2.test.ts.
 *
 * Names used across steps (keep them identical):
 *   units: km and hours everywhere (speeds in km/h; wind files in m/s are multiplied by 3.6).
 *   src/viewer.py   hills(X, Y), load_terrain(), run(), EXAG
 *   src/rules.py    separation(me, others, radius), alignment(my_vel, vel_others), cohesion(me, others)
 *   src/agents.py   WEIGHTS, NEIGHBOUR_RADIUS, SEP_RADIUS, MAX_SPEED, cap_speed(v), step_agents(pos, vel, dt)
 *   src/fast.py     neighbour_pairs(pos, radius), steer_from_pairs(pos, vel, i, j), step_fast(pos, vel, dt, wind=None, rules_off=False, grid=False),
 *                   neighbour_pairs_grid(pos, radius), make_swarm(n, seed)
 *   src/wind.py     LAT0, LON0, KM_PER_DEG, START, make_wind_file(), to_latlon(x_km, y_km), wind_at(ds, hours, x_km, y_km)
 *   src/breeding.py rainfall(weeks), vegetation(rain, lag), multiplier(veg), grow(n0, veg)
 *   src/forecast.py N, DT, NOISE, LEADS, start_swarm(seed), run_model(...), run_baseline(...), scorecard(ds, runs),
 *                   in_strip(points, centre), best_strips(points, n_planes), season(ds, policy, seed, days)
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const GIT = (n: number, msg: string): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'Git Bash, in the project folder.',
  pattern: `git add src/ tests/\ngit commit -m "Step ${n}: ${msg}"\ngit push`,
  check: '{{git status}} afterwards says **nothing to commit**. **.venv** must never be added, and nor must big data files you downloaded (put {{data/*.nc}} in **.gitignore** if they are over a few MB).',
});

export const TASKS: BuildTask[][] = [
  // Step 1: put a swarm on screen
  [
    {
      task: 'Install the packages, including a window library for VisPy, then make the project files.',
      where: 'Git Bash, in a new project folder with its own **.venv** switched on (same routine as Projects 1 to 3).',
      pattern: 'pip install numpy scipy xarray pytest matplotlib vispy pyqt6\nmkdir src tests data\ntouch src/__init__.py src/rules.py src/agents.py src/fast.py src/wind.py\ntouch src/breeding.py src/forecast.py src/viewer.py src/main.py tests/test_locust.py',
      patternNote: 'Pure setup, copy it. VisPy draws, but it needs a window library underneath: **pyqt6** is that library. The guide\'s list forgets it.',
      check: '{{ls src}} lists the nine files. {{python -c "import vispy, xarray; print(\'ok\')"}} prints **ok**.',
      mistakes: [['**RuntimeError: Could not import any of the backends** when the window opens', 'VisPy has no window library. {{pip install pyqt6}} (or {{pip install glfw}} if PyQt will not install).']],
    },
    {
      task: 'In **viewer.py**, write {{hills(X, Y)}}, a formula for the land height in metres, and {{load_terrain()}}, which builds a 101 × 101 grid from it, 200 km wide, centred on (0, 0).',
      where: '**src/viewer.py**, top of the file. Line 1 is a comment: {{# UNITS: km and hours. x = east, y = north, z = up. Heights in the grid are metres.}}',
      pattern: "import numpy as np\n\ndef bowl(X, Y):\n    return 50 + 0.01 * (X ** 2 + Y ** 2)       # metres\n\nxs = np.linspace(-10, 10, 21)        # 21 points from -10 to 10 km\nX, Y = np.meshgrid(xs, xs)           # X[row, col] = xs[col], Y[row, col] = xs[row]\ngrid = bowl(X, Y)                    # shape (21, 21); grid[row = y, col = x]",
      patternNote: 'Same layout as your Project 2 grid: row is y, column is x. Yours uses 101 points from −100 to 100 km (2 km apart) and two hills on a gentle slope instead of a bowl. If you have your Project 2 tile, you may use that instead; then your check numbers differ.',
      check: 'Add {{g = load_terrain(); print(g.shape, g.min(), g.max(), g.mean())}} for one run: **(101, 101)**, about **200.0**, **934.2** and **399.5**. Then delete the print.',
      hints: ['A hill is a bump: height × {{np.exp(-(distance² from its centre) / (2 × width²))}}.', 'Two hills: 600 m high at (30, 20) with width 25 km, and 250 m high at (−50, −40) with width 35 km, on top of 300 m, plus a tilt of 1 m per km eastwards.', '{{return 300 + 600 * np.exp(-((X - 30) ** 2 + (Y - 20) ** 2) / (2 * 25 ** 2)) + 250 * np.exp(-((X + 50) ** 2 + (Y + 40) ** 2) / (2 * 35 ** 2)) + 1.0 * X}}, and in {{load_terrain()}}: {{xs = np.linspace(-100, 100, 101)}}, {{X, Y = np.meshgrid(xs, xs)}}, {{return hills(X, Y)}}.'],
      mistakes: [['**Max is about 934 but the min is not 200**', 'Check the sign of the tilt term: {{+ 1.0 * X}}. The lowest point is the west edge, x = −100.']],
    },
    {
      task: 'Write {{run()}} in **viewer.py**: open a VisPy window with a 3D camera and draw the terrain as a surface.',
      where: '**src/viewer.py**, under {{load_terrain()}}. Add {{from vispy import app, scene}} to the imports and {{EXAG = 10}} under them.',
      pattern: "canvas = scene.SceneCanvas(keys='interactive', show=True, bgcolor='black')\nview = canvas.central_widget.add_view()\nview.camera = 'turntable'          # drag to orbit, scroll to zoom\n\ngrid = bowl(X, Y)\nsurf = scene.visuals.SurfacePlot(x=xs, y=xs, z=grid.T / 1000 * 10,\n                                 color=(0.5, 0.4, 0.3, 1), shading='smooth', parent=view.scene)\napp.run()                           # last line: nothing after it runs",
      patternNote: '**SurfacePlot** wants z with shape (len(x), len(y)), so it wants **x first**: that is why the grid is transposed with {{.T}}. Heights are metres and the map is km, so divide by 1,000, then stretch by {{EXAG}} or the hills look flat.',
      check: 'Nothing runs yet: **main.py** comes next.',
      hints: ['Inside {{run()}}: the canvas, the view, the camera, {{grid = load_terrain()}}, {{xs = np.linspace(-100, 100, 101)}}, the surface, then {{app.run()}} last.', "{{scene.visuals.SurfacePlot(x=xs, y=xs, z=grid.T / 1000 * EXAG, color=(0.45, 0.4, 0.3, 1), shading='smooth', parent=view.scene)}}"],
      mistakes: [['**TypeError: Z values must have shape (len(x), len(y))**', 'You passed {{grid}} without {{.T}} and your x and y have different lengths. Transpose it.'], ['**The big hill is south-west instead of north-east**', 'On a square grid a missing {{.T}} gives no error, just a terrain mirrored across the diagonal. The 600 m hill must be at x = +30, y = +20.']],
    },
    {
      task: 'Make **main.py** run the viewer.',
      where: '**src/main.py**, the whole file.',
      pattern: 'from src.viewer import run\n\nrun()',
      patternNote: 'Pure setup, copy it.',
      check: 'From the project folder, {{python -m src.main}} opens a black window with brown hills. Drag to orbit, scroll to zoom.',
      mistakes: [['**ModuleNotFoundError: No module named \'src\'**', 'You ran {{python src/main.py}} or ran it from inside **src**. Run {{python -m src.main}} from the project folder.']],
    },
    {
      task: 'Make 2,000 locusts: a positions array, shape (2000, 3), and draw them as dots above the hills.',
      where: 'Inside {{run()}}, after the surface and before {{app.run()}}.',
      pattern: "rng = np.random.default_rng(1)\npts = np.zeros((500, 3))\npts[:, :2] = rng.normal(0.0, 4.0, (500, 2))   # x and y: a cloud 4 km wide\npts[:, 2] = 3.0                               # all at 3 km up\ndots = scene.visuals.Markers(parent=view.scene)\ndots.set_data(pts * [1, 1, 10], size=4, face_color='yellow')",
      patternNote: 'Yours: 2,000 locusts, spread **2 km** around (0, 0), flying at **1.5 km**. The {{* [1, 1, EXAG]}} stretches only z, so the dots stay above the stretched hills.',
      check: 'Add {{print(pos.shape)}} once: **(2000, 3)**. On screen: a small yellow cloud floating over the middle of the map.',
      hints: ['{{pos = np.zeros((2000, 3))}}, then fill the x and y columns with {{rng.normal(0.0, 2.0, (2000, 2))}} and set the z column to 1.5.', "{{dots.set_data(pos * [1, 1, EXAG], size=3, face_color='yellow')}}"],
      mistakes: [['**No dots visible**', 'They are inside a hill: you forgot to stretch z by {{EXAG}} like the terrain, or set z to 0. Or zoom in: 2,000 dots in a 200 km map are small.']],
    },
    {
      task: 'Every tick, give every locust a small random step in x and y, and redraw. Print the spread every 100 ticks.',
      where: 'A function {{tick(event)}} inside {{run()}}, plus a timer, both just before {{app.run()}}.',
      pattern: "def tick(event):\n    pts[:, :2] += rng.normal(0.0, 0.5, (500, 2))   # change the array in place\n    dots.set_data(pts * [1, 1, 10], size=4, face_color='yellow')\n    if event.iteration % 100 == 0:\n        print(event.iteration, pts[:, 0].std())\n\ntimer = app.Timer(interval=1/30, connect=tick, start=True)   # 30 ticks a second",
      patternNote: 'Your step is **σ = 0.3 km** per tick. {{event.iteration}} counts the ticks for you. Keep the {{timer =}} name: without it the timer can be thrown away and nothing moves.',
      check: 'The cloud spreads and thins out over the hills. The print starts near **2.0** and at tick **300** shows about **5.6** (anything from 5.4 to 5.8): the lesson\'s σ × √n, since √(2² + 0.3² × 300) = 5.57.',
      hints: ['It is the random walk from the lesson, on 2,000 rows at once.', "{{pos[:, :2] += rng.normal(0.0, 0.3, (2000, 2))}}, then {{dots.set_data(pos * [1, 1, EXAG], size=3, face_color='yellow')}}."],
      mistakes: [['**UnboundLocalError: local variable \'pos\' referenced before assignment**', 'You wrote {{pos = pos + ...}} inside {{tick}}. Assigning makes Python treat {{pos}} as a new local name. Change the array in place with {{+=}} on a slice, as in the pattern.'], ['**The spread grows much faster**', 'You moved z too: the cloud sinks into the hills. Only {{pos[:, :2]}} gets the random step.']],
    },
    GIT(1, 'a swarm with no rules over terrain'),
  ],
  // Step 2: write the checks for the three rules
  [
    {
      task: 'Paste the guide\'s test code into **tests/test_locust.py** and run it.',
      where: '**tests/test_locust.py**; run from the project folder.',
      pattern: 'python -m pytest -q tests/test_locust.py',
      check: 'An **ERROR** while collecting, ending in **ModuleNotFoundError: No module named \'src.rules\'** (the file is empty). That is the red you want.',
      mistakes: [['**No tests ran** or **file not found**', 'You are not in the project folder, or the file is not in **tests/**. {{ls tests}} must show **test_locust.py**.']],
    },
    {
      task: 'On paper, work out the exact arrow each of the first three tests will get, using the formulas from the lesson.',
      check: 'Separation, neighbour at (1, 0, 0): (0 − 1) ÷ 1² gives **(−1, 0, 0)**. Alignment with you still and one neighbour at (0, 2, 0): **(0, 2, 0)**. Cohesion, neighbours at 4 and 6: centre 5, so **(5, 0, 0)**. The tests only check the signs, but now you know the real answers.',
      hints: ['Alignment is the neighbours\' average velocity minus yours, and yours is {{np.zeros(3)}} in the test.'],
    },
    {
      task: 'Read the fourth test. Write down what {{np.zeros((0, 3))}} is and what every rule must return for it.',
      check: 'An array with **0 rows** and 3 columns: {{len(empty)}} is **0**. Every rule must return {{np.zeros(3)}}, never {{nan}}. Note the test does not check {{alignment}} with no neighbours: guard it anyway.',
    },
    {
      task: 'Create **src/rules.py** with the three functions as stubs that return the zero arrow, so the error turns into ordinary failures.',
      where: '**src/rules.py**, the whole file for now.',
      pattern: 'import numpy as np\n\ndef wobble(thing, others):\n    return np.zeros(3)      # stub: right shape, wrong answer, for now',
      patternNote: 'Make three: {{separation(me, others, radius)}}, {{alignment(my_vel, vel_others)}}, {{cohesion(me, others)}}. The argument names must match the tests.',
      check: 'Run the tests: **3 failed, 1 passed**. The one that passes is the empty-neighbour test: zero is already the right answer there. That is the guide\'s "write the empty case first".',
      mistakes: [['**TypeError: ... unexpected keyword argument \'radius\'**', 'The test calls {{separation(..., radius=2.0)}}, so the third argument must be called exactly {{radius}}.']],
    },
    GIT(2, 'checks for the three rules'),
  ],
  // Step 3: write the rules and the slow version
  [
    {
      task: 'Write {{cohesion(me, others)}}: the zero arrow if there are no neighbours, otherwise their centre minus your position.',
      where: '**src/rules.py**, replace the cohesion stub.',
      pattern: "def average_height(people):\n    if len(people) == 0:          # the empty case first\n        return 0.0\n    return people.mean(axis=0)    # one answer per column",
      check: '{{cohesion(np.zeros(3), np.array([[4.0, 0, 0], [6.0, 0, 0]]))}} gives **[5. 0. 0.]**. The tests: **2 passed, 2 failed**.',
      hints: ['{{others.mean(axis=0)}} is their centre, one number for each of x, y, z.', '{{if len(others) == 0: return np.zeros(3)}}, then {{return others.mean(axis=0) - me}}.'],
      mistakes: [['**RuntimeWarning: Mean of empty slice**, and nan', 'The guard must come **before** the mean, and must return straight away.']],
    },
    {
      task: 'Write {{alignment(my_vel, vel_others)}}: the zero arrow if empty, otherwise their average velocity minus yours.',
      where: '**src/rules.py**, replace the alignment stub.',
      check: 'The lesson\'s example: {{alignment(np.array([1.0, 0, 0]), np.array([[0, 2.0, 0], [2.0, 0, 0]]))}} gives **[0. 1. 0.]**. Tests: **3 passed, 1 failed**.',
      hints: ['Same shape as cohesion, with velocities instead of positions.'],
    },
    {
      task: 'Write {{separation(me, others, radius)}}: for each neighbour **closer than radius**, add (me − other) ÷ distance², and return the sum.',
      where: '**src/rules.py**, replace the separation stub.',
      pattern: "gaps = me - others                    # shape (k, 3): one row per neighbour\nd2 = (gaps ** 2).sum(axis=1)         # squared distance, shape (k,)\nnear = (d2 < 9.0) & (d2 > 0)         # True/False per row: closer than 3, not on top of me\npush = gaps[near] / d2[near][:, None] # [:, None] makes d2 a column, so each row is divided by its own number\ntotal = push.sum(axis=0)",
      patternNote: 'Keep rows where a test is True with {{array[mask]}}. Yours uses {{radius ** 2}} instead of 9, and still needs the empty guards: no rows at all, and no row close enough.',
      check: '{{separation(np.zeros(3), np.array([[0.25, 0, 0]]), 0.5)}} gives **[-4. 0. 0.]**; a neighbour at 0.6 gives **[0. 0. 0.]**. Tests: **4 passed**.',
      hints: ['Two guards: {{len(others) == 0}} at the top, and {{not near.any()}} after the mask.', 'Use distance **squared** and compare with {{radius ** 2}}: no square root needed, and (me − other) ÷ d² is exactly the lesson\'s formula.', '{{return (gaps[near] / d2[near][:, None]).sum(axis=0)}}'],
      mistakes: [['**ValueError: operands could not be broadcast together with shapes (k,3) (k,)**', 'Dividing (k, 3) by (k,) does not line up. Make the distances a column with {{[:, None]}}.'], ['**The test says v[0] is +1, not below 0**', 'You wrote {{others - me}}. Separation points **away**: {{me - others}}.']],
    },
    {
      task: 'Start **src/agents.py** with the settings: the weights in one dictionary, the neighbour radius, the separation radius and the speed cap.',
      where: '**src/agents.py**, top of the file, under {{import numpy as np}} and {{from src.rules import separation, alignment, cohesion}}.',
      pattern: "SETTINGS = {'speed': 1.2, 'volume': 0.8}\nMAX_VOLUME = 10.0",
      patternNote: 'Use exactly these numbers, chosen so the swarm holds together later: {{WEIGHTS = {\'sep\': 0.5, \'ali\': 1.0, \'coh\': 0.5}}}, {{NEIGHBOUR_RADIUS = 5.0}} km, {{SEP_RADIUS = 0.5}} km, {{MAX_SPEED = 3.0}} km/h.',
      check: 'Nothing to run yet.',
      mistakes: [['**Used the lesson\'s 1.5 for separation**', 'The tests still pass, but in step 8 the swarm explodes: with sep 1.5 and a 1 km separation radius, a few locusts end up 900 km from the centre within 30 days. The guide\'s "stuck" table names exactly this.']],
    },
    {
      task: 'Write {{cap_speed(v)}}: if the arrow is longer than {{MAX_SPEED}}, shrink it to that length, same direction.',
      where: '**src/agents.py**, under the settings.',
      check: '{{cap_speed(np.array([6.0, 8.0, 0.0]))}} gives **[1.8 2.4 0. ]** (speed 10 shrunk to 3). {{cap_speed(np.array([1.0, 0, 0]))}} comes back unchanged.',
      hints: ['The lesson\'s board: multiply by limit ÷ speed.', '{{speed = np.linalg.norm(v)}}; {{if speed > MAX_SPEED: v = v * (MAX_SPEED / speed)}}; {{return v}}.'],
    },
    {
      task: 'Write {{step_agents(pos, vel, dt)}}: for each locust, find its neighbours by checking every other locust, add up the weighted rules, update its velocity and cap it. Move everyone **after** the loop.',
      where: '**src/agents.py**, under {{cap_speed}}.',
      pattern: "new_score = np.zeros(n)\nfor i in range(n):\n    friends = []\n    for j in range(n):\n        if j == i:\n            continue                        # do not count yourself\n        if abs(age[j] - age[i]) < 3:\n            friends.append(j)\n    new_score[i] = score[i] + bonus * len(friends)   # read OLD scores, write NEW ones",
      patternNote: 'Read neighbours from the **old** arrays and write into a new one, so every locust sees the same moment. {{pos[friends]}} picks those rows, and {{pos[[]]}} is a (0, 3) array, which your rules already handle.',
      check: 'Two locusts at (0, 0, 0) and (0.25, 0, 0), both still, {{dt = 0.5}}: new x positions **−0.46875** and **0.71875**, new x velocities **−0.9375** and **0.9375**.',
      hints: ['Neighbour test: {{np.linalg.norm(pos[j] - pos[i]) < NEIGHBOUR_RADIUS}}.', "{{steer = WEIGHTS['sep'] * separation(pos[i], pos[near], SEP_RADIUS) + WEIGHTS['ali'] * alignment(vel[i], vel[near]) + WEIGHTS['coh'] * cohesion(pos[i], pos[near])}}", '{{new_vel[i] = cap_speed(vel[i] + steer * dt)}} inside the loop; after it, {{new_pos = pos + new_vel * dt}} and {{return new_pos, new_vel}}.'],
      mistakes: [['**You get −0.484375 instead of −0.46875**', 'You forgot {{if j == i: continue}}: the locust counts itself in its own centre.'], ['**Wrote vel[i] = ... straight into vel**', 'Later locusts then align with velocities that already moved this step. It looks fine here but breaks the agreement test in step 4 by about 4 km.']],
    },
    {
      task: 'Run the checks.',
      pattern: 'python -m pytest -q tests/test_locust.py',
      check: '**4 passed**. The tests do not touch {{step_agents}} yet; your two-locust check above and the agreement test in step 4 do.',
    },
    GIT(3, 'three rules and the slow loop version'),
  ],
  // Step 4: write the fast version and prove it is the same model
  [
    {
      task: 'Paste the guide\'s new tests at the bottom of **tests/test_locust.py** and run them.',
      where: 'Bottom of **tests/test_locust.py**. A second {{import numpy as np}} in the middle of the file is harmless.',
      pattern: 'python -m pytest -q tests/test_locust.py',
      patternNote: 'The second new test already uses {{wind=}} and {{rules_off=}}, so {{step_fast}} needs both from today, even though real wind comes in step 6. Task 4 does it.',
      check: 'An **ERROR** with **ModuleNotFoundError: No module named \'src.fast\'**.',
    },
    {
      task: 'In **src/fast.py**, write {{neighbour_pairs(pos, radius)}}: every pair (i, j) closer than radius, found with broadcasting, returned as two index arrays.',
      where: '**src/fast.py**. Imports: {{import numpy as np}} and {{from src.agents import WEIGHTS, NEIGHBOUR_RADIUS, SEP_RADIUS, MAX_SPEED}}.',
      pattern: "h = np.array([1.50, 1.62, 1.80])           # heights of 3 people\ngap = h[None, :] - h[:, None]             # gap[i, j] = h[j] - h[i], shape (3, 3)\nclose = np.abs(gap) < 0.15\nnp.fill_diagonal(close, False)            # nobody is close to themselves\ni, j = np.nonzero(close)                  # i = [0 1], j = [1 0]: both directions",
      patternNote: 'Yours is 3D: {{pos[None, :, :] - pos[:, None, :]}} has shape (N, N, 3). Square, sum over the last axis, compare with {{radius ** 2}}.',
      check: 'With the test\'s swarm ({{rng = np.random.default_rng(3)}}, {{pos = rng.normal(0.0, 10.0, (200, 3))}}), {{len(i)}} is **414**: an even number, because every pair comes twice.',
      hints: ['{{d2 = (diff ** 2).sum(axis=2)}} gives shape (N, N).', '{{near = d2 < radius ** 2}}, {{np.fill_diagonal(near, False)}}, {{return np.nonzero(near)}}'],
    },
    {
      task: 'Write {{steer_from_pairs(pos, vel, i, j)}}: the weighted sum of the three rules for every locust at once, from the pair lists.',
      where: '**src/fast.py**, under {{neighbour_pairs}}.',
      pattern: "shop = np.array([0, 0, 2])            # which shop made each sale\nsale = np.array([5.0, 3.0, 4.0])\ncount = np.bincount(shop, minlength=3)    # [2 0 1]: sales per shop\ntotal = np.zeros(3)\nnp.add.at(total, shop, sale)          # total[shop[k]] += sale[k], in order: [8. 0. 4.]\nhas = count > 0\naverage = np.zeros(3)\naverage[has] = total[has] / count[has]    # shop 1 stays 0, no 0 ÷ 0",
      patternNote: 'For you {{i}} is the shop and {{pos[j]}} or {{vel[j]}} the sale. Use {{np.zeros((n, 3))}} and {{count[has][:, None]}} for 3D. Separation: {{away = pos[i] - pos[j]}}, keep the pairs with {{d2 < SEP_RADIUS ** 2}}, and {{np.add.at}} the pushes.',
      check: 'For the two locusts at 0 and 0.25 km, the steer\'s x parts are **−1.875** and **+1.875** (0.5 × −4 + 0.5 × 0.25).',
      hints: ['Cohesion: {{sum_pos[has] / count[has][:, None] - pos[has]}}. Alignment: the same with {{vel}}.', "Return {{WEIGHTS['sep'] * sep + WEIGHTS['ali'] * ali + WEIGHTS['coh'] * coh}}."],
      mistakes: [['**sum_pos[i] += pos[j] gives the wrong total**', 'With repeated indices, {{+=}} on fancy indexing only adds the **last** one. That is why {{np.add.at}} exists.'], ['**RuntimeWarning: invalid value in divide**', 'A locust with no neighbours: 0 ÷ 0. Divide only where {{count > 0}}.']],
    },
    {
      task: 'Write {{step_fast(pos, vel, dt, wind=None, rules_off=False)}}: steer, cap every speed at once, then move by velocity **plus wind**.',
      where: '**src/fast.py**, under {{steer_from_pairs}}.',
      pattern: "length = np.linalg.norm(arrows, axis=1)       # one length per row\ntoo_long = length > 2.0\narrows[too_long] *= (2.0 / length[too_long])[:, None]",
      patternNote: 'That is {{cap_speed}} for all rows at once. Same order as the loop: velocity first, then cap, then position. Wind moves the locust but is **not** stored in {{vel}}: it is the air moving, not the insect flying.',
      check: 'The two-locust case gives the same **−0.46875** and **0.71875** as {{step_agents}}.',
      hints: ['If {{rules_off}}: {{new_vel = vel.copy()}}. Otherwise: {{i, j = neighbour_pairs(pos, NEIGHBOUR_RADIUS)}} and {{new_vel = vel + steer_from_pairs(pos, vel, i, j) * dt}}, then cap.', '{{ground = new_vel if wind is None else new_vel + wind}}, {{new_pos = pos + ground * dt}}, {{return new_pos, new_vel}}.'],
      mistakes: [['**Wrote vel += wind**', 'The one-step wind test still passes, but over many steps the wind piles up in {{vel}} and gets capped. Keep it out of {{vel}}.']],
    },
    {
      task: 'Run all the checks.',
      pattern: 'python -m pytest -q tests/test_locust.py',
      check: '**6 passed**. The agreement test takes a few seconds: the slow loop is doing 100 steps.',
      mistakes: [
        ['**Agreement fails with a gap of about 17**', 'One version moves position before velocity. The lesson\'s update-order bug.'],
        ['**Gap of about 6**', 'One version caps the speed and the other does not.'],
        ['**Gap of about 4**', 'The loop writes into {{vel}} while still reading it (step 3, last mistake).'],
        ['**Gap around 1e-15**', 'That passes: it is only rounding. With pairs in the order {{np.nonzero}} gives, the reference gets exactly 0.'],
      ],
    },
    GIT(4, 'array version agrees with the loop'),
  ],
  // Step 5: add the neighbour grid and measure the speedup
  [
    {
      task: 'Write {{make_swarm(n, seed)}}: random positions and velocities whose spread grows with n, so every size has the same crowding.',
      where: '**src/fast.py**.',
      pattern: "spread = 10.0 * (n / 200) ** (1 / 3)   # 8 times the locusts -> twice as wide -> same density in 3D",
      check: '{{make_swarm(500, 5)}} has spread **13.57**. With rng {{np.random.default_rng(seed)}}, positions {{rng.normal(0, spread, (n, 3))}} then velocities {{rng.normal(0, 1, (n, 3))}}, it has **1240** neighbour pairs.',
      mistakes: [['**50,000 locusts run out of memory even on the grid**', 'You kept the spread at 10: every locust then has thousands of neighbours. Scale the spread.']],
    },
    {
      task: 'Write {{neighbour_pairs_grid(pos, radius)}}: put each locust in a cell one radius wide, then only compare locusts in touching cells.',
      where: '**src/fast.py**, under {{neighbour_pairs}}.',
      pattern: "cells = np.floor(spots / 2.0).astype(int)     # cell of each spot, 2 km cells\ntable = {}\nfor k, c in enumerate(map(tuple, cells)):\n    table.setdefault(c, []).append(k)        # cell -> list of spot numbers\nfor c, mine in table.items():\n    for dx in (-1, 0, 1):\n        for dy in (-1, 0, 1):\n            other = table.get((c[0] + dx, c[1] + dy))\n            if other is None:\n                continue\n            # compare spots[mine] with spots[other] here",
      patternNote: 'The Project 3 spatial hash, now 3D: three loops for 27 cells. Inside, broadcast {{pos[other][None, :, :] - pos[mine][:, None, :]}} just like task 2 of step 4, and collect the (mine, other) pairs.',
      check: 'For {{make_swarm(500, 5)}}, it finds **1240** pairs, the same as {{neighbour_pairs}}.',
      hints: ['Turn the lists into arrays first: {{mine = np.array(mine)}}, then {{a, b = np.nonzero(close)}} and keep {{mine[a]}}, {{other[b]}}.', 'Remove self-pairs ({{I != J}}), then sort like {{np.nonzero}} does: {{order = np.lexsort((J, I))}}; {{return I[order], J[order]}}.'],
      mistakes: [['**Fewer pairs than all-pairs**', 'You skipped the diagonal cells: all 27, including the corners.'], ['**More pairs than all-pairs, all with i == j**', 'Every locust found itself in its own cell. Drop the pairs where {{I == J}}.']],
    },
    {
      task: 'Add {{grid=False}} to {{step_fast}}, and at the bottom of **fast.py** assert that the grid gives the same answer for 500 locusts.',
      where: 'The {{neighbour_pairs(...)}} line in {{step_fast}}; then an {{if __name__ == \'__main__\':}} block at the end of the file.',
      pattern: "finder = fancy_search if fast else plain_search   # pick a function, then call it\nresult = finder(data)",
      check: '{{python -m src.fast}} runs without an {{AssertionError}}. With sorted pairs, the difference is exactly **0.0**.',
      hints: ['{{finder = neighbour_pairs_grid if grid else neighbour_pairs}}', '{{assert np.allclose(step_fast(pos, vel, 0.1)[0], step_fast(pos, vel, 0.1, grid=True)[0], atol=1e-12)}}'],
    },
    {
      task: 'Time the loop, all-pairs and grid versions for one step at N = 500, 5,000 and 50,000, keep the best of 3, and print a table with the speedups.',
      where: 'The {{__main__}} block of **src/fast.py**, under the assert.',
      pattern: "import time\nbest = 1e9\nfor _ in range(3):\n    t0 = time.perf_counter()\n    work()\n    best = min(best, time.perf_counter() - t0)\nprint(f'{n:>6} {best:8.3f} s')",
      patternNote: 'Skip what cannot run: the loop above 5,000 (about 100 times slower per tenfold, so tens of seconds at 5,000 and hours at 50,000), and all-pairs at 50,000 (its (N, N, 3) table would need **60 GB**). Print "skipped" in those cells.',
      check: 'Your times are your own. What should hold: at 500 the all-pairs version is fastest (the grid\'s dictionary costs more than it saves), and by 5,000 the grid wins. Write down where it crossed over for the README.',
      hints: ['Wrap each call in a {{lambda}} so you can pass it as {{work}}: {{lambda: step_fast(pos, vel, 0.1, grid=True)}}.', 'Speedup = slow time ÷ fast time, both on the **same** swarm.'],
      mistakes: [['**MemoryError or the computer freezes**', 'All-pairs at 50,000. Skip that cell.']],
    },
    {
      task: 'Run the checks to make sure nothing broke.',
      pattern: 'python -m pytest -q tests/test_locust.py',
      check: 'Still **6 passed**. The grid check lives in {{python -m src.fast}}, not in the test file, so step 6 can reach the guide\'s **7 passed**.',
    },
    GIT(5, 'neighbour grid and timing table'),
  ],
  // Step 6: add real wind
  [
    {
      task: 'In **src/wind.py**, write {{make_wind_file()}}: a made-up wind map with xarray (u east, v north, in m/s, every 6 hours for 40 days) saved to **data/wind.nc**.',
      where: '**src/wind.py**. Settings at the top: {{LAT0, LON0 = 15.0, 40.0}} (your x = 0, y = 0), {{KM_PER_DEG = 111.0}}, {{START = np.datetime64(\'2026-03-01T00:00\')}}.',
      pattern: "import xarray as xr\ntimes = np.datetime64('2026-01-01T00:00') + np.arange(0, 48, 6).astype('timedelta64[h]')\nlat = np.arange(50.0, 52.5, 0.5)\nlon = np.arange(0.0, 3.5, 0.5)\nD, LA, LO = np.meshgrid(np.arange(len(times)) * 0.25, lat, lon, indexing='ij')  # D = days\ntemp = 10 + 5 * np.sin(2 * np.pi * D)\nds = xr.Dataset({'t2m': (('time', 'lat', 'lon'), temp)},\n                coords={'time': times, 'lat': lat, 'lon': lon})\nds.to_netcdf('temps.nc')",
      patternNote: 'A made-up file first, so every check number is known. Yours: times every 6 h from {{START}} up to 960 h; lat −5 to 35 and lon 10 to 70 in 1° steps; {{u = 1 + 3 sin(2π D / 6) + 0.1 (LA − 15)}} and {{v = 2 cos(2π D / 9) − 0.05 (LO − 40)}}. Later you can swap in a real NASA POWER or ERA5 file: rename its variables to u, v, lat, lon, time.',
      check: 'Add {{if __name__ == \'__main__\': print(make_wind_file())}} and run {{python -m src.wind}}: **time: 161, lat: 41, lon: 61**, and u runs from **−4.0** to **6.0**.',
      hints: ["{{times = START + np.arange(0, 40 * 24 + 1, 6).astype('timedelta64[h]')}}, {{lat = np.arange(-5.0, 35.5, 1.0)}}, {{lon = np.arange(10.0, 70.5, 1.0)}}.", "{{ds = xr.Dataset({'u': (('time', 'lat', 'lon'), u), 'v': (('time', 'lat', 'lon'), v)}, coords={'time': times, 'lat': lat, 'lon': lon})}}, then {{ds.to_netcdf('data/wind.nc')}} and {{return ds}}."],
      mistakes: [['**ValueError about conflicting sizes**', 'The {{meshgrid}} needs {{indexing=\'ij\'}}, so the array comes out (time, lat, lon) in that order.'], ['**A real ERA5 file will not open**', 'Real files are netCDF4: {{pip install netCDF4}}. Your made-up file works without it.']],
    },
    {
      task: 'Write {{to_latlon(x_km, y_km)}}: turn your km east and north of the origin into latitude and longitude.',
      where: '**src/wind.py**, under the settings.',
      pattern: "# 1 degree of latitude is about 111 km everywhere.\n# 1 degree of longitude shrinks towards the poles: 111 km x cos(latitude).\nnorth_deg = 222.0 / 111.0                               # 2.0 degrees\neast_deg = 222.0 / (111.0 * np.cos(np.radians(60.0)))   # 4.0 degrees at 60 N",
      check: '{{to_latlon(100.0, -50.0)}} gives about **(14.5495, 40.9327)**.',
      hints: ['{{lat = LAT0 + y_km / KM_PER_DEG}}', '{{lon = LON0 + x_km / (KM_PER_DEG * np.cos(np.radians(LAT0)))}}, then {{return lat, lon}}.'],
    },
    {
      task: 'Write {{wind_at(ds, hours, x_km, y_km)}}: the wind at every locust at once, blended in space and time, returned as an (N, 3) array in **km/h**.',
      where: '**src/wind.py**, under {{to_latlon}}.',
      pattern: "when = np.datetime64('2026-01-01T00:00') + np.timedelta64(int(round(7.5 * 60)), 'm')\nlats = xr.DataArray(np.array([50.2, 51.7]), dims='p')   # dims='p': read point by point,\nlons = xr.DataArray(np.array([0.4, 2.9]), dims='p')     # not every lat with every lon\nhere = ds.interp(time=when, lat=lats, lon=lons)\nprint(here['t2m'].values)                              # one number per point",
      patternNote: 'Hours to a date: add minutes, because {{timedelta64}} needs a whole number. Then {{u}} goes in column 0 and {{v}} in column 1, each times **3.6** to turn m/s into km/h. Column 2 stays 0.',
      check: 'With {{ds = xr.open_dataset(\'data/wind.nc\')}}: {{wind_at(ds, 0, np.array([0.0]), np.array([0.0]))}} gives **[[3.6 7.2 0. ]]**, and at hour **3** about **[[4.998 7.145 0. ]]**, between the 0 h and 6 h values.',
      hints: ['{{lat, lon = to_latlon(x_km, y_km)}}, {{when = START + np.timedelta64(int(round(hours * 60)), \'m\')}}.', "{{out = np.zeros((len(lat), 3))}}; {{out[:, 0] = here['u'].values * 3.6}}; {{out[:, 1] = here['v'].values * 3.6}}."],
      mistakes: [['**You get [[1. 2. 0.]]**', 'You forgot the 3.6: those are m/s, and your model works in km and hours.'], ['**nan for some locusts**', 'They are off the edge of the wind map. Clamp first: {{lat = np.clip(lat, -5.0, 35.0)}}, {{lon = np.clip(lon, 10.0, 70.0)}}.'], ['**A table of N × N values**', 'You passed plain arrays to {{interp}}: it paired every lat with every lon. Wrap them in {{xr.DataArray(..., dims=\'p\')}}.']],
    },
    {
      task: 'Write the 7th test: at a grid point and a data time, {{wind_at}} returns the stored value exactly. Then run all the checks.',
      where: 'Bottom of **tests/test_locust.py**. {{data/wind.nc}} must exist (task 1).',
      pattern: "def test_lookup_is_exact_on_the_table():\n    table = make_table()\n    assert np.isclose(read_between(table, 2.0), table[2], atol=1e-12)",
      patternNote: 'Pick a point that lands exactly on the grid: x = 0 is lon 40, and y = 111 km is lat 16. Hour 12 is a data time.',
      check: '**7 passed**. The stored u there is **2.6 m/s**, so {{wind_at}} must give **9.36 km/h**.',
      hints: ["{{w = wind_at(ds, 12.0, np.array([0.0]), np.array([111.0]))}}", "{{stored = ds['u'].sel(time='2026-03-01T12:00', lat=16.0, lon=40.0).item()}}, then {{assert np.isclose(w[0, 0], stored * 3.6, atol=1e-12)}}."],
    },
    {
      task: 'Ride the wind for a day: 50 locusts at the origin, rules off, 24 steps of 1 hour, each step using {{wind_at}}. Print where the centre ends up.',
      where: 'The {{__main__}} block of **src/wind.py**. Import {{step_fast}} inside that block, so the tests do not import it twice.',
      pattern: "t = 0.0\nfor _ in range(24):\n    push = field(t, spots)         # one arrow per spot, (N, 3)\n    spots = spots + push * 1.0\n    t += 1.0",
      check: 'The centre is at about **(210.9, 156.3, 0)** km: **262.5 km** in a day, the north-east wind of the lesson\'s km-per-day board.',
      hints: ['{{w = wind_at(ds, t, pos[:, 0], pos[:, 1])}}, then {{pos, vel = step_fast(pos, vel, 1.0, wind=w, rules_off=True)}}.'],
      mistakes: [['**About 9.4 km instead of 262**', 'You used {{dt}} in seconds or forgot the 3.6. Everything is km and hours.']],
    },
    {
      task: 'Decide where the random wobble (diffusion) goes: **outside** {{step_fast}}, in the loops that run the model, so the tests stay exact.',
      where: 'Nothing to write yet: step 8\'s {{run_model}} adds it.',
      pattern: "rng = np.random.default_rng(seed)\npts[:, :2] += rng.normal(0.0, 0.1, (len(pts), 2))   # a wobble of 0.1 km, sideways only",
      check: 'Try it in the one-day ride: the centre still lands within a few hundred metres of (210.9, 156.3), but not **exactly**. That is why the pure-advection test keeps the wobble off.',
      mistakes: [['**The advection test fails by about 0.01**', 'You put random noise inside {{step_fast}}. The average of 50 random wobbles is close to 0, not exactly 0.']],
    },
    GIT(6, 'wind from a gridded file, pure advection checked'),
  ],
  // Step 7: add breeding driven by rain
  [
    {
      task: 'In **src/breeding.py**, write {{rainfall(weeks)}}: a made-up wet season, rain in mm per week for weeks 0 to 25 from 1 March, peaking in week 8.',
      where: '**src/breeding.py**, top. {{import numpy as np}} and {{WEEKS = np.arange(26)}}.',
      pattern: "def visitors(days):\n    return 300 * np.exp(-((days - 20) / 5) ** 2)   # a bump: peak 300 on day 20, about 5 days wide",
      patternNote: 'Yours: peak **40 mm** in week **8**, width **2.5** weeks. If you have real rainfall for your region (NASA POWER gives it), use it instead and say so in the README.',
      check: '{{rain = rainfall(WEEKS)}}: the peak is week **8** with **40.0** mm, and {{rain.sum()}} is about **177.2** mm.',
      hints: ['{{return 40 * np.exp(-((weeks - 8) / 2.5) ** 2)}}'],
    },
    {
      task: 'Write {{vegetation(rain, lag=LAG_WEEKS)}}: the rain shifted later by the lag, scaled so the wettest week is 1. Choose {{LAG_WEEKS = 3}} and cite where the number came from.',
      where: '**src/breeding.py**, with {{LAG_WEEKS = 3}} in the settings and a comment above it naming your source (for example FAO\'s Locust Watch pages).',
      pattern: "later = np.zeros_like(sales)\nlater[2:] = sales[:-2]          # everything 2 places later; the start stays 0\nscaled = later / sales.max()",
      check: '{{veg = vegetation(rain)}}: the first 3 values are **0**, the peak is in week **11** with value **1.0**.',
      hints: ['The lesson\'s shift, with {{lag}} in place of 2.', '{{later[lag:] = rain[:-lag]}}, then {{return later / rain.max()}}.'],
      mistakes: [['**The peak moved to week 5**', 'You shifted earlier: {{rain[lag:]}} on the right. Vegetation comes **after** the rain.']],
    },
    {
      task: 'Write {{multiplier(veg)}}: the per-generation multiplier R, from 0.5 on bare ground to 20 on fully green ground.',
      where: '**src/breeding.py**, with {{R_DRY = 0.5}}, {{R_WET = 20.0}} and {{GEN_WEEKS = 13}} (one generation is about 3 months) in the settings.',
      pattern: 'price = low + (high - low) * fraction     # fraction 0 gives low, 1 gives high',
      check: '{{multiplier(0)}} is **0.5** and {{multiplier(1)}} is **20.0**. Per week that is {{20 ** (1 / 13)}} = **1.2592** and {{0.5 ** (1 / 13)}} = **0.9481**.',
      hints: ['{{return R_DRY + (R_WET - R_DRY) * veg}}'],
      mistakes: [['**The swarm explodes to billions in a few weeks**', 'You used R as a **weekly** multiplier. R is per 13-week generation, so each week multiplies by R to the power 1/13.']],
    },
    {
      task: 'Write {{grow(n0, veg)}}: week by week, the lesson\'s logistic formula with the weekly multiplier and a ceiling {{K = 1e9}}. Keep every week in a list.',
      where: '**src/breeding.py**, under {{multiplier}}.',
      check: '{{sizes = grow(1e6, veg)}} has **27** values. The smallest is about **725,205** in week **7** (dry weeks shrink it), the largest about **2,910,081** in week **16**, and the season ends near **1,799,967**.',
      hints: ['The lesson\'s loop, with a different r for each week: {{for v in veg: r = multiplier(v) ** (1 / GEN_WEEKS)}}.', '{{n = sizes[-1]}}; {{sizes.append(r * n / (1 + (r - 1) * n / K))}}; {{return np.array(sizes)}}.'],
    },
    {
      task: 'Plot the swarm size with the rainfall underneath, sharing the week axis.',
      where: 'An {{if __name__ == \'__main__\':}} block at the bottom of **src/breeding.py**.',
      pattern: "import matplotlib.pyplot as plt\nfig, (top, bottom) = plt.subplots(2, 1, sharex=True)\ntop.plot(days, crowd)\ntop.set_ylabel('visitors')\nbottom.bar(days, rain_mm)\nbottom.set_xlabel('day')\nplt.savefig('visitors.png')\nplt.show()",
      patternNote: '{{grow}} returns one more value than there are weeks (it includes the start), so plot against {{np.arange(27)}}.',
      check: '{{python -m src.breeding}}: the size dips until week 7, then rises after the rain with its top in week 16, **8 weeks** after the rain peak. Save it as **breeding.png**.',
      mistakes: [['**ValueError: x and y must have same first dimension, 26 and 27**', 'See the note: 27 sizes, 26 weeks of rain.']],
    },
    GIT(7, 'breeding driven by rain, with a lag'),
  ],
  // Step 8: forecast, and score it against a baseline
  [
    {
      task: 'In **src/forecast.py**, set up the experiment: the settings, and {{start_swarm(seed)}}, 300 locusts in a flat cloud 3 km wide at the origin.',
      where: '**src/forecast.py**, top. Settings: {{N = 300}}, {{DT = 1.0}} (hours), {{NOISE = 0.1}} (km per step), {{LEADS = [7, 14, 30]}} (days).',
      pattern: "rng = np.random.default_rng(seed)\npts = rng.normal(0.0, 3.0, (300, 3))\npts[:, 2] = 0.0         # flat: every z is 0",
      check: '{{pos, vel = start_swarm(0)}}: both have shape **(300, 3)**, and {{np.abs(pos[:, 2]).max()}} is **0.0**. Velocities are {{rng.normal(0.0, 1.0, ...)}} with z = 0 too.',
    },
    {
      task: 'Write {{run_model(ds, pos, vel, hours0, hours, seed)}}: the full model (rules, wind, wobble) stepped every hour.',
      where: '**src/forecast.py**. Imports: {{xarray as xr}}, {{step_fast}}, {{wind_at}}.',
      check: 'Run 24 h from {{start_swarm(0)}}: the centre is a few km from the one-day wind ride of step 6, **(210.9, 156.3)**, and nothing is {{nan}}.',
      hints: ['Your one-day ride from step 6, with the rules on and the wobble added each step.', '{{w = wind_at(ds, t, pos[:, 0], pos[:, 1])}}; {{pos, vel = step_fast(pos, vel, DT, wind=w)}}; {{pos[:, :2] += rng.normal(0.0, NOISE, (len(pos), 2))}}; {{t += DT}}.'],
      mistakes: [['**Very slow**', 'Open the file once and load it into memory: {{ds = xr.open_dataset(\'data/wind.nc\').load()}}. Do not open it inside the loop.']],
    },
    {
      task: 'Write {{run_baseline(ds, centre, hours0, hours)}}: move one point, the swarm centre, with the wind only. No rules, no wobble, no breeding.',
      where: '**src/forecast.py**, under {{run_model}}.',
      check: '{{run_baseline(ds, np.zeros(3), 0.0, 24.0)}} gives **(210.9, 156.3, 0)**: exactly the step 6 ride, because that is pure wind drift.',
      hints: ['{{wind_at}} wants arrays: {{wind_at(ds, t, np.array([c[0]]), np.array([c[1]]))[0]}}.'],
    },
    {
      task: 'Write {{scorecard(ds, runs=20)}}: for each run, start from {{start_swarm(r)}}, make a held-back truth with one wobble seed and a model forecast with another, and the baseline from the start centre. Record the distance error at 7, 14 and 30 days.',
      where: '**src/forecast.py**. Truth seed {{1000 + r}}, forecast seed {{2000 + r}}.',
      pattern: "errors = {d: [] for d in [1, 2]}       # one list per lead time\nerrors[1].append(np.linalg.norm((guess - truth)[:2]))   # horizontal distance only",
      patternNote: 'Run each one forward in pieces (0 to 7 days, 7 to 14, 14 to 30) and keep the centre ({{pos.mean(axis=0)}}) at each lead: one pass of 720 hours, not three.',
      check: 'Start with {{runs=2}}: about a minute or two. Every error is a few km to a few tens of km, and none is {{nan}}.',
      mistakes: [['**The model error is exactly 0**', 'Truth and forecast used the same seed. A forecaster never knows tomorrow\'s wobbles.'], ['**nan at 30 days**', 'A straggler drifted off the wind map. You need the {{np.clip}} lines in {{wind_at}} (step 6, task 3).'], ['**Errors of hundreds of km, swarm in pieces**', 'Separation is too strong: check {{WEIGHTS}} and {{SEP_RADIUS}} are 0.5 and 0.5 (step 3).']],
    },
    {
      task: 'Print the table: for each lead, model mean error ± standard error, baseline mean ± standard error, and skill. Then run 20 runs.',
      where: 'End of {{scorecard}}, and an {{if __name__ == \'__main__\':}} block that calls it.',
      pattern: "e = np.array(errors[d])\nse = e.std(ddof=1) / np.sqrt(len(e))\nprint(f'{d:2d} days  {e.mean():7.1f} ± {se:5.1f} km')",
      check: '{{python -m src.forecast}} takes several minutes. The numbers are yours; the baseline must sit beside the model in every row. In our reference run the baseline won at some leads: if yours does too, report it.',
      hints: ['The lessons: SE = σ ÷ √n, skill = 1 − model MAE ÷ baseline MAE. For example 45 km against 60 km is skill **0.25**.'],
    },
    GIT(8, 'forecast scorecard against wind drift'),
  ],
  // Step 9: send the spray planes
  [
    {
      task: 'Write {{in_strip(points, centre)}}: True for every locust inside a 40 km × 4 km east-west strip.',
      where: '**src/forecast.py**, with {{STRIP_LENGTH = 40.0}} and {{STRIP_WIDTH = 4.0}} in the settings.',
      pattern: "on_pitch = (np.abs(p[:, 0] - cx) <= 50) & (np.abs(p[:, 1] - cy) <= 35)   # a 100 x 70 pitch",
      check: '{{in_strip(np.array([[12, 1.5], [12, 2.5], [-18, 1.9]]), (0, 0))}} gives **[ True False  True]**, as in the lesson.',
      hints: ['Half the length is 20, half the width is 2.'],
      mistakes: [['**Everything is inside**', 'You used the full length and width, not halves.']],
    },
    {
      task: 'Write {{best_strips(points, n_planes=3)}}, the greedy choice: try a strip centred on every locust, take the one that covers most, remove those locusts, repeat.',
      where: '**src/forecast.py**, under {{in_strip}}.',
      pattern: "left = list(fires)\nfor _ in range(engines):\n    best = max(left, key=lambda f: f['size'])\n    chosen.append(best)\n    left.remove(best)",
      check: 'Seven points (0, 0), (12, 1.5), (12, 2.5), (−18, 1.9), (25, 0), (30, 0.5), (31, −1): the first strip is centred on **(12, 1.5)** and covers **5**; then **(−18, 1.9)** and **(31, −1)** cover **1** each.',
      hints: ['{{counts = [in_strip(left, c).sum() for c in left]}}, pick {{np.argmax(counts)}}.', 'Then {{left = left[~in_strip(left, centre)]}} and stop early if nothing is left.'],
    },
    {
      task: 'Write {{season(ds, policy, seed, days=5)}}: each day pick three strips from a forecast for tomorrow, step the true swarm 24 h, then kill the locusts inside the strips. Return the fraction killed.',
      where: '**src/forecast.py**. Policy 0: today\'s positions. Policy 1: today\'s positions shifted by {{run_baseline}} of the centre. Policy 2: {{run_model}} for 24 h with a different seed.',
      pattern: "alive = np.ones(300, dtype=bool)\nnoise = rng.normal(0.0, 0.1, (300, 2))      # draw for ALL 300, every step\npts[alive, :2] += noise[alive]             # ...then use only the living",
      patternNote: 'Same seed for all three policies, and draw the wobble for every locust, alive or dead. Otherwise killing one locust shifts every later random number and the policies no longer see the same season.',
      check: 'With the same seed, all three policies\' truth swarms have the same centre after day 1 (before any kill lands). Policy 0 with {{n_planes=0}} kills **0**.',
      mistakes: [['**Policies differ before any spraying**', 'The truth uses a random number generator that the forecast also draws from. Give the forecast its own {{default_rng}}.']],
    },
    {
      task: 'Run 100 seasons per policy, and report the kill fraction and crop area saved with 95% intervals.',
      where: 'The {{__main__}} block of **src/forecast.py**. Crop saved = locusts killed × days left in the season × {{CROP_HA_PER_LOCUST_DAY}}, an assumption you state.',
      pattern: "mean = kills.mean()\nhalf = 1.96 * kills.std(ddof=1) / np.sqrt(len(kills))\nprint(f'{mean:.3f} ± {half:.3f}')",
      check: 'The lesson\'s numbers: σ = 15 points over 100 seasons gives a half-width of **2.94**. Your table: three rows, the same 100 seeds. Claim a winner only where the intervals do not overlap. Try 5 seasons first: 100 takes a long time.',
    },
    GIT(9, 'spray planes, three policies on the same seasons'),
  ],
  // Step 10: build the 3D swarm view
  [
    {
      task: 'Make the terrain big enough for a 30-day flight: the swarm drifts about 1,600 km east and 1,300 km south, but your map is 200 km wide.',
      where: '{{load_terrain()}} in **src/viewer.py**.',
      pattern: 'xs = np.linspace(-500, 2500, 301)        # 10 km apart now\nys = np.linspace(-2000, 1000, 301)\nX, Y = np.meshgrid(xs, ys)',
      patternNote: 'Stretch the same two hills 15 times wider: {{hills(X / 15, Y / 15)}}. Pass {{xs}} and {{ys}} to {{SurfacePlot}}, and raise {{EXAG}} to 50 so the land is not flat at this size.',
      check: 'Shape **(301, 301)**, heights from about **273.0** to **934.5** m, mean **438.3**.',
    },
    {
      task: 'Replace the random walk with your model: 1,000 locusts from {{start_swarm}}-style starts, one hour per tick, with wind, rules and wobble.',
      where: 'Inside {{run()}} and {{tick()}}. Import {{step_fast}}, {{wind_at}} and {{xarray}}; keep the hour in a dictionary, {{state = {\'t\': 0.0}}}, so {{tick}} can change it.',
      check: 'The swarm holds together and sets off **north-east**: at the start the wind is (3.6, 7.2) km/h. Make the camera follow it with {{view.camera.center = ...}}.',
      hints: ['The body of {{run_model}} from step 8, one hour per tick, with {{grid=True}} if it runs slowly.'],
      mistakes: [['**UnboundLocalError on t**', 'A number cannot be changed in place like an array. Keep it in {{state[\'t\']}}.']],
    },
    {
      task: 'Draw 100,000 insects: each model locust stands for 100 dots at fixed small offsets around it.',
      where: 'Make {{OFFSETS}} once in {{run()}}; use it in {{tick()}} before {{set_data}}.',
      pattern: "offsets = rng.normal(0.0, 0.3, (20, 3))              # 20 dots per tree\ncrowd = (trees[:, None, :] + offsets[None, :, :]).reshape(-1, 3)\n# (T, 1, 3) + (1, 20, 3) -> (T, 20, 3) -> (T * 20, 3)",
      patternNote: 'Broadcasting again. Convert with {{.astype(np.float32)}} before drawing: half the data, the GPU\'s own format.',
      check: '{{drawn.shape}} is **(100000, 3)**: **1.2 MB** a frame in float32, as in the lesson.',
      mistakes: [['**Runs at one frame every few seconds**', 'You are running the flocking model on 100,000 locusts. Model 1,000 and draw 100 dots each: the step 5 grid needs seconds per step at 50,000.']],
    },
    {
      task: 'Colour the dots by speed, using a colour map.',
      where: 'In {{tick()}}, before {{set_data}}.',
      pattern: "from vispy.color import get_colormap\ncmap = get_colormap('viridis')\nfrac = (temps - temps.min()) / (temps.max() - temps.min() + 1e-9)\ncolours = cmap.map(frac)                   # shape (N, 4): red, green, blue, alpha\ncolours = np.repeat(colours, 20, axis=0)   # 20 dots per tree, same colour",
      check: 'The lesson\'s scaling: 6 m/s between 2 and 12 sits at **0.4**. The colours array is **(100000, 4)** and goes in {{face_color=}}.',
      mistakes: [['**ValueError: ... 1000 ... 100000**', 'One colour per model locust is not one per dot. {{np.repeat}} by 100.']],
    },
    {
      task: 'Add wind arrows around the swarm: a 5 × 5 grid of points near its centre, each with an arrow as long as the wind carries air in 2 hours.',
      where: 'Make the visual once in {{run()}}; update it in {{tick()}} with {{set_data}}.',
      pattern: "starts = np.array([[0, 0, 5.0], [10, 0, 5.0]])\nends = starts + np.array([[3, 4, 0], [0, 6, 0]])\nseg = np.empty((4, 3)); seg[0::2] = starts; seg[1::2] = ends\narrows = scene.visuals.Arrow(pos=seg, connect='segments', arrows=np.hstack([starts, ends]),\n                             arrow_size=8, color='white', arrow_color='white', parent=view.scene)",
      check: 'At the start, the arrow at the centre points north-east and is **16.1 km** long (√(3.6² + 7.2²) × 2).',
    },
    {
      task: 'Show the date on screen, moving on with the model\'s hours.',
      where: 'A text visual on {{canvas.scene}} (stuck to the window, not the 3D world), updated in {{tick()}}.',
      pattern: "from datetime import datetime, timedelta\nlabel = scene.visuals.Text('', parent=canvas.scene, pos=(160, 30), color='white', font_size=14)\nwhen = datetime(2026, 1, 1) + timedelta(hours=50)\nlabel.text = when.strftime('%d %B %Y %H:%M')     # 03 January 2026 02:00",
      check: 'After **100** ticks it shows **05 March 2026 04:00**. Day 45 would be **15 April**, as in the lesson.',
    },
    GIT(10, '3D swarm view with wind and date'),
  ],
  // Step 11: write it up
  [
    {
      task: 'Make **README.md** with these headings: Agreement, Speedup, Pure advection, Forecast scorecard, Spray planes, Limits.',
      where: '**README.md** in the project folder.',
      pattern: '# Locust War\n\n## Agreement\nThe loop and array versions agree to 1e-12 after 100 steps (test: ...).\n\n## Speedup\n| N | loop | all-pairs | grid |\n|---|---|---|---|',
      check: 'Each section says what was checked and the number you got, with the test or command that gives it.',
    },
    {
      task: 'Fill in the evidence: the timing table and where the grid started to win, the 7 passing tests, the scorecard with the baseline beside the model, and the spray table with intervals.',
      where: 'Under each heading.',
      check: 'Every number in the README came from your own run, with its ± where it has one. Sort it as the lesson did: agreement and advection are **verification**; beating wind drift on synthetic runs is skill against your own model.',
      mistakes: [['**"The model beats the baseline" with overlapping intervals**', 'Then it does not. Say the difference is within the noise.']],
    },
    {
      task: 'Make the speedup plot: time per step against N, one line per method, both axes logarithmic.',
      where: 'A short script, or the end of the {{__main__}} block in **src/fast.py**.',
      pattern: "import matplotlib.pyplot as plt\nplt.loglog(sizes, slow_times, 'o-', label='slow')\nplt.loglog(sizes[:2], fast_times, 's-', label='fast')   # fewer points where some were skipped\nplt.xlabel('N'); plt.ylabel('seconds per step'); plt.legend()\nplt.savefig('speedup.png')",
      check: '**speedup.png** exists. The all-pairs line is steeper than the grid line: quadratic against roughly linear.',
    },
    {
      task: 'Take a screenshot of the 3D view and add both pictures to the README.',
      where: 'A key press in **viewer.py**, or your system\'s screenshot tool.',
      pattern: "from vispy import io\nimg = canvas.render()\nio.write_png('screenshot.png', img)",
      check: 'In the README, {{![speedup](speedup.png)}} and {{![swarm](screenshot.png)}} show the pictures on GitHub.',
    },
    {
      task: 'Write the Limits section.',
      where: '**README.md**, last section.',
      check: 'It names: flocking weights not fitted to real swarms; the vegetation lag and the multipliers assumed (with your range); the truth runs are synthetic; the wind (if you kept the made-up file) is synthetic; crop saved per locust-day is an assumption.',
    },
    {
      task: 'Run all the checks one last time.',
      pattern: 'python -m pytest -q',
      check: '**7 passed**.',
    },
    {
      task: 'Save your work to Git.',
      where: 'Git Bash, in the project folder.',
      pattern: 'git add README.md speedup.png screenshot.png breeding.png src/ tests/\ngit commit -m "Step 11: write-up"\ngit push',
      check: '{{git status}} afterwards says **nothing to commit**.',
    },
  ],
];
