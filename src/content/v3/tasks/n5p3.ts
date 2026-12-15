/**
 * Build tasks for project n5p3 (Teach a Creature to Walk): TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Numbers are checked in tests/tasks_n5p3.test.ts.
 *
 * The guide leaves the creature model open. These cards fix one that a beginner can build and a laptop can train:
 *   a side-view (2D) creature: one torso (16 kg, the leg masses ride in it), four weightless two-segment legs whose
 *   joints follow their targets with a 0.05 s lag, a spring-damper floor (k 20,000, c 200) with damped, capped grip
 *   (CT 100 N s/m, at most mu x N), kick-then-move steps of 0.005 s. 3D is only for drawing.
 * Names (kept the same in every step):
 *   src/rigid.py    G, TORSO_SIZE, THIGH, SHIN, HIP_HEIGHT, HIP_X, HIP_Z, MASS, TOTAL_MASS, leg_points (1);
 *                   pendulum_step, swing, pendulum_period, energy, energy_series (2);
 *                   I_TORSO, DT, TAU, FALL_HEIGHT, start_state, feet_of, step_creature, fallen, walk, sine_controller (4)
 *   src/contact.py  K, C, CT, MU, contact_force, slide_angle (3)
 *   src/policy.py   Policy (forward, loss, backward, bias_grads) (5); CLOCK_HZ, ANGLE_SCALE, FALL_PENALTY, sense, targets,
 *                   controller, reward, score, flat/set_flat (6); noisy_run, train_pg, --train (7); WORLDS, --eval --unseen (8)
 *   src/evolve.py   evolve (6), random_world (8)
 *   py/view.py      to3d, draw (1), --pendulum (2), --manual (4), play (6)
 *   tests/          test_physics.py (2), test_contact.py (3), test_gradients.py (5, 7)
 * All numbers come from a NumPy 2.5 / PyTorch 2.15 reference run of exactly this code (see the test file).
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const GIT = (msg: string, extra = ''): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'Git Bash, in the project folder.',
  pattern: `git add -A\ngit commit -m "${msg}"\ngit push`,
  patternNote: `Pure setup. {{-A}} adds everything except what **.gitignore** lists, so check it still holds **.venv/**.${extra}`,
  check: '{{git status}} afterwards says **nothing to commit**, and {{git log --stat -1}} shows no file from **.venv**.',
});

export const TASKS: BuildTask[][] = [
  // Step 1: put the creature on the ground
  [
    {
      task: 'Make the folders and empty files, a Python environment with the packages, and a {{.gitignore}}.',
      where: 'Git Bash, in your new project folder.',
      pattern: 'mkdir -p src py tests figures runs\ntouch src/__init__.py py/__init__.py src/rigid.py src/contact.py src/policy.py src/evolve.py py/view.py\npython -m venv .venv\nsource .venv/Scripts/activate\npip install numpy pyvista matplotlib pytest\nprintf ".venv/\\n__pycache__/\\n.pytest_cache/\\n" > .gitignore',
      patternNote: 'Pure setup, copy it. **torch** is in the guide\'s list too, but it is big and only step 7 needs it: you install it there. **runs** will hold trained controllers (small files, they go into Git).',
      check: '{{ls src py}} lists **__init__.py  contact.py  evolve.py  policy.py  rigid.py** and **__init__.py  view.py**.',
      mistakes: [['**Later: No module named \'py.view\'; \'py\' is not a package**', 'You skipped **py/__init__.py**. pytest installs a module that is also called {{py}}, and it wins over a folder without that empty file. Create it.']],
    },
    {
      task: 'Write the body plan at the top of **rigid.py**: sizes, where the four hips are, and the masses.',
      where: '**src/rigid.py**, from line 1. Outside any function.',
      pattern: "import numpy as np\n\n# TABLE: 1 unit = 1 metre. x = along the table, y = up, z = across.\nTOP_SIZE = (1.2, 0.04, 0.8)                   # length (x), thickness (y), width (z)\nLEG_X = np.array([0.55, 0.55, -0.55, -0.55])  # one number per leg, always in the same order\nLEG_Z = np.array([0.35, -0.35, 0.35, -0.35])\nMASS = {'top': 12.0, 'leg': 1.5}\nTOTAL_MASS = MASS['top'] + 4 * MASS['leg']",
      patternNote: "Yours: {{G = 9.81}}, {{TORSO_SIZE = (0.8, 0.1, 0.3)}}, {{THIGH = 0.4}}, {{SHIN = 0.4}}, {{HIP_HEIGHT = 0.8}}, {{HIP_X = np.array([0.3, 0.3, -0.3, -0.3])}}, {{HIP_Z = np.array([0.15, -0.15, 0.15, -0.15])}}, {{MASS = {'torso': 8.0, 'thigh': 1.2, 'shin': 0.8} }}. The leg order is always **FL, FR, BL, BR** (front-left, front-right, back-left, back-right). Leg i has its hip at joint {{2*i}} and its knee at joint {{2*i + 1}}.",
      check: '{{python -c "from src.rigid import TOTAL_MASS; print(TOTAL_MASS)"}} prints **16.0**, the lesson\'s 16 kg creature.',
      hints: ["{{TOTAL_MASS = MASS['torso'] + 4 * (MASS['thigh'] + MASS['shin'])}}"],
      mistakes: [['**It prints 10.0**', 'You added one thigh and one shin. There are four legs: multiply the pair by 4.']],
    },
    {
      task: 'Write {{leg_points(cx, cy, pitch, hip, knee, hip_x)}}: where one leg\'s hip, knee and foot are, from the torso centre, the torso\'s tilt and the two joint angles. Return three (x, y) pairs.',
      where: '**src/rigid.py**, under the body plan. Angles in radians, measured from straight down, positive swings the leg forwards (+x).',
      pattern: 'def lamp_points(base_x, base_y, a1, a2, arm1=0.3, arm2=0.25):\n    # a desk lamp: angles from straight UP, positive leans forwards (+x)\n    elbow = (base_x + arm1 * np.sin(a1), base_y + arm1 * np.cos(a1))\n    a = a1 + a2                      # the second arm\'s angle adds to the first\n    head = (elbow[0] + arm2 * np.sin(a), elbow[1] + arm2 * np.cos(a))\n    return elbow, head',
      patternNote: 'Three changes for a leg: it hangs **down**, so the y parts get a minus (the lesson\'s board). The hip sits {{hip_x}} along the torso, and the torso is tilted: hip = (cx + hip_x cos pitch, cy + hip_x sin pitch). And the torso\'s tilt adds to the thigh\'s angle: thigh at pitch + hip, shin at pitch + hip + knee.',
      check: '{{leg_points(0, 0.8, 0, 0, 0, 0.3)}} puts the foot at **(0.3, 0.0)**: just touching. {{leg_points(0, 0.8, 0, np.radians(30), np.radians(-30), 0)}} puts it at **(0.2, 0.0536)**: the lesson\'s 5.36 cm. {{leg_points(0, 0.8, 0.1, 0, 0, 0.3)}} puts the hip at **(0.2985, 0.8300)**.',
      hints: ['Work out the hip first, then the knee from the hip, then the foot from the knee.', 'Knee = hip + THIGH × (sin a1, −cos a1) with a1 = pitch + hip. Foot = knee + SHIN × (sin a2, −cos a2) with a2 = a1 + knee.', '{{hx, hy = cx + hip_x * np.cos(pitch), cy + hip_x * np.sin(pitch)}}, {{a1 = pitch + hip}}, {{kx, ky = hx + THIGH * np.sin(a1), hy - THIGH * np.cos(a1)}}, {{a2 = a1 + knee}}, {{fx, fy = kx + SHIN * np.sin(a2), ky - SHIN * np.cos(a2)}}, {{return (hx, hy), (kx, ky), (fx, fy)}}'],
      mistakes: [
        ['**The foot is at height 1.6 for straight legs**', 'The legs point up: you used + on the y parts. A hanging leg goes down: {{- THIGH * np.cos(a1)}}.'],
        ['**The 30° example gives a foot at about (−0.395, 0.338)**', 'You passed 30 and −30: NumPy read them as radians. Wrap them in {{np.radians}}.'],
      ],
    },
    {
      task: 'In **py/view.py**, write {{draw(p, s)}} with just the torso for now, and a main block that opens a window with a floor and the torso.',
      where: '**py/view.py**: the import lines at the top, {{draw}} under them, the window inside {{if __name__ == \'__main__\':}} at the bottom.',
      pattern: "import sys, pathlib\nsys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))   # lets this file import src\nimport numpy as np\nimport pyvista as pv\nfrom src.rigid import TORSO_SIZE, HIP_HEIGHT, HIP_X, HIP_Z, leg_points\n\ndef to3d(x, y, z=0.0):\n    return (x, z, y)          # physics y (up) is PyVista's z (up)\n\n# a generic table top, tilted by an angle:\ntop = pv.Cube(center=to3d(0.0, 0.75), x_length=1.2, y_length=0.8, z_length=0.04)\ntop = top.rotate_y(-np.degrees(0.2), point=to3d(0.0, 0.75))   # +0.2 rad lifts the +x end\np.add_mesh(top, color='brown', name='top')",
      patternNote: "The first eight lines are pure setup: copy them. The physics is a side view (x forward, y up); PyVista draws in 3D with z up, so {{to3d}} swaps them and the legs' sideways place (HIP_Z) becomes PyVista's y. Your {{draw(p, s)}} draws the torso the same way, centred at {{to3d(s['x'], s['y'])}}, tilted by {{s['pitch']}}. In the main block: {{p = pv.Plotter()}}, a floor {{pv.Plane(center=(0, 0, 0), direction=(0, 0, 1), i_size=20, j_size=4)}}, a hand-made {{s = {'x': 0.0, 'y': HIP_HEIGHT, 'pitch': 0.0, 'q': np.zeros(8)} }}, {{draw(p, s)}}, {{p.show()}}. Step 4's {{start_state()}} will return the same keys.",
      check: 'Run {{python py/view.py}}. A window: a long tan floor and a blue box floating 0.8 m above it. Set pitch to 0.3 for one run: the front (+x) end goes up.',
      hints: ['Sizes: length along x, width along PyVista y, height along z: {{x_length=L, y_length=W, z_length=H}} with {{L, H, W = TORSO_SIZE}}.'],
      mistakes: [
        ['**ModuleNotFoundError: No module named \'src\'**', 'The two {{sys.path}} lines are missing or below {{from src.rigid import ...}}. They must come first.'],
        ['**The box stands on its end, or is 0.3 m tall**', 'The sizes went to the wrong axes. Remember the swap: physics height is PyVista z.'],
        ['**Pitch 0.3 lifts the back end**', 'Rotate by **minus** the angle in degrees: {{rotate_y(-np.degrees(s[\'pitch\']), ...)}}.'],
      ],
    },
    {
      task: 'Add the legs to {{draw}}: for each of the four legs, a thigh and a shin, each a thin square bar.',
      where: '**py/view.py**, inside {{draw}}, under the torso.',
      pattern: "a, b = to3d(0.0, 1.0, 0.2), to3d(0.3, 0.6, 0.2)\nbar = pv.Line(a, b).tube(radius=0.03, n_sides=4)   # n_sides=4: a square bar, a box\np.add_mesh(bar, color='lightgrey', name='arm0')     # every mesh needs its own name",
      patternNote: "Loop {{for i in range(4):}}. {{leg_points(s['x'], s['y'], s['pitch'], s['q'][2*i], s['q'][2*i + 1], HIP_X[i])}} gives hip, knee and foot; give each the sideways place {{HIP_Z[i]}}: {{to3d(*hip, HIP_Z[i])}}. Names like {{f'thigh{i}'}} and {{f'shin{i}'}}.",
      check: 'Four straight legs, their ends exactly on the floor. Then set {{s[\'q\'][0] = 0.5}} and {{s[\'q\'][1] = -0.6}}: the front-left leg bends forwards and its foot lifts to **0.0510 m** at x = **0.452** (print {{leg_points(0, 0.8, 0, 0.5, -0.6, 0.3)}} to compare).',
      mistakes: [
        ['**Only one leg shows**', 'All four used the same name, and a mesh with an existing name replaces it. Put {{i}} in the name.'],
        ['**All legs hang from the middle line**', 'You forgot {{HIP_Z[i]}}: without it every leg has z = 0.'],
      ],
    },
    {
      task: 'Mark the eight joint axes as short gold arrows, and the four feet as dots that are green when touching the ground and grey when not.',
      where: '**py/view.py**, inside the leg loop of {{draw}}.',
      pattern: "p.add_mesh(pv.Arrow(start=a, direction=(0, 1, 0), scale=0.15), color='gold', name='hinge0')\ncolour = 'limegreen' if height <= 0 else 'grey'\np.add_mesh(pv.Sphere(radius=0.04, center=c), color=colour, name='dot0')",
      patternNote: 'Your hinges turn the legs forwards and back, so their axis points **sideways** (PyVista y). One arrow at each hip and each knee. A foot touches when its physics y (the second number from {{leg_points}}) is 0 or less.',
      check: 'Standing straight: all four dots **green**. With the bent front-left leg from the last task: that dot is **grey**, the other three green. That is 22 meshes: floor, torso, and 5 per leg.',
      mistakes: [['**All dots stay grey**', 'You compared PyVista\'s y (sideways) instead of the physics height. Use the foot\'s second number from {{leg_points}}.']],
    },
    {
      task: 'Orbit around it and check every joint is where you think, with the creature tilted too.',
      where: 'The PyVista window. Left-drag turns, scroll zooms, **r** resets the view.',
      check: 'Hips sit at the four corners of the torso\'s middle (x = ±0.3, sideways ±0.15), knees halfway down. With pitch 0.3 the front feet lift to **0.124 m** and the back feet sink to **−0.053 m** (below the floor: fine, there is no physics yet). Then set pitch and angles back to 0.',
      mistakes: [['**A knee is not halfway down a straight leg**', 'THIGH and SHIN mixed up in {{leg_points}}, or a knee angle was added twice. A wrong joint here quietly ruins every later step.']],
    },
    GIT('Step 1: creature standing in 3D', ' **figures/** and **runs/** are empty for now: Git does not save empty folders, which is fine.'),
  ],
  // Step 2: prove the physics before you trust it
  [
    {
      task: 'Tell pytest where your code is, paste the guide\'s two tests, and run them before any code exists.',
      where: 'A new file **pytest.ini** in the project folder, and **tests/test_physics.py**.',
      pattern: '# pytest.ini\n[pytest]\npythonpath = .',
      patternNote: 'Pure setup. With this file, the guide\'s plain {{pytest ...}} commands find {{src}}. Paste the guide\'s test code as it is.',
      check: '{{pytest tests/test_physics.py}} shows **1 error**: **ImportError: cannot import name \'pendulum_period\' from \'src.rigid\'**. No test ran at all, because the import at the top failed. That is the right start.',
      mistakes: [
        ['**ModuleNotFoundError: No module named \'src\'**', '**pytest.ini** is missing, misspelt, or not in the project folder (the one with **src** and **tests** in it).'],
        ['**ImportError: cannot import name \'slide_angle\' from \'src.contact\'**', 'You pasted the contact line too. Leave it for step 3.'],
      ],
    },
    {
      task: 'Write {{pendulum_step(theta, omega, dt, length, g)}}: one **leapfrog** step for a weight on a light rod.',
      where: '**src/rigid.py**, under {{leg_points}}.',
      pattern: 'def spring_step(x, v, dt, k_over_m):\n    v = v - 0.5 * dt * k_over_m * x     # half a kick\n    x = x + dt * v                      # a whole move\n    v = v - 0.5 * dt * k_over_m * x     # the other half kick, at the new place\n    return x, v',
      patternNote: 'Same three lines, a different acceleration. All the mass at the end of the rod: torque = −m g L sin θ, I = m L², so the angular acceleration is **−(g ÷ L) sin θ**. The mass cancels: no mass in this function.',
      check: '{{pendulum_step(np.radians(5), 0.0, 0.001, 0.5, 9.81)}} returns **(0.0872656076, −0.0017099873)**: a tiny bit lower and starting to swing back.',
      hints: ['Replace {{k_over_m * x}} with {{g / length * np.sin(theta)}}.', '{{omega = omega - 0.5 * dt * g / length * np.sin(theta)}}, {{theta = theta + dt * omega}}, the same omega line again, {{return theta, omega}}'],
      mistakes: [['**omega comes back positive**', 'A sign: the torque pulls back towards 0, so a positive θ must make ω go down.']],
    },
    {
      task: 'Write {{swing(length=0.5, g=9.81, angle_deg=5.0, dt=0.001, steps=10_000)}}: start at rest at the angle, take the steps, and return two arrays, all the angles and all the turning speeds.',
      where: '**src/rigid.py**, under {{pendulum_step}}.',
      pattern: 'xs, vs = [x], [v]\nfor _ in range(steps):\n    x, v = spring_step(x, v, dt, 4.0)\n    xs.append(x)\n    vs.append(v)\nreturn np.array(xs), np.array(vs)',
      check: 'Both arrays have **10,001** values (the start plus 10,000 steps). The last angle is **0.083595** and the last speed **−0.110866**.',
      mistakes: [['**10,000 values, and the start is missing**', 'Put the starting angle in the list before the loop.']],
    },
    {
      task: 'Write {{pendulum_period(length=0.5, g=9.81, angle_deg=5.0, dt=0.001)}}: swing it for 10 s and measure the time between upward passes through the middle.',
      where: '**src/rigid.py**, under {{swing}}.',
      pattern: "t = np.arange(len(sig)) * dt\nup = np.where((sig[:-1] < 0) & (sig[1:] >= 0))[0]          # the step just before each upward crossing\ntc = t[up] + dt * (-sig[up]) / (sig[up + 1] - sig[up])     # straight line in between: when exactly it hit 0\nperiod = (tc[-1] - tc[0]) / (len(tc) - 1)                  # average gap between crossings",
      patternNote: 'For any wavy signal. Yours is the angle array from {{swing}}. A small swing, as the lesson says: the default 5°.',
      check: 'Prints **1.41918** s against the formula\'s **1.41850**: **0.67 ms** longer, the lesson\'s 0.7 ms. It found 7 crossings, so 6 whole swings.',
      mistakes: [
        ['**About 0.7096 s**', 'You counted crossings in both directions. They are half a swing apart. Keep only the upward ones.'],
        ['**1.42121 at 10°, and the test fails**', 'The formula is for small swings: at 10° the real period is 2.7 ms longer, past the test\'s 2 ms. Keep the default at 5°.'],
      ],
    },
    {
      task: 'Write {{energy(theta, omega, length=0.5, g=9.81, mass=1.0)}} and {{energy_series(steps=10_000, length=0.5, g=9.81, angle_deg=5.0, dt=0.001)}}, which returns the energy at every step.',
      where: '**src/rigid.py**, under {{pendulum_period}}.',
      patternNote: 'The lesson\'s sum: ½ I ω² with I = m L², plus m g h. Measure h **from the lowest point** of the swing: h = L (1 − cos θ). {{energy_series}} calls {{swing}} and gives both arrays to {{energy}}: NumPy does every step at once.',
      pattern: 'def spring_energy(x, v, k=4.0, m=1.0):\n    return 0.5 * m * v**2 + 0.5 * k * x**2     # works on whole arrays too',
      check: 'The first value is **0.01866501** J (1 kg, 5°). The drift {{abs(e[-1] - e[0]) / abs(e[0])}} is about **4.0e-7**: 0.00004%, far under the 0.1% target.',
      hints: ['{{return 0.5 * mass * length**2 * omega**2 + mass * g * length * (1 - np.cos(theta))}}'],
      mistakes: [
        ['**The drift is tiny even with plain Euler**', 'You measured h from the pin ({{-L cos θ}}). Then the energy is about −4.89 J and the same 0.004 J error looks 260 times smaller: plain Euler shows 0.08% and passes. From the lowest point it shows its real **21.65%**.'],
        ['**Drift about 0.12%, the test fails**', 'You used kick then move (Project 1\'s step) instead of the half kicks. At a 5° swing that ends **−0.12%**, just over the target. Use leapfrog.'],
      ],
    },
    {
      task: 'Run the two tests.',
      where: 'Git Bash, in the project folder.',
      pattern: 'pytest tests/test_physics.py',
      check: '**2 passed**.',
      mistakes: [['**test_pendulum_period_matches_theory fails by about 3 ms**', 'Your swing is too big (see the 10° mistake above), or dt is much bigger than 0.001.']],
    },
    {
      task: 'See for yourself why the guide wants leapfrog: try plain Euler for one run.',
      where: '**src/rigid.py**: a second step function {{euler_step(theta, omega, dt, length, g)}}, and a {{stepper=pendulum_step}} argument on {{swing}} and {{energy_series}} so you can pass either.',
      pattern: 'def euler_spring(x, v, dt, k_over_m):\n    return x + dt * v, v - dt * k_over_m * x    # both from the OLD values',
      check: 'With {{stepper=euler_step}} the energy ends **21.65%** higher (the guide\'s "about 21%"); leapfrog stays at 0.00004%. Keep leapfrog as the default.',
    },
    {
      task: 'Watch the pendulum swing in the viewer, with the measured and expected periods printed.',
      where: '**py/view.py**, in the main block: {{if \'--pendulum\' in sys.argv:}} before your creature code, ending with {{p.show()}}. Put the creature code under {{else:}}.',
      pattern: "ys = 1.0 - 0.5 * 9.81 * (np.arange(50) * 0.02) ** 2    # any list of positions, one per frame\np = pv.Plotter()\ndef tick(k):                                             # PyVista calls this every 20 ms, k = 0, 1, 2 ...\n    p.add_mesh(pv.Sphere(radius=0.05, center=(0, 0, max(ys[k], 0))), name='ball')\np.add_timer_event(max_steps=len(ys), duration=20, callback=tick)\np.show()",
      patternNote: 'Yours: {{th, om = swing()}}, and frame k shows {{th[20 * k]}} (20 steps of 1 ms = 20 ms: real speed), so {{max_steps=len(th) // 20}}. The rod is a line from the pin {{to3d(0, 1.2)}} to the weight at {{to3d(0.5 * np.sin(a), 1.2 - 0.5 * np.cos(a))}}. Print {{pendulum_period()}} and {{2 * np.pi * np.sqrt(0.5 / 9.81)}} before {{p.show()}}.',
      check: '{{python py/view.py --pendulum}} prints **1.41918** and **1.41850**, and the weight swings 7 times in the 10 s.',
      mistakes: [['**AttributeError: \'Plotter\' object has no attribute \'add_timer_event\'**', 'Your PyVista is old: {{pip install -U pyvista}}.'], ['**It swings in slow motion**', 'You showed every value: 1 ms of physics per 20 ms frame is 20 times too slow. Show every 20th.']],
    },
    GIT('Step 2: pendulum period and energy drift pass'),
  ],
  // Step 3: make the ground real
  [
    {
      task: 'Write the floor in **contact.py**: four constants and {{contact_force(y, vx, vy, mu=MU, ground=0.0)}}, which returns the sideways friction and the upward normal force on one foot.',
      where: '**src/contact.py**, from line 1 ({{import numpy as np}} first).',
      pattern: 'def trampoline_push(z, vz, k=5000.0, c=50.0):\n    sink = -z\n    if sink <= 0:\n        return 0.0                        # not touching: no force at all\n    return max(k * sink - c * vz, 0.0)    # spring + damper, but it can never pull',
      patternNote: 'Yours: {{K = 20_000.0}}, {{C = 200.0}}, {{CT = 100.0}} (sideways grip, N s/m), {{MU = 0.8}}. Depth is {{ground - y}}. The normal force is the trampoline. Friction first tries {{-CT * vx}}, then is clipped into −μ n to +μ n: the lesson\'s Coulomb limit. Return {{f, n}}.',
      check: '{{contact_force(-0.001, 0.0, 0.0)}} gives **(0.0, 20.0)** (it may print −0.0). {{contact_force(-0.001, 0.1, -0.2)}} gives **(−10.0, 60.0)**: sinking adds damping. {{contact_force(-0.001, 1.0, 0.0)}} gives **(−16.0, 20.0)**: the grip wanted −100 but is capped at 0.8 × 20. {{contact_force(0.01, 0.0, 0.0)}} gives **(0.0, 0.0)**.',
      hints: ['{{f = -CT * vx}} then {{f = min(max(f, -mu * n), mu * n)}}.'],
      mistakes: [['**The third example gives −100**', 'You forgot the cap: friction can never be more than μ × n.'], ['**A negative normal force when a foot lifts fast**', 'The {{max(..., 0.0)}} is missing: a floor pushes, it never pulls.']],
    },
    {
      task: 'Write {{slide_angle(mu, mass=2.0, dt=0.005, tilt_rate=0.5)}}: a 2 kg box resting on a ramp that tilts 0.5° every second. Return the angle, in degrees, at which the friction it needs reaches the limit μ × n.',
      where: '**src/contact.py**, under {{contact_force}}.',
      pattern: "def hill_moment(dt=0.01):\n    t, v = 0.0, 0.0\n    while t < 60:\n        a = np.radians(1.0 * t)               # the hill steepens 1 degree per second\n        acc = 9.81 * np.sin(a) - 0.3 * v      # gravity along the hill, minus air drag\n        if acc > 2.0:\n            return np.degrees(a)              # the moment you were waiting for\n        v += acc * dt\n        t += dt",
      patternNote: 'Tilt **gravity**, not the floor: in the ramp\'s own frame the floor stays at y = 0, and gravity pulls g sin θ along it (x) and g cos θ into it (−y). Start the box at rest, already sunk: y = −mass × 9.81 ÷ K. Each step: {{f, n = contact_force(y, vx, vy, mu=mu)}}; if {{n > 0 and abs(f) >= mu * n}}, return the angle; else kick then move in x and y.',
      check: '{{slide_angle(0.6)}} gives **30.9725** and {{slide_angle(0.8)}} gives **38.6675**. The lesson\'s arctan μ: 30.9638 and 38.6598.',
      hints: ['Two accelerations: along, {{f / mass + 9.81 * np.sin(tilt)}}; across, {{n / mass - 9.81 * np.cos(tilt)}}.', '{{vx += (f / mass + 9.81 * np.sin(tilt)) * dt}}, {{vy += (n / mass - 9.81 * np.cos(tilt)) * dt}}, {{x += vx * dt}}, {{y += vy * dt}}, {{t += dt}}. Loop {{while t < 90 / tilt_rate:}} and {{return None}} after it.'],
      mistakes: [
        ['**About 14.77° whatever μ is**', 'You tested the speed ({{vx > 0.05}}). This floor\'s grip is a damper, so a box that is held still **creeps**: about m g sin θ ÷ CT = 0.098 m/s at 30°, before any real slip. Test the friction limit, as the task says.'],
        ['**It returns 0.0 straight away**', 'You dropped {{n > 0}}. Off the floor f and n are both 0, and 0 ≥ 0 is True.'],
        ['**It returns None**', 'Degrees went into {{np.sin}}. Use {{np.radians(tilt_rate * t)}}.'],
      ],
    },
    {
      task: 'Make **tests/test_contact.py** with the guide\'s friction test and one more for μ = 0.8, then run all the tests.',
      where: '**tests/test_contact.py** (new). Run from the project folder.',
      pattern: 'from src.contact import slide_angle\n\ndef test_block_slides_at_the_friction_angle():\n    # Verified: arctan(0.6) = 30.96 degrees\n    assert abs(slide_angle(mu=0.6) - 30.96) < 1.0\n\ndef test_rubber_slides_later():\n    # Verified: arctan(0.8) = 38.66 degrees\n    assert abs(slide_angle(mu=0.8) - 38.66) < 1.0',
      patternNote: 'Pure setup: the first test is the one the guide gives for this step; add the μ = 0.8 one yourself.',
      check: '{{pytest tests/test_contact.py}}: **2 passed**. Plain {{pytest}} runs every file: **4 passed**.',
    },
    {
      task: 'Report the difference from arctan μ in degrees, for μ = 0.4, 0.6 and 0.8, and see what the tilt speed does.',
      where: 'Bottom of **src/contact.py**, under {{if __name__ == \'__main__\':}}. Run {{python -m src.contact}}.',
      pattern: "for k in [1, 2, 3]:\n    print(f'{k}: {k**2:.4f} vs {k**3:.4f}, difference {k**3 - k**2:+.4f}')",
      check: 'μ 0.4: **21.8125** vs 21.8014 (+0.011°); μ 0.6: 30.9725 vs 30.9638 (+0.009°); μ 0.8: 38.6675 vs 38.6598 (+0.008°). Tilting 4 times faster ({{tilt_rate=2.0}}) gives **31.00** for μ 0.6: the box is a little late, because it needs time to speed up. Both far inside one degree.',
      mistakes: [['**Out by five degrees or more**', 'The guide\'s warning: the normal force is wrong. Check the cos θ part of gravity and that n uses the depth, not y.']],
    },
    GIT('Step 3: spring floor and Coulomb friction pass'),
  ],
  // Step 4: drive it by hand and watch it fall
  [
    {
      task: 'Add the creature\'s physics numbers to **rigid.py**, and write {{feet_of(s)}} and {{start_state()}}.',
      where: '**src/rigid.py**, under the pendulum code. Add {{from src.contact import contact_force, MU}} to the imports.',
      pattern: "def start_cart():\n    s = {'x': 0.0, 'v': 0.0, 't': 0.0}\n    s['wheels'] = wheels_of(s)    # needs the dictionary, so it comes last\n    return s",
      patternNote: "The model these cards use: the leg masses ride inside the torso (all 16 kg), the legs themselves weigh nothing, and each joint motor pulls its angle towards its target with a short lag. Constants: {{I_TORSO = TOTAL_MASS * (TORSO_SIZE[0]**2 + TORSO_SIZE[1]**2) / 12}}, {{DT = 0.005}}, {{TAU = 0.05}}, {{FALL_HEIGHT = 0.3}}. State keys: {{x, y, pitch, vx, vy, spin, q}} (8 joint angles), {{t}}, and {{feet}}: a 4 × 2 array of foot (x, y) from {{feet_of(s)}}, which loops over the legs calling {{leg_points}}. Start at y = HIP_HEIGHT, all else 0.",
      check: '{{I_TORSO}} is **0.8667** kg m². {{start_state()[\'feet\']}} is **[[0.3, 0], [0.3, 0], [−0.3, 0], [−0.3, 0]]**. **py/view.py** can now use {{start_state()}} instead of the hand-made dictionary.',
      hints: ["{{feet = np.zeros((4, 2))}}, then for each i: {{feet[i] = leg_points(s['x'], s['y'], s['pitch'], s['q'][2*i], s['q'][2*i + 1], HIP_X[i])[2]}}."],
    },
    {
      task: 'Write {{step_creature(s, target, dt=DT, mu=MU)}}: one step of the whole creature. It returns a **new** state dictionary.',
      where: '**src/rigid.py**, under {{start_state}}.',
      pattern: "def step_plank(s, dt):\n    ends = ends_of(s)                          # 2 x 2: where the ends are now\n    vel = (ends - s['ends']) / dt              # how fast they moved since the last step\n    fy_total, torque = 0.0, 0.0\n    for i in range(2):\n        fy = push(ends[i, 1], vel[i, 1])\n        fy_total += fy\n        torque += (ends[i, 0] - s['x']) * fy   # force times sideways distance\n    vy = s['vy'] + (fy_total / MASS - G) * dt  # kick ...\n    spin = s['spin'] + torque / I * dt\n    return {'x': s['x'], 'y': s['y'] + vy * dt, 'vy': vy,      # ... then move\n            'pitch': s['pitch'] + spin * dt, 'spin': spin, 'ends': ends}",
      patternNote: "Your order: (1) motors: {{q = s['q'] + (target - s['q']) * dt / TAU}}; (2) feet from the new q (copy s, put q in, call {{feet_of}}); (3) foot speeds as in the pattern; (4) per foot {{fx, fy = contact_force(foot y, foot vx, foot vy, mu=mu)}}, add them up, and torque += rx × fy − ry × fx (r from the torso centre to the foot); (5) kick then move x, y and pitch. Keep {{q}}, {{t + dt}} and the new {{feet}} in the result.",
      check: 'From {{start_state()}} with all targets 0.2, one step gives q **0.02**, y **0.79975475**, vy **−0.04905**: only gravity, because the feet started exactly at 0 and were not yet pushing. 400 steps with targets {{np.zeros(8)}}: y **0.798038**, x and pitch exactly **0**: sunk **1.962 mm** = 16 × 9.81 ÷ (4 × 20,000).',
      hints: ['The torque line has two parts because friction pushes sideways at a foot below the centre: {{torque += rx * fy - ry * fx}} with {{rx = feet[i, 0] - s[\'x\']}} and {{ry = feet[i, 1] - s[\'y\']}}.', "{{vx = s['vx'] + fx_total / TOTAL_MASS * dt}}, {{vy = s['vy'] + (fy_total / TOTAL_MASS - G) * dt}}, {{spin = s['spin'] + torque / I_TORSO * dt}}, then x, y, pitch each + its speed × dt."],
      mistakes: [
        ['**It shoots into the air after a few steps**', 'The new state still holds the **old** feet, so every foot speed is measured from the very first step. Return {{\'feet\': feet}}.'],
        ['**Standing, it sinks 7.85 mm**', 'Only one foot is pushing: the {{+=}} became {{=}} inside the loop.'],
      ],
    },
    {
      task: 'Write {{fallen(s)}} and {{walk(controller, seconds=5.0, dt=DT)}}: run the creature with a controller and return (distance, fell, steps).',
      where: '**src/rigid.py**, under {{step_creature}}. A controller is any function that takes the state and returns 8 target angles.',
      pattern: "def roll(push, seconds=5.0, dt=0.01):\n    s = start_cart()\n    n = int(round(seconds / dt))\n    for k in range(n):\n        s = step_cart(s, push(s), dt)\n        if s['x'] > 10:              # off the table\n            return s['x'], True, k + 1\n    return s['x'], False, n",
      patternNote: "Fallen: the torso centre is below {{FALL_HEIGHT}} or tilted more than 1 rad: {{s['y'] < FALL_HEIGHT or abs(s['pitch']) > 1.0}}. Distance = final x (it starts at 0).",
      check: '{{walk(lambda s: np.zeros(8))}} gives **(0.0, False, 1000)**: 5 s of standing still.',
    },
    {
      task: 'Write {{sine_controller(amp_hip, amp_knee, freq, phases, knee_lag=np.pi/2)}}. It returns a controller: hip i swings as amp_hip sin(2π f t + phase i), its knee the same a quarter swing later.',
      where: '**src/rigid.py**, under {{walk}}. {{phases}} has one number per leg, FL, FR, BL, BR, in radians.',
      pattern: 'def make_blinker(rate):\n    def blink(s):                                    # the function you give away\n        return np.sin(2 * np.pi * rate * s[\'t\']) > 0  # it can still see rate\n    return blink',
      check: "{{walk(sine_controller(0.2, 0.0, 2.5, (0, 0, 0, 0)))}}: **0.281 m**, not fallen: all four legs together, a small hop. {{(0.2, 0.2, 1.0, (0, 0, 0, 0))}}: falls after **262** steps (1.31 s) at −0.731 m. {{(0.3, 0.3, 1.0, (0, np.pi, np.pi, 0))}}: **0.000 m**: it trots on the spot.",
      mistakes: [['**A gait gives 3.17 m, then −2.53 m after a change that should not matter**', 'Not a bug: this creature is **chaotic** for many gaits. {{(0.6, 0.0, 3.0, (0, np.pi, 0, np.pi))}} goes 3.17 m, but with the hip amplitude 0.6 + 1e-12 it goes −2.53 m, and with + 3e-12, −3.15 m. A single run of such a gait is luck. The next tasks measure it properly.']],
      hints: ["{{out = np.zeros(8)}}; for each leg {{ph = 2 * np.pi * freq * s['t'] + phases[i]}}, {{out[2*i] = amp_hip * np.sin(ph)}}, {{out[2*i + 1] = amp_knee * np.sin(ph + knee_lag)}}."],
    },
    {
      task: 'Make {{python py/view.py --manual}}: the creature moving live, with five sliders and the time and distance on screen.',
      where: '**py/view.py**, a new {{elif \'--manual\' in sys.argv:}} branch in the main block.',
      pattern: "knobs = {'speed': 1.0}\np.add_slider_widget(lambda v: knobs.update(speed=v), [0.0, 3.0], value=1.0, title='speed',\n                    pointa=(0.02, 0.9), pointb=(0.3, 0.9))\nball = {'x': 0.0}\ndef tick(k):\n    ball['x'] += knobs['speed'] * 0.02                 # read the slider every frame\n    p.add_mesh(pv.Sphere(radius=0.1, center=(ball['x'], 0, 0.1)), name='ball')\n    p.add_text(f\"x = {ball['x']:.2f} m\", name='info')\np.add_timer_event(max_steps=100_000, duration=20, callback=tick)",
      patternNote: "Your sliders: hip amplitude 0 to 0.8 rad, knee amplitude 0 to 0.8, frequency 0.5 to 4 Hz, right-legs phase 0 to 360°, back-legs phase 0 to 360°. Phases for FL, FR, BL, BR: {{(0, right, back, back + right)}} in radians. Each tick: 4 steps of {{step_creature}} (4 × 0.005 s = 20 ms: real time), with targets from {{sine_controller(...)(s)}}; skip the steps once {{fallen(s)}}. Then {{draw(p, s)}} and the text. {{p.add_key_event('r', restart)}} puts {{start_state()}} back.",
      check: 'With both amplitudes at 0 it stands still. Hip 0.6, knee 0, 3 Hz, right 180°, back 0° may run 3 m forwards or 3 m backwards: restart with **r** a few times and the tiny differences in timing change it. Most other settings shuffle on the spot or fall.',
      mistakes: [['**The window freezes**', 'You ran the whole walk inside one tick. One tick = 4 steps, then return.'], ['**The sliders do nothing**', 'You read the slider values once, before the timer. Read {{knobs}} inside {{tick}}.']],
    },
    {
      task: 'Find a gait by hand, then measure it honestly: the **median** of 5 runs with the hip amplitude nudged by 0, 1, 2, 3, 4 × 1e-12, and how many fell. That is the **baseline**.',
      where: 'A function {{nudged(amp_hip, amp_knee, freq, phases, n=5)}} in **src/rigid.py**, under {{sine_controller}}; the result in **figures/baseline.txt** with the five settings.',
      pattern: "runs = [walk(sine_controller(a + k * 1e-12, b, f, ph)) for k in range(5)]\nprint(np.median([r[0] for r in runs]), sum(r[1] for r in runs), 'fell')",
      check: 'The 3 Hz pace: single runs **3.17, −2.53, 1.81, −3.15, −2.73 m**, median **−2.53 m**. Over 180 slider settings (5 frequencies, 3 hip and 3 knee amplitudes, 4 phase patterns) the best median was only **0.887 m** (2 Hz, hip 0.6, knee 0.3, back legs half a cycle behind the front), and all 5 of its runs fell. That is the number to beat: below a metre.',
      mistakes: [['**It walks easily and never falls**', 'The guide says: then the creature is too stable to be interesting. Narrow the torso or shorten the legs.']],
    },
    GIT('Step 4: hand-driven gait and baseline'),
  ],
  // Step 5: write the controller and check its gradients
  [
    {
      task: 'Start a class {{Policy}} in **policy.py**: {{Policy(sizes, seed=0)}} makes one weight matrix and one bias vector per layer.',
      where: '**src/policy.py**, under the two {{sys.path}} lines from **view.py** and {{import numpy as np}}.',
      pattern: 'rng = np.random.default_rng(7)\nlayers = [3, 5, 2]\nmats = [rng.normal(0.0, 1.0 / np.sqrt(n_in), (n_out, n_in))\n        for n_in, n_out in zip(layers[:-1], layers[1:])]\nprint([m.shape for m in mats])       # [(5, 3), (2, 5)]: one row per neuron, as in the lesson',
      patternNote: 'In the class: {{def __init__(self, sizes, seed=0):}}, {{rng = np.random.default_rng(seed)}}, {{self.weights}} = that list, {{self.biases = [np.zeros(n_out) for n_out in sizes[1:]]}}. Use exactly this start: the numbers below depend on it. The {{sys.path}} lines let you run this file directly in later steps.',
      check: '{{Policy(sizes=[8, 16, 4], seed=1)}}: weight shapes **[(16, 8), (4, 16)]**, {{weights[0][0, 0]}} is **0.122182**, and 8 × 16 + 16 + 16 × 4 + 4 = **212** numbers, the lesson\'s count.',
    },
    {
      task: 'Add {{forward(self, x)}}: x holds **one example per row**, shape (examples, 8); return shape (examples, 4). Keep every layer\'s output in {{self.acts}}.',
      where: '**src/policy.py**, inside {{Policy}}.',
      pattern: '# one layer, many examples at once: rows are examples\nx = np.ones((6, 3))              # 6 examples, 3 inputs each\nW, b = np.ones((5, 3)), np.zeros(5)\nh = np.tanh(x @ W.T + b)          # (6, 3) @ (3, 5) -> (6, 5)\nprint(h.shape)',
      patternNote: 'The lesson wrote {{W @ x}} for one example as a column. With examples as rows it is {{x @ W.T}}: the same numbers. Loop over the layers: {{self.acts = [x]}}, then for each W, b: {{a = np.tanh(a @ W.T + b)}} and append it. Return the last one.',
      check: '{{Policy([8, 16, 4], seed=1).forward(np.zeros((6, 8)))}} is all zeros with shape **(6, 4)** (biases 0, tanh 0 = 0). {{self.acts}} then holds three arrays: (6, 8), (6, 16), (6, 4).',
      mistakes: [['**ValueError: matmul: ... size 8 is different from 16**', 'You wrote {{x @ W}}. W is (16, 8): turn it round with {{W.T}}.']],
    },
    {
      task: 'Add {{loss(self, x, y)}}: the squared miss, averaged over **every** number.',
      where: '**src/policy.py**, inside {{Policy}}.',
      check: "With the test's numbers, {{rng = np.random.default_rng(0)}}, {{x = rng.normal(0.0, 1.0, (6, 8))}}, {{y = rng.normal(0.0, 1.0, (6, 4))}}: {{Policy(sizes=[8, 16, 4], seed=1).loss(x, y)}} is **1.340052**.",
      hints: ['{{return np.mean((self.forward(x) - y) ** 2)}}'],
    },
    {
      task: 'Add {{backward(self, x, y)}}: backpropagation. Return a list of weight gradients, one per layer, each the **same shape as its W**. Keep the bias gradients in {{self.bias_grads}}.',
      where: '**src/policy.py**, inside {{Policy}}. Run {{forward}} first so {{self.acts}} is filled.',
      pattern: '# ONE layer, out = tanh(x @ W.T + b), loss = mean((out - y)**2)\nout = np.tanh(x @ W.T + b)\nd = 2 * (out - y) / out.size     # slope of the mean square for every output number\nd = d * (1 - out ** 2)           # back through tanh (the lesson\'s 1 - tanh^2)\ngW = d.T @ x                     # (5, 6) @ (6, 3) -> (5, 3), the shape of W\ngb = d.sum(axis=0)               # the shape of b\nd = d @ W                        # the signal sent back to the layer before',
      patternNote: 'For your two layers, do this **right to left**: for layer 2 the "x" is {{self.acts[1]}} (the hidden layer) and the "out" is {{self.acts[2]}}; the d it sends back is where layer 1 starts. {{for layer in reversed(range(len(self.weights))):}} does it for any number of layers.',
      check: 'With the test\'s x and y: {{grads[0][0, 0]}} is **−0.07564363** and {{grads[1][0, 0]}} is **0.05815532**. Shapes (16, 8) and (4, 16).',
      hints: ['Make two lists of {{None}} first, {{grads}} and {{self.bias_grads}}, and fill them by index inside the loop.', 'Inside the loop: {{d = d * (1 - self.acts[layer + 1] ** 2)}}, {{grads[layer] = d.T @ self.acts[layer]}}, {{self.bias_grads[layer] = d.sum(axis=0)}}, {{d = d @ self.weights[layer]}}.'],
      mistakes: [
        ['**Every gradient is exactly 24 times too big** ({{grads[1][0, 0]}} is 1.3957)', 'You forgot {{/ out.size}}. The loss is a mean over 6 × 4 = 24 numbers.'],
        ['**IndexError in the test, or shape (8, 16)**', 'You wrote {{x.T @ d}}: that is the transpose. {{d.T @ x}} has the shape of W.'],
      ],
    },
    {
      task: 'Paste the guide\'s gradient test and run it.',
      where: '**tests/test_gradients.py** (new). Run from the project folder.',
      pattern: 'pytest tests/test_gradients.py',
      check: '**1 passed**: the worst of the 20 checked weights differs by about **1.5e-10**, far inside 1e-6. Plain {{pytest}}: **5 passed**. (Pasted before {{backward}} existed it shows **1 failed**, AttributeError: \'Policy\' object has no attribute \'backward\'.)',
      mistakes: [['**It fails by about 0.01 to 0.3**', 'A missing piece of the chain: usually the {{(1 - a**2)}} of one layer, or d not passed back with {{d @ W}}.']],
    },
    {
      task: 'Draw the V: the finite-difference error for one weight against the step h, from 1e-1 down to 1e-12, and mark your chosen h.',
      where: '**src/policy.py**, under {{if __name__ == \'__main__\':}} behind {{if \'--gradcheck\' in sys.argv:}}. Use the test\'s network, x and y, and weight {{weights[0][0, 0]}}. Run {{python src/policy.py --gradcheck}}.',
      pattern: "import matplotlib.pyplot as plt\nhs = 10.0 ** -np.arange(1, 13)\nerrs = [abs((f(w + h) - f(w - h)) / (2 * h) - exact) for h in hs]\nplt.loglog(hs, errs, 'o-')\nplt.xlabel('step h'); plt.ylabel('error')\nplt.savefig('figures/gradcheck.png')",
      patternNote: 'f(w) here means: set the weight to w, return {{pol.loss(x, y)}}, and put the weight back afterwards. Mark your h with {{plt.axvline}}.',
      check: 'h = 1e-1: **2.2e-4**, 1e-3: **2.2e-8**, bottom at 1e-5 and 1e-6: **4.4e-12**, then up again: 1e-9: 3.2e-8, 1e-12: **3.7e-5**. The test\'s 1e-6 sits at the bottom.',
      mistakes: [['**No V, just a line going down**', 'You used the forward difference (f(w + h) − f(w)) ÷ h or never put the weight back. Central difference, and restore it.']],
    },
    GIT('Step 5: policy network and gradient check'),
  ],
  // Step 6: teach it by evolution first
  [
    {
      task: 'Write {{sense(s)}} and {{targets(out)}} in **policy.py**: what the network reads, and how its 4 outputs become 8 joint targets.',
      where: '**src/policy.py**, under the class. Import {{walk}}, {{HIP_HEIGHT}} and {{start_state}} from {{src.rigid}}. Constants: {{CLOCK_HZ = 2.5}}, {{ANGLE_SCALE = 0.6}}.',
      pattern: "ph = 2 * np.pi * 1.0 * t\nleft = [np.sin(ph), np.cos(ph), speed]\nright = [-np.sin(ph), -np.cos(ph), speed]      # the same clock, half a cycle later\nx = np.array([left, right])                    # shape (2, 3): two rows = two examples",
      patternNote: "One network drives both sides: row 0 is the left side, row 1 the right, whose clock runs half a cycle behind. Your 8 inputs per row: sin, cos of {{2π × CLOCK_HZ × t}}, then pitch, spin, {{y - HIP_HEIGHT}}, vx, then that side's front and back hip angles (left: {{q[0], q[4]}}; right: {{q[2], q[6]}}). The output (2, 4) is [front hip, front knee, back hip, back knee] per side; {{targets}} puts them in the joint order FL, FR, BL, BR and multiplies by ANGLE_SCALE.",
      check: '{{sense(start_state())}} is **[[0, 1, 0, 0, 0, 0, 0, 0], [−0, −1, 0, 0, 0, 0, 0, 0]]**. {{targets(Policy([8, 16, 4], seed=0).forward(sense(start_state())))}} is **[0.3043, −0.1164, −0.3043, 0.1164, −0.1115, −0.0148, 0.1115, 0.0148]**: the right side is exactly minus the left, because tanh is odd and the biases start at 0.',
      hints: ['{{t = np.empty(8)}}, {{t[0:2] = out[0, 0:2]}} (FL), {{t[4:6] = out[0, 2:4]}} (BL), {{t[2:4] = out[1, 0:2]}} (FR), {{t[6:8] = out[1, 2:4]}} (BR), {{return ANGLE_SCALE * t}}.'],
    },
    {
      task: 'Write {{controller(pol)}}, {{reward(distance, fell)}} and {{score(pol, seconds=5.0)}}, which returns (reward, distance, fell, steps).',
      where: '**src/policy.py**, under {{targets}}. {{FALL_PENALTY = 5.0}} with the other constants.',
      pattern: 'def judge(lap_time, crashed):\n    return -lap_time - (60.0 if crashed else 0.0)',
      patternNote: 'The lesson\'s example reward without the energy part: metres forward minus 5 if it fell. {{controller}} is one line: {{return lambda s: targets(pol.forward(sense(s)))}}. {{score}} calls {{walk(controller(pol), seconds)}}.',
      check: '{{score(Policy([8, 16, 4], seed=0))}} is **(−2.296, −2.296, False, 1000)**: an untrained network walks backwards 2.3 m. Seeds 1 to 4 give 0.62 m (fell), −2.72 m (fell), −1.06 m, 2.29 m (fell).',
    },
    {
      task: 'Add {{flat()}} and {{set_flat(v)}} to {{Policy}}: all 212 numbers as one long vector, and back.',
      where: '**src/policy.py**, inside {{Policy}}. Evolution nudges this one vector.',
      pattern: 'parts = [np.ones((2, 3)), np.zeros(2)]\nv = np.concatenate([p.ravel() for p in parts])     # 8 numbers in a row\nk = 0\nfor p in parts:\n    p[...] = v[k:k + p.size].reshape(p.shape)       # [...] writes INTO the array\n    k += p.size',
      patternNote: 'Weights first, then biases: {{self.weights + self.biases}} is one list of all 4 arrays.',
      check: '{{pol.flat().shape}} is **(212,)**. {{pol.set_flat(pol.flat())}} changes nothing. After {{pol.set_flat(np.zeros(212))}} every output is 0.',
      mistakes: [['**set_flat seems to do nothing**', 'You wrote {{p = v[...]}}: that only renames. {{p[...] = ...}} writes into the array.']],
    },
    {
      task: 'Write {{evolve(gens=40, pop=20, keep=5, sigma=0.1, seed=0, seconds=5.0)}} in **evolve.py**: the lesson\'s evolution strategy, scoring the centre after every generation. Return the trained policy and a list of (steps so far, centre distance, centre fell).',
      where: '**src/evolve.py**: the two {{sys.path}} lines, {{import numpy as np}}, {{from src.policy import Policy, score}}.',
      pattern: 'eps = rng.normal(0, 1, (pop, n))\ncands = centre + sigma * eps\nscores = np.array([run(c) for c in cands])\nbest = np.argsort(scores)[::-1][:keep]\nshares = np.arange(keep, 0, -1) / (keep * (keep + 1) / 2)\ncentre = shares @ cands[best]',
      patternNote: "The lesson's code. Yours: {{rng = np.random.default_rng(seed)}}, {{pol = Policy([8, 16, 4], seed=seed)}}, {{centre = pol.flat()}}. {{run(c)}} is {{pol.set_flat(c)}} then {{score(pol, seconds)}}. Add up the steps of **every** run, the centre's too: that is the honest cost. With {{verbose=True}}, print {{g, steps, round(distance, 2), fell}} for the centre each generation.",
      check: 'With {{verbose}} printing each generation: **0 10718 −1.6 False**, **1 23401 −0.63 True**, **2 38094 −0.64 False**. After 40 generations: **569,349** steps, and the centre went **4.868 m** but fell; generation 38 had reached 13.25 m. Seeds 1 to 4 end at **11.50, 14.34, 16.25, 11.48 m**, none falling. These are the reference run\'s digits: because walking is chaotic (step 4), any tiny difference in your arithmetic sends evolution down another path, so expect the same picture (most seeds past 10 m), not the same numbers.',
      mistakes: [['**The numbers differ from the check from generation 0**', 'Draw the random numbers in the same order: one {{eps}} array per generation, before any run, from the one {{rng}}.'], ['**It never improves**', 'You sorted the wrong way: {{np.argsort}} is smallest first. Reverse it with {{[::-1]}}.']],
    },
    {
      task: 'Make **evolve.py** runnable: train, print the wall-clock time and the simulated steps, save the policy and the learning curve.',
      where: 'Bottom of **src/evolve.py**, under {{if __name__ == \'__main__\':}}. Run {{python src/evolve.py}}.',
      pattern: "import argparse, time\nap = argparse.ArgumentParser()\nap.add_argument('--watch', action='store_true')\nap.add_argument('--gens', type=int, default=40)\nap.add_argument('--pop', type=int, default=20)\nargs = ap.parse_args()",
      patternNote: 'Then {{t0 = time.time()}}, train, print both costs, {{np.save(\'runs/es_policy.npy\', pol.flat())}}, and plot centre distance against steps into **figures/es_curve.png**. The guide\'s size, 50 × a few hundred generations, is about **15 million** steps: a quarter of an hour or more on a laptop. 20 × 40 shows the same climb in under a minute.',
      check: 'It prints **569,349** simulated steps and roughly 30 to 60 s (your computer). The curve starts below 0 (−1.6 m after generation 0), reaches about 10 m around generation 20, with sudden dips where the centre fell.',
    },
    {
      task: 'Add {{--watch}}: replay the centre every 10 generations in 3D, so you see it learn.',
      where: '**py/view.py**: a function {{play(ctrl, seconds=5.0, title=\'\')}}, the timer pattern of step 2 with the stepping of step 4. **src/evolve.py**: an argument {{snapshots=None}}; when it is a list, append {{centre.copy()}} at the **start** of every 10th generation (0, 10, 20, 30). Import with {{from py.view import play}}.',
      pattern: "snaps = []\npol, curve = evolve(gens=args.gens, pop=args.pop, snapshots=snaps)\nif args.watch:\n    for g, v in zip(range(0, args.gens, 10), snaps):\n        pol.set_flat(v)\n        play(controller(pol), title=f'generation {g}')   # close the window for the next one",
      check: '{{python src/evolve.py --watch}} (seed 0): generation 0 walks backwards (**−2.30 m**), generation 10 bounds forwards **5.53 m**, generation 20 falls after **0.78 m**, generation 30 runs **10.85 m** with a stride that repeats. Progress is not smooth.',
      mistakes: [['**No module named \'py.view\'; \'py\' is not a package**', '**py/__init__.py** is missing (step 1).'], ['**The camera loses the creature**', 'It runs off screen: in each tick set {{p.camera.focal_point = to3d(s[\'x\'], 0.5)}}.']],
    },
    GIT('Step 6: evolution strategy learns to walk'),
  ],
  // Step 7: teach it with gradients, and compare fairly
  [
    {
      task: 'Install PyTorch (the CPU version is enough) and check it loads.',
      where: 'Git Bash, in the project folder, with **.venv** active.',
      pattern: 'pip install torch --index-url https://download.pytorch.org/whl/cpu\npython -c "import torch; print(torch.__version__, torch.tensor(1.0).dtype)"',
      patternNote: 'Pure setup. The CPU wheel is a few hundred MB; the default one on some systems pulls in several GB of graphics-card libraries you do not need.',
      check: 'It prints a version starting **2.** and **torch.float32**: PyTorch\'s default is 32-bit, which matters in the next task.',
      mistakes: [['**No matching distribution found for torch**', 'Your Python is newer than the newest PyTorch wheel. Make the .venv with the previous Python version ({{py -3.12 -m venv .venv}} on Windows) and reinstall.']],
    },
    {
      task: 'Add a test that your forward and backward passes match PyTorch to 1e-6, on the same weights and inputs.',
      where: 'Bottom of **tests/test_gradients.py**.',
      pattern: "def test_matches_pytorch():\n    import torch\n    rng = np.random.default_rng(0)\n    pol = Policy(sizes=[8, 16, 4], seed=1)\n    x = rng.normal(0.0, 1.0, (6, 8)); y = rng.normal(0.0, 1.0, (6, 4))\n    grads = pol.backward(x, y)\n    Ws = [torch.tensor(W, requires_grad=True) for W in pol.weights]   # float64, because W is\n    bs = [torch.tensor(b, requires_grad=True) for b in pol.biases]\n    a = torch.tensor(x)\n    for W, b in zip(Ws, bs):\n        a = torch.tanh(a @ W.T + b)\n    loss = torch.mean((a - torch.tensor(y)) ** 2)\n    loss.backward()\n    assert abs(loss.item() - pol.loss(x, y)) < 1e-6\n    for W, g in zip(Ws, grads):\n        assert np.abs(W.grad.numpy() - g).max() < 1e-6",
      patternNote: 'Pure setup: copy it. {{torch.tensor}} of a NumPy float64 array stays float64, as the lesson asks. Add the same check for {{bs}} against {{pol.bias_grads}} after it.',
      check: '{{pytest tests/test_gradients.py}}: **2 passed**. The differences are about **1e-16**. Plain {{pytest}}: **6 passed**.',
      mistakes: [
        ['**It passes, but the differences are about 2e-7**', 'Something became float32 (an {{nn.Linear}}, or a tensor made from a Python list). It passes here by luck, with only a factor 5 to spare. In float64 the differences are 1e-16: then agreement means something.'],
        ['**RuntimeError: element 0 of tensors does not require grad**', '{{requires_grad=True}} is missing on the weights.'],
      ],
    },
    {
      task: 'Write {{noisy_run(pol, rng, noise=0.05, seconds=5.0, hold=10)}}: one run where small random noise is added to the network\'s outputs. Return every input row X, every action Y actually used, the reward and the steps.',
      where: '**src/policy.py**, under {{score}}. Import {{step_creature}}, {{fallen}} and {{DT}} from {{src.rigid}}.',
      pattern: "for k in range(n):\n    x = sense(s); mu = pol.forward(x)          # (2, 8) in, (2, 4) out\n    if k % hold == 0:\n        eps = rng.normal(0.0, noise, mu.shape)  # new noise every 'hold' steps\n    X.append(x); Y.append(mu + eps)\n    s = step_creature(s, targets(mu + eps))",
      patternNote: 'Why: contacts are on/off switches, so gradients through the physics are zero or jump (the lesson). A **policy gradient** only needs the network\'s gradient. Stop when {{fallen(s)}}. Return {{np.concatenate(X)}}, {{np.concatenate(Y)}}, {{reward(s[\'x\'], fell)}}, {{len(X)}}.',
      check: "{{X, Y, R, n = noisy_run(Policy([8, 16, 4], seed=0), np.random.default_rng(0))}}: X is **(2000, 8)**, Y **(2000, 4)**, R **−2.041**, n **1000**: two rows per step, one per side.",
    },
    {
      task: 'Write {{train_pg(gens=40, batch=20, noise=0.05, lr=100.0, seed=0, hold=10, seconds=5.0)}}: each generation, 20 noisy runs, then pull the network\'s outputs towards the noisy actions of the runs that did better than average.',
      where: '**src/policy.py**, under {{noisy_run}}. Same return as {{evolve}}: (policy, curve).',
      pattern: "A = (R - R.mean()) / (R.std() + 1e-8)          # better than average: A > 0\nfor (X, Y, _, _), a in zip(runs, A):\n    mu = pol.forward(X)\n    g = pol.backward(X, mu + a * (Y - mu))      # 'the right answer was a bit further along the noise'\n    # ...add g and pol.bias_grads to running totals, divided by the batch size\n# then, for every layer: W = W - lr * total  (the lesson's w - eta x slope)",
      patternNote: 'This is gradient descent on a made-up target: towards the noise when a run did well (a > 0), away from it when it did badly (a < 0). Mathematically it is the policy gradient. Make {{pol = Policy([8, 16, 4], seed=seed)}} and {{rng}} from the seed; after each generation record {{score(pol, seconds)}} like {{evolve}}, counting every step.',
      check: 'Seed 0: after 40 generations **650,831** steps and **5.80 m**, not fallen. Seeds 1 to 4: **0.38, −0.32, 0.18, 1.73 m**, all fallen: most seeds only learned to dive forwards, the lesson\'s warning about rewards.',
      mistakes: [['**Every seed ends at 0.12 m, fallen**', 'The learning rate is far too big (1000 does this): tanh saturates and the network stops changing. Use 100.'], ['**It gets worse and worse**', 'A sign: the target must be {{mu + a * (Y - mu)}}, and the step {{W - lr * g}}.']],
    },
    {
      task: 'Add {{--train --seeds 5}}: train both methods with seeds 0 to 4, save every policy and curve, and plot both on one axis of simulated steps with the median and the spread.',
      where: 'The main block of **src/policy.py**. Import {{evolve}} inside the block ({{from src.evolve import evolve}}): **evolve.py** imports **policy.py**, so a top-level import would go round in a circle. Run {{python src/policy.py --train --seeds 5}}.',
      pattern: "grid = np.linspace(0, 600_000, 61)\nruns = [np.interp(grid, steps_k, dist_k) for steps_k, dist_k in curves]   # each seed onto one grid\nmed = np.median(runs, axis=0)\nplt.plot(grid, med, label='method A')\nplt.fill_between(grid, np.min(runs, axis=0), np.max(runs, axis=0), alpha=0.3)",
      patternNote: 'Save policies as **runs/es_seed0.npy** ... and **runs/pg_seed0.npy** ... ({{np.save(path, pol.flat())}}); step 8 loads them. Each seed stops at a different number of steps, so put every curve on one grid with {{np.interp}} before taking the median. Print the median and the worst and best final distance.',
      check: 'Evolution: median **11.50 m**, spread **4.87 to 16.25 m**. Policy gradient: median **0.38 m**, spread **−0.32 to 5.80 m**. About 5 minutes in all. On the same budget, evolution wins clearly here; that is a result, not a failure. Your digits will differ (chaos again): compare your medians and spreads with these, not single runs.',
      mistakes: [['**ImportError: cannot import name \'evolve\' from \'src.evolve\'** (the rest of the message depends on your Python)', 'The circular import: move {{from src.evolve import evolve}} inside the main block.'], ['**You report 16.25 m for evolution**', 'That is the best seed. The guide asks for the median and spread: a single best run is not a result.']],
    },
    GIT('Step 7: policy gradient, PyTorch check and a fair comparison'),
  ],
  // Step 8: change the world and see what it really learned
  [
    {
      task: 'Give the world three new settings: a slope, steps in the floor, and the friction. Pass them from {{score}} through {{walk}} to {{step_creature}}.',
      where: '**src/rigid.py**: {{step_creature(s, target, dt=DT, mu=MU, slope_deg=0.0, step_height=0.0, step_length=0.5)}} and {{walk(controller, seconds=5.0, dt=DT, **world)}}. **src/policy.py**: {{score(pol, seconds=5.0, **world)}}.',
      pattern: "def drive(car, **road):                  # collects any named settings into a dict\n    return step_car(car, **road)          # and hands them all on\n\ndrive(car, slope_deg=10.0)",
      patternNote: 'Slope: tilt gravity, exactly as in step 3: x gets {{- G * np.sin(a)}}, y gets {{- G * np.cos(a)}} (uphill is positive). Steps: the ground under a foot is {{step_height * np.floor(max(foot_x, 0.0) / step_length)}}, passed as {{ground=}} to {{contact_force}}.',
      check: 'Flat numbers do not change: {{score(Policy([8, 16, 4], seed=0))}} is still −2.296. Standing still ({{np.zeros(8)}}) on a 10° slope it slides back **0.302 m** in 5 s: the grip is a damper, so it creeps at about 16 × 9.81 × sin 10° ÷ (4 × 100) = 0.068 m/s. A real 10° slope would hold it (arctan 0.8 is 38.7°): note that for your limits.',
      mistakes: [['**TypeError: step_creature() got an unexpected keyword argument \'slope_deg\'**', 'One of the three functions does not pass {{**world}} on.']],
    },
    {
      task: 'Add {{--eval --unseen}}: run the five trained evolution controllers on flat ground and on three worlds they never saw, and print a table of median distance and falls, with the drop from flat.',
      where: 'The main block of **src/policy.py**. A dictionary near the top: {{WORLDS = {\'flat\': {}, \'slope 10 up\': {\'slope_deg\': 10.0}, \'steps 5 cm\': {\'step_height\': 0.05}, \'friction cut by a third\': {\'mu\': 0.8 * 2 / 3} } }}. Run {{python src/policy.py --eval --unseen}}.',
      pattern: "for name, kw in WORLDS.items():\n    d = [score(p, **kw)[1] for p in pols]\n    falls = sum(score(p, **kw)[2] for p in pols)\n    print(f'{name:<24} {np.median(d):6.2f} m  {falls}/5 fell')",
      patternNote: 'Load a controller with {{pol = Policy([8, 16, 4]); pol.set_flat(np.load(path))}}. Drop = (flat − condition) ÷ flat, the lesson\'s table. Save the table as **figures/generalisation.txt** too.',
      check: 'Flat **11.50 m** (1/5 fell). Slope **9.55 m** (2/5 fell), a 17% drop. Steps **2.08 m** (**5/5 fell**), an 82% drop. Low friction **12.75 m** (0/5 fell): **better** than flat. That last one is a finding about the model: the grip comes mostly from the damper, so μ rarely matters. Policy gradient controllers: medians 0.38, 0.01, 0.13 and 0.33 m.',
    },
    {
      task: 'Train with random worlds and measure what it buys and what it costs on flat ground.',
      where: '**src/evolve.py**: {{random_world(rng)}} returns {{{\'slope_deg\': rng.uniform(-10, 10), \'step_height\': rng.uniform(0, 0.05), \'mu\': rng.uniform(0.45, 0.8)} }}; {{evolve(..., randomise=False)}} gives each candidate its own world. **policy.py**: {{--train --seeds 5 --randomise}} saves **runs/dr_seed0.npy** ...; {{--eval --unseen}} prints a second table for them.',
      pattern: "for i in range(pop):\n    world = random_world(rng) if randomise else {}\n    r = score(pol, seconds, **world)",
      patternNote: 'Draw each world right before its run, after the generation\'s {{eps}}, from the same {{rng}}, so the numbers below repeat. The centre is still scored on flat ground.',
      check: 'Randomised controllers: flat **6.55 m** (2/5 fell), slope 0.27 m (4/5), steps 1.02 m (5/5), low friction 9.17 m (0/5). At this laptop budget the variety **cost 43%** on flat ground (11.50 → 6.55) and bought nothing on the unseen worlds: a harder task needs more generations. Report it as it is.',
    },
    GIT('Step 8: unseen worlds and randomised training'),
  ],
  // Step 9: write it up with its limits
  [
    {
      task: 'Make {{make test}} run every test.',
      where: 'A file **Makefile** in the project folder (no extension).',
      pattern: 'test:\n\tpython -m pytest -q',
      patternNote: 'The second line must start with a real **Tab**, not spaces. Git Bash has no {{make}} at first: {{winget install ezwinports.make}}, then close and reopen Git Bash.',
      check: '{{make test}} prints **6 passed**: 2 physics, 2 contact, 2 gradient.',
      mistakes: [['**Makefile:2: *** missing separator. Stop.**', 'Spaces instead of a Tab before {{python}}.'], ['**make: command not found**', 'Install it as above, or run {{python -m pytest -q}} directly: the same tests.']],
    },
    {
      task: 'Check one behaviour for "discovery or exploit": rerun the five evolution controllers with half the time step.',
      where: 'A few lines in the main block of **src/policy.py**, behind {{--exploit}}: {{walk(controller(pol), 5.0, dt=0.0025)}}.',
      check: 'At dt 0.005: 4.87 (fell), 11.50, 14.34, 16.25, 11.48 m. At dt 0.0025: **9.40, 9.68, 12.42, 16.16, 9.65 m**, none falling. The bounding gait survives a halved step, so it is not a step-size trick; the low-friction result of step 8 is the one that smells of the simulator.',
    },
    {
      task: 'Write the README: the checks with their numbers, both learning curves with spread, and the generalisation tables.',
      where: '**README.md** in the project folder. Link **figures/compare.png**, **figures/es_curve.png**, **figures/gradcheck.png**.',
      check: 'It states: pendulum 1.41918 s vs 1.41850 s; energy drift 4e-7 over 10,000 steps; slide angles 30.97° and 38.67° vs 30.96° and 38.66°; gradient check worst 1.5e-10; PyTorch agreement about 1e-16; medians 11.50 m (evolution) and 0.38 m (policy gradient) over 5 seeds; your baseline; both tables. The headline is the two curves and the unseen table, as the guide says.',
    },
    {
      task: 'Write the **Limits** section, and the one behaviour that surprised you.',
      where: '**README.md**, a section **Limits**.',
      check: 'The guide\'s list (rigid bodies, no muscles or tendons, point feet, no sensing delay, a reward you chose) plus this model\'s own: a side-view creature that cannot fall sideways, weightless legs, joints that obey a fixed lag, grip that creeps (0.3 m down a 10° slope while standing), riser edges that push feet up, and a chaotic walk: one run of a gait can change sign with a 1e-12 nudge, so every distance is a median. Then the surprise, for example: cutting friction made it faster, an exploit of the damped grip.',
    },
    GIT('Step 9: README with results and limits'),
  ],
];
