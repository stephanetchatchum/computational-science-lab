/**
 * Build tasks for project n2p2 (Radiation Shield): TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Every number in a check comes from a Python reference solution
 * (numpy 2.5, scipy 1.18) and is re-checked in tests/tasks_n2p2.test.ts. Monte Carlo numbers that depend on
 * the exact order of random draws are given as the reference value plus an honest range.
 *
 * Names used across the steps (keep them the same everywhere):
 *   src/habitat.py    HABITAT (length, radius, wall_mm, shelter_length, shelter_radius, shelter_wall_mm, crew),
 *                     distance_from_axis, is_inside
 *   src/transport.py  MU, sample_path, attenuate_only, error_study, MATERIALS, MU_HARD, HARD_FRACTION, E_HARD, E_SOFT,
 *                     HARD_LIMIT, KEEP, E_MIN, P_SCATTER, material_at, transport, sweep_thickness
 *   src/viewer.py     build_viewer, add_tracks, add_wall_strip, dose_grid, add_arrangements
 *   src/dose.py       CRUISE_RATE, SURFACE_RATE, DAYS_OUT, DAYS_SURFACE, DAYS_BACK, CAREER_LIMIT, HOURS_IN_SHELTER,
 *                     daily_dose, mission_dose, ratio_with_error
 *   src/shield.py     tube_area, HULL_AREA, SHELTER_AREA, STORED_WATER, WATER_MAX_MM, LIMIT, layer_mass, extra_mass,
 *                     curve, fit_material, make_dose, best_arrangement, rates
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const gitSave = (msg: string, add = 'git add src/ tests/'): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'Git Bash, in the project folder.',
  pattern: `${add}\ngit commit -m "${msg}"\ngit push`,
  check: '{{git status}} afterwards says **nothing to commit**. **.venv** must never be added.',
});

export const TASKS: BuildTask[][] = [
  // Step 1: put the habitat on screen
  [
    {
      task: 'Make a new project folder with its own virtual environment, install the five libraries, and start a Git repository.',
      where: 'Git Bash, in the folder where you keep your projects (next to the earlier ones, not inside them).',
      pattern: 'mkdir radiation-shield\ncd radiation-shield\npython -m venv .venv\nsource .venv/Scripts/activate\npip install numpy scipy pytest matplotlib pyvista\ngit init\necho ".venv/" > .gitignore\necho "__pycache__/" >> .gitignore',
      patternNote: 'Pure setup, the same as your last project: copy it.',
      check: '{{python -c "import pyvista, scipy, numpy"}} prints nothing and no error. The prompt starts with **(.venv)**.',
      mistakes: [['**ModuleNotFoundError: No module named \'pyvista\'**', 'The virtual environment is off. Run {{source .venv/Scripts/activate}} again, then the {{pip install}} line.']],
    },
    {
      task: 'Make the files from the guide\'s list: a **src** folder with seven files, a **tests** folder with one, and a **figures** folder for plots.',
      where: 'Git Bash, in the project folder.',
      pattern: 'mkdir src tests figures\ntouch src/__init__.py src/habitat.py src/transport.py src/dose.py src/shield.py src/viewer.py src/main.py\ntouch tests/test_shield.py',
      patternNote: 'Pure setup. The files stay empty until their step. **figures** is not in the guide\'s list, but steps 5 and 7 save plots there.',
      check: '{{ls src}} lists **__init__.py  dose.py  habitat.py  main.py  shield.py  transport.py  viewer.py**.',
    },
    {
      task: 'In **habitat.py**, write the units at the top and keep every size of the habitat in one dictionary called {{HABITAT}}.',
      where: '**src/habitat.py**, the top of the file.',
      pattern: "# UNITS: metres for the room, millimetres for the walls.\nBOX = {\n    'length': 3.0,      # m\n    'wall_mm': 12.0,    # mm\n    'people': [(1.0, 0.5, 0.0), (2.0, -0.5, 0.0)],\n}",
      patternNote: 'Your dictionary has seven keys: {{length}} 8.0 m and {{radius}} 2.0 m (the tube lies along x, from x = 0 to 8), {{wall_mm}} 20.0 (aluminium), a shelter at the far end with {{shelter_length}} 2.0 m, {{shelter_radius}} 1.0 m and {{shelter_wall_mm}} 20.0, and {{crew}}: four (x, y, z) points in metres.',
      check: '{{python -c "from src.habitat import HABITAT; print(len(HABITAT), HABITAT[\'wall_mm\'])"}} prints **7 20.0**.',
      hints: [
        'The shelter is at the far end, so it runs from x = 6 to x = 8. A crew member inside it must have x between 6 and 8 and be less than 1 m from the axis.',
        "Use these crew positions so your numbers match the cards: {{'crew': [(1.5, 0.0, -1.0), (3.0, 1.0, 0.5), (4.0, 1.5, 1.0), (7.0, 0.0, 0.0)]}}. The last one is in the shelter.",
      ],
      mistakes: [['**You wrote the wall as 0.02**', 'That is metres. Keep walls in millimetres ({{wall_mm}} = 20.0): the particle code in step 3 works in mm, and the name says the unit.']],
    },
    {
      task: 'Write {{distance_from_axis(p)}} and {{is_inside(p, hab=HABITAT)}}: how far a point is from the middle line, and whether it is inside the cabin.',
      where: '**src/habitat.py**, under the dictionary. Add {{import numpy as np}} at the top.',
      pattern: 'def distance_from_pole(p):\n    return float(np.hypot(p[0], p[1]))     # a pole standing along z: only x and y matter',
      patternNote: 'Your tube lies along **x**, so only y and z matter (the lesson\'s Pythagoras). Inside means: x between 0 and the length, **and** distance less than the radius.',
      check: '{{python -c "from src.habitat import *; print(distance_from_axis(HABITAT[\'crew\'][2]), [is_inside(c) for c in HABITAT[\'crew\']])"}} prints **1.8027756377319946 [True, True, True, True]**: the lesson\'s 1.80 m.',
      hints: ['{{return float(np.hypot(p[1], p[2]))}}', "{{return 0.0 <= p[0] <= hab['length'] and distance_from_axis(p) < hab['radius']}}"],
      mistakes: [['**It prints 4.272...**', 'You used x and y ({{p[0]}}, {{p[1]}}). The tube lies along x, so use y and z: {{p[1]}}, {{p[2]}}.']],
    },
    {
      task: 'In **viewer.py**, write {{build_viewer(hab=HABITAT)}}: a see-through hull, the shelter in another colour, and the four crew as dots. Return the Plotter.',
      where: '**src/viewer.py**, under {{import numpy as np}}, {{import pyvista as pv}} and {{from src.habitat import HABITAT}}.',
      pattern: "def build_shed(shed):\n    pl = pv.Plotter()\n    walls = pv.Cylinder(center=(1.5, 0, 0), direction=(1, 0, 0), radius=1.0, height=3.0)\n    pl.add_mesh(walls, color='white', opacity=0.25)\n    pl.add_points(np.array(shed['people']), color='lime', point_size=14, render_points_as_spheres=True)\n    pl.add_axes()\n    return pl",
      patternNote: 'The lesson\'s can, inside a function. PyVista puts the **middle** of a cylinder at {{center}}, so your hull (x from 0 to 8) is centred at x = 4, and the shelter (x from 6 to 8) at x = 7. Draw the hull at the **outer** radius: 2 m plus 20 mm.',
      check: 'Nothing to see until main.py calls it.',
      hints: [
        'Outer radius in metres: {{hab[\'radius\'] + hab[\'wall_mm\'] / 1000}}.',
        "{{hull = pv.Cylinder(center=(4, 0, 0), direction=(1, 0, 0), radius=hab['radius'] + hab['wall_mm'] / 1000, height=hab['length'])}} and {{shelter = pv.Cylinder(center=(7, 0, 0), direction=(1, 0, 0), radius=hab['shelter_radius'], height=hab['shelter_length'])}}, each with {{pl.add_mesh(...)}}.",
      ],
      mistakes: [['**The hull hangs half outside where you expect it, from x = −4 to 4**', '{{center}} is the middle, not the end. Use x = 4 for the hull.']],
    },
    {
      task: 'In **main.py**, build the viewer and show it. Run it.',
      where: '**src/main.py**: the whole file, for now.',
      pattern: 'from src.habitat import HABITAT\nfrom src.viewer import build_viewer\n\npl = build_viewer(HABITAT)\npl.show()          # always last: the window waits here until you close it',
      patternNote: 'Pure setup, copy it.',
      check: 'Run {{python -m src.main}} from the project folder. A grey see-through tube with an orange shelter at one end and four green dots, one of them inside the shelter. Drag to turn it, scroll to zoom.',
      mistakes: [
        ["**ModuleNotFoundError: No module named 'src'**", 'Run {{python -m src.main}} from the project folder, not {{python src/main.py}}.'],
        ['**You cannot see the crew**', 'The hull is solid. Give it {{opacity=0.25}}, as in the lesson.'],
      ],
    },
    gitSave('Step 1: habitat, shelter and crew on screen', 'git add .gitignore src/ tests/'),
  ],
  // Step 2: work out the two exact facts, then write them as tests
  [
    {
      task: 'On paper: a particle has a chance of **0.05 per mm** of interacting. How far does it go on average before it does?',
      check: 'The mean free path is 1 / μ = 1 / 0.05 = **20 mm**. Write it down: the first test checks exactly this.',
    },
    {
      task: 'On paper: what fraction of particles get past **20 mm** without interacting, with μ = 0.05 per mm?',
      check: 'e^(−0.05 × 20) = e⁻¹ = 0.3679, about **36.8%**. Check it with {{python -c "import numpy as np; print(np.exp(-1))"}}: **0.36787944117144233**.',
      mistakes: [['**You got 0.358**', 'That is 0.95²⁰: twenty 1 mm slices. The lesson showed thinner slices settle on e⁻¹ = 0.368.']],
    },
    {
      task: 'Paste the three tests from the guide into **tests/test_shield.py**.',
      where: '**tests/test_shield.py**, the whole file (it is empty from step 1).',
      check: 'The file starts with {{import numpy as np}} and has three functions whose names start with {{test_}}.',
    },
    {
      task: 'Run the tests and read the error. It is supposed to fail: the functions do not exist yet.',
      where: 'Git Bash, in the project folder.',
      pattern: 'python -m pytest -q tests/test_shield.py',
      check: '**1 error**. Because **src/transport.py** already exists but is empty, the line says **ImportError: cannot import name \'sample_path\' from \'src.transport\'**. (The guide says ModuleNotFoundError: that is what you get if **transport.py** does not exist. Both mean "not written yet".)',
      mistakes: [['**no tests ran**, or **file or directory not found**', 'You are not in the project folder, or the file is not saved. {{ls tests}} should show **test_shield.py**.']],
    },
    {
      task: 'Read the tests and write down what your two functions must accept and return.',
      where: '**tests/test_shield.py**, line by line.',
      check: '{{sample_path(mu, n, seed)}} returns **n path lengths** (mm), whose mean must be between **19 and 21**. {{attenuate_only(mu, depth, n_particles, seed)}} returns **one number per depth**: the fraction of particles that reach that depth. With {{with_error=True}} it returns **two** arrays: those fractions and their standard errors.',
      hints: ['Look at the left of each {{=}}: {{s = ...}} is one array, {{_, se_small = ...}} is two things.', 'The second test divides by {{exact[0]}}, the value at depth 0, so only the **shape** has to be e^(−μx). The fraction that reaches depth x is exactly that shape.'],
    },
    gitSave('Step 2: transport tests (failing for now)', 'git add tests/'),
  ],
  // Step 3: fire the first particles
  [
    {
      task: 'In **transport.py**, write {{sample_path(mu, n, seed)}}: n path lengths using the lesson\'s {{-log(u) / mu}}, with u in (0, 1]. Put {{MU = 0.05}} (per mm) at the top too.',
      where: '**src/transport.py**, under {{import numpy as np}}.',
      pattern: 'rng = np.random.default_rng(1)\nu = 1.0 - rng.random(10_000)      # in (0, 1]: never exactly 0\nheights = 150 + 40 * u',
      patternNote: 'The lesson\'s heights example. Three lines for you: make {{rng}} from {{seed}}, make {{u}} the same safe way, then return the path lengths. Draw all n at once with one {{rng.random(n)}}, so your numbers match.',
      check: '{{python -c "from src.transport import sample_path; s = sample_path(0.05, 200_000, 1); print(s.mean())"}} prints **19.97309659922884**: 1/μ = 20 mm. And {{sample_path(0.05, 3, 1)}} gives **14.34, 60.10, 3.11**.',
      hints: ['The lesson rearranged u = e^(−μx) to x = −ln(u) / μ. In NumPy, ln is {{np.log}}.', '{{rng = np.random.default_rng(seed)}}, {{u = 1.0 - rng.random(n)}}, {{return -np.log(u) / mu}}'],
      mistakes: [
        ['**The mean is −19.97**', 'You forgot the minus sign. ln of a number below 1 is negative, so −ln(u) is positive.'],
        ['**The mean is 0.0499**', 'You multiplied by mu instead of dividing: {{-np.log(u) / mu}}.'],
        ['**Once in a long while a path is inf**', 'You used {{np.log(rng.random(n))}}. {{rng.random}} can give exactly 0. Use {{1.0 - rng.random(n)}}.'],
      ],
    },
    {
      task: 'Write {{attenuate_only(mu, depth, n_particles, seed, with_error=False)}}: fire the particles, and for each depth return the **fraction that get that far**.',
      where: '**src/transport.py**, under {{sample_path}}.',
      pattern: 'heights = np.array([152.0, 171.0, 188.0, 165.0])\nlines = [160.0, 180.0]\nshare = np.array([np.mean(heights > h) for h in lines])   # one fraction per line\nprint(share)                                              # [0.75 0.25]',
      patternNote: 'The lesson\'s "a comparison gives True or False, and the mean is the fraction". Your heights are the path lengths from {{sample_path}}, and your lines are the depths. A particle whose path is longer than the depth got past it.',
      check: '{{python -c "import numpy as np; from src.transport import attenuate_only; print(attenuate_only(0.05, np.array([0.0, 20.0, 40.0]), 200_000, 0))"}} prints **[1. 0.367045 0.134035]**. Paper says 1, e⁻¹ = 0.3679 and e⁻² = 0.1353.',
      hints: ['First line: {{s = sample_path(mu, n_particles, seed)}}. Then one fraction per depth.', '{{dose = np.array([np.mean(s > d) for d in depth])}}, then {{return dose}} (the {{with_error}} part is the next task).'],
      mistakes: [['**It prints one number instead of three**', 'You wrote {{np.mean(s > depth)}}. Compare with one depth at a time, inside the list.']],
    },
    {
      task: 'When {{with_error=True}}, also return the standard error of each fraction, the formula from Projects 1 and 2.',
      where: 'The end of {{attenuate_only}}.',
      pattern: 'p = 0.25                       # a fraction from N trials\nse = np.sqrt(p * (1 - p) / N)  # how much it wobbles',
      patternNote: 'The guide puts uncertainty in step 4, but the third test already asks for it, so add the simple version now. Step 4 rewrites it with sums.',
      check: '{{attenuate_only(0.05, np.array([20.0]), 20_000, 2, with_error=True)}} gives **0.3673** with error **0.003409**. With 80,000 particles: **0.3698** and **0.001707**. Four times the particles, half the error.',
      hints: ['{{se = np.sqrt(dose * (1 - dose) / n_particles)}} works on the whole array at once.', '{{if with_error:}} then {{return dose, se}}; otherwise {{return dose}}.'],
      mistakes: [['**TypeError: cannot unpack non-iterable**', 'The test wants two things back when {{with_error=True}}. Return {{dose, se}}, with a comma.']],
    },
    {
      task: 'Run the tests.',
      where: 'Git Bash, in the project folder.',
      pattern: 'python -m pytest -q tests/test_shield.py',
      check: '**3 passed**. The worst gap in the second test is about **1.6%**, well inside its 5%.',
      mistakes: [['**test_error_halves fails with ValueError: too many values to unpack**', 'You returned three things or one. Two: {{return dose, se}}.']],
    },
    {
      task: 'In **viewer.py**, start {{add_tracks(pl, hab, depths_mm, seed=4)}}: give each particle a random spot on the hull, an x along it and an angle round it.',
      where: '**src/viewer.py**, under {{build_viewer}}.',
      pattern: 'rng = np.random.default_rng(seed)\nx = rng.uniform(0, 3.0, n)            # along a 3 m shed\nang = rng.uniform(0, 2 * np.pi, n)    # round it, in radians\nspot = np.column_stack([x, r * np.cos(ang), r * np.sin(ang)])   # (n, 3) points at radius r',
      patternNote: 'Your x goes from 0 to the hull length. Draw **x first, then the angles**. {{n}} is {{len(depths_mm)}}.',
      check: 'Nothing to see yet.',
      hints: ['A point at angle a on a circle of radius r round the x axis is (x, r cos a, r sin a).'],
    },
    {
      task: 'Finish {{add_tracks}}: every track starts 1 m outside the hull and goes straight in. Stopped ones (depth ≤ wall) end in the wall, in orange. The others get through and end 0.5 m inside, in red. Return the two counts.',
      where: 'Inside {{add_tracks}}, after the angles.',
      pattern: "pts = np.empty((2 * n, 3))\npts[0::2] = starts              # even rows: where each line begins\npts[1::2] = ends                # odd rows: where it ends\npl.add_mesh(pv.line_segments_from_points(pts), color='orange')",
      patternNote: 'One mesh for thousands of lines: begin, end, begin, end. Do it twice: once for the stopped tracks, once for the ones that got through. The wall is in mm and the picture in m, so divide depths by 1000.',
      check: 'Nothing to see until main.py calls it.',
      hints: [
        '{{outer = hab[\'radius\'] + hab[\'wall_mm\'] / 1000}} and {{stopped = depths_mm <= hab[\'wall_mm\']}}. Start radius: {{outer + 1.0}}.',
        "End radius: {{r_end = np.where(stopped, outer - depths_mm / 1000, hab['radius'] - 0.5)}}. Build {{start}} and {{end}} with the same {{x}} and {{ang}}.",
        'For each of {{(stopped, \'orange\')}} and {{(~stopped, \'red\')}}: fill {{pts}} from {{start[mask]}} and {{end[mask]}} and add the mesh. Finally {{return int(stopped.sum()), int((~stopped).sum())}}.',
      ],
      mistakes: [
        ['**Tracks go through the far side of the tube**', 'You used a different angle for the start and the end. Both use the same {{ang}}.'],
        ['**ValueError: could not broadcast input array**', '{{pts}} must have 2 rows per track **in that group**: {{2 * mask.sum()}}, not {{2 * n}}.'],
      ],
    },
    {
      task: 'In **main.py**, fire 3,000 particles and draw their tracks before {{pl.show()}}. Print how many stopped and how many got through.',
      where: '**src/main.py**, between {{build_viewer}} and {{pl.show()}}.',
      pattern: 'depths = sample_path(MU, 3000, seed=3)\nprint(add_tracks(pl, HABITAT, depths, seed=4))',
      patternNote: 'Pure wiring: copy it, and import {{MU}}, {{sample_path}} and {{add_tracks}} at the top.',
      check: 'It prints **(1893, 1107)**: 1,107 of 3,000 = **36.9%** got through 20 mm, close to your 36.8% on paper. On screen: orange tracks stopping at the hull, red ones reaching inside. Zoom right in on the hull: 20 mm is only 1% of the radius.',
      mistakes: [['**Every track is red**', 'You compared metres with millimetres: {{depths_mm <= hab[\'wall_mm\']}} must both be in mm.']],
    },
    gitSave('Step 3: sample_path, attenuate_only and particle tracks'),
  ],
  // Step 4: report the uncertainty
  [
    {
      task: 'Rewrite the error in {{attenuate_only}} with the lesson\'s two totals: for each depth (each **cell**), keep **S1** and **S2** and work out the standard error from them.',
      where: '**src/transport.py**, inside {{attenuate_only}}: replace the list and the {{np.sqrt(p * (1 - p) / N)}} line with a loop over the depths.',
      pattern: 'for k, gauge in enumerate(gauges):\n    x = rain[:, k]                     # one value per day for this gauge\n    S1 = x.sum(); S2 = (x * x).sum()\n    mean = S1 / N\n    se[k] = np.sqrt((S2 / N - mean**2) / N)',
      patternNote: 'For a cell, each particle gives the value **1** if it got that far and **0** if not: {{x = (s > d).astype(float)}}. Fill {{dose[k]}} and {{se[k]}}, made with {{np.zeros(len(depth))}} before the loop.',
      check: 'The same numbers as before, to every digit shown: **0.3673** and **0.003409** at 20 mm with 20,000 particles, seed 2. {{python -m pytest -q tests/test_shield.py}} still says **3 passed**.',
      hints: ['For 0/1 values, S2 equals S1. That is why it agrees with √(p(1 − p)/N). In step 5 the values are energies and S2 is not S1, so keep the general version.'],
      mistakes: [['**RuntimeWarning: invalid value in sqrt**', 'Rounding can make {{S2 / N - mean**2}} a tiny bit below 0 when every particle got there (depth 0). Wrap it: {{max(S2 / N - mean**2, 0.0)}}.']],
    },
    {
      task: 'Write {{error_study(mu, depth_mm, base_n, seed)}}: run {{attenuate_only}} at one depth with N, 4N and 16N particles, and print the error each time and how much it shrank.',
      where: '**src/transport.py**, under {{attenuate_only}}.',
      pattern: "last = None\nfor n in [base, 4 * base, 16 * base]:\n    value, err = measure(n)\n    shrink = '' if last is None else f'{last / err:.2f}'\n    print(f'{n:>7}  {value:.4f}  {err:.6f}  {shrink}')\n    last = err",
      patternNote: 'Your {{measure(n)}} is {{attenuate_only(mu, np.array([depth_mm]), n, seed, with_error=True)}}, and you take element {{[0]}} of each array.',
      check: '{{python -c "from src.transport import error_study; error_study(0.05, 20.0, 20_000, 2)"}} prints errors **0.003409**, **0.001707**, **0.000853**, shrinking by **2.00** each time: the lesson\'s 1/√N.',
      mistakes: [['**The error does not shrink at all**', 'You passed the same {{n}} every time, or used {{base_n}} inside the loop. Use the loop variable.']],
    },
    {
      task: 'Work out the **relative error** (error ÷ value) for every cell from 0 to 199 mm, with 20,000 particles, and read it at 20 mm and at 150 mm.',
      where: 'A short test run in Git Bash, or at the top of **main.py** while you try it.',
      pattern: 'rel = se / dose    # one relative error per cell',
      patternNote: 'Use {{depth = np.arange(0.0, 200.0, 1.0)}} and seed 2.',
      check: 'At 20 mm: **0.93%**. At 150 mm: **31.6%** (the lesson\'s theory says 30%; only 10 particles got that far). At 0 mm: exactly **0**, because every particle reaches the front face.',
      mistakes: [['**RuntimeWarning: invalid value encountered in divide, and nan**', 'A deep cell got no particles: 0 ÷ 0. With fewer particles or a deeper grid it will happen. Those cells are honest but useless; leave them out of what you report.']],
    },
    {
      task: 'In **viewer.py**, write {{add_wall_strip(pl, values, name, origin, log=True)}}: a **core sample** of the wall, one box per 1 mm cell, drawn 20 times longer than real, coloured by {{values}}.',
      where: '**src/viewer.py**, under {{add_tracks}}.',
      pattern: "grid = pv.ImageData(dimensions=(11, 2, 2), spacing=(0.1, 0.3, 0.3), origin=(0, 3, 0))\ngrid.cell_data['heat'] = heat          # 10 values: one per box (11 points make 10 boxes)\npl.add_mesh(grid, scalars='heat', cmap='inferno', log_scale=True, scalar_bar_args={'title': 'heat'})",
      patternNote: 'A row of 10 boxes. Yours has {{len(values) + 1}} points along x, spacing **0.02** m (1 mm drawn as 20 mm), and uses {{name}} in place of {{\'heat\'}}. {{log_scale=log}}.',
      check: 'Nothing new on screen until main.py calls it.',
      mistakes: [['**ValueError about the number of cells**', 'Cell data needs one value per **box**. n boxes need n + 1 points along x.']],
    },
    {
      task: 'In **main.py**, print the error study, then draw two strips beside the habitat: dose (log colours) and relative error (plain colours). Run it and look where it is noisy.',
      where: '**src/main.py**, before {{pl.show()}}.',
      pattern: "error_study(MU, 20.0, 20_000, seed=2)\ndepth = np.arange(0.0, 200.0, 1.0)\ndose, se = attenuate_only(MU, depth, 20_000, seed=2, with_error=True)\nadd_wall_strip(pl, dose, 'dose', origin=(0, 3, 0))\nadd_wall_strip(pl, se / dose, 'relative error', origin=(0, 3.5, 0), log=False)",
      patternNote: 'Pure wiring: copy it, with the imports. The strips sit just beside the hull, from x = 0 to 4.',
      check: 'Run {{python -m src.main}}. The dose strip goes from bright (**1.0** at the front) to dark (about **0.0001** at the back) across four powers of ten. The relative error strip is dark at the front and bright at the back: the cells deep in the wall are the noisy ones (up to about **71%**).',
      mistakes: [['**The relative error colour bar says nan**', 'You left {{log=True}} on it. The first cell is exactly 0 and the log of 0 does not exist. Use {{log=False}}.']],
    },
    {
      task: 'Write one sentence for your README notes: which number would you report, and why not the worst cell?',
      check: 'Something like: "**0.93%** at 20 mm with 20,000 particles, where the dose is high. The deep cells have huge relative errors because almost nothing reaches them, so they do not matter for the crew." Keep it: step 8 needs it.',
    },
    gitSave('Step 4: standard error per cell and the 1/sqrt(N) check'),
  ],
  // Step 5: add scattering, and find where shielding backfires
  [
    {
      task: 'Under the step 3 code in **transport.py**, add the numbers of the teaching model: two materials, two kinds of particle, and the rules for scattering.',
      where: '**src/transport.py**, under {{error_study}}, outside any function.',
      pattern: "MATERIALS = {\n    'aluminium': {'n_secondaries': 4, 'density': 2700.0},\n    'water':     {'n_secondaries': 1, 'density': 1000.0},   # hydrogen-rich: fewer secondaries\n}\nMU_HARD = 0.02        # per mm: hard particles interact less often than soft ones (MU)\nHARD_FRACTION = 0.2   # 1 primary in 5 is hard\nE_HARD, E_SOFT = 1.0, 0.3\nHARD_LIMIT = 0.5      # energy at or above this counts as hard\nKEEP = 0.6            # a scatter keeps 60% of the energy (the lesson)\nE_MIN = 0.1           # below this, stop following it (the lesson)\nP_SCATTER = 0.5       # a soft interaction scatters half the time; otherwise it is absorbed",
      patternNote: 'These are the model, not the lesson, so copy them as they are. They make the numbers on the next cards possible. Soft particles use your {{MU}} = 0.05.',
      check: 'Nothing to run yet. Read the rules once: a **hard** particle that interacts makes secondaries and carries on; a **soft** one scatters or is absorbed.',
    },
    {
      task: 'Write {{material_at(layers, z)}}: given a list of layers like {{[(\'aluminium\', 20.0), (\'water\', 50.0)]}} (name, mm), say which material is at depth z.',
      where: '**src/transport.py**, under the model numbers.',
      pattern: "def floor_at(floors, h):\n    top = 0.0\n    for name, height in floors:\n        top += height\n        if h < top:\n            return name\n    return floors[-1][0]",
      patternNote: 'Same shape: walk through the layers adding up their thicknesses until you pass z.',
      check: 'With {{[(\'aluminium\', 20.0), (\'water\', 50.0)]}}: z = 5 gives **aluminium**, z = 20 and z = 25 give **water**.',
    },
    {
      task: 'Start {{transport(layers, n_primaries, seed, p_scatter=P_SCATTER, hard_fraction=HARD_FRACTION)}}: fire each primary straight in, follow it with a **stack**, and add its energy to the dose if it leaves out the back. For now, any interaction just ends it.',
      where: '**src/transport.py**, under {{material_at}}.',
      pattern: "to_do = [('home', 0)]\nwhile to_do:                      # stops when the list is empty\n    folder, depth = to_do.pop()\n    ...                           # do the job; it may append new ones",
      patternNote: 'Each particle on the stack is **(z, uz, e)**: depth in mm, the z part of its direction (1.0 = straight in) and its energy. In a flat wall only the z part matters, so you keep just that from the lesson\'s 3D direction. One draw for the kind of primary, then one draw per flight, in that order.',
      check: '{{transport([(\'aluminium\', 20.0)], 20_000, 7)}} gives about **0.222** (between **0.217 and 0.229**). Paper: 0.2 × e^(−0.02 × 20) + 0.8 × 0.3 × e^(−1) = **0.2224**.',
      hints: [
        'Before the loop: {{rng}}, {{total = sum(t for _, t in layers)}}, {{out = np.zeros(n_primaries)}}. For each primary: {{e0 = E_HARD if rng.random() < hard_fraction else E_SOFT}} and {{stack = [(0.0, 1.0, e0)]}}.',
        'In the {{while}}: pop, choose {{mu = MU_HARD if e >= HARD_LIMIT else MU}}, move {{z = z + (-np.log(1.0 - rng.random()) / mu) * uz}}. Then {{if z >= total: out[i] += e; continue}} and {{if z < 0: continue}}.',
        'After the loop, the lesson\'s totals on {{out}}: {{S1 = out.sum()}}, {{S2 = (out * out).sum()}}, {{mean = S1 / n_primaries}}, {{se = np.sqrt((S2 / n_primaries - mean**2) / n_primaries)}}, and {{return mean, se}}.',
      ],
      mistakes: [['**It runs forever**', 'A particle you {{pop}} must never be put back unchanged. Check every branch ends with {{continue}} or a smaller, weaker particle.']],
    },
    {
      task: 'Add a fourth test: with no hard particles and no scattering, the energy behind 20 mm of water must be 0.3 × e⁻¹. Run the tests.',
      where: '**tests/test_shield.py**, at the bottom.',
      pattern: 'def test_soft_only_without_scattering_is_exponential():\n    from src.transport import transport\n    mean, se = transport([(\'water\', 20.0)], 50_000, seed=5, p_scatter=0.0, hard_fraction=0.0)\n    assert abs(mean - 0.3 * np.exp(-1.0)) < 4 * se',
      patternNote: 'A test is pure setup: copy it. It switches the new physics off and checks you get the old exact answer back.',
      check: '{{python -m pytest -q tests/test_shield.py}}: **4 passed**. The mean is about **0.110** (exact: **0.1104**), the error about **0.00065**.',
      mistakes: [['**TypeError: unexpected keyword argument \'p_scatter\'**', 'Your {{transport}} header is missing the two extra inputs. Copy it from the previous card.']],
    },
    {
      task: 'Make **hard** particles break a nucleus: when one interacts, put {{n_secondaries}} soft particles on the stack going onward, and put the hard one back, unchanged.',
      where: 'Inside the {{while}}, after the two {{continue}} lines.',
      pattern: "if speed >= FAST:\n    for _ in range(3):\n        to_do.append((where, rng.uniform(0.0, 1.0), SLOW))   # forwards, any slant\n    to_do.append((where, way, speed))                         # the fast one carries on",
      patternNote: 'The number of secondaries comes from the material **where it interacted**: {{MATERIALS[material_at(layers, z)][\'n_secondaries\']}}. Secondaries get {{uz}} between 0 and 1, so they go onward (into the wall), and energy {{E_SOFT}}.',
      check: '{{transport([(\'aluminium\', 20.0)], 20_000, 7)}} goes **up**, from about 0.222 to about **0.32** (0.31 to 0.34): hard particles no longer stop in the wall, and their secondaries add more. The wall now makes radiation as well as stopping it.',
      hints: ['{{if e >= HARD_LIMIT:}}, then the loop of appends, then {{stack.append((z, uz, e))}}.'],
      mistakes: [['**It never finishes with thick walls**', 'You gave secondaries {{E_HARD}}, so they make secondaries too, for ever. Secondaries are {{E_SOFT}}.']],
    },
    {
      task: 'Make **soft** particles scatter: with chance {{p_scatter}}, keep 60% of the energy and fly off in a new direction; otherwise it is absorbed. Stop following anything below {{E_MIN}}.',
      where: 'An {{elif}} under the hard branch.',
      pattern: "elif rng.random() < p_bounce:\n    if speed * KEEP >= SLOWEST:\n        to_do.append((where, rng.uniform(-1.0, 1.0), speed * KEEP))",
      patternNote: 'A scatter can go backwards too: {{uz}} between −1 and 1, the lesson\'s {{z = rng.uniform(-1, 1)}}. If it goes back past z = 0 it leaves out the front, and your {{if z < 0: continue}} already handles that.',
      check: '{{transport([(\'aluminium\', 20.0)], 20_000, 7)}} now gives about **0.333** (between **0.32 and 0.345**). With 0 mm it gives **0.4385**: paper says 0.2 × 1 + 0.8 × 0.3 = **0.44**. The test still passes.',
      mistakes: [['**The 0 mm value is not 0.44**', 'With no wall nothing interacts, so it is just the average starting energy. Check the {{hard_fraction}} line and {{E_HARD, E_SOFT}}.']],
    },
    {
      task: 'Write {{sweep_thickness(material, thicknesses, n_primaries=20_000, seed=7)}}, and a {{__main__}} block that sweeps 0 to 200 mm for both materials and saves a plot with error bars.',
      where: '**src/transport.py**: the function under {{transport}}, then {{if __name__ == \'__main__\':}} at the very bottom.',
      pattern: "if __name__ == '__main__':      # runs only with python -m src.transport\n    for name in ['oak', 'pine']:\n        m, se = sweep(name, T)\n        plt.errorbar(T, m, yerr=se, label=name, capsize=3)\n    plt.xlabel('thickness (mm)'); plt.legend()\n    plt.savefig('figures/dose_vs_thickness.png', dpi=120)",
      patternNote: 'Use {{T = np.arange(0.0, 201.0, 10.0)}}. Each thickness is one {{transport([(material, t)], n_primaries, seed)}}; collect means and errors into two arrays. The same seed at every thickness keeps the curve smooth. Import matplotlib inside the block.',
      check: 'Run {{python -m src.transport}} (about 10 s). Aluminium: **0.44** at 0 mm, about **0.33** at 20 mm, then it **flattens** at about **0.25** from 100 mm on. Water falls further and flattens at about **0.21**. Error bars about **0.003**.',
      mistakes: [['**Nothing happens with python -m src.main**', 'The sweep lives in transport.py\'s {{__main__}} block, so run {{python -m src.transport}}. (The guide says src.main; keep the 3D window fast to open.)']],
    },
    {
      task: 'Look at the plot and write down which material flattens, at what level, and why it cannot reach zero.',
      where: 'Your README notes.',
      check: 'Both level off above **0.2**: that is the hard particles (1 in 5, energy 1) that this model never stops. Aluminium levels off higher (about **0.25** against **0.21**) because it makes **4** secondaries per hit, water **1**. Past about 100 mm, more aluminium buys nothing: the shield is making its own radiation.',
    },
    gitSave('Step 5: scattering, secondaries and the thickness sweep', 'git add src/ tests/ figures/'),
  ],
  // Step 6: put the crew in it for a real mission
  [
    {
      task: 'In **dose.py**, put the mission numbers at the top: the RAD cruise rate, the Mars surface rate, the three legs of the trip, the career limit, and the hours a day the crew sleep in the shelter.',
      where: '**src/dose.py**, under the imports ({{numpy}}, {{HABITAT}}, {{transport}}).',
      pattern: 'CRUISE_RATE = 1.8      # mSv per day, RAD, bare hull\nSURFACE_RATE = 0.64    # mSv per day on Mars\nDAYS_OUT, DAYS_SURFACE, DAYS_BACK = 180, 500, 180\nCAREER_LIMIT = 1.0     # Sv, ESA\nHOURS_IN_SHELTER = 8',
      patternNote: 'Pure setup, copy it. Every number has its unit next to it.',
      check: '{{DAYS_OUT + DAYS_SURFACE + DAYS_BACK}} is **860** days, as in the lesson.',
    },
    {
      task: 'Write {{daily_dose(hull_ratio, shelter_ratio, hours=HOURS_IN_SHELTER)}} (the lesson\'s time-weighted average, times 1.8) and {{mission_dose(daily)}} (in Sv).',
      where: '**src/dose.py**, under the numbers.',
      pattern: 'def average_price(hours_a, price_a, hours_b, price_b):\n    return (hours_a * price_a + hours_b * price_b) / (hours_a + hours_b)',
      patternNote: 'A ratio is "this arrangement ÷ the bare hull", so the bare hull is ratio 1. The hull gets 24 − hours, the shelter gets hours. For the mission: cruise days × daily, plus surface days × 0.64, then ÷ 1000 for Sv.',
      check: '{{daily_dose(1.0, 0.5)}} is **1.5** mSv (the lesson\'s 16 × 1.8 + 8 × 0.9 over 24). {{mission_dose(daily_dose(1.0, 1.0))}} is **0.968** Sv: 648 + 320 mSv.',
      hints: ['{{return CRUISE_RATE * ((24 - hours) * hull_ratio + hours * shelter_ratio) / 24}}', '{{return ((DAYS_OUT + DAYS_BACK) * daily + DAYS_SURFACE * SURFACE_RATE) / 1000}}'],
      mistakes: [['**mission_dose gives 968**', 'That is mSv. Divide by 1000 to get Sv.']],
    },
    {
      task: 'Write {{ratio_with_error(a, se_a, b, se_b)}}: a ÷ b and its standard error, for two independent Monte Carlo results.',
      where: '**src/dose.py**, under {{mission_dose}}.',
      pattern: '# relative errors of a ratio add like the sides of a right triangle:\nrel = np.sqrt((se_a / a) ** 2 + (se_b / b) ** 2)\nratio_se = (a / b) * rel',
      check: '{{ratio_with_error(0.30, 0.003, 0.40, 0.004)}} gives **0.75** and **0.0106** (each input is 1% off, so the ratio is √2 × 1% = 1.41% off).',
    },
    {
      task: 'In a {{__main__}} block, run two transports with 100,000 primaries: the **bare hull** (20 mm aluminium, seed 11) and the **shelter** (hull plus the shelter\'s 20 mm wall, seed 12). Print the conversion and the shelter ratio.',
      where: '**src/dose.py**, {{if __name__ == \'__main__\':}} at the bottom.',
      pattern: "plain, se_plain = transport([('aluminium', 20.0)], 100_000, seed=11)\nscale = CRUISE_RATE / plain     # mSv per day for each unit of energy per primary",
      patternNote: 'This is the "convert deposited energy to dose" line: the bare hull must give RAD\'s 1.8 mSv a day, as the lesson said. The shelter has two layers: {{[(\'aluminium\', HABITAT[\'wall_mm\']), (\'aluminium\', HABITAT[\'shelter_wall_mm\'])]}}.',
      check: 'Run {{python -m src.dose}}. Bare hull about **0.338 ± 0.0015** energy per primary, so 1 unit = about **5.32 mSv/day** (5.25 to 5.35). Shelter ratio about **0.858 ± 0.006** (0.84 to 0.87): **1.54** mSv/day in the shelter.',
      mistakes: [['**The shelter ratio is above 1**', 'You divided the wrong way round. Ratio = shelter ÷ bare.'], ['**The two runs give the same error to every digit**', 'You used the same seed for both. Different seeds keep them independent, which the error formula needs.']],
    },
    {
      task: 'Print the crew\'s mission dose with its error, as a share of the 1 Sv limit, and next to the published 1.01 Sv.',
      where: 'The end of the {{__main__}} block.',
      check: 'Crew daily dose about **1.715 ± 0.004** mSv, mission about **0.937 ± 0.001** Sv (0.93 to 0.94): **94%** of the career limit, and **0.93** times the published 1.01 Sv, well inside the factor of two.',
      hints: ['Only the 8 shelter hours carry an error (the bare hull is the calibration). Daily error: {{CRUISE_RATE * HOURS_IN_SHELTER / 24 * se_ratio}}. Mission error: {{(DAYS_OUT + DAYS_BACK) * daily_error / 1000}}.'],
      mistakes: [['**You got exactly 0.968**', 'That is the bare hull all day. Pass the shelter ratio to {{daily_dose}}: {{daily_dose(1.0, ratio)}}.']],
    },
    {
      task: 'Write one honest sentence about what the 1 Sv comparison does and does not show.',
      where: 'Your README notes.',
      check: 'Something like: "The bare hull gives **0.968** Sv **by construction**, because I scaled it to RAD. Matching 1.01 Sv checks my mission sums and the surface rate, not my transport code. The transport only decides the **ratios**, like the shelter\'s 0.86."',
    },
    gitSave('Step 6: mission dose with its uncertainty'),
  ],
  // Step 7: spend the mass budget
  [
    {
      task: 'In **shield.py**, write {{tube_area(r, length)}} (side plus two ends) and {{layer_mass(area, mm, material)}}, then work out {{HULL_AREA}} and {{SHELTER_AREA}} from {{HABITAT}}.',
      where: '**src/shield.py**, under the imports ({{numpy}}, {{curve_fit}} and {{minimize}} from {{scipy.optimize}}, {{HABITAT}}, {{sweep_thickness}}, {{transport}}, {{MATERIALS}}, {{daily_dose}}, {{mission_dose}}).',
      pattern: 'def box_area(a, b, c):\n    return 2 * (a * b + b * c + a * c)\n\ndef paint_mass(area, mm, density):\n    return area * mm / 1000 * density     # m² × m × kg/m³ = kg',
      patternNote: 'The lesson\'s unrolled tube: side 2πr × L, each end πr². The density comes from {{MATERIALS[material][\'density\']}}. Thicknesses stay in mm, so divide by 1000.',
      check: '{{HULL_AREA}} is **125.66** m² and {{SHELTER_AREA}} **18.85** m². 10 mm more aluminium on the hull weighs **3,392.9** kg; 50 mm of water round the shelter **942.5** kg, as in the lesson.',
      mistakes: [['**The hull is 100.53 m²**', 'You left out the two ends: add 2 × π × r².']],
    },
    {
      task: 'Write {{extra_mass(v)}} for an arrangement {{v = [hull_mm, shelter_mm, water_mm]}}: extra aluminium on the hull above its 20 mm, plus the shelter\'s aluminium wall. Water is free: it is flying anyway, up to {{STORED_WATER = 1000.0}} kg.',
      where: '**src/shield.py**, under {{layer_mass}}.',
      pattern: 'def cost(order):\n    bread, cheese, water = order\n    return 2.0 * bread + 5.0 * cheese      # water from the tap costs nothing',
      patternNote: 'Also store {{WATER_MAX_MM}}: the thickness 1,000 kg of water makes round the shelter, {{STORED_WATER / (SHELTER_AREA * 1000.0) * 1000}}.',
      check: '{{WATER_MAX_MM}} is **53.05** mm. {{extra_mass([20, 20, 0])}} is **1017.9** kg (step 6\'s shelter wall), and {{extra_mass([30, 0, 53])}} is **3392.9** kg.',
      hints: ["{{hull, shelter, water = v}}, then {{return layer_mass(HULL_AREA, hull - HABITAT['wall_mm'], 'aluminium') + layer_mass(SHELTER_AREA, shelter, 'aluminium')}}"],
    },
    {
      task: 'Fit a smooth curve to each material\'s sweep from step 5: {{curve(t, floor, drop, length)}} = floor + drop × e^(−t / length). Write {{fit_material(name)}}.',
      where: '**src/shield.py**, under {{extra_mass}}.',
      pattern: "def cooling(t, room, extra, tau):\n    return room + extra * np.exp(-t / tau)\n\np, _ = curve_fit(cooling, times, temps, p0=(20.0, 60.0, 10.0), sigma=temp_errors)",
      patternNote: 'The optimiser needs a smooth function; your Monte Carlo is noisy and slow. Sweep with {{sweep_thickness(name, np.arange(0.0, 201.0, 10.0))}}, fit with {{p0=(0.25, 0.2, 20.0)}} and your error bars as {{sigma}}, and return {{p}}.',
      check: 'Aluminium: floor about **0.251**, drop **0.188**, length **25.2** mm. Water: about **0.21**, **0.23**, **22.6** mm. (Other seeds move them by a few per cent.)',
      mistakes: [['**OptimizeWarning: covariance could not be estimated, or a length in the thousands**', 'The starting guess {{p0}} is missing or far off. Give it {{(0.25, 0.2, 20.0)}}.']],
    },
    {
      task: 'Write {{make_dose(p_al, p_w)}}: it returns a function {{dose(v)}} giving the crew\'s mission dose in Sv for an arrangement.',
      where: '**src/shield.py**, under {{fit_material}}.',
      pattern: "def make_price(rate):\n    def price(hours):        # a function built inside a function: it remembers rate\n        return rate * hours\n    return price",
      patternNote: 'Inside {{dose(v)}}: the hull ratio is {{curve(hull, *p_al) / base}}, with {{base = curve(HABITAT[\'wall_mm\'], *p_al)}}. The shelter sees all the layers: aluminium curve at {{hull + shelter + water}}, minus a **swap** term because water makes fewer secondaries than aluminium. Then {{mission_dose(daily_dose(hull_r, shelter_r))}}.',
      check: '{{dose([20, 0, 0])}} is exactly **0.968** (the bare hull). {{dose([20, 20, 0])}} is about **0.938**, agreeing with step 6\'s Monte Carlo 0.937. {{dose([20, 0, 53.05])}} is about **0.896**.',
      hints: ['The swap grows with the water: {{swap = (p_al[0] - p_w[0]) * (1 - np.exp(-water / p_w[2]))}}. Thin water barely changes anything; thick water brings the floor down to water\'s.', '{{shelter_r = (curve(hull + shelter + water, *p_al) - swap) / base}}'],
      mistakes: [['**dose([20, 0, 0]) is not 0.968**', 'Divide by {{base}}, the curve at 20 mm, so the bare hull is ratio 1. Do not divide by the curve at 0 mm.']],
    },
    {
      task: 'Write {{best_arrangement(dose, limit)}}: least extra mass with the mission dose at or under the limit, using {{scipy.optimize.minimize}}. Try {{LIMIT = 0.85}} Sv.',
      where: '**src/shield.py**, under {{make_dose}}, and a {{__main__}} block that prints the answer.',
      pattern: "rule = {'type': 'ineq', 'fun': lambda v: v[0] * v[1] - 8}\nres = minimize(cost, x0=[1, 1], bounds=[(0, 10), (0, 10)], constraints=[rule], method='SLSQP')",
      patternNote: 'The lesson\'s example. Your cost is {{extra_mass}}, your rule is **limit − dose(v) ≥ 0**, start at {{x0=[40.0, 50.0, 0.0]}}, and every knob has an upper bound: hull **20 to 60** mm, shelter wall **0 to 100** mm, water **0 to WATER_MAX_MM**.',
      check: 'Run {{python -m src.shield}} (about 10 s for the fits). {{res.success}} is **True**; hull about **32.7** mm, shelter wall **0**, water **53.05** (all of it); extra mass about **4,300** kg (4,300 to 4,750 with other seeds). It uses the free water first, by itself.',
      mistakes: [['**It puts 100 mm everywhere, or success is False**', 'The rule has the wrong sign. It must be {{limit - dose(v)}}: positive when the dose is under the limit.'], ['**Water stays at 0**', 'You gave water a cost. It is already on board: leave it out of {{extra_mass}}.']],
    },
    {
      task: 'Check the smooth model against a direct Monte Carlo run of the recommended arrangement, with its three layers.',
      where: 'The {{__main__}} block of **shield.py**.',
      pattern: "hull_run, _ = transport([('aluminium', h)], 100_000, seed=22)\nshelter_run, _ = transport([('aluminium', h), ('aluminium', s), ('water', w)], 100_000, seed=21)",
      patternNote: 'Divide both by step 6\'s bare-hull run (seed 11) to get the two ratios, then use {{mission_dose(daily_dose(...))}}.',
      check: 'Hull ratio about **0.897** (model **0.900**), shelter ratio about **0.649 ± 0.005** (model **0.653**), mission about **0.848** Sv against the model\'s **0.85**. The smooth model is good to about 1%.',
    },
    {
      task: 'Sweep the limit from 0.89 down to 0.81 Sv, keep the least mass for each, and plot dose against mass. Mark where adding mass stops buying you much.',
      where: 'The {{__main__}} block of **shield.py**; save to **figures/mass_vs_dose.png**.',
      pattern: "for lim in np.round(np.arange(0.89, 0.805, -0.01), 2):\n    r = best_arrangement(dose, lim)\n    masses.append(r.fun); doses.append(dose(r.x))",
      check: 'Least extra mass about **435** kg at 0.89 Sv, **4,296** kg at 0.85 and **11,527** kg at 0.81. The first tonne buys about **0.012 Sv**; past 9 tonnes a tonne buys only about **0.004 Sv**. Nothing reaches below about **0.80** Sv: the floor from step 5.',
      hints: ['Above 0.89 Sv the water alone is enough, so the mass is 0. The curve starts where the free water runs out.'],
    },
    gitSave('Step 7: least-mass shielding and the trade curve', 'git add src/ figures/'),
  ],
  // Step 8: render the dose map and write it up
  [
    {
      task: 'In **shield.py**, write {{rates(v, p_al, p_w)}}: the daily dose rate in the hull and in the shelter, in mSv, for one arrangement.',
      where: '**src/shield.py**, next to {{make_dose}}. It uses the same two ratios.',
      pattern: 'def prices(order, rate):\n    return rate * order[0], rate * order[1]',
      patternNote: 'Each rate is {{CRUISE_RATE}} × its ratio. Import {{CRUISE_RATE}} from **dose.py**.',
      check: 'Bare hull {{[20, 0, 0]}}: **(1.8, 1.8)**. Your recommended arrangement: about **(1.62, 1.18)**.',
    },
    {
      task: 'In **viewer.py**, write {{dose_grid(hab, hull_rate, shelter_rate, spacing=0.1)}}: an {{ImageData}} box round the habitat, with a dose at every point: the hull rate inside the hull, the shelter rate inside the shelter, 0 outside.',
      where: '**src/viewer.py**, under {{add_wall_strip}}.',
      pattern: "grid = pv.ImageData(dimensions=(31, 21, 21), spacing=(0.1, 0.1, 0.1), origin=(0.0, -1.0, -1.0))\nx, y, z = grid.points.T\nr = np.hypot(y, z)\nheat = np.where(r < 1.0, 5.0, 0.0)            # 5 inside the can, 0 outside\nheat[(x >= 2.0) & (r < 0.5)] = 2.0            # a cooler room at one end\ngrid.point_data['heat'] = heat",
      patternNote: 'The lesson\'s blob, with regions instead of a formula. Your box runs x from 0 to 8 and y, z from −2.1 to 2.1: {{dimensions=(81, 43, 43)}}, {{origin=(0.0, -2.1, -2.1)}}. Name the data {{\'dose\'}}.',
      check: '{{dose_grid(HABITAT, 1.8, 1.5)}} has **149,769** points; about **100,800** of them are inside the hull.',
      mistakes: [['**The shelter covers the whole tube end**', 'You tested only x. The shelter also needs {{r < hab[\'shelter_radius\']}}, joined with {{&}}, not {{and}}.']],
    },
    {
      task: 'Write {{add_arrangements(pl, hab, arrangements)}}: one volume per arrangement, only the first one visible, and a check-box that swaps them.',
      where: '**src/viewer.py**, under {{dose_grid}}. {{arrangements}} is a dictionary: name → (hull_rate, shelter_rate).',
      pattern: "vol = pl.add_volume(grid, scalars='heat', cmap='inferno', clim=(0.0, 5.0), opacity=[0.0, 0.3, 0.05], opacity_unit_distance=0.5)\nvol.SetVisibility(False)\n\ndef toggle(state):                 # state is True or False\n    vol_a.SetVisibility(not state)\n    vol_b.SetVisibility(state)\npl.add_checkbox_button_widget(toggle, value=False)",
      patternNote: 'Keep the volumes in a list. Use {{clim=(0.0, 1.8)}} for both, so the same colour means the same dose in each.',
      check: 'Nothing new on screen until main.py calls it.',
      mistakes: [['**The habitat is one solid yellow block**', 'Every inside point has a dose, so a normal opacity hides everything. Use a low opacity list such as {{[0.0, 0.3, 0.05]}}.']],
    },
    {
      task: 'Make **main.py** the final picture: the habitat, the two arrangements (bare and recommended), and the wall strips from step 4. Drop the tracks.',
      where: '**src/main.py**. Fit the two curves, find the best arrangement at 0.85 Sv, then call {{add_arrangements}}.',
      pattern: "arrangements = {'bare hull': rates([20.0, 0.0, 0.0], p_al, p_w),\n                'recommended': rates(best.x, p_al, p_w)}",
      check: 'Run {{python -m src.main}} (about 10 s before the window). The tube glows evenly. Click the box in the corner: the shelter turns darker (**1.18** against **1.8** mSv/day) and the rest of the hull slightly darker (**1.62**).',
      mistakes: [['**The check-box does nothing**', 'Both volumes were left visible, so the second hides the first. Set the second one invisible before {{pl.show()}}.']],
    },
    {
      task: 'Decide the colour scale. The wall strip spans four powers of ten; the habitat only 1.18 to 1.8. Say on the picture which scale each uses.',
      where: 'A title on the plot: {{pl.add_text(...)}}.',
      pattern: "pl.add_text('wall strip: log colour scale.  habitat: linear, mSv per day', font_size=10)",
      check: 'Log for the strip (from 1 down to about 0.0001). Linear for the habitat: a factor of 1.5 does not need a log scale.',
    },
    {
      task: 'Write **README.md** with five checks and their numbers, headed by the mass-against-dose curve.',
      where: '**README.md** in the project folder.',
      check: 'Your README lists: mean path **19.97** mm against 1/μ = 20; no scattering matches e^(−μx) to about **1.6%**; the error halves (**2.00**) when N quadruples; mission **0.937 ± 0.001** Sv against the published **1.01** Sv; and the trade curve, with the knee and **figures/mass_vs_dose.png**. Sort them: the first three are **verification**, the 1.01 Sv one is **validation**.',
      hints: ['Put the headline first: "With all the stored water round the shelter and about 4.3 t more aluminium on the hull, the crew get 0.85 Sv. Below about 0.82 Sv each tonne buys almost nothing."'],
    },
    {
      task: 'Add a **Limits** section to the README.',
      where: 'The end of **README.md**.',
      check: 'It says: a made-up particle model with no real nuclear physics; one kind of primary in two energies; a steady space environment; a flat-wall calculation for a tube; a dose that is 1.8 mSv/day for the bare hull by construction; and that real work uses codes like **GEANT4** or **HZETRN**.',
    },
    gitSave('Step 8: dose map, README and limits', 'git add src/ figures/ README.md'),
  ],
];
