/**
 * Build tasks for project n1p1 (Dodge the Debris): TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Numbers come from a Python reference run and are checked in tests/tasks_n1p1.test.ts.
 *
 * Names used across the steps (keep them the same everywhere):
 *   src/orbit.py    R_EARTH, MU, circular_speed, gravity, Debris (.pos, .vel, .step), propagate, gravity_all, step_all,
 *                   step_loop, make_catalogue, best_time
 *   src/viewer.py   shell_positions, build_viewer  (returns {'earth', 'dots', 'station'})
 *   src/roots.py    bisect, newton
 *   src/deriv.py    forward_diff, central_diff, step_size_study
 *   src/screen.py   brute_force_pairs, grid_pairs, kdtree_pairs, RADIUS, SIZES, timing_study, warning_table
 *   src/approach.py H, circular_position, separation, sq_dist, rate, closest_approaches
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const gitSave = (msg: string, add = 'git add src/ tests/'): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'Git Bash, in the project folder.',
  pattern: `${add}\ngit commit -m "${msg}"\ngit push`,
  check: '{{git status}} afterwards says **nothing to commit**. **.venv** must never be added.',
});

export const TASKS: BuildTask[][] = [
  // Step 1: put the station and the catalogue on screen
  [
    {
      task: 'Make a new project folder with its own virtual environment, install the five libraries, and start a Git repository.',
      where: 'Git Bash, in the folder where you keep your projects (next to your Project 1 and Project 2 folders, not inside them).',
      pattern: 'mkdir dodge-the-debris\ncd dodge-the-debris\npython -m venv .venv\nsource .venv/Scripts/activate\npip install numpy scipy pytest matplotlib ursina\ngit init\necho ".venv/" > .gitignore\necho "__pycache__/" >> .gitignore',
      patternNote: 'Pure setup, the same as Projects 1 and 2: copy it.',
      check: '{{python -c "import ursina, scipy, numpy"}} prints nothing (maybe a line or two of Ursina info) and no error.',
      mistakes: [['**ModuleNotFoundError: No module named \'scipy\'**', 'The virtual environment is not switched on, so Python looks in the wrong place. Run the {{source .venv/Scripts/activate}} line again: the prompt shows **(.venv)** when it is on.']],
    },
    {
      task: 'Make the files from the guide\'s list: a **src** folder with eight files, a **tests** folder with one, and an empty **figures** folder.',
      where: 'Git Bash, in the project folder.',
      pattern: 'mkdir src tests figures\ntouch src/__init__.py src/roots.py src/deriv.py src/orbit.py src/screen.py src/approach.py src/viewer.py src/main.py\ntouch tests/test_debris.py',
      patternNote: 'Pure setup. The files stay empty until their step.',
      check: '{{ls src}} lists **__init__.py  approach.py  deriv.py  main.py  orbit.py  roots.py  screen.py  viewer.py**.',
    },
    {
      task: 'At the top of **orbit.py**, write what the units are, and store Earth\'s radius as a named number.',
      where: '**src/orbit.py**, lines 1 to 3.',
      pattern: '# UNITS: metres, seconds. The origin is the centre of the Earth.\nimport numpy as np\n\nR_EARTH = 6.371e6   # metres',
      patternNote: 'Pure setup, copy it. Every other file will import {{R_EARTH}} from here, so it is written once.',
      check: '{{python -c "from src.orbit import R_EARTH; print(R_EARTH)"}} prints **6371000.0**.',
      mistakes: [['**It prints 6371000 instead of 6371000.0, or a typo like 637100.0**', '6.371e6 means 6.371 × 10⁶ = 6,371,000. Count the digits: seven before the decimal point.']],
    },
    {
      task: 'In **viewer.py**, write {{shell_positions(n, seed=1)}}: pick a random height between 300 and 1,500 km for each object, make object 0 (the station) exactly 400 km up, and place each one in a random direction at that height.',
      where: '**src/viewer.py**, under {{from ursina import *}}, {{import numpy as np}} and {{from src.orbit import R_EARTH}}.',
      pattern: 'rng = np.random.default_rng(5)\nheights = rng.uniform(1.0, 2.0, 10)      # 10 random numbers between 1 and 2\nheights[0] = 1.5                          # overwrite the first one\narrows = rng.normal(size=(10, 2))         # 10 random 2D arrows, one per row\narrows = arrows / np.linalg.norm(arrows, axis=1, keepdims=True)   # each row now length 1\nspots = arrows * heights[:, None]         # stretch row i by heights[i]',
      patternNote: 'The lesson\'s "random direction, length 1, stretch" on 10 points in 2D. Yours is in 3D (size=(n, 3)), the heights are 300e3 to 1500e3 m, and the distance from the centre is {{R_EARTH + height}}. Draw the heights **first**, then the directions, so later steps get the same catalogue.',
      check: '{{python -c "from src.viewer import shell_positions; import numpy as np; p = shell_positions(2000); print(p.shape, np.linalg.norm(p[0]))"}} prints **(2000, 3) 6771000.0** (after some Ursina info lines).',
      hints: [
        '{{heights[:, None]}} turns a row of n numbers into a column of shape (n, 1), so each row of the directions is multiplied by its own number.',
        'Five lines: make {{rng}}, draw {{alt}}, set {{alt[0]}}, draw and normalise {{d}}, then return {{d * (R_EARTH + alt)[:, None]}}.',
        "{{rng = np.random.default_rng(seed)}}, {{alt = rng.uniform(300e3, 1500e3, n)}}, {{alt[0] = 400e3}}, {{d = rng.normal(size=(n, 3))}}, {{d = d / np.linalg.norm(d, axis=1, keepdims=True)}}, {{return d * (R_EARTH + alt)[:, None]}}",
      ],
      mistakes: [
        ['**ValueError: operands could not be broadcast together with shapes (2000,3) (2000,)**', 'You multiplied by {{R_EARTH + alt}} as a row. Add {{[:, None]}} to make it a column.'],
        ['**The station is not at 6771000.0**', 'Set {{alt[0] = 400e3}} after drawing the heights but before using them. 400e3 is 400 km in metres.'],
        ['**All lengths are the same, or 1.0**', 'Without {{axis=1}}, {{np.linalg.norm}} gives one number for the whole array. You want one length per row.'],
      ],
    },
    {
      task: 'Write {{build_viewer(positions)}}: Earth as a sphere, all the objects as **one** point mesh, and the station as a small red sphere. Scale everything so Earth\'s radius is 1 unit, and return the three in a dictionary.',
      where: '**src/viewer.py**, under {{shell_positions}}.',
      pattern: "def build_sky(stars):\n    moon = Entity(model='sphere', scale=0.5, color=color.light_gray)\n    dots = Entity(model=Mesh(vertices=stars.tolist(), mode='point', thickness=2), color=color.yellow)\n    lamp = Entity(model='sphere', scale=0.05, color=color.orange, position=tuple(stars[0]))\n    return {'moon': moon, 'dots': dots, 'lamp': lamp}",
      patternNote: 'Same shape as yours. Three changes: divide the positions by {{R_EARTH}} first, Earth needs {{scale=2}} (see the mistake below), and the station is red with {{scale=0.02}}. Use the keys {{\'earth\'}}, {{\'dots\'}}, {{\'station\'}}.',
      check: 'Nothing to see until {{main.py}} opens a window. With {{shell_positions(2000)}}, the dots sit between **1.047** and **1.235** units from the centre, and the station at **1.063**.',
      hints: ['Start with {{pts = positions / R_EARTH}}. Use {{pts}} for the mesh and {{pts[0]}} for the station.', "{{earth = Entity(model='sphere', scale=2, color=color.azure)}}, {{dots = Entity(model=Mesh(vertices=pts.tolist(), mode='point', thickness=3))}}, {{station = Entity(model='sphere', scale=0.02, color=color.red, position=tuple(pts[0]))}}, then return the dictionary."],
      mistakes: [
        ['**The dots float far from a small Earth**', "Ursina's sphere model is 1 unit **across**, so its radius is 0.5. {{scale=2}} makes the radius 1."],
        ['**Earth is there but no dots at all**', 'You forgot to divide by {{R_EARTH}}: the dots are millions of units away, past where the camera can see.'],
        ['**An error inside Mesh about the vertices**', 'Give Ursina a plain list: {{pts.tolist()}}, not the NumPy array.'],
      ],
    },
    {
      task: 'In **main.py**, open the window, build the viewer from 2,000 positions, put the camera\'s pivot on the station, and run.',
      where: '**src/main.py**: the whole file, in this order.',
      pattern: "from ursina import *\nfrom src.viewer import shell_positions, build_viewer\n\napp = Ursina()                 # always first\npositions = shell_positions(2000)\nview = build_viewer(positions)\n\nec = EditorCamera()\nec.position = view['station'].position   # orbit round the station\nec.target_z = -3                          # start 3 units back\n\napp.run()                      # always last",
      patternNote: 'Pure setup, copy it. The dictionary is called {{view}}, not {{scene}}: {{scene}} is already a name inside Ursina.',
      check: 'Run {{python -m src.main}} from the project folder. A blue Earth wrapped in a thin shell of dots, with a red dot on it. Right-drag to turn, scroll to zoom.',
      mistakes: [
        ["**ModuleNotFoundError: No module named 'src'**", 'Run {{python -m src.main}} from the project folder, not {{python src/main.py}}.'],
        ['**The red station is hidden**', 'It is only 0.063 units above the surface. Scroll in, or turn the view: it is on the side facing the camera\'s pivot.'],
      ],
    },
    {
      task: 'Save your work to Git.',
      where: 'Git Bash, in the project folder. First time only: make an empty repository on GitHub called **dodge-the-debris** and connect it, as you did in Project 2.',
      pattern: 'git remote add origin <the URL GitHub shows you>   # first time only\ngit add .gitignore src/ tests/\ngit commit -m "Step 1: Earth, catalogue and station on screen"\ngit push -u origin main                          # later: just git push',
      check: '{{git status}} afterwards says **nothing to commit**. **.venv** must never be added: the **.gitignore** keeps it out.',
      mistakes: [['**error: src refspec main does not match any**', 'Your branch is called **master**. Use {{git push -u origin master}}, or rename it with {{git branch -M main}}.']],
    },
  ],
  // Step 2: write the checks for root-finding
  [
    {
      task: 'Paste the three tests from the guide into **tests/test_debris.py**.',
      where: '**tests/test_debris.py**, the whole file (it is empty from step 1).',
      check: 'The file starts with {{import numpy as np}} and has three functions whose names start with {{test_}}.',
    },
    {
      task: 'Run the tests and read the error. It is supposed to fail: the functions do not exist yet.',
      where: 'Git Bash, in the project folder.',
      pattern: 'python -m pytest -q tests/test_debris.py',
      check: '**1 error**. Because **src/roots.py** already exists but is empty, the line says **ImportError: cannot import name \'bisect\' from \'src.roots\'**. (The guide says ModuleNotFoundError: that is what you get if **roots.py** does not exist. Both mean "not written yet".)',
      mistakes: [['**no tests ran**, or **file or directory not found**', 'You are not in the project folder, or the file is not at **tests/test_debris.py**. {{ls tests}} should show it.']],
    },
    {
      task: 'Read the first test\'s {{lambda}} line and work out, on paper, f(0) and f(2) for f(x) = x² − 2. Is [0, 2] a bracket?',
      where: 'Paper, with {{test_bisection_finds_a_known_root}} open.',
      check: 'f(0) = **−2** and f(2) = **2**: opposite signs, so yes, a root is between them. It is √2 = **1.41421...**',
    },
    {
      task: 'Read the third test and say what {{bisect}} must do there. Work out f(0) and f(2) for f(x) = x² + 1.',
      where: '**test_bisection_refuses_a_bracket_with_no_sign_change**.',
      pattern: "try:\n    risky()            # if this raises ValueError ...\nexcept ValueError:\n    return             # ... we land here: the test passes\nraise AssertionError('should have refused')   # no error at all: the test fails",
      check: 'f(0) = **1**, f(2) = **5**: same sign, so no bracket. The test passes only if {{bisect}} **raises ValueError**. Returning a wrong number makes it fail.',
    },
    {
      task: 'On paper, do two steps of bisection on x² − 2 between 0 and 2. Write down both intervals.',
      where: 'Paper. Use the lesson\'s rule: check the middle, keep the half where the sign still changes.',
      check: 'First middle 1: f(1) = −1, so keep **[1, 2]**. Second middle 1.5: f(1.5) = 0.25, so keep **[1, 1.5]**. The width goes 2 → 1 → 0.5.',
      hints: ['Compare the sign of f at the middle with the sign of f at the **left** end. Same sign: the root is in the right half.'],
    },
    gitSave('Step 2: root-finding tests (failing for now)', 'git add tests/'),
  ],
  // Step 3: write bisection and Newton
  [
    {
      task: 'In **roots.py**, write the two function headers with the inputs the tests use, each just returning {{None}} for now.',
      where: '**src/roots.py**, the whole file for now.',
      pattern: 'def area(width, height):\n    return None      # placeholder: the test can import it now',
      patternNote: 'Your two are {{bisect(f, a, b, tol)}} and {{newton(f, df, x0, tol)}}.',
      check: '{{python -m pytest -q tests/test_debris.py}} now says **3 failed** instead of 1 error. Progress: the tests run and fail properly.',
    },
    {
      task: 'Make {{bisect}} refuse a bracket with no sign change.',
      where: 'First lines inside {{bisect}}, above {{return None}}.',
      pattern: "def safe_sqrt(x):\n    if x < 0:\n        raise ValueError('cannot take the square root of a negative number')\n    ...",
      patternNote: 'The lesson\'s test for "same sign": the product of the two values is positive.',
      check: 'Run the tests: **2 failed, 1 passed**. The refusal test passes.',
      hints: ["{{if f(a) * f(b) > 0:}} then {{raise ValueError('no sign change between a and b')}}"],
      mistakes: [['**Used >= 0**', 'Then a root sitting exactly on a or b is refused. Use {{> 0}}.']],
    },
    {
      task: 'Make {{bisect}} halve the bracket until it is narrower than {{tol}}, then return its middle.',
      where: 'Inside {{bisect}}, replacing {{return None}}.',
      pattern: 'x = 100.0\nsteps = 0\nwhile x > 1.0:\n    x = x / 2\n    steps += 1',
      patternNote: 'Same loop shape. Your condition is "the width {{b - a}} is still bigger than tol". Inside: find the middle {{m}}, then move either {{a}} or {{b}} to it.',
      check: 'Run the tests: **1 failed, 2 passed** (Newton still to come). From [0, 2] with tol = 1e-12 it takes **41** halvings, as in the lesson.',
      hints: [
        'If f(a) and f(m) have **opposite** signs, the root is in the left half: move b. Otherwise move a.',
        '{{while b - a > tol:}} then {{m = (a + b) / 2}}, {{if f(a) * f(m) <= 0: b = m}}, {{else: a = m}}. After the loop, {{return (a + b) / 2}}.',
      ],
      mistakes: [
        ["**TypeError: unsupported operand type(s) for -: 'NoneType' and 'float'**", 'Your {{bisect}} returns nothing. The {{return (a + b) / 2}} must be **after** the loop, not indented inside it.'],
        ['**The test runs forever**', 'The loop never narrows: check you assign {{a = m}} or {{b = m}}, not {{m = a}}.'],
      ],
    },
    {
      task: 'Write {{newton}}: repeat the lesson\'s step until the change is under {{tol}}, and return the root **and** the step count. After 50 steps, give up with an error.',
      where: 'Inside {{newton}}, replacing {{return None}}.',
      pattern: "for it in range(1, 51):\n    x_new = improve(x)\n    if abs(x_new - x) < tol:\n        return x_new, it\n    x = x_new\nraise RuntimeError('did not converge')",
      patternNote: 'This is the capped loop from the lesson. For you, {{improve(x)}} is the Newton step, and x starts at {{x0}}.',
      check: 'Run the tests: **3 passed**.',
      hints: ['The step from the lesson: next x = x − f(x) ÷ f′(x). Here f′ is the function {{df}}.', 'Start with {{x = x0}}, then use the pattern with {{x_new = x - f(x) / df(x)}}.'],
      mistakes: [['**TypeError: cannot unpack non-iterable float object**', 'The test does {{r, iters = newton(...)}}, so return two things: {{return x_new, it}}.'], ['**RuntimeError straight away**', 'The {{raise}} is indented inside the loop. It belongs after the loop, at the same level as {{for}}.']],
    },
    {
      task: 'Print how many steps Newton took from x0 = 1.',
      where: 'Git Bash, one line.',
      pattern: 'python -c "from src.roots import newton; print(newton(lambda x: x*x - 2, lambda x: 2*x, 1.0, 1e-12))"',
      check: 'It prints **(1.414213562373095, 6)**. The guess is right after 5 steps (the lesson\'s doubling digits); the 6th step only confirms the change is tiny. Bisection needed 41.',
    },
    {
      task: 'See Newton fail: start it at x0 = 0, then at x0 = 100.',
      where: 'Git Bash: the line from the last task, with 1.0 changed.',
      check: 'From 0: **ZeroDivisionError**, because f′(0) = 0 (the flat tangent from the lesson). From 100: it still works, but takes **11** steps, more than the test allows. A poor start costs Newton dearly.',
    },
    gitSave('Step 3: bisection and Newton, 3 tests pass'),
  ],
  // Step 4: measure the best step size for a derivative
  [
    {
      task: 'In **deriv.py**, write {{forward_diff(f, x, h)}} and {{central_diff(f, x, h)}}, the two formulas from the lesson.',
      where: '**src/deriv.py**, under {{import numpy as np}}.',
      check: '{{python -c "import math; from src.deriv import *; print(forward_diff(math.sin, 1.0, 0.1), central_diff(math.sin, 1.0, 0.1))"}} prints **0.4973637...** and **0.5394022...**, the lesson\'s 0.4974 and 0.5394.',
      hints: ['Each is one {{return}} line.', '{{return (f(x + h) - f(x)) / h}} and {{return (f(x + h) - f(x - h)) / (2 * h)}}'],
      mistakes: [['**Central gives about 1.08**', 'You divided by {{2 * h}} without brackets: {{/ 2 * h}} divides by 2, then **multiplies** by h. Write {{/ (2 * h)}}.']],
    },
    {
      task: 'Write {{step_size_study()}}: for h from 1e-1 down to 1e-16, the error of each formula against the exact cos(1). Return the h values and both error lists.',
      where: '**src/deriv.py**, under the two functions.',
      pattern: "hs = [10.0 ** -k for k in range(1, 17)]                # 1e-1 ... 1e-16\nsquares = [k * k for k in range(1, 4)]                  # [1, 4, 9]\ngaps = [abs(guess(k) - truth) for k in range(1, 4)]     # error = distance from the truth",
      patternNote: 'The first line is from the lesson, copy it. Make two lists like the third line, one per formula, with f = {{np.sin}}, x = 1.0 and truth {{np.cos(1.0)}}.',
      check: '{{len(hs)}} is **16**. The first errors are **0.0429** (forward) and **0.0009** (central), as in the lesson.',
      hints: ['{{fwd = [abs(forward_diff(np.sin, 1.0, h) - np.cos(1.0)) for h in hs]}}, and the same for {{cen}}. Then {{return hs, fwd, cen}}.'],
      mistakes: [['**Some errors are negative**', 'You forgot {{abs()}}. The log-log plot later cannot draw negative numbers.']],
    },
    {
      task: 'Make **deriv.py** print a table when you run it with {{python -m src.deriv}}.',
      where: 'The bottom of **src/deriv.py**, not indented.',
      pattern: "if __name__ == '__main__':      # True only when this file is run, not when imported\n    for name, price in zip(names, prices):\n        print(f'{name:10s} {price:10.2e}')   # .2e: 2 decimals in e-notation",
      patternNote: 'New: {{__name__}} is {{\'__main__\'}} only for the file you run. So tests can import your functions without the table printing. {{zip}} walks through several lists side by side.',
      check: '{{python -m src.deriv}} prints 16 rows. The last row, h = 1e-16, has a forward error of **5.40e-01**: 1 + 1e-16 rounds to exactly 1, so the estimate is 0 and the whole of cos(1) is lost.',
      hints: ['Inside the {{if}}: {{hs, fwd, cen = step_size_study()}}, then the loop.', "{{for h, a, b in zip(hs, fwd, cen):}} and {{print(f'{h:8.0e}  {a:10.2e}  {b:10.2e}')}}"],
    },
    {
      task: 'Find the best h for each formula: the h where its error is smallest.',
      where: 'Inside the {{if __name__ == \'__main__\':}} block, after the table.',
      pattern: "scores = [7.2, 3.1, 5.5]\ni = int(np.argmin(scores))     # 1: the position of the smallest\nprint(i, scores[i])",
      patternNote: 'Do it twice: once for {{fwd}}, once for {{cen}}. Print {{hs[i]}} and the error at that position.',
      check: 'Forward: best **h = 1e-08**, error **2.97e-09**. Central: best **h = 1e-05**, error **1.11e-11**. The guide\'s numbers.',
      mistakes: [['**It says the best is 1e-16**', 'You took {{np.argmin(hs)}}, the smallest h. You want the position of the smallest **error**.']],
    },
    {
      task: 'Plot both error curves on log-log axes and save the picture to **figures/stepsize.png**.',
      where: 'End of the {{if __name__ == \'__main__\':}} block. Add {{import matplotlib.pyplot as plt}} at the top of the file.',
      pattern: "plt.loglog(sizes, bus, 'o-', label='bus')\nplt.loglog(sizes, train, 's-', label='train')\nplt.xlabel('size'); plt.ylabel('cost'); plt.legend()\nplt.savefig('figures/travel.png')",
      check: 'Run {{python -m src.deriv}} again. **figures/stepsize.png** appears: two V shapes, the forward one bottoming out further right (at 1e-8), the central one lower and further left (at 1e-5).',
      mistakes: [['**FileNotFoundError: ... figures/stepsize.png**', 'The **figures** folder is missing, or you ran it from inside **src**. Make it with {{mkdir figures}} in the project folder.']],
    },
    {
      task: 'Compare with theory: compute √ε and the cube root of ε, and write all four best-h numbers in a comment at the top of **deriv.py**.',
      where: 'Git Bash for the numbers, then a comment in **src/deriv.py**.',
      pattern: 'python -c "import numpy as np; e = np.finfo(float).eps; print(e, e ** 0.5, e ** (1/3))"',
      check: 'It prints **2.22e-16**, **1.49e-08** and **6.06e-06**. Measured 1e-8 sits next to 1.49e-8; measured 1e-5 is the power of ten nearest 6.06e-6. Theory and measurement agree.',
    },
    gitSave('Step 4: step-size study, best h measured', 'git add src/ figures/'),
  ],
  // Step 5: write one object, the slow way
  [
    {
      task: 'Paste the guide\'s orbit tests at the bottom of **tests/test_debris.py**, and run them.',
      where: '**tests/test_debris.py**, under the three root tests. Keep the {{from src.orbit import ...}} line.',
      check: '**1 error**: **ImportError: cannot import name \'circular_speed\' from \'src.orbit\'**. Your three root tests do not run either until this import works.',
      mistakes: [['**My 3 passing tests disappeared**', 'One import error stops the whole file from loading. They come back once **orbit.py** has the names.']],
    },
    {
      task: 'Add {{MU}} and write {{circular_speed(r)}}, the lesson\'s √(μ ÷ r).',
      where: '**src/orbit.py**, under {{R_EARTH}}.',
      check: '{{python -c "from src.orbit import circular_speed; print(circular_speed(6.771e6))"}} prints **7672.598...**. One lap, 2πr ÷ v, is **5544.9 s = 92.4 min**.',
      hints: ['{{MU = 3.986004418e14}}', '{{return np.sqrt(MU / r)}}'],
    },
    {
      task: 'Write {{gravity(r)}}: the acceleration arrow at position r, pointing to the centre.',
      where: '**src/orbit.py**, under {{circular_speed}}.',
      check: '{{python -c "import numpy as np; from src.orbit import gravity; print(gravity(np.array([6.771e6, 0.0, 0.0])))"}} prints about **[-8.694 0. 0.]**: 8.69 m/s², pointing back to the centre (minus x).',
      hints: ['It is the last line of the lesson\'s "Gravity as an arrow" board.', '{{return -MU * r / np.linalg.norm(r) ** 3}}'],
      mistakes: [['**It prints +8.694**', 'The minus sign is missing. Gravity points **towards** the centre, opposite to r.'], ['**It prints about 1.3e-6**', 'You wrote {{** 2}}. The cube is right: one |r| turns r into a direction, the other two give μ ÷ r².']],
    },
    {
      task: 'Write a {{Debris}} class whose {{__init__}} stores a position and a velocity as float NumPy arrays.',
      where: '**src/orbit.py**, under {{gravity}}.',
      pattern: 'class Trolley:\n    def __init__(self, pos, vel):\n        self.pos = np.array(pos, dtype=float)   # a fresh copy, always decimals\n        self.vel = np.array(vel, dtype=float)',
      patternNote: 'Same shape for {{Debris}}. {{np.array(...)}} makes a **copy**, so moving the object never changes the array you passed in.',
      check: '{{python -c "from src.orbit import Debris; d = Debris([1, 2, 3], [0, 0, 0]); print(d.pos)"}} prints **[1. 2. 3.]** (with dots: floats).',
      mistakes: [['**TypeError: Debris() takes no arguments**', 'Misspelt {{__init__}}: two underscores on each side.']],
    },
    {
      task: 'Give {{Debris}} a method {{step(self, dt)}} that does one **leapfrog** step: half kick, drift, half kick.',
      where: 'Inside the class, under {{__init__}}, indented the same.',
      pattern: 'def step(self, dt):\n    self.v = self.v + 0.5 * dt * spring(self.x)   # half kick, old position\n    self.x = self.x + dt * self.v                 # drift with the new speed\n    self.v = self.v + 0.5 * dt * spring(self.x)   # half kick, NEW position',
      patternNote: 'A ball on a spring. Yours: {{pos}} and {{vel}} instead of x and v, {{gravity}} instead of spring.',
      check: 'Start at {{[6.771e6, 0, 0]}} with velocity {{[0, circular_speed(6.771e6), 0]}} and step once with dt = 1: {{d.pos}} is about **[6770995.65, 7672.60, 0]**. It went 7,672.6 m sideways and fell 4.35 m.',
      hints: ['Three lines, each starting {{self.}}.', '{{self.vel = self.vel + 0.5 * dt * gravity(self.pos)}}, then {{self.pos = self.pos + dt * self.vel}}, then the first line again.'],
      mistakes: [
        ['**TypeError: step() takes 1 positional argument but 2 were given**', 'The first input of a method is always {{self}}: {{def step(self, dt):}}.'],
        ['**One kick then one drift (no halves): the test fails with a drift of about 3,800 m**', 'That is not leapfrog. Split the kick in two halves, the second using the **new** position.'],
      ],
    },
    {
      task: 'Write {{propagate(r0, v0, t_end, dt)}}: make one {{Debris}}, step it until t_end, and return every position as an array.',
      where: '**src/orbit.py**, under the class (not inside it).',
      pattern: 'path = [ball.x]\nfor _ in range(int(round(t_end / dt))):\n    ball.step(dt)\n    path.append(ball.x)\nreturn np.array(path)',
      check: '{{propagate(r0, v0, t_end=5400.0, dt=1.0)}} with the circle from the last task has shape **(5401, 3)**: the start plus 5,400 steps.',
      hints: ['First line: {{d = Debris(r0, v0)}}. Then the pattern with {{d.pos}}.'],
      mistakes: [['**Every row of the path is the same**', 'Your step changes the array in place ({{+=}}), so the list holds the same array 5,401 times. Write {{self.pos = self.pos + ...}}, or append {{d.pos.copy()}}.']],
    },
    {
      task: 'Run the tests.',
      where: 'Git Bash.',
      pattern: 'python -m pytest -q tests/test_debris.py',
      check: '**5 passed**. With leapfrog the radius wanders by only about **4.35 m** in 5,400 s; the test allows 1,000 m.',
      mistakes: [['**assert 95271... < 1000.0**', 'That is plain Euler (move with the old speed): it drifts **95 km**. Use the three leapfrog lines.']],
    },
    gitSave('Step 5: Debris class with leapfrog, 5 tests pass'),
  ],
  // Step 6: now do twenty thousand at once
  [
    {
      task: 'Write {{gravity_all(pos)}}: gravity for every row of an (N, 3) array at once.',
      where: '**src/orbit.py**, under {{propagate}}.',
      pattern: 'lengths = np.linalg.norm(arrows, axis=1, keepdims=True)   # shape (N, 1): one length per row\nunit = arrows / lengths                                    # each row divided by its own length',
      patternNote: 'The lesson\'s {{axis=1, keepdims=True}}. Your formula is {{gravity}}\'s, with the row lengths in place of {{np.linalg.norm(r)}}.',
      check: '{{gravity_all(np.array([[6.771e6, 0, 0], [0, 7.171e6, 0]]))}} gives **[[-8.694, 0, 0], [0, -7.751, 0]]**: each object gets its own pull.',
      hints: ['{{r = np.linalg.norm(pos, axis=1, keepdims=True)}}', 'then {{return -MU * pos / r ** 3}}'],
      mistakes: [['**Both rows get the same, tiny number**', 'Without {{axis=1}} you took the length of the whole array, not of each row.']],
    },
    {
      task: 'Write {{step_all(pos, vel, dt)}}: the same three leapfrog lines, on whole arrays, returning the new {{pos, vel}}.',
      where: '**src/orbit.py**, under {{gravity_all}}.',
      pattern: 'def move_all(x, v, dt):\n    x = x + v * dt          # every row at once, no loop\n    return x, v',
      check: 'With a one-row array, {{step_all(np.array([[6.771e6, 0, 0]]), np.array([[0, circular_speed(6.771e6), 0]]), 1.0)}} gives the same **[6770995.65, 7672.60, 0]** as {{Debris.step}}.',
      hints: ['Same as {{step}}, without {{self.}}, and {{gravity_all}} instead of {{gravity}}. End with {{return pos, vel}}.'],
    },
    {
      task: 'Write {{step_loop(pos, vel, dt)}}: the slow version, one {{Debris}} per row, stepped one at a time, returned as arrays.',
      where: '**src/orbit.py**, under {{step_all}}.',
      pattern: 'carts = [Trolley(p, v) for p, v in zip(pos, vel)]   # one object per row\nfor c in carts:\n    c.step(dt)\nreturn np.array([c.pos for c in carts]), np.array([c.vel for c in carts])',
      patternNote: 'Only the class name changes. This is the reference the fast version must match.',
      check: 'Same one-row input as the last task: the same **[6770995.65, 7672.60, 0]**.',
    },
    {
      task: 'Write {{make_catalogue(n, seed=1)}}: positions exactly as in {{shell_positions}}, plus a circular-speed velocity at right angles to each position, in a random direction.',
      where: '**src/orbit.py**, under {{step_loop}}.',
      pattern: 'np.cross([1, 0, 0], [0, 1, 0])   # [0, 0, 1]: at right angles to both\nside = np.cross(d, w)              # works row by row on (N, 3) arrays too',
      patternNote: 'Copy the five position lines from {{shell_positions}} (heights first, then directions). Then draw a third random array {{w}}, cross it with the directions, make each row length 1 and stretch by {{circular_speed}}. A random sideways direction means a random **inclination**.',
      check: '{{pos, vel = make_catalogue(20000)}}: both have shape **(20000, 3)**, {{np.linalg.norm(vel[0])}} is **7672.6** (the station), and {{np.abs(np.sum(pos * vel, axis=1)).max()}} is under 0.001: every velocity is at right angles to its position.',
      hints: [
        'Keep {{r = R_EARTH + alt}} as a name: you need it for both the position and the speed.',
        "After the directions {{d}}: {{w = rng.normal(size=(n, 3))}}, {{side = np.cross(d, w)}}, {{side = side / np.linalg.norm(side, axis=1, keepdims=True)}}, then {{pos = d * r[:, None]}}, {{vel = side * circular_speed(r)[:, None]}}, {{return pos, vel}}.",
      ],
      mistakes: [['**My numbers in later steps do not match the cards**', 'The random numbers must be drawn in this order: heights, directions, then {{w}}. Any other order gives a different (equally valid) catalogue.']],
    },
    {
      task: 'Add a test that {{step_loop}} and {{step_all}} give the same positions to 1e-9 for 100 objects, and run it.',
      where: 'Bottom of **tests/test_debris.py**.',
      pattern: "def test_fast_add_matches_slow_add():\n    a = slow_add(data)\n    b = fast_add(data)\n    assert np.allclose(a, b, rtol=0, atol=1e-9)",
      patternNote: '{{rtol=0}} matters: by default {{np.allclose}} also allows a 0.001 % difference, which on 7 million metres is 70 m.',
      check: '**6 passed**.',
      hints: ["{{from src.orbit import make_catalogue, step_all, step_loop}}, then in the test: {{pos, vel = make_catalogue(100, seed=3)}}, {{loop_pos, _ = step_loop(pos, vel, 10.0)}}, {{fast_pos, _ = step_all(pos, vel, 10.0)}}, and the assert."],
    },
    {
      task: 'Write {{best_time(fn, repeats=5)}}, the lesson\'s stopwatch: run {{fn()}} a few times and return the fastest time.',
      where: '**src/orbit.py**, under {{make_catalogue}}. Add {{import time}} at the top of the file.',
      pattern: 'best = 1e9\nfor _ in range(repeats):\n    t0 = time.perf_counter()\n    fn()\n    best = min(best, time.perf_counter() - t0)\nreturn best',
      patternNote: 'This is the lesson\'s code as a function, copy it. You hand it a function with no inputs, usually a {{lambda}}: {{best_time(lambda: step_all(pos, vel, 1.0))}}.',
      check: '{{best_time(lambda: sum(range(1000000)))}} prints a small number of seconds, about the same each time you try.',
      mistakes: [['**It prints about 0.0000001**', 'You wrote {{best_time(step_all(pos, vel, 1.0))}}: that runs it once **before** timing and hands over the answer. Wrap it in {{lambda:}}.']],
    },
    {
      task: 'Make {{python -m src.orbit}} print the loop time, the array time and the speedup for N = 100, 1,000 and 20,000.',
      where: 'Bottom of **src/orbit.py**, inside {{if __name__ == \'__main__\':}}.',
      pattern: "for n in [10, 100]:\n    t_slow = best_time(lambda: slow(n), 3)\n    t_fast = best_time(lambda: fast(n))\n    print(f'N={n:6d}  slow {t_slow:.5f} s  fast {t_fast:.6f} s  speedup {t_slow / t_fast:.0f}')",
      check: 'Three lines; the speedup grows with N. On the machine these cards were checked on: about **71**, **147** and **173**. Yours will differ, but expect tens at N = 100 and more than 50 at 20,000.',
      hints: ['Inside the loop, first {{pos, vel = make_catalogue(n)}}, then time {{step_loop(pos, vel, 1.0)}} and {{step_all(pos, vel, 1.0)}}.'],
      mistakes: [['**A speedup below 1**', 'You swapped the two times. Speedup = slow time ÷ fast time.']],
    },
    gitSave('Step 6: whole catalogue as arrays, speedup measured'),
  ],
  // Step 7: find close pairs three ways
  [
    {
      task: 'Paste the guide\'s screening tests at the bottom of **tests/test_debris.py** and run them.',
      where: '**tests/test_debris.py**, under the others.',
      check: '**1 error**: **ImportError: cannot import name \'brute_force_pairs\' from \'src.screen\'**.',
    },
    {
      task: 'Write {{brute_force_pairs(points, radius)}}: for each object, measure its distance to every object **after** it, and add each close pair {{(i, j)}} to a set.',
      where: '**src/screen.py**, under {{import numpy as np}}.',
      pattern: "taller = set()\nfor i in range(len(h) - 1):\n    gaps = h[i + 1:] - h[i]                 # everyone after person i, at once\n    for k in np.nonzero(gaps > 0.1)[0]:     # positions where it is true\n        taller.add((i, i + 1 + int(k)))     # k counts from i + 1",
      patternNote: 'Same loop. Your gap is a 3D distance: {{np.linalg.norm(points[i + 1:] - points[i], axis=1)}}, and the condition is {{<= radius}}.',
      check: '{{pts = np.random.default_rng(7).normal(0.0, 1.0e6, (2000, 3))}}, then {{len(brute_force_pairs(pts, 5e4))}} is **25**.',
      hints: ['Start with {{pairs = set()}} and end with {{return pairs}}. {{i + 1 + k}} turns "the k-th one after i" back into an index.'],
      mistakes: [['**It takes several seconds**', 'You loop over j as well. That also works (2,000 points take about 3 s), but the inner NumPy line makes it about 60 times faster.']],
    },
    {
      task: 'Write {{kdtree_pairs(points, radius)}} with SciPy\'s k-d tree.',
      where: '**src/screen.py**. Put {{from scipy.spatial import cKDTree}} at the top.',
      pattern: 'close = cKDTree(pts).query_pairs(r=0.05)   # a set of (i, j) with i < j',
      patternNote: 'From the lesson. Yours is one {{return}} line.',
      check: 'Same points: **25** pairs, and {{brute_force_pairs(pts, 5e4) == kdtree_pairs(pts, 5e4)}} is **True**.',
      mistakes: [['**25 pairs each, but == says False**', 'Brute force must store the smaller index first, like the tree. With {{j}} counted from {{i + 1}} it always is: check you add {{(i, j)}}, not {{(j, i)}}.']],
    },
    {
      task: 'Start {{grid_pairs(points, radius)}}: put each object\'s index in a dictionary, under the key of its box.',
      where: '**src/screen.py**. Put {{import math}} at the top.',
      pattern: "groups = {}\nfor i, word in enumerate(words):\n    key = word[0]                            # which box this word goes in\n    groups.setdefault(key, []).append(i)     # new list the first time, then add",
      patternNote: 'Your key is the lesson\'s tuple of box numbers: {{math.floor(p[0] / radius)}} and the same for y and z.',
      check: 'Add {{print(len(cells))}} for one run: the 2,000 test points fill **1995** boxes, most with one object. Then remove the print.',
      hints: ["Start with an empty dictionary, {{cells = dict()}}, then {{for i, p in enumerate(points):}}", "{{key = (math.floor(p[0] / radius), math.floor(p[1] / radius), math.floor(p[2] / radius))}} and {{cells.setdefault(key, []).append(i)}}"],
      mistakes: [['**Used int() instead of math.floor**', 'Here it still finds every pair, but box 0 becomes twice as wide (−R to +R) as the others. Use {{math.floor}}, as the lesson says.']],
    },
    {
      task: 'Finish {{grid_pairs}}: for each box, look in it and its 26 neighbours, and add every close pair with {{i < j}}.',
      where: 'Inside {{grid_pairs}}, under the dictionary loop.',
      pattern: "for (bx, by), members in boxes.items():\n    for dx in (-1, 0, 1):\n        for dy in (-1, 0, 1):\n            nearby = boxes.get((bx + dx, by + dy), [])   # [] if that box is empty\n            for i in members:\n                for j in nearby:\n                    if i < j and close(i, j):\n                        pairs.add((i, j))",
      patternNote: 'This is 2D, 9 boxes. Yours is 3D: a third loop over {{dz}}, and {{close}} is {{np.linalg.norm(points[i] - points[j]) <= radius}}.',
      check: '**25** pairs, the same set as brute force.',
      hints: ['Unpack the key as {{(cx, cy, cz)}}. The {{i < j}} stops each pair being added twice and an object being paired with itself.'],
      mistakes: [
        ['**5 pairs instead of 25**', 'You only compared objects in the **same** box.'],
        ['**14 pairs instead of 25**', 'You checked the 6 face neighbours but not the diagonals. All 27 boxes: three nested loops over (−1, 0, 1).'],
        ['**2050 pairs**', 'No {{i < j}}: every pair is stored both ways round, plus 2,000 objects paired with themselves.'],
      ],
    },
    {
      task: 'Run all the tests.',
      where: 'Git Bash.',
      pattern: 'python -m pytest -q tests/test_debris.py',
      check: '**8 passed**: 3 roots, 2 orbit, your step-6 test, and these 2. (The guide says 7 because it does not count your step-6 test.)',
    },
    gitSave('Step 7: three pair finders that agree, 8 tests pass'),
  ],
  // Step 8: time all three and make the table
  [
    {
      task: 'Set up the study: a warning radius of 50 km, the four catalogue sizes, and a dictionary of empty time lists.',
      where: '**src/screen.py**: the two names at the top, a new function {{timing_study()}} at the bottom. Import {{make_catalogue}} and {{best_time}} from **src.orbit**.',
      pattern: "RADIUS = 50e3\nSIZES = [1000, 5000, 20000, 50000]\n\ndef timing_study():\n    times = {'brute': [], 'grid': [], 'tree': []}",
      patternNote: 'Pure setup: copy it. The study uses your real catalogue, not the test\'s random cloud.',
      check: 'Nothing to run yet.',
    },
    {
      task: 'Loop over the sizes: make the catalogue, time the three methods, and add each time to its list. Skip brute force above 20,000.',
      where: 'Inside {{timing_study()}}.',
      pattern: "for n in SIZES:\n    pos, _ = make_catalogue(n)\n    times['tree'].append(best_time(lambda: kdtree_pairs(pos, RADIUS)))\n    if n <= 20000:\n        ...",
      patternNote: 'Do the grid with {{best_time(..., 1)}}: one run is enough for slow ones. Also print {{len(kdtree_pairs(pos, RADIUS))}} for each n.',
      check: 'Call it from {{if __name__ == \'__main__\':}} and run {{python -m src.screen}}. The pair counts are **1**, **6**, **129** and **795**. Brute force at 20,000 takes a few seconds (**4.3 s** on the checking machine).',
      mistakes: [['**It seems stuck at 50,000**', 'Brute force at 50,000 is about 6 times slower than at 20,000. That is why you skip it there: say so in the README.']],
    },
    {
      task: 'Fit the slope of each method on log-log axes, as in the lesson, and print it.',
      where: 'Inside {{timing_study()}}, after the loop.',
      pattern: "for name, t in times.items():\n    N = SIZES[:len(t)]          # brute force has fewer times\n    slope, _ = np.polyfit(np.log10(N), np.log10(t), 1)\n    print(name, round(slope, 2))",
      patternNote: 'This is nearly all of it: copy it.',
      check: 'Brute force near **2**, grid and tree near **1**. On the checking machine: **1.86**, **1.04** and **1.07**.',
      mistakes: [['**ValueError: expected x and y to have same length**', 'Brute force has only 3 times. {{SIZES[:len(t)]}} keeps the first 3 sizes to match.'], ['**Brute force slope near 1**', 'At small N the fixed cost of each NumPy call hides the N². The guide\'s hint: push N higher.']],
    },
    {
      task: 'Plot all three on log-log axes and save **figures/timing.png**.',
      where: 'Inside the same loop over {{times.items()}}, and {{plt.legend()}} and {{plt.savefig(...)}} after it. Import pyplot at the top.',
      pattern: "plt.loglog(N, t, 'o-', label=name)",
      check: 'Three straight-ish lines; brute force is steepest and highest.',
    },
    {
      task: 'Make **README.md** with the timing table and the slopes.',
      where: 'A new file **README.md** in the project folder (not in **src**).',
      pattern: '# Dodge the Debris\n\n| N | brute force (s) | grid (s) | tree (s) |\n|---|---|---|---|\n| 1,000 | 0.016 | 0.0051 | 0.0004 |\n\nFitted slopes: brute force 1.86, grid 1.04, tree 1.07.',
      patternNote: 'The numbers shown are from the checking machine: put **yours** in, one row per N. Write "not run (too slow)" for brute force at 50,000.',
      check: 'On GitHub after the push, the table shows as a grid.',
    },
    gitSave('Step 8: timing study, table and slopes', 'git add src/ figures/ README.md'),
  ],
  // Step 9: find the exact moment of closest approach
  [
    {
      task: 'On paper, the hand case from the lesson: orbits at 6,771 km and 6,791 km in the same plane, the outer one starting 0.01 rad ahead. When does the inner one catch up?',
      where: 'Paper or Python. Each turns at v ÷ r radians per second.',
      check: 'Inner: 7,672.6 ÷ 6,771,000. Outer: 7,661.3 ÷ 6,791,000. The gap closes at their difference, so t = 0.01 ÷ (difference) = **1999.1 s**. Miss distance **20,000 m**, relative speed **11.31 m/s**.',
    },
    {
      task: 'Write {{circular_position(r0, v0, t)}}: where an object on a circular orbit is at time t.',
      where: '**src/approach.py**, under {{import numpy as np}}.',
      pattern: "angle = spin_rate * t\nseat = np.cos(angle) * start + np.sin(angle) * ahead   # a merry-go-round seat",
      patternNote: 'An object on a circle is a seat on a merry-go-round. Its {{start}} is {{r0}}. {{ahead}} (a quarter turn on) is {{v0}} stretched to the length r: {{(r / v) * v0}}. The spin rate is v ÷ r. To work for one time **or** an array of times, write the angle as {{(v / r) * np.asarray(t, dtype=float)[..., None]}}: the {{[..., None]}} adds a last axis of length 1, so each time gets its own row.',
      check: 'With the inner circle ({{r0 = [6.771e6, 0, 0]}}, {{v0 = [0, circular_speed(6.771e6), 0]}}), a quarter lap, t = **1386.2 s**, gives about **[0, 6771000, 0]**. And after 5,400 s it is **18.4 m** from {{propagate(...)[-1]}}: the exact answer and your leapfrog agree.',
      hints: ['{{r = np.linalg.norm(r0)}} and {{v = np.linalg.norm(v0)}} first.', 'Then the angle line from the note, and {{return np.cos(angle) * r0 + np.sin(angle) * (r / v) * v0}}.'],
      mistakes: [['**ValueError: operands could not be broadcast ... (10,) (3,)**', 'You gave it an array of times without the {{[..., None]}}.']],
    },
    {
      task: 'Write {{separation(r1, v1, r2, v2, t)}} (B minus A) and {{sq_dist(...)}}, the squared distance.',
      where: '**src/approach.py**, under {{circular_position}}.',
      pattern: 'd = b - a\nsq = np.sum(d * d, axis=-1)     # x² + y² + z², no square root; axis=-1: the last axis',
      check: 'For the hand case at t = 0, {{np.sqrt(sq_dist(...))}} is **70697.6 m**: they start 70.7 km apart.',
      hints: ['{{return circular_position(r2, v2, t) - circular_position(r1, v1, t)}}, then {{d = separation(r1, v1, r2, v2, t)}} and the pattern\'s last line.'],
    },
    {
      task: 'Write {{rate(r1, v1, r2, v2, t)}}: the lesson\'s g(t), the central difference of {{sq_dist}}, with a step {{H = 0.01}} s.',
      where: '**src/approach.py**: {{H = 0.01}} at the top, the function under {{sq_dist}}.',
      check: 'Hand case at t = 0: about **−4600091**. Negative: they are closing in.',
      hints: ['Your {{central_diff}} from step 4, with {{sq_dist}} as the function of time.', '{{return (sq_dist(r1, v1, r2, v2, t + H) - sq_dist(r1, v1, r2, v2, t - H)) / (2 * H)}}'],
    },
    {
      task: 'Write {{closest_approaches(r1, v1, r2, v2, t_end, step=60.0)}}: sample g every 60 s, and at each sign change from − to +, bisect, polish with Newton, and record (miss, time, relative speed).',
      where: '**src/approach.py**, under {{rate}}. Import {{bisect, newton}} from **src.roots**.',
      pattern: "xs = np.arange(0.0, 10.0 + 1.0, 1.0)        # 0, 1, ..., 10\nys = curve(xs)                                # all at once\nfor k in range(len(xs) - 1):\n    if ys[k] < 0 and ys[k + 1] >= 0:\n        print('crosses zero between', xs[k], 'and', xs[k + 1])",
      patternNote: 'Then, for each bracket: {{g = lambda t: rate(r1, v1, r2, v2, t)}}, {{dg = lambda t: (g(t + H) - g(t - H)) / (2 * H)}}, bisect to tol = 1.0 s, Newton to tol = 1e-3 s. Relative speed: the length of {{(separation(t + H) - separation(t - H)) / (2 * H)}}.',
      check: 'Hand case with t_end = 4000: a list with one tuple, about **(20000.0, 1999.14, 11.31)**: the paper answers.',
      hints: ['{{t_b = bisect(g, ts[k], ts[k + 1], tol=1.0)}} then {{t_c, _ = newton(g, dg, t_b, tol=1e-3)}}.', 'Append {{(float(miss), float(t_c), float(np.linalg.norm(rel_v)))}} to a list {{found}}, and {{return found}} after the loop.'],
      mistakes: [['**RuntimeError: did not converge**', 'Newton\'s tol is too tight. Days into the future, t is about 600,000 and the rounding noise in g makes Newton jiggle by 1e-6 s. 1e-3 s is plenty.'], ['**An empty list**', 'Your sign test is the wrong way round. Closest approach is where g goes from **negative** to **positive**.']],
    },
    {
      task: 'Add two tests: the exact position agrees with leapfrog, and the hand case is found to within 1 m. Run them.',
      where: 'Bottom of **tests/test_debris.py**.',
      pattern: 'def test_the_answer_matches_paper():\n    got = compute()\n    assert abs(got - 20000.0) < 1.0',
      check: '**10 passed**.',
      hints: [
        'Test 1: {{circular_position(r0, v0, 5400.0)}} against {{propagate(r0, v0, t_end=5400.0, dt=1.0)[-1]}}: their distance under 100 m.',
        "Test 2: build {{r1, v1}} at 6.771e6 on the x axis, {{r2 = rb * np.array([np.cos(th), np.sin(th), 0.0])}}, {{v2 = vb * np.array([-np.sin(th), np.cos(th), 0.0])}} with {{th = 0.01}}. Then {{miss, t, rel_speed = closest_approaches(r1, v1, r2, v2, 4000.0)[0]}} and {{assert abs(miss - 20000.0) < 1.0}}, and that t is within 1 s of {{th / (va / ra - vb / rb)}}.",
      ],
    },
    gitSave('Step 9: closest approach, hand case to within 1 m, 10 tests pass'),
  ],
  // Step 10: report a warning, with the energy
  [
    {
      task: 'Put the warning numbers at the top of **screen.py**: one week in seconds, a 5 km warning distance, the 1 cm bolt\'s mass, and joules per gram of TNT.',
      where: '**src/screen.py**, under {{RADIUS}} and {{SIZES}}.',
      pattern: 'WEEK = 7 * 24 * 3600                          # seconds\nWARN_DIST = 5e3                               # metres\nBOLT_KG = 7.8 * (4 / 3) * np.pi * 0.5 ** 3 / 1000   # 1 cm steel ball\nTNT_J_PER_G = 4184',
      patternNote: 'Pure setup, from the lesson. The catalogue has no masses, so every object is treated as a 1 cm bolt: say so in the README.',
      check: '{{BOLT_KG * 1000}} is **4.08** g; {{0.5 * BOLT_KG * 10e3 ** 2}} is **204203.5 J**, which ÷ 4184 is **48.8 g** of TNT. The guide\'s anchor.',
    },
    {
      task: 'Start {{warning_table()}}: make the 20,000-object catalogue and pick the **candidates**, the objects whose orbit radius is within 5 km of the station\'s.',
      where: '**src/screen.py**, a new function. Import {{closest_approaches}} from **src.approach**.',
      pattern: 'nearby = [i for i in range(1, len(h)) if abs(h[i] - h[0]) < 5.0]   # skip 0 itself',
      patternNote: 'Every orbit here is a circle, so its radius never changes. Two objects whose radii differ by more than 5 km can **never** come within 5 km. This cheap filter is how real screening starts.',
      check: '{{pos, vel = make_catalogue(20000)}}, {{r = np.linalg.norm(pos, axis=1)}}: **174** candidates.',
      mistakes: [['**175 candidates**', 'You included the station itself (index 0). Start the range at 1.']],
    },
    {
      task: 'For each candidate, find every closest approach in the next week, and keep the ones under 5 km as rows.',
      where: 'Inside {{warning_table()}}, after the candidates.',
      check: 'It takes about 20 s. **10** warnings.',
      hints: ['{{for i in cand:}} then {{for miss, t, vrel in closest_approaches(pos[0], vel[0], pos[i], vel[i], WEEK):}}', '{{if miss < WARN_DIST: rows.append((miss, t, vrel, i))}}'],
    },
    {
      task: 'Sort the rows closest first, and print a table: object, miss distance (km), time (hours), relative speed (km/s), energy (kJ) and grams of TNT.',
      where: 'End of {{warning_table()}}. Call it from {{if __name__ == \'__main__\':}}; comment out {{timing_study()}} while you work.',
      pattern: "rows.sort()                                   # tuples sort by their first item\nfor dist, t, name in rows:\n    print(f'{name:>8s} {dist / 1e3:8.3f} km  {t / 3600:6.2f} h')",
      check: 'Top row: object **5560**, **1.211 km**, at **5.14 h**, **13.83 km/s**, **390.7 kJ**, **93.4 g** of TNT. Object 5560 appears **5** times: it sits about 1 km below the station and meets it every half orbit.',
      hints: ['Energy: {{e = 0.5 * BOLT_KG * vrel ** 2}}, then {{e / 1e3}} kJ and {{e / TNT_J_PER_G}} g.'],
      mistakes: [['**TNT about 0.09 g**', 'You used km/s in the energy. The formula needs metres per second: use {{vrel}} as it is, and divide only for printing.']],
    },
    {
      task: 'Add the 1 cm bolt anchor and your warning table to the README.',
      where: '**README.md**, a new section **Warnings**.',
      check: 'The section says: a 1 cm steel bolt is 4.08 g; at 10 km/s it carries 204 kJ, about 49 g of TNT. Then your 10 rows.',
    },
    gitSave('Step 10: seven-day warning table with energies', 'git add src/ README.md'),
  ],
  // Step 11: build the 3D viewer
  [
    {
      task: 'In **main.py**, build the viewer from {{make_catalogue(2000)}} instead of {{shell_positions}}, and keep the positions and velocities on the dots entity.',
      where: '**src/main.py**, where you made {{positions}}.',
      pattern: "cart = Entity()\ncart.pos, cart.vel = start_pos, start_vel   # two attributes in one line",
      patternNote: 'The attributes from Project 1, on {{view[\'dots\']}}. Name it {{dots}} for short.',
      check: 'Run {{python -m src.main}}: the **same** picture as step 1, because {{make_catalogue}} draws its positions exactly as {{shell_positions}} did.',
      hints: ["{{pos, vel = make_catalogue(2000)}}, {{view = build_viewer(pos)}}, {{dots = view['dots']}}, {{dots.pos, dots.vel = pos, vel}}"],
    },
    {
      task: 'Write {{update()}}: advance the catalogue 60 simulated seconds with {{step_all}}, then give the mesh its new positions.',
      where: '**src/main.py**, above {{app.run()}}. It must be in **main.py**: Ursina only calls the {{update()}} of the file you run. Put {{SIM_DT = 60.0}} above it.',
      pattern: 'def update():\n    pts[:, 0] += 0.01\n    dots.model.vertices = pts.tolist()\n    dots.model.generate()',
      patternNote: 'The lesson\'s example. Yours steps {{dots.pos, dots.vel}} with {{step_all}}, and divides by {{R_EARTH}} before {{.tolist()}}.',
      check: 'The shell swirls. At 30 frames a second, one lap of a 400 km orbit takes **3.08 s** on screen (5,545 ÷ 1,800); at 60 frames a second, about 1.5 s.',
      hints: ["{{dots.pos, dots.vel = step_all(dots.pos, dots.vel, SIM_DT)}}", "{{dots.model.vertices = (dots.pos / R_EARTH).tolist()}} and {{dots.model.generate()}}"],
      mistakes: [['**Nothing moves**', 'You changed the numbers but did not call {{generate()}}, or {{update}} is in **viewer.py** where Ursina never calls it.']],
    },
    {
      task: 'Make the red station follow object 0.',
      where: 'Inside {{update()}}, after the step.',
      check: 'The red dot rides along with the shell.',
      hints: ["{{view['station'].position = tuple(dots.pos[0] / R_EARTH)}}"],
    },
    {
      task: 'Flash a red marker at every pair closer than 20 km: a small sphere at the pair\'s midpoint, with half a second to live, added to a list.',
      where: '**src/main.py**: {{FLASH_DIST = 20e3}} and {{markers = []}} above {{update()}}; the loop inside it. Import {{kdtree_pairs}} from **src.screen**.',
      pattern: "for i, j in close_pairs:\n    spark = Entity(model='sphere', color=color.yellow, scale=0.03, position=tuple(mid))\n    spark.life = 0.5\n    sparks.append(spark)",
      patternNote: 'Your pairs come from {{kdtree_pairs(dots.pos, FLASH_DIST)}}. The midpoint is {{(dots.pos[i] + dots.pos[j]) / 2 / R_EARTH}}.',
      check: 'Red flashes appear here and there: on average one new pair every **11** frames (8 in the first 100 frames of this catalogue).',
      mistakes: [['**Flashes in the middle of the Earth**', 'You forgot to divide the midpoint by {{R_EARTH}}.']],
    },
    {
      task: 'Fade the flashes: each frame take {{time.dt}} off every marker\'s life, and destroy the ones that reach zero.',
      where: 'Inside {{update()}}, after the flash loop.',
      pattern: 'for s in sparks[:]:          # [:] loops over a copy\n    s.life -= time.dt\n    if s.life <= 0:\n        destroy(s)\n        sparks.remove(s)',
      patternNote: 'The {{[:]}} matters: removing from a list while looping over it skips the next item.',
      check: 'Flashes vanish after half a second instead of piling up.',
      mistakes: [['**Some flashes never disappear**', 'You looped over {{markers}} itself while removing. Loop over {{markers[:]}}.']],
    },
    {
      task: 'Show a counter of the warnings on screen right now.',
      where: '**src/main.py**: make the text above {{update()}}, change it at the end of {{update()}}.',
      pattern: "label = Text(text='score: 0', position=(-0.85, 0.45))\n# later, every frame:\nlabel.text = f'score: {points}'",
      check: 'Top left shows **warnings: 0**, flicking up to 1, 2 or 3 as flashes come and go.',
      hints: ["{{counter.text = f'warnings: {len(markers)}'}}"],
    },
    gitSave('Step 11: animated viewer with flashing warnings', 'git add src/'),
  ],
  // Step 12: write it up
  [
    {
      task: 'Give the README its sections: Question, Method, Verification, Results, Warnings, Limits.',
      where: '**README.md**. Move the timing table under Results and the warning table under Warnings.',
      pattern: '## Question\n\nCan a laptop screen 20,000 objects for close approaches, and how fast?\n\n## Method\n\n...',
      check: 'On GitHub, each heading shows in bold and large.',
    },
    {
      task: 'Under Verification, write the step-size study with its picture: the measured best h for each formula next to theory.',
      where: '**README.md**, **Verification**.',
      pattern: '![Error against step size](figures/stepsize.png)',
      check: 'It says: forward best at h = 1e-8 (error 2.97e-9), theory √ε = 1.49e-8; central best at h = 1e-5 (error 1.11e-11), theory 6.06e-6. The picture shows on GitHub.',
      mistakes: [['**A broken image on GitHub**', 'The picture is not committed, or the path is wrong. It is relative to the README: {{figures/stepsize.png}}.']],
    },
    {
      task: 'Also under Verification: the root tests, the leapfrog orbit (4 m drift, against 95 km for Euler), the hand-computed closest approach, and that all three pair finders return **exactly** the same pairs.',
      where: '**README.md**, **Verification**, one short sentence each.',
      check: 'Four sentences, each naming the test that proves it. **10 passed** is the last line of that section.',
    },
    {
      task: 'Under Results, state the central claim: the speedup, backed by the equality test, in the same paragraph.',
      where: '**README.md**, **Results**, above the timing table.',
      check: 'One sentence with **your** numbers: the speedup at 20,000 = brute time ÷ grid time (on the checking machine 4.25 ÷ 0.115 = **37**; the tree, 4.25 ÷ 0.0105 = **405**), then "all three return the same pairs".',
    },
    {
      task: 'Write the Limits in plain words.',
      where: '**README.md**, **Limits**.',
      check: 'At least: circular orbits only; no J2 (Earth\'s bulge); no air drag; a **generated** catalogue, not real tracking data; every object treated as a 1 cm bolt for the energy; warnings only for the station.',
      hints: ['The guide\'s hint: say plainly that the catalogue is synthetic, so nobody reads it as real.'],
    },
    {
      task: 'Add a screenshot of the viewer.',
      where: 'Run {{python -m src.main}}, take a screenshot (Windows: Win + Shift + S), save it as **figures/viewer.png**, and link it in the README like the other picture.',
      check: 'The README on GitHub shows the Earth, the shell and a red flash.',
    },
    gitSave('Step 12: README write-up', 'git add README.md figures/'),
  ],
];
