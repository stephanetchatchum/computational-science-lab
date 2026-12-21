/**
 * Lessons for project n3p3 (Cholera: Stop It Before It Reaches the Town): LESSONS[i] is taught before build step i
 * (the same order as the guide's steps). Written to the rules in docs/LESSONS.md.
 * Every number is computed by the functions in src/lab/v3/lessons/n3p3.ts and checked in tests/lessons_n3p3.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

const BLUE = '#58a6ff', REDC = '#f85149', GREEN = '#3fb950', GREY = '#8b949e';

const SVG_CYCLE = S(560, 210, DEFS +
  R(20, 80, 120, 46, REDC, 'rgba(248,81,73,.12)') + T(80, 108, 'sick person', '#e6edf3', 'middle', 13) +
  R(220, 10, 120, 46, GREY, 'rgba(139,148,158,.12)') + T(280, 38, 'latrine', '#e6edf3', 'middle', 13) +
  R(420, 80, 120, 46, BLUE, 'rgba(88,166,255,.12)') + T(480, 108, 'well water', '#e6edf3', 'middle', 13) +
  R(220, 150, 120, 46, GREEN, 'rgba(63,185,80,.12)') + T(280, 178, 'healthy person', '#e6edf3', 'middle', 13) +
  A(140, 90, 216, 45) + A(344, 45, 418, 92) + A(420, 118, 344, 165) + A(216, 165, 142, 120) +
  T(470, 40, 'bacteria wash in', GREY, 'middle', 12) + T(450, 172, 'drinks it', GREY, 'middle', 12) + T(100, 172, 'falls ill', GREY, 'middle', 12));

const SVG_SIR = S(560, 130, DEFS +
  R(20, 40, 130, 56, BLUE, 'rgba(88,166,255,.12)') + T(85, 66, 'S', BLUE, 'middle', 20) + T(85, 86, 'can catch it', GREY, 'middle', 12) +
  R(215, 40, 130, 56, REDC, 'rgba(248,81,73,.12)') + T(280, 66, 'I', REDC, 'middle', 20) + T(280, 86, 'ill now', GREY, 'middle', 12) +
  R(410, 40, 130, 56, GREEN, 'rgba(63,185,80,.12)') + T(475, 66, 'R', GREEN, 'middle', 20) + T(475, 86, 'recovered', GREY, 'middle', 12) +
  A(152, 68, 211, 68) + A(347, 68, 406, 68) + T(181, 30, 'catch it', '#f0883e', 'middle', 12) + T(376, 30, 'get better', '#f0883e', 'middle', 12));

const SVG_SIWR = S(560, 230, DEFS +
  R(20, 30, 120, 56, BLUE, 'rgba(88,166,255,.12)') + T(80, 64, 'S', BLUE, 'middle', 20) +
  R(220, 30, 120, 56, REDC, 'rgba(248,81,73,.12)') + T(280, 64, 'I', REDC, 'middle', 20) +
  R(420, 30, 120, 56, GREEN, 'rgba(63,185,80,.12)') + T(480, 64, 'R', GREEN, 'middle', 20) +
  R(220, 150, 120, 56, '#9d8cff', 'rgba(157,140,255,.12)') + T(280, 184, 'W', '#9d8cff', 'middle', 20) +
  A(142, 52, 216, 52) + A(342, 58, 416, 58) + A(270, 90, 270, 146) + A(330, 206, 400, 206) + `<path d="M220 170 L80 170 L80 90" fill="none" stroke="#9d8cff" stroke-width="2" stroke-dasharray="5 4"/>` +
  T(179, 22, 'β_I: from a person', '#f0883e', 'middle', 12) + T(379, 22, 'γ: recover', '#f0883e', 'middle', 12) +
  T(262, 124, 'ξ: shed', '#f0883e', 'end', 12) + T(404, 196, 'δ: bacteria die', '#f0883e', 'start', 12) + T(76, 196, 'β_W: from the water', '#9d8cff', 'start', 12));

const SVG_TREE = S(560, 200, (() => {
  let s = ''; const lvls = [1, 2, 4, 8];
  lvls.forEach((n, g) => { for (let i = 0; i < n; i++) { const x = 40 + (i + 0.5) * (480 / n), y = 30 + g * 50; s += `<circle cx="${x}" cy="${y}" r="9" fill="#f85149"/>`; if (g > 0) { const px = 40 + (Math.floor(i / 2) + 0.5) * (480 / lvls[g - 1]); s += `<line x1="${px}" y1="${y - 41}" x2="${x}" y2="${y - 9}" stroke="#8b949e" stroke-width="1.5"/>`; } } s += T(548, 35 + g * 50, String(n), '#e6edf3', 'end', 13); });
  return s;
})());

export const LESSONS: Lesson[][] = [
  // Step 1: put the town on screen
  [
    { title: 'How cholera spreads', subject: 'Science', screens: [
      ev('One pump in London', 'In 1854 people kept dying of cholera around one street in London. A doctor, John Snow, marked every death on a map. They clustered around one water pump. He persuaded the town to take the handle off that pump.'),
      svgPic('A loop through the water', 'Cholera is caused by bacteria. A sick person passes huge numbers of them. If that waste reaches drinking water, the next person drinks them.', SVG_CYCLE),
      word('Why water changes everything', 'Flu spreads mostly from person to person. Cholera mostly goes person → water → person. Water can stay dangerous for days after the sick person has left, and it flows to other places. So you can fight it by treating the **water**, not only the people.'),
      turnR('Two families share nothing but the same well, and never meet. Can cholera pass between them?', 'Yes. One family sheds bacteria into the well; the other drinks from it. They never need to meet.'),
    ] },
    { title: 'A town as a network of pipes', subject: 'Maths', screens: [
      recall('From Project 7, Ambulance Rush, step 1', 'A **graph** is a set of **nodes** (points) joined by **edges** (links). A city was junctions joined by roads.'),
      word('One-way edges', 'Here each settlement with its well is a node, and each pipe is an edge. Water only runs downhill, so a pipe goes **one way**: an edge with a direction. A graph like that is a **directed graph**. Everything a well\'s water can reach is **downstream** of it.'),
      play('Pick a bad well', 'Water from a well spreads only along the arrows. Count which settlements it can reach.', 'n3p3_townnet'),
      word('Why the layout matters', 'A top well can poison many settlements; a bottom well poisons none but its own. That lopsidedness is why, later, **where** you treat the water matters as much as how much.'),
      turnN('In the picture, well **2** is contaminated. How many **other** settlements can its water reach?', 4, 0, 'Following the arrows: 2 → 5, then 5 → 6 and 5 → 8, then on to 9. That is **4** settlements: 5, 6, 8 and 9.'),
    ] },
    { title: 'Drawing the town in 3D', subject: 'Programming', screens: [
      recall('From Project 5, Find the Submarine, step 1', 'PyVista makes a 3D window: a {{pv.Plotter()}}, shapes added with {{add_mesh}}, then {{show()}}. {{pv.Sphere}} is a ball and {{pv.Line}} a line between two points.'),
      word('A grid of settlements', 'Put the nine settlements on a 3 × 3 grid, a fixed distance apart. Settlement number n sits in column {{n % 3}} and row {{n // 3}} (counting from 0). Give the top row a higher z, so the hill is visible.'),
      code('In code: a row of balls joined by lines', 'A generic example, not your town.', "import pyvista as pv\np = pv.Plotter()\nfor i in range(3):\n    p.add_mesh(pv.Sphere(radius=20, center=(i * 300, 0, 0)), color='white')\nfor i in range(2):\n    p.add_mesh(pv.Line((i * 300, 0, 0), ((i + 1) * 300, 0, 0)), color='blue', line_width=4)\np.show()"),
      turnN('Settlements in a row are **400 m** apart, and the first is at x = 0. What is the x of the **third** one, in metres?', 800, 0, 'Two gaps of 400 m: **800 m**.'),
    ] },
  ],
  // Step 2: derive R0 on paper, then write the check
  [
    { title: 'Boxes and arrows', subject: 'Science', screens: [
      ev('A school with a stomach bug', 'Sort every pupil into one of three groups: has not had it yet, is ill now, has had it and got better. As days pass, pupils move from one group to the next, never back.'),
      svgPic('Three boxes', 'Each box holds a share of the town. Arrows are people moving between boxes.', SVG_SIR),
      word('The words', 'Each box is a **compartment**, and a model built from them is a **compartment model**. This one is **SIR**: **S**usceptible (can catch it), **I**nfected, **R**ecovered. Count each as a share of the town, so **S + I + R = 1**.'),
      play('Watch the boxes fill and empty', 'S drains into I, I drains into R. Change the two rates.', 'n3p3_sir'),
      turnN('On some day **S = 0.7** and **I = 0.1**. What is R?', 0.2, 0.001, '1 − 0.7 − 0.1 = **0.2**: a fifth of the town has recovered.'),
    ] },
    { title: 'Rates: how much moves each day', subject: 'Maths', screens: [
      ev('A leaking bucket', 'A bucket that loses a quarter of its water each day. The more water in it, the more leaks out. Leaking a quarter a day, an average drop of water stays about 4 days.'),
      word('Recovery rate', '**γ** (gamma) is the recovery rate: the share of the ill who get better each day. γ = 0.25 per day means a quarter recover each day, and an illness lasts **1 ÷ γ** days on average.'),
      recall('From Project 8, Voyager, step 3', 'A differential equation, **dy/dt = f(t, y)**, says how fast something changes given where it is now. A solver steps it forward in time.'),
      word('Catching it', 'A new case needs a susceptible person to meet an ill one. The more of each, the more meetings: new cases per day = **β × S × I**. **β** (beta) is how easily it spreads.'),
      board('The SIR equations', ['dS/dt = −β S I        S only loses people', 'dI/dt = β S I − γ I   in from S, out to R', 'dR/dt = γ I           R only gains', 'add all three: 0      nobody appears or vanishes']),
      turnN('γ = **0.25** per day. How many days does an illness last, on average?', 4, 0, '1 ÷ 0.25 = **4** days.'),
    ] },
    { title: 'The water box: SIWR', subject: 'Science', screens: [
      svgPic('A fourth box', 'Add a box for the water: **W**, how many bacteria are in it.', SVG_SIWR),
      word('Into and out of the water', 'Ill people **shed** bacteria into the water at rate **ξ** (xi): ξ × I per day. Bacteria in the water die off at rate **δ** (delta): δ × W per day, so they last 1 ÷ δ days on average.'),
      word('Two ways to catch it', 'From a person, **β_I × S × I** per day, as before. From the water, **β_W × S × W** per day. The model with both is **SIWR**.'),
      board('The four SIWR equations', ['dS/dt = −β_I S I − β_W S W', 'dI/dt = β_I S I + β_W S W − γ I', 'dW/dt = ξ I − δ W', 'dR/dt = γ I']),
      turnN('Bacteria die at **δ = 0.2** per day. How many days do they last in the water, on average?', 5, 0, '1 ÷ 0.2 = **5** days. That is the water\'s memory.'),
    ] },
    { title: 'R0: how many does one case infect?', subject: 'Maths', screens: [
      ev('A rumour', 'You tell two friends a rumour, and each tells two more. It doubles at every round and soon everyone knows. If only one in two people passed it on, it would fade away.', SVG_TREE),
      word('The word', '**R0** ("R nought") is the average number of new cases one case causes in a town where everyone can catch it. Above 1, each round is bigger than the last: the outbreak **grows**. Below 1, it **dies out**.'),
      board('Route 1: person to person', ['one case is ill for 1 ÷ γ days', 'it infects β_I people per day', 'β_I × (1 ÷ γ) = β_I / γ']),
      board('Route 2: through the water', ['it sheds ξ per day for 1 ÷ γ days: ξ / γ of bacteria', 'each bit lasts 1 ÷ δ days in the water', 'and infects β_W people per day while it lasts', 'ξ / γ × 1 / δ × β_W = β_W ξ / (γ δ)', 'R0 = β_I / γ + β_W ξ / (γ δ)']),
      play('Both routes', 'The stats show each route. Turn the water route down and watch the outbreak die.', 'siwr'),
      turnN('Your test uses **β_I = 0.25, β_W = 0.5, γ = 0.25, ξ = 0.1, δ = 0.2**. What is R0?', 2, 0.001, 'Person: 0.25 ÷ 0.25 = 1. Water: 0.5 × 0.1 ÷ (0.25 × 0.2) = 0.05 ÷ 0.05 = 1. R0 = **2.0**.'),
    ] },
    { title: 'Write the test before the code', subject: 'Programming', screens: [
      recall('From Project 1, step 7', 'A **test** runs your code on a case where you already know the answer and fails loudly if it is wrong. {{np.isclose}} compares decimals safely.'),
      word('Red first', 'You paste the tests while {{src/siwr.py}} is still empty, so they fail with **ImportError: cannot import name**. That is the right result for now. It proves the tests really run, and gives you a finish line: when they turn green, the model is done.'),
      turnR('The test expects R0 = 2.0. Your hand working gives 1.5. What do you do before writing any code?', 'Find the mistake on paper first. A common one: forgetting that the bacteria last 1 ÷ δ days, so the water route comes out as β_W ξ / γ instead of β_W ξ / (γ δ).'),
    ] },
  ],
  // Step 3: write the model, and prove it contains SIR
  [
    { title: 'Four equations, one function', subject: 'Programming', screens: [
      recall('From Project 8, Voyager, steps 3 and 4', 'A solver needs one function that takes the state now and returns how fast each part changes. RK4 calls it four times per step and blends the answers.'),
      word('The state is a list', 'For SIWR the state is four numbers, **[S, I, W, R]**. Your derivative function returns four rates in the same order. Several equations that feed into each other like this are a **system of differential equations**.'),
      code('In code: a generic two-tank example', 'Tank A drains into tank B at rate k. Same shape as your model, fewer boxes.', 'import numpy as np\n\ndef deriv(y, k):\n    a, b = y\n    flow = k * a\n    return np.array([-flow, flow])\n\ny = np.array([10.0, 0.0])\nprint(deriv(y, 0.2))   # [-2.  2.]'),
      board('Check one rate by hand', ['test parameters, S = 0.9, I = 0.02, W = 0.01', 'new cases = 0.25 × 0.9 × 0.02 + 0.5 × 0.9 × 0.01', '= 0.0045 + 0.0045 = 0.009 per day', 'recoveries = γ I = 0.25 × 0.02 = 0.005']),
      turnN('Finish the board: what is **dI/dt**?', 0.004, 0.0001, 'In minus out: 0.009 − 0.005 = **0.004** per day. Print your function\'s answer for this state and check it.'),
    ] },
    { title: 'A new model must contain the old one', subject: 'Science', screens: [
      ev('A new map of a town', 'A new map adds the cycle paths. If the old roads on it are in the wrong place, you stop trusting the cycle paths too.'),
      word('The check', 'SIWR is SIR plus a water route. So with the water route switched off, **β_W = 0** and **ξ = 0**, it must give **exactly** what a plain SIR model gives. If it does not, something in your code is wrong.'),
      play('Switch the water off', 'Slide either water slider to 0 and read the biggest gap.', 'n3p3_reduce'),
      board('Why "exactly", to 1e-9', ['same equations, same solver, same step', 'any difference is only rounding: about 1e-16', 'so a gap of 1e-3 means a real bug', 'start W at 0 as well, so the water box stays empty']),
      turnN('With the water off, **β_I = 0.5** and **γ = 0.25**. What is R0?', 2, 0.001, 'Only the person route is left: 0.5 ÷ 0.25 = **2**.'),
    ] },
  ],
  // Step 4: find the threshold numerically
  [
    { title: 'The tipping point', subject: 'Maths', screens: [
      ev('Lighting damp wood', 'Light a match under damp wood: a little burns, then it goes out. Dry wood catches and spreads. Somewhere between is a tipping point.'),
      word('The words', 'A state where nothing changes is an **equilibrium**. A town with **I = 0** and **W = 0** is one: no cases, no bacteria, nothing happens. The question is whether a tiny spark grows or dies. The tipping point between the two is the **threshold**, and it is **R0 = 1**.'),
      recall('From Project 1, step 7', 'Rearrange by doing the same to both sides until the letter you want stands alone.'),
      board('Which β_W makes R0 = 1?', ['β_I / γ + β_W ξ / (γ δ) = 1', 'take β_I / γ from both sides:  β_W ξ / (γ δ) = 1 − β_I / γ', 'multiply both by γ δ / ξ:', 'β_W = (1 − β_I / γ) × γ δ / ξ']),
      turnN('With **β_I = 0.1**, γ = 0.25, ξ = 0.1, δ = 0.2, which β_W makes R0 = 1?', 0.3, 0.001, '1 − 0.1 ÷ 0.25 = 0.6. Then 0.6 × 0.25 × 0.2 ÷ 0.1 = **0.3**.'),
    ] },
    { title: 'Growing or dying, seen on a log scale', subject: 'Maths', screens: [
      recall('From Project 6, Radiation Shield, step 3, and Project 4, Locust War, Go further: breeding', 'Early on, an outbreak grows or shrinks by the same factor each day: exponential growth. **ln** undoes **e**: if I grows like e^(r t), then r = ln(ratio) ÷ time.'),
      word('A log scale', 'On a **log scale** each step up the axis is ten times more. Exponential growth turns into a **straight line**: rising if it grows, falling if it dies. The slope is the **growth rate**.'),
      play('Look at the line', 'Move β_W across 0.3 and watch the line tilt from falling to rising.', 'n3p3_logcurve'),
      word('Do not judge by the start', 'The water starts clean, so for the first days I always falls, even when the outbreak will grow. Measure the growth rate later, between day 100 and day 200, starting from a tiny I so the town is still almost all S.'),
      turnN('I goes from **1e-6** on day 100 to **1e-5** on day 200. What is the growth rate per day?', 0.023, 0.0005, 'ln(1e-5 ÷ 1e-6) ÷ 100 = ln 10 ÷ 100 = 2.303 ÷ 100 = **0.023** per day. Above 0: it grows.'),
    ] },
    { title: 'Scan, then compare', subject: 'Programming', screens: [
      recall('From Project 1, Go further: breaking gain, and Project 3, Dodge the Debris, step 2', 'A **sweep** runs the same experiment for many settings. **Bisection** closes in on where something changes sign by halving the gap.'),
      play('The scan', 'Each dot is one simulation. Make the scan finer and read the agreement.', 'n3p3_scan'),
      board('Reading the scan', ['step 0.05:  first to grow is 0.35, 16.7% off', 'step 0.01:  first to grow is 0.31, 3.3% off', 'straight line between the last red and first green dot:  0.3000', 'it is the grid that limits you, not the model']),
      board('Agreement as a percentage', ['agreement = |numerical − algebra| ÷ algebra × 100', 'numerical 0.31, algebra 0.30', '0.01 ÷ 0.30 × 100 = 3.3%']),
      turnN('Your scan finds the threshold at **0.303**; the algebra says **0.300**. How far apart are they, in percent?', 1, 0.01, '0.003 ÷ 0.300 × 100 = **1.0%**. Within the 1% the guide asks for.'),
    ] },
  ],
  // Step 5: build the water network
  [
    { title: 'A model on every node', subject: 'Programming', screens: [
      recall('From Project 7, Ambulance Rush, step 1', 'A graph can be stored as a list of edges, each a pair **(from, to)**, or as a matrix.'),
      word('Many towns, one network', 'Give every settlement its own S, I, W and R. People only catch it from their own settlement and their own well. The only link between settlements is the water moving along the pipes.'),
      word('The transport rate', 'Each pipe moves a share **k** of the water in the well at its start, per day: **k × W(from)**. That amount leaves one well and enters the next.'),
      code('In code: money moving between accounts', 'A generic example. Each transfer is taken from one account and added to another.', 'balance = [100.0, 0.0, 0.0]\ntransfers = [(0, 1), (1, 2)]\nrate, dt = 0.1, 1.0\nnew = balance.copy()\nfor a, b in transfers:\n    amount = rate * balance[a] * dt\n    new[a] -= amount\n    new[b] += amount\nbalance = new   # [90.0, 10.0, 0.0]'),
      turnN('Well A holds **W = 10**, the pipe A → C has **k = 0.2** per day. In one step of **1 day**, how much moves from A to C?', 2, 0, '0.2 × 10 × 1 = **2**. A drops to 8; C rises to 2.'),
    ] },
    { title: 'Conservation: what leaves must arrive', subject: 'Physics', screens: [
      ev('Passing buckets', 'A line of people pass buckets of water along. Water moves from person to person, but the total in all the buckets stays the same, unless someone spills.'),
      word('The word', 'A quantity that is never made or destroyed, only moved, is **conserved**. Pipes only move bacteria. So with shedding and decay switched off, the **total** across all wells must stay exactly the same.'),
      play('Watch the total', 'Change the flow: the total stays put. Add decay: now it falls.', 'n3p3_flow'),
      recall('From Project 1, Go further: stall test', 'Decimals are stored slightly rounded, so check closeness, not ==. Rounding error is about 1e-16 per sum, far below the 1e-10 the test allows.'),
      turnR('Your conservation test fails: the total grows by 3% over a run. Where do you look first?', 'At the transport code: some pipe adds to its end well without taking the same amount from its start well, or uses a different W for the two. The usual bug is updating W[a] in place and then using the new value for the next pipe.'),
    ] },
    { title: 'Downstream, days later', subject: 'Science', screens: [
      ev('A ripple down a river', 'Drop dye into a stream and walk downstream. You see it arrive at each bridge a little later, and a little fainter.'),
      play('Three settlements in a row', 'Only A starts with a case. B and C get bacteria only through the pipes.', 'n3p3_downstream'),
      word('The delay is the signature', 'Bacteria take days to build up, move, and build up again. So cases downstream start days later. If your network shows every settlement falling ill on the same day, the transport rate is far too high.'),
      turnN('With flow **k = 0.02** per day, cases pass 1% in A on day **36** and in C on day **57**. How many days later is C?', 21, 0, '57 − 36 = **21** days.'),
    ] },
  ],
  // Step 6: fit to a real outbreak, keeping data back
  [
    { title: 'Daily cases, not running totals', subject: 'Statistics', screens: [
      word('Reading a CSV file', 'Outbreak data usually comes as a **CSV** file: plain text, one row per day, columns split by commas. The package **pandas** reads it: {{df = pd.read_csv(\'data/outbreak.csv\')}}, then {{df[\'cases\']}} is one column.'),
      word('Two kinds of count', 'Some files give **new cases each day**. Others give the **cumulative** count: the running total so far. Your model\'s new infections per day must be compared with new cases per day. Fitting to the wrong one gives nonsense parameters.'),
      board('Turning a total into daily counts', ['running total: 10, 25, 45, 70', 'subtract each day from the next', 'new each day: 15, 20, 25', 'NumPy does it in one go: np.diff(total)']),
      turnN('Running totals are **10, 25, 45, 70**. How many new cases were there on the last day?', 25, 0, '70 − 45 = **25**.'),
    ] },
    { title: 'Fitting: turn the dials', subject: 'Statistics', screens: [
      recall('From Project 5, Find the Submarine, Go further: rescue', '**Least squares** picks the numbers that make the sum of the squared misses as small as possible.'),
      ev('Tuning an old radio', 'You turn the dial a little left, a little right, listening for the clearest sound. Fitting a model is the same: change the parameters until the model\'s curve sits closest to the data.'),
      play('Fit it by hand', 'Move R0 and days ill until the curve runs through the purple dots.', 'n3p3_fit'),
      word('Let the computer turn the dials', 'Your model is not a straight line, so there is no one-line formula. **scipy.optimize.least_squares** tries parameter values over and over, each time a little better. Give it **bounds** so rates stay positive, and fit the **log** of each rate so small and large rates are treated alike.'),
      code('In code: fitting a decay curve', 'A generic example, not your outbreak. The function returns the misses; SciPy squares and adds them.', 'import numpy as np\nfrom scipy.optimize import least_squares\n\nt = np.array([0, 1, 2, 3, 4])\ny = np.array([100, 61, 37, 22, 14])\n\ndef misses(q):\n    rate = np.exp(q[0])\n    return 100 * np.exp(-rate * t) - y\n\nfit = least_squares(misses, x0=[np.log(0.1)])\nprint(np.exp(fit.x[0]))   # about 0.50'),
      turnN('Data **3, 5, 8**; model **2, 6, 8**. What is the sum of squared misses?', 2, 0, '(2 − 3)² + (6 − 5)² + (8 − 8)² = 1 + 1 + 0 = **2**.'),
    ] },
    { title: 'Keep some data back', subject: 'Statistics', screens: [
      recall('From Project 1, Go further: unseen runway, and Project 4, Locust War, step 6', 'A model can fit the data it learned from and still predict badly: **overfitting**. The honest score comes from data it never saw. **RMSE** is the square root of the average squared miss.'),
      word('Hold the end back', 'Fit only to the **first two thirds** of the days. Then run the model on and compare with the last third, which the fit never saw. Report the two errors separately: the **fit error** and the **prediction error**.'),
      play('Move the cut', 'Fit by hand with the cut at day 40, then look at the grey dots.', 'n3p3_fit', { R: 1.6, ill: 4, cut: 40 }),
      word('Why it matters', 'A fit error only says the curve can bend through points you showed it. Whether the model can **predict** is what a health team needs. Reporting only the fit is the most common way epidemic models mislead.'),
      turnN('Your outbreak has **120** days of data. How many days do you fit to?', 80, 0, 'Two thirds of 120 = **80** days. Days 81 to 120 are held back.'),
    ] },
    { title: 'How sure are the fitted numbers?', subject: 'Statistics', screens: [
      recall('From Project 1, Go further: noisy world', 'A **standard error** says how much a number would wobble if you repeated the experiment with new noise.'),
      word('The covariance matrix', 'A fit can also report a **covariance matrix**: a square table, one row and column per parameter. The diagonal holds each parameter\'s **variance**, the square of its standard error. The other entries say how two parameters wobble **together**: you need them in the next step.'),
      board('From the matrix to an error bar', ['covariance = [[0.0004, −0.00057], [−0.00057, 0.0009]]', 'parameter 1: √0.0004 = 0.02', 'parameter 2: √0.0009 = ?', 'least_squares gives J; the covariance is σ² × inverse of (Jᵀ J)']),
      turnN('Finish the board: what is the standard error of parameter 2?', 0.03, 0.0001, '√0.0009 = **0.03**.'),
    ] },
  ],
  // Step 7: run the identifiability study
  [
    { title: 'When only the product shows', subject: 'Maths', screens: [
      ev('A rectangle\'s area', 'You are told a rectangle has area 12 m². Is it 3 by 4, or 2 by 6, or 1 by 12? You cannot tell. Only the product is known.'),
      word('The word', 'A parameter is **identifiable** if the data can pin it down. If two parameters can trade off, one up and the other down, with the data unchanged, neither is identifiable on its own.'),
      board('β_W and ξ only appear as a product', ['nobody measures W, only cases', 'double ξ: twice the bacteria in the water', 'halve β_W: each one is half as likely to infect', 'S, I and R are exactly the same as before', 'the data can only ever see β_W × ξ']),
      turnN('β_W = **0.5**, ξ = **0.1**. If ξ were **0.2**, what β_W would give exactly the same case curve?', 0.25, 0.001, 'Keep the product at 0.05: 0.05 ÷ 0.2 = **0.25**.'),
    ] },
    { title: 'A flat line is a finding', subject: 'Statistics', screens: [
      word('Person or water?', 'A harder question: how much of R0 goes through the water? Hold R0 at 2, pick a split, and refit the other parameters. Do it for every split from 0 to 1 and plot the best fit error each time. This is a **profile**.'),
      play('The profile', 'Move the water share. The bottom line is the fit error for every share.', 'n3p3_split'),
      board('What the profile says', ['error at every share: about 8.5 to 9.3 cases per day', 'the noise in the data alone is about that size', 'a curve that dips clearly would pin the split', 'a flat one means: case counts cannot tell you']),
      word('Saying so is the result', 'This is a real, well-known problem in cholera modelling. It matters: in step 6 the best action depended on exactly this split. Reporting "the data cannot separate these" is stronger science than a confident number that the data never supported.'),
      turnR('Your optimiser says the water share is 0.62. Your profile is flat. What do you report?', 'That the case data do not identify the water share: any share from 0 to 1 fits almost equally well. The 0.62 is just where the optimiser happened to stop.'),
    ] },
    { title: 'Correlation between fitted numbers', subject: 'Statistics', screens: [
      ev('Ice cream and sunburn', 'On days when ice cream sales are high, sunburn is high too. They move together. That does not mean one causes the other; it means knowing one tells you about the other.'),
      play('A cloud of refits', 'Each dot is one refit to a slightly different noisy outbreak. Change the correlation.', 'n3p3_corr'),
      word('The word', '**Correlation** measures how two numbers move together, from **−1** (one up, other down, always) through **0** (unrelated) to **+1** (always up together). Between two fitted parameters, a value near ±1 means the data only pins down a combination of them.'),
      board('From the covariance matrix', ['correlation = covariance ÷ (σ₁ × σ₂)', 'use the matrix from the last lesson', 'σ₁ = 0.02,  σ₂ = 0.03,  covariance = −0.00057']),
      turnN('Finish the board: what is the correlation?', -0.95, 0.001, '−0.00057 ÷ (0.02 × 0.03) = −0.00057 ÷ 0.0006 = **−0.95**. Close to −1: that pair is the worst, and you name it in your report.'),
    ] },
  ],
  // Step 8: compare interventions at equal cost
  [
    { title: 'Three levers on the model', subject: 'Science', screens: [
      word('Each action changes one parameter', '**Chlorination** kills bacteria in the water: δ goes **up**. **Sanitation** (latrines, sewage kept away from wells) stops bacteria reaching the water: ξ goes **down**. **Vaccination** protects people before the outbreak: they move from S straight to R.'),
      play('Pull the levers', 'Watch which bar each lever shrinks, and the number who fall ill.', 'n3p3_levers'),
      board('Chlorination on the test town', ['start:  R0 = 1 (person) + 1 (water) = 2', 'double δ: the water route halves, to 1 ÷ 2 = 0.5', 'the person route does not change']),
      turnN('Finish the board: what is R0 after doubling δ?', 1.5, 0.001, '1 + 0.5 = **1.5**.'),
    ] },
    { title: 'How many fall ill in the end?', subject: 'Maths', screens: [
      word('The final size', 'An outbreak with R0 above 1 does not infect everyone: as S runs low, each case finds fewer people to infect, and it burns out. The share ever infected is the **final size**, **z**.'),
      board('The final size equation', ['for SIR and for SIWR:  ln(S0 ÷ (S0 − z)) = R0 × z', 'S0 is the share who could catch it at the start', 'no formula for z: find it like a root', 'R0 = 2, S0 = 1  →  z = 0.7968']),
      recall('From Project 3, Dodge the Debris, step 2', 'Bisection finds where a function crosses zero by halving the gap. Here the function is ln(S0 ÷ (S0 − z)) − R0 × z.'),
      turnN('R0 = **2**, nobody vaccinated. In a town of **10,000**, about how many people fall ill?', 7968, 1, '0.7968 × 10,000 ≈ **7,968** people.'),
    ] },
    { title: 'Equal cost: a fair contest', subject: 'Maths', screens: [
      ev('Price per gram', 'A big box of cereal and a small one: which is better value? You divide price by weight and compare per gram, not per box.'),
      word('Same money, then compare', 'Each action gets the **same budget**. Divide the budget by the cost of one unit (one dose, one week of chlorine for one well) to see how much it buys. State your costs and where they came from: change them and the ranking can change.'),
      board('An example budget (made-up costs)', ['budget: 30,000', 'one dose of vaccine, delivered: 10', 'doses bought = 30,000 ÷ 10', 'cases averted = cases with nothing − cases with the action']),
      turnN('In a town of **10,000**, what share can that budget vaccinate, in percent?', 30, 0, '30,000 ÷ 10 = 3,000 doses. 3,000 ÷ 10,000 = **30%**.'),
    ] },
    { title: 'It depends, and that is the answer', subject: 'Science', screens: [
      play('Rank them', 'Slide the water share of R0 from 0 to 1.', 'n3p3_rank'),
      board('From the picture (cases per 10,000)', ['water share 0.3:  chlorinate 6,420,  vaccinate 3,577,  sanitation 7,168', 'water share 0.8:  chlorinate 0,  vaccinate 3,577,  sanitation 4,780', 'they swap at a water share of about 0.57']),
      recall('From Project 2, Blood Over the Ridge, Go further: thousand flights', 'Monte Carlo: run the model many times with inputs drawn at random, then read the spread from percentiles.'),
      word('Carry the uncertainty through', 'Draw a few hundred parameter sets from your fit (its means and covariance matrix), run every action on each, and report cases averted as a median with its 5th to 95th percentile. Since your fit cannot pin down the water share (β_W had a huge standard error), show the ranking **as a function of it**.'),
      turnN('Water share **0.5**: nothing gives **7,968** cases, vaccination **3,577**. How many cases does vaccination avert?', 4391, 1, '7,968 − 3,577 = **4,391** per 10,000.'),
    ] },
  ],
  // Step 9: decide where the chlorine goes
  [
    { title: 'Upstream or where the cases are?', subject: 'Science', screens: [
      ev('A leak from upstairs', 'Water drips through your ceiling. You can keep mopping your floor, or go upstairs and fix the leak. Mopping treats where the damage shows, not where it comes from.'),
      play('Watch the lag', 'By the time C has cases, the bacteria passed through B days ago.', 'n3p3_downstream', { k: 0.03 }),
      word('Two arguments', 'Cases appear days after the water was contaminated, so chlorine at a well with many cases may clean water that has already moved on: that argues for treating **upstream**. But a settlement\'s own well is also where its bacteria are: that argues for treating **where the cases are**. Which wins depends on how fast the water moves compared with how fast the outbreak grows. Your simulation decides, not intuition.'),
      turnR('When would treating upstream beat treating the wells with the most cases?', 'When water moves fast compared with the local outbreak: then by the time a settlement has many cases, the bacteria that caused them have already flowed on, and chlorine upstream catches them first. When water moves slowly, each well holds its own outbreak, and treating where the cases are wins. A reference run with slow pipes found the most-cases policy far better.'),
    ] },
    { title: 'A policy is a rule', subject: 'Programming', screens: [
      recall('From Project 7, Ambulance Rush, step 5', 'A **policy** is a rule that decides what to do from what you can see, run the same way every time.'),
      word('Your three rules', 'Each day, rank the nine wells by a score and treat the top two. The score is either the **cases** there, the **bacterial load** W, or how many people live **downstream** of the well.'),
      code('In code: the top two by a score', 'A generic example. {{sorted}} with {{key=}} ranks; {{[:2]}} keeps the first two.', "loads = {'A': 0.2, 'B': 0.9, 'C': 0.1, 'D': 0.7}\ntop2 = sorted(loads, key=loads.get, reverse=True)[:2]\nprint(top2)   # ['B', 'D']"),
      turnR('Loads are {{{\'A\': 0.4, \'B\': 0.1, \'C\': 0.8, \'D\': 0.6}}}. Which two wells does the load policy treat?', '**C and D**: sorted biggest first it is C (0.8), D (0.6), A (0.4), B (0.1).'),
    ] },
    { title: 'Same outbreaks, fair scores', subject: 'Statistics', screens: [
      recall('From Project 7, Ambulance Rush, step 6', 'Give every policy the **same seeds**, so the same outbreaks. A **95% confidence interval** is the mean ± 1.96 × σ ÷ √n.'),
      play('Pairs', 'Left and middle: each outbreak under each policy. Right: the difference.', 'n3p3_paired'),
      word('Compare each outbreak with itself', 'Outbreaks differ hugely, so each policy\'s interval is wide. But with the same seeds you can subtract, outbreak by outbreak. The differences vary much less, so their interval is narrow. This is a **paired comparison**.'),
      board('From the picture', ['where the cases are:  1,401 ± 83', 'upstream:  1,239 ± 74', 'difference, paired:  163 ± 13', 'upstream won in all 200 outbreaks']),
      turnN('Totals spread **σ = 400** cases over **n = 200** outbreaks. What is the ± half-width of the 95% interval?', 55.4, 0.1, '400 ÷ √200 = 28.28. 1.96 × 28.28 = **55.4** cases.'),
    ] },
  ],
  // Step 10: build the 3D town viewer
  [
    { title: 'Colour for concentration', subject: 'Programming', screens: [
      recall('From Project 6, Radiation Shield, step 7', 'When numbers span powers of ten, colour by their **log**, or everything but the biggest looks the same.'),
      board('From a concentration to a colour', ['W ranges from 0.0001 to 1', 'log10: from −4 to 0', 'position on the colour bar = (log10 W − (−4)) ÷ 4', 'W = 0.0001 → 0 (clean), W = 1 → 1 (worst)']),
      word('Keep the bar fixed', 'Set the colour range once, for the whole run, not each day. Otherwise a well looks equally red on a mild day and a terrible one.'),
      turnN('W = **0.01**. Where on the colour bar does it sit, from 0 to 1?', 0.5, 0.001, 'log10 0.01 = −2. (−2 + 4) ÷ 4 = **0.5**: halfway.'),
    ] },
    { title: 'Days as frames', subject: 'Programming', screens: [
      recall('From Project 1, step 3', 'A frame is one still picture; the screen draws many a second, and changing things between frames makes them move.'),
      word('Run first, then play back', 'Do not simulate inside the drawing loop. Run the model once, store every day\'s state in an array, then show day d at each frame. Moving forward or back is now just changing d, and the case curve underneath can carry a marker at day d.'),
      play('What you are building', 'Pipes stain downstream; houses turn red days later.', 'watertown'),
      turnN('The run is **120** days and you show **4** days per second. How long is the playback, in seconds?', 30, 0, '120 ÷ 4 = **30** seconds.'),
    ] },
  ],
  // Step 11: write it up
  [
    { title: 'What the write-up must show', subject: 'Science', screens: [
      recall('From Project 1, step 10', 'A report gives the question, the model and its assumptions, verification, validation, results with uncertainty, and limits.'),
      word('The two results that matter', 'The error on the **held-back third**, reported separately from the fit error. And the **identifiability** finding: which parameters the data could not separate. Then the intervention ranking, stated with its condition: "chlorination wins if the water route is more than about 57% of R0".'),
      word('Limits, in plain words', '**No age structure**: children and adults are treated the same. **No seasonality**: rain, which washes waste into wells, is ignored. A made-up network. Parameters that are partly unidentifiable. Also cite the outbreak data source and follow its conditions of use.'),
      turnR('Your model fits the first 80 days with an error of 9 cases a day. Can you call it a good predictor?', 'Not from that. A fit error only shows the curve can pass through data it was given. Only the error on the held-back days 81 to 120 says whether it predicts.'),
    ] },
  ],
];
