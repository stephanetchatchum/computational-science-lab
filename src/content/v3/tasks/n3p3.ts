/**
 * Build tasks for project n3p3 (Cholera: Stop It Before It Reaches the Town): TASKS[i] splits guide step i into small task
 * cards (same order as the guide's steps). Written to the rules in docs/TASKS.md.
 * Every number in a check comes from a Python reference solution (numpy 2.5.3, scipy 1.18.1, RK4 with dt = 0.1 day) and is
 * re-checked in tests/tasks_n3p3.test.ts. Numbers from random draws or an optimiser are quoted as "about", with what must hold.
 *
 * Names used across the steps (keep them the same everywhere):
 *   src/network.py    PIPES, downstream, network_deriv, simulate_network, conservation_error, onset_days
 *   src/viewer.py     SPACING, position, build_town, colour_position, play_town
 *   src/siwr.py       r0, deriv, rk4_step, simulate, simulate_sir, reduces_to_sir
 *   src/phase.py      BASE, threshold_beta_W, growth_rate, scan, first_growing
 *   src/fit.py        XI, DELTA, N, I0, daily_cases, make_synthetic, load_cases, fit, rmse
 *   src/ident.py      split_params, refit_at_share, profile
 *   src/intervene.py  cases, all_actions, averted, with_uncertainty, simulate_town, score_policies
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const gitSave = (msg: string, add = 'git add src/ tests/'): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'Git Bash, in the project folder.',
  pattern: `${add}\ngit commit -m "${msg}"\ngit push`,
  check: '{{git status}} afterwards says **nothing to commit**. **.venv** must never be added.',
});

const PARAMS = '{{beta_I=0.25, beta_W=0.5, gamma=0.25, xi=0.1, delta=0.2}}';

export const TASKS: BuildTask[][] = [
  // Step 1: put the town on screen
  [
    {
      task: 'Make a new project folder with its own virtual environment, install the six libraries, and start a Git repository.',
      where: 'Git Bash, in the folder where you keep your projects (next to the earlier ones, not inside them).',
      pattern: 'mkdir cholera\ncd cholera\npython -m venv .venv\nsource .venv/Scripts/activate\npip install numpy scipy pandas pytest matplotlib pyvista\ngit init\necho ".venv/" > .gitignore\necho "__pycache__/" >> .gitignore',
      patternNote: 'Pure setup, the same as your last project: copy it.',
      check: '{{python -c "import pyvista, scipy, pandas"}} prints nothing and no error. The prompt starts with **(.venv)**.',
      mistakes: [['**ModuleNotFoundError: No module named \'pyvista\'**', 'The virtual environment is off. Run {{source .venv/Scripts/activate}} again, then the {{pip install}} line.']],
    },
    {
      task: 'Make the files from the guide\'s list: a **src** folder with nine files, a **tests** folder with one, and a **data** folder.',
      where: 'Git Bash, in the project folder.',
      pattern: 'mkdir src tests data\ntouch src/__init__.py src/siwr.py src/phase.py src/network.py src/fit.py src/ident.py src/intervene.py src/viewer.py src/main.py\ntouch tests/test_siwr.py',
      patternNote: 'Pure setup. The files stay empty until their step. **data/outbreak.csv** comes in step 6.',
      check: '{{ls src}} lists **__init__.py  fit.py  ident.py  intervene.py  main.py  network.py  phase.py  siwr.py  viewer.py**.',
    },
    {
      task: 'In **network.py**, write the list of pipes as pairs (from, to), and a function {{downstream(src)}} that returns every settlement water from well {{src}} can reach.',
      where: '**src/network.py**, the top of the file. No PyVista here: this file is the water network, and later steps run it without a window.',
      pattern: "ROADS = [(0, 1), (1, 2), (0, 3)]\n\ndef reachable(start, edges=ROADS):\n    seen, todo = set(), [start]\n    while todo:\n        a = todo.pop()\n        for u, v in edges:\n            if u == a and v not in seen:\n                seen.add(v)\n                todo.append(v)\n    return sorted(seen)",
      patternNote: 'Same search, your pipes. Number the settlements **0 to 8** in Python (the lesson\'s 1 to 9, minus one). The lesson\'s pipes become {{PIPES = [(0, 3), (1, 4), (2, 4), (3, 6), (4, 7), (4, 5), (5, 8), (6, 7), (7, 8)]}}.',
      check: '{{python -c "from src.network import downstream; print(downstream(1), downstream(8))"}} prints **[4, 5, 7, 8] []**: the lesson\'s well 2 reaches **4** settlements (5, 6, 8 and 9), and the bottom well reaches none.',
      mistakes: [['**It prints [3, 4, 6, 7]**', 'You kept the lesson\'s numbers 1 to 9 in some pairs. Subtract one from **every** number in {{PIPES}}.'], ['**It never finishes**', 'You forgot {{v not in seen}}, so a settlement is pushed again and again.']],
    },
    {
      task: 'In **viewer.py**, write {{position(n)}}: where settlement n sits on a 3 × 3 grid, 400 m apart, with the top row highest.',
      where: '**src/viewer.py**, under {{import numpy as np}}, {{import pyvista as pv}} and {{from src.network import PIPES}}. Put {{SPACING = 400.0}} above the function.',
      pattern: 'def seat(n):\n    col, row = n % 4, n // 4\n    return (col * 1.0, -row * 1.2, 0.0)',
      patternNote: 'The lesson\'s grid: column {{n % 3}}, row {{n // 3}}. x goes right with the column, y goes down the page with the row, and z (height) is 40 m per row **above** the bottom row: {{(2 - row) * 40}}.',
      check: '{{position(0)}} is **(0.0, 0.0, 80.0)**, {{position(4)}} is **(400.0, -400.0, 40.0)**, {{position(8)}} is **(800.0, -800.0, 0.0)**.',
      hints: ["{{col, row = n % 3, n // 3}} then {{return (col * SPACING, -row * SPACING, (2 - row) * 40.0)}}"],
    },
    {
      task: 'Write {{build_town()}}: a well (a blue sphere) at every position, a pipe (a line) for every pair in {{PIPES}}, and six small houses round each well. Return the Plotter.',
      where: '**src/viewer.py**, under {{position}}.',
      pattern: "def build_row():\n    pl = pv.Plotter()\n    for i in range(3):\n        pl.add_mesh(pv.Sphere(radius=20, center=(i * 300, 0, 0)), color='white')\n    pl.add_mesh(pv.Line((0, 0, 0), (300, 0, 0)), color='blue', line_width=4)\n    pl.add_mesh(pv.Cube(center=(0, 60, 0), x_length=20, y_length=20, z_length=15), color='green')\n    return pl",
      patternNote: 'The lesson\'s row of balls, on your grid. For the houses, put six cubes on a circle of radius 80 m round each well: angle {{2 * np.pi * h / 6}} for h = 0 to 5. Green means healthy.',
      check: 'Nothing to see until **main.py** calls it. Count while you write: **9** wells, **9** pipes, **54** houses.',
      hints: ['A pipe runs from {{position(a)}} to {{position(b)}} for each {{a, b in PIPES}}.', "{{x, y, z = position(n)}}, then for each h: {{pv.Cube(center=(x + 80 * np.cos(ang), y + 80 * np.sin(ang), z), x_length=25, y_length=25, z_length=20)}}."],
    },
    {
      task: 'In **main.py**, build the town and show it. Run it.',
      where: '**src/main.py**: the whole file, for now.',
      pattern: 'from src.viewer import build_town\n\npl = build_town()\npl.show()          # always last: the window waits here until you close it',
      patternNote: 'Pure setup, copy it.',
      check: 'Run {{python -m src.main}} from the project folder. Nine blue wells in a 3 × 3 grid stepping down a slope, joined by nine pipes, each ringed by green houses. Turn it: the top row sits 80 m above the bottom row.',
      mistakes: [["**ModuleNotFoundError: No module named 'src'**", 'Run {{python -m src.main}} from the project folder, not {{python src/main.py}}.'], ['**Everything is flat**', 'z is the third number of {{position}}. Check {{(2 - row) * 40}}, not {{row * 40}} (that puts the top row lowest).']],
    },
    gitSave('Step 1: the town, its wells and pipes on screen', 'git add .gitignore src/ tests/'),
  ],
  // Step 2: derive R0 on paper, then write the check
  [
    {
      task: 'On paper: write the four SIWR equations from the lesson, with the five rates β_I, β_W, γ, ξ and δ.',
      check: 'dS/dt = −β_I S I − β_W S W, dI/dt = β_I S I + β_W S W − γ I, dW/dt = ξ I − δ W, dR/dt = γ I. Add the S, I and R lines: **0**. W is not people, so it is not in that sum.',
    },
    {
      task: 'On paper: work out R0 for the test numbers, route by route.',
      check: 'Person route 0.25 ÷ 0.25 = **1**. Water route 0.5 × 0.1 ÷ (0.25 × 0.2) = **1**. R0 = **2.0**, as the guide says.',
      hints: ['The water route is β_W ξ / (γ δ): the bacteria last 1 ÷ δ days.'],
      mistakes: [['**You got 1.2 for R0**', 'You forgot δ in the water route: 0.5 × 0.1 ÷ 0.25 = 0.2. The bacteria last 1 ÷ δ = 5 days, so multiply by 5.']],
    },
    {
      task: 'Paste the guide\'s three tests into **tests/test_siwr.py**.',
      where: '**tests/test_siwr.py**, the whole file (it is empty from step 1).',
      check: 'The file starts with {{import numpy as np}} and {{from src.siwr import r0, simulate, reduces_to_sir}}, and has three functions starting with {{test_}}.',
    },
    {
      task: 'Run the tests and read the error. It is supposed to fail: the functions do not exist yet.',
      where: 'Git Bash, in the project folder.',
      pattern: 'python -m pytest -q tests/test_siwr.py',
      check: '**1 error**. Because **src/siwr.py** already exists but is empty, the line says **ImportError: cannot import name \'r0\' from \'src.siwr\'**. (The guide says ModuleNotFoundError: you only get that if **siwr.py** does not exist. Both mean "not written yet".)',
      mistakes: [['**no tests ran**, or **file or directory not found**', 'You are not in the project folder, or the file is not saved. {{ls tests}} should show **test_siwr.py**.']],
    },
    {
      task: 'Read the tests and write down what your three functions must accept and return.',
      where: '**tests/test_siwr.py**, line by line.',
      check: '{{r0(beta_I, beta_W, gamma, xi, delta)}} returns one number. {{simulate(beta_I, beta_W, gamma, xi, delta, days, i0)}} returns a **dictionary** of arrays, at least {{\'I\'}}. {{reduces_to_sir(tol)}} returns **True or False**. All by these exact names, because the tests pass them by name.',
      hints: ['{{up[\'I\'].max()}} means: {{up}} is a dictionary and {{up[\'I\']}} is a NumPy array.', 'The second test is a rough check, not the threshold itself: "up" has R0 = 2 and "down" has R0 = 0.4. The real threshold hunt is step 4.'],
    },
    gitSave('Step 2: SIWR tests (failing for now)', 'git add tests/'),
  ],
  // Step 3: write the model, and prove it contains SIR
  [
    {
      task: 'Write {{r0(beta_I, beta_W, gamma, xi, delta)}} in **siwr.py**: your formula from step 2.',
      where: '**src/siwr.py**, under {{import numpy as np}}.',
      pattern: 'def cost(price, qty, tax):\n    return price * qty * (1 + tax)',
      check: `{{python -c "from src.siwr import r0; print(r0(0.25, 0.5, 0.25, 0.1, 0.2))"}} prints **2.0**.`,
      hints: ['{{return beta_I / gamma + beta_W * xi / (gamma * delta)}}'],
      mistakes: [['**It prints 1.04**', 'Missing brackets: {{beta_W * xi / gamma * delta}} divides by gamma, then **multiplies** by delta. Write {{/ (gamma * delta)}}.']],
    },
    {
      task: 'Write {{deriv(y, beta_I, beta_W, gamma, xi, delta)}}: the four rates of change for the state {{y = [S, I, W, R]}}.',
      where: '**src/siwr.py**, under {{r0}}.',
      pattern: 'def deriv_tanks(y, k):\n    a, b = y\n    flow = k * a\n    return np.array([-flow, flow])',
      patternNote: 'The lesson\'s two-tank example with four boxes. Work out the new infections once ({{new = beta_I * S * I + beta_W * S * W}}) and use it twice.',
      check: `{{deriv(np.array([0.9, 0.02, 0.01, 0.07]), 0.25, 0.5, 0.25, 0.1, 0.2)}} gives **[-0.009, 0.004, 0.0, 0.005]**: the lesson's 0.004 for dI/dt. (dW is 0 here by chance: 0.1 × 0.02 = 0.2 × 0.01.)`,
      hints: ['{{S, I, W, R = y}}, then {{new = ...}}.', '{{return np.array([-new, new - gamma * I, xi * I - delta * W, gamma * I])}}'],
      mistakes: [['**dS is +0.009**', 'S only loses people: the first entry is {{-new}}.']],
    },
    {
      task: 'Write {{rk4_step(f, y, dt)}}, your Stage 3 RK4 step, taking any derivative function {{f(y)}}.',
      where: '**src/siwr.py**, under {{deriv}}.',
      pattern: 'k1 = f(y)\nk2 = f(y + dt / 2 * k1)\nk3 = f(y + dt / 2 * k2)\nk4 = f(y + dt * k3)\nreturn y + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)',
      patternNote: 'This is the RK4 you wrote in Project 8, copied as it is. Taking {{f}} as an input means the network in step 5 can reuse it.',
      check: 'Tested by the next task.',
    },
    {
      task: 'Write {{simulate(beta_I, beta_W, gamma, xi, delta, days=200, i0=1e-4, dt=0.1)}}: start at S = 1 − i0, I = i0, **W = 0**, R = 0, step with RK4, and keep one state per whole day.',
      where: '**src/siwr.py**, under {{rk4_step}}.',
      pattern: "f = lambda y: deriv_tanks(y, 0.2)          # fixes every input except y\ny = np.array([10.0, 0.0])\nrows = [y]\nfor day in range(days):\n    for _ in range(int(round(1 / dt))):     # 10 steps of 0.1 = one day\n        y = rk4_step(f, y, dt)\n    rows.append(y)\nrows = np.array(rows)\nreturn {'t': np.arange(days + 1), 'A': rows[:, 0], 'B': rows[:, 1]}",
      patternNote: 'Your dictionary has five keys: {{t}}, {{S}}, {{I}}, {{W}}, {{R}}, one column each.',
      check: `{{out = simulate(${PARAMS.slice(2, -2)}, days=60)}}: {{len(out['I'])}} is **61**, {{out['I'][1]}} is about **0.000102**, and {{out['I'][60]}} is about **0.0985**.`,
      mistakes: [['**I is 0.0001 on every day**', 'You stepped a copy, or appended the start state each time. {{y = rk4_step(f, y, dt)}} must replace {{y}}.'], ['**len is 60**', 'Keep the start state too: {{rows = [y]}} before the loop.']],
    },
    {
      task: 'Write {{simulate_sir(beta, gamma, days=200, i0=1e-4, dt=0.1)}}: a plain three-box SIR run with its own little derivative, returning {{S}}, {{I}}, {{R}}.',
      where: '**src/siwr.py**, under {{simulate}}.',
      patternNote: 'The same shape as {{simulate}}, with three boxes and {{new = beta * S * I}}. Keep it separate on purpose: it is the independent answer you compare against.',
      check: 'Tested by the next task.',
      pattern: 'def f(y):\n    S, I, R = y\n    new = beta * S * I\n    return np.array([-new, new - gamma * I, gamma * I])',
    },
    {
      task: 'Write {{reduces_to_sir(tol=1e-9)}}: run {{simulate}} with beta_W = 0 and xi = 0, run {{simulate_sir}} with the same beta and gamma, and return whether the biggest gap in S, I and R is at most {{tol}}.',
      where: '**src/siwr.py**, under {{simulate_sir}}.',
      pattern: "gap = max(np.max(np.abs(a[k] - b[k])) for k in 'SIR')\nreturn gap <= tol",
      patternNote: 'Use the lesson\'s numbers: beta 0.5, gamma 0.25, 120 days. Any delta (say 0.2): with W starting at 0 and no shedding, it never matters.',
      check: 'Print the gap once: **0.0** exactly. Same sums in the same order give the same rounding.',
      hints: ['{{a = simulate(beta, 0.0, gamma, 0.0, 0.2, days=days)}} and {{b = simulate_sir(beta, gamma, days=days)}}.'],
      mistakes: [['**The gap is about 1e-3**', 'W did not start at 0, or ξ is not 0 in the call, so the water route still adds cases. Check the start state in {{simulate}}.']],
    },
    {
      task: 'Run the three tests.',
      pattern: 'python -m pytest -q tests/test_siwr.py',
      check: '**3 passed**.',
      mistakes: [['**TypeError: simulate() got an unexpected keyword argument \'days\'**', 'Your inputs must be called exactly as the test calls them: {{beta_I, beta_W, gamma, xi, delta, days, i0}}.'], ['**test_growth_threshold fails on "down"**', 'With R0 = 0.4, I must never rise above its start. If it does, the water route is too strong: check δ is in {{deriv}} as {{- delta * W}}.']],
    },
    gitSave('Step 3: SIWR model, RK4, and the SIR reduction'),
  ],
  // Step 4: find the threshold numerically
  [
    {
      task: 'In **phase.py**, write {{threshold_beta_W(beta_I, gamma, xi, delta)}}: the lesson\'s rearranged R0 = 1. Keep the scan\'s fixed rates in a dictionary {{BASE}} with **beta_I = 0.1**.',
      where: '**src/phase.py**, under {{import numpy as np}} and {{from src.siwr import simulate}}.',
      pattern: "BASE = dict(beta_I=0.1, gamma=0.25, xi=0.1, delta=0.2)",
      patternNote: 'Why 0.1 and not step 2\'s 0.25: with 0.25 the person route alone is already exactly 1, so the threshold would sit at beta_W = 0 and there is nothing to scan.',
      check: '{{threshold_beta_W(**BASE)}} is **0.3** (0.30000000000000004 is fine): the lesson\'s answer.',
      hints: ['{{return (1 - beta_I / gamma) * gamma * delta / xi}}'],
    },
    {
      task: 'Write {{growth_rate(beta_W, t1=100, t2=200, i0=1e-6)}}: run the model from a tiny I and measure how fast I grows between day 100 and day 200.',
      where: '**src/phase.py**, under {{threshold_beta_W}}.',
      pattern: 'r = np.log(later / earlier) / (t_later - t_earlier)   # the lesson\'s growth rate per day',
      patternNote: "Call {{simulate(beta_W=beta_W, **BASE, days=t2, i0=i0)}} and use {{out['I'][t1]}} and {{out['I'][t2]}}.",
      check: '{{growth_rate(0.35)}} is about **+0.0137**, {{growth_rate(0.29)}} about **−0.0029**, {{growth_rate(0.3)}} about **−0.000003**: almost exactly 0, right at the threshold.',
      mistakes: [['**Every rate is negative**', 'You measured from day 0. The water starts clean, so I always falls first: with beta_W = 0.35 it falls until **day 8** before growing. Measure from day 100.']],
    },
    {
      task: 'Write {{scan(lo=0.2, hi=0.4, step=0.01)}}: the growth rate at every beta_W from lo to hi. Return both arrays.',
      where: '**src/phase.py**.',
      pattern: 'n = int(round((hi - lo) / step))\nxs = lo + step * np.arange(n + 1)       # not np.arange(lo, hi, step): it can miss the end\nys = np.array([measure(x) for x in xs])',
      check: 'Step 0.01 gives **21** values, the first growing at **0.31**: 3.3% off. Step 0.05 gives 5 values and 0.35: 16.7% off. Same as the lesson\'s scan.',
      mistakes: [['**20 values, 0.4 missing**', 'You used {{np.arange(0.2, 0.4, 0.01)}}, which stops before the end. Build the list from a count, as in the pattern.']],
    },
    {
      task: 'Write {{first_growing(bws, rates)}}: the first beta_W that grows, and the crossing from a straight line between the last that dies and the first that grows.',
      where: '**src/phase.py**.',
      pattern: 'k = int(np.argmax(ys > 0))            # index of the first True\nx0, x1, y0, y1 = xs[k - 1], xs[k], ys[k - 1], ys[k]\ncross = x0 - y0 * (x1 - x0) / (y1 - y0)',
      check: 'With step 0.01: first growing **0.31**, straight-line crossing **0.30001**.',
    },
    {
      task: 'Under {{if __name__ == \'__main__\':}}, print the algebra, the scan result, and the agreement as a percentage. Run it.',
      where: 'Bottom of **src/phase.py**. Run {{python -m src.phase}}.',
      pattern: "print(f'agreement {100 * abs(found - exact) / exact:.2f}%')",
      check: 'First growing at step 0.01 is 3.3% off: not yet the guide\'s 1%. The straight-line crossing is **0.0038%** off. Or make the step finer: 0.005 gives 1.67%, 0.001 gives **0.33%** (201 runs, about 10 s). Report the crossing, and say which method you used.',
      mistakes: [['**It takes minutes**', 'Each run is 2,000 RK4 steps; 201 runs is fine, 2,001 is not. Use the straight line instead of an ever finer scan.']],
    },
    gitSave('Step 4: numerical threshold matches R0 = 1'),
  ],
  // Step 5: build the water network
  [
    {
      task: 'Write {{network_deriv(y, beta_I, beta_W, gamma, xi, delta, k)}} in **network.py**: the same four equations for all nine settlements at once, plus the pipes.',
      where: '**src/network.py**, under {{downstream}}. Add {{import numpy as np}} and {{from src.siwr import rk4_step}} at the top.',
      pattern: "new = rate * A * B           # A and B are arrays of 9: this is 9 multiplications at once\nfor a, b in transfers:\n    amount = k * store[a]\n    d_store[a] -= amount\n    d_store[b] += amount",
      patternNote: 'Now {{y}} has shape (4, 9): {{S, I, W, R = y}} gives four arrays of nine. Work out {{dW = xi * I - delta * W}} first, then let every pipe take {{k * W[a]}} from its start and add it to its end.',
      check: 'Tested by the next two tasks.',
      hints: ["{{return np.array([-new, new - gamma * I, dW, gamma * I])}}"],
      mistakes: [['**The bottom well gets nothing**', 'You wrote {{dW[b] += k * W[b]}}. The amount always comes from the **start** well: {{k * W[a]}}, both lines.']],
    },
    {
      task: 'Write {{simulate_network(beta_I, beta_W, gamma, xi, delta, k=0.02, days=160, start=1, i0=1e-4, w0=None, dt=0.1)}}: everyone susceptible, I = i0 only in settlement {{start}}, W from {{w0}} (zeros if None). Keep one state per day.',
      where: '**src/network.py**, under {{network_deriv}}.',
      patternNote: 'Your {{simulate}} loop again, with {{y = np.zeros((4, 9))}}, {{y[0] = 1.0}}, then {{y[0, start] -= i0}} and {{y[1, start] = i0}}. Return {{np.array(hist)}}.',
      pattern: 'f = lambda y: network_deriv(y, beta_I, beta_W, gamma, xi, delta, k)',
      check: `The result has shape **(161, 4, 9)**: days, boxes, settlements.`,
      mistakes: [['**TypeError: unsupported operand for lambda and float**', 'You passed {{deriv}} to {{rk4_step}} with its rates. Pass {{f}}, which only needs {{y}}.']],
    },
    {
      task: 'Write {{conservation_error(k=0.3, days=50)}}: put bacteria in two wells (1.0 in well 0, 0.5 in well 2), switch off shedding, decay and infection, and return the biggest change in the total W.',
      where: '**src/network.py**.',
      pattern: "tot = hist[:, 2, :].sum(axis=1)       # box 2 is W; sum over the 9 wells, one total per day\nreturn float(np.max(np.abs(tot - tot[0])))",
      patternNote: 'Off means zero: beta_I, beta_W, xi and delta all 0, i0 = 0. k is large on purpose, so nearly everything ends in the bottom well.',
      check: 'The total starts at **1.5** and the error is about **1.6e-15**: far below the 1e-10 the guide asks. At the end the bottom well holds almost all of it, about **1.4998**.',
      mistakes: [['**Error about 0.03 or bigger**', 'A pipe adds to one end without taking the same from the other, or you updated W in place inside the pipe loop. Change {{dW}}, not {{W}}.']],
    },
    {
      task: 'Add a fourth test to **tests/test_siwr.py** that checks conservation, and run all the tests.',
      where: 'Bottom of **tests/test_siwr.py**, with {{from src.network import conservation_error}} at the top.',
      pattern: 'def test_network_conserves_bacteria():\n    # With no shedding and no decay, pipes only move bacteria.\n    assert conservation_error() < 1e-10',
      patternNote: 'The guide says "test conservation explicitly": a test is the explicit way, and it keeps checking every later change.',
      check: '{{python -m pytest -q tests/test_siwr.py}} gives **4 passed**.',
    },
    {
      task: 'Write {{onset_days(hist, thr=0.01)}}: for each settlement, the first day more than 1% are ill, or {{None}} if never. Print them under {{if __name__ == \'__main__\':}} for an outbreak starting in settlement 1.',
      where: 'Bottom of **src/network.py**. Run {{python -m src.network}}.',
      pattern: 'idx = np.nonzero(series > thr)[0]\nfirst = int(idx[0]) if len(idx) else None',
      patternNote: `Run {{simulate_network(${PARAMS.slice(2, -2)}, k=0.02, days=160, start=1)}}.`,
      check: 'Onsets **[None, 36, None, None, 48, 58, None, 58, 65]**: settlement 1 (the lesson\'s well 2) on day 36, then 4, 5 and 7 days 48 to 58, and the bottom one on day 65, **29 days** later. The four not downstream of it never fall ill.',
      mistakes: [['**Every settlement falls ill on the same day**', 'k is far too high, or you started I in every settlement. Only {{start}} gets i0.'], ['**Settlement 0 falls ill too**', 'A pipe is the wrong way round: water must only run from the first number to the second.']],
    },
    gitSave('Step 5: water network that conserves bacteria'),
  ],
  // Step 6: fit to a real outbreak, keeping data back
  [
    {
      task: 'In **fit.py**, write {{daily_cases(beta_I, beta_W, gamma, days=120, n=N, i0=I0)}}: new cases per day in a town of N people, from your model.',
      where: '**src/fit.py**, with {{XI, DELTA, N, I0 = 0.1, 0.2, 10000, 1e-4}} at the top. ξ and δ stay fixed: only three rates are fitted.',
      pattern: 'daily = -np.diff(total_left) * size    # each day\'s drop in "not caught yet" is that day\'s new cases',
      patternNote: "New cases each day are the daily drop in S: {{-np.diff(out['S']) * n}}. There are {{days}} of them (one fewer than states).",
      check: '{{daily_cases(0.25, 0.5, 0.25)}} has **120** values, peaks on **day 58** at about **262** cases, and adds up to about **7,956**.',
      mistakes: [['**It is negative**', 'S falls, so {{np.diff}} is negative: put a minus in front.']],
    },
    {
      task: 'Write {{make_synthetic(seed=5, path=\'data/synthetic.csv\')}}: the test outbreak with random noise, saved as a CSV with columns {{day,cases}}. Practise on it first: you know the true answer.',
      where: '**src/fit.py**.',
      pattern: "rng = np.random.default_rng(seed)\ncounts = rng.poisson(expected)          # whole numbers, scattered like real counts\nwith open(path, 'w') as f:\n    f.write('day,cases\\n')\n    for d, c in enumerate(counts, start=1):\n        f.write(f'{d},{c}\\n')",
      check: 'The first twelve days are **1, 0, 0, 0, 0, 0, 0, 0, 2, 3, 1, 1**; the total is **7,866**; the biggest day is **day 60** with **276**. Different numbers mean a different seed or a different {{daily_cases}}.',
    },
    {
      task: 'Find a published cholera outbreak with daily (or weekly) case counts, save it as **data/outbreak.csv** with the same two columns, and write its source in the README.',
      where: '**data/outbreak.csv** and **README.md**.',
      check: 'The file opens with {{pd.read_csv(\'data/outbreak.csv\')}} and {{df[\'cases\']}} goes up and then down. If it only ever goes up, it is a running total: use {{np.diff}} as in the lesson.',
      hints: ['Good places to look: WHO situation reports, a ministry of health bulletin, or the data supplement of a published paper on one outbreak. Note the town or region\'s population: that is your N.'],
      mistakes: [['**Every fit gives nonsense**', 'Check the column is new cases per day (or per week), not cumulative. Weekly counts need {{days}} in weeks: 7 model days per row.']],
    },
    {
      task: 'Write {{load_cases(path)}} and {{fit(cases, n_fit, x0=(0.2, 0.2, 0.2))}}: least squares on the first {{n_fit}} days, fitting the **log** of the three rates, with bounds. Return the rates, the covariance matrix and the result.',
      where: '**src/fit.py**. Add {{from scipy.optimize import least_squares}}.',
      pattern: "def misses(q):\n    return model(*np.exp(q), days=n_fit) - data[:n_fit]\nres = least_squares(misses, x0=np.log(x0), bounds=(np.log(1e-3), np.log(5.0)))\ns2 = np.sum(res.fun**2) / (n_fit - len(res.x))\ncov = s2 * np.linalg.inv(res.jac.T @ res.jac)    # the lesson's σ² × inverse of JᵀJ",
      patternNote: 'The lesson\'s decay example with three dials. The covariance is for the **logs** of the rates: √ of a diagonal entry is a relative error (0.17 means about ±17%).',
      check: 'On **data/synthetic.csv** with {{n_fit = 80}}: rates about **0.232, 0.796, 0.319**, and R0 about **1.974** (true: 0.25, 0.5, 0.25, R0 = 2). The rates are off but R0 is right: step 7 explains why.',
      hints: ['{{load_cases}} is one line: {{return np.loadtxt(path, delimiter=\',\', skiprows=1)[:, 1]}}.', 'Return {{np.exp(res.x), cov, res}}.'],
      mistakes: [['**OverflowError or rates of 1e+30**', 'You fitted the rates themselves without bounds. Fit their logs and give bounds, as the lesson said.'], ['**LinAlgError: Singular matrix**', 'Two parameters are perfectly tied. Do not fit ξ and β_W together: keep ξ fixed.']],
    },
    {
      task: 'Under {{if __name__ == \'__main__\':}}: fit the first two thirds, run the model on to the end, and print the fit error and the held-back error separately.',
      where: 'Bottom of **src/fit.py**. Run {{python -m src.fit}}.',
      pattern: "n_fit = len(cases) * 2 // 3\nmodel = daily_cases(*p, days=len(cases))\nprint('fit error', rmse(model[:n_fit], cases[:n_fit]))\nprint('held-back error', rmse(model[n_fit:], cases[n_fit:]))",
      check: 'Synthetic: fit error about **9.00** cases a day on days 1 to 80, held-back error about **4.15** on days 81 to 120. The true curve itself scores **9.20** and **4.21**: the noise. The held-back error is smaller here only because the tail has few cases (about 13 a day against 92); compare each with the size of the counts.',
      mistakes: [['**Held-back error 0.0**', 'You fitted all 120 days. {{misses}} must only use {{[:n_fit]}}.']],
    },
    {
      task: 'Print the standard errors from the covariance matrix, then run the same code on **data/outbreak.csv**.',
      where: 'Same block. Set N to the population from your source.',
      pattern: 'se = np.sqrt(np.diag(cov))',
      check: 'Synthetic: about **0.17, 0.81, 0.46** (as relative errors: β_W is barely pinned down at all). Your outbreak: your numbers. What must be printed is a held-back error, next to the fit error, never instead of it.',
      mistakes: [['**The real fit fails badly while the synthetic one worked**', 'Usually N: real outbreaks infect a small share of a town. Try N as the number who could plausibly drink from the affected water, and say so in the README.']],
    },
    gitSave('Step 6: fit with a held-back third', 'git add src/ tests/ data/ README.md'),
  ],
  // Step 7: run the identifiability study
  [
    {
      task: 'In **ident.py**, write {{split_params(share, gamma, delta, R0=2.0, xi=0.1)}}: the rates that give R0 = 2 with {{share}} of it through the water.',
      where: '**src/ident.py**, under {{import numpy as np}}, {{from scipy.optimize import least_squares}} and {{from src.fit import daily_cases, load_cases, fit, rmse}}.',
      pattern: "return dict(beta_I=R0 * (1 - share) * gamma, beta_W=R0 * share * gamma * delta / xi, gamma=gamma, delta=delta)",
      patternNote: 'Setup, copy it: the person route is R0 × (1 − share), so β_I = that × γ; the water route is R0 × share, so β_W = that × γδ/ξ.',
      check: '{{split_params(0.5, 0.25, 0.2)}} gives back the test rates: **beta_I 0.25, beta_W 0.5**. Check with {{r0}}: **2.0**.',
    },
    {
      task: 'Write {{refit_at_share(cases, n_fit, share)}}: hold the share fixed and fit only γ and δ (as logs) to the first {{n_fit}} days. Return γ, δ and the fit error.',
      where: '**src/ident.py**. Your {{daily_cases}} needs a {{delta}} input now: add {{delta=DELTA}} to it in **fit.py** and pass it to {{simulate}}.',
      pattern: "def misses(q):\n    g, d = np.exp(q)\n    return daily_cases(**split_params(share, g, d), days=n_fit) - cases[:n_fit]\nres = least_squares(misses, x0=np.log([0.25, 0.2]), bounds=(np.log(1e-3), np.log(10.0)))",
      check: '{{refit_at_share(cases, 80, 0.5)}} on the synthetic data: γ about **0.252**, δ about **0.194**, error about **9.03**.',
      mistakes: [['**TypeError: daily_cases() got an unexpected keyword argument \'delta\'**', 'Add {{delta=DELTA}} to {{daily_cases}} in **fit.py**, as the "where" says. The step 6 calls still work, because it has a default.']],
    },
    {
      task: 'Write {{profile(cases, n_fit)}} for shares 0, 0.1, ... 1, print one line per share, and plot the error against the share.',
      where: '**src/ident.py**, then {{if __name__ == \'__main__\':}}. Save the plot as **figures/profile.png** (make the folder). Run {{python -m src.ident}}.',
      pattern: 'shares = np.linspace(0, 1, 11)\nrows = [(s, *refit(s)) for s in shares]',
      check: 'Every error is between about **8.96 and 9.58** cases a day, against **9.20** for the true curve: nearly flat. All water (share 1) fits as well as half and half. The case data cannot tell you the split.',
      mistakes: [['**One share has an error of 30 or more**', 'The optimiser got stuck. Start it from the neighbouring share\'s answer, or from a few starting points, and keep the best.']],
    },
    {
      task: 'Turn your step 6 covariance into a correlation matrix and name the worst pair.',
      where: 'Same block, after the profile.',
      pattern: 'se = np.sqrt(np.diag(cov))\ncorr = cov / np.outer(se, se)        # the lesson\'s covariance ÷ (σ₁ × σ₂), all pairs at once',
      check: 'Synthetic: β_I with β_W **−0.993**, β_I with γ **−0.988**, β_W with γ **+0.999**: the worst pair is **β_W and γ**. Write that sentence in your notes for the README.',
      mistakes: [['**The diagonal is not 1**', 'Divide by {{np.outer(se, se)}}, not by {{se}} alone.']],
    },
    gitSave('Step 7: identifiability profile and correlations', 'git add src/ tests/ figures/'),
  ],
  // Step 8: compare interventions at equal cost
  [
    {
      task: 'In **intervene.py**, write {{cases(beta_I, beta_W, gamma, xi=0.1, delta=0.2, vaccinated=0.0, days=365)}}: how many of 10,000 fall ill in a year, with an optional share vaccinated before the start.',
      where: '**src/intervene.py**. Vaccinated people start in R: S starts at 1 − vaccinated − i0.',
      pattern: 'y = np.array([1 - protected - i0, i0, 0.0, protected])\n# ... step it for a year ...\nill = (1 - protected - y[0]) * 10000',
      patternNote: 'You can give {{simulate}} a {{vaccinated=0.0}} input instead, so it starts there. A year is long enough for everything here.',
      check: 'Test town ({{0.25, 0.5, 0.25}}): **7,968** with nothing, **3,579** with 30% vaccinated: the lesson\'s 7,968 and 3,577 from the final size equation.',
      mistakes: [['**Vaccinated gives 6,579**', 'You counted the vaccinated as cases. Subtract from 1 − vaccinated, not from 1.']],
    },
    {
      task: 'State what the budget buys, with costs, and write {{all_actions(beta_I, beta_W, gamma, xi=0.1, delta=0.2)}}: cases with nothing, chlorination, vaccination and sanitation.',
      where: '**src/intervene.py**: constants at the top with a comment for each cost and where it came from.',
      pattern: "BUDGET = 30000\nCHLORINE_FACTOR = 3.0     # budget buys delta x 3   (cost per well-week: ...)\nVACCINE_SHARE = 0.30      # 3,000 doses at 10 each   (cost per dose: ...)\nSANITATION_FACTOR = 0.6   # budget buys xi x 0.6     (cost per latrine: ...)",
      patternNote: 'These are the lesson\'s made-up prices: use them so your numbers match, then put real, cited costs in the README and rerun.',
      check: 'Test town: nothing **7,968**, chlorinate **4,546**, vaccinate **3,579**, sanitation **6,421**. Vaccination wins at a water share of 0.5.',
    },
    {
      task: 'Rank the three against the water share, with R0 held at 2, using {{split_params(s, 0.25, 0.2)}} from step 7.',
      where: '**src/intervene.py**, under {{if __name__ == \'__main__\':}}. Run {{python -m src.intervene}}.',
      check: 'Share 0.3: chlorinate **6,421**, vaccinate **3,579**, sanitation **7,168**. Share 0.8: chlorinate **15**, sanitation **4,781**. Chlorination overtakes vaccination at a share of about **0.57**. That is the conditional answer the guide wants.',
      hints: ['Bisection between 0.3 and 0.8 on "chlorinate minus vaccinate" finds the swap.'],
    },
    {
      task: 'Carry the uncertainty through: draw 300 rate sets from your fit, run all three actions on each, and report cases averted as median and 5th to 95th percentile.',
      where: '**src/intervene.py**: {{averted(p)}} and {{with_uncertainty(p, cov, n_draws=300, seed=1)}}.',
      pattern: "rng = np.random.default_rng(seed)\ndraws = np.exp(rng.multivariate_normal(np.log(p), cov, size=n_draws))   # the fit is in logs\nlo, mid, hi = np.percentile(values, [5, 50, 95])",
      check: 'From the synthetic fit, about: chlorination **780 to 8,660** (median 5,780), vaccination **3,780 to 4,430** (median 4,310), sanitation **400 to 2,900**. Chlorination\'s range is huge because the water share is not identifiable; vaccination does not depend on it. This takes about 30 s.',
      mistakes: [['**Negative rates, or nan**', 'You drew the rates themselves from the covariance. The covariance is for the logs: draw logs, then {{np.exp}}.']],
    },
    gitSave('Step 8: interventions at equal cost, with uncertainty'),
  ],
  // Step 9: decide where the chlorine goes
  [
    {
      task: 'Give the nine settlements populations, more people downhill, and work out how many people live downstream of each well.',
      where: '**src/intervene.py**: {{POP = np.array([400, 400, 400, 800, 1200, 800, 1000, 2000, 3000])}} and {{DOWN_POP}}, using {{downstream}} from **network.py**.',
      pattern: "people_below = np.array([sizes[reachable(j)].sum() for j in range(len(sizes))])",
      check: '{{DOWN_POP}} is **[6800, 7000, 7000, 6000, 5800, 3000, 5000, 3000, 0]**.',
    },
    {
      task: 'Write {{simulate_town(policy, seed, days=150)}}: a random outbreak on the network, in whole people, where each day the policy picks two wells to chlorinate. Return total cases.',
      where: '**src/intervene.py**. Start: {{rng = np.random.default_rng(seed)}}, a random start settlement {{rng.integers(0, 9)}} with 5 cases.',
      pattern: "# each small step dt, for all 9 settlements at once:\nnew = rng.binomial(S, 1 - np.exp(-(beta_I * I / POP + beta_W * W) * dt))\nrec = rng.binomial(I, 1 - np.exp(-gamma * dt))\n# W: shedding xi * I / POP, decay (delta + extra where treated), and the pipes, as in step 5",
      patternNote: 'Treated wells get an extra decay of 2.0 per day for 3 days ("raises its decay sharply for several days"). Use the test rates, k = 0.02 and dt = 0.1. Pick wells once a day.',
      check: 'Run it twice with the same policy and seed: **the same total** both times. That is what "identical seeds" buys you.',
      mistakes: [['**Different totals each run**', 'Something draws from {{np.random}} directly instead of your {{rng}}. Every draw must come from the seeded {{rng}}.'], ['**W goes negative**', 'The extra decay times dt must stay below 1. With dt = 0.1 and 2.2 per day it is 0.22: fine.']],
    },
    {
      task: 'Write the three policies as scores, and treat the two wells with the highest score each day.',
      where: 'Inside {{simulate_town}}, at the start of each day.',
      pattern: "top2 = np.argsort(-score, kind='stable')[:2]",
      patternNote: "Most cases: score = yesterday's new cases per settlement. Highest load: score = W. Upstream of the densest: score = {{DOWN_POP}}.",
      check: 'Print the chosen wells on day 0 for the upstream policy: **[1, 2]** (7,000 people below each).',
    },
    {
      task: 'Write {{score_policies(n=200)}}: run every policy (and "none") on seeds 0 to 199, report each mean with its 95% interval, and the paired difference most-cases minus upstream.',
      where: '**src/intervene.py**, then {{if __name__ == \'__main__\':}}. Run {{python -m src.intervene}} (about 40 s).',
      pattern: "d = totals['cases'] - totals['upstream']      # outbreak by outbreak, same seeds\nhalf = 1.96 * d.std(ddof=1) / np.sqrt(len(d))",
      check: 'The reference run gave about: none **4,614 ± 202**, most cases **178 ± 34**, highest load **125 ± 22**, upstream **4,213 ± 238**. Your numbers will differ with your details, but the paired interval must be narrower than either policy\'s own.',
    },
    {
      task: 'Read your result honestly, and write down why the winner wins.',
      check: 'The guide expects upstream to beat most cases. In this model it does **not**: a fixed upstream pair is far from most outbreaks, while a settlement\'s own well is where its bacteria are, and the pipes (k = 0.02) are slow. Report what your run shows. Then try a version where the guide\'s reasoning holds (faster pipes, wells that only receive water) and say which conditions flip it.',
      hints: ['A fairer upstream policy is dynamic: score = W × {{DOWN_POP}}, so you treat contaminated wells with many people below. In the reference it beat static upstream (736 cases) but still lost to most cases.'],
    },
    gitSave('Step 9: three chlorine policies on identical seeds'),
  ],
  // Step 10: build the 3D town viewer
  [
    {
      task: 'Write {{colour_position(W)}} in **viewer.py**: the lesson\'s log colour bar from 1e-4 (0, clean) to 1 (1, worst), clipped to 0 to 1.',
      where: '**src/viewer.py**, under {{build_town}}.',
      pattern: 'pos = (np.log10(np.maximum(x, 1e-12)) - lo) / (hi - lo)   # maximum avoids log10(0)\npos = np.clip(pos, 0, 1)',
      check: '{{colour_position(0.01)}} is **0.5**, {{colour_position(0.0)}} is **0.0**. The worst well in the run reaches W = **0.063** (bottom well, day 92): **0.70** on the bar.',
      mistakes: [['**RuntimeWarning: divide by zero in log10**', 'Clean wells have W = 0 exactly. Use {{np.maximum(W, 1e-12)}} first.']],
    },
    {
      task: 'Run the network once and keep every day: the viewer only shows stored days.',
      where: '**src/viewer.py**: a function {{play_town(hist)}} that takes the {{(161, 4, 9)}} array from {{simulate_network}}.',
      check: 'At day 40, the bar positions of the nine wells are about **[0, 0.42, 0, 0, 0.26, 0.05, 0, 0.05, 0]**: only well 1 and the wells below it are stained.',
    },
    {
      task: 'Colour each well and pipe by W, and each settlement\'s houses by the share ill, for day d.',
      where: 'Inside {{play_town}}. Keep the meshes you add in lists, so you can change their colour later instead of adding new ones.',
      pattern: "actor = pl.add_mesh(ball, color='white')\nactor.prop.color = cmap(pos)[:3]     # matplotlib: cmap = plt.get_cmap('Blues')",
      patternNote: 'A pipe takes the colour of the well at its start: that is the water in it.',
      check: 'Day 29: well 1 passes W = 0.001. Day 40: well 4 does. Day 57: the bottom well. Houses go red later: settlement 1 on day 36, the bottom one on day 65.',
      mistakes: [['**Everything turns red at once**', 'You rescaled the colours each day. Keep the bar fixed from 1e-4 to 1 for the whole run.']],
    },
    {
      task: 'Step through the days with the case curve underneath, and make **main.py** run it.',
      where: '**src/viewer.py** ({{play_town}}) and **src/main.py**.',
      pattern: "pl.add_slider_widget(lambda d: show_day(int(d)), [0, 160], value=0, title='day')",
      patternNote: 'A slider is the simplest way to step days; a 2D chart with {{pv.Chart2D}} (or a matplotlib window beside it) carries the case curve with a marker at day d.',
      check: '{{python -m src.viewer}}: dragging the slider, the stain runs down the pipes and the houses follow days later. 160 days at 4 days a second would be a **40 s** playback.',
      mistakes: [['**The window freezes while it plays**', 'You are simulating inside the drawing loop. Simulate once, before; the slider only looks up stored days.']],
    },
    gitSave('Step 10: 3D town viewer with contamination and cases'),
  ],
  // Step 11: write it up
  [
    {
      task: 'Write the README\'s results: R0 derivation, the SIR reduction, and the threshold agreement.',
      where: '**README.md**, a section per result.',
      check: 'It says: R0 = 2.0 for the test numbers; SIR reduction gap **0.0** (test allows 1e-9); threshold 0.3 by algebra, about **0.30001** by the scan, with the method named.',
    },
    {
      task: 'Write the fit, with the held-back error and the identifiability finding.',
      where: '**README.md**.',
      check: 'Fit error and held-back error reported **separately**, for your real outbreak (with the synthetic 9.00 and 4.15 as the check that the code works). The flat profile and the worst pair (β_W and γ, +0.999 on the synthetic data) stated plainly.',
    },
    {
      task: 'Write the intervention ranking with its condition, the chlorine policy result, and the limits.',
      where: '**README.md**.',
      check: 'A sentence like "chlorination beats vaccination only if more than about 57% of R0 goes through water, and the data cannot tell us whether it does". **Limits**: no age structure, no seasonality, a made-up network, partly unidentifiable parameters, made-up costs if you kept them.',
    },
    {
      task: 'Add the fit figure with the held-back period marked, and a screenshot of the viewer. Cite the outbreak data source.',
      where: '**figures/fit.png**: shade days after n_fit with {{plt.axvspan}}. Screenshot with {{pl.screenshot(\'figures/town.png\')}}.',
      pattern: "plt.axvspan(n_fit, len(cases), color='grey', alpha=0.2, label='held back')",
      check: 'Both images show in the README on GitHub. The source line names who published the data, when, and its conditions of use.',
    },
    gitSave('Step 11: write-up', 'git add README.md figures/ src/'),
  ],
];
