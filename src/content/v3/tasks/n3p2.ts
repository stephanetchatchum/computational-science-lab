/**
 * Build tasks for project n3p2 (Landing on a Comet): TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Numbers are checked in tests/tasks_n3p2.test.ts; the simulation numbers come from a
 * Python reference run of exactly the code in these cards (numpy 2.5, cloud make_elements(5000, seed=1)).
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const GIT = (n: number, msg: string): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'Git Bash, in the project folder.',
  pattern: `git add src/ tests/\ngit commit -m "Step ${n}: ${msg}"\ngit push`,
  check: '{{git status}} afterwards says **nothing to commit**. Do not add **.venv**, **__pycache__** or **.pytest_cache**.',
});

export const TASKS: BuildTask[][] = [
  // Step 1: put the comet on screen
  [
    {
      task: 'Make the project files from the guide\'s list: **src** with an empty {{__init__.py}}, {{body.py}}, {{lander.py}}, {{shoot.py}}, {{sensitivity.py}}, {{viewer.py}} and {{main.py}}, and **tests/test_comet.py**.',
      where: 'A new project folder with its own **.venv** (pip install numpy scipy pytest matplotlib ursina), like Projects 1 to 8.',
      pattern: 'mkdir src tests\ntouch src/__init__.py src/body.py src/lander.py src/shoot.py src/sensitivity.py src/viewer.py src/main.py tests/test_comet.py',
      patternNote: 'Pure setup, copy it.',
      check: '{{ls src}} lists the seven files.',
    },
    {
      task: 'At the top of **body.py**, put the comet\'s numbers as named constants, including the two lobes (a centre and a radius each).',
      where: '**src/body.py**, under {{import numpy as np}}.',
      pattern: 'G = 6.674e-11\nM = 9.982e12          # kg, 67P\nR_MEAN = 1650.0       # m\nPERIOD_H = 12.4       # hours for one turn\nLOBES = [(np.array([-500.0, 0.0, 0.0]), 1500.0),   # big lobe\n         (np.array([1700.0, 0.0, 0.0]), 1000.0)]   # small lobe',
      patternNote: 'Setup, copy it: these are the same two lobes as the lesson pictures. Units are metres, and y is up (as in Ursina).',
      check: 'Nothing to run yet.',
    },
    {
      task: 'Write {{make_elements(tries=5000, seed=1)}}: throw random points into a box round the comet and keep the ones inside either lobe. Then make the cloud once, as {{ELEMENTS}}.',
      where: '**src/body.py**, under the constants. {{ELEMENTS = make_elements()}} goes under the function, outside it.',
      pattern: 'rng = np.random.default_rng(0)\npts = rng.uniform([-1, -1], [1, 1], size=(1000, 2))   # a box from (−1, −1) to (1, 1)\ninside = np.linalg.norm(pts, axis=1) <= 1.0\nkept = pts[inside]',
      patternNote: 'Your box runs from (−2000, −1500, −1500) to (2700, 1500, 1500), with 3 columns. Keep a point if it is inside lobe 1 **or** lobe 2: {{|}} joins the two True/False arrays.',
      check: '{{python -c "from src.body import ELEMENTS, M; print(len(ELEMENTS), M / len(ELEMENTS))"}} prints **2171** and about **4.598e9** kg per element.',
      hints: [
        'Inside a lobe means the distance from its centre is at most its radius: {{np.linalg.norm(pts - c, axis=1) <= r}}.',
        '{{(c1, r1), (c2, r2) = LOBES}} unpacks the two lobes into four names.',
        '{{pts = rng.uniform([-2000, -1500, -1500], [2700, 1500, 1500], size=(tries, 3))}}, then {{inside = (np.linalg.norm(pts - c1, axis=1) <= r1) | (np.linalg.norm(pts - c2, axis=1) <= r2)}} and {{return pts[inside]}}.',
      ],
      mistakes: [
        ['**A different count than 2171**', 'Another seed, box or order of arguments gives a different cloud. That is not wrong, but every number in the later cards was made with this one: copy the box and {{default_rng(seed)}} exactly.'],
        ['**ValueError: operands could not be broadcast together**', 'You used {{and}} or {{or}} on arrays. Use {{|}}, with brackets round each side.'],
      ],
    },
    {
      task: 'Write {{height_above(p)}}: how far the point p is above the surface. Negative means inside the comet.',
      where: '**src/body.py**, under {{ELEMENTS}}.',
      pattern: 'def nearest_gap(p, circles):\n    return min(np.linalg.norm(p - c) - r for c, r in circles)',
      patternNote: 'The lesson\'s rule: distance to each centre minus that radius, and take the smaller. Yours loops over {{LOBES}}.',
      check: '{{height_above(np.array([-500, 1600, 0]))}} is **100.0** (100 m above the top of the big lobe); {{height_above(np.array([1700, 0, 0]))}} is **−1000.0** (the small lobe\'s centre).',
      hints: ['{{return min(np.linalg.norm(p - c) - r for c, r in LOBES)}}'],
    },
    {
      task: 'Put the target landing region in **body.py**: a point on top of the big lobe and a radius.',
      where: '**src/body.py**, with the other constants.',
      pattern: 'TARGET = np.array([-500.0, 1500.0, 0.0])   # top of the big lobe\nTARGET_RADIUS = 50.0                       # m',
      patternNote: 'Setup, copy it. The top of the big lobe is where its "down" is nearest to straight down; step 6 shows why that matters.',
      check: '{{height_above(TARGET)}} is **0.0**: the target is on the surface.',
    },
    {
      task: 'In **viewer.py**, write {{build_scene()}}: one parent {{Entity}} for the comet, a small sphere for every element as its child, and an orange sphere at the target, also a child.',
      where: '**src/viewer.py** (new). Import {{ELEMENTS}}, {{TARGET}} and {{TARGET_RADIUS}} from {{src.body}}.',
      pattern: "def build_scene():\n    tree = Entity()\n    for p in LEAVES:\n        Entity(parent=tree, model='sphere', color=color.green, scale=0.3, position=tuple(p))\n    return {'tree': tree}",
      patternNote: 'Your parent is {{comet}}, the spheres are grey with {{scale=150}}, and the target sphere has {{scale=2 * TARGET_RADIUS}} and {{color=color.orange}}. Return both in the dictionary.',
      check: 'Nothing to see until main.py exists.',
      hints: ['{{position=tuple(p)}} turns a NumPy row into the (x, y, z) Ursina wants.', "{{target = Entity(parent=comet, model='sphere', color=color.orange, scale=2 * TARGET_RADIUS, position=tuple(TARGET))}}"],
      mistakes: [['**The target does not turn with the comet**', 'You forgot {{parent=comet}} on the target.']],
    },
    {
      task: 'In **main.py**, open the window, build the scene, and spin the comet at its real period, 1,000 times faster.',
      where: '**src/main.py**: Ursina first, {{app.run()}} last, {{update()}} in between.',
      pattern: "from ursina import *\nfrom src.viewer import build_scene\n\napp = Ursina()\nscene = build_scene()\nec = EditorCamera()\nec.target_z = -9000\ncamera.clip_plane_far = 100000\nSPEED_UP = 1000\n\ndef update():\n    fan.rotation_y += 90 * time.dt\n\napp.run()",
      patternNote: 'The fan line is the lesson\'s generic example. Your comet turns {{360 / (PERIOD_H * 3600)}} degrees per second, times {{SPEED_UP}}.',
      check: '{{python -m src.main}}: a lumpy two-lobed grey comet turning about **8.06°** per screen second (one turn in 44.6 s), with the orange target riding round on the big lobe.',
      hints: ["{{scene['comet'].rotation_y += 360 / (PERIOD_H * 3600) * SPEED_UP * time.dt}}, with {{PERIOD_H}} imported from {{src.body}}."],
      mistakes: [['**It does not seem to turn**', 'Without {{SPEED_UP}} it turns 0.008° per second: real time. That is correct, just too slow to see.'], ['**ModuleNotFoundError: No module named \'src\'**', 'Run {{python -m src.main}} from the project folder.']],
    },
    GIT(1, 'two-lobe comet of mass elements, spinning'),
  ],
  // Step 2: work out how weak the gravity actually is
  [
    {
      task: 'On paper: surface gravity GM ÷ R², escape speed √(2GM ÷ R) in m/s and km/h, and the weight of a 100 kg lander, with M = 9.982e12 kg and R = 1650 m.',
      check: 'g = **2.447e-4 m/s²** (40,000 times weaker than Earth). Escape speed **0.899 m/s** = **3.24 km/h**. Weight **0.0245 N**, what **2.5 g** weighs on Earth.',
      mistakes: [['**g comes out as 0.04 or so**', 'You used R instead of R². 666.2 ÷ 1,650 = 0.404 is GM ÷ R, which belongs in the escape speed.']],
    },
    {
      task: 'Paste the guide\'s three tests into **tests/test_comet.py** and run them before writing anything.',
      where: '**tests/test_comet.py**.',
      pattern: 'python -m pytest -q tests/test_comet.py',
      patternNote: 'Setup: copy the guide\'s code as it is, and use this exact command.',
      check: 'Red: **ImportError: cannot import name \'surface_gravity\' from \'src.body\'**, and **1 error** (no test runs at all). **body.py** already exists from step 1, so Python finds the module and only the name is missing.',
      mistakes: [['**ModuleNotFoundError: No module named \'src\'**', 'You typed plain {{pytest}}, or ran it from the wrong folder. Use {{python -m pytest}} from the project folder.']],
    },
    {
      task: 'Write {{surface_gravity(M, R)}} and {{escape_speed(M, R)}} in **body.py**.',
      where: '**src/body.py**, under {{height_above}}.',
      pattern: 'def kinetic_energy(m, v):\n    return 0.5 * m * v**2',
      patternNote: 'One formula each, using the {{G}} at the top of the file.',
      check: '{{python -c "from src.body import *; print(surface_gravity(M, 1650), escape_speed(M, 1650))"}} prints **0.0002447...** and **0.8986...**: your paper numbers.',
      hints: ['{{return G * M / R**2}}', '{{return np.sqrt(2 * G * M / R)}}'],
    },
    {
      task: 'Run the tests again.',
      pattern: 'python -m pytest -q tests/test_comet.py',
      check: 'Still **1 error**, but now **cannot import name \'gravity_at\'**. That is expected: the test file imports {{gravity_at}}, which you write in step 3, and one missing name stops the whole file. Your two functions are already checked by hand above.',
      mistakes: [['**You think your two functions are wrong**', 'Read the name in the error: it is {{gravity_at}}, not yours. Nothing in this file can pass until step 3.']],
    },
    GIT(2, 'surface gravity, escape speed and the tests'),
  ],
  // Step 3: make gravity come from a shape, not a point
  [
    {
      task: 'Write {{gravity_at(position, elements, total_mass)}} in **body.py**: the summed pull of every element, in one NumPy line per stage.',
      where: '**src/body.py**, under {{escape_speed}}.',
      pattern: 'arrows = np.array([[1, 0, 0], [0, 2, 0], [0, 0, 3]])\nw = np.array([2.0, 1.0, 1.0])\ntotal = (arrows * w[:, None]).sum(axis=0)   # [2. 2. 3.]',
      patternNote: 'The lesson\'s shapes: {{d = elements - position}} (N, 3), {{r}} its row lengths (N,), {{k = G m ÷ r³}} with {{m = total_mass / len(elements)}}, then the weighted sum.',
      check: '{{np.linalg.norm(gravity_at(np.array([-500, 1501, 0]), ELEMENTS, M))}} is about **2.48e-4**, 1 m above the top of the big lobe: close to the paper 2.447e-4.',
      hints: ['{{d = elements - position}} points from the lander to each element, so the pull already points the right way: no minus sign.', '{{r = np.linalg.norm(d, axis=1)}}, {{k = G * (total_mass / len(elements)) / r**3}}, {{return (d * k[:, None]).sum(axis=0)}}'],
      mistakes: [
        ['**The pull points away from the comet**', 'You wrote {{position - elements}}. The arrow goes from the lander **to** the element.'],
        ['**About 2171 times too strong**', 'You gave every element the whole mass. Each one has {{total_mass / len(elements)}}.'],
        ['**ValueError: operands could not be broadcast**', 'You multiplied (N, 3) by (N,). Use {{k[:, None]}}.'],
      ],
    },
    {
      task: 'Run the tests.',
      pattern: 'python -m pytest -q tests/test_comet.py',
      check: '**3 passed**. The ten-radii test is close: the guide\'s round cloud is **0.97%** off a point, just under its 1% limit.',
      mistakes: [['**test_shape_gravity_reduces_to_a_point_far_away fails by a factor of 400 or so**', 'Each element must get total_mass ÷ N; the test passes M and 400 points.']],
    },
    {
      task: 'Check your own comet at ten radii, along the long axis and sideways.',
      where: 'A {{if __name__ == \'__main__\':}} block at the bottom of **body.py**; run {{python -m src.body}}.',
      pattern: "com = ELEMENTS.mean(axis=0)\nfor d in [np.array([1, 0, 0]), np.array([0, 1, 0])]:\n    p = com + 16500 * d\n    a = np.linalg.norm(gravity_at(p, ELEMENTS, M))\n    print(a, (a - G * M / 16500**2) / (G * M / 16500**2))",
      patternNote: 'Setup, copy it. 16,500 m is ten radii; the second number is the fractional difference from a point.',
      check: 'Along the long axis about **+1.07%**, sideways about **−0.48%**: the lesson\'s "about 1% along, under half a percent sideways". The centre of mass is about **(−10, −3, 29)**, close to the origin.',
    },
    {
      task: 'Draw the field as arrows in the z = 0 slice, only where the point is outside the comet.',
      where: 'The same {{__main__}} block in **body.py**. Import {{matplotlib.pyplot as plt}} inside the block.',
      pattern: 'X, Y = np.meshgrid(np.linspace(-2, 2, 9), np.linspace(-2, 2, 9))\nplt.quiver(X, Y, -X, -Y)\nplt.gca().set_aspect(\'equal\'); plt.show()',
      patternNote: 'Your grid runs over x from −2500 to 3200 and y from −2200 to 2200 (about 30 × 25 points). For each point with {{height_above(p) > 0}}, store gravity_at\'s x and y parts; inside points get 0 and 0.',
      check: 'Arrows round the two lobes, all pointing in. Above the neck they lean towards the small lobe: at (884, 800, 0) the pull is **12.2°** away from the centre of mass; 500 m above the big lobe\'s top it is about **9.3°**.',
      hints: ['Loop over the grid with two {{for}} loops and fill two arrays U and V of the same shape as X.', '{{a = gravity_at(np.array([X[i, j], Y[i, j], 0.0]), ELEMENTS, M)}}, then {{U[i, j], V[i, j] = a[0], a[1]}} when the height is positive.'],
      mistakes: [['**A few enormous arrows swamp the plot**', 'Those are points inside the comet, right next to an element. Skip any point whose height is not positive.']],
    },
    GIT(3, 'gravity from the mass elements'),
  ],
  // Step 4: drop something and wait
  [
    {
      task: 'Bring your Project 8 RK4 step and step-doubling adaptive step into **lander.py**, as two functions that each do **one** step.',
      where: '**src/lander.py** (new): {{rk4_step(f, t, y, dt)}} and {{adaptive_step(f, t, y, dt, tol)}}. Keep them free of anything about comets.',
      pattern: 'def adaptive_step(f, t, y, dt, tol):\n    while True:\n        big = rk4_step(f, t, y, dt)\n        half = rk4_step(f, t, y, dt / 2)\n        small = rk4_step(f, t + dt / 2, half, dt / 2)\n        err = np.max(np.abs(small - big)) / 15\n        factor = min(2.0, max(0.2, 0.9 * (tol / (err + 1e-30)) ** 0.2))\n        if err <= tol:\n            return small, dt, dt * factor     # new state, step used, next step\n        dt = dt * factor',
      patternNote: 'This is the Project 8 step-doubling rule, cut down to one step, so the lander loop can look at the ground after every step. {{rk4_step}} is the inside of your Project 8 {{rk4}} loop.',
      check: 'On y\' = −y: {{rk4_step(lambda t, y: -y, 0.0, np.array([1.0]), 0.1)}} gives **[0.9048375]**, against e^−0.1 = 0.90483742.',
    },
    {
      task: 'Write {{rates(t, s)}}: the six rates for the state s = (x, y, z, vx, vy, vz).',
      where: '**src/lander.py**, with {{from src.body import ELEMENTS, M, LOBES, gravity_at, height_above}} at the top.',
      pattern: 'def f(t, y):\n    x, v = y\n    return np.array([v, -4.0 * x])',
      patternNote: 'Position changes at the velocity, {{s[3:]}}; velocity changes at {{gravity_at(s[:3], ELEMENTS, M)}}. Join them with {{np.concatenate}}.',
      check: '{{rates(0, np.array([-500, 1501, 0, 0, 0, 0.0]))}} starts **0, 0, 0** and ends with a y part of about **−2.47e-4**.',
      hints: ['{{return np.concatenate([s[3:], gravity_at(s[:3], ELEMENTS, M)])}}'],
      mistakes: [['**The y part is −9.81**', 'Earth gravity crept in. The only acceleration here is {{gravity_at}}.']],
    },
    {
      task: 'Write {{fly(state, t_max=20000.0, log=None)}}: step with {{adaptive_step}} until the height turns negative, then find the touchdown by the straight-line rule. Return {{(t, s, top)}}: the time, the state at touchdown, and the highest height reached.',
      where: '**src/lander.py**. Add {{TOL = 1e-6}} and {{DT_MAX = 60.0}} at the top.',
      pattern: 'h0 = height_above(s[:3])\n# after a step to `new`, of length `used`:\nh1 = height_above(new[:3])\nif h1 < 0:\n    frac = h0 / (h0 - h1)          # the lesson\'s 0.75 of the step\n    s = s + frac * (new - s)\n    t = t + frac * used',
      patternNote: 'Before every step, cap it: {{dt = min(dt, DT_MAX, 1.0 + h0)}}. With speeds under 1 m/s, a step of (1 + height) seconds can never jump through the ground. If the loop reaches t_max, return {{(None, s, top)}}. Start with {{t, dt = 0.0, 1.0}} and {{top = h0}}; after each step without touchdown, keep {{top = max(top, h1)}} and, if there is a log, append {{(t, *s[:3])}}.',
      check: 'The next task runs it.',
      hints: [
        'The loop: cap dt, {{new, used, dt = adaptive_step(rates, t, s, dt, TOL)}}, work out h1, touchdown check, otherwise {{s, t, h0 = new, t + used, h1}}.',
        'Return {{t, s, top}} inside the touchdown branch, and {{None, s, top}} after the loop.',
      ],
      mistakes: [['**It never returns**', 'You forgot to move t on ({{t + used}}), or the while has no {{t < t_max}}.'], ['**The lander tunnels into the comet**', 'Your step cap is missing: without it the steps grow to 60 s and the last one ends deep inside.']],
    },
    {
      task: 'Drop the lander from 1 m and from 10 m above the top of the big lobe, and compare with the lesson.',
      where: '**src/main.py**, near the top, before the Ursina window: two {{fly}} calls and prints.',
      pattern: 't, s, top = fly([-500, 1500 + h, 0, 0, 0, 0])\nprint(h, t, np.linalg.norm(s[3:]))',
      patternNote: 'Do it for h = 1 and h = 10. The lesson\'s hand numbers (constant g = 2.447e-4) are 90.4 s at 0.0221 m/s, and 286 s.',
      check: '1 m: about **89.9 s** at **0.0223 m/s**. 10 m: about **286.5 s** at **0.0702 m/s**. Within 1% of the hand numbers: the local pull on top of the big lobe is a little stronger than GM ÷ R².',
      mistakes: [['**It lands in a fraction of a second**', 'Earth gravity has crept in. Print {{rates(0, s)}}: the acceleration must be about 2.4e-4.'], ['**About 0.6 s off**', 'The step cap is missing, so the last step is long and the straight-line rule is less exact.']],
    },
    {
      task: 'Watch the 10 m drop: record it with a log and replay it in the viewer, sped up.',
      where: '**src/main.py**: compute the flight once before {{app.run()}}; replay inside {{update()}}. Add a small orange {{lander}} Entity that is **not** a child of the comet.',
      pattern: "path = []\nfly([-500, 1510, 0, 0, 0, 0], log=path)\nball.clock = 0.0\n\ndef update():\n    ball.clock += time.dt * SPEED_UP\n    row = next((r for r in path if r[0] >= ball.clock), path[-1])\n    ball.position = row[1:]",
      patternNote: 'Use {{SPEED_UP = 20}} for a drop (286 s becomes 14 s), and stop the comet\'s spin while you watch it: the flight is computed with the comet held still.',
      check: '{{python -m src.main}}: the lander creeps down onto the top of the big lobe in about 14 s on screen.',
      mistakes: [['**The lander drifts off the comet**', 'The comet is spinning on screen but the flight was computed without spin. Leave the spin off during replays (a limit for the README).']],
    },
    GIT(4, 'adaptive flight and touchdown detection'),
  ],
  // Step 5: make it bounce, the way Philae did
  [
    {
      task: 'Write {{normal_at(p)}} (the outward arrow of length 1 from the nearest lobe) and {{bounce(v, n, e)}} (flip the part along n and multiply it by e).',
      where: '**src/lander.py**, under {{fly}}.',
      pattern: 'v = np.array([0.3, -0.4]); n = np.array([0.0, 1.0]); e = 0.5\nvn = np.dot(v, n)                 # -0.4\nafter = v - vn * n - e * vn * n   # [0.3, 0.2]',
      patternNote: 'That is the lesson\'s worked example. For the normal, pick the lobe with the smaller {{|p − c| − r}} and use {{(p − c) ÷ |p − c|}}.',
      check: '{{bounce(np.array([0.2, -0.6, 0.0]), np.array([0, 1.0, 0]), 0.5)}} is **[0.2, 0.3, 0.0]**, speed **0.361 m/s**.',
      hints: ['{{c, r = min(LOBES, key=lambda L: np.linalg.norm(p - L[0]) - L[1])}}, then {{return (p - c) / np.linalg.norm(p - c)}}.', '{{vn = np.dot(v, n)}} and {{return v - vn * n - e * vn * n}}'],
      mistakes: [['**The lander shoots off faster than it came**', 'A sign: {{v - vn * n + e * vn * n}} keeps it going into the ground and then some. The after-part must be **minus** e × vn × n.']],
    },
    {
      task: 'Write {{fly_bounces(state, e=E, t_max=20000.0, log=None)}}: fly, bounce at every touchdown, and stop when it settles. Return the list of touchdowns {{(t, position, speed, top)}} and the final state.',
      where: '**src/lander.py**. Add {{E = 0.5}} and {{STOP_SPEED = 0.001}} to the constants.',
      pattern: "while t < t_max:\n    dt_hit, s, top = fly(s, t_max - t, log)\n    if dt_hit is None:\n        break\n    t += dt_hit\n    ...",
      patternNote: 'After each touchdown: store {{(t, p.copy(), speed, top)}}, bounce v, and if the part along n is now under {{STOP_SPEED}}, set the velocity to zero and stop: it has settled. Otherwise carry on from the same point with the new velocity.',
      check: 'The next task checks it.',
      hints: ['{{n = normal_at(p)}}, {{v = bounce(v, n, e)}}, {{if np.dot(v, n) < STOP_SPEED:}} then {{s = np.concatenate([p, [0.0, 0.0, 0.0]])}} and {{break}}.'],
      mistakes: [['**It runs for ever, landing again and again at the same time**', 'You stop on the **whole** speed. Each bounce keeps the speed along the ground, so the speed never drops under 1 mm/s while the hops shrink to nothing. Stop on the part along n.']],
    },
    {
      task: 'Verify against e²: drop from 1 m with e = 0.5, then with e = 0.6, and read the {{top}} of each hop.',
      where: 'The prints in **main.py**, or a {{__main__}} block in **lander.py** ({{python -m src.lander}}).',
      check: 'e = 0.5: hop tops **0.2498 m** then **0.0624 m** (e² = 0.25, e⁴ = 0.0625), settling after 5 touchdowns at about **258 s**. e = 0.6: **0.3597 m** (0.36).',
      mistakes: [['**The first "hop" shows 1.0**', 'That is the drop itself: touchdown 1\'s top is the release height. The bounces are touchdowns 2 onwards.']],
    },
    {
      task: 'Be Philae: start 1 cm above the top of the big lobe, arriving at 0.5 m/s, tilted 45° towards the small lobe, with e = 0.5.',
      where: 'Same place. Velocity {{(0.5 sin 45°, −0.5 cos 45°, 0)}}; use {{t_max=40000}}.',
      check: 'It leaves at 0.25 m/s along the normal plus all its sideways speed, rises **109 m**, is in the air **2,604 s (43 min)**, and comes down **884 m** away at (344, 1240, 6), still on the big lobe. After **12** touchdowns it settles in the neck between the lobes, near (883, 548, 196). Straight down instead (0°): up **142 m**, back after **2,356 s**, near where it started.',
      mistakes: [['**It flies for ever**', 'Check the speed: above 0.9 m/s it escapes. Arrive at 0.5, not 5.']],
    },
    {
      task: 'Replay the Philae run in the viewer: pass {{log=path}} to {{fly_bounces}} and replay {{path}} as in step 4.',
      where: '**src/main.py**, replacing the drop replay. {{SPEED_UP = 1000}} again (6,000 s becomes 6 s).',
      check: '{{python -m src.main}}: the lander touches, rises slowly for a long time, comes down far away, and hops into the neck.',
    },
    GIT(5, 'restitution and the Philae bounce'),
  ],
  // Step 6: solve the mission backwards
  [
    {
      task: 'In **shoot.py**, set up the mission: release from rest-ish above the target, falling at 0.05 m/s, with a sideways push in mm/s.',
      where: '**src/shoot.py** (new). Import {{fly}} and {{fly_bounces}} from {{src.lander}}, {{TARGET}} and {{TARGET_RADIUS}} from {{src.body}}.',
      pattern: 'SPEED_LIMIT = 0.3   # m/s at first touchdown\nRELEASE_X = -500.0\nFALL = 0.05         # m/s downwards at release\n\ndef release_state(height, push_mm):\n    return [RELEASE_X, height, 0.0, push_mm / 1000, -FALL, 0.0]',
      patternNote: 'Setup, copy it. {{height}} is the release y (the surface below is at 1500). The push is in **millimetres per second**, turned into m/s only here.',
      check: '{{release_state(1600, 20)}} is **[-500.0, 1600, 0.0, 0.02, -0.05, 0.0]**.',
    },
    {
      task: 'Write {{miss(height, push_mm)}}: fly forward and return landing x minus target x.',
      where: '**src/shoot.py**.',
      check: 'At height 1600: {{miss(1600, -50)}} is about **−33.9** and {{miss(1600, 50)}} about **+40.9**. Different signs, so a solution is in between.',
      hints: ['{{t, s, top = fly(release_state(height, push_mm))}} then {{return s[0] - TARGET[0]}}'],
    },
    {
      task: 'Write {{bisect(f, lo, hi, tol=0.01)}}, the Project 3 bisection, and use it to find the push for a release at 1600.',
      where: '**src/shoot.py**, and an {{if __name__ == \'__main__\':}} block; run {{python -m src.shoot}}.',
      pattern: 'flo = f(lo)\nwhile hi - lo > tol:\n    mid = (lo + hi) / 2\n    fm = f(mid)\n    if flo * fm <= 0:\n        hi = mid\n    else:\n        lo, flo = mid, fm\nreturn (lo + hi) / 2',
      patternNote: 'Call it as {{bisect(lambda p: miss(1600, p), -50, 50)}}. The tolerance 0.01 is in mm/s.',
      check: 'The middles go 0 (miss **+3.38**), −25 (**−15.25**), −12.5 (**−5.94**), −6.25 (**−1.28**), and it settles on a push of **−4.53 mm/s**.',
      mistakes: [['**It finds nothing, or lands on an end of the bracket**', 'You searched in m/s ({{-0.05, 0.05}}) with a tolerance of 0.01: two halvings and it stops. Work in mm/s, as the guide says.']],
    },
    {
      task: 'Write {{success(height, push_mm)}}: fly the answer forward again with bounces, and test the three conditions.',
      where: '**src/shoot.py**.',
      pattern: 'def parked_well(gap, speed, moved):\n    return gap < 0.3 and speed < 1.0 and moved < 0.01',
      patternNote: 'Run {{fly_bounces}} once to get the first touchdown {{(t1, p1, v1, top)}}, then again with {{t_max=t1 + 3600}} for the position an hour later. Success: p1 within {{TARGET_RADIUS}} of {{TARGET}}, v1 under {{SPEED_LIMIT}}, and the later position still within {{TARGET_RADIUS}}.',
      check: 'Release at 1600 (100 m up) with −4.53 mm/s: first touchdown after **757 s** at **0.219 m/s**, right on the target; it hops 7 more times and settles at about **2,540 s**, **27.9 m** from the target. **Success.**',
      mistakes: [['**It lands in the target but fails "still there"**', 'Correct physics if the release was high: see the next task.']],
    },
    {
      task: 'Now search over release height too: find the push for each height and test success.',
      where: 'The {{__main__}} block of **shoot.py**: loop over heights 3500, 2000, 1800, 1700, 1600.',
      check: 'Every height hits the target first time, but: **3500** arrives at 0.658 m/s and bounces away; **2000** (0.429 m/s) and **1800** (0.351 m/s) too. **1700** (0.296 m/s) just stays, settling **49.0 m** out; **1600** stays comfortably. The release has to be within about **200 m** of the surface.',
      mistakes: [['**Nothing ever stays**', 'Check your settle rule in {{fly_bounces}}, and that the target is the top of the big lobe: on a slope, a lander with no friction slides off.']],
    },
    GIT(6, 'shooting method and a release that stays'),
  ],
  // Step 7: find out how precise you have to be
  [
    {
      task: 'In **sensitivity.py**, write {{land(state)}} (where the first touchdown is) and find the base release: height 1600 and the bisected push.',
      where: '**src/sensitivity.py** (new). Import {{fly}}, and {{release_state}}, {{miss}}, {{bisect}} from {{src.shoot}}.',
      check: '{{land(release_state(1600, push))}} is within a few cm of the target in x.',
      hints: ['{{t, s, top = fly(state)}} then {{return s[:3]}}'],
    },
    {
      task: 'Perturb the push by ±1 mm/s, sideways in x and in z, and measure how far the landing moves per mm/s.',
      where: '**src/sensitivity.py**, a function {{per(base, k, d)}}: change element k of the release state by +d and −d.',
      pattern: 'a, b = base.copy(), base.copy()\na[k] += d\nb[k] -= d\nreturn np.linalg.norm(land(a) - land(b)) / 2',
      patternNote: 'The lesson\'s central difference. k = 3 is vx and k = 5 is vz, with d = 0.001 m/s (1 mm/s). Make {{base = np.array(release_state(1600, push))}} so it can be copied.',
      check: 'About **0.75 m per mm/s** in x and in z, from 100 m up. From 3500 (2 km up) it is **5.7 m per mm/s**: the higher the release, the more an error grows.',
    },
    {
      task: 'Do the same for the release position (±1 m in x and z) and the spin phase (±1°).',
      where: '**src/sensitivity.py**. Spin phase: turn the whole release state about the spin axis (y) by the angle.',
      pattern: 'a = np.radians(deg)\nR = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])\nnew = np.concatenate([R @ s[:3], R @ s[3:]])',
      patternNote: 'Setup, copy it as {{spin(state, deg)}}. Turning the release by 1° is the same as the comet being 1° behind where you thought.',
      check: 'Position: about **0.96 m per m**. Spin: about **8.4 m per degree**, close to the lesson\'s arc rule: the release is 500 m from the axis, and 500 × π ÷ 180 = 8.7 m.',
    },
    {
      task: 'Print a small table and run it.',
      pattern: 'python -m src.sensitivity',
      check: 'One line per input: **0.75 m per mm/s**, **0.96 m per m**, **8.4 m per degree** for the 100 m release. Releases kilometres out give far more (Philae was about 22 km); from 2 km you already have 5.7, growing with height.',
      mistakes: [['**Hundreds of metres per mm/s even from 100 m**', 'You perturbed by 1 m/s, not 1 mm/s: d must be 0.001.']],
    },
    GIT(7, 'sensitivity of the landing'),
  ],
  // Step 8: write it up
  [
    {
      task: 'Write the README\'s verification section: g, escape speed and weight by hand and by code, the ten-radii check, the drops, and the e² bounce.',
      where: '**README.md** in the project folder.',
      check: 'It quotes 2.447e-4 m/s², 0.899 m/s, 0.0245 N; the 3 passing tests; 89.9 s against 90.4 s; hop tops 0.2498 m and 0.0624 m against 0.25 and 0.0625.',
    },
    {
      task: 'Write the results: the mission solution and the headline sensitivity.',
      where: '**README.md**.',
      check: 'Headline: **metres of landing error per mm/s** (0.75 from 100 m, 5.7 from 2 km), with the release it was measured for and δ = 1 mm/s. Plus the finding that releases higher than about 200 m arrive too fast and bounce away.',
    },
    {
      task: 'Write the **Limits**, and say plainly what Philae is and is not.',
      where: '**README.md**.',
      check: 'Two spheres, not the real shape; even density; a grainy cloud of 2,171 elements; no spin in the flight; no outgassing; one restitution; no friction except "settled = stopped". Philae is a qualitative reference, not a validation.',
    },
    {
      task: 'Add a screenshot of the bounce replay and the sensitivity table.',
      where: 'A folder **figures/**, linked from the README.',
      check: 'The README shows both pictures when opened on GitHub.',
    },
    GIT(8, 'write-up'),
  ],
];
