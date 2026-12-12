/**
 * Build tasks for project n2p1 (Find the Submarine): TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Numbers come from a Python reference run (numpy 2.5) and are checked in tests/tasks_n2p1.test.ts.
 *
 * Names used across the steps (keep them the same everywhere):
 *   src/scene.py     FLOOR_Z, HYDROPHONES, SUB_START, SUB_END, SUB_MID, build_scene()  (returns p, phones)
 *   src/linalg.py    gauss_solve, lu_decompose, lu_solve
 *   src/sonar.py     arrival_times, locate (above=False), unit_vectors, layout_condition
 *   src/geometry.py  SPREAD, LINE, TARGET, blend, design_matrix
 *   src/noise.py     SIGMA, SHAPES, rms_error, locate_lsq, locate_tikhonov
 *   src/svd.py       (a script: python -m src.svd)
 *   src/track.py     DURATION, true_track, sound_speed, bent_times, run_track
 *   src/main.py      the 3D view: tick, DT
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const gitSave = (msg: string, add = 'git add src/ tests/'): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'Git Bash, in the project folder.',
  pattern: `${add}\ngit commit -m "${msg}"\ngit push`,
  check: '{{git status}} afterwards says **nothing to commit**. **.venv** must never be added.',
});

export const TASKS: BuildTask[][] = [
  // Step 1: put the ocean on screen
  [
    {
      task: 'Make a new project folder with its own virtual environment, install the five libraries, and start a Git repository.',
      where: 'Git Bash, in the folder where you keep your projects (next to your earlier project folders, not inside one).',
      pattern: 'mkdir find-the-submarine\ncd find-the-submarine\npython -m venv .venv\nsource .venv/Scripts/activate\npip install numpy scipy pytest matplotlib pyvista\ngit init\necho ".venv/" > .gitignore\necho "__pycache__/" >> .gitignore',
      patternNote: 'Pure setup, the same as your earlier projects: copy it. PyVista replaces Ursina in this project.',
      check: '{{python -c "import pyvista, scipy, numpy"}} prints nothing and no error.',
      mistakes: [['**ModuleNotFoundError: No module named \'pyvista\'**', 'The virtual environment is not switched on. Run the {{source .venv/Scripts/activate}} line again: the prompt shows **(.venv)** when it is on.']],
    },
    {
      task: 'Make the files from the guide\'s list: a **src** folder with nine files, a **tests** folder with one, and an empty **figures** folder.',
      where: 'Git Bash, in the project folder.',
      pattern: 'mkdir src tests figures\ntouch src/__init__.py src/scene.py src/linalg.py src/sonar.py src/svd.py src/geometry.py src/noise.py src/track.py src/main.py\ntouch tests/test_sub.py',
      patternNote: 'Pure setup. The files stay empty until their step.',
      check: '{{ls src}} lists **__init__.py  geometry.py  linalg.py  main.py  noise.py  scene.py  sonar.py  svd.py  track.py**.',
    },
    {
      task: 'At the top of **scene.py**, write what the units are, then store the sea floor depth and the four hydrophone positions as named numbers.',
      where: '**src/scene.py**, the top of the file, outside any function.',
      pattern: "# UNITS: metres. z is up; the sea surface is z = 0.\nimport numpy as np\nimport pyvista as pv\n\nTABLE_TOP = 0.75\nCUPS = np.array([[0.1, 0.2, TABLE_TOP], [0.5, 0.2, TABLE_TOP]])   # one row per cup: x, y, z",
      patternNote: 'The first three lines are setup: copy them. Then the same idea as the cups: {{FLOOR_Z = -3000.0}}, and an array {{HYDROPHONES}} with one row per hydrophone. Put them at x, y = (−3000, −3000), (3000, −3000), (0, 3000) and (0, 0), all at depth {{FLOOR_Z}}.',
      check: '{{python -c "from src.scene import HYDROPHONES; print(HYDROPHONES.shape, HYDROPHONES[3])"}} prints **(4, 3) [    0.     0. -3000.]**.',
      hints: ['Use decimals ({{3000.0}}), so the array holds floats from the start.', '{{HYDROPHONES = np.array([[-3000.0, -3000.0, FLOOR_Z], [3000.0, -3000.0, FLOOR_Z], [0.0, 3000.0, FLOOR_Z], [0.0, 0.0, FLOOR_Z]])}}'],
      mistakes: [['**The hydrophones end up floating above the sea**', 'z is up, so the floor is **negative**: {{FLOOR_Z = -3000.0}}, not 3000.']],
    },
    {
      task: 'Add three more named points for the submarine: where its path starts, where it ends, and the middle of the path, where you will draw it.',
      where: '**src/scene.py**, under {{HYDROPHONES}}.',
      pattern: 'A = np.array([0.0, 0.0, 1.0])\nB = np.array([4.0, 2.0, 1.0])\nMIDDLE = (A + B) / 2     # works on whole arrays: [2. 1. 1.]',
      patternNote: 'Your path runs from {{SUB_START}} = (−5000, −2000, −1000) to {{SUB_END}} = (5000, 2000, −1000): 1 km down, 2 km above the floor. Call the middle {{SUB_MID}}.',
      check: '{{python -c "from src.scene import SUB_MID; print(SUB_MID)"}} prints **[    0.     0. -1000.]**: right above the centre hydrophone, 2,000 m over it.',
    },
    {
      task: 'Write {{build_scene()}}: a PyVista window with a see-through sea surface at z = 0 and a sea floor at {{FLOOR_Z}}. Return the window.',
      where: '**src/scene.py**, under the named points.',
      pattern: "def build_room():\n    p = pv.Plotter()\n    p.add_mesh(pv.Plane(center=(0, 0, 3), i_size=10, j_size=8), color='white', opacity=0.3)   # ceiling\n    p.add_mesh(pv.Plane(center=(0, 0, 0), i_size=10, j_size=8), color='brown')                # floor\n    return p",
      patternNote: 'The lesson\'s Plotter and Plane, for a room. Yours: both sheets 12,000 m wide, so the 10 km path fits. {{opacity=0.3}} makes the surface see-through.',
      check: 'Nothing to see until **main.py** opens the window (task 7).',
      hints: ["{{pv.Plane(center=(0, 0, 0), i_size=12000, j_size=12000)}} for the surface (light blue, opacity 0.3), and the same with {{center=(0, 0, FLOOR_Z)}} for the floor."],
    },
    {
      task: 'Add the hydrophones as gold spheres and **keep the list of what {{add_mesh}} gives back**. Add the submarine at {{SUB_MID}} and a white line for its path. Return the window **and** the list.',
      where: 'Inside {{build_scene()}}, before the {{return}}.',
      pattern: "lamps = [p.add_mesh(pv.Sphere(radius=0.2, center=c), color='yellow') for c in CUPS]   # one actor per cup\np.add_mesh(pv.Line(A, B), color='white', line_width=3)\nreturn p, lamps",
      patternNote: '{{add_mesh}} returns an **actor**: a handle on that shape on screen. Step 4 uses the hydrophone actors to light them up. Make the hydrophones radius 100 and the submarine radius 150 (purple), or you will not see them.',
      check: 'Still nothing to see until the next task.',
      hints: ["{{phones = [p.add_mesh(pv.Sphere(radius=100, center=h), color='gold') for h in HYDROPHONES]}}", "Then {{p.add_mesh(pv.Sphere(radius=150, center=SUB_MID), color='purple')}}, {{p.add_mesh(pv.Line(SUB_START, SUB_END), color='white', line_width=3)}} and {{return p, phones}}."],
    },
    {
      task: 'In **main.py**, build the scene and show it.',
      where: '**src/main.py**: the whole file for now. {{p.show()}} must stay the **last** line in every later step.',
      pattern: 'from src.scene import build_scene\n\np, phones = build_scene()\np.show()          # always last: it waits here until you close the window',
      patternNote: 'Pure setup, copy it.',
      check: 'Run {{python -m src.main}} from the project folder. A window: a pale blue surface, a brown floor, four gold dots on it, a purple submarine and a white line. Left-drag to turn, scroll to zoom.',
      mistakes: [
        ["**ModuleNotFoundError: No module named 'src'**", 'Run {{python -m src.main}} from the project folder, not {{python src/main.py}}.'],
        ['**ValueError: too many values to unpack** (or **cannot unpack non-iterable Plotter**)', '{{build_scene()}} must end with {{return p, phones}}: two things, unpacked into two names.'],
        ['**The hydrophones are invisible**', 'A radius of 1 m is far too small to see from kilometres away: use about 100. If only half of each shows, that is right: they sit on the floor, half in it.'],
      ],
    },
    {
      task: 'Save your work to Git.',
      where: 'Git Bash, in the project folder. First time only: make an empty repository on GitHub called **find-the-submarine** and connect it, as in your earlier projects.',
      pattern: 'git remote add origin <the URL GitHub shows you>   # first time only\ngit add .gitignore src/ tests/\ngit commit -m "Step 1: ocean, hydrophones and submarine on screen"\ngit push -u origin main                          # later: just git push',
      check: '{{git status}} afterwards says **nothing to commit**. **.venv** must never be added: the **.gitignore** keeps it out.',
      mistakes: [['**error: src refspec main does not match any**', 'Your branch is called **master**. Use {{git push -u origin master}}, or rename it with {{git branch -M main}}.']],
    },
  ],
  // Step 2: write the checks for your own solver
  [
    {
      task: 'Paste the three tests from the guide into **tests/test_sub.py**.',
      where: '**tests/test_sub.py**, the whole file (it is empty from step 1).',
      check: 'The file starts with {{import numpy as np}} and {{from src.linalg import gauss_solve, lu_decompose, lu_solve}}, and has three functions whose names start with {{test_}}.',
    },
    {
      task: 'Run the tests and read the error. It is supposed to fail: the solver does not exist yet.',
      where: 'Git Bash, in the project folder.',
      pattern: 'python -m pytest -q tests/test_sub.py',
      check: '**1 error**. Because **src/linalg.py** already exists but is empty, the line says **ImportError: cannot import name \'gauss_solve\' from \'src.linalg\'**. (If **linalg.py** did not exist at all you would get ModuleNotFoundError instead. Both mean "not written yet".)',
      mistakes: [['**no tests ran**, or **file or directory not found**', 'You are not in the project folder, or the file is not at **tests/test_sub.py**. {{ls tests}} should show it.']],
    },
    {
      task: 'On paper, solve **3x + y = 9** and **6x + 4y = 24** by elimination, and write down the two moves you made.',
      where: 'Paper. Use the lesson\'s moves: take a multiple of row 1 from row 2, then back substitution.',
      check: 'Move 1: **row 2 − 2 × row 1** leaves 2y = 6, so **y = 3**. Move 2: put y = 3 back into row 1: 3x + 3 = 9, so **x = 2**.',
      hints: ['Which multiple of 3 (row 1\'s first number) makes 6 (row 2\'s first number)? That is the multiplier.', '6 ÷ 3 = 2. Row 2 − 2 × row 1: (6 − 6)x + (4 − 2)y = 24 − 18.'],
    },
    {
      task: 'Check your paper answer against NumPy, the solver your tests will compare with.',
      where: 'Git Bash, one line.',
      pattern: 'python -c "import numpy as np; print(np.linalg.solve([[3, 1], [6, 4]], [9, 24]))"',
      check: 'It prints **[2. 3.]**: x = 2, y = 3, as on paper. Your own {{gauss_solve}} must give the same.',
    },
    {
      task: 'Read the first test and say, in a comment above it, what {{n * np.eye(n)}} does to the random matrix.',
      where: '**tests/test_sub.py**, a comment line above {{test_gauss_matches_numpy_on_random_systems}}.',
      pattern: 'python -c "import numpy as np; print(3 * np.eye(3))"',
      check: 'It prints a 3 × 3 grid with **3.** down the diagonal and **0.** elsewhere. Adding it makes the diagonal big, so these test systems are gentle on purpose (far from parallel lines).',
    },
    gitSave('Step 2: solver tests (failing for now)', 'git add tests/'),
  ],
  // Step 3: write Gaussian elimination and LU
  [
    {
      task: 'In **linalg.py**, write the three function headers the tests import, each just returning {{None}} for now.',
      where: '**src/linalg.py**, the whole file for now, under {{import numpy as np}}.',
      pattern: 'def area(width, height):\n    return None      # placeholder: the test can import it now',
      patternNote: 'Yours are {{gauss_solve(A, b)}}, {{lu_decompose(A)}} and {{lu_solve(A, b)}}.',
      check: '{{python -m pytest -q tests/test_sub.py}} now says **3 failed** instead of 1 error. Progress: the tests run and fail properly.',
    },
    {
      task: 'Start {{gauss_solve}}: copy the inputs as decimals, then do **forward elimination** (no row swaps yet), column by column.',
      where: 'Inside {{gauss_solve}}, replacing {{return None}}.',
      pattern: "M = np.array(M, dtype=float)       # a fresh copy, as decimals\nv = np.array(v, dtype=float)\nfor k in range(n - 1):              # each pivot column, left to right\n    for i in range(k + 1, n):       # each row below the pivot\n        m = M[i, k] / M[k, k]       # the multiplier\n        M[i, k:] -= m * M[k, k:]    # row i minus m times row k\n        v[i] -= m * v[k]            # the right-hand side too",
      patternNote: 'This is the lesson\'s "whole method, in words" as code, on a matrix called M. Rename to your {{A}} and {{b}}, and set {{n = len(b)}} first. {{np.array(...)}} makes a copy, so the caller\'s arrays are never changed.',
      check: 'For one run, put {{print(A, b)}} after the loops and {{return None}} under it. {{python -c "from src.linalg import gauss_solve; gauss_solve([[2, 1], [4, 5]], [7, 23])"}} prints **[[2. 1.] [0. 3.]]** and **[7. 9.]**: the lesson\'s U, and 23 − 2 × 7 = 9. Then delete the print.',
      mistakes: [['**The bottom row is not 0 3, it is 0 5**', 'You did {{M[i, k:] -= m * M[i, k:]}}: the row minus itself. Take away a multiple of the **pivot** row, {{k}}.'], ['**Whole numbers come out, like 2 instead of 2.5**', 'You skipped {{dtype=float}}. An array of whole numbers stores 2.5 as 2.']],
    },
    {
      task: 'Finish {{gauss_solve}} with **back substitution**: solve the last row, then work upwards. Return x.',
      where: 'Inside {{gauss_solve}}, after the elimination loops.',
      pattern: "x = np.zeros(n)\nfor i in range(n - 1, -1, -1):                       # n-1, n-2, ..., 0: bottom row first\n    x[i] = (v[i] - M[i, i + 1:] @ x[i + 1:]) / M[i, i]\nreturn x",
      patternNote: 'The lesson\'s rule: each row uses only answers you already have. {{M[i, i + 1:] @ x[i + 1:]}} is "the numbers right of the diagonal times the answers below", all in one. For the last row it is empty, which counts as 0.',
      check: '{{gauss_solve([[2, 1], [4, 5]], [7, 23])}} gives **[2. 3.]**, and the lesson\'s three equations {{gauss_solve([[2, 1, 1], [4, 3, 3], [8, 7, 9]], [4, 10, 24])}} give **[1. 1. 1.]**. Tests: **2 failed, 1 passed**.',
      hints: ['{{range(n - 1, -1, -1)}} counts down and stops **before** −1, so the last value is 0.'],
      mistakes: [['**IndexError, or the top answer is wrong**', '{{range(n, 0, -1)}} starts one too high and never reaches row 0. Use {{range(n - 1, -1, -1)}}.']],
    },
    {
      task: 'See the failure pivoting prevents: run your solver on a system whose first pivot is **zero**.',
      where: 'Git Bash, one line.',
      pattern: 'python -c "from src.linalg import gauss_solve; print(gauss_solve([[0, 1], [1, 1]], [1, 2]))"',
      check: 'It prints **[nan nan]** with a **RuntimeWarning: divide by zero**. The answer is really x = 1, y = 1: the method died dividing by the 0 pivot.',
    },
    {
      task: 'Add **partial pivoting**: before clearing column k, swap up the row with the biggest number (ignoring sign) in that column, in A **and** in b.',
      where: 'Inside the {{for k}} loop, as its first lines, before the {{for i}} loop.',
      pattern: "p = k + np.argmax(np.abs(M[k:, k]))   # the row, from k down, with the biggest size\nM[[k, p]] = M[[p, k]]                  # swap rows k and p\nv[[k, p]] = v[[p, k]]",
      patternNote: '{{np.argmax}} counts from the top of the slice {{M[k:, k]}}, so add k to get the real row number. {{M[[k, p]] = M[[p, k]]}} swaps two whole rows in one line.',
      check: 'The zero-pivot system now gives **[1. 1.]**. So does {{gauss_solve([[1e-20, 1], [1, 1]], [1, 2])}}, which gave a wrong **[0. 1.]** without the swap (the tiny pivot from the lesson). Tests: still **2 failed, 1 passed** (LU next).',
      mistakes: [['**The answer is still nan**', 'You swapped the rows of A but not b, or you forgot the {{k +}} and swapped the wrong row.'], ['**It picks a big negative number as small**', 'Use {{np.abs}}: the lesson says biggest **ignoring its sign**.']],
    },
    {
      task: 'Write {{lu_decompose(A)}}: the same elimination, but store each multiplier in L and each swap in P. Return {{P, L, U}}.',
      where: '**src/linalg.py**, replacing the placeholder {{lu_decompose}}.',
      pattern: "U = np.array(A, dtype=float)\nn = U.shape[0]\nL = np.eye(n)                       # 1s on the diagonal; multipliers go below\nP = np.eye(n)                       # the swaps are recorded here\n# inside the k loop, when you swap rows k and p of U:\nP[[k, p]] = P[[p, k]]\nL[[k, p], :k] = L[[p, k], :k]       # the multipliers already found move with their rows\n# inside the i loop, after working out m:\nL[i, k] = m",
      patternNote: 'Your {{gauss_solve}} loop again, on {{U}}, without b. The four new lines are the only difference.',
      check: '{{lu_decompose([[2, 1], [4, 5]])}} gives P with rows **(0, 1), (1, 0)**, L with rows **(1, 0), (0.5, 1)**, U with rows **(4, 5), (0, −1.5)**. For the 3 × 3 example, {{np.allclose(P @ A, L @ U)}} is **True**. Tests: **1 failed, 2 passed**.',
      hints: ['Pivoting brings the row (4, 5) to the top, so the multiplier is 2 ÷ 4 = 0.5 and U\'s corner is 1 − 0.5 × 5 = −1.5.'],
      mistakes: [['**The tests pass, but the 3 × 3 check prints False**', 'You did not move the old multipliers when you swapped ({{L[[k, p], :k] = L[[p, k], :k]}}). The test matrices never need a swap, so the tests cannot see it; the 3 × 3 example swaps twice.']],
    },
    {
      task: 'Write {{lu_solve(A, b)}}: get P, L, U, then solve **L y = P b** from the top down and **U x = y** from the bottom up.',
      where: '**src/linalg.py**, replacing the placeholder {{lu_solve}}.',
      pattern: "y = np.zeros(n)\nfor i in range(n):                         # top down: L has 1s on its diagonal\n    y[i] = c[i] - L[i, :i] @ y[:i]\n# then your back substitution from gauss_solve, with U and y",
      patternNote: 'The lesson\'s "Solving with L and U" board. Here {{c}} is {{P @ np.array(b, dtype=float)}}: b in the swapped order.',
      check: '{{lu_solve([[2, 1], [4, 5]], [7, 23])}} gives **[2. 3.]** and the 3 × 3 example **[1. 1. 1.]**. Tests: **3 passed**, as the guide says.',
      hints: ['First line: {{P, L, U = lu_decompose(A)}}. Then {{c = P @ np.array(b, dtype=float)}} and {{n = len(c)}}.', 'After the y loop: {{x = np.zeros(n)}}, {{for i in range(n - 1, -1, -1): x[i] = (y[i] - U[i, i + 1:] @ x[i + 1:]) / U[i, i]}}, {{return x}}.'],
      mistakes: [['**The 3 × 3 example gives [-11. 34. -14.]**', 'The multipliers in L did not move with their rows: see the mistake on the last task.'], ['**Right for the 2 × 2, wrong whenever there was a swap**', 'You used b instead of {{P @ b}}.']],
    },
    gitSave('Step 3: Gaussian elimination and LU, 3 tests pass'),
  ],
  // Step 4: hear the submarine
  [
    {
      task: 'Paste the guide\'s sonar tests at the bottom of **tests/test_sub.py**, and run them.',
      where: '**tests/test_sub.py**, under your three solver tests. Keep their {{from src.sonar import ...}} line.',
      pattern: 'python -m pytest -q tests/test_sub.py',
      check: '**1 error**: **ImportError: cannot import name \'arrival_times\' from \'src.sonar\'**. Your 3 passing tests do not run either until this import works.',
      mistakes: [['**My 3 passing tests disappeared**', 'One import error stops the whole file from loading. They come back once **sonar.py** has the three names.']],
    },
    {
      task: 'In **sonar.py**, write {{arrival_times(source, hydrophones, c=1500.0)}}: the distance to each hydrophone divided by the speed of sound.',
      where: '**src/sonar.py**, under {{import numpy as np}}.',
      pattern: 'shops = np.array([[3.0, 4.0, 0.0], [0.0, 0.0, 2.0]])\nhome = np.array([0.0, 0.0, 0.0])\nwalk = np.linalg.norm(shops - home, axis=1) / 1.4    # seconds to each shop at 1.4 m/s',
      patternNote: 'The lesson\'s "all the distances at once" with time = distance ÷ speed. One {{return}} line.',
      check: '{{python -c "from src.scene import HYDROPHONES, SUB_MID; from src.sonar import arrival_times; print(arrival_times(SUB_MID, HYDROPHONES))"}} prints **[3.12694384 3.12694384 2.40370085 1.33333333]**. The centre one is 2,000 m away: 2,000 ÷ 1,500 = 1.333 s.',
      hints: ['{{return np.linalg.norm(hydrophones - source, axis=1) / c}}'],
      mistakes: [['**One number instead of four**', 'Without {{axis=1}} you get the size of the whole array. You want one length per row.']],
    },
    {
      task: 'Add placeholders for {{locate}} and {{layout_condition}}, so the test file can load. Run the tests.',
      where: '**src/sonar.py**, under {{arrival_times}}.',
      pattern: 'def area(width, height):\n    return None',
      patternNote: 'Use the inputs the tests use: {{locate(times, hydrophones, c=1500.0)}} and {{layout_condition(hydrophones, target)}}.',
      check: '**3 failed, 4 passed**: your 3 solver tests plus the millisecond one pass. The other three wait for steps 5 and 6.',
    },
    {
      task: 'In **main.py**, make the sound front: a pale sphere at the submarine that grows at 1,500 m/s, driven by a timer.',
      where: '**src/main.py**, between {{p, phones = build_scene()}} and {{p.show()}}. Import {{HYDROPHONES, SUB_MID}} from {{src.scene}}, {{arrival_times}} from {{src.sonar}}, and {{pyvista as pv}}.',
      pattern: "ripple = p.add_mesh(pv.Sphere(radius=1.0), color='white', opacity=0.15)   # radius 1: scale makes it any size\nripple.position = POND_CENTRE\nDT = 0.02                           # seconds of the story per frame\n\ndef tick(step):                     # PyVista calls this every frame, with 0, 1, 2, ...\n    t = step * DT\n    ripple.scale = (max(2.0 * t, 1.0),) * 3      # 2 m/s ripple; never scale 0\n\np.add_timer_event(max_steps=100, duration=20, callback=tick)   # 100 frames, 20 ms apart",
      patternNote: 'A ripple on a pond. Yours: the front starts at {{SUB_MID}}, grows at 1,500 m/s, and needs **170** frames (3.4 s) to pass the farthest hydrophone at 3.13 s.',
      check: 'Run {{python -m src.main}}. A pale bubble swells from the submarine and swallows the floor in about 3 seconds.',
      hints: ["Above {{tick}}: {{front = p.add_mesh(pv.Sphere(radius=1.0), color='white', opacity=0.15)}} and {{front.position = SUB_MID}}, then {{DT = 0.02}}.", 'Inside {{tick}}: {{t = step * DT}} and {{front.scale = (max(1500 * t, 1.0),) * 3}}. Under it all: {{p.add_timer_event(max_steps=170, duration=20, callback=tick)}}.'],
      mistakes: [['**Nothing moves**', '{{p.add_timer_event(...)}} is below {{p.show()}}. {{show}} waits until the window closes, so anything after it runs too late. Keep {{p.show()}} last.'], ['**The bubble flies off, not centred on the submarine**', 'The sphere must be made at (0, 0, 0) and then moved with {{.position}}: scale stretches about the origin of the shape.']],
    },
    {
      task: 'Light each hydrophone red as the front reaches it.',
      where: 'Inside {{tick}}, under the scale line. Work out {{times = arrival_times(SUB_MID, HYDROPHONES)}} once, above {{def tick}}.',
      pattern: "for lamp, when in zip(lamps, switch_on_times):\n    if t >= when:\n        lamp.prop.color = 'red'",
      patternNote: '{{phones}} is the list of actors from {{build_scene}}; {{times}} has the four arrival times in the same order.',
      check: 'The centre hydrophone lights first (1.33 s, about frame 67), then the one at (0, 3000) (2.40 s, frame 121), then the two at y = −3000 **together** (3.13 s, frame 157): the submarine is the same distance from both.',
      mistakes: [['**All four light at once**', 'You compared {{step}} with the times. Compare {{t = step * DT}}, in seconds.'], ['**AttributeError: ... has no attribute \'prop\'**', 'You stored the meshes, not what {{add_mesh}} returned. {{phones}} must be the actors.']],
    },
    gitSave('Step 4: arrival times and the sound front'),
  ],
  // Step 5: invert it, with perfect data first
  [
    {
      task: 'Start {{locate}}: turn times into ranges, then build the 2 × 2 system from the lesson. Hydrophone 0 is the reference; rows come from hydrophones 1 and 2, x and y columns only.',
      where: '**src/sonar.py**, inside {{locate}}, replacing {{return None}}. Add {{from src.linalg import lu_solve}} at the top.',
      pattern: "pts = np.asarray(points, dtype=float)\nd = speed * np.asarray(delays, dtype=float)                     # ranges, one per point\nM = 2 * (pts[1:3, :2] - pts[0, :2])                             # rows 1 and 2, minus row 0, x and y only\nv = np.sum(pts[1:3] ** 2, axis=1) - np.sum(pts[0] ** 2) - d[1:3] ** 2 + d[0] ** 2",
      patternNote: 'The lesson\'s "same, written for your code" board, in array form. Your names: {{h}}, {{r}}, {{A}}, {{b}}, from {{hydrophones}}, {{times}} and {{c}}.',
      check: 'Put {{print(A, b)}} and {{return None}} under the b line for one run, then run the test\'s case: {{python -c "import numpy as np; from src.sonar import arrival_times, locate; H = np.array([[-3000.0, -3000, 0], [3000, -3000, 0], [0, 3000, 0], [0, 0, 0]]); locate(arrival_times(np.array([800.0, -400, -2000]), H), H)"}}. A has rows **(12000, 0)** and **(6000, 12000)**; b is about **[9600000, 0]** (the 0 may show as a tiny leftover such as 3.7e-09). Then remove both lines.',
      mistakes: [['**A has a row of zeros**', 'You took {{h[0:2]}}: hydrophone 0 minus itself. Rows are hydrophones **1 and 2**, {{h[1:3]}}.'], ['**b is millions out**', 'Ranges are {{c * times}}, then **squared**. Check you square r, not the time.']],
    },
    {
      task: 'Solve the 2 × 2 system with **your own** {{lu_solve}}.',
      where: 'Inside {{locate}}, under the b line.',
      check: 'For the test case, x and y come out **800** and **−400** (to about 1e-12).',
      hints: ['{{x, y = lu_solve(A, b)}}: two answers, unpacked into two names.'],
      mistakes: [['**x is right but y is far off, always the same way**', 'A sign in b. It is {{− r[1:3]² + r[0]²}}: the guide\'s "mixed up a sign in the distance-squared terms".']],
    },
    {
      task: 'Get the depth from hydrophone 0\'s sphere, keep the root **below** the hydrophones, and return the position.',
      where: 'Inside {{locate}}, at the end.',
      pattern: "gap2 = d[0] ** 2 - (px - pts[0, 0]) ** 2 - (py - pts[0, 1]) ** 2   # what is left for the third direction\ndown = np.sqrt(gap2)\nreturn np.array([px, py, pts[0, 2] - down])                            # minus: below",
      patternNote: 'The lesson\'s z² = r₀² − (x − x₀)² − (y − y₀)², then the minus root.',
      check: 'By hand: z² = 25,200,000 − 3,800² − 2,600² = **4,000,000**, so z = **−2000**. Tests: **5 passed, 2 failed** (the two condition tests wait for step 6). The perfect-data fix is off by about 1e-12 m.',
      mistakes: [['**z comes out +2000**', 'You took the + root: the mirror image above the array. The test\'s submarine is below, so subtract.']],
    },
    {
      task: 'Add an input {{above=False}}: the scene\'s hydrophones sit on the **floor**, so there the submarine is above them and you need the + root.',
      where: 'The {{def locate(...)}} line, and the last line of {{locate}}.',
      pattern: "def place(x, up=False):\n    return x + 1 if up else x - 1      # one line: choose with if / else",
      patternNote: 'The tests do not pass {{above}}, so they still get the root below. (The guide only says "below"; that is right for the test\'s array at z = 0, wrong for the scene\'s array on the floor.)',
      check: 'Tests: still **5 passed, 2 failed**.',
      hints: ['{{z = h[0, 2] + dz if above else h[0, 2] - dz}}, then {{return np.array([x, y, z])}}.'],
    },
    {
      task: 'Draw the fix in the 3D view, as a green sphere next to the purple submarine.',
      where: '**src/main.py**, under {{times = ...}}. Import {{locate}} too.',
      check: 'Print {{fix}} once: **[    0.     0. -1000.]**, exactly {{SUB_MID}}. In the window the green sphere sits on the purple one.',
      hints: ["{{fix = locate(times, HYDROPHONES, above=True)}}, then {{p.add_mesh(pv.Sphere(radius=120, center=fix), color='lime')}}."],
      mistakes: [['**The fix is at z = −5000, under the sea floor**', 'You left out {{above=True}}: that is the mirror image 2,000 m below the floor.']],
    },
    gitSave('Step 5: locate works on perfect data, 5 tests pass'),
  ],
  // Step 6: break it on purpose
  [
    {
      task: 'Start **geometry.py** with the two test layouts, the test\'s target, and a function {{blend(s)}} that slides from spread (s = 0) to a straight line (s = 1).',
      where: '**src/geometry.py**, the whole file for now.',
      pattern: "WARM = np.array([20.0, 25.0])\nCOLD = np.array([0.0, 5.0])\n\ndef mix(s):\n    return (1 - s) * WARM + s * COLD     # s = 0: all warm; s = 1: all cold",
      patternNote: 'Copy {{SPREAD}} and {{LINE}} from the test file, add {{TARGET = np.array([0.0, 0.0, -2000.0])}}, and make {{blend}} like {{mix}} with SPREAD and LINE. It is the slider from the lesson picture.',
      check: '{{python -c "from src.geometry import blend; print(blend(0.999))"}} prints rows **(−3000, −3, 0)**, **(−996, −3, 0)**, **(999, 3, 0)**, **(2997, 0, 0)**: a line with a 3 m wobble.',
    },
    {
      task: 'In **sonar.py**, write {{unit_vectors(hydrophones, target)}}: one row per hydrophone, the unit vector from the target to it.',
      where: '**src/sonar.py**, under {{locate}}.',
      pattern: 'arrows = trees - me                                              # (N, 3): one arrow per tree\nsigns = arrows / np.linalg.norm(arrows, axis=1, keepdims=True)   # each row now length 1',
      check: '{{python -c "from src.geometry import SPREAD, TARGET; from src.sonar import unit_vectors; print(unit_vectors(SPREAD, TARGET))"}}: first row about **[-0.6396 -0.6396 0.4264]**, last row **[0. 0. 1.]** (the centre hydrophone is straight up).',
      mistakes: [['**ValueError about shapes (4,3) and (4,)**', 'Add {{keepdims=True}}, so the lengths stay a column you can divide each row by.']],
    },
    {
      task: 'Write {{layout_condition(hydrophones, target)}}: the condition number of that matrix. Run the tests.',
      where: '**src/sonar.py**, replacing the placeholder.',
      check: 'Spread: **1.4445** (the guide\'s 1.44). Line: **inf**. Tests: **7 passed**, as the guide says.',
      hints: ['The lesson used {{np.linalg.cond}}.', '{{return np.linalg.cond(unit_vectors(hydrophones, target))}}'],
    },
    {
      task: 'See **why** the line is singular: print the line\'s unit-vector matrix.',
      where: 'Git Bash, one line.',
      pattern: 'python -c "from src.geometry import LINE, TARGET; from src.sonar import unit_vectors; print(unit_vectors(LINE, TARGET))"',
      check: 'The middle column (y) is **all 0**. Every row lies in the upright sheet through the line, so moving in y changes no range: the lesson\'s blind direction.',
    },
    {
      task: 'Locate with a millisecond of noise on three layouts: spread, the exact line, and {{blend(0.999)}}. Use **the same noise** for all three.',
      where: 'The bottom of **src/sonar.py**, in an {{if __name__ == \'__main__\':}} block. Import from {{src.geometry}} **inside** the block.',
      pattern: "if __name__ == '__main__':\n    from src.geometry import SPREAD     # inside the block: only when you run this file\n    jitter = np.random.default_rng(0).normal(0.0, 0.001, size=4)   # drawn once, reused\n    for layout in [A_LAYOUT, B_LAYOUT]:\n        print(locate(arrival_times(true, layout) + jitter, layout))",
      patternNote: 'Use {{true = np.array([800.0, -400.0, -2000.0])}}, the test\'s position, and print the miss {{np.linalg.norm(fix - true)}} too. Run with {{python -m src.sonar}}.',
      check: 'Spread: **[800.29 -400.63 -2000.75]**, a miss of **1.02 m**. Line: **[nan inf nan]** with **RuntimeWarning: divide by zero**: the 2 × 2 has a zero column. Nearly a line: **[800.67 -1042.29 -1753.28]**, a miss of **688 m**, and **no warning at all**.',
      mistakes: [['**ImportError: cannot import name ... (most likely due to a circular import)**', 'You put {{from src.geometry import ...}} at the top of **sonar.py**. In step 8, **geometry.py** imports from **sonar.py**, so keep this import inside the {{if}} block.']],
    },
    {
      task: 'Write a comment under the block: the condition number of {{blend(0.999)}}, and why the 688 m miss is no surprise.',
      where: '**src/sonar.py**, a comment at the bottom.',
      check: '{{layout_condition(blend(0.999), TARGET)}} is about **1005**. 1005 × 1.5 m ≈ **1,500 m** is the size of miss to expect, and the miss is almost all in **y**, the blind direction. (The guide says "hundreds of kilometres away": with these layouts and 1 ms of noise it is hundreds of metres, and the exact line gives nan, not a quiet wrong number. The point stands: the solver did not complain.)',
    },
    gitSave('Step 6: condition numbers, 7 tests pass'),
  ],
  // Step 7: measure how bad it gets
  [
    {
      task: 'In **noise.py**, write {{rms_error(hydrophones, solver=locate, trials=500, seed=0)}}: put the submarine at {{TARGET}}, add 1 ms of noise to the times 500 times, locate each time, and return the root mean square miss.',
      where: '**src/noise.py**. At the top: {{import numpy as np}}, {{from src.sonar import arrival_times, locate, layout_condition}}, {{from src.geometry import SPREAD, TARGET, blend}}, then {{SIGMA = 0.001}}, and {{SHAPES = [0.0, 0.5, 0.8, 0.9, 0.95, 0.98, 0.99, 0.995, 0.998, 0.999]}}.',
      pattern: "def rms_throw(aim, trials=500, seed=0):\n    rng = np.random.default_rng(seed)          # a fresh, repeatable generator each call\n    sq = []\n    for _ in range(trials):\n        landed = aim + rng.normal(0.0, 0.1, size=2)\n        sq.append(np.sum((landed - aim) ** 2))  # squared miss\n    return np.sqrt(np.mean(sq))",
      patternNote: 'Darts. Yours: work out {{t = arrival_times(TARGET, hydrophones)}} once before the loop; each trial is {{noisy = t + rng.normal(0.0, SIGMA, size=len(t))}} and {{solver(noisy, hydrophones)}}. {{solver}} is an input so step 9 can pass in other solvers.',
      check: '{{python -c "from src.noise import rms_error; from src.geometry import SPREAD; print(rms_error(SPREAD))"}} prints about **2.77**. 1 ms is 1.5 m of range, and the spread layout\'s 1.44 makes it a bit worse.',
      mistakes: [['**A slightly different number, like 2.8 or 2.7**', 'Draws in a different order (for example all 500 × 4 at once). Still right; the cards assume one {{size=len(t)}} draw per trial.']],
    },
    {
      task: 'In an {{if __name__ == \'__main__\':}} block, loop over {{SHAPES}}: for each, the condition number of {{blend(s)}} at {{TARGET}} and its RMS error. Print a table.',
      where: 'The bottom of **src/noise.py**. Run with {{python -m src.noise}}.',
      pattern: "sizes = [1, 2, 3]\nareas = [s * s for s in sizes]\nfor s, a in zip(sizes, areas):\n    print(f'{s:6.3f}  {a:9.2f}')",
      check: 'Ten rows. The first eight: s = 0 gives **1.44** and **2.77 m**; 0.9 gives **9.60** and **11.86 m**; 0.99 gives **100.08** and **148.60 m**. The last two errors say **nan**: the next task fixes that.',
      hints: ['{{conds = [layout_condition(blend(s), TARGET) for s in SHAPES]}} and {{errs = [rms_error(blend(s)) for s in SHAPES]}}.'],
    },
    {
      task: 'Fix the **nan**: when the x, y guess is far off, the depth line takes the square root of a negative number. Use 0 instead.',
      where: '**src/sonar.py**, the {{np.sqrt}} line in {{locate}}.',
      pattern: 'np.sqrt(max(-0.5, 0.0))    # 0.0 instead of nan',
      check: 'Run again. The last two rows: **502.42**, **824.67 m** and **1005.35**, **1835.57 m**. The other rows do not change. Tests: still **7 passed**.',
      hints: ['{{dz = np.sqrt(max(z2, 0.0))}}'],
      mistakes: [['**RuntimeWarning: invalid value encountered in sqrt**', 'That is this bug: a negative z² from a bad fix. With {{math.sqrt}} it would be **ValueError: math domain error** instead.']],
    },
    {
      task: 'Plot the error against the condition number on log-log axes, with the rule-of-thumb line **condition number × 1.5 m** for comparison. Save it to **figures/conditioning.png**.',
      where: 'End of the {{if __name__ == \'__main__\':}} block. Add {{import matplotlib.pyplot as plt}} at the top of the file.',
      pattern: "plt.loglog(sizes, costs, 'o-', label='measured')\nplt.loglog(sizes, np.array(sizes) * 2.0, '--', label='2 per size')\nplt.xlabel('size'); plt.ylabel('cost'); plt.legend()\nplt.savefig('figures/prices.png')",
      check: '**figures/conditioning.png**: the dots run along the dashed line, from about (1.4, 2.8) to (1000, 1800). Ten times the condition number, about ten times the error.',
      mistakes: [['**FileNotFoundError: ... figures/conditioning.png**', 'Run from the project folder, where **figures** is.']],
    },
    {
      task: 'Measure the slope of the line: fit a straight line to the logs of both lists.',
      where: 'Inside the {{if}} block, after the table.',
      pattern: "slope = np.polyfit(np.log10(xs), np.log10(ys), 1)[0]   # degree 1: a straight line; [0] is its slope",
      check: 'It prints about **1.02**. A slope of 1 means error grows **in step** with the condition number. And error ÷ (condition number × 1.5 m) stays between **0.77 and 1.28** on every row.',
      mistakes: [['**The slope is about 0.2**', 'You swapped the two lists. The condition numbers go first (x), the errors second (y).']],
    },
    gitSave('Step 7: error against condition number', 'git add src/ figures/'),
  ],
  // Step 8: look inside the matrix with the SVD
  [
    {
      task: 'Paste the guide\'s SVD tests at the bottom of **tests/test_sub.py**, and run them.',
      where: '**tests/test_sub.py**, under the sonar tests.',
      pattern: 'python -m pytest -q tests/test_sub.py',
      check: '**1 error**: **ImportError: cannot import name \'design_matrix\' from \'src.geometry\'**.',
    },
    {
      task: 'Write {{design_matrix(layout="spread")}}: the unit-vector matrix of {{SPREAD}}, or of {{LINE}} when the layout is {{"collinear"}}, at {{TARGET}}.',
      where: '**src/geometry.py**, under {{blend}}. Add {{from src.sonar import unit_vectors}} at the top.',
      pattern: 'def menu(day="weekday"):\n    dishes = WEEKDAY if day == "weekday" else WEEKEND\n    return sorted(dishes)',
      check: 'Tests: **10 passed**.',
      hints: ['{{h = SPREAD if layout == "spread" else LINE}}, then {{return unit_vectors(h, TARGET)}}.'],
      mistakes: [['**ImportError ... circular import**', 'Something at the **top** of **sonar.py** imports from geometry. Only the {{if __name__}} block of sonar.py may.']],
    },
    {
      task: 'In **svd.py**, print the singular values of both matrices.',
      where: '**src/svd.py**, in an {{if __name__ == \'__main__\':}} block. Run with {{python -m src.svd}}.',
      pattern: "U, S, Vt = np.linalg.svd(M, full_matrices=False)\nprint(S)          # biggest first",
      check: 'Spread: **[1.3066 1.2144 0.9045]**, the lesson\'s numbers. Collinear: **[1.4884 1.3359 0.]** (the last may print as a tiny number like 1e-17): one stretch is gone.',
    },
    {
      task: 'Confirm the two identities on your own matrices: biggest ÷ smallest singular value is the condition number, and the normal equations square it.',
      where: 'Same block, under the prints.',
      check: 'For spread: {{S[0] / S[-1]}} and {{np.linalg.cond(A)}} both print **1.4445**; {{np.linalg.cond(A.T @ A)}} prints **2.0865** = 1.4445². For collinear, {{S[0] / S[-1]}} is **inf** with a divide-by-zero warning (or a huge number like 1e17, if your last singular value printed as a tiny number).',
      hints: ['{{A = design_matrix("spread")}} first. {{A.T}} is the transpose.'],
    },
    {
      task: 'Print the **weakest direction** of each layout: the last row of {{Vt}}.',
      where: 'Same block.',
      check: 'Spread: **[1. 0. 0.]** (x; the sign may be flipped), with a stretch of 0.90: barely weaker than the rest. Collinear: **[0. 1. 0.]**, y, the direction across the line, with a stretch of **0**. That is the blind direction you saw in step 6.',
    },
    {
      task: 'Draw it: a map of each layout with an arrow along its weakest direction at the target, and a bar chart of the singular values. Save to **figures/svd.png**.',
      where: 'End of the {{if}} block in **src/svd.py**.',
      pattern: "fig, (left, right) = plt.subplots(1, 2, figsize=(10, 4))\nleft.plot(pts[:, 0], pts[:, 1], 'o')                       # x and y of each point\nleft.arrow(0, 0, 2000 * d[0], 2000 * d[1], width=60)       # an arrow 2,000 long along d\nleft.set_aspect('equal')\nright.bar(['a', 'b', 'c'], values)\nfig.savefig('figures/example.png')",
      patternNote: 'Do the map and bars once per layout (two colours). The arrow starts at the target\'s x, y = (0, 0) and points along {{Vt[-1][:2]}}.',
      check: '**figures/svd.png**: the collinear arrow points straight across the line (along y); the spread arrow along x. In the bars, the collinear third bar is **zero**.',
    },
    gitSave('Step 8: SVD of the layouts, 10 tests pass', 'git add src/ tests/ figures/'),
  ],
  // Step 9: rescue the bad geometry
  [
    {
      task: 'In **noise.py**, write {{locate_lsq(times, hydrophones, c=1500.0)}}: like {{locate}}, but with a row for **every** hydrophone after the first, solved by least squares.',
      where: '**src/noise.py**, under {{rms_error}}.',
      pattern: "x = np.linalg.lstsq(M, v, rcond=None)[0]    # best fit when there are more rows than unknowns",
      patternNote: 'Copy the body of {{locate}}. Two changes: {{h[1:]}} and {{r[1:]}} instead of {{[1:3]}} (3 rows for 2 unknowns), and {{lstsq}} instead of {{lu_solve}}. Keep the depth lines with the {{max(..., 0.0)}}, and always the root below ({{h[0, 2] - dz}}): the study\'s layouts are at z = 0.',
      check: 'On perfect data, {{locate_lsq(arrival_times(TARGET, SPREAD), SPREAD)}} gives **[0. 0. -2000.]**.',
      mistakes: [['**LinAlgError, or a shape error from lu_solve**', 'Your own LU only takes square systems. A is 3 × 2 now: that is what {{lstsq}} is for.']],
    },
    {
      task: 'Confirm the error falls: compare {{rms_error}} with {{locate}} and with {{locate_lsq}}, on the spread layout and on the bad one, {{blend(0.99)}}.',
      where: 'The {{if __name__ == \'__main__\':}} block of **src/noise.py**.',
      check: 'Spread: **2.77 m → 2.52 m**. Bad: **148.60 m → 102.26 m**. One more equation, a third less error on the bad layout.',
      hints: ['{{rms_error(bad, locate_lsq)}}: the solver is the second input. Both use seed 0, so they see the same noise.'],
    },
    {
      task: 'Write {{locate_tikhonov(times, hydrophones, lam, c=1500.0)}}: solve for the **change** d from a first guess g, the middle of the array, with (AᵀA + λI) d = Aᵀ(b − A g).',
      where: '**src/noise.py**, under {{locate_lsq}}. Add {{from src.linalg import lu_solve}} at the top.',
      pattern: "guess = pts[:, :2].mean(axis=0)                    # the middle of the points, x and y\nM2 = M.T @ M + lam * np.eye(2)\nstep = lu_solve(M2, M.T @ (v - M @ guess))\npx, py = guess + step",
      patternNote: 'The lesson\'s "zero must make sense": λ pulls the **change** towards 0, so the answer towards the middle of the array. Same A and b as {{locate_lsq}}, then the same depth lines.',
      check: 'With {{lam=1.0}} it almost matches least squares: **2.52 m** on spread and **102.24 m** on the bad layout.',
      mistakes: [['**It gets worse as soon as λ is above 0**', 'You pulled x itself towards 0 instead of the change from the middle. The bad layout\'s middle is (0, −7.5); the origin is not a sensible guess for every layout.']],
    },
    {
      task: 'Sweep λ from 1 to 10¹⁰ and plot the error against λ for both layouts on log-log axes. Save to **figures/lambda.png**.',
      where: 'The {{if}} block of **src/noise.py**, after the least-squares lines.',
      pattern: "lams = np.logspace(0, 10, 41)          # 1 up to 1e10, 41 values\ncost = [rms_error(h, lambda t, hh: locate_tikhonov(t, hh, lam)) for lam in lams]",
      patternNote: 'Pure setup: the {{lambda}} wraps {{locate_tikhonov}} so it looks like a two-input solver. λ is so big because A\'s numbers are in the thousands, so AᵀA\'s are in the millions.',
      check: 'Bad layout: from **102.2 m** down to a lowest **7.71 m** at λ = **10⁶**, then flat. Good layout: **2.52 m** until about λ = 10⁴, then **8.3 m** at 10⁶ and **1,086 m** at 10¹⁰: it only gets worse.',
      mistakes: [['**Both curves are flat**', 'Your λ range is too small: AᵀA has numbers around 10⁸, so λ = 10⁻⁶ to 10 does nothing. Use {{np.logspace(0, 10, 41)}}.']],
    },
    {
      task: 'Write the trade in a comment at the top of **noise.py**: what λ = 10⁶ gives the bad layout, what it costs the good one, and why the bad layout\'s best is so good here.',
      where: '**src/noise.py**, a comment at the top.',
      check: 'Bad: 102 m → **7.7 m**. Good: 2.5 m → **8.3 m**. The first guess, (0, −7.5), is only **7.5 m** from the true (0, 0), so pulling towards it is nearly free. With a worse first guess the bad layout\'s lowest point is higher, and the dip is less clear than the guide\'s picture.',
    },
    gitSave('Step 9: least squares and the lambda sweep', 'git add src/ figures/'),
  ],
  // Step 10: track something moving
  [
    {
      task: 'In **track.py**, write {{true_track()}}: the submarine\'s position once a second, along the path in the scene, over {{DURATION = 1200}} seconds.',
      where: '**src/track.py**. At the top: {{import numpy as np}}, {{from src.scene import HYDROPHONES, SUB_START, SUB_END}} and {{from src.sonar import arrival_times, locate}}.',
      pattern: "t = np.arange(61)                                     # 0, 1, ..., 60: both ends included\nspots = A + np.outer(t / 60, B - A)                   # one row per second, from A to B",
      patternNote: '{{np.outer}} makes a table: row k is {{t[k] / 60}} times the whole arrow {{B - A}}. Yours goes from SUB_START to SUB_END in 1,200 s, about **9 m/s**.',
      check: '{{true_track().shape}} is **(1201, 3)** and row 600 is **[0. 0. -1000.]**, {{SUB_MID}}.',
      hints: ['{{t = np.arange(DURATION + 1)}} then {{return SUB_START + np.outer(t / DURATION, SUB_END - SUB_START)}}.'],
    },
    {
      task: 'Write {{run_track(refraction=False, sigma=0.001, seed=7)}}: for each true position, the arrival times plus noise, then {{locate(..., above=True)}}. Return the true track, the fixes and the miss at each second.',
      where: '**src/track.py**, under {{true_track}}.',
      pattern: "rng = np.random.default_rng(seed)\nguesses = []\nfor p in truth:\n    guesses.append(measure(p) + rng.normal(0.0, sigma, size=4))\nguesses = np.array(guesses)\nmiss = np.linalg.norm(guesses - truth, axis=1)",
      patternNote: 'Ignore {{refraction}} for now; the next task uses it. {{above=True}} because the scene\'s hydrophones are on the floor.',
      check: 'With no refraction: mean miss **3.40 m**, 95th percentile **7.85 m** ({{np.percentile(miss, 95)}}).',
      mistakes: [['**Misses of about 4,000 m**', 'You forgot {{above=True}}: every fix is the mirror image under the floor.']],
    },
    {
      task: 'Add a simple sound-speed profile: {{sound_speed(z)}}, 1,520 m/s at the surface falling in a straight line to 1,480 m/s at the floor.',
      where: '**src/track.py**, above {{run_track}}.',
      pattern: 'def temperature(height):\n    return 15.0 - height * 6.5 / 1000      # 15 °C at sea level, 6.5 °C colder per km up',
      check: '{{sound_speed(0.0)}} is **1520**, {{sound_speed(-1000.0)}} is **1506.67**, {{sound_speed(-3000.0)}} is **1480**.',
      hints: ['z is negative under water, so **plus**: {{return 1520.0 + z * 40.0 / 3000.0}}.'],
    },
    {
      task: 'Write {{bent_times(source, hydrophones)}}: distance divided by the **average** of the speeds at the two ends. Use it in {{run_track}} when {{refraction}} is True.',
      where: '**src/track.py**, under {{sound_speed}}.',
      check: 'With refraction: mean miss **38.53 m**, 95th percentile **51.17 m**. With {{sigma=0.0}} (no noise at all) the mean is still **38.44 m**: almost all of it is **bias**, not noise. Your code still assumes 1,500 m/s.',
      hints: ['{{c_avg = (sound_speed(source[2]) + sound_speed(hydrophones[:, 2])) / 2}}, then {{return np.linalg.norm(hydrophones - source, axis=1) / c_avg}}.', 'In {{run_track}}: {{t = bent_times(p, HYDROPHONES) if refraction else arrival_times(p, HYDROPHONES)}}.'],
    },
    {
      task: 'Report both runs: print the mean and 95th percentile, and plot the miss against time for both. Save to **figures/track_error.png**.',
      where: 'An {{if __name__ == \'__main__\':}} block at the bottom of **src/track.py**. Run with {{python -m src.track}}.',
      hints: ["{{truth, fixes, miss = run_track(refraction=True)}}, then {{print(miss.mean(), np.percentile(miss, 95))}}, and {{plt.plot(miss, label='refraction')}}: with one list, matplotlib uses 0, 1, 2, ... (the seconds) along x."],
      check: 'Two lines: **3.40 / 7.85 m** and **38.53 / 51.17 m**. In the plot the refraction curve is worst at the far end of the track (over 60 m in the last seconds; the largest miss is **70.3 m**), where the submarine is far from the array.',
    },
    {
      task: 'Show the estimated track in the 3D view, next to the true one.',
      where: '**src/main.py**, above {{p.show()}}. Import {{run_track}}.',
      pattern: "p.add_mesh(pv.lines_from_points(points), color='orange', line_width=2)   # a line through every row",
      check: 'Run {{python -m src.main}}. An orange track runs beside the white one, a few tens of metres off, drifting further at the ends.',
      hints: ['{{truth, fixes, miss = run_track(refraction=True)}}, then the pattern with {{fixes}}.'],
    },
    gitSave('Step 10: tracking with noise and refraction', 'git add src/ figures/'),
  ],
  // Step 11: write it up
  [
    {
      task: 'Save a screenshot of the 3D track for the README.',
      where: '**src/main.py**, the last line.',
      pattern: "p.show(screenshot='figures/picture.png')    # saved when you close the window",
      patternNote: 'Pure setup: change {{p.show()}} to this, with the file name **figures/track.png**.',
      check: 'Run it, turn the view to show both tracks, close the window: **figures/track.png** appears.',
    },
    {
      task: 'Make **README.md** with these headings: Question, Method, Verification, Results, Limits, Conclusion.',
      where: '**README.md** in the project folder (not in **src**).',
      pattern: '# Find the Submarine\n\n## Question\nWhere is the submarine, and how much does the layout of the hydrophones matter?\n\n## Method\n...',
    },
    {
      task: 'Fill in **Verification** and **Results** with your own numbers.',
      where: 'Under those two headings.',
      check: 'Your list: **10 passed**; Gauss and LU match NumPy on 100 random systems; the perfect-data fix is exact to about 1e-12 m; condition **1.44** (spread) and **inf** (line); slope **1.02**; least squares **148.6 → 102.3 m** on the bad layout; λ sweep **102 → 7.7 m** (bad) and **2.5 → 8.3 m** (good) at λ = 10⁶; track **3.40 / 7.85 m** without and **38.53 / 51.17 m** with refraction (mean / 95th percentile).',
    },
    {
      task: 'Add the figures under **Results**, with **conditioning.png** first: it is the central result.',
      where: 'Under **Results**.',
      pattern: '![Error against condition number](figures/conditioning.png)',
      check: 'On GitHub, after pushing, the four pictures show: **conditioning.png**, **svd.png**, **lambda.png**, **track.png**.',
    },
    {
      task: 'Write **Limits**: the four assumptions from the guide, one sentence each, saying which way each could make the real error bigger.',
      where: 'Under **Limits**.',
      check: 'Four sentences: straight sound paths (apart from the simple profile), a point source, hydrophone positions known exactly, Gaussian timing noise.',
    },
    {
      task: 'Write the practical conclusion in one sentence: for a 5 m accuracy, how good must the clock be with the spread layout, and with a layout of condition number 100?',
      where: 'Under **Conclusion**.',
      check: 'From your table: spread gives 2.77 m per 1 ms, so 5 m needs about **1.8 ms**. The 0.99 layout gives 148.6 m per 1 ms, so about **0.034 ms** (34 microseconds). (The lesson\'s rule of thumb, 5 ÷ 1.44 ÷ 1,500, gives 2.3 ms for spread: same size, slightly optimistic.)',
    },
    gitSave('Step 11: README with the conditioning study', 'git add README.md src/ figures/'),
  ],
];
