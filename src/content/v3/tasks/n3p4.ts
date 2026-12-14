/**
 * Build tasks for project n3p4 (The Drug Is Losing): TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Every number in a check was computed with a Python reference solution
 * (numpy 2.5, scipy 1.18, the code in the last hints) and is re-checked in tests/tasks_n3p4.test.ts.
 *
 * The cards fix the parameters the guide leaves open, so every check can be reproduced:
 * half-life 4 h, a low dose of 2 mg/L every 8 h, MICs 1 and 16 mg/L, kmax = 1.6 per hour (the lessons' numbers, with a lower dose);
 * for the stiffness steps, a "drip" model whose drug clears at 1,000 per hour.
 * Step 3 adds placeholder functions to src/stiff.py, because tests/test_bug.py imports them from the start.
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const GIT = (msg: string, files = 'src/ tests/'): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'The terminal, in the project folder (the one with **.venv** in it).',
  pattern: `git add ${files}\ngit commit -m "${msg}"\ngit push`,
  check: '{{git status}} afterwards says **nothing to commit**. **.venv** must never be added.',
});

export const TASKS: BuildTask[][] = [
  // Step 1: put the colony on screen
  [
    {
      task: 'Make the project files: a folder **src** with the eight files from the guide\'s list, a folder **tests** with an empty {{test_bug.py}}, and an empty folder **figures**.',
      where: 'A new project folder, **drug-is-losing**, with its own **.venv** switched on, as in earlier projects.',
      pattern: 'mkdir src tests figures\ntouch src/__init__.py src/growth.py src/pk.py src/stiff.py src/schedule.py src/sensitivity.py src/viewer.py src/main.py tests/test_bug.py',
      patternNote: 'Pure setup, copy it.',
      check: '{{ls src}} lists **__init__.py growth.py main.py pk.py schedule.py sensitivity.py stiff.py viewer.py**. Your prompt starts with **(.venv)**.',
    },
    {
      task: 'Install the packages for this project.',
      where: 'The terminal, with **(.venv)** showing.',
      pattern: 'pip install numpy scipy pytest matplotlib pyvista',
      patternNote: 'Pure setup, copy it.',
      check: '{{python -c "import scipy, pyvista; print(\'ok\')"}} prints **ok**.',
    },
    {
      task: 'In **viewer.py**, write {{add_dish(pl)}}: a flat, see-through disc of radius 10 that the colony sits on.',
      where: '**src/viewer.py**: imports on lines 1 and 2, then {{RNG = np.random.default_rng(0)}} and {{DISH_RADIUS = 10.0}}, then the function.',
      pattern: "coin = pv.Cylinder(center=(0, 0, 0), direction=(0, 0, 1), radius=1.2, height=0.2)\npl.add_mesh(coin, color='gold')",
      patternNote: 'A coin is a short cylinder standing on its end (direction z). Your dish is the same shape: radius {{DISH_RADIUS}}, height 0.5, centred at z = −0.25 so its top is at z = 0, light grey with {{opacity=0.4}}.',
      check: 'Nothing to see yet: the window comes in task 5.',
      hints: ['{{import numpy as np}} and {{import pyvista as pv}} at the top.', "{{dish = pv.Cylinder(center=(0, 0, -0.25), direction=(0, 0, 1), radius=DISH_RADIUS, height=0.5)}} then {{pl.add_mesh(dish, color='lightgrey', opacity=0.4)}}."],
    },
    {
      task: 'Write {{grow_unbounded(start=20, doublings=12, every_ms=1000)}}: a cloud of 20 dots on the dish that doubles on a timer, every dot getting a slightly shifted twin, with nothing to stop it.',
      where: '**src/viewer.py**, under {{add_dish}}.',
      pattern: "rng = np.random.default_rng(0)\npts = rng.normal(0, 1, size=(10, 3))\npl = pv.Plotter()\ncloud = pl.add_points(pts, color='lime', point_size=6)\n\ndef tick(step):\n    global pts, cloud\n    pts = np.vstack([pts, pts + rng.normal(0, 0.3, size=pts.shape)])\n    pl.remove_actor(cloud)\n    cloud = pl.add_points(pts, color='lime', point_size=6)\n\npl.add_timer_event(max_steps=12, duration=1000, callback=tick)\npl.show()",
      patternNote: 'The lesson\'s example. Inside a function, {{global}} does not work, so keep {{pts}} and the cloud in a small dictionary, {{state}}, that {{tick}} can change. Squash the cloud flat with {{* [1, 1, 0.2]}} and lift it to z = 0.5 so it lies on the dish. Shift each twin by {{RNG.normal(0, 1, ...)}}, a bigger nudge than the example, so the cloud spreads. Print the count in {{tick}}.',
      check: 'Nothing to run yet; the next task opens the window.',
      hints: ["Start: {{pl = pv.Plotter()}}, {{add_dish(pl)}}, {{state = {'pts': RNG.normal(0, 1, size=(start, 3)) * [1, 1, 0.2] + [0, 0, 0.5]}}}, {{state['actor'] = pl.add_points(state['pts'], color='lime', point_size=4)}}.", "In {{tick(step)}}: {{pts = state['pts']}}, {{twins = pts + RNG.normal(0, 1, size=pts.shape) * [1, 1, 0.2]}}, {{state['pts'] = np.vstack([pts, twins])}}, swap the actor as in the pattern, {{pl.add_text(f'cells: {len(state[\"pts\"])}', name='count')}}, {{print(len(state['pts']))}}. After {{tick}}: {{pl.add_timer_event(max_steps=doublings, duration=every_ms, callback=tick)}} and {{pl.show()}}."],
      mistakes: [
        ['**UnboundLocalError: cannot access local variable \'pts\'**', '{{tick}} assigns to {{pts}}, so Python treats it as a new local name. Keep it in the {{state}} dictionary and write {{state[\'pts\'] = ...}}.'],
        ['**The count text piles up into an unreadable smudge**', 'Without {{name=\'count\'}}, every {{add_text}} adds a new label on top of the old one. With a name, it replaces it.'],
      ],
    },
    {
      task: 'In **main.py**, import {{grow_unbounded}} and call it. Run it and watch the colony grow past the dish.',
      where: '**src/main.py**: the whole file is two lines for now.',
      pattern: 'from src.viewer import grow_unbounded\n\ngrow_unbounded()',
      patternNote: 'Pure setup, copy it.',
      check: '{{python -m src.main}} opens a grey disc with a small green cloud. Once a second the terminal prints **40, 80, 160, ...** and after 12 ticks **81920** (20 × 2¹²). By the end the cloud spills over the rim of the dish and has not slowed down at all: that is the wrong picture the carrying capacity will fix.',
      mistakes: [
        ['**ModuleNotFoundError: No module named \'src\'**', 'Run {{python -m src.main}} from the project folder, not {{python src/main.py}}.'],
        ['**The window opens, but nothing grows until you move the mouse**', 'Some systems only run timers while the window is active. Click once inside the window.'],
      ],
    },
    GIT('Step 1: unbounded colony on screen'),
  ],
  // Step 2: write the checks, starting with one strain
  [
    {
      task: 'Paste the guide\'s test code into the test file, and run it. It fails: nothing is written yet.',
      where: '**tests/test_bug.py**: the whole file is the code block from the guide. Run in the terminal, in the project folder.',
      pattern: 'python -m pytest -q tests/test_bug.py',
      check: '**1 error**: **ImportError: cannot import name \'logistic_exact\' from \'src.growth\'**. ImportError, not ModuleNotFoundError, because step 1 made **growth.py**; it is just empty. There are **four** tests: the first two are for step 3, the last two for steps 5 and 6.',
      mistakes: [['**no tests ran**', 'The file is not saved, or you are in the wrong folder.']],
    },
    {
      task: 'Read the first test and write down, as a comment at the top of **growth.py**, exactly what {{simulate_strains}} must accept and give back.',
      where: '**src/growth.py**, line 1, as a {{#}} comment.',
      check: 'Your comment says: arguments {{r}} (a list, one growth rate per strain), {{K}}, {{n0}} (a list), {{mutation}}, {{drug}} ({{None}} means no drug), {{t_end}}, {{dt}}; it returns one row per time, one column per strain, so {{out[-1][0]}} is strain 0 at the end.',
      hints: ['{{out[-1]}} is the last row: the end of the run. {{[0]}} picks the first strain in it.'],
    },
    {
      task: 'On paper: with r = 0.8 per hour, K = 1e9 and n0 = 1e6, when is the dish half full? And what does the exact formula give at t = 10 hours, the time the test checks?',
      check: 'Half full at **t = ln(999) ÷ 0.8 = 8.63 hours** (the lesson\'s answer; the guide\'s ln(1000) gives the same 8.6). At t = 10 h the formula gives **748,992,325** cells. With {{rtol=1e-6}} the test allows a gap of only about **749** cells.',
      hints: ['Set n = K/2 in the formula and solve for e^(rt), as in the lesson: e^(rt) = K/n0 − 1.'],
    },
    GIT('Step 2: tests for the logistic curve, fitness cost and stability', 'tests/'),
  ],
  // Step 3: write multi-strain growth with mutation
  [
    {
      task: 'Write {{logistic_exact(r, K, n0, t)}}: the exact formula from the lesson.',
      where: '**src/growth.py**, under {{import numpy as np}}.',
      pattern: 'def compound(p, rate, years):\n    g = np.exp(rate * years)\n    return p * g',
      patternNote: 'Work out e^(rt) once and use it twice: n = K × n0 × e^(rt) ÷ (K + n0 × (e^(rt) − 1)).',
      check: '{{python -c "from src.growth import logistic_exact; print(logistic_exact(0.8, 1e9, 1e6, 10.0))"}} prints **748992325.23...**. At t = 0 it gives **1000000.0**; at {{t = np.log(999) / 0.8}} it gives **500000000** (half of K).',
      hints: ['{{e = np.exp(r * t)}}', '{{return K * n0 * e / (K + n0 * (e - 1))}}'],
      mistakes: [['**It prints about 1e9 or 0**', 'A missing bracket around the bottom: {{K * n0 * e / K + n0 * (e - 1)}} divides by K only. The whole bottom needs brackets.']],
    },
    {
      task: 'Copy your RK4 step from Voyager into **growth.py** as {{rk4_step(f, t, y, dt)}}, where {{f(t, y)}} returns the rates as an array.',
      where: '**src/growth.py**, under {{logistic_exact}}.',
      pattern: 'k1 = f(t, y)\nk2 = f(t + dt / 2, y + dt / 2 * k1)\nk3 = f(t + dt / 2, y + dt / 2 * k2)\nk4 = f(t + dt, y + dt * k3)\nreturn y + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)',
      patternNote: 'This is the RK4 you built in Project 8, so you can copy it as it is. It works on arrays: one number per strain.',
      check: '{{rk4_step(lambda t, y: -y, 0.0, np.array([1.0]), 0.1)}} gives **[0.9048375]**. The true answer e^(−0.1) is 0.9048374: right to 7 digits in one step.',
      mistakes: [['**It gives [0.9]**', 'That is one Euler step. Check you return the weighted average of all four slopes, not just {{y + dt * k1}}.']],
    },
    {
      task: 'Write {{strain_rates(t, n, r, K, mutation, drug)}}: the growth of every strain at once, with one shared room, minus the drug\'s kill, plus mutation.',
      where: '**src/growth.py**, under {{rk4_step}}. {{n}} and {{r}} are NumPy arrays, one number per strain.',
      pattern: 'level = np.array([500.0, 20.0])\nfill = np.array([3.0, 1.0])\nroom = 1 - level.sum() / 1000     # one shared tank: use the TOTAL\nrate = fill * level * room',
      patternNote: 'Three parts. Growth: {{r * n * room}}, with room from the **total**. Drug: {{drug(t)}} gives a kill rate per strain; {{None}} means 0. Mutation: each strain sends μ × its cells to every other strain, which works out to {{mutation * (n.sum() - len(n) * n)}}. For two strains that is μ × (other − self): the lesson\'s swap.',
      check: "With {{n = np.array([6e8, 2e8])}}, {{r = np.array([0.8, 0.7])}}, {{K = 1e9}}, no mutation, no drug: **[9.6e7, 2.8e7]**, the lesson's board. With {{n = np.array([5e8, 0.0])}} and {{mutation=1e-6}}: **[199999500, 500]**: 500 cells per hour move across.",
      hints: ['{{room = 1 - n.sum() / K}} and {{kill = 0.0 if drug is None else drug(t)}}.', '{{return r * n * room - kill * n + mutation * (n.sum() - len(n) * n)}}'],
      mistakes: [['**Two strains together grow to 2e9**', 'You used each strain\'s own count, {{1 - n / K}}. The dish is shared: {{n.sum()}}.']],
    },
    {
      task: 'Write {{simulate_strains(r, K, n0, mutation, drug, t_end, dt)}}: step {{strain_rates}} with {{rk4_step}} from 0 to {{t_end}}, keeping every row.',
      where: '**src/growth.py**, under {{strain_rates}}.',
      pattern: 'f = lambda t, y: cooling(t, y, room_temp)   # fixes the extra inputs\nrows = [y]\nfor i in range(round(t_end / dt)):\n    y = rk4_step(f, i * dt, y, dt)\n    rows.append(y)\nreturn np.array(rows)',
      patternNote: 'Turn {{r}} and {{n0}} into float arrays first. Use {{i * dt}} for the time, not {{t += dt}}: adding 0.1 again and again drifts, and in step 8 the doses must land on exact hours.',
      check: '{{simulate_strains([0.8], 1e9, [1e6], 0.0, None, 10.0, 0.01)}} has shape **(1001, 1)** and its last value is **748992325.20**: only 4 parts in 100 billion from the exact answer, even at dt = 0.01.',
      hints: ['{{r = np.array(r, dtype=float)}}, {{n = np.array(n0, dtype=float)}}, {{f = lambda t, y: strain_rates(t, y, r, K, mutation, drug)}}.', 'Then the loop from the pattern with {{n}}, and {{return np.array(out)}}.'],
      mistakes: [['**Shape (1000, 1)**', 'You did not store the starting row. Put {{n}} in the list before the loop.']],
    },
    {
      task: 'Give **stiff.py** two placeholder functions, so the test file can be imported before steps 5 and 6.',
      where: '**src/stiff.py**: the whole file, for now.',
      pattern: "def explicit_stability_limit(k):\n    raise NotImplementedError('step 5')\n\n\ndef implicit_step(y, k, dt):\n    raise NotImplementedError('step 6')",
      patternNote: 'Pure setup, copy it. The test file imports all four functions on line 3, so without these pytest stops before running anything, even with {{-k}}.',
      check: '{{python -c "import src.stiff"}} prints nothing (no error).',
      mistakes: [['**1 error: ImportError: cannot import name \'explicit_stability_limit\' from \'src.stiff\'**', 'That is what the next task gives without these placeholders. {{-k}} only chooses which tests run; the whole file still has to import.']],
    },
    {
      task: 'Run this step\'s two tests.',
      where: 'The terminal, in the project folder.',
      pattern: 'python -m pytest -q tests/test_bug.py -k "logistic or costs"',
      check: '**2 passed, 2 deselected**, after a few seconds (the first test takes 100,000 RK4 steps). Your RK4 is about **5 parts in 10¹⁵** from the exact answer at t = 10 h. Running the whole file instead gives **2 failed, 2 passed**: the failures are the placeholders, which is right.',
      mistakes: [['**test_single_strain fails with 748952936 against 748992325**', 'That is plain Euler: off by 39,389 cells, about **53 times** the 749 the test allows. Step with {{rk4_step}}.']],
    },
    {
      task: 'Two quick runs to see the shared room and mutation working.',
      where: 'A quick test in {{python}}, in the project folder.',
      check: '{{simulate_strains([0.8, 0.7], 1e9, [1e6, 1e6], 0.0, None, 40.0, 0.01)[-1]}} is about **[6.94e8, 3.06e8]**, adding up to **999,999,999.98**: the pair stops at K. Starting with no resistant cells, {{simulate_strains([0.8, 0.7], 1e9, [1e6, 0.0], 1e-6, None, 10.0, 0.01)[-1]}} has about **5,406** resistant cells after 10 hours, all made by mutation.',
      mistakes: [['**The total is 2e9 after 40 hours**', 'The capacity term uses each strain\'s own count. Use {{n.sum()}}.']],
    },
    GIT('Step 3: multi-strain growth with mutation, stepped with RK4'),
  ],
  // Step 4: add the drug
  [
    {
      task: 'Put the drug\'s numbers at the top of **pk.py**, with a comment citing where the half-life comes from.',
      where: '**src/pk.py**, under {{import numpy as np}} and {{import matplotlib.pyplot as plt}}.',
      pattern: 'HALF_LIFE = 4.0          # hours. Source: <the drug label or paper you read>\nK_ELIM = np.log(2) / HALF_LIFE\nDOSE = 2.0               # mg/L added by one dose\nEVERY = 8.0              # hours between doses: three a day\nMIC_SENSITIVE = 1.0      # mg/L\nMIC_RESISTANT = 16.0     # mg/L\nKMAX = 1.6               # per hour: 2 x r, so at the MIC killing cancels growth',
      patternNote: 'Copy these: every later check number uses them. A 4-hour half-life is typical of ciprofloxacin; look up and cite a real source for whichever drug you name. The dose is deliberately low, so the sensitive strain only just loses and the schedules in step 8 have something to decide.',
      check: '{{python -c "from src.pk import K_ELIM; print(K_ELIM)"}} prints **0.1732...**, the lesson\'s k for a 4-hour half-life.',
    },
    {
      task: 'Write {{dose_times(t_end, every=EVERY)}}: the hours at which a dose is given, from 0 up to (not including) {{t_end}}.',
      where: '**src/pk.py**, under the constants.',
      pattern: 'np.arange(0, 10, 3)     # [0 3 6 9]: start, stop (left out), step',
      check: '{{dose_times(24)}} is **[ 0.  8. 16.]**: three doses a day.',
      hints: ['{{return np.arange(0, t_end, every)}}'],
    },
    {
      task: 'Write {{concentration(t, times, dose=DOSE)}}: add up every dose already given, each decayed for the time since it went in.',
      where: '**src/pk.py**, under {{dose_times}}.',
      pattern: 'prices = np.array([3.0, 5.0, 8.0])\ncheap = prices[prices <= 5.0]      # [3. 5.]: keep only some entries',
      patternNote: 'Keep only the doses with time ≤ t. Each one is now {{dose * np.exp(-K_ELIM * (t - given))}}; sum them. Add a tiny {{+ 1e-9}} to t in the comparison, so a dose at exactly 8.0 counts even if t came out as 7.9999999999.',
      check: '{{times = dose_times(24)}}: {{concentration(4, times)}} is **1.0** (one half-life), {{concentration(7.99, times)}} about **0.501**, {{concentration(8.0, times)}} is **2.5** (0.5 left plus a new 2), and {{concentration(24, times)}} is **0.65625**.',
      hints: ['{{given = times[times <= t + 1e-9]}}', '{{return float(np.sum(dose * np.exp(-K_ELIM * (t - given))))}}'],
      mistakes: [['**concentration(8.0, times) is 0.5**', 'The dose at 8 h is not counted. Use {{<=}}, not {{<}}, and the {{+ 1e-9}}.']],
    },
    {
      task: 'Write {{kill_rate(c, mic, kmax=KMAX)}}: the lesson\'s kmax × x ÷ (1 + x), with x = c ÷ MIC.',
      where: '**src/pk.py**, under {{concentration}}.',
      check: '{{kill_rate(3, 1)}} is **1.2** (the lesson\'s answer). {{kill_rate(1, 1)}} is **0.8**: exactly r at the MIC. {{kill_rate(2.0, np.array([1.0, 16.0]))}} gives **[1.0667, 0.1778]**: one call, one kill rate per strain.',
      hints: ['{{x = c / mic}}', '{{return kmax * x / (1 + x)}}. No {{if}}s, so it works on arrays of MICs too.'],
    },
    {
      task: 'Write {{time_above(ts, cs, level)}}, then the {{__main__}} block: work out a day with three doses, plot it with both MIC lines, save the figure, and print the time above each MIC.',
      where: '**src/pk.py**: the function under {{kill_rate}}, then {{if __name__ == \'__main__\':}} at the bottom.',
      pattern: "plt.plot(times, conc, label='drug')\nplt.axhline(1.0, linestyle='--', label='MIC, ordinary')\nplt.axhline(16.0, linestyle='--', label='MIC, resistant')\nplt.legend(); plt.show()",
      patternNote: 'The lesson\'s plot. Sample 2,401 times from 0 to 24 h ({{np.linspace(0, 24, 2401)}}, a step of 0.01 h). Time above a level is the number of samples above it times the step. Save with {{plt.savefig(\'figures/concentration.png\')}} before {{plt.show()}}.',
      check: '{{python -m src.pk}} prints a peak of **2.625 mg/L** (just after the third dose), **14.86 h** of 24 above MIC 1 and **0.00 h** above MIC 16. The plot is a sawtooth that crosses the sensitive strain\'s line every dose and never comes near the resistant one: this dose cannot touch the resistant strain.',
      hints: ['{{dt = ts[1] - ts[0]}} and {{return float(np.sum(cs[:-1] > level) * dt)}}.', 'In the main block: {{times = dose_times(24.0)}}, {{ts = np.linspace(0, 24, 2401)}}, {{cs = np.array([concentration(t, times) for t in ts])}}, then the plot and three prints.'],
      mistakes: [
        ['**Above MIC 1 for all 24 h**', 'You kept the lesson\'s dose of 8 mg/L: it never falls below 2 mg/L. The later checks use {{DOSE = 2.0}}.'],
        ['**The saved figure is blank**', '{{plt.savefig}} must come before {{plt.show()}}: closing the window empties the figure.'],
      ],
    },
    {
      task: 'Start your README with the time above each MIC, and one sentence on why it matters.',
      where: '**README.md** in the project folder (new).',
      check: 'It says: **14.86 h of 24** above the sensitive MIC, **0 h** above the resistant MIC, and that dosing schedules are designed around time above MIC. It names the drug and cites the half-life source.',
    },
    GIT('Step 4: drug concentration and kill rate', 'src/ README.md figures/'),
  ],
  // Step 5: demonstrate stiffness and measure the limit
  [
    {
      task: 'On paper, derive the explicit Euler limit for y′ = −k y, and put it in numbers for k = 1,000 per hour.',
      check: 'One step multiplies y by (1 − k dt). It shrinks only while −1 < 1 − k dt < 1, so **dt < 2/k**. For k = 1,000: **0.002 h**, which is **7.2 seconds**. At dt = 0.0022 the multiplier is **−1.2**.',
    },
    {
      task: 'Replace the placeholder {{explicit_stability_limit(k)}} with the real one, and run the tests.',
      where: '**src/stiff.py**: replace the {{raise}} line. Leave {{implicit_step}} as a placeholder.',
      pattern: 'python -m pytest -q tests/test_bug.py',
      check: '**1 failed, 3 passed**. The failure is {{test_implicit_step_is_stable_at_a_huge_step}} with **NotImplementedError: step 6**: the next step\'s job.',
      hints: ['{{return 2.0 / k}}'],
      mistakes: [['**2 failed, 2 passed, both with NotImplementedError**', 'The {{raise}} line is still there above your {{return}}. Python stops at the {{raise}}: delete it.']],
    },
    {
      task: 'Confirm it with your own eyes: run explicit Euler on y′ = −1,000 y for 200 steps just below and just above the limit, and print where y ends up.',
      where: '**src/stiff.py**, a new {{if __name__ == \'__main__\':}} block at the bottom.',
      pattern: 'for factor in [0.9, 1.1]:\n    y, dt = 1.0, explicit_stability_limit(1000.0) * factor\n    for _ in range(200):\n        y = y + dt * (-1000.0 * y)\n    print(f\'dt = {dt:.4f}: y after 200 steps = {y:.3g}\')',
      patternNote: 'This is the test\'s own loop, so you can copy it.',
      check: '{{python -m src.stiff}} prints **dt = 0.0018: y after 200 steps = 4.15e-20** and **dt = 0.0022: y after 200 steps = 6.86e+15**. Ten percent either side of the limit: one decays to nothing, the other is 1.2²⁰⁰. Not slightly wrong: infinite.',
    },
    {
      task: 'Write the full model to measure: {{full_rates(y)}} for y = [sensitive, resistant, drug], with a drug given as a steady drip that clears in seconds.',
      where: '**src/stiff.py**, near the top: {{import numpy as np}}, {{from src.pk import kill_rate}}, four constants, then the function.',
      pattern: 'K_FAST = 1000.0      # per hour: this drug clears in seconds\nDRIP = 2000.0        # mg/L per hour, so the level settles at DRIP / K_FAST = 2 mg/L\nMU = 1e-6\nY0 = np.array([1e6, 1e3, 0.0])     # sensitive, resistant, drug',
      patternNote: 'Copy the constants. The drug obeys dc/dt = DRIP − K_FAST × c. The two strains are step 3\'s (r = 0.8 and 0.7, K = 1e9, shared room, mutation μ × (other − self)) minus {{kill_rate(c, 1.0)}} and {{kill_rate(c, 16.0)}}. Bacteria change over hours, the drug over seconds: a stiff pair.',
      check: '{{full_rates(Y0)}} is about **[799198, 700.3, 2000]**. At the start there is no drug yet, so only the last number, the drip, is large.',
      hints: ['{{s, q, c = y}}, {{room = 1 - (s + q) / 1e9}}.', '{{ds = 0.8 * s * room - kill_rate(c, 1.0) * s + MU * (q - s)}}, {{dq = 0.7 * q * room - kill_rate(c, 16.0) * q + MU * (s - q)}}, {{dc = DRIP - K_FAST * c}}, {{return np.array([ds, dq, dc])}}.'],
    },
    {
      task: 'Write {{euler_run(dt, t_end=24.0)}}: explicit Euler on {{full_rates}} from {{Y0}}. If anything becomes negative or not finite, stop and return {{None}}.',
      where: '**src/stiff.py**, under {{full_rates}}.',
      pattern: 'if not np.all(np.isfinite(v)) or np.any(v < 0):\n    return None          # blew up, or went below zero',
      check: '{{euler_run(0.0019)}} is about **[1409.6, 2.0127e8, 2.0]**: the sensitive strain is nearly gone, the resistant one took over. {{euler_run(0.0021)}} is **None**.',
      hints: ['{{y = Y0.copy()}}, then {{for _ in range(round(t_end / dt)):}} {{y = y + dt * full_rates(y)}} and the check. Return {{y}} at the end.'],
      mistakes: [['**Y0 has changed after one run**', 'You wrote {{y = Y0}} and then {{y += ...}}, which changes Y0 itself. Use {{Y0.copy()}}, or {{y = y + ...}}.']],
    },
    {
      task: 'Measure the largest stable step for the full model by bisection, and print it.',
      where: '**src/stiff.py**: a function {{largest_stable_step(lo=0.0, hi=0.004, t_end=24.0)}}, called in the main block.',
      pattern: 'lo, hi = 0.0, 100.0      # holds at lo, breaks at hi\nwhile hi - lo > 0.01:\n    mid = (lo + hi) / 2\n    if holds(mid):\n        lo = mid\n    else:\n        hi = mid\nprint(lo)',
      patternNote: 'The lesson\'s bisection. "Holds" is {{euler_run(mid, t_end) is not None}}. Stop when the gap is below 1e-6.',
      check: 'It prints **0.002**: exactly 2 ÷ K_FAST, the drug\'s limit, because the drug is the fastest thing in the model. Look at what happens right on the edge: {{euler_run(0.002)}} survives, but the drug flips between 0 and 4 every step and the sensitive strain ends at about **24 million** instead of about **1,400**. Stable is not the same as right.',
      mistakes: [['**It prints 0.004**', 'Your {{euler_run}} never returns None. Check that the negative test is inside the loop, after each step.']],
    },
    GIT('Step 5: explicit Euler stability limit, measured'),
  ],
  // Step 6: write the implicit solver
  [
    {
      task: 'Replace the placeholder {{implicit_step(y, k, dt)}} with the lesson\'s formula, and run all the tests.',
      where: '**src/stiff.py**, in place of the {{raise}} line.',
      pattern: 'python -m pytest -q tests/test_bug.py',
      check: '{{implicit_step(6, 4, 0.5)}} is **2.0** (the lesson\'s example). The tests give **4 passed**. At dt = 1.0, each step divides y by 1,001: after 200 steps it is too small to store, **0.0**.',
      hints: ['{{return y / (1 + k * dt)}}'],
    },
    {
      task: 'Write {{jacobian(f, y)}}: the table of slopes of {{full_rates}}, one column per input, by nudging one input at a time.',
      where: '**src/stiff.py**, under {{largest_stable_step}}.',
      pattern: 'base = cost(x)\nfor j in range(len(x)):\n    bumped = x.copy()\n    bumped[j] += h\n    slopes[:, j] = (cost(bumped) - base) / h',
      patternNote: 'Newton needs g′(z). With three unknowns, g′ is a 3 × 3 table: entry [i, j] is how rate i changes when input j moves. Use a nudge that fits the size of each input: {{h * max(abs(y[j]), 1.0)}} with {{h = 1e-7}}, because cells are in millions and the drug is about 2.',
      check: '{{jacobian(full_rates, Y0)}}: the last row is **[0, 0, −1000]** (the drug only depends on itself), and the top-left entry is about **0.798**: the sensitive strain\'s growth rate in a nearly empty dish.',
      hints: ['{{f0 = f(y)}}, {{J = np.zeros((len(y), len(y)))}}, then the loop with {{step = h * max(abs(y[j]), 1.0)}}.'],
    },
    {
      task: 'Write {{backward_euler_step(y, dt)}}: solve g(z) = z − y − dt × f(z) = 0 with Newton, starting from the explicit guess, giving up after 20 tries.',
      where: '**src/stiff.py**, under {{jacobian}}.',
      pattern: 'def newton(g, dg, z, tol=1e-12):\n    for _ in range(20):\n        jump = g(z) / dg(z)\n        z = z - jump\n        if abs(jump) < tol:\n            return z\n    raise RuntimeError(\'no convergence\')',
      patternNote: 'The lesson\'s Newton, the one from Project 3, made for three unknowns: g′ is the table {{np.eye(3) - dt * jacobian(full_rates, z)}}, and "divide by g′" becomes {{np.linalg.solve(table, g)}}. Stop when every jump is tiny compared with its own value: {{np.all(np.abs(jump) <= tol * np.maximum(np.abs(z), 1.0))}}, with {{tol=1e-10}}.',
      check: 'One step of a whole hour from the start, {{backward_euler_step(Y0, 1.0)}}, is about **[789300, 2092.9, 1.998]**. The drug is **2000 ÷ 1001 = 1.998**, already at its level, where explicit Euler at this step would explode.',
      hints: ['{{z = y + dt * full_rates(y)}} is the starting guess.', 'Inside the loop: {{g = z - y - dt * full_rates(z)}}, {{J = np.eye(len(y)) - dt * jacobian(full_rates, z)}}, {{jump = np.linalg.solve(J, g)}}, {{z = z - jump}}, then the stop test and {{return z}}.'],
      mistakes: [
        ['**RuntimeError: Newton did not converge**', 'Usually an absolute tolerance like {{abs(jump) < 1e-12}}: for a number in the hundreds of millions, rounding alone is bigger than that. Compare each jump with the size of its own value.'],
        ['**ValueError: operands could not be broadcast**', 'You divided {{g / J}}. With a table, use {{np.linalg.solve(J, g)}}.'],
      ],
    },
    {
      task: 'Write {{implicit_run(dt, t_end=24.0)}} like {{euler_run}}, but with {{backward_euler_step}}. Run it at dt = 1.0.',
      where: '**src/stiff.py**, under {{backward_euler_step}}.',
      check: '{{implicit_run(1.0)}} runs 24 steps without trouble: about **[1198, 6.74e8, 2.0]**. Stable at a step **500 times** the explicit limit. But a careful reference gives about **2.02e8** resistant cells, so this answer is more than **3 times** too big: stable, but not accurate.',
      hints: ['{{y = Y0.copy()}}, {{for _ in range(round(t_end / dt)): y = backward_euler_step(y, dt)}}, {{return y}}.'],
    },
    {
      task: 'Check the two solvers agree when the step is small enough for both, to within 1e-6.',
      where: 'The main block of **src/stiff.py**.',
      pattern: 'a, b = euler_run(1e-6, 0.1), implicit_run(1e-6, 0.1)\nprint(np.max(np.abs(a - b) / np.abs(b)))',
      patternNote: 'Both are first order, so they only agree to 1e-6 at a very small step. Over 24 hours that would be 24 million steps; over the first **0.1 h** it is 100,000, a few seconds.',
      check: 'It prints about **4.7e-07**: below 1e-6. At dt = 1e-5 over the same 0.1 h the gap is still about **4.7e-6**: ten times bigger step, ten times bigger gap, which is what first order means.',
      mistakes: [['**It takes minutes**', 'You ran it for 24 h, or 1 h. Keep t_end = 0.1.']],
    },
    {
      task: 'Race them at matched accuracy over the full 24 hours: error against a reference, number of steps, and time.',
      where: 'The main block of **src/stiff.py**. Add {{import time}} at the top.',
      pattern: "from scipy.integrate import solve_ivp\nref = solve_ivp(lambda t, y: full_rates(y), (0, 24), Y0, method='Radau', rtol=1e-10, atol=1e-9).y[:, -1]\nt0 = time.perf_counter()\ny = euler_run(0.0019)\ntook = time.perf_counter() - t0\nerr = np.max(np.abs(y[:2] - ref[:2]) / ref[:2])",
      patternNote: 'SciPy\'s own stiff solver, at a very tight tolerance, is the reference. Compare the two strains, not the drug. Do the same for {{implicit_run}} at dt = 0.0016 and dt = 0.04.',
      check: 'Errors are fixed numbers; your times depend on your computer. Explicit at dt = 0.0019: **12,632 steps, 0.39%**. Implicit at dt = 0.0016: **15,000 steps, 0.36%**, so at this accuracy it is slower (more steps, and each costs a Newton solve). Implicit at dt = 0.04: **600 steps, 9.4%**, which the explicit solver cannot do at all. Write your measured speed ratio for both cases in the README.',
      mistakes: [['**The implicit solver is slower and you think it is broken**', 'It is not. The step it saves only pays when the accuracy you need is looser than the explicit limit forces on you. Report that honestly.']],
    },
    {
      task: 'Run all the tests once more.',
      pattern: 'python -m pytest -q tests/test_bug.py',
      check: '**4 passed**.',
    },
    GIT('Step 6: implicit solver, checked against explicit, and timed'),
  ],
  // Step 7: side lab, predator and prey
  [
    {
      task: 'Write the Lotka-Volterra rates as {{lotka_volterra(t, state, K=np.inf)}}, with the lesson\'s four numbers as constants.',
      where: '**src/growth.py**, under {{simulate_strains}}: {{ALPHA, BETA, GAMMA, DELTA = 1.0, 0.1, 1.5, 0.075}}, then the function.',
      pattern: 'def cooling(t, state):\n    tea, room = state\n    return np.array([-0.1 * (tea - room), 0.01 * (tea - room)])',
      patternNote: 'Same shape as your strain rates: state in, array of rates out. Prey: α x (1 − x/K) − β x y. Predators: δ x y − γ y. With K = infinity, x/K is 0, so one function covers both models.',
      check: '{{lotka_volterra(0, [30, 6])}} is **[12., 4.5]**. At the fixed point, {{lotka_volterra(0, [20, 10])}} is **[0., 0.]**, and with K = 100, {{lotka_volterra(0, [20, 8], K=100)}} is **[0., 0.]**.',
      hints: ['{{x, y = state}}', '{{dx = ALPHA * x * (1 - x / K) - BETA * x * y}}, {{dy = DELTA * x * y - GAMMA * y}}, {{return np.array([dx, dy])}}.'],
    },
    {
      task: 'Write {{euler_step(f, t, y, dt)}}, with the same inputs as {{rk4_step}}, and {{run_lv(step, start, dt, t_end, K=np.inf)}} that runs either one and keeps the whole path.',
      where: '**src/growth.py**, under {{lotka_volterra}}.',
      pattern: 'def apply_twice(fn, x):\n    return fn(fn(x))\n\napply_twice(np.sqrt, 16.0)    # 2.0: a function can be passed like a number',
      patternNote: '{{step}} is a function passed in: {{run_lv(rk4_step, ...)}} or {{run_lv(euler_step, ...)}}. The loop is the one in {{simulate_strains}}.',
      check: '{{run_lv(rk4_step, [30, 6], 0.01, 20.0)}} has **2001** rows and ends near **[15.71, 4.82]**. Prey swing between about **10.5 and 34.0**, predators between **4.5 and 18.9**, and the run passes its start again about every **5.31** time units.',
      hints: ['{{euler_step}} is one line: {{return y + dt * f(t, y)}}.', 'In {{run_lv}}: {{f = lambda t, s: lotka_volterra(t, s, K)}}, then the loop with {{s = step(f, i * dt, s, dt)}}.'],
    },
    {
      task: 'Write {{conserved(x, y)}}: the lesson\'s V = δx − γ ln x + βy − α ln y.',
      where: '**src/growth.py**, under {{lotka_volterra}}.',
      check: '{{conserved(20, 10)}} is **−4.296** (the lesson\'s −4.30: the smallest V can be) and {{conserved(30, 6)}} is **−4.044**.',
      hints: ['Use {{np.log}}, so it works on whole columns of a path at once.'],
      mistakes: [['**conserved(20, 10) is about −1.8**', 'You used {{np.log10}}. The lesson\'s ln is {{np.log}}.']],
    },
    {
      task: 'In a {{__main__}} block, run both solvers from (30, 6) with dt = 0.01 for 20 time units and print how far V drifts from its start in each.',
      where: '**src/growth.py**, at the bottom: {{if __name__ == \'__main__\':}}.',
      pattern: 'V0 = conserved(30, 6)\npath = run_lv(euler_step, [30, 6], 0.01, 20.0)\ndrift = np.max(np.abs(conserved(path[:, 0], path[:, 1]) - V0))',
      check: '{{python -m src.growth}} prints Euler drifting by about **0.0883** and RK4 by about **1.9e-10**: over 400 million times less. At dt = 0.05: Euler **0.875**, RK4 **1.3e-7**.',
      mistakes: [['**Euler\'s loop spirals outwards on the plot**', 'Correct. Each Euler step lands slightly outside the true loop, so V creeps up and the loops get bigger.']],
    },
    {
      task: 'Plot the phase portrait: the two classic runs, then an RK4 run with a prey ceiling of K = 100 for 100 time units. Save it.',
      where: 'The same main block.',
      pattern: "plt.plot(path[:, 0], path[:, 1], label='RK4')\nplt.xlabel('prey'); plt.ylabel('predators'); plt.legend()\nplt.savefig('figures/phase.png'); plt.show()",
      check: 'Euler and RK4 both draw loops (Euler\'s slowly widening). The K = 100 run spirals inwards and ends at about **[20.00, 8.00]**, the lesson\'s fixed point x = γ/δ = 20, y = 10 × (1 − 20/100) = 8.',
      hints: ['{{spiral = run_lv(rk4_step, [30, 6], 0.01, 100.0, K=100)}}, then {{print(spiral[-1])}}.'],
      mistakes: [['**The test file is slower now**', 'It should not be: the main block only runs with {{python -m src.growth}}, not on import. Check it is inside {{if __name__ == \'__main__\':}}.']],
    },
    GIT('Step 7: Lotka-Volterra side lab, drift with Euler and RK4', 'src/ figures/'),
  ],
  // Step 8: search over schedules
  [
    {
      task: 'Set up **schedule.py**: imports, the three strains and their MICs for drug A and drug B.',
      where: '**src/schedule.py**, at the top.',
      pattern: 'import numpy as np\nfrom src.growth import simulate_strains\nfrom src.pk import concentration, kill_rate, DOSE, EVERY, MIC_SENSITIVE, MIC_RESISTANT\n\nK = 1e9\nR = 0.8\nN0 = [1e8, 1e4, 1e4]            # sensitive, resists A, resists B\nMIC_A = np.array([MIC_SENSITIVE, MIC_RESISTANT, MIC_SENSITIVE])\nMIC_B = np.array([MIC_SENSITIVE, MIC_SENSITIVE, MIC_RESISTANT])\nDAYS = 30',
      patternNote: 'Copy this: the later checks use it. Both drugs share the step-4 half-life and dose. Strain 1 resists A only, strain 2 resists B only. With three strains, your mutation term lets each strain mutate into both others.',
      check: '{{python -c "from src.schedule import MIC_A, MIC_B; print(MIC_A, MIC_B)"}} prints **[ 1. 16.  1.] [ 1.  1. 16.]**.',
    },
    {
      task: 'Write the three kinds of schedule. Each is a function of {{t_end}} that returns four things: drug A\'s dose times and dose, then drug B\'s.',
      where: '**src/schedule.py**: {{monotherapy(t_end)}}, {{cycling(period)}} (which returns a plan function), {{combination(t_end)}}, then a dictionary {{SCHEDULES}}.',
      pattern: 'def every_other(n):\n    days = np.arange(0, 10)\n    first = (days // n) % 2 == 0     # True for blocks 0, 2, 4, ...\n    return days[first], days[~first]   # ~ flips True and False',
      patternNote: 'Monotherapy: all doses are A. Cycling: a dose at time t is A if {{(t // period) % 2 == 0}}, else B. Combination: every dose time gets both, each at {{DOSE / 2}}. Name them: {{\'monotherapy\'}}, {{\'cycle 1 day\'}} (24 h), {{\'cycle 3 days\'}} (72), {{\'cycle 7 days\'}} (168), {{\'combination\'}}.',
      check: '{{cycling(24)(72)}} gives A at **[0, 8, 16, 48, 56, 64]**, B at **[24, 32, 40]**, both at dose **2.0**. {{combination(24)}} gives **[0, 8, 16]** for both, at dose **1.0** each: the same total drug.',
      hints: ['{{times = np.arange(0, t_end, EVERY)}} in each. Monotherapy returns {{times, DOSE, np.array([]), 0.0}}.', '{{def cycling(period):}} then an inner {{def plan(t_end):}} that splits {{times}} with {{on_a = (times // period) % 2 == 0}} and returns {{times[on_a], DOSE, times[~on_a], DOSE}}; finally {{return plan}}.'],
      mistakes: [['**TypeError: cycling() takes 1 positional argument but ...**', '{{cycling(24)}} makes the plan; the plan is what gets {{t_end}}. Store {{cycling(24)}} in SCHEDULES, not {{cycling}}.']],
    },
    {
      task: 'Write {{run_schedule(plan, cost=0.1, mutation=1e-6, days=DAYS, dt=0.1)}}: build the drug\'s kill rate for that plan and run {{simulate_strains}}. Return the whole {{out}} array.',
      where: '**src/schedule.py**, under {{SCHEDULES}}.',
      pattern: 'def make_heater(power):\n    def heat(t):\n        return power * np.sin(t)     # heat() remembers power\n    return heat',
      patternNote: 'Inside, define {{drug(t)}}: kill from drug A ({{kill_rate(concentration(t, ta, da), MIC_A)}}) plus kill from drug B. It remembers the plan\'s times. Growth rates are {{[R, R - cost, R - cost]}}. dt = 0.1 makes 7,200 steps; dose times are multiples of 8, so they land on steps.',
      check: '{{out = run_schedule(monotherapy)}} has shape **(7201, 3)**, and {{out[-1]}} is about **[1373, 8.767e8, 1344]**: drug A alone, and the strain that resists A has filled the dish.',
      hints: ['{{t_end = days * 24.0}} and {{ta, da, tb, db = plan(t_end)}}.', '{{return simulate_strains(r=[R, R - cost, R - cost], K=K, n0=N0, mutation=mutation, drug=drug, t_end=t_end, dt=dt)}}'],
      mistakes: [['**The sensitive strain does not fall at all**', 'Your {{drug}} returns 0, or you passed {{drug=None}}. Print {{drug(0.0)}}: for monotherapy it should be about **[1.0667, 0.1778, 1.0667]**.']],
    },
    {
      task: 'Write {{final_numbers(out)}} (total and resistant fraction at the end), and a {{__main__}} block that prints both for every schedule.',
      where: '**src/schedule.py**, at the bottom.',
      pattern: "for name, plan in plans.items():\n    h = grow(plan)\n    print(f'{name:10s} {h:.1f} cm')",
      patternNote: 'Resistant means strains 1 and 2 together. Print the total with {{:10.3g}} so tiny and huge numbers both fit.',
      check: '{{python -m src.schedule}} takes a few seconds and prints: monotherapy **8.77e+08**, cycle 1 day **1.53e+08**, cycle 3 days **8.77e+08**, cycle 7 days **8.76e+08**, combination **0.764**, and **100.00%** resistant for every one.',
      hints: ['{{end = out[-1]}}, {{total = end.sum()}}, {{return total, (end[1] + end[2]) / total}}.'],
      mistakes: [['**Combination prints 1.2, not 0.764**', 'You used dt = 0.05. A number this small moves with the step, because the dose jumps sit inside RK4 steps. Near or below one cell means the colony is gone; the model treats cells as a smooth amount.']],
    },
    {
      task: 'Report the result in your README: which schedule wins, by how much, and both numbers for each.',
      where: '**README.md**, a new section **Schedules**.',
      check: 'Combination wins: about **one cell** left against **153 million** for the best cycling (1 day) and **877 million** for drug A alone. Every schedule leaves a colony that is **100% resistant**: the cycling schedules lowered the total but bred resistance. Shorter cycles beat longer ones; at 3 and 7 days, cycling is no better than one drug.',
    },
    GIT('Step 8: monotherapy, cycling and combination compared', 'src/ README.md'),
  ],
  // Step 9: run the sensitivity analysis
  [
    {
      task: 'Choose the ranges to search, with a comment citing where each comes from.',
      where: '**src/sensitivity.py**, at the top, under the imports ({{numpy}}, {{matplotlib.pyplot}}, and {{SCHEDULES, run_schedule, final_numbers}} from {{src.schedule}}).',
      pattern: 'RATES = np.logspace(-9, -5, 5)        # mutation per hour. Source: <a review you read>\nCOSTS = np.linspace(0.0, 0.2, 5)      # growth given up, per hour. Source: <a review you read>',
      patternNote: 'Copy the numbers so your map matches the checks. A cost of 0.2 per hour is a quarter of r = 0.8. Reviews of mutation rates to resistance and of fitness costs are easy to find; cite the one you actually read.',
      check: '{{RATES}} is **[1e-09 1e-08 1e-07 1e-06 1e-05]**, {{COSTS}} is **[0. 0.05 0.1 0.15 0.2]**: 25 pairs, 5 schedules each, **125** runs.',
    },
    {
      task: 'Write {{winner_map()}}: for every pair, run all five schedules and store the number of the one with the smallest total.',
      where: '**src/sensitivity.py**, under the ranges.',
      pattern: 'winner = np.zeros((len(costs), len(rates)), dtype=int)\nfor i, c in enumerate(costs):\n    for j, m in enumerate(rates):\n        winner[i, j] = best_schedule(m, c)   # 0, 1 or 2',
      patternNote: 'The lesson\'s grid. Your {{best_schedule}} is: the totals of all five schedules (with {{cost=c, mutation=m}}), then {{np.argmin}}. Return the grid and the list of names. Print each pair as you go, so you can see it working.',
      check: 'It takes about **2 minutes**. The grid has **cycle 1 day** (number 1) winning in **6** squares, all with cost **0 or 0.05** and mutation **1e-7 or less**, and **combination** (number 4) in the other **19**. Monotherapy never wins.',
      hints: ['{{names = list(SCHEDULES)}}; inside the loops {{totals = [final_numbers(run_schedule(SCHEDULES[n], cost=c, mutation=m))[0] for n in names]}} and {{win[i, j] = int(np.argmin(totals))}}.'],
      mistakes: [['**Every square is the same schedule**', 'Check that {{cost}} and {{mutation}} really reach {{run_schedule}}: if they are not passed by name, every run uses the defaults.']],
    },
    {
      task: 'Draw the map and save it.',
      where: 'A {{__main__}} block at the bottom of **src/sensitivity.py**.',
      pattern: "plt.pcolormesh(rates, costs, winner, shading='nearest')\nplt.xscale('log')\nplt.xlabel('mutation rate per hour'); plt.ylabel('fitness cost per hour')\nplt.colorbar(ticks=range(len(names))).ax.set_yticklabels(names)\nplt.savefig('figures/sensitivity.png'); plt.show()",
      check: '{{python -m src.sensitivity}} draws a map that is all combination, except a corner at low cost and low mutation rate where cycling every day wins. That corner is the honest answer: "combination wins, unless resistance costs almost nothing and arises rarely".',
      mistakes: [['**TypeError: Dimensions of C are incompatible with X, Y**', 'Your grid is the wrong way round. Rows must be costs (y), columns rates (x): {{(len(COSTS), len(RATES))}}.']],
    },
    {
      task: 'Write the map\'s message under a **Sensitivity** heading in the README.',
      where: '**README.md**.',
      check: 'Two or three sentences: where combination wins, where cycling wins, the ranges you searched and their sources, and that monotherapy never won anywhere in the range.',
    },
    GIT('Step 9: sensitivity map over mutation rate and fitness cost', 'src/ README.md figures/'),
  ],
  // Step 10: build the 3D colony viewer
  [
    {
      task: 'Write {{colony_dots(total, resistant_fraction, per_dot=CELLS_PER_DOT)}}: how many dots to draw, and how many of them resistant.',
      where: '**src/viewer.py**, with {{CELLS_PER_DOT = 5e5}} next to {{DISH_RADIUS}}.',
      check: '{{colony_dots(1e9, 0.03)}} is **(2000, 60)**: the lesson\'s answer.',
      hints: ['{{dots = int(round(total / per_dot))}}', '{{return dots, int(round(dots * resistant_fraction))}}'],
    },
    {
      task: 'Write {{dome_points(n=2000)}}: 2,000 fixed spots in a low dome on the dish, sorted so the ones nearest a chosen "patch" come first.',
      where: '**src/viewer.py**, under {{colony_dots}}.',
      pattern: 'dist = np.linalg.norm(pts - corner, axis=1)   # distance of each row from a point\norder = np.argsort(dist)                      # nearest first\npts = pts[order]',
      patternNote: 'Make random spots inside a ball ({{RNG.normal}} directions, scaled by {{RNG.uniform(0, 1) ** (1/3)}}), squash them to 0.9 × the dish radius across and 3 high, and flip z positive. Sorted by distance from {{(6, 0, 0)}}, the first {{res}} spots are the resistant patch.',
      check: '{{p = dome_points()}}: {{p.shape}} is **(2000, 3)**, every z is ≥ 0, and no spot is more than 9 from the centre across.',
      hints: ['{{pts = RNG.normal(0, 1, size=(n, 3))}}, {{pts = pts / np.linalg.norm(pts, axis=1, keepdims=True) * RNG.uniform(0, 1, size=(n, 1)) ** (1 / 3)}}, {{pts = pts * [DISH_RADIUS * 0.9, DISH_RADIUS * 0.9, 3.0]}}, {{pts[:, 2] = np.abs(pts[:, 2])}}.'],
    },
    {
      task: 'Write {{colony_viewer(plan=None, frames=72)}}: run the schedule once, then show hour after hour: the first {{dots}} spots, the first {{res}} orange and the rest blue.',
      where: '**src/viewer.py**, under {{dome_points}}. Import {{run_schedule}}, {{monotherapy}} and {{concentration}} inside the function.',
      pattern: "colours = np.tile([0.35, 0.65, 1.0], (dots, 1))   # one RGB row per dot, all blue\ncolours[:res] = [1.0, 0.55, 0.2]                    # the first res turn orange\nactor = pl.add_points(pts[:dots], scalars=colours, rgb=True, point_size=6)",
      patternNote: 'Default to {{monotherapy}}. Row {{hour * 10}} of {{out}} is that hour (dt = 0.1). Use a {{show(hour)}} function that removes the old points and draws the new ones, call {{show(0)}}, then {{pl.add_timer_event(max_steps=frames, duration=500, callback=lambda step: show(step + 1))}}.',
      check: 'For monotherapy, {{colony_dots}} gives **(200, 0)** at hour 0, **(101, 1)** at hour 6, **(63, 14)** at hour 12, **(339, 316)** at hour 18 and **(1551, 1549)** at hour 24: the blue colony shrinks, then an orange one takes the dish within a day.',
      mistakes: [['**ValueError on an empty mesh when the colony is cleared**', 'With 0 dots there is nothing to draw. Only call {{add_points}} {{if dots > 0}}.']],
    },
    {
      task: 'Add the drug level as a red bar beside the dish, and the numbers as text, both updated inside {{show(hour)}}.',
      where: 'Inside {{show(hour)}} in {{colony_viewer}}.',
      pattern: "bar = pl.add_mesh(pv.Box(bounds=(12, 13, -0.5, 0.5, 0, height)), color='red')\npl.add_text(f'hour {hour}  total {total:.2e}', name='info', font_size=10)",
      patternNote: 'Height is twice the concentration (A plus B, from the plan\'s times). Remove the old bar each time, like the points. The text shows hour, total, resistant fraction and drug level.',
      check: 'At hour 0 the text says **total 1.00e+08, resistant 0.0%, drug 2.00 mg/L**; at hour 24 **total 7.76e+08, resistant 99.9%, drug 2.66 mg/L**.',
      hints: ['{{c = concentration(hour, ta, da) + concentration(hour, tb, db)}}, {{height = max(c, 0.01) * 2}}.'],
    },
    {
      task: 'Say on screen that the layout is made up, then make the file runnable and point **main.py** at the new viewer.',
      where: 'In {{colony_viewer}}, before the timer; {{if __name__ == \'__main__\': colony_viewer()}} at the bottom of **viewer.py**; **main.py** imports {{colony_viewer}} instead.',
      pattern: "pl.add_text('Layout is illustrative: the model is well-mixed', position='lower_left', font_size=10)",
      check: '{{python -m src.viewer}} and {{python -m src.main}} both show a blue colony shrinking under the drug, then an orange patch appearing on one side and filling the dish, with the red bar rising and falling three times a day. {{grow_unbounded}} is still in the file for comparison.',
    },
    GIT('Step 10: 3D colony viewer coloured by strain'),
  ],
  // Step 11: write it up
  [
    {
      task: 'Write the **Verification** section of the README with your measured numbers.',
      where: '**README.md**.',
      check: 'It gives: the logistic match (yours is about **5e-15** relative, the test asks for 1e-6); the stability limit **0.002 h** for k = 1,000, with **4.15e-20** at 0.9 × and **6.86e+15** at 1.1 × the limit; the full model\'s limit **0.002 h**; implicit against explicit agreeing to **4.7e-7**; and the matched-accuracy race: **12,632** explicit steps at 0.39%, **15,000** implicit steps at 0.36%, **600** at 9.4%, with your own times.',
    },
    {
      task: 'Write the **Results** section: the schedule table with both numbers, then the sensitivity map as the headline.',
      where: '**README.md**, after Verification.',
      check: 'The headline is the map, not "combination is best": combination wins in **19** of 25 squares, daily cycling in **6** (cheap, rare resistance), monotherapy in none. Each schedule appears with its total **and** its resistant fraction.',
    },
    {
      task: 'Write the **Limits** section.',
      where: '**README.md**.',
      check: 'At least: no spatial structure (well-mixed, so the viewer\'s patch is made up), no immune system, parameters from a model organism, a dose chosen low on purpose, and a fast "drip" drug in the stiffness model that is not the drug of steps 4 and 8.',
    },
    {
      task: 'Add the figures, and the line that keeps the work credible.',
      where: '**README.md**: images from **figures/**, and a sentence near the top.',
      pattern: '![Sensitivity map](figures/sensitivity.png)',
      check: 'The README shows **concentration.png**, **phase.png** and **sensitivity.png** (and a stability plot if you made one), and says plainly that this is a dynamical systems study, **not clinical advice**.',
    },
    GIT('Step 11: write-up with verification, sensitivity map and limits', 'README.md figures/'),
  ],
];
