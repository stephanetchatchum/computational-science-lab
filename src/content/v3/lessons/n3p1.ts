/**
 * Lessons for project n3p1 (Voyager: Reach Neptune on One Tank): LESSONS[i] is taught before build step i.
 * Written to the rules in docs/LESSONS.md. Numbers are checked in tests/lessons_n3p1.test.ts.
 */
import type { Lesson } from '../../legacy/curriculum.js';
import { ev, play, word, board, code, turnN, turnR, recall } from '../lessonKit.js';

export const LESSONS: Lesson[][] = [
  // Step 1: put the solar system on screen
  [
    { title: 'Going round in a circle', subject: 'Maths', screens: [
      ev('A merry-go-round', 'Sit on a merry-go-round. You stay the same distance from the middle; only your angle changes. That one number, the angle, tells anyone where you are.'),
      recall('From Project 1, step 2', 'In a right triangle with hypotenuse r and angle θ, the adjacent side is **r × cos θ** and the opposite side is **r × sin θ**. Python\'s {{math.cos}} and {{math.sin}} want the angle in radians.'),
      play('A point on a circle', 'Change the angle. The x and y of the dot are the two short sides of a triangle.', 'n3p1_circle'),
      board('Position from an angle', ['x = r × cos θ', 'y = r × sin θ', 'r = 5.2, θ = 0°:  x = 5.2,  y = 0', 'r = 5.2, θ = 90°:  x = 0,  y = 5.2', 'to move the planet, make θ a little bigger every frame']),
      code('In code', 'A generic example: a dot going round a circle of radius 3 in the flat x-z plane, a quarter turn (π/2 radians) every second. The angle is stored on the dot as an attribute.', 'dot.angle = 0.0\n\ndef update():\n    dot.angle += (math.pi / 2) * time.dt\n    dot.x = 3 * math.cos(dot.angle)\n    dot.z = 3 * math.sin(dot.angle)'),
      turnN('A planet at r = **5.2** has angle θ = **60°**. What is its x? (cos 60° = 0.5.)', 2.6, 0.01, '5.2 × cos 60° = 5.2 × 0.5 = **2.6**.'),
    ] },
    { title: 'Toy units, and how fast each planet goes', subject: 'Physics', screens: [
      ev('Why not real numbers', 'Jupiter is about 778,000,000,000 m from the Sun, and the gravity constant G is about 0.0000000000667. Multiply numbers like that and a slip of one power of ten hides in the noise.'),
      word('Toy units', 'Pick units that make the big numbers 1. **Distance**: Earth\'s distance from the Sun is 1, called one astronomical unit, **AU**. **Mass**: the Sun is 1. Time is then chosen so that **G = 1** as well. Every number in the project becomes small and readable.'),
      recall('From Project 3, step 4', 'An object going round a circle at the right speed never falls in. That circular speed is **v = √(μ ÷ r)**. In toy units μ = G × M = 1, so **v = 1 ÷ √r**.'),
      board('Speed and lap time', ['v = 1 ÷ √r', 'Earth, r = 1:  v = 1', 'Jupiter, r = 5.203:  v = 0.438', 'lap time = distance ÷ speed = 2πr ÷ v = 2π × r^1.5', 'Earth: 2π = 6.28 toy time units = one year']),
      play('All going round', 'Distances are to scale. Count how many Earth laps make one Jupiter lap.', 'n3p1_solarsys'),
      word('The numbers you need', 'Distances in AU: **Earth 1**, **Jupiter 5.203**, **Saturn 9.537**, **Uranus 19.19**, **Neptune 30.07**. A lap takes **r^1.5** Earth years. Each toy time unit, the angle grows by v ÷ r radians.'),
      turnN('How many Earth years does Neptune, at r = **30.07**, take for one lap? (Lap time in years = r^1.5.)', 164.9, 0.3, '30.07^1.5 = 30.07 × √30.07 = 30.07 × 5.484 = **164.9 years**.'),
    ] },
  ],
  // Step 2: write the checks for the solvers
  [
    { title: 'A rule for how things change', subject: 'Maths', screens: [
      ev('A cup of tea cooling', 'A hot cup of tea cools fast at first, then slower and slower. The hotter it is compared with the room, the faster it cools. You know the rule for the change, not the temperature at every moment.'),
      recall('From the maths check', 'dy/dt, the derivative, is how fast y changes as t changes: the slope of the graph of y.'),
      word('The words', 'A **differential equation** is a rule for the rate of change: **dy/dt = f(t, y)**. Given the time t and the value y, it says how fast y is changing. **Solving** it means finding y at later times. When time is the only thing y depends on, it is an **ODE**, an ordinary differential equation.'),
      play('Slopes everywhere', 'The rule dy/dt = −y gives a slope at every point. A solution follows the slopes.', 'n3p1_slopes'),
      recall('From Project 6, step 2', 'The number **e = 2.718...** and the curve **e^(−x)**, which shrinks by the same fraction for every step forward. In Python, {{np.exp(-x)}}.'),
      board('The test problem', ['dy/dt = −y,  y(0) = 1', 'at y = 1 the slope is −1; at y = 0.5 it is −0.5', 'the exact answer is y = e^(−t)', 'at t = 1:  y = e^(−1) = 1/e = 0.367879', 'a solver that misses this number is wrong']),
      turnN('For **dy/dt = −y**, what is the slope where **y = 0.4**?', -0.4, 0.001, 'The slope is −y = **−0.4**.'),
    ] },
    { title: 'One Euler step, by hand', subject: 'Maths', screens: [
      recall('From Project 1, Go further: step size', 'A fixed step dt moves the state forward a little at a time, pretending the rate of change stays the same during the step. The mistake each step makes is the **truncation error**. Halving dt about halves it: **first order**.'),
      word('The word', 'That method has a name, **Euler\'s method**: new y = old y + dt × the slope at the start, or **y + dt × f(t, y)**.'),
      play('One step', 'Method 1 is Euler. Shrink dt and watch the gap at the end of the step.', 'n3p1_onestep', { m: 1, dt: 1 }),
      board('Your paper calculation', ['start: t = 0, y = 1, dt = 0.1', 'slope f = −y = −1', 'y = 1 + 0.1 × (−1) = 0.9', 'exact: e^(−0.1) = 0.904837', 'error = 0.904837 − 0.9 = 0.004837']),
      turnN('What is the error of that one Euler step, to 4 decimal places?', 0.0048, 0.0001, '0.904837 − 0.9 = **0.0048**. Step 4 is about how fast this shrinks as dt shrinks.'),
    ] },
    { title: 'Handing a rule to a solver', subject: 'Programming', screens: [
      recall('From Project 3, step 2', 'A **lambda** is a one-line function: {{f = lambda x: 3 * x + 1}}. You can hand it to another function as an input.'),
      word('Two inputs', 'The rule takes two inputs, t and y: {{f = lambda t, y: -y}}. This one ignores t, but the solver always passes both, so the same solver works for every rule.'),
      word('Numbers like 1e-3', '**1e-3** means 1 × 10⁻³ = 0.001. **1e-6** is a millionth and **1e-10** is 0.0000000001. The test asks Euler to land within 1e-3 of the exact answer, midpoint within 1e-6 and RK4 within 1e-10.'),
      code('Looping over pairs', 'A generic example. Each item in the list is a pair, and the loop unpacks it into two names.', "for name, size in [('ant', 1e-3), ('cat', 0.5)]:\n    print(name, size)"),
      turnN('Written out in full, how many zeros come straight after the decimal point in **1e-6**?', 5, 0, '1e-6 = 0.000001: **5** zeros, then the 1.'),
    ] },
  ],
  // Step 3: write Euler and midpoint
  [
    { title: 'The state vector', subject: 'Maths', screens: [
      ev('A snapshot of a car', 'To predict where a car will be in one second you need where it is and how fast it is going. A photo of its position alone is not enough.'),
      word('The word', 'All the numbers that describe a system at one moment, stacked in one array, make the **state vector**. For the test problem it is one number, **[y]**. For a probe moving in a flat plane it is **[x, y, vx, vy]**.'),
      board('The rule for a moving probe', ['state = [x, y, vx, vy]', 'f(t, state) = [vx, vy, ax, ay]', 'the position changes by the velocity', 'the velocity changes by the acceleration', 'one Euler line moves all four at once']),
      recall('From Project 2, step 1', 'NumPy arrays do arithmetic on every element at once: {{np.array([1, 2]) * 3}} gives [3, 6].'),
      code('In code', 'A generic example: one Euler step on a state of two numbers.', 'y = np.array([2.0, 5.0])\nk = np.array([1.0, -3.0])   # the rates of change\ny = y + 0.5 * k             # [2.5, 3.5]'),
      turnN('State **[2, 5]**, rates **[1, −3]**, dt = **0.5**. What is the second number after one Euler step?', 3.5, 0.001, '5 + 0.5 × (−3) = **3.5**.'),
    ] },
    { title: 'The midpoint method', subject: 'Maths', screens: [
      ev('Looking ahead on a bend', 'Driving into a bend, you do not steer by where the road points under your wheels. You look a little way ahead and steer by that.'),
      word('The idea', 'Euler uses the slope at the **start** for the whole step. The **midpoint method** first takes half a step with that slope and measures the slope **there**. Then it goes back to the start and takes the full step with the half-way slope.'),
      play('Euler against midpoint', 'Switch between method 1 and method 2 at the same dt. Midpoint lands much closer to the curve.', 'n3p1_onestep', { m: 2, dt: 1 }),
      board('One midpoint step, dt = 0.1', ['k₁ = slope at the start = −1', 'half way: y = 1 + 0.05 × (−1) = 0.95', 'k₂ = slope half way = −0.95', 'full step: y = 1 + 0.1 × (−0.95) = 0.905', 'exact 0.904837: error 0.000163, about 30 times smaller than Euler\'s']),
      turnN('Same rule, dy/dt = −y, but dt = **0.2** from y = 1. What does one midpoint step give?', 0.82, 0.0001, 'k₁ = −1. Half way: y = 1 − 0.1 = 0.9, so k₂ = −0.9. Full step: y = 1 + 0.2 × (−0.9) = **0.82**.'),
    ] },
    { title: 'One plug for every solver', subject: 'Programming', screens: [
      ev('A plug socket', 'Every lamp, kettle and charger in a house fits the same socket. Build the socket once, and anything can plug in.'),
      word('The interface', 'Every solver takes the same four inputs, **solver(f, y0, t_end, dt)**, and returns the state at t_end. Inside: work out the number of steps, then repeat the one-step rule. The solver never knows whether f is tea, a test or gravity.'),
      board('How many steps?', ['steps = t_end ÷ dt', '1 ÷ 0.1 = 10', 'but 0.3 ÷ 0.1 = 2.9999999999999996 in the computer', 'int() chops that to 2: one step short', 'round() gives 3: use round(t_end / dt)']),
      code('The loop shape', 'A generic example: add up a rate step by step. The {{_}} is a name for a loop counter you never use.', 'def accumulate(rate, total, t_end, dt):\n    t = 0.0\n    for _ in range(round(t_end / dt)):\n        total = total + dt * rate(t)\n        t = t + dt\n    return total'),
      turnN('How many steps does the test take with dt = **1e-4** to reach t_end = **1**?', 10000, 0, '1 ÷ 0.0001 = **10,000** steps.'),
    ] },
  ],
  // Step 4: write RK4 and measure all three orders
  [
    { title: 'RK4: four looks per step', subject: 'Maths', screens: [
      recall('From step 3', 'Midpoint looks twice, at the start and half way, and is far more accurate than Euler for the same dt.'),
      ev('Asking four people the way', 'Lost in a town, you ask four people. You trust the two standing half way along your route twice as much as the ones at the ends, and go with the weighted average.'),
      word('The word', '**RK4**, the fourth-order Runge-Kutta method, measures four slopes per step: **k₁** at the start, **k₂** and **k₃** half way, **k₄** at the end. Then it steps with their weighted average: **y + dt/6 × (k₁ + 2k₂ + 2k₃ + k₄)**.'),
      board('One RK4 step, dt = 0.1', ['k₁ = slope at y = 1:  −1', 'k₂ = slope at y = 1 + 0.05 × k₁ = 0.95:  −0.95', 'k₃ = slope at y = 1 + 0.05 × k₂ = 0.9525:  −0.9525', 'k₄ = slope at y = 1 + 0.1 × k₃ = 0.90475:  −0.90475', 'y = 1 + 0.1/6 × (−1 − 1.9 − 1.905 − 0.90475) = 0.9048375', 'exact 0.9048374: error 0.00000008']),
      play('See it land', 'Method 3 is RK4. Even with dt = 1 it lands close to the curve.', 'n3p1_onestep', { m: 3, dt: 1 }),
      turnN('dy/dt = −y from y = 1, but dt = **0.2**. k₁ = −1 and k₂ = −0.9. What is **k₃**?', -0.91, 0.0001, 'k₃ is the slope at y = 1 + 0.1 × k₂ = 1 − 0.09 = 0.91, so k₃ = **−0.91**.'),
    ] },
    { title: 'Order: how fast the error shrinks', subject: 'Maths', screens: [
      recall('From Project 1, Go further: step size', 'With Euler, halving dt about halves the error. That is what **first order** means.'),
      word('The word', 'A method has **order p** if its error is about **C × dtᵖ**, for some fixed number C. Euler has p = 1, midpoint p = 2, RK4 p = 4. The bigger p is, the faster the error falls as dt shrinks.'),
      board('Halve the step', ['the error is multiplied by (½)ᵖ', 'p = 1:  × ½', 'p = 2:  × ¼', 'p = 4:  × 1/16', 'measured from dt = 0.1 to 0.05: Euler ÷ 2.04, midpoint ÷ 4.16, RK4 ÷ 16.7']),
      turnN('RK4\'s step is made **10 times** smaller. By how many times does its error shrink?', 10000, 0, '10⁴ = **10,000** times.'),
    ] },
    { title: 'Measuring the order on a log-log plot', subject: 'Maths', screens: [
      recall('From Project 3, Go further: timing study', 'If y = c × xᵖ, then on log-log axes it is a straight line whose **slope is p**. {{np.polyfit(np.log(x), np.log(y), 1)[0]}} fits that slope.'),
      play('Your test, drawn', 'Switch between ordinary and log-log axes. On log axes each method is a straight line.', 'n3p1_orders', { log: 0 }),
      board('Why the test asks for 1, 2 and 4', ['error = C × dtᵖ', 'log(error) = p × log(dt) + log(C)', 'measured slopes: Euler 1.02, midpoint 2.03, RK4 4.03', 'the test allows 0.05 either side of 1, 2 and 4']),
      recall('From Project 3, Go further: step size', 'A computer number holds about 16 significant digits. Below an error of about 1e-13, rounding in each step stops the error shrinking, and the line goes flat.'),
      word('Why the test stops at dt = 0.0125', 'RK4\'s error at dt = 0.0125 is already 7.6e-11. Go much smaller and you reach the rounding floor, so the slope you fit would be wrong. Keep the steps large enough to stay above it.'),
      turnN('Midpoint\'s error is **6.6e-4** at dt = 0.1 and **1.6e-4** at dt = 0.05. What slope does that give? (slope = log(error ratio) ÷ log(dt ratio).)', 2.04, 0.05, 'log(6.6 ÷ 1.6) ÷ log 2 = log 4.125 ÷ log 2 = **2.04**: second order.'),
    ] },
  ],
  // Step 5: add an adaptive step
  [
    { title: 'Orbits that are not circles', subject: 'Physics', screens: [
      ev('A swing', 'On a swing you are slow at the top of each arc and fastest at the bottom. The fastest part goes by in a flash.'),
      play('Slow the probe at the far end', 'Start below circular speed. The orbit becomes an oval, and the probe whips round close to the star.', 'orbit', { v0: 0.5 }),
      word('The words', 'The oval is an **ellipse**. Its closest point to the Sun is the **perihelion**, its farthest the **aphelion**. A very stretched ellipse is called **highly eccentric**. Near perihelion everything changes fast; out at aphelion, slowly.'),
      board('How much faster?', ['start at r = 1, moving sideways at 0.3', 'closest point: r = 0.047', 'speed there: 6.37', '6.37 ÷ 0.3 = 21 times faster than at the far end', 'Go further: energy drift shows where these numbers come from']),
      turnN('A fixed step must be small enough for the fastest part. Near perihelion the probe is about **21** times faster. Roughly how many times smaller than needed is that step out at the far end?', 21, 0, 'About **21** times: the same tiny step is used everywhere, even where the probe crawls.'),
    ] },
    { title: 'Small steps only where needed', subject: 'Maths', screens: [
      ev('A mountain road', 'On the straights you drive fast; on hairpin bends you slow right down. Nobody drives the whole road at hairpin speed.'),
      word('The words', 'An **adaptive step** solver picks each step size itself. It estimates the error of each step. Too big: throw the step away and try a smaller one. Comfortably small: keep it and try a bigger one next. The error you allow per step is the **tolerance**.'),
      play('Watch it choose', 'Each dot is one accepted step. Change the tolerance and the speed at the far end.', 'n3p1_adaptive'),
      turnN('In the picture, with the far-end speed at **0.4** and tolerance **1e-7**, how many steps did it accept for one lap?', 53, 0, 'Read it off: **53** steps, packed together near the Sun.'),
    ] },
    { title: 'Estimating an error you cannot see', subject: 'Maths', screens: [
      ev('Measuring twice', 'A carpenter measures a plank twice, in two different ways. If the two agree, fine. If they differ, the difference tells her roughly how wrong she might be.'),
      board('Two answers, one difference', ['one step of dt  →  answer A', 'two steps of dt/2  →  answer B, more accurate', 'for a fourth-order method: error of B ≈ |B − A| ÷ 15', '15 = 2⁴ − 1, because halving dt cuts the error 16 times']),
      word('RK45', '**RK45** does the same job more cheaply. From about six slope measurements it makes two answers at once, one of order 4 and one of order 5. Their difference is the error estimate. SciPy\'s {{solve_ivp}} uses it by default.'),
      board('Choosing the next step', ['next dt = 0.9 × dt × (tol ÷ error)^(1/5)', 'error 32 times too big:  (1/32)^(1/5) = ½', 'next dt = 0.9 × ½ × dt = 0.45 × dt', 'the 0.9 is a safety margin']),
      turnN('The error came out **32 times** the tolerance. The next step is what fraction of this one?', 0.45, 0.01, '0.9 × (1/32)^(1/5) = 0.9 × 0.5 = **0.45**.'),
    ] },
    { title: 'Counting the cost', subject: 'Programming', screens: [
      word('Function evaluations', 'The slow part of a solver is calling f. So cost is counted in **function evaluations**. RK4 calls f 4 times per step. Step doubling calls it 11 times per try: 4 for the big step and 8 for the two halves, sharing the first.'),
      code('Counting calls', 'A generic example: wrap the rule so every call adds one to a counter.', 'calls = [0]\ndef counted(t, y):\n    calls[0] += 1\n    return -y\n\nrk4(counted, np.array([1.0]), 1.0, 0.1)\nprint(calls[0])   # 40: 10 steps × 4'),
      turnN('Fixed-step RK4 needs **5,000** steps for one lap. How many function evaluations is that?', 20000, 0, '5,000 × 4 = **20,000**.'),
    ] },
  ],
  // Step 6: build gravity and test the orbit
  [
    { title: 'Gravity: a quarter as strong at twice the distance', subject: 'Physics', screens: [
      recall('From Project 3, step 4', 'Gravity pulls towards the centre with strength **μ ÷ r²**, where μ = G × M.'),
      word('Newton\'s law of gravitation', 'Every mass pulls on every other mass. The pull per kilogram from a body of mass M at distance d is **G × M ÷ d²**. **G** is the same number everywhere in the universe. In toy units G = 1.'),
      play('Twice as far', 'Slide the distance from 1 to 2, then to 3.', 'n3p1_invsq'),
      board('Inverse square', ['d = 1:  1 ÷ 1 = 1', 'd = 2:  1 ÷ 4 = 0.25', 'd = 3:  1 ÷ 9 = 0.111', 'd = 5.2:  1 ÷ 27.04 = 0.037']),
      turnN('In toy units, how strong is the Sun\'s pull at Saturn\'s distance, **9.537**? (Four decimal places.)', 0.011, 0.0001, '1 ÷ 9.537² = 1 ÷ 90.95 = **0.0110**.'),
    ] },
    { title: 'Adding up the pulls of many bodies', subject: 'Maths', screens: [
      recall('From Project 3, step 4', 'As an arrow, gravity is **a = −μ × r ÷ |r|³**. The cube is the square from the law, times one more |r| that turns r into a unit vector.'),
      word('A body that is not at the origin', 'Point the arrow from the probe to the body: **r_body − r**. Its length d is the distance. The pull is **G × m × (r_body − r) ÷ d³**. With several bodies, work out each arrow and add them.'),
      board('A worked example', ['Sun at (0, 0), mass 1. Probe at (3, 4).', 'r_body − r = (−3, −4),  d = 5,  d³ = 125', 'a = (−3, −4) ÷ 125 = (−0.024, −0.032)', 'its length is 0.04 = 1 ÷ 5²  ✓']),
      code('Adding up', 'A generic example: adding several arrows in a loop.', 'total = np.zeros(2)\nfor a in [np.array([1.0, 0.0]), np.array([0.0, 2.0])]:\n    total = total + a\nprint(total)   # [1. 2.]'),
      turnN('Sun at (0, 0), mass 1. Probe at **(0, 2)**. What is the y part of its acceleration?', -0.25, 0.001, 'r_body − r = (0, −2), d = 2, d³ = 8. a_y = −2 ÷ 8 = **−0.25**.'),
    ] },
    { title: 'A rounded input is not a bug', subject: 'Science', screens: [
      recall('From Project 1, step 7', 'Decimals are stored slightly rounded, so tests compare with {{np.isclose}} and a tolerance.'),
      board('The circular speed at r = 5', ['v = √(1 ÷ 5) = √0.2 = 0.4472136', 'rounded to 0.447, it is 0.048% too slow', 'slightly too slow: the orbit becomes a slight ellipse', 'the distance dips to 4.9905 and comes back: drift 0.0095']),
      play('See the dip', 'Green is the exact speed, orange is yours. Try 0.4472.', 'n3p1_rounded'),
      word('Why the guide keeps that test', 'Without it you might see the 0.0095 drift and spend an evening hunting for a bug in a correct solver. The test says: this drift is the physics of a rounded number.'),
      turnN('The exact speed is 0.4472136. By what percentage is **0.447** too slow? (Two significant figures.)', 0.048, 0.001, '(0.4472136 − 0.447) ÷ 0.4472136 × 100 = **0.048%**.'),
    ] },
  ],
  // Step 7: measure energy and angular momentum drift
  [
    { title: 'The energy of an orbit', subject: 'Physics', screens: [
      ev('A ball thrown up', 'Throw a ball up. It slows as it rises and speeds up as it falls. Speed is traded for height and back again, and nothing is lost.'),
      recall('From Project 1, step 8', 'The energy of motion is **½ m v²**, the **kinetic energy**.'),
      word('Potential energy', 'Energy stored by position is **potential energy**. Around the Sun, per kilogram, it is **−G M ÷ r**. It is negative because you would have to add energy to pull the probe free. In toy units the total per kilogram is **E = ½ v² − 1 ÷ r**.'),
      play('Watch them trade', 'Kinetic and potential swap back and forth; the total does not move.', 'n3p1_energy'),
      board('A circle at r = 5', ['v² = 0.2', 'kinetic: ½ × 0.2 = 0.1', 'potential: −1 ÷ 5 = −0.2', 'total E = 0.1 − 0.2 = −0.1']),
      turnN('A probe at r = **1** moving at **0.5**. What is its energy E?', -0.875, 0.001, '½ × 0.25 − 1 ÷ 1 = 0.125 − 1 = **−0.875**.'),
    ] },
    { title: 'Angular momentum', subject: 'Physics', screens: [
      ev('A spinning skater', 'A skater spinning with arms out pulls them in and spins much faster. Closer to the middle means faster round.'),
      word('The word', 'For a probe going round the Sun in a flat plane, **angular momentum** per kilogram is **L = x × vy − y × vx**. Gravity pulls straight at the Sun, so it can never change L. Closer in, the probe must go faster to keep L the same.'),
      board('The far end and the near end', ['at both ends the velocity is sideways, so L = r × v', 'far end: r = 1, v = 0.3, so L = 0.3', 'near end: r = 0.0471, so v = 0.3 ÷ 0.0471 = 6.37', 'that is the 21 times faster from Go further: adaptive step']),
      turnN('A circular orbit at r = **5** with speed √0.2 = 0.4472. What is L?', 2.236, 0.002, 'L = r × v = 5 × 0.4472 = **2.236**.'),
    ] },
    { title: 'Drift: the honest test of a solver', subject: 'Science', screens: [
      word('The word', 'E and L must stay fixed. Any change your solver makes to them is its **drift**. Report it as a fraction of the starting value: **(E − E₀) ÷ |E₀|**.'),
      play('Euler against RK4', 'Same step for both. Watch the two energy drift numbers.', 'solverrace'),
      board('An example', ['E₀ = −0.1', 'after 100 orbits: E = −0.098', 'drift = (−0.098 − (−0.1)) ÷ 0.1 = 0.02', '2%: the orbit has grown, and that is solver error']),
      turnN('E₀ = **−0.875** and after 100 orbits E = **−0.866**. What is the drift, in percent?', 1.03, 0.02, '(−0.866 + 0.875) ÷ 0.875 = 0.0103 = **1.03%**.'),
    ] },
    { title: 'Leapfrog over many orbits', subject: 'Maths', screens: [
      recall('From Project 3, step 4', '**Leapfrog**: a half kick (half the velocity change), a drift (move with that velocity), then another half kick using the new position. It kept the station\'s circle round where plain Euler spiralled out.'),
      play('Hundreds of orbits', 'Two solvers at the same step, named in the legend. Log scales on both axes.', 'orbitdrift'),
      word('The trade-off', 'Per step, RK4 is far more accurate. But its energy error grows slowly, orbit after orbit. Leapfrog\'s error is bigger but swings up and down without growing. For runs of thousands of orbits that is often the better deal. Project 15 explains why it works.'),
      board('One leapfrog step on a spring, a = −x', ['x = 1, v = 0, dt = 0.1', 'half kick: v = 0 + 0.05 × (−1) = −0.05', 'drift: x = 1 + 0.1 × (−0.05) = 0.995', 'half kick: v = −0.05 + 0.05 × (−0.995) = −0.09975']),
      turnN('Same spring, x = 1, v = 0, but dt = **0.2**. What is x after the drift?', 0.98, 0.0001, 'Half kick: v = 0.1 × (−1) = −0.1. Drift: x = 1 + 0.2 × (−0.1) = **0.98**.'),
    ] },
  ],
  // Step 8: verify the turn angle before building the flyby
  [
    { title: 'A flyby bends the path', subject: 'Physics', screens: [
      ev('A marble past a dip', 'Roll a marble past a dip in a stretched sheet. It curves in, swings round and rolls away in a new direction, at the same speed it came in with.'),
      word('The words', 'Seen from the planet, the probe comes in at speed **v**, passes at its **closest distance r_p**, and leaves at the same speed v. The angle between the way in and the way out is the **turn angle δ** (delta).'),
      play('Bend it', 'Make the probe slower, or pass closer. Both make the turn bigger.', 'n3p1_flyby'),
      turnR('Seen from the planet, why does the probe leave at the same speed it came in with?', 'Energy is conserved. Far from the planet the potential energy is the same on the way in and on the way out, so the kinetic energy, and so the speed, must be the same too.'),
    ] },
    { title: 'The turn-angle formula', subject: 'Maths', screens: [
      board('The formula', ['sin(δ/2) = 1 ÷ (1 + r_p × v² ÷ (G m))', 'small r_p or small v: the bottom is near 1, δ near 180°', 'large r_p or large v: the bottom is big, δ small']),
      recall('From Project 1, Go further: crosswind', 'If you know the sin of an angle, **sin⁻¹** (arcsine) gives the angle back. In Python: {{math.degrees(math.asin(x))}}.'),
      board('Case 1: v = 0.4, r_p = 0.121, m = 0.05', ['r_p × v² ÷ m = 0.121 × 0.16 ÷ 0.05 = 0.3872', 'sin(δ/2) = 1 ÷ 1.3872 = 0.7209', 'δ/2 = sin⁻¹ 0.7209 = 46.13°', 'δ = 92.3°']),
      word('Switch the Sun off', 'The formula knows only the probe and the planet. To compare your simulation with it, leave the Sun out. With the Sun in, two bodies bend the path and you are no longer testing what the formula describes.'),
      turnN('Case 3: **v = 0.6**, **r_p = 0.382**, m = 0.05. What is δ, in degrees?', 30.9, 0.1, '0.382 × 0.36 ÷ 0.05 = 2.7504. 1 ÷ 3.7504 = 0.2666. sin⁻¹ 0.2666 = 15.46°. δ = **30.9°**.'),
    ] },
  ],
  // Step 9: build the flyby and check the speed gain
  [
    { title: 'Changing reference frame', subject: 'Physics', screens: [
      recall('From Project 3, step 7', 'Velocity seen from B = your velocity − B\'s velocity. Seen from a lorry at 100 km/h, your car at 110 km/h creeps forward at 10 km/h.'),
      ev('A ball off a moving lorry', 'Throw a tennis ball at 10 m/s against the front of a lorry driving towards you at 20 m/s. It comes back much faster than you threw it.'),
      board('The lorry, frame by frame', ['lorry\'s frame: the ball arrives at 10 + 20 = 30 m/s', 'it bounces: leaves at 30 m/s, same speed, turned round', 'your frame: add the lorry\'s 20 m/s back on', 'the ball leaves at 30 + 20 = 50 m/s', 'gain: 50 − 10 = 40 m/s, twice the lorry\'s speed']),
      word('The words', 'A **reference frame** is the point of view you measure from. To go from the planet\'s frame to the Sun\'s, **add the planet\'s velocity**. To go back, subtract it.'),
      turnN('Same throw at 10 m/s, but the lorry comes at **15 m/s**. How fast does the ball come back, in m/s?', 40, 0, 'Lorry\'s frame: 25 in, 25 out. Your frame: 25 + 15 = **40 m/s**.'),
    ] },
    { title: 'The slingshot', subject: 'Physics', screens: [
      word('A gravity assist', 'A planet is like that lorry, and its gravity is a soft bounce. In the planet\'s frame the speed does not change; only the direction turns. Add the planet\'s velocity back and the speed in the Sun\'s frame has changed. That is a **gravity assist**.'),
      play('Both frames at once', 'Turn the probe more and watch the Sun-frame speed.', 'n3p1_frames'),
      board('The limit', ['best case: head-on, turned right round, like the ball', 'gain = 2 × planet speed', 'never more: that is the check in your test', 'Jupiter at r = 5.203: speed 0.438, limit 0.877']),
      turnN('Saturn is at r = **9.537**. What is the largest speed gain its flyby can give, in toy units? (Planet speed = 1 ÷ √r.)', 0.648, 0.002, '1 ÷ √9.537 = 0.3238. Twice that is **0.648**.'),
    ] },
    { title: 'A planet on rails', subject: 'Programming', screens: [
      ev('A train set', 'A toy train runs round its track whatever you do. Put a toy car in its way and the car gets pushed; the train carries on.'),
      word('On rails', 'The planet\'s position is not solved. It comes from a formula of time: the circle from step 1. Only the probe is solved by the ODE. The probe\'s pull on a real planet is far too small to change anything you could measure.'),
      code('A rule that reads the clock', 'A generic example: a boat pushed by a tide that turns with time. The rule uses t, so f can know where anything on rails is right now.', 'def f(t, s):\n    tide = 0.3 * np.cos(t)          # depends on the time only\n    return np.array([s[1] + tide, 0.0])'),
      turnR('Your speed gain comes out at **3 times** the planet speed. What is wrong?', 'The planet is not staying on rails: something in your code lets the probe move or speed up the planet, which invents energy. The gain can never be more than twice the planet speed.'),
    ] },
  ],
  // Step 10: search for a launch that reaches the target
  [
    { title: 'Aiming by trial: shooting', subject: 'Maths', screens: [
      ev('Paper into a bin', 'You throw: it lands short. Next time a bit harder: too far. Somewhere between those two is the throw that goes in.'),
      word('The word', 'The **shooting method**: guess the starting conditions, run the whole simulation, see how far you missed, adjust, run again. The simulation becomes a function from launch to miss.'),
      play('Try to hit it', 'Change the launch speed and tilt. The target is half way round the Sun.', 'n3p1_shoot'),
      recall('From Project 3, step 2', '**Bisection**: if one guess falls short and another overshoots, the answer lies between them. Try the middle, and keep the half that still has one of each.'),
      turnN('Launch speed **1.2** falls short of distance 5.2; **1.4** goes past it. What speed does bisection try next?', 1.3, 0, '(1.2 + 1.4) ÷ 2 = **1.3**.'),
    ] },
    { title: 'A map of every launch', subject: 'Science', screens: [
      recall('From Project 2, Go further: power budget', 'A **grid search** tries every combination on a grid and keeps the best.'),
      play('The map', 'Every square is one launch. The purple ones hit the target.', 'n3p1_window'),
      word('The word', 'The purple band is a **launch window**: the narrow set of launches that work. Miss it by a little and you miss the target by a lot. Real missions also have windows in time, because the planets must be in the right places.'),
      turnR('Why is the band narrow and curved, not a big blob?', 'Speed and tilt trade off: a little more tilt needs a little more speed to arrive at the same place. Only a thin line of pairs arrives at the target, and the tolerance gives that line a small width.'),
    ] },
    { title: 'The cheapest launch, worked out exactly', subject: 'Physics', screens: [
      word('Least fuel', 'Fuel buys speed, so the cheapest launch is the slowest one that still arrives. Your search should find it. Physics can tell you the answer first, using the two things that never change, energy and angular momentum, from Go further: energy drift.'),
      board('Launch at r = 1, arrive at r = 5.2', ['moving sideways at both ends, so L = r × v gives v₂ = v₁ ÷ 5.2', 'energy: ½v₁² − 1 = ½v₂² − 1 ÷ 5.2', 'put the first into the second and solve for v₁²:', 'v₁² = 2 × (1 − 1/5.2) ÷ (1 − 1/5.2²) = 1.6774', 'v₁ = 1.2952']),
      turnN('Earth itself moves at speed 1. At least how much extra speed must the rocket give the probe?', 0.295, 0.002, '1.2952 − 1 = **0.295**: about 30% more than Earth\'s own speed.'),
    ] },
  ],
  // Step 11: fly the whole mission
  [
    { title: 'Where will the planet be?', subject: 'Maths', screens: [
      ev('Passing to a runner', 'A footballer passes to where her teammate will be, not to where she is now. The ball takes time to get there, and so does the probe.'),
      board('A planet\'s angle', ['one lap is 360° in r^1.5 years', 'Jupiter: 11.87 years a lap', 'in 2 years: 360 × 2 ÷ 11.87 = 60.7°', 'angle(t) = starting angle + 360° × t ÷ r^1.5']),
      play('Slide the years', 'All four start lined up. Watch them spread out.', 'n3p1_phases', { t: 2 }),
      turnN('Saturn takes **29.45** years a lap. How many degrees does it move in **3** years?', 36.7, 0.1, '360 × 3 ÷ 29.45 = **36.7°**.'),
    ] },
    { title: 'How often they line up', subject: 'Maths', screens: [
      ev('Two runners on a track', 'A fast runner laps a slow one again and again. The time between overtakes depends on the difference between their speeds, not on either speed alone.'),
      board('Jupiter and Saturn', ['Jupiter gains 360° ÷ 11.87 − 360° ÷ 29.45 per year', 'so it gains a whole lap every 1 ÷ (1/11.87 − 1/29.45) years', '= 19.9 years', 'Uranus and Neptune: every 171.5 years']),
      word('Why Voyager was rare', 'A chain of four flybys needs all four planets in the right places at once. Uranus and Neptune alone line up only every 171 years. In the late 1970s all four were placed for it, and Voyager 2 launched in 1977.'),
      turnN('Earth takes 1 year a lap and Jupiter **11.87**. How often does Earth lap Jupiter, in years?', 1.092, 0.003, '1 ÷ (1 − 1/11.87) = 1 ÷ 0.9158 = **1.092 years**.'),
    ] },
    { title: 'How tight is the window?', subject: 'Science', screens: [
      recall('From step 6', 'Aimed 0.05 outside Jupiter, your flyby gained 0.580; aimed 0.2 outside, only 0.349. Where the probe meets the planet decides everything. Now there is a new dial: the launch **date**, which sets where every planet is when the probe gets there.'),
      board('A three-month slip', ['Jupiter moves 360° × 0.25 ÷ 11.87 = 7.6° in 3 months', 'in radians: 0.132', 'at r = 5.2 that is an arc of 5.2 × 0.132 = 0.69', 'a flyby passes within about 0.1 to 0.4', 'so a three-month slip misses Jupiter completely']),
      word('What to report', 'For the best launch: the launch speed, the speed gained at each flyby, the total, and the travel time. Then shift the planets by a few months and run the same launch again. It should fail. That failure is a result.'),
      turnN('How far along its circle does Jupiter (r = **5.2**) move in **one month**, in toy distance units? (Arc = angle in radians × r.)', 0.23, 0.005, '360° ÷ 11.87 ÷ 12 = 2.53° = 0.0441 radians. × 5.2 = **0.23**.'),
    ] },
  ],
  // Step 12: build the 3D viewer
  [
    { title: 'A trail that fades', subject: 'Programming', screens: [
      ev('A sparkler', 'Wave a sparkler in the dark and you see a glowing line behind it, brightest at the tip and fading further back.'),
      play('Keep the last N', 'Change N and watch the tail.', 'n3p1_trail'),
      code('A list that keeps its length', 'A generic example: keep only the last 5 readings.', 'readings = []\nfor value in range(12):\n    readings.append(value)\n    if len(readings) > 5:\n        readings.pop(0)        # drop the oldest\nprint(readings)   # [7, 8, 9, 10, 11]'),
      word('Fading', 'Give point number i of N a transparency of **(i + 1) ÷ N**: the newest is solid, the oldest almost invisible. Ursina colours take a fourth number for transparency, after red, green and blue.'),
      turnN('At 60 frames a second you keep one point per frame for the last **3 seconds**. How many points is that?', 180, 0, '60 × 3 = **180** points.'),
    ] },
    { title: 'Keys that relaunch', subject: 'Programming', screens: [
      recall('From Project 1, step 3', 'Ursina runs your {{update()}} function before every frame.'),
      word('input(key)', 'Ursina also runs a function called {{input(key)}} once each time a key is pressed, with the key\'s name as text, such as {{\'left arrow\'}}. Use it for one-off actions: change the launch angle a little, then start the flight again.'),
      code('In code', 'A generic example: a lamp that gets brighter or dimmer with the arrow keys.', "def input(key):\n    if key == 'up arrow':\n        lamp.level += 1\n    elif key == 'down arrow':\n        lamp.level -= 1"),
      word('Relaunching', 'Starting again means putting every changing number back to its first value: the probe\'s state, the time and the trail. Keep that in one function, {{relaunch()}}, so nothing is forgotten.'),
      turnN('Each press turns the launch angle by **2°**. Starting at 0°, you press the same arrow **15** times. What is the angle, in degrees?', 30, 0, '15 × 2 = **30°**.'),
    ] },
    { title: 'Two speedometers', subject: 'Physics', screens: [
      recall('From step 6', 'Speed in the planet\'s frame = the length of (probe velocity − planet velocity).'),
      board('Both on screen', ['probe velocity (0.9, 0.3), planet velocity (0.4, 0)', 'Sun frame: √(0.81 + 0.09) = 0.949', 'planet frame: (0.5, 0.3), √(0.25 + 0.09) = 0.583', 'during the flyby the first jumps, the second stays put']),
      turnN('Probe velocity **(0.6, 0.8)**, planet velocity **(0.4, 0)**. What is the speed in the planet\'s frame?', 0.825, 0.002, '(0.6 − 0.4, 0.8) = (0.2, 0.8). √(0.04 + 0.64) = **0.825**.'),
    ] },
  ],
  // Step 13: write it up
  [
    { title: 'The central table', subject: 'Science', screens: [
      recall('From Project 1, step 10', 'A report has six parts: question, model and assumptions, verification, validation, results with uncertainty, and limits.'),
      board('Your verification table', ['method     order wanted   slope measured', 'Euler      1              1.02', 'midpoint   2              2.03', 'RK4        4              4.03', 'then: energy and L drift after 100 orbits for each solver']),
      word('Toy units back to real ones', 'One toy distance unit is 1 AU, 149.6 million km. One toy speed unit is Earth\'s orbital speed, **29.78 km/s**. One toy time unit is a year ÷ 2π, **58.1 days**. Give the reader real numbers as well.'),
      turnN('Your flybys gain **0.3** toy speed units. How much is that in km/s?', 8.93, 0.02, '0.3 × 29.78 = **8.93 km/s**.'),
    ] },
    { title: 'Limits, and a solver others can use', subject: 'Science', screens: [
      word('Say what you left out', 'Every model leaves things out. Yours: planets **on rails**, on perfect circles, in one flat plane; **toy units**; no relativity; each flyby judged with one planet at a time. Saying so is part of the result, not a weakness.'),
      word('Document the solver', 'This solver comes back in later projects. At the top of each function write a **docstring**: a short note in triple quotes saying what goes in, what comes out, and the units.'),
      code('A docstring', 'A generic example.', 'def area(r):\n    """Area of a circle of radius r in metres. Returns square metres."""\n    return 3.14159 * r * r'),
      turnR('A reader asks whether your mission would really reach Neptune. What should your Limits section tell them?', 'That the planets were on rails, on flat circular orbits, in toy units. The result shows the method and how narrow the window is, not a real trajectory. A real one needs real orbits, real dates and every planet pulling at once.'),
    ] },
  ],
];
