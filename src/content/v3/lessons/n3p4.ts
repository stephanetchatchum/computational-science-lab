/**
 * Lessons for project n3p4 (The Drug Is Losing): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Numbers are checked in tests/lessons_n3p4.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, DEFS } from '../lessonKit.js';

const P1 = 'Project 1, Nobody Is Flying It', P3 = 'Project 3, Dodge the Debris', P4 = 'Project 4, Locust War', P5 = 'Project 5, Find the Submarine';
const P6 = 'Project 6, Radiation Shield', P8 = 'Project 8, Voyager', P9 = 'Project 9, Landing on a Comet', P10 = 'Project 10, Cholera';

const SVG_SPEEDS = S(560, 190, DEFS +
  T(20, 40, 'a fast process', '#f0883e') + `<path d="M150 40 L170 40 L172 20 L176 60 L180 40 L540 40" fill="none" stroke="#f0883e" stroke-width="2.5"/>` +
  T(20, 110, 'a slow process', '#58a6ff') + `<path d="M150 125 C 260 125, 380 85, 540 80" fill="none" stroke="#58a6ff" stroke-width="2.5"/>` +
  T(150, 160, 'one step must be short enough for the spike...', '#8b949e', 'start', 13) + T(150, 180, '...even though you only care about the slow curve', '#8b949e', 'start', 13));
const SVG_MAP = S(560, 250,
  `<rect x="80" y="20" width="440" height="180" fill="rgba(88,166,255,.25)"/>` +
  `<path d="M80 20 L300 20 C 260 80, 200 120, 80 150 Z" fill="rgba(240,136,62,.35)"/>` +
  `<path d="M520 120 C 430 140, 380 170, 360 200 L520 200 Z" fill="rgba(63,185,80,.35)"/>` +
  T(130, 60, 'cycling wins', '#f0883e') + T(300, 120, 'combination wins', '#58a6ff') + T(400, 185, 'one drug wins', '#3fb950', 'start', 13) +
  T(300, 225, 'fitness cost →', '#8b949e', 'middle', 13) + `<text x="40" y="110" fill="#8b949e" font-size="13" text-anchor="middle" transform="rotate(-90 40 110)">mutation rate (log) →</text>` +
  T(300, 245, 'made-up example: your map will look different', '#e3b341', 'middle', 12));
const SVG_PATCH = S(560, 170, R(20, 30, 230, 110, '#58a6ff', 'rgba(88,166,255,.08)') + T(135, 25, 'what the model knows', '#58a6ff', 'middle', 13) +
  T(40, 70, 'total = 4.0e8 cells', '#e6edf3', 'start', 13) + T(40, 100, 'resistant = 12%', '#e6edf3', 'start', 13) +
  R(270, 30, 270, 110, '#f0883e', 'rgba(240,136,62,.08)') + T(405, 25, 'what you drew', '#f0883e', 'middle', 13) +
  T(285, 70, 'counts and colours: real', '#3fb950', 'start', 13) + T(285, 100, 'where the patch sits: made up', '#f85149', 'start', 13));

export const LESSONS: Lesson[][] = [
  // Step 1: put the colony on screen
  [
    { title: 'Doubling', subject: 'Science', screens: [
      ev('One becomes two', 'A bacterium grows, then splits into two. Each of those splits into two. In warm broth some bacteria split about every 20 minutes. Nothing about the rule tells them to stop.'),
      recall(`From ${P4}, Go further: breeding`, 'Multiplying by the same number every generation is **exponential growth**: **N = N₀ × R^g**. For bacteria the multiplier is **R = 2**, and a generation is one **doubling time**.'),
      board('Spot the pattern', ['start: 1 cell, doubling every 20 minutes', '1 hour = 3 doublings: 2³ = 8 cells', '2 hours = 6 doublings: 2⁶ = 64 cells', '10 hours = 30 doublings: 2³⁰ = 1,073,741,824 cells', 'doublings = minutes ÷ doubling time']),
      play('Slow, slow, then everything', 'For hours almost nothing shows. Then the line leaves the screen.', 'n3p4_doubling'),
      word('Writing huge numbers', 'Counting zeros is error-prone, so scientists write **1e9** for 1 followed by 9 zeros: a billion. **1e6** is a million. Python understands the same: {{K = 1e9}}. A dish of broth holds roughly 1e9 cells.'),
      turnN('One cell doubles every **30 minutes**. How many cells after **6 hours**?', 4096, 0, '6 hours = 360 minutes = 12 doublings. 2¹² = **4,096** cells.'),
    ] },
    { title: 'A cloud that doubles on a timer', subject: 'Programming', screens: [
      recall(`From ${P5}, step 1`, '**PyVista** draws 3D shapes in a window you can turn with the mouse. A **Plotter** is the window; you add things to it, then call {{show()}}.'),
      word('Points, and a timer', '{{add_points}} draws a cloud of dots from an array with one row per dot and three columns, x, y, z. {{add_timer_event}} calls a function of yours again and again, every so many milliseconds, so the picture can change while you watch.'),
      code('In code', 'A generic example: ten dots that double every second. Each tick, every dot gets a slightly shifted twin, and the old cloud is swapped for the new one.', "import numpy as np\nimport pyvista as pv\n\nrng = np.random.default_rng(0)\npts = rng.normal(0, 1, size=(10, 3))\npl = pv.Plotter()\ncloud = pl.add_points(pts, color='lime', point_size=6)\n\ndef tick(step):\n    global pts, cloud\n    pts = np.vstack([pts, pts + rng.normal(0, 0.3, size=pts.shape)])\n    pl.remove_actor(cloud)\n    cloud = pl.add_points(pts, color='lime', point_size=6)\n\npl.add_timer_event(max_steps=12, duration=1000, callback=tick)\npl.show()"),
      word('Why keep a wrong picture', 'Your cloud will grow past the edge of the dish, which a real colony cannot do. Keep this version. Next to the one with a ceiling, it shows exactly what a carrying capacity does.'),
      turnN('The example starts with **10** dots and doubles **12** times. How many dots are there at the end?', 40960, 0, '10 × 2¹² = 10 × 4,096 = **40,960** dots.'),
    ] },
  ],
  // Step 2: write the checks, starting with one strain
  [
    { title: 'The logistic curve, exactly', subject: 'Maths', screens: [
      recall(`From ${P4}, Go further: breeding`, 'Nothing grows forever. Growth that is fast when numbers are small and stops at the **carrying capacity K** is **logistic growth**: an S-shaped curve.'),
      recall(`From ${P8}, step 2`, 'A rule for how something changes is a **differential equation**, dy/dt = f(t, y). Here the population is n and the rule is **dn/dt = r × n × (1 − n/K)**. The bracket is the room left in the dish.'),
      word('The growth rate r', '**r** is the growth rate per hour while the dish is nearly empty. r = 0.8 per hour means 0.8 new cells per cell per hour, so n grows like **e^(rt)**, the e from Project 6.'),
      board('This one has an exact answer', ['n(t) = K × n0 × e^(rt) ÷ (K + n0 × (e^(rt) − 1))', 'check t = 0:  e⁰ = 1, so  K × n0 ÷ (K + 0) = n0  ✓', 'check t huge:  the n0 × e^(rt) parts swamp K', '   so  n → K × n0 e^(rt) ÷ (n0 e^(rt)) = K  ✓', 'both ends behave, so the formula can be trusted']),
      play('Exact against plain exponential', 'They agree at first, then the logistic curve bends over at K.', 'n3p4_logistic'),
      turnR('Why is an exact solution worth having before you write any solver?', 'It gives the right answer to compare against. If your solver disagrees with the formula on the single-strain case, the solver is wrong, and you know before any drug or mutation hides the mistake.'),
    ] },
    { title: 'When is the dish half full?', subject: 'Maths', screens: [
      recall(`From ${P6}, step 2`, '**ln**, the natural log, is the button that undoes e: if **e^a = b** then **a = ln(b)**. In Python, {{np.log}}.'),
      board('Set n = K/2 and solve', ['K n0 e^(rt) ÷ (K + n0 (e^(rt) − 1)) = K/2', 'cross-multiply:  2 n0 e^(rt) = K + n0 e^(rt) − n0', 'tidy:  n0 e^(rt) = K − n0', 'so  e^(rt) = K/n0 − 1', 'and  t = ln(K/n0 − 1) ÷ r']),
      board('With the test\'s numbers', ['r = 0.8 per hour,  K = 1e9,  n0 = 1e6', 'K/n0 − 1 = 1,000 − 1 = 999', 'ln(999) = 6.907', 't = 6.907 ÷ 0.8']),
      turnN('Finish it: with **r = 0.8**, **K = 1e9** and **n0 = 1e6**, after how many hours is the dish half full?', 8.63, 0.02, 't = ln(999) ÷ 0.8 = 6.907 ÷ 0.8 = **8.63 hours**. If your simulation crosses 5e8 at 3 hours or 20 hours, something is wrong.'),
    ] },
    { title: 'Close enough, measured as a fraction', subject: 'Programming', screens: [
      recall(`From ${P1}, step 7`, 'Decimals are stored slightly rounded, so tests check that numbers are **close**, with {{np.isclose}}, never equal with {{==}}.'),
      word('Relative tolerance', '{{atol}} allows a fixed gap, like 0.02. For numbers near a billion that is far too strict. {{rtol=1e-6}} allows a gap of **one millionth of the expected value** instead: it scales with the size of the number.'),
      board('What the first test allows', ['exact n at t = 10 h:  748,992,325 cells', 'allowed gap = 1e-6 × 748,992,325', '= about 749 cells out of 749 million']),
      board('That rules out plain Euler', ['Euler with dt = 1e-4 is off by about 5 parts in 100,000', 'that is 50 times more than the test allows', 'RK4 from Project 8, same dt: about 5 parts in 10¹⁵', 'so step your strains with RK4']),
      turnN('Expected value **2,000,000**, {{rtol=1e-6}}. How big a gap, in cells, does the test allow?', 2, 0, '1e-6 × 2,000,000 = **2** cells.'),
    ] },
  ],
  // Step 3: write multi-strain growth with mutation
  [
    { title: 'Strains sharing one dish', subject: 'Science', screens: [
      ev('Two kinds of weed in one flower bed', 'Two kinds of weed grow in one bed. The bed only holds so many plants, whichever kind they are. A plant of one kind takes space from both kinds.'),
      word('Strain and fitness cost', 'A **strain** is one type of the same bacterium. A strain that resists a drug usually pays for it with slower growth: its **fitness cost**. Ordinary r = 0.8, resistant r = 0.7: a cost of **0.1 per hour**.'),
      board('The room is shared', ['room = 1 − (all cells together) ÷ K', 'ordinary 6e8, resistant 2e8, K = 1e9', 'room = 1 − 8e8 ÷ 1e9 = 0.2', 'ordinary grows 0.8 × 6e8 × 0.2 = 9.6e7 per hour', 'resistant grows 0.7 × 2e8 × 0.2 = 2.8e7 per hour']),
      play('See the bug', 'Set "share the room" to 0: each strain counts only itself, and the total sails past K.', 'n3p4_strains'),
      recall(`From ${P10}`, 'Several populations that change together form a **system of ODEs**. One step updates every population from the same old values, then moves time on.'),
      turnN('Ordinary **3e8**, resistant **1e8**, **K = 1e9**, ordinary r = **0.8**. How many ordinary cells are added per hour, in millions?', 144, 0.5, 'room = 1 − 4e8 ÷ 1e9 = 0.6. Growth = 0.8 × 3e8 × 0.6 = 1.44e8 = **144 million** per hour.'),
    ] },
    { title: 'Mutation: a trickle between strains', subject: 'Science', screens: [
      ev('Copying mistakes', 'Copy a long recipe by hand a million times and a few copies will have a typo. Cells copy their DNA every time they split, and a rare typo can make an ordinary cell resistant, or a resistant one ordinary again.'),
      word('Mutation rate', 'The **mutation rate**, **μ** (mu), is the fraction of a strain that turns into the other strain each hour. It is tiny: 1e-6 means one cell in a million per hour. It runs **both ways**.'),
      board('One step of mutation', ['moved = μ × cells × dt', 'ordinary 5e8, μ = 1e-6 per hour:  500 cells per hour', 'with dt = 0.01 h:  5 cells per step', 'take them from ordinary, add them to resistant', 'and do the same the other way round']),
      code('In code, generically', 'Two tanks with a small leak each way. Arrays hold one number per tank, so one line updates both.', 'import numpy as np\nlevel = np.array([500.0, 20.0])\nleak = 0.01\nflow = leak * level            # out of each tank\nlevel = level - flow + flow[::-1]   # [::-1] swaps: each gets the other\'s'),
      turnN('Ordinary **2e8** cells, **μ = 1e-7** per hour, **dt = 0.5** h. How many cells move to resistant in one step?', 10, 0, '2e8 × 1e-7 × 0.5 = **10** cells.'),
    ] },
  ],
  // Step 4: add the drug
  [
    { title: 'Half-life: how a drug fades', subject: 'Science', screens: [
      ev('A bath going cold', 'The body clears a drug a bit like a leaking bucket. The fuller it is, the faster it leaks, so the level falls quickly at first and then more and more slowly.'),
      word('Half-life', 'The **half-life** is the time it takes for half of the drug to go. It is the same at any level: from 8 to 4 takes as long as from 2 to 1. Every drug has a published half-life; cite where yours comes from.'),
      board('Halving, again and again', ['half-life 4 hours, start at 8 mg/L', 'after 4 h:  4 mg/L', 'after 8 h:  2 mg/L', 'after 12 h:  1 mg/L']),
      recall(`From ${P6}, step 2`, 'Something that loses the same fraction for every step forward falls like **e^(−μx)**. Here the step is time: **C = C0 × e^(−k t)**.'),
      board('From half-life to k', ['after one half-life, e^(−k × t½) = 1/2', 'take ln of both sides:  −k × t½ = ln(1/2) = −0.693', 'so  k = 0.693 ÷ t½ = ln 2 ÷ t½', 't½ = 4 h:  k = 0.173 per hour']),
      play('Play with it', 'Change the half-life. The dots always halve.', 'n3p4_halflife'),
      turnN('A drug has a half-life of **6 hours**. What is k, per hour?', 0.1155, 0.001, 'k = ln 2 ÷ 6 = 0.693 ÷ 6 = **0.1155** per hour.'),
    ] },
    { title: 'MIC and the kill rate', subject: 'Science', screens: [
      ev('Weedkiller strength', 'Spray weeds with very weak weedkiller and they keep growing. Make it stronger and at some level they stop growing. Stronger still and they die faster, but only up to a point.'),
      word('MIC', 'The **minimum inhibitory concentration**, **MIC**, is the drug level that just stops a strain growing. A resistant strain has a higher MIC: you need more drug to stop it.'),
      word('A kill rate', 'Your kill rate per hour can be **kmax × x ÷ (1 + x)**, with **x = C ÷ MIC**. At C = MIC, x = 1 and the kill is kmax ÷ 2. Choose **kmax = 2r**, and at the MIC killing exactly cancels growth, which is what MIC means.'),
      play('Two strains, one drug level', 'Find a level that shrinks the ordinary strain but not the resistant one.', 'n3p4_kill'),
      turnN('kmax = **1.6** per hour, MIC = **1** mg/L, C = **3** mg/L. What is the kill rate per hour?', 1.2, 0.001, 'x = 3 ÷ 1 = 3. Kill = 1.6 × 3 ÷ (1 + 3) = **1.2** per hour, more than the growth of 0.8, so this strain shrinks.'),
    ] },
    { title: 'Doses make a sawtooth', subject: 'Science', screens: [
      ev('Topping up', 'Top up a leaking bucket every few hours. Each top-up jumps the level up, the leak pulls it down, and some water is still there when you top up again.'),
      board('Dose 8 mg/L every 8 h, half-life 4 h', ['dose 1:  8', 'just before dose 2 (two half-lives):  8 ÷ 4 = 2', 'just after dose 2:  2 + 8 = 10', 'just before dose 3:  10 ÷ 4 = 2.5', 'each peak a little higher than the last']),
      play('Three doses a day', 'Read how long the level stays above each MIC.', 'n3p4_sawtooth'),
      word('Time above MIC', 'What matters for each strain is the **time above its MIC**: hours when the drug is winning against it. Dosing schedules are designed around this number. Note it in your README.'),
      board('Counting halvings', ['peak 10 mg/L, MIC 1.25 mg/L, half-life 4 h', '10 → 5 → 2.5 → 1.25:  three halvings', '3 × 4 h = 12 h above the MIC']),
      code('Marking the MICs on a plot', '{{plt.axhline}} draws a flat line across the whole plot.', "plt.plot(times, conc, label='drug')\nplt.axhline(1.0, linestyle='--', label='MIC, ordinary')\nplt.axhline(16.0, linestyle='--', label='MIC, resistant')\nplt.legend(); plt.show()"),
      turnN('Peak **12 mg/L**, MIC **1.5 mg/L**, half-life **3 h**, no more doses. How many hours is the level above the MIC?', 9, 0.01, '12 → 6 → 3 → 1.5 is three halvings. 3 × 3 h = **9 hours**.'),
    ] },
  ],
  // Step 5: demonstrate stiffness and measure the limit
  [
    { title: 'Fast and slow together: stiffness', subject: 'Maths', screens: [
      ev('A snail and a hummingbird', 'Film a snail with a hummingbird in the same shot. To catch the wings you need hundreds of frames a second, even though the snail barely moves. The fast thing sets the frame rate.', SVG_SPEEDS),
      word('Time scale', 'Something that decays at rate **k** per hour changes noticeably in about **1/k** hours: its **time scale**. k = 0.8 per hour: about 1.25 hours. k = 1,000 per hour: about a thousandth of an hour.'),
      word('Stiff', 'A system with very fast and very slow parts together is **stiff**. With an ordinary step-by-step solver the fast part forces tiny steps, even after it has died away and only the slow part is still changing.'),
      turnN('A process has **k = 1,000** per hour. What is its time scale 1/k, in **seconds**?', 3.6, 0.01, '1/1,000 hour = 3,600 ÷ 1,000 = **3.6 seconds**. Bacteria change over hours. That is a stiff pair.'),
    ] },
    { title: 'Why explicit Euler explodes', subject: 'Maths', screens: [
      recall(`From ${P8}, step 3`, 'An **Euler step** uses the slope where you are now: **y_new = y + dt × f(y)**. A method like this, which only uses what you already know, is called **explicit**.'),
      board('Euler on the test problem y′ = −k y', ['y_new = y + dt × (−k y)', 'y_new = (1 − k dt) × y', 'every step multiplies y by the same number, 1 − k dt']),
      play('Watch the multiplier', 'Slide k dt from 0.5 up past 2.', 'n3p4_multiplier'),
      board('When does it shrink?', ['k dt = 0.5:  × 0.5   shrinks', 'k dt = 1.5:  × −0.5  flips sign, still shrinks', 'k dt = 2.2:  × −1.2  flips and GROWS', 'shrinks only while  −1 < 1 − k dt < 1', 'so  0 < k dt < 2,  that is  dt < 2/k']),
      recall(`From ${P1}, Go further: breaking gain`, 'This is the same rule as an over-steering controller: each correction multiplied the miss by (1 − k a), stable only while 0 < k a < 2.'),
      board('Your verified number', ['k = 1,000 per hour', 'limit = 2 ÷ 1,000 = 0.002 hours', 'just above it, dt = 0.0022:  × −1.2 per step', 'after 200 steps:  1.2²⁰⁰ ≈ 6.9e15']),
      play('On a log scale', 'Red is explicit Euler, green is the implicit method of the next step. Move the step a little either side of the limit.', 'stiffness', { k: 1000, ratio: 1.1 }),
      turnN('k = **1,000**, dt = **0.0022**. What number multiplies y at every explicit Euler step?', -1.2, 0.001, '1 − 1,000 × 0.0022 = 1 − 2.2 = **−1.2**. Its size is above 1, so y flips sign and grows every step.'),
    ] },
    { title: 'Measuring the limit of the full model', subject: 'Programming', screens: [
      word('The full model has no formula', 'For y′ = −k y the limit is 2/k on paper. Your full model has many rates at once, so measure it: try a step, run, and ask "did anything blow up or go negative?" The fastest rate sets the limit, roughly 2 ÷ that rate.'),
      recall(`From ${P3}, step 2`, '**Bisection** halves a gap that has "yes" at one end and "no" at the other, until the gap is as small as you need.'),
      code('Bisection on a yes/no question', 'A generic example: the largest load a shelf holds, where {{holds(w)}} answers True or False.', 'lo, hi = 0.0, 100.0      # holds at lo, breaks at hi\nwhile hi - lo > 0.01:\n    mid = (lo + hi) / 2\n    if holds(mid):\n        lo = mid\n    else:\n        hi = mid\nprint(lo)'),
      turnN('Stable at dt = 0, unstable at dt = **0.004**. How many halvings until the gap is below **0.00001**?', 9, 0, '0.004 ÷ 2⁸ = 0.0000156, still too big. 0.004 ÷ 2⁹ = 0.0000078. **9** halvings.'),
    ] },
  ],
  // Step 6: write the implicit solver
  [
    { title: 'Backward Euler: use the slope where you land', subject: 'Maths', screens: [
      ev('Jumping down a slope in the dark', 'Explicit: feel the slope where you stand and jump that way, however far. On a steep slope you overshoot badly. The other way: pick a landing spot whose slope, traced back, points to where you stand now.'),
      word('Implicit', 'A step that uses the slope at the **new** point is **implicit**: **y_new = y + dt × f(y_new)**. y_new is on both sides, so you have to **solve** for it. This one is **backward Euler**.'),
      board('Solve it for y′ = −k y', ['y_new = y + dt × (−k × y_new)', 'bring y_new terms together:  y_new + k dt × y_new = y', 'y_new × (1 + k dt) = y', 'y_new = y ÷ (1 + k dt)', 'k = 1,000, dt = 1:  y_new = y ÷ 1,001. Shrinks, at any step.']),
      play('One step each', 'Slide k dt up. Orange dives below zero; green never does.', 'n3p4_backstep'),
      word('The price', 'Stable is not the same as accurate. Backward Euler is first order, like Euler: at a huge step it stays tame but is not precise. Its win is that the step can follow the slow part, not the fast one.'),
      turnN('y′ = −k y with **k = 4**, **dt = 0.5**, and y = **6** now. What is y after one backward Euler step?', 2, 0.001, 'y_new = 6 ÷ (1 + 4 × 0.5) = 6 ÷ 3 = **2**.'),
    ] },
    { title: 'Newton inside every step', subject: 'Maths', screens: [
      recall(`From ${P3}, step 3`, '**Newton\'s method** finds where g(z) = 0: guess, then jump along the tangent, **z = z − g(z) ÷ g′(z)**. Near the answer it gains digits very fast. Started badly, it can wander.'),
      word('The step as a root', 'Your growth law has no neat rearrangement. Write the implicit step as a root problem: find z with **g(z) = z − y − dt × f(z) = 0**. Its slope is **g′(z) = 1 − dt × f′(z)**.'),
      board('A logistic step, K = 1 for neat numbers', ['f(z) = 0.8 z (1 − z),  f′(z) = 0.8 (1 − 2z)', 'y = 0.5,  dt = 1', 'start from the explicit guess:  z = 0.5 + 0.8 × 0.5 × 0.5 = 0.7', 'g(0.7) = 0.7 − 0.5 − 0.8 × 0.7 × 0.3 = 0.032', 'g′(0.7) = 1 − 0.8 × (1 − 1.4) = 1.32']),
      code('Capped, with a way out', 'A generic Newton loop. It stops when the jump is tiny, and gives up after 20 tries so the caller can retry with a smaller step.', 'def newton(g, dg, z, tol=1e-12):\n    for _ in range(20):\n        jump = g(z) / dg(z)\n        z = z - jump\n        if abs(jump) < tol:\n            return z\n    raise RuntimeError(\'no convergence\')'),
      turnN('Do one Newton jump from z = **0.7**, with g = **0.032** and g′ = **1.32**. What is the new z? (Three decimals.)', 0.676, 0.001, 'z = 0.7 − 0.032 ÷ 1.32 = 0.7 − 0.0242 = **0.676**. The exact answer is 0.67539: one jump got three digits.'),
    ] },
    { title: 'A fair race', subject: 'Programming', screens: [
      ev('Comparing two delivery vans', 'A van that carries twice as much but drives half as fast is not obviously better. Compare them on the same job: how long to deliver the same parcels.'),
      word('Matched accuracy', 'An implicit step costs more than an explicit one, because of the Newton loop. So do not compare cost per step. First check both agree at a small step, to 1e-6. Then time each one at the step that reaches the **same accuracy**, and report that ratio.'),
      recall(`From ${P3}, step 5`, 'Time code with {{time.perf_counter()}} before and after, and run it a few times, keeping the fastest.'),
      turnN('Explicit Euler must use dt = **0.002** hours. How many steps is a **30-day** run (720 hours)?', 360000, 0, '720 ÷ 0.002 = **360,000** steps. At dt = 1, the implicit solver needs 720.'),
    ] },
  ],
  // Guide step 7 (Go further: predator and prey): side lab
  [
    { title: 'Foxes and rabbits', subject: 'Science', screens: [
      ev('Boom and bust', 'Lots of rabbits feed lots of foxes. The foxes eat the rabbits down, then starve. With few foxes, the rabbits recover, and the cycle starts again.'),
      word('The two equations', 'Prey x, predators y. **dx/dt = αx − βxy**: prey breed (α) and get eaten when they meet predators (β). **dy/dt = δxy − γy**: predators grow by eating (δ) and die off (γ). These are the **Lotka-Volterra** equations.'),
      play('Watch the cycle', 'Left: both populations over time. Right: the same run drawn as prey against predators.', 'predprey'),
      board('Where nothing changes', ['dy/dt = 0:  δxy = γy,  so  x = γ/δ', 'dx/dt = 0:  αx = βxy,  so  y = α/β', 'α = 1, β = 0.1, γ = 1.5, δ = 0.075']),
      turnN('With **γ = 1.5** and **δ = 0.075**, how many prey are there at the balance point?', 20, 0, 'x = γ/δ = 1.5 ÷ 0.075 = **20** prey.'),
    ] },
    { title: 'The phase portrait', subject: 'Maths', screens: [
      ev('A route without the clock', 'A map of a walk shows where you went, not when. Drawing prey against predators does the same for the two populations: the shape of the journey, with time left out.'),
      word('Phase portrait', 'A plot of one population against the other is a **phase portrait**. Each point is a state. Small arrows show which way each state moves. A state where nothing moves is a **fixed point**.'),
      recall(`From ${P8}, step 4`, '**RK4** takes four looks at the slope per step and is fourth order: halve dt and the error drops about 16 times. Use your own RK4 here.'),
      play('Closed loops', 'Leave K at "none": the run goes round one loop and comes back to where it started.', 'n3p4_phase'),
      turnN('With **α = 1** and **β = 0.1**, how many predators are there at the fixed point?', 10, 0, 'y = α/β = 1 ÷ 0.1 = **10** predators.'),
    ] },
    { title: 'A number that should never change', subject: 'Maths', screens: [
      recall(`From ${P8}, Go further: energy drift`, 'A true orbit keeps its energy. A solver that lets it drift is showing its own error, which makes drift an honest test of a solver.'),
      word('The conserved quantity', 'The classic model has its own unchanging number: **V = δx − γ ln x + βy − α ln y**. Along a true loop V stays exactly the same. Compute it at every step and watch how far it wanders.'),
      play('Euler against RK4', 'Same start, same step. Make the step smaller.', 'n3p4_lvdrift'),
      board('V at the fixed point', ['x = 20, y = 10', 'δx = 1.5,  γ ln x = 1.5 × 2.996 = 4.494', 'βy = 1,  α ln y = 2.303', 'V = 1.5 − 4.494 + 1 − 2.303']),
      turnN('Finish it: what is **V** at the fixed point (20, 10)? (Two decimals.)', -4.3, 0.01, 'V = 1.5 − 4.494 + 1 − 2.303 = **−4.30**. It is the smallest V can be; every loop has a larger, fixed V.'),
    ] },
    { title: 'Give the rabbits a ceiling', subject: 'Science', screens: [
      recall(`From step 2`, 'Logistic growth: the bracket (1 − x/K) shrinks growth to zero as the population reaches K.'),
      word('One change', 'Put the bracket on the prey only: **dx/dt = αx(1 − x/K) − βxy**. Now the loops stop repeating. Each lap is smaller, and the run spirals into the fixed point.'),
      play('Lower the ceiling', 'Slide K down from "none". The loop turns into a spiral.', 'n3p4_phase', { K: 100 }),
      board('The new fixed point', ['dy/dt = 0 still gives  x = γ/δ = 20', 'dx/dt = 0:  α(1 − x/K) = βy', 'y = (α/β)(1 − x/K)', 'K = 100:  y = 10 × (1 − 0.2) = 8']),
      turnN('With the prey ceiling at **K = 50**, how many predators are there at the fixed point?', 6, 0, 'y = 10 × (1 − 20/50) = 10 × 0.6 = **6** predators.'),
    ] },
  ],
  // Guide step 8 (page 7): search over schedules
  [
    { title: 'Three ways to give two drugs', subject: 'Science', screens: [
      ev('Weeds and weedkillers', 'A farmer sprays the same weedkiller every year, and resistant weeds take over. Another switches between two products. A third mixes both in one spray. Which keeps the field clearest?'),
      word('The three schedules', '**Monotherapy**: one drug the whole time. **Cycling**: drug A for a period, then drug B, then A again. **Combination**: both at once, at half dose each, so the total drug is the same.'),
      play('Thirty days', 'A toy model with three strains. Try each schedule, then change the cost and the period.', 'n3p4_schedule'),
      turnN('Cycling with a period of **3 days** over a **30-day** course. How many times does the drug switch?', 9, 0, '30 ÷ 3 = 10 blocks: A, B, A, ... Between 10 blocks there are **9** switches.'),
    ] },
    { title: 'Two numbers, not one', subject: 'Statistics', screens: [
      ev('A tidy garden full of one weed', 'A garden with very few weeds sounds good, until you learn every one of them is the kind nothing can kill. Next year it is worse.'),
      word('Resistant fraction', 'The **resistant fraction** is resistant cells ÷ all cells. A schedule can make the total small while making almost everything left resistant. Report **both** numbers for every schedule, every time.'),
      board('Which is better?', ['schedule 1:  total 1e5,  resistant 9e4  →  90%', 'schedule 2:  total 1e7,  resistant 1e5  →  1%', 'fewer cells, but nearly all resistant', 'more cells, but the drugs still work']),
      recall(`From ${P4}, Go further: spray planes`, 'Compare policies on equal terms: same starting colony, same 30 days, same total drug.'),
      turnN('**3e6** resistant cells out of **4e6** in total. What is the resistant fraction, in percent?', 75, 0, '3e6 ÷ 4e6 = 0.75 = **75%**.'),
    ] },
    { title: 'Running every schedule', subject: 'Programming', screens: [
      word('Schedules as functions', 'Write each schedule as a function that takes the time and returns the dose of each drug. Keep them in a dictionary by name, then one loop runs them all with everything else the same.'),
      code('In code, generically', 'Three watering plans for a plant, run through one simulation.', "plans = {\n    'daily': lambda day: 1.0,\n    'alternate': lambda day: 2.0 if day % 2 == 0 else 0.0,\n    'weekly': lambda day: 7.0 if day % 7 == 0 else 0.0,\n}\nfor name, plan in plans.items():\n    height = grow(plan, days=30)\n    print(f'{name:10s} {height:.1f} cm')"),
      turnN('One run is **30 days** at dt = **0.01** hours. How many steps is that?', 72000, 0, '30 × 24 = 720 hours. 720 ÷ 0.01 = **72,000** steps.'),
    ] },
  ],
  // Guide step 9 (Go further: sensitivity map)
  [
    { title: 'How much does the answer depend on what you assumed?', subject: 'Science', screens: [
      ev('A recipe and your oven', '"Bake for 30 minutes" works in the writer\'s oven. In a hotter oven the cake burns. A good recipe says which ovens it was tested in.'),
      recall(`From ${P9}`, 'Before trusting a result, change an input a little and see how much the result moves. That is **sensitivity**.'),
      word('Sensitivity analysis', 'A **sensitivity analysis** varies the uncertain inputs over their **plausible range**, the values published measurements allow, and records how the answer changes. Here: the mutation rate and the fitness cost. Cite where each range comes from.'),
      svgPic('A map of the winner', 'For every pair of values, run all the schedules and colour the square by which one won. This one is made up; yours will differ.', SVG_MAP),
      turnR('Your map is mostly blue, with an orange corner. What should your conclusion say?', 'That combination wins over most of the plausible range, cycling wins in that corner, and which applies depends on the real mutation rate and cost. Not "combination is best".'),
    ] },
    { title: 'Spacing values over powers of ten', subject: 'Maths', screens: [
      ev('Rulers and maps', 'A ruler marks every centimetre the same. A map of the solar system cannot: the distances run from thousands to billions of kilometres. Each step has to be a multiple, not a fixed amount.'),
      recall(`From ${P3}, Go further: step size`, 'A log scale gives each power of ten the same room: 0.001 to 0.01 gets as much space as 0.1 to 1.'),
      word('Log spacing', 'Published mutation rates run from about 1e-9 to 1e-5. Evenly spaced values would put almost all of them near 1e-5. **np.logspace(-9, -5, 5)** gives 1e-9, 1e-8, 1e-7, 1e-6, 1e-5: one per power of ten.'),
      code('A grid of runs', 'A generic two-setting sweep, kept in a 2D array so it can be drawn as a map. {{pcolormesh}} colours each square.', 'rates = np.logspace(-9, -5, 9)\ncosts = np.linspace(0.0, 0.3, 7)\nwinner = np.zeros((len(costs), len(rates)), dtype=int)\nfor i, c in enumerate(costs):\n    for j, m in enumerate(rates):\n        winner[i, j] = best_schedule(m, c)   # 0, 1 or 2\nplt.pcolormesh(rates, costs, winner); plt.xscale(\'log\')'),
      turnN('**9** mutation rates, **7** fitness costs, and **3** schedules at each pair. How many 30-day runs?', 189, 0, '9 × 7 × 3 = **189** runs.'),
    ] },
  ],
  // Guide step 10 (page 8): build the 3D colony viewer
  [
    { title: 'A billion cells, a few thousand dots', subject: 'Programming', screens: [
      ev('A map\'s scale', 'A map says "1 cm = 1 km". You do not draw every house; one mark stands for many. A colony picture works the same way.'),
      recall('From step 1', 'Your viewer already draws a cloud of points with PyVista and changes it on a timer.'),
      board('Choosing the scale', ['the model says:  1e9 cells, 3% resistant', 'draw 2,000 dots:  1e9 ÷ 2,000 = 500,000 cells per dot', 'orange dots = 2,000 × 0.03', 'as the total falls, draw fewer dots at the same scale']),
      play('Thin the cloud', 'Lower the total and raise the resistant fraction.', 'n3p4_colony'),
      turnN('The scale is 500,000 cells per dot. The colony has **1e9** cells and **3%** are resistant. How many orange dots?', 60, 0, '1e9 ÷ 500,000 = 2,000 dots. 2,000 × 0.03 = **60** orange dots.'),
    ] },
    { title: 'An honest picture', subject: 'Science', screens: [
      word('Colours by strain', 'Give PyVista one colour per dot: pass an array of RGB rows with {{rgb=True}}. Show the drug level as a bar, and the total and resistant fraction with {{add_text}}, updated in the same timer function.'),
      word('Well-mixed', 'Your equations treat the dish as **well-mixed**: every cell meets the same drug and the same room. There is no "where" in the model. So where you put the resistant patch is a choice for the picture, not a result.'),
      svgPic('What is real in the picture', 'Two kinds of information share one screen. Only one of them comes from the model.', SVG_PATCH),
      turnR('Someone points at your viewer and says the resistant cells grow at the edge. What do you tell them?', 'That the model has no space in it. The counts and colours come from the equations; where the patch sits is made up for the picture. Say so on screen or in the README.'),
    ] },
  ],
  // Guide step 11 (Go further: full write-up)
  [
    { title: 'A headline that is a map', subject: 'Science', screens: [
      recall(`From ${P1}, step 10`, 'A report has six parts: question, model and assumptions, verification, validation, results with uncertainty, and limits.'),
      word('What goes in', 'Verification: the logistic match to 1e-6, the stability limit at 2/k, the implicit solver\'s speed ratio at matched accuracy. Results: every schedule with **both** numbers. Headline: the sensitivity map, not one winner.'),
      word('Limits', 'Name what the model leaves out: no space (well-mixed), no immune system, and parameters from a model organism. Each one could change which schedule wins.'),
      turnR('Why is the map, not "cycling wins", the honest headline?', 'Because the winner changes with the mutation rate and fitness cost, which are uncertain. A single claim would be false over part of the plausible range; the map shows where each answer holds.'),
    ] },
    { title: 'Not medical advice', subject: 'Science', screens: [
      ev('A wind tunnel model', 'A model aircraft in a wind tunnel teaches real things about flight. Nobody boards it. It tells you what to test next on the real thing.'),
      word('What this study is', 'It is a study of a dynamical system with real-looking parameters. It can show which effects matter and where answers flip. It cannot say how to treat a patient. Saying that plainly is what keeps the work credible.'),
      turnR('A friend asks which antibiotic schedule they should take. What does your project let you say?', 'Nothing about their treatment: that is for a doctor. The project shows how resistance can arise in a simple model and how the best schedule depends on uncertain biology.'),
    ] },
  ],
];
