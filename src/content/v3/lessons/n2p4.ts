/**
 * Lessons for project n2p4 (Ambulance Rush): LESSONS[i] is taught before build step i (the same order as the guide's steps).
 * Written to the rules in docs/LESSONS.md. Numbers are checked in tests/lessons_n2p4.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, svgPic, word, board, play, code, turnN, turnR, recall, S, T, R, A, DEFS } from '../lessonKit.js';

const SVG_METRO = S(560, 190, DEFS +
  `<path d="M60 140 L180 60 L330 60 L480 130" fill="none" stroke="#58a6ff" stroke-width="4"/><path d="M180 60 L250 150 L480 130" fill="none" stroke="#f0883e" stroke-width="4"/>` +
  [[60, 140], [180, 60], [330, 60], [480, 130], [250, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#e6edf3"/>`).join('') +
  T(60, 170, 'Park', '#8b949e', 'middle', 12) + T(180, 40, 'Market', '#8b949e', 'middle', 12) + T(330, 40, 'Bridge', '#8b949e', 'middle', 12) +
  T(500, 160, 'Hospital', '#8b949e', 'middle', 12) + T(250, 178, 'Mill', '#8b949e', 'middle', 12));
const SVG_ADJ = S(560, 170,
  T(20, 30, "roads = {", '#e6edf3') + T(40, 58, "'S': [('A', 4), ('B', 2)],", '#9d8cff') + T(40, 86, "'A': [('S', 4), ('B', 1), ('C', 5)],", '#9d8cff') +
  T(40, 114, "...", '#9d8cff') + T(20, 142, '}', '#e6edf3') + T(360, 58, '← from S you can go', '#8b949e', 'start', 12) + T(360, 76, '   to A (4 min) or B (2 min)', '#8b949e', 'start', 12));
const SVG_TRIAGE = S(560, 150, R(30, 40, 150, 70, '#f85149', 'rgba(248,81,73,.12)') + T(105, 70, 'chest pain', '#f85149', 'middle', 13) + T(105, 92, 'urgency 1', '#e6edf3', 'middle', 13) +
  R(205, 40, 150, 70) + T(280, 70, 'broken wrist', '#9d8cff', 'middle', 13) + T(280, 92, 'urgency 3', '#e6edf3', 'middle', 13) +
  R(380, 40, 150, 70) + T(455, 70, 'cut finger', '#9d8cff', 'middle', 13) + T(455, 92, 'urgency 5', '#e6edf3', 'middle', 13) +
  T(280, 140, 'seen next: the smallest number, whoever arrived first', '#8b949e', 'middle', 13));
const SVG_EVENTS = S(560, 170, DEFS + `<line x1="30" y1="90" x2="530" y2="90" stroke="#8b949e" stroke-width="2"/>` +
  [[60, '02:10', 'call'], [170, '02:16', 'arrive'], [300, '02:36', 'leave scene'], [400, '02:45', 'hospital'], [500, '02:56', 'free']].map(([x, t, l]) =>
    `<circle cx="${x}" cy="90" r="7" fill="#f0883e"/>` + T(Number(x), 70, String(t), '#e6edf3', 'middle', 12) + T(Number(x), 118, String(l), '#9d8cff', 'middle', 12)).join('') +
  T(280, 155, 'the clock jumps from dot to dot; nothing happens in between', '#8b949e', 'middle', 13));
const SVG_SAMENIGHT = S(560, 160, R(20, 20, 160, 110, '#8b949e', 'rgba(139,148,158,.08)') + T(100, 50, 'seed 17', '#e6edf3', 'middle') + T(100, 78, 'the same', '#8b949e', 'middle', 12) + T(100, 96, '64 calls', '#8b949e', 'middle', 12) +
  DEFS + A(185, 45, 255, 35) + A(185, 75, 255, 75) + A(185, 105, 255, 115) +
  [['policy 1', 25], ['policy 2', 65], ['policy 3', 105]].map(([l, y]) => R(260, Number(y) - 2, 140, 30, '#3fb950', 'rgba(63,185,80,.10)') + T(330, Number(y) + 18, String(l), '#3fb950', 'middle', 13)).join('') +
  T(470, 80, 'only the', '#8b949e', 'middle', 12) + T(470, 98, 'policy differs', '#8b949e', 'middle', 12));

export const LESSONS: Lesson[][] = [
  // Step 1: put the city on screen
  [
    { title: 'A city is a graph', subject: 'Maths', screens: [
      ev('A metro map', 'A metro map does not show every bend in the track. It shows stops, and which stops are joined. That is all you need to plan a trip.', SVG_METRO),
      word('The words', 'A **graph** is a set of points joined by lines. The points are **nodes**; for a city they are junctions. The lines are **edges**; for a city they are stretches of road between two junctions.'),
      word('Weights', 'Each edge can carry a number: its length in metres, or the minutes it takes to drive. That number is the edge\'s **weight**. A one-way street is an edge you may only travel in one direction: a **directed** edge.'),
      play('A grid of streets', 'Change the rows and columns. Compare how fast the junctions and the roads grow.', 'n2p4_grid'),
      board('Counting roads in a grid', ['3 rows × 4 columns of junctions = 12 nodes', 'each row has 4 − 1 = 3 roads: 3 rows × 3 = 9', 'each column has 3 − 1 = 2 roads: 4 columns × 2 = 8', 'roads = 9 + 8 = 17']),
      turnN('If you are offline you build a **50 × 50** grid of junctions. How many two-way roads does it have?', 4900, 0, '50 rows × 49 + 50 columns × 49 = 2,450 + 2,450 = **4,900** roads, joining 2,500 junctions.'),
    ] },
    { title: 'Storing a graph in code', subject: 'Programming', screens: [
      ev('A list of friends', 'Your phone does not store "everyone, and whether each pair are friends". It stores, for each person, a short list of their friends. Most pairs of people are not friends, so most of that big table would be empty.'),
      recall('From Project 1, step 1', 'A dictionary finds a value by its key: {{parts[\'tail\']}}. Here the key will be a junction, and the value its list of roads.'),
      svgPic('An adjacency list', 'For each junction, a list of (neighbour, weight) pairs.', SVG_ADJ),
      word('Or a matrix', 'Your test for step 2 uses the other way: an **adjacency matrix**, a square grid of numbers. **A[i][j]** is the weight of the road from junction i to junction j, and **0 means no road**. A two-way road is two entries, A[i][j] and A[j][i].'),
      board('Why a city uses lists', ['2,500 junctions → matrix of 2,500 × 2,500 = 6,250,000 entries', '4,900 two-way roads → 9,800 entries that are not 0', '9,800 ÷ 6,250,000 = 0.16% of the matrix is used', 'the list stores only the 9,800']),
      turnN('A matrix for **2,500** junctions has how many entries?', 6250000, 0, '2,500 × 2,500 = **6,250,000**. Fine for the 40-junction test graphs, wasteful for a city.'),
    ] },
    { title: 'Drawing the city in 3D', subject: 'Programming', screens: [
      recall('From Project 5, Find the Submarine, step 1', 'PyVista makes a 3D window: make a {{pv.Plotter()}}, add shapes with {{add_mesh}}, then {{show()}}. z is up.'),
      word('Getting real streets', '**osmnx** downloads a city\'s streets from OpenStreetMap and hands you a graph: junctions with positions, and roads with a {{length}} in metres. Ask for a small area first, a few thousand junctions.'),
      word('Degrees are not metres', 'Positions arrive as longitude and latitude, in **degrees**. Draw those and the city comes out squashed. {{ox.project_graph(G)}} converts every position to metres, so x and y share one unit.'),
      board('How big is a degree?', ['the Earth\'s circumference = 2 × π × 6,371 km = 40,030 km', 'one degree of latitude = 40,030 ÷ 360 = 111.2 km', '0.01° of latitude ≈ 1,112 m']),
      code('Lines in PyVista', 'A generic example: two road segments as one set of lines. Each line is written as 2, then the two point numbers.', "import numpy as np, pyvista as pv\n\npoints = np.array([[0, 0, 0], [100, 0, 0], [100, 80, 0]], dtype=float)\nlines = np.array([2, 0, 1,   2, 1, 2])\nroads = pv.PolyData(points, lines=lines)\n\np = pv.Plotter()\np.add_mesh(roads, color='grey', line_width=2)\np.show()"),
      turnN('Two junctions are **0.01°** of latitude apart, straight north. About how far apart are they, in metres?', 1112, 2, '40,030 km ÷ 360 × 0.01 ≈ **1,112 m**. That is why you project before you draw or measure.'),
    ] },
  ],
  // Step 2: write your own heap and Dijkstra, and check them
  [
    { title: 'Dijkstra: the shortest route', subject: 'Maths', screens: [
      ev('Ink spreading on paper', 'Drop ink at the station. It spreads along every road at once, and reaches the nearest junctions first. The moment it first touches a junction, that is the quickest way there.'),
      word('The idea', '**Dijkstra\'s algorithm** copies the ink. Every junction has a **tentative** time: the best found so far. Start with 0 at the station and **∞** (infinity, not reached) everywhere else. Then repeat: take the unsettled junction with the smallest time; it is now **settled**, its time final.'),
      word('Relaxing a road', 'After settling junction u, look along each road from u to a neighbour v. If **time(u) + road < time(v)**, you found a quicker way to v: lower its time. This check is called **relaxing** the road.'),
      play('Step through it', 'One junction settled per step. Watch what happens to A when B is settled.', 'n2p4_dijkstra'),
      board('Why the smallest is safe to settle', ['B is settled at 2 min, the smallest waiting', 'any other route to B leaves S by a road of 4 or more', 'all roads take positive time', 'so nothing found later can beat 2']),
      turnN('In the picture, what is the quickest time from S to E, in minutes?', 11, 0, 'S → B → A → C → E = 2 + 1 + 5 + 3 = **11** minutes. The route through D takes 2 + 8 + 6 = 16.'),
    ] },
    { title: 'A priority queue', subject: 'Programming', screens: [
      ev('The waiting room in A&E', 'An emergency department does not see people in the order they came in. A nurse gives each person an urgency number, and the most urgent is seen next.', SVG_TRIAGE),
      word('The word', 'A **priority queue** is a container where every item has a number, its priority. You can **push** an item in at any time, and **pop** always hands back the item with the smallest number.'),
      word('Why Dijkstra needs one', 'Dijkstra asks one question again and again: which waiting junction has the smallest time? Searching all 2,500 every time is slow. A priority queue answers it fast.'),
      turnR('In Dijkstra, what is the priority of a junction in the queue?', 'Its **tentative time** from the station. Pop hands back the junction with the smallest one: the next to settle.'),
    ] },
    { title: 'The binary heap', subject: 'Programming', screens: [
      ev('A company chart', 'In a company chart every boss sits above two people. Make one rule: every boss is smaller than the people under them. Then the smallest of all must be at the very top.'),
      word('The heap property', 'A **binary heap** is a tree where each item has at most two children and **every parent ≤ its children**. The smallest item is always at the top, so finding it costs nothing.'),
      play('Push and pop', 'Six pushes, then two pops. Gold shows what moved.', 'n2p4_heap'),
      board('A tree stored in a plain list', ['the top is index 0', 'children of index i: 2i + 1 and 2i + 2', 'parent of index i: (i − 1) // 2', 'index 4 → parent (4 − 1) // 2 = 1', 'no pointers needed: the arithmetic is the tree']),
      board('Push: sift up', ['put the new item at the end of the list', 'while it is smaller than its parent:', '    swap them', 'push 2 onto [1, 3, 9, 5, 7]: 2 goes to index 5', 'parent index 2 holds 9 → swap → [1, 3, 2, 5, 7, 9]']),
      board('Pop: sift down', ['take the top item: that is the answer', 'move the last item to the top', 'while it is bigger than its smaller child:', '    swap with that child', '[1, 3, 2, 5, 7, 9] → pop 1 → [2, 3, 9, 5, 7]']),
      turnN('In a heap stored in a list, what is the index of the **parent** of index **9**?', 4, 0, '(9 − 1) // 2 = 8 // 2 = **4**. Check: the children of 4 are 9 and 10.'),
    ] },
    { title: 'Why the heap makes it fast', subject: 'Programming', screens: [
      recall('From Project 3, Dodge the Debris, Go further: timing study', 'Big-O says how work grows with size. O(N²): double N, four times the work. O(N log N): a bit more than twice.'),
      word('How tall is a heap?', 'Each level of the tree holds twice as many items as the one above. So a heap of n items is only about **log₂ n** levels tall, and a push or pop swaps at most once per level.'),
      board('A city of 2,500 junctions and 9,800 one-way roads', ['scan for the smallest each time: about 2,500 × 2,500 = 6,250,000 looks', 'heap: one push per road, about 9,800 × log₂ 2,500', 'log₂ 2,500 = 11.3, so about 110,600 steps', 'about 56 times less work, on every run']),
      word('Lazy deletion', 'When a junction\'s time drops, you could hunt for its old entry in the heap. Do not. **Push it again** with the new time. When an old copy pops later, you see that junction is already settled and **skip it**.'),
      code('Infinity in Python', 'Unreached junctions start at infinity. SciPy reports unreachable ones the same way, and your test compares with it.', "import numpy as np\n\ntimes = np.full(5, np.inf)   # [inf, inf, inf, inf, inf]\ntimes[0] = 0.0\nprint(3 < np.inf)            # True: any real time beats infinity"),
      turnN('A heap holds **2,500** items. How many levels does its tree have?', 12, 0, 'Levels hold 1, 2, 4, 8, ... items. 11 levels hold 2,047; 12 levels hold 4,095. So **12** levels: at most 11 swaps per push.'),
    ] },
  ],
  // Step 3: make travel time depend on the road and the hour
  [
    { title: 'Distance is not time', subject: 'Physics', screens: [
      recall('From Project 1, step 3', 'distance = speed × time, so **time = distance ÷ speed**. Check the units first.'),
      board('From km/h to m/s', ['1 km/h = 1,000 m in 3,600 s', '= 1,000 ÷ 3,600 = 1 ÷ 3.6 m/s', 'so divide km/h by 3.6 to get m/s', '50 km/h ÷ 3.6 = 13.9 m/s']),
      word('The weight becomes time', 'Give each road a speed by its type: 30 km/h for side streets, 50 for main roads, 80 for a ring road. Its weight is then **length ÷ speed**, in seconds. Dijkstra does not care what the weight means: give it seconds and it finds the quickest route, not the shortest.'),
      play('Short and slow, or long and fast?', 'Start at 3 a.m., then slide the hour to 8.', 'n2p4_routes'),
      turnN('A main road is **500 m** long with a speed of **50 km/h**. How many seconds to drive it?', 36, 0.1, '50 ÷ 3.6 = 13.89 m/s. 500 ÷ 13.89 = **36 s**.'),
    ] },
    { title: 'Costs that change with the hour', subject: 'Maths', screens: [
      ev('The school run', 'The same road takes ten minutes at 6 a.m. and twenty-five at 8:30. The road did not change; the hour did.'),
      word('The word', 'A weight that depends on when you travel is a **time-dependent cost**. The simplest version: a **slowdown multiplier** for each hour of the day. Travel time = free-flow time × multiplier. A multiplier of 1 means empty roads; 2 means twice as long.'),
      board('Worked example', ['free-flow time 40 s', 'at 08:00 the multiplier is 2.3', '40 × 2.3 = 92 s', 'at 03:00 the multiplier is 1.0  →  40 s']),
      turnN('A road takes **36 s** when free. At 8 a.m. its multiplier is **1.8**. How many seconds does it take then?', 64.8, 0.1, '36 × 1.8 = **64.8 s**.'),
    ] },
    { title: 'Who can you reach in eight minutes?', subject: 'Science', screens: [
      ev('A walk from home', 'Draw everything you can walk to in ten minutes. You get a blob, not a circle: it stretches along good paths and stops at rivers.'),
      word('The words', 'Run Dijkstra from a station with times as weights and you get the time to **every** junction. A junction is **covered** if some station reaches it within 8 minutes, **480 s**. The covered junctions form each station\'s **eight-minute region**.'),
      play('The holes', 'Add stations and slow the traffic. Watch the dark gaps.', 'coverage'),
      board('Covered by any station', ['one Dijkstra per station: an array of times to every junction', 'best = the smallest of the six arrays, junction by junction', 'covered where best ≤ 480']),
      code('The smallest across arrays', 'A generic example with three arrays. {{np.minimum}} compares element by element.', "import numpy as np\n\na = np.array([300., 700., 900.])\nb = np.array([650., 200., 950.])\nbest = np.minimum(a, b)       # [300., 200., 900.]\nprint(best <= 480)            # [ True  True False]"),
      word('Compute once, keep it', 'Each hour has its own multipliers, so each hour has its own regions. Work out all of them before the simulation starts and store them: this is **caching**. Inside the simulation you only look them up.'),
      turnN('You have **6** stations and one set of multipliers for each of **24** hours. How many Dijkstra runs fill the cache?', 144, 0, '6 × 24 = **144** runs, done once before any night is simulated.'),
    ] },
  ],
  // Step 4: make the traffic uncertain
  [
    { title: 'A road that switches: Markov chains', subject: 'Statistics', screens: [
      ev('Tomorrow\'s weather', 'If today is dry, tomorrow is probably dry too. If it is raining, rain is more likely tomorrow. Knowing today tells you the odds for tomorrow, and nothing older adds much.'),
      word('The words', 'A road can be in one of two **states**: free or jammed. Each minute it may switch. The chance of each switch is a **transition probability**. When only the current state matters, not the history, this is a **Markov chain**.'),
      play('Watch one road', 'p is the chance a free road jams this minute; q is the chance a jam clears.', 'n2p4_chain'),
      board('The transition matrix', ['             to free   to jammed', 'from free     0.95       0.05', 'from jammed   0.30       0.70', 'each row adds up to 1: the road must be somewhere next minute']),
      turnN('Using that matrix: the road is jammed now. What is the chance it is **still jammed** next minute?', 0.7, 0, 'Row "from jammed", column "to jammed": **0.70**.'),
    ] },
    { title: 'The long run: the steady state', subject: 'Maths', screens: [
      recall('From Project 6, Radiation Shield', 'A probability is a number from 0 to 1. Chances of separate ways to reach the same result add up.'),
      board('One minute later', ['now: certainly free, (free, jammed) = (1, 0)', 'next free   = 1 × 0.95 + 0 × 0.30 = 0.95', 'next jammed = 1 × 0.05 + 0 × 0.70 = 0.05', 'repeat from (0.95, 0.05): (0.9175, 0.0825)', 'after 10 minutes: (0.8591, 0.1409)']),
      play('It settles', 'Start free, then start jammed. Both end on the dashed line.', 'n2p4_settle'),
      word('The words', 'The fractions it settles on are the **steady state**, written **π** (pi). Applying the chain to π gives π back: one more minute changes nothing. It is the share of time the road spends in each state, in the long run.'),
      board('Find it by balance', ['in the long run, jams start as often as they clear', 'free share × p = jammed share × q', 'example: p = 0.1, q = 0.4', 'free × 0.1 = jammed × 0.4, and free + jammed = 1', 'jammed = p ÷ (p + q) = 0.1 ÷ 0.5 = 0.2']),
      turnN('Your test\'s road: **p = 0.05**, **q = 0.30**. What fraction of the time is it **free** in the long run?', 0.857, 0.002, 'free = q ÷ (p + q) = 0.30 ÷ 0.35 = **0.857**. Jammed 0.143.'),
    ] },
    { title: 'Eigenvectors: the steady state in one line', subject: 'Maths', screens: [
      recall('From Project 5, Find the Submarine', 'A matrix times a vector gives a new vector: Ax. Most matrices turn a vector and change its length.'),
      play('Find the arrow that does not turn', 'Turn v slowly. Try about 9.5°, then 135°.', 'n2p4_eigen'),
      word('The words', 'An arrow that a matrix only stretches, without turning, is an **eigenvector**. How much it is stretched is its **eigenvalue**, **λ** (lambda): **M v = λ v**. The steady state is an eigenvector with **λ = 1**: the chain leaves it exactly as it is.'),
      word('Why the transposed matrix', 'Your matrix P has one row per "from" state, and the steady state multiplies it from the left: π P = π. {{np.linalg.eig}} only works from the right, M v = λ v. Flipping rows and columns, the **transpose** {{P.T}}, turns one into the other.'),
      code('In code', 'A generic example with a different matrix. Each column of {{vecs}} is one eigenvector.', "import numpy as np\n\nM = np.array([[2.0, 0.0],\n              [0.0, 3.0]])\nvals, vecs = np.linalg.eig(M)\nprint(vals)          # [2. 3.]\nprint(vecs[:, 1])    # [0. 1.]: the eigenvector for 3"),
      board('Making it a probability', ['eig of P.T gives eigenvalues 1 and 0.65', 'eigenvector for 1: [0.9864, 0.1644]', 'it may come out as [−0.9864, −0.1644]: same arrow', 'divide by its sum to make it add to 1:', '0.9864 ÷ (0.9864 + 0.1644) = 0.857']),
      turnN('The eigenvector for λ = 1 comes out as **[−0.9864, −0.1644]**. After dividing by its sum, what is the free fraction?', 0.857, 0.002, 'Sum = −1.1508. −0.9864 ÷ −1.1508 = **0.857**. Dividing by the sum also fixes the minus signs.'),
    ] },
    { title: 'Check by simulation, then average the trip', subject: 'Statistics', screens: [
      recall('From Project 1, Go further: noisy world', 'A fixed seed gives the same random numbers every run. The more trials you average, the less the answer wobbles.'),
      code('Simulating the chain', 'A generic example: a coin that is sticky, with its own chances. Count the steps spent in each state.', "rng = np.random.default_rng(seed=1)\nstate, heads = 0, 0\nfor _ in range(100_000):\n    if state == 0 and rng.random() < 0.2:\n        state = 1\n    elif state == 1 and rng.random() < 0.6:\n        state = 0\n    heads += (state == 0)\nprint(heads / 100_000)"),
      play('The count closes in', 'The axis is logarithmic. Try a few seeds.', 'n2p4_longrun'),
      word('Why it needs so many steps', 'Minute to minute the road mostly stays as it was, so neighbouring minutes are nearly copies. Two million minutes are worth fewer independent checks than two million coin flips. That is why the test asks for so many.'),
      ev('The average trip', 'A road takes 60 s when free and 150 s when jammed. You do not know which you will meet, but you know how often each happens.'),
      word('Expected value', 'The **expected** travel time is the average over many trips: each possible time times its chance, added up. **E = free share × free time + jammed share × jammed time**.'),
      turnN('Free **60 s**, jammed **150 s**, free share **0.857**, jammed share **0.143**. What is the expected travel time, in seconds?', 72.86, 0.15, '0.857 × 60 + 0.143 × 150 = 51.4 + 21.4 = **72.9 s**, about 21% more than the free-flow 60 s.'),
    ] },
  ],
  // Step 5: run a night
  [
    { title: 'Calls arrive at random', subject: 'Statistics', screens: [
      ev('Raindrops on a window', 'Count raindrops hitting one pane: about the same number each minute, yet sometimes three land at once and sometimes none for a while. Each drop ignores the others.'),
      word('The words', 'Events that happen independently at a steady average rate form a **Poisson process**. The rate is written **λ** (lambda), for example 6 calls per hour. Emergency calls behave this way, hour by hour.'),
      play('Three hours of calls', 'Change the rate. Look for bunches and holes.', 'n2p4_calls'),
      word('The gaps', 'The time between calls follows the **exponential** shape: short gaps common, long ones rare. The average gap is **1 ÷ λ**.'),
      recall('From Project 6, Radiation Shield', 'Inverse-transform sampling turned a uniform random number U into a distance: −ln(U) × mean free path. A gap between calls is made the same way: **−ln(U) × average gap**.'),
      word('A rate that changes', 'Calls are fewer at 4 a.m. than at 11 p.m. Use the rate for the current hour to draw the next gap. That is close enough when the rate changes slowly compared with the gaps.'),
      turnN('At **12** calls per hour, what is the average gap between calls, in minutes?', 5, 0, '60 ÷ 12 = **5** minutes.'),
    ] },
    { title: 'Where the calls come from', subject: 'Statistics', screens: [
      ev('A raffle', 'Everyone has a ticket, but some people bought ten. The draw is random, yet the people with more tickets win more often.'),
      word('Weighted choice', 'Calls come from where people are. Give each junction a **weight**: the number of people near it. Its chance of the next call is its weight ÷ the total weight.'),
      code('In code', 'A generic example: three towns with populations.', "import numpy as np\n\nrng = np.random.default_rng(seed=4)\npop = np.array([2000, 6000, 2000])\nchance = pop / pop.sum()            # [0.2, 0.6, 0.2]\ntown = rng.choice(3, p=chance)      # 1 is picked 60% of the time"),
      turnN('A district has **3,000** of the city\'s **20,000** people. Out of **80** calls in a night, how many do you expect from it?', 12, 0, 'Chance 3,000 ÷ 20,000 = 0.15. 0.15 × 80 = **12** calls.'),
    ] },
    { title: 'Jumping from event to event', subject: 'Programming', screens: [
      ev('A diary, not a clock', 'Nobody watches a clock tick all day waiting for a 3 p.m. meeting. You look at your diary, jump to the next appointment, deal with it, and add any new appointments it creates.', SVG_EVENTS),
      word('The words', 'An **event** is a moment when something changes: a call, an arrival, a crew becoming free. A **discrete-event simulation** keeps a list of future events and jumps the clock straight to the earliest one. Nothing is computed for the quiet minutes between.'),
      recall('From step 2', 'A priority queue always hands back the smallest item. With event times as priorities, it hands back the **next event**. Your own heap does this job again.'),
      board('The whole loop', ['push the first call', 'while the queue is not empty:', '    pop the earliest event; clock = its time', '    handle it: it may push new future events', 'a call pushes "arrive"; "arrive" pushes "leave scene"; ...']),
      recall('From Project 3, Dodge the Debris, steps 3 and 4', 'A {{while}} loop repeats until its condition is false. A **class** bundles a crew\'s state: where it is, whether it is free, when it will be.'),
      play('One night', 'Each bar is a crew\'s job. Red lines are calls left waiting.', 'n2p4_night'),
      turnN('A crew is sent at 02:10. It drives **6** min, treats for **20**, drives **9** to hospital, then **11** back to station. How many minutes until it is free at the station again?', 46, 0, '6 + 20 + 9 + 11 = **46** minutes. For all that time it cannot take another call.'),
    ] },
    { title: 'When every crew is busy', subject: 'Statistics', screens: [
      ev('A small café', 'Two staff, a customer every three minutes, and each order takes five. They keep up, mostly. Add one more customer an hour and a queue appears that does not go away for a while.'),
      word('Busy share', 'The work arriving each hour is **calls per hour × hours per job**, in crew-hours. Divide by the number of crews to get the share of time a crew is busy. Near 100%, waits become common, even though on average there are enough crews.'),
      board('Worked example', ['5 calls per hour, jobs average 50 min = 0.833 h', 'work arriving: 5 × 0.833 = 4.17 crew-hours per hour', '6 crews: busy share 4.17 ÷ 6 = 69%', 'the remaining 31% is your safety margin']),
      play('Find the first wait', 'Note when the first call has to wait, as the guide asks.', 'n2p4_night', { rate: 6 }),
      turnN('**6** calls per hour, jobs average **50** minutes, **6** crews. What busy share does the formula give, in percent?', 83.3, 0.5, '6 × 50 ÷ 60 = 5 crew-hours per hour. 5 ÷ 6 = **83.3%**: most calls in a busy spell will now find every crew out.'),
    ] },
  ],
  // Step 6: compare dispatch policies
  [
    { title: 'Nearest is not always best', subject: 'Science', screens: [
      ev('The last taxi', 'Two taxi ranks. A fare appears between them, slightly nearer the rank with only one taxi. Send that one and its whole side of town has none.'),
      word('The word', 'A **dispatch policy** is the rule that picks a crew for each call. The obvious rule is: send the nearest free crew. The catch: the crew you send also leaves a hole behind it.'),
      play('Three policies', 'Call at 8.5 km. Compare policy 1 and policy 2, then move the call.', 'n2p4_policy'),
      board('Policy 2 on the picture', ['crew 1 (at 4 km): 4.5 km = 6.0 min, leaves 66.7% covered', 'crew 2 (at 14 km): 5.5 km = 7.3 min, leaves 83.3% covered', 'both arrive inside 8 minutes', 'policy 2 sends crew 2: 1.3 min slower, far less uncovered']),
      board('Policy 3: put a price on the hole', ['cost = response + chance next call is uncovered × penalty', 'penalty 10 min; chance = 1 − coverage left', 'crew 1: 6.0 + 0.333 × 10 = 9.33', 'crew 2: 7.33 + 0.167 × 10 = 9.00  ← smaller, so send crew 2']),
      turnN('Using policy 3 with the same numbers but a penalty of only **3** minutes, what is crew 2\'s cost, in minutes?', 7.83, 0.02, '7.33 + 0.167 × 3 = 7.33 + 0.50 = **7.83**. Crew 1: 6.0 + 0.333 × 3 = 7.0. Now crew 1 is cheaper: the penalty decides the policy.'),
    ] },
    { title: 'A fair comparison', subject: 'Statistics', screens: [
      recall('From Project 4, Locust War, Go further: spray planes', 'Give every policy the **same seeds**, so the same weather and swarms. Then a difference comes from the policy, not from luck.'),
      svgPic('Same night, three policies', 'Seed 17 makes one list of calls. All three policies face exactly that list.', SVG_SAMENIGHT),
      word('Make the calls first', 'Draw every call of a night (time and place) from the seed **before** any policy runs, and store them. If a policy drew random numbers while running, it would shift every later random number and the nights would no longer match.'),
      turnR('Why must the treatment times also come from a stored list, not drawn when a crew arrives?', 'Different policies send different crews, so they would draw random numbers in a different order. Then the "same" seed gives different nights, and the comparison is no longer fair.'),
    ] },
    { title: 'The tail: the 95th percentile', subject: 'Statistics', screens: [
      recall('From Project 2, Blood Over the Ridge, Go further: thousand flights', 'The 95th percentile is the value 95% of results are below. Sort 1,000 results and it is about the 950th. {{np.percentile(x, 95)}} gives it.'),
      play('Mean against tail', 'Raise the share of calls that wait. Watch the mean, then the red line.', 'n2p4_tail'),
      board('From the picture', ['5% of calls wait extra:  mean 6.9 min,  95th percentile 9.4 min', '10% wait extra:  mean 7.5 min,  95th percentile 15.0 min', 'the mean grew 0.6 min; the 95th percentile grew 5.6 min']),
      word('Three numbers per policy', 'Report the **fraction reached within 8 minutes**, the **mean** response, and the **95th percentile**. Two policies with the same mean can treat the unluckiest 5% of patients very differently.'),
      turnN('You have **2,000** response times, sorted from fastest. Roughly which one is the 95th percentile?', 1900, 2, '95% of 2,000 = **1,900**: about the 1,900th time. Only 100 calls took longer.'),
    ] },
    { title: 'An interval on every number', subject: 'Statistics', screens: [
      recall('From Project 4, Locust War, step 6', 'The standard error of a mean is σ ÷ √n. A 95% confidence interval is the mean ± 1.96 standard errors.'),
      word('One number per night', 'Work out each figure **for each night**: that night\'s eight-minute fraction, its mean, its 95th percentile. Now each figure is a list of 500 values, one per night, and its interval comes from that list in the usual way.'),
      board('Worked example', ['500 nights; eight-minute fraction averages 82%', 'spread from night to night σ = 6 points', 'standard error = 6 ÷ √500 = 0.27 points', '95% interval: 82 ± 1.96 × 0.27 = 82 ± 0.53']),
      turnN('**500** nights, night-to-night spread **σ = 6** points. What is the ± half-width of the 95% interval, in points?', 0.526, 0.01, '6 ÷ √500 = 0.268. 1.96 × 0.268 = **0.526** points.'),
    ] },
  ],
  // Step 7: decide where to park them
  [
    { title: 'Choosing where to put things', subject: 'Maths', screens: [
      ev('Ice-cream vans on a beach', 'Two vans on a long beach. Where should they park so that nobody walks too far? Not both in the middle, and not at the two ends. Where you put things decides who you can serve.'),
      word('The words', 'Choosing sites for a fixed number of services is **facility location**. Here the score is **coverage**: how many people live within 8 minutes of some station. You choose 6 sites from a list of possible ones, the **candidates**.'),
      recall('From Project 4, Locust War, Go further: spray planes', '**Greedy**: give the first plane to where it does the most good, the next to the best place left, and so on.'),
      play('Greedy stations', 'Step the stations from 1 to 3 in greedy mode.', 'n2p4_place', { k: 1 }),
      board('Greedy for stations', ['try every candidate on its own; keep the one covering most people', 'with that one fixed, try every second candidate; keep the best', 'repeat until you have placed them all', 'each new station only counts people not covered already']),
      turnN('In the picture, greedy\'s first station covers how many thousand people?', 27, 0, 'The middle of the west side covers 6 + 2 + 7 + 6 + 6 = **27** thousand: more than any other single site.'),
    ] },
    { title: 'Trying every set', subject: 'Maths', screens: [
      ev('A padlock', 'A three-digit padlock can always be opened: try 000, 001, 002, all the way to 999. It is slow but certain. Trying everything is called **exhaustive search**.'),
      board('How many sets of 3 from 12?', ['first pick: 12 choices, second: 11, third: 10', '12 × 11 × 10 = 1,320 ordered picks', 'each set of 3 is counted 3 × 2 × 1 = 6 times', '1,320 ÷ 6 = 220 different sets']),
      code('In code', 'A generic example: every pair from four letters. {{combinations}} gives each set once.', "from itertools import combinations\n\nfor pair in combinations(['a', 'b', 'c', 'd'], 2):\n    print(pair)      # 6 pairs: ('a','b'), ('a','c'), ..."),
      word('Why only small cases', '220 sets is nothing. 6 stations from 200 candidates is about **82 billion** sets: far too many. So you use exhaustive search on a small case only, to **measure** how good greedy is.'),
      turnN('How many different sets of **3** stations can you choose from **12** candidates?', 220, 0, '12 × 11 × 10 ÷ (3 × 2 × 1) = **220**.'),
    ] },
    { title: 'The optimality gap', subject: 'Science', screens: [
      play('Greedy against the true best', 'Three stations. Switch the method to exhaustive.', 'n2p4_place', { k: 3 }),
      word('What went wrong', 'Greedy\'s first station sat in the middle of the west side, the best single site. But two stations at the north and south ends cover the west better between them, and greedy can never undo its first choice.'),
      word('The word', 'The **optimality gap** is how far greedy falls short of the true best. Measure it on the small case and report it, as a number, next to your greedy result.'),
      turnN('Greedy covers **49** thousand of **60** thousand people, the true best covers **56** thousand. What is the gap, in percentage points of coverage?', 11.7, 0.1, '49 ÷ 60 = 81.7%, 56 ÷ 60 = 93.3%. 93.3 − 81.7 = **11.7** points.'),
    ] },
  ],
  // Step 8: write it up
  [
    { title: 'A curve that holds the headline', subject: 'Statistics', screens: [
      ev('Exam results', '"The class average was 64" says little. "90% passed, and the slowest 5% scored under 30" tells you who needs help.'),
      word('The cumulative curve', 'Sort the response times. For each time t, plot the **fraction of calls reached by t**. The curve climbs from 0 to 1. It holds every number in your headline at once.'),
      play('Read it', 'Slide t to 8 minutes. Then find where the curve crosses 0.95.', 'n2p4_cdf'),
      turnN('In a night, **1,640** of **2,000** calls are reached within 8 minutes. What is the eight-minute fraction, in percent?', 82, 0, '1,640 ÷ 2,000 = 0.82 = **82%**.'),
    ] },
    { title: 'What the README must say', subject: 'Science', screens: [
      recall('From Project 1, step 10', 'A report gives the question, the model and its assumptions, verification, validation, results with uncertainty, and limits.'),
      word('Verification here', 'Two checks show the code does what you claim: your Dijkstra matches SciPy on 100 random graphs, and the Markov steady state agrees two ways, eigenvector and simulation, to 2e-3.'),
      word('Limits', 'Name what the model leaves out: hospitals never full, one kind of call, simplified traffic, call rates from published averages. And name the **city** and the **data**: a coverage number belongs to one place.'),
      turnR('Your headline is "84% reached within 8 minutes". What should sit right next to it?', 'Its 95% interval, and the **95th percentile** response time with its interval: the average hides the patients who waited longest. And which city and data it is about.'),
    ] },
  ],
];
