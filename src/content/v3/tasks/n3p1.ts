/**
 * Build tasks for project n3p1 (Voyager: Reach Neptune on One Tank): TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Numbers come from a Python reference run and are checked in tests/tasks_n3p1.test.ts.
 *
 * Names used across the steps (keep them the same everywhere):
 *   src/solvers.py      euler_step, midpoint_step, rk4_step, run, euler, midpoint, rk4, adaptive_rk4, leapfrog_step
 *   src/convergence.py  STEPS, decay, order_study, kepler
 *   src/gravity.py      SUN, acceleration, sun_only, circular_speed_toy, orbit_drift, energy, ang_mom, drift_history,
 *                       turn_angle, simulated_turn
 *   src/flyby.py        RADII, planet_position, planet_velocity, M_PLANET, pull, flyby
 *   src/search.py       TARGET, launch_states, arrival_angles, cheapest_speed, OUTER, MASSES, PHASES, fly_mission
 *   src/viewer.py       build_scene (step 1), relaunch (step 12)
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const gitSave = (msg: string, add = 'git add src/ tests/'): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'Git Bash, in the project folder.',
  pattern: `${add}\ngit commit -m "${msg}"\ngit push`,
  check: '{{git status}} afterwards says **nothing to commit**. **.venv** must never be added.',
});

const RUN_TESTS = 'python -m pytest -q tests/test_ode.py';

export const TASKS: BuildTask[][] = [
  // Step 1: put the solar system on screen
  [
    {
      task: 'Make a new project folder with its own virtual environment, install the five libraries, and start a Git repository.',
      where: 'Git Bash, in the folder where you keep your projects (next to the other project folders, not inside one).',
      pattern: 'mkdir voyager-one-tank\ncd voyager-one-tank\npython -m venv .venv\nsource .venv/Scripts/activate\npip install numpy scipy pytest matplotlib ursina\ngit init\necho ".venv/" > .gitignore\necho "__pycache__/" >> .gitignore',
      patternNote: 'Pure setup, the same as in your earlier projects: copy it.',
      check: '{{python -c "import ursina, scipy, numpy"}} gives no error. Your prompt starts with **(.venv)**.',
      mistakes: [['**ModuleNotFoundError: No module named \'scipy\'**', 'The virtual environment is off. Run {{source .venv/Scripts/activate}} again.']],
    },
    {
      task: 'Make the files from the guide\'s list: a **src** folder with eight files, a **tests** folder with one, and an empty **figures** folder.',
      where: 'Git Bash, in the project folder.',
      pattern: 'mkdir src tests figures\ntouch src/__init__.py src/solvers.py src/convergence.py src/gravity.py src/flyby.py src/search.py src/viewer.py src/main.py\ntouch tests/test_ode.py',
      patternNote: 'Pure setup. The files stay empty until their step.',
      check: '{{ls src}} lists **__init__.py  convergence.py  flyby.py  gravity.py  main.py  search.py  solvers.py  viewer.py**.',
    },
    {
      task: 'In **flyby.py**, store the five planet distances in a dictionary {{RADII}}, and write {{planet_position(r, t, phase=0.0)}}: where a planet on a circle of radius r is at toy time t.',
      where: '**src/flyby.py**, under {{import numpy as np}}. No Ursina in this file: it is the "planet on rails" maths, and step 9 builds the flyby on it.',
      pattern: 'def clock_hand(length, t, start=0.0):\n    angle = start + 0.5 * t          # the angle grows steadily with time\n    return np.stack([length * np.cos(angle), length * np.sin(angle)], axis=-1)',
      patternNote: 'Yours is the lesson\'s circle. The angle grows by v ÷ r = **r^-1.5** per toy time unit, so the angle is {{phase + t * r**-1.5}}. {{np.stack(..., axis=-1)}} gives the usual [x, y] now, and still works in step 11 when t or phase are whole arrays. Distances: Earth 1.0, Jupiter 5.203, Saturn 9.537, Uranus 19.19, Neptune 30.07.',
      check: '{{python -c "from src.flyby import planet_position; import math; print(planet_position(5.203, 2*math.pi))"}} prints **[4.49071389 2.62767916]**: after one Earth year Jupiter has moved **30.3°**. {{planet_position(1.0, 2*math.pi)}} is back at about [1, 0].',
      hints: ['One Earth year is 2π toy time units, and Earth (r = 1) turns 2π radians in it: one lap.', "{{RADII = {'Earth': 1.0, 'Jupiter': 5.203, 'Saturn': 9.537, 'Uranus': 19.19, 'Neptune': 30.07} }}, then {{angle = phase + t * r**-1.5}} and {{return np.stack([r * np.cos(angle), r * np.sin(angle)], axis=-1)}}"],
      mistakes: [['**Jupiter laps as fast as Earth**', 'You wrote {{t * r**1.5}} or forgot the power. The angle rate is r to the power **minus** 1.5: far planets are slow.']],
    },
    {
      task: 'In **viewer.py**, write {{build_scene()}}: a yellow Sun at the centre, one sphere per planet at its distance along x, and a small probe just outside Earth. Return them in a dictionary.',
      where: '**src/viewer.py**, under {{from ursina import *}} and {{from src.flyby import RADII}}.',
      pattern: "def build_garden():\n    pond = Entity(model='sphere', color=color.blue, scale=0.5)\n    stones = {}\n    for name, x in {'big': 2.0, 'small': 3.0}.items():\n        stones[name] = Entity(model='sphere', color=color.gray, scale=0.2, x=x)\n    return {'pond': pond, 'stones': stones}",
      patternNote: 'The toy plane is Ursina\'s flat x-z plane: toy x goes to Ursina x, toy y goes to Ursina **z**. Keep 1 toy unit = 1 Ursina unit; make the sizes big enough to see (Sun 0.4, planets 0.25, probe 0.08 at x = 1.08, pointing outward along +x).',
      check: 'Nothing to see until {{main.py}} opens a window. The dictionary has the keys **sun**, **planets** and **probe**, and {{planets}} has five entries.',
      hints: ["{{planets[name] = Entity(model='sphere', scale=0.25, x=r)}} inside a loop over {{RADII.items()}}.", "{{probe = Entity(model='cone', color=color.white, scale=0.08, x=1.08, rotation_z=-90)}}: rotate it until its tip points along +x."],
    },
    {
      task: 'In **main.py**, open the window, build the scene, and move every planet round its circle in {{update()}}, at one Earth year per second.',
      where: '**src/main.py**: the whole file.',
      pattern: "from ursina import *\nimport math\nfrom src.viewer import build_scene\nfrom src.flyby import RADII, planet_position\n\napp = Ursina()\nscene = build_scene()\nEditorCamera()\nTIME_SPEED = 2 * math.pi   # toy time units per real second\nclock = Entity()           # an empty Entity to keep the time on\nclock.t = 0.0\n\ndef update():\n    clock.t += TIME_SPEED * time.dt\n    # move the planets here\n\napp.run()",
      patternNote: 'Setup, copy it. Then add the loop: for each planet, take {{planet_position(r, clock.t)}} and set its {{.x}} and {{.z}}. Make the probe follow Earth: {{probe.position = earth.position * 1.08}}.',
      check: 'Run {{python -m src.main}} and zoom out. Earth goes round once a second, Jupiter about every **11.9 s**, Saturn **29.5 s**, Uranus **84 s** and Neptune **165 s**. The probe rides just outside Earth.',
      mistakes: [
        ['**All planets on a vertical circle**', 'You set {{.y}} from the second number. Toy y goes to Ursina **z**.'],
        ['**ModuleNotFoundError: No module named \'src\'**', 'Run {{python -m src.main}} from the project folder, not {{python src/main.py}}.'],
      ],
    },
    gitSave('Step 1: solar system on screen', 'git add .gitignore src/ tests/'),
  ],
  // Step 2: write the checks for the solvers
  [
    {
      task: 'Paste the guide\'s test code into the test file, exactly as it is.',
      where: '**tests/test_ode.py**: the whole file is the guide\'s code block.',
      check: 'The file has two functions: {{test_all_solvers_hit_the_exact_answer_at_a_small_step}} and {{test_measured_orders_are_one_two_and_four}}.',
      mistakes: [['**You started writing euler in the test file**', 'Tests only call your code. {{euler}} goes in **src/solvers.py**, in step 3.']],
    },
    {
      task: 'Run the tests and watch them fail. The red is expected: the solvers do not exist yet.',
      where: 'Git Bash, in the project folder.',
      pattern: RUN_TESTS,
      check: '**1 error**, with **ImportError: cannot import name \'euler\' from \'src.solvers\'**. You see ImportError because step 1 already made the empty **solvers.py**. Same meaning: nothing to import yet.',
      mistakes: [['**file or directory not found: tests/test_ode.py**', 'You are not in the project folder. {{cd voyager-one-tank}} first.']],
    },
    {
      task: 'On paper: one Euler step of size 0.1 from y = 1, for y\' = −y. Write down your answer, the exact value e^(−0.1), and the gap.',
      check: 'Euler: 1 + 0.1 × (−1) = **0.9**. Exact: **0.904837**. Error **0.004837**. Keep these: step 3\'s code must give 0.9.',
    },
    gitSave('Step 2: solver tests'),
  ],
  // Step 3: write Euler and midpoint
  [
    {
      task: 'Write {{euler_step(f, t, y, dt)}}: one Euler step, returning the new y.',
      where: '**src/solvers.py**, under {{import numpy as np}}.',
      pattern: 'def add_interest(balance, rate, years):\n    return balance + years * rate * balance',
      patternNote: 'Same shape: old value plus step times rate of change. Your rate of change is {{f(t, y)}}.',
      check: '{{python -c "import numpy as np; from src.solvers import euler_step; print(euler_step(lambda t, y: -y, 0.0, np.array([1.0]), 0.1))"}} prints **[0.9]**: your paper answer.',
      hints: ['{{return y + dt * f(t, y)}}'],
    },
    {
      task: 'Write {{midpoint_step(f, t, y, dt)}}: slope at the start, half a step, slope there, then the full step with that second slope.',
      where: '**src/solvers.py**, under {{euler_step}}.',
      check: 'The same command with {{midpoint_step}} prints **[0.905]**, the lesson\'s board.',
      hints: ['Three lines: {{k1}}, {{k2}} measured at {{t + dt / 2}} and {{y + dt / 2 * k1}}, then the return.', '{{k1 = f(t, y)}}, {{k2 = f(t + dt / 2, y + dt / 2 * k1)}}, {{return y + dt * k2}}'],
      mistakes: [['**It prints [0.9025]**', 'You stepped from the half-way point ({{y_half + dt * k2}}). The full step starts again from **y**.']],
    },
    {
      task: 'Write the loop once, as {{run(step, f, y0, t_end, dt)}}: start at t = 0, repeat the one-step rule {{round(t_end / dt)}} times, return the final y.',
      where: '**src/solvers.py**, under the two step functions.',
      pattern: 'def accumulate(rate, total, t_end, dt):\n    t = 0.0\n    for _ in range(round(t_end / dt)):\n        total = total + dt * rate(t)\n        t = t + dt\n    return total',
      patternNote: 'The lesson\'s loop shape. Yours calls {{step(f, t, y, dt)}} instead of the line inside. Start with {{y = np.array(y0, dtype=float)}}, so a list or an int also works.',
      check: 'Checked by the next task.',
      mistakes: [['**One step short at some dt**', 'You wrote {{int(t_end / dt)}}: 0.3 / 0.1 is 2.9999999999999996, which int() chops to 2. Use {{round}}.']],
    },
    {
      task: 'Write the two solvers with the guide\'s interface: {{euler(f, y0, t_end, dt)}} and {{midpoint(f, y0, t_end, dt)}}. Each is one line calling {{run}}.',
      where: '**src/solvers.py**, under {{run}}.',
      check: '{{euler(lambda t, y: -y, np.array([1.0]), 1.0, 0.1)}} gives **0.3486784401** (that is 0.9¹⁰). {{midpoint}} gives **0.368541** (0.905¹⁰). Exact is 0.367879.',
      hints: ['{{return run(euler_step, f, y0, t_end, dt)}}'],
    },
    {
      task: 'Add a placeholder {{rk4}} that raises an error, then run only the small-step test.',
      where: '**src/solvers.py**, at the bottom. Run the guide\'s command.',
      pattern: "def rk4(f, y0, t_end, dt):\n    raise NotImplementedError('RK4 comes in step 4')\n\n# then, in Git Bash:\npython -m pytest -q tests/test_ode.py -k small_step",
      patternNote: 'Setup, copy it. The test file imports {{rk4}} on its first line, so without a placeholder nothing runs at all.',
      check: '**1 failed, 1 deselected**, and the error at the bottom is **NotImplementedError: RK4 comes in step 4**. That is the good result: the test checks Euler, then midpoint, then RK4, and it only reached RK4 because Euler and midpoint both passed. (The guide says the check passes; it cannot until RK4 exists, because the same test also loops over RK4.)',
      mistakes: [
        ['**1 error: ImportError: cannot import name \'rk4\'**', 'No placeholder yet. Add the two lines above.'],
        ['**AssertionError instead of NotImplementedError**', 'Euler or midpoint is wrong: the failing line is for one of them. Check your step functions against 0.9 and 0.905.'],
      ],
    },
    gitSave('Step 3: Euler and midpoint'),
  ],
  // Step 4: write RK4 and measure all three orders
  [
    {
      task: 'Replace the placeholder with {{rk4_step(f, t, y, dt)}} and a real {{rk4(f, y0, t_end, dt)}}.',
      where: '**src/solvers.py**: delete the placeholder, put {{rk4_step}} under {{midpoint_step}} and {{rk4}} with the other solvers.',
      patternNote: 'The lesson\'s four slopes: k₁ at the start, k₂ and k₃ half way (k₂ stepping with k₁, k₃ with k₂), k₄ at the end stepping with k₃.',
      check: '{{rk4_step(lambda t, y: -y, 0.0, np.array([1.0]), 0.1)}} prints **[0.9048375]**, the lesson\'s board (exact 0.9048374).',
      hints: ['k₂ = {{f(t + dt / 2, y + dt / 2 * k1)}}, k₃ = {{f(t + dt / 2, y + dt / 2 * k2)}}, k₄ = {{f(t + dt, y + dt * k3)}}.', '{{return y + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)}}, and {{rk4}} is {{return run(rk4_step, f, y0, t_end, dt)}}.'],
      mistakes: [['**The order test says about 1 for RK4**', 'A k uses the wrong one before it (k₃ stepping with k₁, say), or k₄ uses dt / 2. Check each against the lesson\'s board.']],
    },
    {
      task: 'Run all the tests.',
      pattern: RUN_TESTS,
      check: '**2 passed**.',
    },
    {
      task: 'In **convergence.py**, write {{order_study(solver, steps=STEPS)}}: the error at t = 1 for each step size, and the fitted log-log slope.',
      where: '**src/convergence.py**. Above it: {{STEPS = [0.1, 0.05, 0.025, 0.0125]}} and {{def decay(t, y): return -y}}.',
      pattern: 'sizes = [1, 2, 4, 8]\ntimes = [cook(s) for s in sizes]                         # one measurement per size\nslope = np.polyfit(np.log(sizes), np.log(times), 1)[0]  # the lesson\'s fit',
      patternNote: 'One error per dt: {{abs(solver(decay, np.array([1.0]), 1.0, dt)[0] - np.exp(-1.0))}}. Return {{errors, slope}}.',
      check: '{{python -c "from src.convergence import order_study; from src.solvers import euler, midpoint, rk4; print([order_study(s)[1] for s in (euler, midpoint, rk4)])"}} gives about **1.018, 2.032, 4.035**.',
      mistakes: [['**A slope near 0, or a warning about log of zero**', 'An error is exactly 0 or the same for every dt: you passed the same dt each time, or forgot {{[0]}} and subtracted an array of one element wrongly. Print the four errors.']],
    },
    {
      task: 'Under {{if __name__ == \'__main__\':}}, print each solver\'s errors and slope, plot all three on log-log axes, and save **figures/convergence.png**.',
      where: 'Bottom of **src/convergence.py**. Run {{python -m src.convergence}}.',
      pattern: "import matplotlib.pyplot as plt\nplt.loglog(sizes, times, 'o-', label=f'oven, slope {slope:.2f}')\nplt.legend()\nplt.savefig('figures/oven.png')",
      check: 'Euler errors start at **1.920e-02** and end at **2.311e-03**; midpoint **6.615e-04** to **9.671e-06**; RK4 **3.332e-07** to **7.563e-11**. Three straight lines in the picture, RK4 the steepest.',
      mistakes: [['**FileNotFoundError: figures/convergence.png**', 'Run from the project folder, where **figures** is.']],
    },
    gitSave('Step 4: RK4 and the order study', 'git add src/ tests/ figures/'),
  ],
  // Step 5: add an adaptive step
  [
    {
      task: 'Write {{adaptive_rk4(f, y0, t_end, dt, tol=1e-8, history=None)}}: the lesson\'s step doubling. Try a step; keep it if the error estimate is under tol; either way, choose the next dt from the error.',
      where: '**src/solvers.py**, at the bottom. The guide calls this RK45; this is the lesson\'s "measure twice" version built on your {{rk4_step}}, so the name says what it really is.',
      pattern: 'while t < t_end - 1e-12:\n    dt = min(dt, t_end - t)          # never step past the end\n    # one step of dt, and two of dt / 2 -> big, small\n    error = np.max(np.abs(small - big)) / 15\n    if error <= tol:\n        y = small; t = t + dt\n        if history is not None:\n            history.append((t, dt))\n    dt = dt * min(2.0, max(0.2, 0.9 * (tol / (error + 1e-30)) ** 0.2))',
      patternNote: 'This is the skeleton: fill the comment with three {{rk4_step}} calls (one full, two halves, the second starting at {{t + dt / 2}}). The min/max stop dt changing by more than 2× or 5× at once; the 1e-30 avoids dividing by zero.',
      check: 'On the test problem: {{adaptive_rk4(lambda t, y: -y, np.array([1.0]), 1.0, 0.1)}} lands about **2.9e-08** from e^(−1). That is more than tol: tol limits each step\'s error, and the steps\' errors add up.',
      hints: ['{{big = rk4_step(f, t, y, dt)}}, {{half = rk4_step(f, t, y, dt / 2)}}, {{small = rk4_step(f, t + dt / 2, half, dt / 2)}}.'],
      mistakes: [['**It never finishes**', 'You never accept a step, or dt shrinks to nothing: check you compare {{error <= tol}}, not {{>=}}.']],
    },
    {
      task: 'Write the orbit rule {{kepler(t, s)}} for state [x, y, vx, vy] around a Sun of mass 1 at the origin, with a call counter.',
      where: '**src/convergence.py**, above the {{if __name__}} block.',
      pattern: 'calls = [0]\ndef counted(t, y):\n    calls[0] += 1\n    return -y',
      patternNote: 'The lesson\'s counting trick, wrapped round the orbit rule from step 3\'s lesson: f returns [vx, vy, ax, ay], with a = −r ÷ |r|³.',
      check: '{{kepler(0, np.array([1.0, 0, 0, 0.3]))}} gives **[0, 0.3, −1, 0]**.',
      hints: ['{{r = np.sqrt(s[0]**2 + s[1]**2)}} then {{return np.array([s[2], s[3], -s[0] / r**3, -s[1] / r**3])}}'],
    },
    {
      task: 'Fly one lap of the stretched orbit from the lesson (start at (1, 0), moving sideways at 0.3) with {{adaptive_rk4}}, tol 1e-8, first dt 0.1. Print the steps taken, the calls, and how far from the start it ends.',
      where: 'The {{if __name__}} block of **convergence.py**. One lap takes T = 2π a^1.5 with a = 1 ÷ (2 − 0.3²).',
      check: 'T = **2.3803**. **150** accepted steps, **1896** calls to {{kepler}}, ending **5.8e-07** from (1, 0). (1896 = 158 tries × 12 calls: 8 tries were thrown away. The lesson\'s 11 shares the first slope; three {{rk4_step}} calls cannot, so yours uses 12.)',
      mistakes: [['**It ends far from (1, 0)**', 'You passed {{t_end = 2 * np.pi}}: that is a lap of the circle, not of this ellipse. Use T.']],
    },
    {
      task: 'Plot the step size against time from {{history}} and save **figures/stepsize.png**.',
      where: 'Same block. {{times, sizes = zip(*history)}} splits the pairs.',
      check: 'A deep dip half way round: the smallest step is **0.00057** at t ≈ **1.19** (T ÷ 2, the perihelion), the largest about **0.126**: over 200 times bigger.',
    },
    {
      task: 'Compare the cost: fixed-step RK4 over the same lap with dt = T / 5000.',
      where: 'Same block. Set {{calls[0] = 0}} first.',
      check: 'It ends **5.07e-07** from the start (about as good as the adaptive run) and uses **20,000** calls: about **10 times** more than 1896.',
    },
    gitSave('Step 5: adaptive step', 'git add src/ figures/'),
  ],
  // Step 6: build gravity and test the orbit
  [
    {
      task: 'Paste the guide\'s new tests at the bottom of the test file and run them.',
      where: '**tests/test_ode.py**, under the first two tests.',
      pattern: RUN_TESTS,
      check: '**1 error**: **ImportError: cannot import name \'circular_speed_toy\' from \'src.gravity\'**. One failed import stops the whole file, so the old tests do not run either.',
    },
    {
      task: 'In **gravity.py**, write {{acceleration(r, bodies)}}: the sum of G m (r_body − r) ÷ |r_body − r|³ over a list of (position, mass) pairs. Add {{SUN = (np.array([0.0, 0.0]), 1.0)}}.',
      where: '**src/gravity.py**, under {{import numpy as np}}.',
      pattern: 'total = np.zeros(2)\nfor a in [np.array([1.0, 0.0]), np.array([0.0, 2.0])]:\n    total = total + a',
      patternNote: 'The lesson\'s "adding up". Each pair unpacks in the loop: {{for r_body, m in bodies:}}. G = 1.',
      check: '{{acceleration(np.array([3.0, 4.0]), [SUN])}} gives **[−0.024 −0.032]**, the lesson\'s worked example.',
      hints: ['{{d = r_body - r}}, then {{a = a + m * d / np.linalg.norm(d) ** 3}}.'],
      mistakes: [['**The signs come out positive: the probe flies away from the Sun**', 'You wrote {{r - r_body}}. The arrow points from the probe **to** the body.']],
    },
    {
      task: 'Write {{sun_only(t, s)}}: the rule f for a probe pulled by the Sun alone.',
      where: '**src/gravity.py**, under {{acceleration}}.',
      check: '{{sun_only(0, np.array([5.0, 0, 0, 0.4472]))}} gives **[0, 0.4472, −0.04, 0]** (1 ÷ 5² = 0.04).',
      hints: ['{{return np.concatenate([s[2:], acceleration(s[:2], [SUN])])}}'],
    },
    {
      task: 'Write {{circular_speed_toy(r)}} and {{orbit_drift(r, v, dt, steps)}}: start at (r, 0) moving sideways at v, take that many {{rk4_step}}s, return the largest change in radius.',
      where: '**src/gravity.py**. Import {{rk4_step}} from {{src.solvers}}. Keep the parameter names exactly: the test calls them by name.',
      patternNote: 'The solver interface only returns the end, and the drift needs every step, so loop over {{rk4_step}} yourself and keep {{worst = max(worst, ...)}}.',
      check: '{{orbit_drift(5.0, np.sqrt(0.2), 0.01, 7000)}} is about **1.2e-13**; with 0.447 it is **0.00954**, the lesson\'s dip.',
      hints: ['{{return np.sqrt(1.0 / r)}} for the speed.', 'Inside the loop: {{s = rk4_step(sun_only, t, s, dt)}}, {{t = t + dt}}, {{worst = max(worst, abs(np.linalg.norm(s[:2]) - r))}}.'],
      mistakes: [['**test_exact_circular_speed_keeps_the_radius fails with about 0.056**', 'You used {{euler_step}}. Euler spirals out; the test expects RK4.']],
    },
    {
      task: 'Add a placeholder {{turn_angle(v, rp, m)}} that raises {{NotImplementedError}}, then run the tests.',
      where: '**src/gravity.py**, at the bottom. The test file imports it now, but step 8 writes it.',
      pattern: RUN_TESTS,
      check: '**5 passed, 1 failed**: the turn-angle test, with NotImplementedError. Its fourth new test needs {{turn_angle}}, which is step 8. Step 8 turns it green.',
    },
    gitSave('Step 6: gravity and the orbit tests'),
  ],
  // Step 7: measure energy and angular momentum drift
  [
    {
      task: 'Write {{energy(s)}} = ½v² − 1/r and {{ang_mom(s)}} = x vy − y vx.',
      where: '**src/gravity.py**.',
      check: '{{energy(np.array([5.0, 0, 0, np.sqrt(0.2)]))}} is **−0.1** (lesson). For {{[1.0, 0, 0, 0.8]}}: energy **−0.68**, angular momentum **0.8**.',
      hints: ['{{return 0.5 * (s[2]**2 + s[3]**2) - 1 / np.hypot(s[0], s[1])}} and {{return s[0] * s[3] - s[1] * s[2]}}'],
    },
    {
      task: 'Add {{leapfrog_step(f, t, y, dt)}} to **solvers.py**: half kick, drift, half kick, for a state whose first half is positions and second half velocities.',
      where: '**src/solvers.py**, under {{rk4_step}}.',
      pattern: 'n = len(y) // 2\na = f(t, y)[n:]                     # the acceleration part of f\nv_half = y[n:] + dt / 2 * a\npos = y[:n] + dt * v_half',
      patternNote: 'Then the second half kick needs the acceleration at the **new** position: {{f(t + dt, np.concatenate([pos, v_half]))[n:]}}. Return {{np.concatenate([pos, v_half + dt / 2 * a_new])}}.',
      check: 'The lesson\'s spring: with {{f = lambda t, y: np.array([y[1], -y[0]])}}, {{leapfrog_step(f, 0, np.array([1.0, 0.0]), 0.1)}} gives **[0.995, −0.09975]**.',
    },
    {
      task: 'Write {{drift_history(step, s0, dt, steps)}}: run any step function and return two arrays, the energy drift and the angular-momentum drift after every step, each as a fraction of the start: (E − E₀) ÷ |E₀|.',
      where: '**src/gravity.py**. Use {{sun_only}} as the rule.',
      check: 'Checked by the next task.',
    },
    {
      task: 'Under {{if __name__ == \'__main__\':}} in **gravity.py**, run all three steppers for 100 orbits of the orbit from (1, 0) at speed 0.8, dt = 0.01, and print the final drifts.',
      where: 'One orbit is T = 2π a^1.5 with a = 1 ÷ (2 − 0.8²) = **3.9616**, so 100 orbits is {{round(100 * T / 0.01)}} = **39,616** steps. Run {{python -m src.gravity}} (a few seconds).',
      check: 'Euler: energy **+0.888**, L **+0.756** (it has spiralled out to r ≈ 11.8). RK4: energy **−3.4e-07**, L **−8.1e-08**, growing steadily. Leapfrog: energy ends at about **6e-12** but swings up to **2.1e-04** inside each orbit, and L does not change at all.',
      mistakes: [['**Euler gains energy, and you expected it to lose some**', 'Yours is right. Euler adds energy on an orbit: E goes from −0.68 towards 0, which is why the orbit grows. Write "Euler gains energy steadily" in your README.']],
    },
    {
      task: 'Plot |energy drift| against time for the three steppers on a log y axis, and save **figures/drift.png**. Then add the three numbers to **README.md** as fractions of the start.',
      where: 'Same block; {{plt.semilogy}}. Start README.md with a heading **Energy drift** if it does not exist.',
      check: 'Euler climbs to near 1, RK4 rises in a straight slope, leapfrog jumps up and down around 1e-4 without rising.',
    },
    gitSave('Step 7: energy and angular momentum drift', 'git add src/ figures/ README.md'),
  ],
  // Step 8: verify the turn angle before building the flyby
  [
    {
      task: 'Replace the placeholder with the real {{turn_angle(v, rp, m)}}: the lesson\'s formula, in degrees.',
      where: '**src/gravity.py**.',
      pattern: RUN_TESTS,
      check: 'The three cases give **92.25**, **49.64** and **30.93**. The tests: **6 passed**.',
      hints: ['sin(δ/2) = 1 ÷ (1 + r_p v² ÷ m), so δ = 2 × arcsin(that).', '{{return np.degrees(2 * np.arcsin(1 / (1 + rp * v**2 / m)))}}'],
      mistakes: [['**About 46, 25 and 15**', 'You forgot the 2: arcsin gives δ/2.']],
    },
    {
      task: 'Write {{simulated_turn(v, rp, m, start=20.0, dt=0.01)}}: a planet of mass m at the origin, no Sun. Start the probe 20 units to the left, heading right at v, offset sideways so its closest pass is rp. Run {{rk4}} and return the angle of the final velocity in degrees.',
      where: '**src/gravity.py**. Import {{rk4}} too.',
      pattern: 'planet = [(np.array([0.0, 0.0]), m)]\nf = lambda t, s: np.concatenate([s[2:], acceleration(s[:2], planet)])',
      patternNote: 'The sideways offset that gives closest distance rp comes from energy and angular momentum: **b = rp × √(1 + 2m ÷ (rp v²))**. Start at [−start, b, v, 0], run for {{2 * start / v}}, and take {{np.degrees(np.arctan2(vy, vx))}}.',
      check: 'Turned away by **93.15°**, **49.94°** and **31.13°**: within **0.9°** of the formula, inside the guide\'s 2°. The angle comes out negative (the probe bends downwards); compare its size.',
      mistakes: [['**About 1° too much on all three is a bug?**', 'No: you start 20 units away, where the planet already pulls a little. Start at 50 and case 1 becomes 92.61°.']],
    },
    {
      task: 'Write the three pairs, formula and simulation, as a table in **README.md**, with a line saying the Sun was off.',
      where: '**README.md**, a heading **Turn angle**.',
      check: 'Three rows: 92.25 / 93.15, 49.64 / 49.94, 30.93 / 31.13.',
    },
    gitSave('Step 8: turn angle checked', 'git add src/ README.md'),
  ],
  // Step 9: build the flyby and check the speed gain
  [
    {
      task: 'Add {{planet_velocity(r, t, phase=0.0)}} to **flyby.py**, next to {{planet_position}}.',
      where: '**src/flyby.py**.',
      patternNote: 'Speed r^-0.5, at right angles to the position: [−sin, cos] of the same angle.',
      check: '{{planet_velocity(5.203, 0.0)}} gives **[0, 0.4384]**: Jupiter\'s speed, so the gain limit is **0.877**.',
      hints: ['{{return r**-0.5 * np.stack([-np.sin(angle), np.cos(angle)], axis=-1)}}'],
    },
    {
      task: 'Write {{pull(t, s, bodies_on_rails)}}: the rule f for a probe pulled by the Sun and by planets on rails. Each planet is a (radius, phase, mass) triple, placed with {{planet_position}} at time t. Add {{M_PLANET = 0.01}}.',
      where: '**src/flyby.py**. Import {{acceleration}} and {{SUN}} from {{src.gravity}}.',
      patternNote: '0.01 is a toy Jupiter, about ten times the real mass ratio, so flybys are wide enough for a fixed step. The planet is only read from the clock, never pushed: that is "on rails".',
      check: '{{pull(0, np.array([5.703, 0, 0, 0]), [(5.203, 0.0, 0.01)])}} gives an x acceleration of **−0.07075** (Sun 0.03075 plus planet 0.04).',
      hints: ['{{bodies = [SUN] + [(planet_position(r, t, ph), m) for r, ph, m in bodies_on_rails]}}, then return {{np.concatenate([s[2:], acceleration(s[:2], bodies)])}}.'],
    },
    {
      task: 'Write {{flyby(w, b, r=5.203, m=M_PLANET, start=0.5, dt=0.001)}}. Start the probe 0.5 ahead of the planet and b to the outside, moving at w towards it in the planet\'s frame. Step until it is as far from the planet as it started. Return the speeds before and after in both frames.',
      where: '**src/flyby.py**. Start: position {{planet_position(r, 0.0) + np.array([b, start])}}, velocity {{planet_velocity(r, 0.0) + np.array([0.0, -w])}}.',
      pattern: "d = d_start\nwhile d <= d_start or t < 0.5:      # 'or t < 0.5' lets it get going first\n    s = rk4_step(f, t, s, dt)\n    t = t + dt\n    d = np.linalg.norm(s[:2] - planet_position(r, t))",
      patternNote: "Return a dictionary: {{'sun_in'}} and {{'sun_out'}} (the length of the velocity), {{'planet_in'}} (= w) and {{'planet_out'}} (length of velocity minus {{planet_velocity(r, t)}}), and {{'closest'}}. Use {{f = lambda t, s: pull(t, s, [(r, 0.0, m)])}}.",
      check: '{{flyby(0.3, 0.1)}}: Sun frame **0.138 → 0.647** (gain **0.508**, below 0.877); planet frame **0.300 → 0.308** (2.7%); closest **0.043**.',
      mistakes: [
        ['**Planet frame drops from 0.300 to about 0.212**', 'You left the Sun out. The planet\'s circle is bent by the Sun, so the probe must feel the Sun too.'],
        ['**A gain of about 24, far above 0.877**', 'With b = 0.02 the probe passes 0.0005 from the centre and dt = 0.001 is far too big there: the step invents energy. Keep b at 0.05 or more.'],
      ],
    },
    {
      task: 'The guide gives no test code for this step, so write the two checks yourself and run all the tests.',
      where: 'Bottom of **tests/test_ode.py**.',
      pattern: "from src.flyby import flyby, planet_velocity\n\ndef test_planet_frame_speed_is_unchanged():\n    for b in [0.05, 0.1, 0.2]:\n        r = flyby(w=0.3, b=b)\n        assert abs(r['planet_out'] - r['planet_in']) / r['planet_in'] < 0.05\n\ndef test_gain_is_positive_and_below_twice_the_planet_speed():\n    U = np.linalg.norm(planet_velocity(5.203, 0.0))\n    for b in [0.05, 0.1, 0.2]:\n        r = flyby(w=0.3, b=b)\n        assert 0 < r['sun_out'] - r['sun_in'] < 2 * U",
      patternNote: 'Copy it. The tolerance you state is **5%**: the Sun\'s pull changes the planet-frame speed by up to 2.7% over these flybys.',
      check: '**8 passed** (2 + 4 + your 2), in a few seconds. The planet-frame changes are 0.9%, 2.7% and 1.6%; the gains 0.580, 0.508 and 0.349.',
    },
    gitSave('Step 9: flyby and speed gain'),
  ],
  // Step 10: search for a launch that reaches the target
  [
    {
      task: 'Make the gravity rules work for many probes at once: a state of shape (n, 4) as well as (4,).',
      where: '**src/gravity.py** ({{acceleration}}, {{sun_only}}) and **src/flyby.py** ({{pull}}).',
      pattern: "s[..., :2]                                        # the first two numbers of every row\nnp.linalg.norm(d, axis=-1, keepdims=True)         # one length per row\nnp.concatenate([a, b], axis=-1)                  # join along each row",
      patternNote: '{{...}} means "all the rows, however many". In {{acceleration}} start from {{np.zeros_like(r)}}. These work for one probe too, so nothing else breaks.',
      check: '{{sun_only(0, np.array([[1.0, 0, 0, 1], [2, 0, 0, 0.5]]))}} gives two rows, **[0, 1, −1, 0]** and **[0, 0.5, −0.25, 0]**. The tests still say **8 passed**.',
    },
    {
      task: 'In **search.py**, write {{launch_states(speeds, tilts_deg)}}: one row per launch, from (1, 0), with the velocity tilted outward from straight sideways.',
      where: '**src/search.py**.',
      patternNote: 'The lesson\'s launch: velocity = speed × (sin tilt, cos tilt). Return rows [1, 0, vx, vy].',
      check: '{{launch_states(np.array([1.3]), np.array([0.0]))}} gives **[[1, 0, 0, 1.3]]**.',
      hints: ['{{a = np.radians(tilts_deg)}}, then {{np.stack([np.ones_like(a), np.zeros_like(a), speeds * np.sin(a), speeds * np.cos(a)], axis=-1)}}.'],
    },
    {
      task: 'Write {{arrival_angles(speeds, tilts_deg, R=5.2, t_end=20.0, dt=0.01)}}: fly all launches together and record the angle round the Sun where each first reaches distance R (nan if never).',
      where: '**src/search.py**. Loop over {{rk4_step(sun_only, t, s, dt)}}.',
      pattern: "seen = np.full(n, np.nan)\n# each step:\nnew = np.isnan(seen) & (size >= limit)       # crossing for the first time\nseen[new] = value[new]",
      patternNote: 'The angle is {{np.degrees(np.arctan2(y, x)) % 360}}. The target is at **180°**.',
      check: 'Speed 1.30, tilt 0: **168.0°** (short of the target). 1.31: **159.3°**. 1.29: **nan** (never gets there).',
    },
    {
      task: 'Sweep the grid: speeds 1.20 to 1.60 in steps of 0.01, tilts −30° to 30° in steps of 2°. A hit is within 5° of 180°. Plot the hits and save **figures/window.png**.',
      where: 'The {{if __name__ == \'__main__\':}} block. Build the grid with {{np.repeat}} and {{np.tile}}. Run {{python -m src.search}}.',
      check: '1271 launches in about a second. **965** reach 5.2, **44** hit: a thin curved band. The cheapest grid hit is speed **1.30**, at tilt **−6°** or **−4°**.',
      mistakes: [['**No hits at all**', 'Check the angle is in degrees and taken with {{% 360}}: arctan2 gives −180 to 180, so 180 sits right on the edge.']],
    },
    {
      task: 'Refine with bisection: at tilt 0, find the smallest speed that still reaches 5.2. Write it as {{cheapest_speed(lo=1.2, hi=1.4)}}.',
      where: '**src/search.py**. 30 halvings; give it {{t_end=40.0}} so slow launches have time.',
      patternNote: 'Project 3\'s bisection: if the middle never arrives (nan), it becomes the new {{lo}}; otherwise the new {{hi}}.',
      check: '**1.2952**: the lesson\'s exact answer. The rocket must add 0.295 to Earth\'s own speed.',
    },
    gitSave('Step 10: launch window search', 'git add src/ figures/'),
  ],
  // Step 11: fly the whole mission
  [
    {
      task: 'Put the four outer planets on rails: their masses and their starting angles, a toy alignment like 1977\'s.',
      where: '**src/search.py**, under the step 10 code.',
      pattern: "OUTER = ['Jupiter', 'Saturn', 'Uranus', 'Neptune']\nMASSES = {'Jupiter': 0.01, 'Saturn': 0.003, 'Uranus': 0.0004, 'Neptune': 0.0005}\nPHASES = {'Jupiter': 1.861738, 'Saturn': -3.915162, 'Uranus': -3.340990, 'Neptune': -2.901019}",
      patternNote: 'Copy these exactly, all six decimals. The masses are about ten times the real ones, like step 9. The angles (radians, at launch date 0) were found by working backwards from a launch at 1.33, so a four-planet chain exists; your search has to find it. Round them and the chain breaks.',
      check: 'Nothing to run yet.',
    },
    {
      task: 'Write {{fly_mission(speeds, dates, shift=0.0, t_end=170.0, dt=0.01)}}: many launches at once, each from Earth on its date, straight sideways. Record each launch\'s closest distance to each planet, and when.',
      where: '**src/search.py**. Earth is at angle {{date}} on its launch date, so a launch starts at {{[cos d, sin d]}} with velocity {{speed × [−sin d, cos d]}}.',
      pattern: "rails = [(RADII[n], PHASES[n] + RADII[n]**-1.5 * (dates + shift), MASSES[n]) for n in OUTER]\nf = lambda t, s: pull(t, s, rails)",
      patternNote: 'Launching later means every planet has moved on: that is the {{dates}} term. Each step, for each planet k, keep the smaller of the old closest distance and the new one, with {{np.where}}, as in step 10. Return {{closest, when}}, both of shape (n, 4).',
      check: 'Checked by the next task.',
    },
    {
      task: 'Fly the reference launch: speed 1.33 on date 0.',
      where: '{{fly_mission(np.array([1.33]), np.array([0.0]))}} in the {{if __name__}} block. A few seconds.',
      check: 'Closest: Jupiter **0.346**, Saturn **0.316**, Uranus **0.071**, Neptune under **0.01**, at t = **9.07**, **23.22**, **73.42**, **157.71**: Neptune after **25.1 years** (t ÷ 2π). Without the planets, 1.33 only reaches **7.65**; reaching Neptune alone needs **1.391**.',
      mistakes: [['**Neptune is missed by about 0.6**', 'Your PHASES are rounded. Use all six decimals: four flybys in a row magnify a tiny change.']],
    },
    {
      task: 'Search over launch date and speed: dates −0.3 to 0.3 toy units (about ±17 days), speeds 1.32 to 1.34, 21 of each. Count the launches within 0.5 of all four planets, in order.',
      where: 'Same block, with {{np.meshgrid}}. 441 launches together, about 15 seconds.',
      check: '**236** pass Jupiter, **25** also Saturn, **2** also Uranus, and only **1** reaches Neptune too: the centre, 1.33 on date 0. The window is a thin line in date and speed.',
      hints: ["{{ok = (closest < 0.5).all(axis=1) & (np.diff(when, axis=1) > 0).all(axis=1)}}"],
    },
    {
      task: 'Report what the flybys gave: the orbital energy E = ½v² − 1/r between flybys, and the launch speed that would have given the same energy, √(2(E + 1)).',
      where: 'Fly the one launch again with your own {{rk4_step}} loop and record the state. Read it at t = 16, 48, 115 and 160 (after each flyby).',
      check: 'At launch E = **−0.1155**. After Jupiter **−0.0524**, Saturn **−0.0327**, Uranus **−0.0206**, Neptune **−0.0186**. As launch speeds: 1.3766, 1.3909, 1.3996, **1.4010**. So the flybys were worth **0.071** of launch speed (about 2.1 km/s); the rocket gave 0.33.',
      mistakes: [['**Speed before and after each flyby gives odd, even negative gains**', 'The Sun slows the probe as it climbs, so speed alone mixes both effects. Energy separates them.']],
    },
    {
      task: 'Shift the planets by three months and fly the same launch.',
      where: '{{shift = 2 * np.pi * 0.25}} (a quarter of a year in toy time).',
      check: 'Jupiter still **0.96** away, but Saturn **1.86**, Uranus **9.83**, Neptune **20.99**: the mission fails completely.',
    },
    gitSave('Step 11: the whole mission'),
  ],
  // Step 12: build the 3D viewer
  [
    {
      task: 'In **viewer.py**, under {{if __name__ == \'__main__\':}}, open a window with the Sun, Jupiter and the probe, and write {{relaunch()}}, which puts the probe at step 9\'s starting point.',
      where: '**src/viewer.py**, at the bottom; {{build_scene}} stays for **main.py**. Keep {{probe.state}}, {{probe.t}} and {{probe.aim}} (degrees, starting at 0) on the probe.',
      patternNote: 'The start is {{flyby}}\'s: w = 0.3, b = 0.1, but the planet-frame velocity is turned by the aim: {{0.3 * np.array([np.sin(a), -np.cos(a)])}} with {{a = np.radians(probe.aim)}}. At aim 0 it is exactly {{flyby(0.3, 0.1)}}.',
      check: 'Run {{python -m src.viewer}}: the probe sits 0.5 ahead of Jupiter. Nothing moves yet.',
    },
    {
      task: 'In {{update()}}, take 20 physics steps of dt = 0.001 per frame and move the Sun-frame positions onto the screen.',
      where: 'Same block, above {{app.run()}}.',
      pattern: 'def update():\n    for _ in range(20):\n        ball.state = rk4_step(f, ball.t, ball.state, 0.001)\n        ball.t += 0.001\n    ball.x, ball.z = ball.state[0], ball.state[1]',
      patternNote: 'Same fixed step as the tests, so the screen shows the numbers you tested. Move Jupiter with {{planet_position(5.203, probe.t)}}. Point the camera at Jupiter: the flyby happens within half a unit.',
      check: 'The probe falls towards Jupiter, whips round it and leaves in a few seconds.',
    },
    {
      task: 'Give the probe a trail: keep the last 150 positions as small spheres, the newest solid, the oldest almost see-through.',
      where: 'Inside {{update()}}; the list {{trail = []}} above it.',
      pattern: 'readings.append(value)\nif len(readings) > 5:\n    destroy(readings.pop(0))   # Ursina: remove the oldest from the screen too',
      patternNote: 'The lesson\'s fade: point i of N gets alpha (i + 1) ÷ N, {{color.rgba(1, 1, 1, alpha)}} (newer Ursina versions use 0-1; older ones 0-255).',
      check: 'A fading curve behind the probe, about 150 dots long.',
      mistakes: [['**It gets slower and slower**', 'You never remove the old spheres. {{destroy()}} them when they leave the list.']],
    },
    {
      task: 'Show both speeds on screen: Sun frame and planet frame.',
      where: 'A {{Text}} made once, above {{update()}}; its {{.text}} changed inside.',
      check: 'At aim 0: Sun frame **0.138** before, **0.647** after; planet frame **0.300** before, **0.308** after. One jumps, the other barely moves.',
    },
    {
      task: 'Let the arrow keys turn the aim by 2° and relaunch.',
      where: '{{def input(key):}} in the same block.',
      pattern: "def input(key):\n    if key == 'up arrow':\n        lamp.level += 1",
      patternNote: "{{'left arrow'}} adds 2 to {{probe.aim}}, {{'right arrow'}} takes 2 away; both then call {{relaunch()}}, which also clears the trail and sets {{probe.t = 0}}.",
      check: 'Fifteen presses of one arrow: aim **30°**. Each relaunch shows a different bend and a different Sun-frame gain.',
    },
    gitSave('Step 12: 3D flyby viewer'),
  ],
  // Step 13: write it up
  [
    {
      task: 'Give the README its sections: Question, Method, Verification, Results, Limits. Move the drift and turn-angle notes under Verification.',
      where: '**README.md**.',
      pattern: '## Question\n\nCan a probe reach Neptune on the fuel for Jupiter, using flybys?\n\n## Method\n\n...',
      check: 'On GitHub each heading shows large and bold.',
    },
    {
      task: 'Under Verification, put the central table: the three measured orders, with the convergence picture.',
      where: '**README.md**, **Verification**.',
      pattern: '| method | order wanted | slope measured |\n|---|---|---|\n| Euler | 1 | 1.018 |\n\n![Convergence](figures/convergence.png)',
      check: 'Three rows: Euler **1.018**, midpoint **2.032**, RK4 **4.035**.',
    },
    {
      task: 'Also under Verification: the adaptive step (150 steps and 1896 calls against 20,000 for fixed RK4, with **figures/stepsize.png**), the drift table for three solvers (**figures/drift.png**), the turn angles, and **8 passed**.',
      where: '**README.md**, **Verification**, one short paragraph each.',
      check: 'The drift sentence says Euler **gains** energy (+0.888), RK4 drifts slowly (−3.4e-07), leapfrog swings without a trend.',
    },
    {
      task: 'Under Results: the launch window map and the mission, with real units.',
      where: '**README.md**, **Results**. One toy speed unit is 29.78 km/s; one toy time unit is 58.1 days.',
      check: 'Cheapest launch to 5.2: 1.2952 (**38.6 km/s** from the Sun, 8.8 km/s more than Earth). Mission: launch 1.33, flybys worth 0.071 (**2.1 km/s**), Neptune after **25.1 years**; three months late, it misses.',
    },
    {
      task: 'Write the Limits in plain words.',
      where: '**README.md**, **Limits**.',
      check: 'At least: planets on rails, on circles, in one plane; toy units; planet masses about ten times real; no relativity; the step 9 and 12 flyby has one planet; the alignment was worked out backwards, not taken from real dates.',
    },
    {
      task: 'Add a screenshot of the viewer and docstrings to the solvers.',
      where: 'Run {{python -m src.viewer}}, screenshot (Win + Shift + S), save as **figures/viewer.png** and link it. In **solvers.py**, one docstring per solver: inputs, output, units.',
      pattern: 'def area(r):\n    """Area of a circle of radius r in metres. Returns square metres."""',
      check: 'The README on GitHub shows the picture. {{help(rk4)}} prints your docstring.',
    },
    gitSave('Step 13: README write-up', 'git add README.md figures/ src/'),
  ],
];
