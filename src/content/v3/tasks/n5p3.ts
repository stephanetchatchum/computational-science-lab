/**
 * Build tasks for project n5p3 (Teach a Creature to Walk): TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Numbers are checked in tests/tasks_n5p3.test.ts.
 *
 * One week, about ten hours: the main path is guide steps 1 to 6 and 9, shown on the page as steps 1 to 7.
 * Guide steps 7 and 8 are optional extras ("Go further: policy gradient", "Go further: unseen worlds"), see ../extras/n5p3.ts.
 * Main-path cards follow docs/TASKS.md ("What we want", numbered "How it works", names); the extras keep the older style.
 *
 * The guide leaves the creature model open. These cards fix one that a beginner can build and a laptop can train:
 *   a side-view (2D) creature: one torso (16 kg, the leg masses ride in it), four weightless two-segment legs whose
 *   joints follow their targets with a 0.05 s lag, a spring-damper floor (k 20,000, c 200) with damped, capped grip
 *   (CT 100 N s/m, at most mu x N), kick-then-move steps of 0.005 s. 3D is only for drawing.
 * Names (kept the same in every step; page numbers in brackets):
 *   src/rigid.py    G, TORSO_SIZE, THIGH, SHIN, HIP_HEIGHT, HIP_X, HIP_Z, MASS, TOTAL_MASS, leg_points (1);
 *                   pendulum_step, swing, pendulum_period, energy, energy_series (2);
 *                   I_TORSO, DT, TAU, FALL_HEIGHT, start_state, feet_of, step_creature, fallen, walk, sine_controller, nudged (4)
 *   src/contact.py  K, C, CT, MU, contact_force, slide_angle (3)
 *   src/policy.py   Policy (forward, loss, backward, bias_grads) (5); CLOCK_HZ, ANGLE_SCALE, FALL_PENALTY, sense, targets,
 *                   controller, reward, score, flat/set_flat (6)
 *   src/evolve.py   evolve, --watch (6); --seeds, --exploit, --play (7)
 *   py/view.py      to3d, draw (1), --pendulum (2), --manual (4), play (6)
 *   tests/          test_physics.py (2), test_contact.py (3), test_gradients.py (5)
 *   Go further: policy gradient: noisy_run, train_pg, --train --seeds 5, the PyTorch test.
 *   Go further: unseen worlds: WORLDS, --eval --unseen, random_world, --randomise.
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
  // Step 1 (page 1): put the creature on the ground
  [
    {
      task: 'Set up the project folder: folders, empty files, a Python environment and a {{.gitignore}}.',
      where: 'Git Bash, in your new project folder.',
      pattern: 'mkdir -p src py tests figures runs\ntouch src/__init__.py py/__init__.py src/rigid.py src/contact.py src/policy.py src/evolve.py py/view.py\npython -m venv .venv\nsource .venv/Scripts/activate\npip install numpy pyvista matplotlib pytest\nprintf ".venv/\\n__pycache__/\\n.pytest_cache/\\n" > .gitignore',
      patternNote: 'Pure setup, copy it. **torch** is not needed on the main path: only Go further: policy gradient uses it, and you install it there. **runs** will hold trained controllers (small files, they go into Git).',
      check: '{{ls src py}} lists **__init__.py  contact.py  evolve.py  policy.py  rigid.py** and **__init__.py  view.py**.',
      mistakes: [['**Later: No module named \'py.view\'; \'py\' is not a package**', 'You skipped **py/__init__.py**. pytest installs a module that is also called {{py}}, and it wins over a folder without that empty file. Create it.']],
    },
    {
      task: 'Write the body plan at the top of **rigid.py**: sizes, hip places and masses.',
      goal: 'Every later step reads these numbers, so they live in one place. The creature: a torso 0.8 m long, 0.1 m thick and 0.3 m wide, held 0.8 m up by four legs of two 0.4 m segments. It weighs **16 kg** in all: the lesson\'s creature.',
      how: [
        '1 unit = 1 metre. x is forwards, y is up, z is sideways. The physics is a side view in x and y; z is only for drawing.',
        'The hips sit at the four corners of the torso\'s middle: x = ±0.3 (front, back), z = ±0.15 (left, right). Keep one number per leg in an array, always in the order **FL, FR, BL, BR** (front-left, front-right, back-left, back-right).',
        'Leg i has its hip at joint {{2*i}} and its knee at joint {{2*i + 1}}: 8 joints in all.',
        'The total is the torso plus **four** thigh-and-shin pairs: 8 + 4 × (1.2 + 0.8) = 16.',
      ],
      where: '**src/rigid.py**, from line 1. Outside any function.',
      pattern: "import numpy as np\n\n# TABLE: 1 unit = 1 metre. x = along the table, y = up, z = across.\nTOP_SIZE = (1.2, 0.04, 0.8)                   # length (x), thickness (y), width (z)\nLEG_X = np.array([0.55, 0.55, -0.55, -0.55])  # one number per leg, always in the same order\nLEG_Z = np.array([0.35, -0.35, 0.35, -0.35])\nMASS = {'top': 12.0, 'leg': 1.5}\nTOTAL_MASS = MASS['top'] + 4 * MASS['leg']",
      names: [
        ['TOP_SIZE', 'your {{TORSO_SIZE = (0.8, 0.1, 0.3)}}'],
        ['LEG_X, LEG_Z', 'your {{HIP_X = np.array([0.3, 0.3, -0.3, -0.3])}} and {{HIP_Z = np.array([0.15, -0.15, 0.15, -0.15])}}'],
        ['MASS', "your {{MASS = {'torso': 8.0, 'thigh': 1.2, 'shin': 0.8} }}"],
      ],
      patternNote: 'Add four more lines of your own: {{G = 9.81}}, {{THIGH = 0.4}}, {{SHIN = 0.4}}, {{HIP_HEIGHT = 0.8}}.',
      check: '{{python -c "from src.rigid import TOTAL_MASS; print(TOTAL_MASS)"}} prints **16.0**, the lesson\'s 16 kg creature.',
      hints: ["{{TOTAL_MASS = MASS['torso'] + 4 * (MASS['thigh'] + MASS['shin'])}}"],
      mistakes: [['**It prints 10.0**', 'You added one thigh and one shin. There are four legs: multiply the pair by 4.']],
    },
    {
      task: 'Write {{leg_points(cx, cy, pitch, hip, knee, hip_x)}}: where one leg\'s hip, knee and foot are.',
      goal: 'Drawing, foot contact and the physics all need to know where each foot is. From the torso centre (cx, cy), its tilt and one leg\'s two joint angles, return the hip, the knee and the foot as three (x, y) pairs. A straight leg under a level torso at 0.8 m must put its foot exactly on the floor: 0.8 − 0.4 − 0.4 = 0.',
      how: [
        'Angles are in radians, measured from straight **down**. A positive angle swings the leg forwards (+x).',
        'The hip sits {{hip_x}} along the torso, and the torso is tilted by {{pitch}}: hip = (cx + hip_x cos pitch, cy + hip_x sin pitch).',
        'The thigh hangs from the hip at angle a1 = pitch + hip: knee = hip + THIGH × (sin a1, **−**cos a1). The minus is because it hangs down.',
        'The shin adds its own angle on top: a2 = a1 + knee, and foot = knee + SHIN × (sin a2, −cos a2).',
      ],
      where: '**src/rigid.py**, under the body plan.',
      pattern: 'def lamp_points(base_x, base_y, a1, a2, arm1=0.3, arm2=0.25):\n    # a desk lamp: angles from straight UP, positive leans forwards (+x)\n    elbow = (base_x + arm1 * np.sin(a1), base_y + arm1 * np.cos(a1))\n    a = a1 + a2                      # the second arm\'s angle adds to the first\n    head = (elbow[0] + arm2 * np.sin(a), elbow[1] + arm2 * np.cos(a))\n    return elbow, head',
      names: [
        ['base_x, base_y', 'the hip point, which you work out first (idea 2)'],
        ['a1, a2', '{{pitch + hip}}, then {{a1 + knee}}'],
        ['arm1, arm2', '{{THIGH}} and {{SHIN}}'],
      ],
      patternNote: 'The lamp points **up**, so its y parts use + cos. Your leg hangs down, so yours use − cos. Return {{(hx, hy), (kx, ky), (fx, fy)}}.',
      check: '{{leg_points(0, 0.8, 0, 0, 0, 0.3)}} puts the foot at **(0.3, 0.0)**: just touching. {{leg_points(0, 0.8, 0, np.radians(30), np.radians(-30), 0)}} puts it at **(0.2, 0.0536)**: the lesson\'s 5.36 cm. {{leg_points(0, 0.8, 0.1, 0, 0, 0.3)}} puts the hip at **(0.2985, 0.8300)**.',
      hints: ['Work out the hip first, then the knee from the hip, then the foot from the knee.', 'Knee = hip + THIGH × (sin a1, −cos a1) with a1 = pitch + hip. Foot = knee + SHIN × (sin a2, −cos a2) with a2 = a1 + knee.', '{{hx, hy = cx + hip_x * np.cos(pitch), cy + hip_x * np.sin(pitch)}}, {{a1 = pitch + hip}}, {{kx, ky = hx + THIGH * np.sin(a1), hy - THIGH * np.cos(a1)}}, {{a2 = a1 + knee}}, {{fx, fy = kx + SHIN * np.sin(a2), ky - SHIN * np.cos(a2)}}, {{return (hx, hy), (kx, ky), (fx, fy)}}'],
      mistakes: [
        ['**The foot is at height 1.6 for straight legs**', 'The legs point up: you used + on the y parts. A hanging leg goes down: {{- THIGH * np.cos(a1)}}.'],
        ['**The 30° example gives a foot at about (−0.395, 0.338)**', 'You passed 30 and −30: NumPy read them as radians. Wrap them in {{np.radians}}.'],
      ],
    },
    {
      task: 'Write {{draw(p, s)}} in **view.py** with just the torso, and open a window with a floor.',
      goal: 'See the creature before anything moves. This card draws a floor and the torso, a blue box 0.8 m up; the legs come next. {{s}} is a dictionary that describes the creature: {{x}}, {{y}}, {{pitch}} and the 8 joint angles {{q}}.',
      how: [
        'The physics is a side view (x forwards, y up). PyVista draws in 3D with **z up**, so {{to3d(x, y, z)}} swaps them: physics y becomes PyVista z, and the sideways place becomes PyVista y.',
        'A box is a {{pv.Cube}} with three lengths. With {{L, H, W = TORSO_SIZE}}: {{x_length=L}}, {{y_length=W}} (sideways), {{z_length=H}} (up).',
        'Tilt it with {{rotate_y}} by **minus** the pitch in degrees, about the torso centre, so a positive pitch lifts the front (+x) end.',
        'Every mesh gets a {{name}}. Drawing again with the same name replaces the old mesh: that is how it will move later.',
      ],
      where: '**py/view.py**: the import lines at the top, {{draw}} under them, the window inside {{if __name__ == \'__main__\':}} at the bottom.',
      pattern: "import sys, pathlib\nsys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))   # lets this file import src\nimport numpy as np\nimport pyvista as pv\nfrom src.rigid import TORSO_SIZE, HIP_HEIGHT, HIP_X, HIP_Z, leg_points\n\ndef to3d(x, y, z=0.0):\n    return (x, z, y)          # physics y (up) is PyVista's z (up)\n\n# a generic table top, tilted by an angle:\ntop = pv.Cube(center=to3d(0.0, 0.75), x_length=1.2, y_length=0.8, z_length=0.04)\ntop = top.rotate_y(-np.degrees(0.2), point=to3d(0.0, 0.75))   # +0.2 rad lifts the +x end\np.add_mesh(top, color='brown', name='top')",
      names: [
        ['top', 'your torso box, colour blue, name {{\'torso\'}}'],
        ['0.0, 0.75', "{{s['x'], s['y']}}"],
        ['0.2', "{{s['pitch']}}"],
      ],
      patternNote: "The first eight lines are pure setup: copy them. In the main block: {{p = pv.Plotter()}}, a floor {{pv.Plane(center=(0, 0, 0), direction=(0, 0, 1), i_size=20, j_size=4)}}, a hand-made {{s = {'x': 0.0, 'y': HIP_HEIGHT, 'pitch': 0.0, 'q': np.zeros(8)} }}, {{draw(p, s)}}, {{p.show()}}. Step 4's {{start_state()}} will return the same keys.",
      check: 'Run {{python py/view.py}}. A window: a long tan floor and a blue box floating 0.8 m above it. Set pitch to 0.3 for one run: the front (+x) end goes up.',
      hints: ['Sizes: length along x, width along PyVista y, height along z: {{x_length=L, y_length=W, z_length=H}} with {{L, H, W = TORSO_SIZE}}.'],
      mistakes: [
        ['**ModuleNotFoundError: No module named \'src\'**', 'The two {{sys.path}} lines are missing or below {{from src.rigid import ...}}. They must come first.'],
        ['**The box stands on its end, or is 0.3 m tall**', 'The sizes went to the wrong axes. Remember the swap: physics height is PyVista z.'],
        ['**Pitch 0.3 lifts the back end**', 'Rotate by **minus** the angle in degrees: {{rotate_y(-np.degrees(s[\'pitch\']), ...)}}.'],
      ],
    },
    {
      task: 'Add the legs to {{draw}}: a thigh and a shin for each of the four legs.',
      goal: 'Four legs, each two thin bars, hanging from the hips. Straight legs should end exactly on the floor, and bending a joint should visibly move the foot.',
      how: [
        "Loop {{for i in range(4):}} and get the three points from {{leg_points(s['x'], s['y'], s['pitch'], s['q'][2*i], s['q'][2*i + 1], HIP_X[i])}}.",
        'Those are side-view (x, y) pairs. Give each its sideways place: {{to3d(*hip, HIP_Z[i])}}.',
        'A bar is a line made into a tube with 4 sides, which looks like a square bar. The thigh goes from hip to knee, the shin from knee to foot.',
        'Each mesh needs its own name, like {{f\'thigh{i}\'}} and {{f\'shin{i}\'}}.',
      ],
      where: '**py/view.py**, inside {{draw}}, under the torso.',
      pattern: "a, b = to3d(0.0, 1.0, 0.2), to3d(0.3, 0.6, 0.2)\nbar = pv.Line(a, b).tube(radius=0.03, n_sides=4)   # n_sides=4: a square bar, a box\np.add_mesh(bar, color='lightgrey', name='arm0')     # every mesh needs its own name",
      names: [
        ['a, b', 'the two ends through {{to3d(..., HIP_Z[i])}}: hip and knee for a thigh, knee and foot for a shin'],
        ['arm0', "{{f'thigh{i}'}} or {{f'shin{i}'}}"],
      ],
      check: 'Four straight legs, their ends exactly on the floor. Then set {{s[\'q\'][0] = 0.5}} and {{s[\'q\'][1] = -0.6}}: the front-left leg bends forwards and its foot lifts to **0.0510 m** at x = **0.452** (print {{leg_points(0, 0.8, 0, 0.5, -0.6, 0.3)}} to compare).',
      mistakes: [
        ['**Only one leg shows**', 'All four used the same name, and a mesh with an existing name replaces it. Put {{i}} in the name.'],
        ['**All legs hang from the middle line**', 'You forgot {{HIP_Z[i]}}: without it every leg has z = 0.'],
      ],
    },
    {
      task: 'Mark the eight joints as gold arrows and the four feet as coloured dots.',
      goal: 'You need to see where every joint is and whether each foot touches the ground: a foot dot is **green** when touching and **grey** when not. This is how you will spot a joint in the wrong place, and later watch the feet push.',
      how: [
        'The hinges turn the legs forwards and back, so their axis points **sideways**: direction (0, 1, 0) in PyVista. One arrow at each hip and each knee.',
        'A foot touches when its physics height, the **second** number of the foot from {{leg_points}}, is 0 or less.',
        'Names again, one per mesh: {{f\'hip{i}\'}}, {{f\'knee{i}\'}}, {{f\'foot{i}\'}}.',
      ],
      where: '**py/view.py**, inside the leg loop of {{draw}}.',
      pattern: "p.add_mesh(pv.Arrow(start=a, direction=(0, 1, 0), scale=0.15), color='gold', name='hinge0')\ncolour = 'limegreen' if height <= 0 else 'grey'\np.add_mesh(pv.Sphere(radius=0.04, center=c), color=colour, name='dot0')",
      names: [
        ['a', 'the hip or the knee, through {{to3d(..., HIP_Z[i])}}'],
        ['height', 'the foot\'s y: the second number of the foot from {{leg_points}}'],
        ['c', 'the foot, through {{to3d(..., HIP_Z[i])}}'],
      ],
      check: 'Standing straight: all four dots **green**. With the bent front-left leg from the last task: that dot is **grey**, the other three green. That is 22 meshes: floor, torso, and 5 per leg.',
      mistakes: [['**All dots stay grey**', 'You compared PyVista\'s y (sideways) instead of the physics height. Use the foot\'s second number from {{leg_points}}.']],
    },
    {
      task: 'Orbit around the creature and check every joint, level and tilted.',
      goal: 'The guide\'s warning: a joint in the wrong place quietly ruins everything after this. Check it now, with your eyes and two numbers.',
      how: [
        'In the window, left-drag turns, scroll zooms, and **r** resets the view.',
        'Level: the hips should sit at the corners of the torso\'s middle (x = ±0.3, sideways ±0.15), with the knees halfway down.',
        'Tilted by pitch 0.3, the whole creature leans: the front feet lift and the back feet dip below the floor. With no physics yet, that is fine.',
      ],
      where: 'The PyVista window, after setting pitch in the hand-made {{s}}.',
      check: 'Hips at the four corners of the torso\'s middle, knees halfway down. With pitch 0.3 the front feet lift to **0.124 m** and the back feet sink to **−0.053 m**. Then set pitch and angles back to 0.',
      mistakes: [['**A knee is not halfway down a straight leg**', 'THIGH and SHIN mixed up in {{leg_points}}, or a knee angle was added twice. A wrong joint here quietly ruins every later step.']],
    },
    GIT('Step 1: creature standing in 3D', ' **figures/** and **runs/** are empty for now: Git does not save empty folders, which is fine.'),
  ],
  // Step 2 (page 2): prove the physics before you trust it
  [
    {
      task: 'Tell pytest where your code is, then paste the guide\'s two tests and run them.',
      where: 'A new file **pytest.ini** in the project folder, and **tests/test_physics.py**.',
      pattern: '# pytest.ini\n[pytest]\npythonpath = .',
      patternNote: 'Pure setup. With this file, the guide\'s plain {{pytest ...}} commands find {{src}}. Paste the guide\'s test code as it is.',
      check: '{{pytest tests/test_physics.py}} shows **1 error**: **ImportError: cannot import name \'pendulum_period\' from \'src.rigid\'**. No test ran at all, because the import at the top failed. That is the right start.',
      mistakes: [
        ['**ModuleNotFoundError: No module named \'src\'**', '**pytest.ini** is missing, misspelt, or not in the project folder (the one with **src** and **tests** in it).'],
        ['**ImportError: cannot import name \'slide_angle\' from \'src.contact\'**', 'You pasted the contact test too. Leave it for step 3.'],
      ],
    },
    {
      task: 'Write {{pendulum_step(theta, omega, dt, length, g)}}: one leapfrog step of a pendulum.',
      goal: 'Before you trust the creature\'s physics, test the stepping on something with a known answer: a weight on a light 0.5 m rod. One call moves it on by one tiny time step dt, using **leapfrog** (half a kick, a whole move, half a kick), because leapfrog keeps the energy steady.',
      how: [
        '{{theta}} is the angle from straight down, in radians; {{omega}} is how fast it turns, in rad/s.',
        'With all the mass at the end, the angular acceleration is **−(g ÷ L) sin θ**: the torque −m g L sin θ divided by I = m L². The mass cancels, so no mass appears in this function.',
        'The minus sign: gravity always pulls back towards 0, so a positive θ makes ω go down.',
        'The second half kick uses the **new** θ, after the move.',
      ],
      where: '**src/rigid.py**, under {{leg_points}}.',
      pattern: 'def spring_step(x, v, dt, k_over_m):\n    v = v - 0.5 * dt * k_over_m * x     # half a kick\n    x = x + dt * v                      # a whole move\n    v = v - 0.5 * dt * k_over_m * x     # the other half kick, at the new place\n    return x, v',
      names: [['x, v', '{{theta}}, {{omega}}'], ['k_over_m * x', '{{g / length * np.sin(theta)}}']],
      check: '{{pendulum_step(np.radians(5), 0.0, 0.001, 0.5, 9.81)}} returns **(0.0872656076, −0.0017099873)**: a tiny bit lower and starting to swing back.',
      hints: ['Replace {{k_over_m * x}} with {{g / length * np.sin(theta)}}.', '{{omega = omega - 0.5 * dt * g / length * np.sin(theta)}}, {{theta = theta + dt * omega}}, the same omega line again, {{return theta, omega}}'],
      mistakes: [['**omega comes back positive**', 'A sign: the torque pulls back towards 0, so a positive θ must make ω go down.']],
    },
    {
      task: 'Write {{swing(length=0.5, g=9.81, angle_deg=5.0, dt=0.001, steps=10_000)}}: the whole swing as two arrays.',
      goal: 'To measure the period and the energy you need the whole swing: start at rest at 5°, take 10,000 steps of 1 ms (10 s), and keep every angle and every turning speed.',
      how: [
        'Turn degrees into radians once, at the start: {{np.radians(angle_deg)}}. The speed starts at 0.',
        'Put the starting values in the lists **before** the loop, so there are 10,001 values: the start plus one per step.',
        'Return NumPy arrays, so later code can do maths on every value at once.',
      ],
      where: '**src/rigid.py**, under {{pendulum_step}}.',
      pattern: 'xs, vs = [x], [v]\nfor _ in range(steps):\n    x, v = spring_step(x, v, dt, 4.0)\n    xs.append(x)\n    vs.append(v)\nreturn np.array(xs), np.array(vs)',
      names: [['spring_step(x, v, dt, 4.0)', '{{pendulum_step(theta, omega, dt, length, g)}}'], ['xs, vs', 'all the angles, all the turning speeds']],
      check: 'Both arrays have **10,001** values (the start plus 10,000 steps). The last angle is **0.083595** and the last speed **−0.110866**.',
      mistakes: [['**10,000 values, and the start is missing**', 'Put the starting angle in the list before the loop.']],
    },
    {
      task: 'Write {{pendulum_period(length=0.5, g=9.81, angle_deg=5.0, dt=0.001)}}: measure the swing time.',
      goal: 'The guide\'s first check: the period should match the formula 2π√(L ÷ g) = **1.41850 s** for L = 0.5 m. Measure it from the swing: the time between passes through the middle, going the same way.',
      how: [
        'An upward crossing is where the angle goes from below 0 to 0 or above: {{(sig[:-1] < 0) & (sig[1:] >= 0)}}.',
        'The crossing falls between two steps. A straight line between them says exactly when it hit 0, which makes the answer far finer than 1 ms.',
        'Take the time from the first crossing to the last and divide by the number of gaps: an average over all the whole swings in the 10 s.',
        'Keep the swing small (5°): the formula is only exact for small swings, as the lesson says.',
      ],
      where: '**src/rigid.py**, under {{swing}}.',
      pattern: "t = np.arange(len(sig)) * dt\nup = np.where((sig[:-1] < 0) & (sig[1:] >= 0))[0]          # the step just before each upward crossing\ntc = t[up] + dt * (-sig[up]) / (sig[up + 1] - sig[up])     # straight line in between: when exactly it hit 0\nperiod = (tc[-1] - tc[0]) / (len(tc) - 1)                  # average gap between crossings",
      names: [['sig', 'the angle array from {{swing(length, g, angle_deg, dt)}}'], ['dt', 'your 0.001 s step']],
      check: 'Prints **1.41918** s against the formula\'s **1.41850**: **0.67 ms** longer, the lesson\'s 0.7 ms. It found 7 crossings, so 6 whole swings.',
      mistakes: [
        ['**About 0.7096 s**', 'You counted crossings in both directions. They are half a swing apart. Keep only the upward ones.'],
        ['**1.42121 at 10°, and the test fails**', 'The formula is for small swings: at 10° the real period is 2.7 ms longer, past the test\'s 2 ms. Keep the default at 5°.'],
      ],
    },
    {
      task: 'Write {{energy(theta, omega, ...)}} and {{energy_series(steps=10_000, ...)}}: the energy at every step.',
      goal: 'The guide\'s second check: with no friction the total energy must stay the same. Leapfrog should keep it within **0.1%** over 10,000 steps. This card writes the energy, and the energy at every step of a swing.',
      how: [
        'The energy is the lesson\'s sum: moving energy ½ I ω² with I = m L², plus height energy m g h.',
        'Measure h **from the lowest point**: h = L (1 − cos θ). Measured from the pin instead, the energy is a big negative number and every error looks about 260 times smaller than it is.',
        '{{energy_series}} calls {{swing}} and hands both arrays to {{energy}}: NumPy works out every step at once.',
        'The drift is {{abs(e[-1] - e[0]) / abs(e[0])}}: the change as a fraction of the start.',
      ],
      where: '**src/rigid.py**, under {{pendulum_period}}. Full signatures: {{energy(theta, omega, length=0.5, g=9.81, mass=1.0)}} and {{energy_series(steps=10_000, length=0.5, g=9.81, angle_deg=5.0, dt=0.001)}}.',
      pattern: 'def spring_energy(x, v, k=4.0, m=1.0):\n    return 0.5 * m * v**2 + 0.5 * k * x**2     # works on whole arrays too',
      names: [['0.5 * m * v**2', 'the moving part: {{0.5 * mass * length**2 * omega**2}}'], ['0.5 * k * x**2', 'the height part: {{mass * g * length * (1 - np.cos(theta))}}']],
      check: 'The first value is **0.01866501** J (1 kg, 5°). The drift {{abs(e[-1] - e[0]) / abs(e[0])}} is about **4.0e-7**: 0.00004%, far under the 0.1% target.',
      hints: ['{{return 0.5 * mass * length**2 * omega**2 + mass * g * length * (1 - np.cos(theta))}}'],
      mistakes: [
        ['**The drift is tiny even with plain Euler**', 'You measured h from the pin ({{-L cos θ}}). Then the energy is about −4.89 J and the same 0.004 J error looks 260 times smaller: plain Euler shows 0.08% and passes. From the lowest point it shows its real **21.65%**.'],
        ['**Drift about 0.12%, the test fails**', 'You used kick then move (Project 1\'s step) instead of the half kicks. At a 5° swing that ends **−0.12%**, just over the target. Use leapfrog.'],
      ],
    },
    {
      task: 'Run the two physics tests.',
      goal: 'Both of the guide\'s checks should now pass: the period within 2 ms of the formula, and the drift under 0.1%.',
      how: [
        'Run from the project folder, with **.venv** active.',
        'If one fails, pytest prints the numbers it compared: set them against the checks on the last two cards.',
      ],
      where: 'Git Bash, in the project folder.',
      pattern: 'pytest tests/test_physics.py',
      patternNote: 'Pure setup: the command to run.',
      check: '**2 passed**.',
      mistakes: [['**test_pendulum_period_matches_theory fails by about 3 ms**', 'Your swing is too big (see the 10° mistake two cards back), or dt is much bigger than 0.001.']],
    },
    {
      task: 'Try plain Euler for one run, to see why the guide wants leapfrog.',
      goal: 'The guide says plain Euler gains about 21% of energy here, against leapfrog\'s 0.00004%. Seeing it yourself shows why the step method matters, before a whole creature depends on it.',
      how: [
        'Plain Euler moves θ and ω together, both from the **old** values, in one line.',
        'Add an argument {{stepper=pendulum_step}} to {{swing}} and {{energy_series}}, and call {{stepper(...)}} inside the loop, so you can pass either function.',
        'Keep leapfrog as the default: only this one run uses Euler.',
      ],
      where: '**src/rigid.py**: a second step function {{euler_step(theta, omega, dt, length, g)}} under {{pendulum_step}}.',
      pattern: 'def euler_spring(x, v, dt, k_over_m):\n    return x + dt * v, v - dt * k_over_m * x    # both from the OLD values',
      names: [['euler_spring', 'your {{euler_step}}'], ['x, v', '{{theta}}, {{omega}}'], ['k_over_m * x', '{{g / length * np.sin(theta)}}']],
      check: 'With {{stepper=euler_step}} the energy ends **21.65%** higher (the guide\'s "about 21%"); leapfrog stays at 0.00004%. Keep leapfrog as the default.',
    },
    {
      task: 'Show the pendulum swinging in the viewer, with both periods printed.',
      goal: 'See it swing at real speed, 7 times in 10 s, with the measured and the expected periods printed: **1.41918** and **1.41850** s.',
      how: [
        'PyVista calls your {{tick(k)}} every 20 ms with k = 0, 1, 2 ...; each call redraws the meshes by name.',
        'Your swing has one value per 1 ms, so 20 values per frame: frame k shows {{th[20 * k]}}, and there are {{len(th) // 20}} frames.',
        'The rod is a line from the pin at {{to3d(0, 1.2)}} to the weight at {{to3d(0.5 * np.sin(a), 1.2 - 0.5 * np.cos(a))}}: the same "hang down" maths as the legs.',
        'Put it behind {{if \'--pendulum\' in sys.argv:}}, ending with {{p.show()}}, and the creature code under {{else:}}, so plain {{python py/view.py}} still shows the creature.',
      ],
      where: '**py/view.py**, in the main block. Print {{pendulum_period()}} and {{2 * np.pi * np.sqrt(0.5 / 9.81)}} before {{p.show()}}.',
      pattern: "ys = 1.0 - 0.5 * 9.81 * (np.arange(50) * 0.02) ** 2    # any list of positions, one per frame\np = pv.Plotter()\ndef tick(k):                                             # PyVista calls this every 20 ms, k = 0, 1, 2 ...\n    p.add_mesh(pv.Sphere(radius=0.05, center=(0, 0, max(ys[k], 0))), name='ball')\np.add_timer_event(max_steps=len(ys), duration=20, callback=tick)\np.show()",
      names: [['ys', 'your angles: {{th, om = swing()}}'], ['ys[k]', '{{a = th[20 * k]}}'], ['ball', 'the weight (a sphere) and the rod (a line), each with its own name']],
      check: '{{python py/view.py --pendulum}} prints **1.41918** and **1.41850**, and the weight swings 7 times in the 10 s.',
      mistakes: [['**AttributeError: \'Plotter\' object has no attribute \'add_timer_event\'**', 'Your PyVista is old: {{pip install -U pyvista}}.'], ['**It swings in slow motion**', 'You showed every value: 1 ms of physics per 20 ms frame is 20 times too slow. Show every 20th.']],
    },
    GIT('Step 2: pendulum period and energy drift pass'),
  ],
  // Step 3 (page 3): make the ground real
  [
    {
      task: 'Write the floor in **contact.py**: four constants and {{contact_force(y, vx, vy, mu=MU, ground=0.0)}}.',
      goal: 'Feet need something to push on. The floor is a stiff spring that pushes a sunk foot back up, plus a grip that resists sliding, but never more than **μ × the push**: the lesson\'s Coulomb limit. Return the sideways force f and the upward push n on one foot.',
      how: [
        'Depth is {{ground - y}}. Not below the floor (depth 0 or less): no force at all, {{return 0.0, 0.0}}.',
        'The push n is a spring plus a damper, K × depth − C × vy. The damper (C = 200) stops feet bouncing. A floor never pulls, so clip it with {{max(..., 0.0)}}.',
        'The grip first tries {{-CT * vx}} (CT = 100 N s/m: the faster the foot slides, the harder the floor resists), then is clipped into −μ n to +μ n.',
        'Constants: {{K = 20_000.0}}, {{C = 200.0}}, {{CT = 100.0}}, {{MU = 0.8}}.',
      ],
      where: '**src/contact.py**, from line 1 ({{import numpy as np}} first).',
      pattern: 'def trampoline_push(z, vz, k=5000.0, c=50.0):\n    sink = -z\n    if sink <= 0:\n        return 0.0                        # not touching: no force at all\n    return max(k * sink - c * vz, 0.0)    # spring + damper, but it can never pull',
      names: [['z, vz', 'the foot height {{y}} and its speed {{vy}}'], ['sink', '{{ground - y}}'], ['k, c', '{{K}}, {{C}}']],
      check: '{{contact_force(-0.001, 0.0, 0.0)}} gives **(0.0, 20.0)** (it may print −0.0). {{contact_force(-0.001, 0.1, -0.2)}} gives **(−10.0, 60.0)**: sinking adds damping. {{contact_force(-0.001, 1.0, 0.0)}} gives **(−16.0, 20.0)**: the grip wanted −100 but is capped at 0.8 × 20. {{contact_force(0.01, 0.0, 0.0)}} gives **(0.0, 0.0)**.',
      hints: ['{{f = -CT * vx}} then {{f = min(max(f, -mu * n), mu * n)}}.'],
      mistakes: [['**The third example gives −100**', 'You forgot the cap: friction can never be more than μ × n.'], ['**A negative normal force when a foot lifts fast**', 'The {{max(..., 0.0)}} is missing: a floor pushes, it never pulls.']],
    },
    {
      task: 'Write {{slide_angle(mu, mass=2.0, dt=0.005, tilt_rate=0.5)}}: the angle where a box starts to slide.',
      goal: 'The guide\'s test: tilt a ramp slowly (0.5° every second) under a 2 kg box and find the angle where it starts to slide. Theory says arctan μ: **30.96°** for μ = 0.6.',
      how: [
        'Tilt **gravity**, not the floor: in the ramp\'s own frame the floor stays at y = 0, and gravity pulls g sin θ along it (x) and g cos θ into it (−y).',
        'Start the box at rest, already sunk to where the spring holds it: y = −mass × 9.81 ÷ K.',
        'Each step: {{f, n = contact_force(y, vx, vy, mu=mu)}}. If {{n > 0 and abs(f) >= mu * n}}, the grip has hit its limit: return the angle in degrees.',
        'Otherwise kick then move, in x and in y: speeds first from the forces, then places from the new speeds.',
      ],
      where: '**src/contact.py**, under {{contact_force}}.',
      pattern: "def hill_moment(dt=0.01):\n    t, v = 0.0, 0.0\n    while t < 60:\n        a = np.radians(1.0 * t)               # the hill steepens 1 degree per second\n        acc = 9.81 * np.sin(a) - 0.3 * v      # gravity along the hill, minus air drag\n        if acc > 2.0:\n            return np.degrees(a)              # the moment you were waiting for\n        v += acc * dt\n        t += dt",
      names: [['a', 'the tilt: {{np.radians(tilt_rate * t)}}'], ['acc > 2.0', 'the friction test: {{n > 0 and abs(f) >= mu * n}}'], ['acc, v', 'two of each: along (x) and across (y)']],
      check: '{{slide_angle(0.6)}} gives **30.9725** and {{slide_angle(0.8)}} gives **38.6675**. The lesson\'s arctan μ: 30.9638 and 38.6598.',
      hints: ['Two accelerations: along, {{f / mass + 9.81 * np.sin(tilt)}}; across, {{n / mass - 9.81 * np.cos(tilt)}}.', '{{vx += (f / mass + 9.81 * np.sin(tilt)) * dt}}, {{vy += (n / mass - 9.81 * np.cos(tilt)) * dt}}, {{x += vx * dt}}, {{y += vy * dt}}, {{t += dt}}. Loop {{while t < 90 / tilt_rate:}} and {{return None}} after it.'],
      mistakes: [
        ['**About 14.77° whatever μ is**', 'You tested the speed ({{vx > 0.05}}). This floor\'s grip is a damper, so a box that is held still **creeps**: about m g sin θ ÷ CT = 0.098 m/s at 30°, before any real slip. Test the friction limit, as the task says.'],
        ['**It returns 0.0 straight away**', 'You dropped {{n > 0}}. Off the floor f and n are both 0, and 0 ≥ 0 is True.'],
        ['**It returns None**', 'Degrees went into {{np.sin}}. Use {{np.radians(tilt_rate * t)}}.'],
      ],
    },
    {
      task: 'Make **tests/test_contact.py** with the guide\'s friction test and one for μ = 0.8, then run them.',
      goal: 'Lock the result in: μ = 0.6 must slide at 30.96° and μ = 0.8 at 38.66°, each within one degree.',
      how: [
        'The first test is the guide\'s, pasted as it is. The second is the same with μ = 0.8 and arctan 0.8 = 38.66°.',
        'Plain {{pytest}} runs every test file: 2 physics + 2 contact = 4.',
      ],
      where: '**tests/test_contact.py** (new). Run from the project folder.',
      pattern: 'from src.contact import slide_angle\n\ndef test_block_slides_at_the_friction_angle():\n    # Verified: arctan(0.6) = 30.96 degrees\n    assert abs(slide_angle(mu=0.6) - 30.96) < 1.0\n\ndef test_rubber_slides_later():\n    # Verified: arctan(0.8) = 38.66 degrees\n    assert abs(slide_angle(mu=0.8) - 38.66) < 1.0',
      patternNote: 'Pure setup: copy it.',
      check: '{{pytest tests/test_contact.py}}: **2 passed**. Plain {{pytest}} runs every file: **4 passed**.',
    },
    {
      task: 'Print the difference from arctan μ in degrees, for μ = 0.4, 0.6 and 0.8.',
      goal: 'The guide asks for the difference in degrees. A tiny difference says your floor is right; out by five degrees means the push is wrong.',
      how: [
        'Loop over μ = 0.4, 0.6, 0.8 and print your angle, {{np.degrees(np.arctan(mu))}}, and the difference with a sign ({{:+.4f}}).',
        'Then try {{tilt_rate=2.0}}, four times faster, for μ = 0.6: the box needs time to speed up, so it shows up a little late.',
      ],
      where: 'Bottom of **src/contact.py**, under {{if __name__ == \'__main__\':}}. Run {{python -m src.contact}}.',
      pattern: "for k in [1, 2, 3]:\n    print(f'{k}: {k**2:.4f} vs {k**3:.4f}, difference {k**3 - k**2:+.4f}')",
      names: [['k', '{{mu}}, looping over 0.4, 0.6, 0.8'], ['k**2', '{{slide_angle(mu)}}'], ['k**3', '{{np.degrees(np.arctan(mu))}}']],
      check: 'μ 0.4: **21.8125** vs 21.8014 (+0.011°); μ 0.6: 30.9725 vs 30.9638 (+0.009°); μ 0.8: 38.6675 vs 38.6598 (+0.008°). Tilting 4 times faster ({{tilt_rate=2.0}}) gives **31.00** for μ 0.6. All far inside one degree.',
      mistakes: [['**Out by five degrees or more**', 'The guide\'s warning: the normal force is wrong. Check the cos θ part of gravity and that n uses the depth, not y.']],
    },
    GIT('Step 3: spring floor and Coulomb friction pass'),
  ],
  // Step 4 (page 4): drive it by hand and watch it fall
  [
    {
      task: 'Add the creature\'s physics constants, {{feet_of(s)}} and {{start_state()}} to **rigid.py**.',
      goal: 'The creature needs a **state**: where the torso is, how it is tilted, how fast those change, and its 8 joint angles. {{start_state()}} gives the standing pose, with all four feet exactly on the floor.',
      how: [
        'The model: the legs weigh nothing and their mass rides in the torso (all **16 kg**). Each joint motor pulls its angle towards a target with a short lag, TAU = 0.05 s.',
        'The torso turns like a box: I_TORSO = mass × (length² + thickness²) ÷ 12 = 16 × (0.64 + 0.01) ÷ 12 = **0.8667** kg m².',
        'State keys: {{x, y, pitch, vx, vy, spin, q}} (q holds the 8 angles), {{t}}, and {{feet}}: a 4 × 2 array of foot (x, y) from {{feet_of(s)}}. Start at y = HIP_HEIGHT, everything else 0.',
        '{{feet}} needs the rest of the dictionary, so fill it last. More constants: {{DT = 0.005}}, {{TAU = 0.05}}, {{FALL_HEIGHT = 0.3}}.',
      ],
      where: '**src/rigid.py**, under the pendulum code. Add {{from src.contact import contact_force, MU}} to the imports.',
      pattern: "def start_cart():\n    s = {'x': 0.0, 'v': 0.0, 't': 0.0}\n    s['wheels'] = wheels_of(s)    # needs the dictionary, so it comes last\n    return s",
      names: [['start_cart', 'your {{start_state}}'], ['wheels_of', 'your {{feet_of}}: it loops over the 4 legs calling {{leg_points}} and keeps the foot']],
      check: '{{I_TORSO}} is **0.8667** kg m². {{start_state()[\'feet\']}} is **[[0.3, 0], [0.3, 0], [−0.3, 0], [−0.3, 0]]**. **py/view.py** can now use {{start_state()}} instead of the hand-made dictionary.',
      hints: ["{{feet = np.zeros((4, 2))}}, then for each i: {{feet[i] = leg_points(s['x'], s['y'], s['pitch'], s['q'][2*i], s['q'][2*i + 1], HIP_X[i])[2]}}."],
    },
    {
      task: 'Write {{step_creature(s, target, dt=DT, mu=MU)}}: one 5 ms step of the whole creature.',
      goal: 'The heart of the simulator. In one step the motors move the joints, the feet press on the floor, the floor pushes back, and those pushes move and turn the torso. It returns a **new** state dictionary.',
      how: [
        "Motors: {{q = s['q'] + (target - s['q']) * dt / TAU}}. Then the feet from the new q: copy s, put q in, call {{feet_of}}.",
        "Foot speeds: (new feet − {{s['feet']}}) ÷ dt. Per foot, {{fx, fy = contact_force(foot y, foot vx, foot vy, mu=mu)}}, and add them all up.",
        'Torque about the torso centre: rx × fy − ry × fx, with (rx, ry) from the centre to the foot. Friction pushes sideways at a foot below the centre, so it turns the torso too.',
        'Kick then move, for x, y and pitch: forces ÷ 16 kg (minus G for y), torque ÷ I_TORSO. Keep {{q}}, {{t + dt}} and the new {{feet}} in the result.',
      ],
      where: '**src/rigid.py**, under {{start_state}}.',
      pattern: "def step_plank(s, dt):\n    ends = ends_of(s)                          # 2 x 2: where the ends are now\n    vel = (ends - s['ends']) / dt              # how fast they moved since the last step\n    fy_total, torque = 0.0, 0.0\n    for i in range(2):\n        fy = push(ends[i, 1], vel[i, 1])\n        fy_total += fy\n        torque += (ends[i, 0] - s['x']) * fy   # force times sideways distance\n    vy = s['vy'] + (fy_total / MASS - G) * dt  # kick ...\n    spin = s['spin'] + torque / I * dt\n    return {'x': s['x'], 'y': s['y'] + vy * dt, 'vy': vy,      # ... then move\n            'pitch': s['pitch'] + spin * dt, 'spin': spin, 'ends': ends}",
      names: [['ends', 'your {{feet}}, from {{feet_of}} with the new q'], ['push', '{{contact_force}}, which gives a sideways fx too'], ['MASS, I', '{{TOTAL_MASS}}, {{I_TORSO}}']],
      check: 'From {{start_state()}} with all targets 0.2, one step gives q **0.02**, y **0.79975475**, vy **−0.04905**: only gravity, because the feet started exactly at 0 and were not yet pushing. 400 steps with targets {{np.zeros(8)}}: y **0.798038**, x and pitch exactly **0**: sunk **1.962 mm** = 16 × 9.81 ÷ (4 × 20,000).',
      hints: ['The torque line has two parts because friction pushes sideways at a foot below the centre: {{torque += rx * fy - ry * fx}} with {{rx = feet[i, 0] - s[\'x\']}} and {{ry = feet[i, 1] - s[\'y\']}}.', "{{vx = s['vx'] + fx_total / TOTAL_MASS * dt}}, {{vy = s['vy'] + (fy_total / TOTAL_MASS - G) * dt}}, {{spin = s['spin'] + torque / I_TORSO * dt}}, then x, y, pitch each + its speed × dt."],
      mistakes: [
        ['**It shoots into the air after a few steps**', 'The new state still holds the **old** feet, so every foot speed is measured from the very first step. Return {{\'feet\': feet}}.'],
        ['**Standing, it sinks 7.85 mm**', 'Only one foot is pushing: the {{+=}} became {{=}} inside the loop.'],
      ],
    },
    {
      task: 'Write {{fallen(s)}} and {{walk(controller, seconds=5.0, dt=DT)}}: run the creature for 5 s.',
      goal: 'A walk is many steps, with a **controller** choosing the 8 target angles every step. It stops early if the creature falls, and returns (distance, fell, steps). The steps are the honest cost you will add up in step 6.',
      how: [
        'A controller is any function that takes the state and returns 8 target angles.',
        "Fallen: the torso centre is below FALL_HEIGHT (0.3 m) or tilted more than 1 rad (57°): {{s['y'] < FALL_HEIGHT or abs(s['pitch']) > 1.0}}.",
        '5 s at 5 ms is {{int(round(seconds / dt))}} = 1,000 steps. The distance is the final x, since it starts at 0.',
      ],
      where: '**src/rigid.py**, under {{step_creature}}.',
      pattern: "def roll(push, seconds=5.0, dt=0.01):\n    s = start_cart()\n    n = int(round(seconds / dt))\n    for k in range(n):\n        s = step_cart(s, push(s), dt)\n        if s['x'] > 10:              # off the table\n            return s['x'], True, k + 1\n    return s['x'], False, n",
      names: [['roll', 'your {{walk}}'], ['push(s)', '{{controller(s)}}'], ['step_cart', '{{step_creature}}'], ["s['x'] > 10", '{{fallen(s)}}']],
      check: '{{walk(lambda s: np.zeros(8))}} gives **(0.0, False, 1000)**: 5 s of standing still.',
    },
    {
      task: 'Write {{sine_controller(amp_hip, amp_knee, freq, phases, knee_lag=np.pi/2)}}.',
      goal: 'The simplest way to move legs: each hip swings back and forth as a sine wave, and each knee follows a quarter swing later. You choose the size (amplitude), the speed (frequency) and the timing of each leg (phase).',
      how: [
        'It is a function that makes and returns another function: the inner one, the controller, still sees the numbers you gave the outer one.',
        'Hip of leg i: amp_hip × sin(2π f t + phase i). Its knee: amp_knee × sin(the same + knee_lag), with knee_lag = π/2, a quarter swing.',
        '{{phases}} has one number per leg, FL, FR, BL, BR, in radians. All 0: all legs together. (0, π, π, 0): diagonal pairs, a trot.',
      ],
      where: '**src/rigid.py**, under {{walk}}.',
      pattern: 'def make_blinker(rate):\n    def blink(s):                                    # the function you give away\n        return np.sin(2 * np.pi * rate * s[\'t\']) > 0  # it can still see rate\n    return blink',
      names: [['make_blinker', 'your {{sine_controller}}'], ['blink', 'the controller it returns: 8 angles in joint order'], ['rate', '{{amp_hip, amp_knee, freq, phases, knee_lag}}']],
      check: "{{walk(sine_controller(0.2, 0.0, 2.5, (0, 0, 0, 0)))}}: **0.281 m**, not fallen: all four legs together, a small hop. {{(0.2, 0.2, 1.0, (0, 0, 0, 0))}}: falls after **262** steps (1.31 s) at −0.731 m. {{(0.3, 0.3, 1.0, (0, np.pi, np.pi, 0))}}: **0.000 m**: it trots on the spot.",
      hints: ["{{out = np.zeros(8)}}; for each leg {{ph = 2 * np.pi * freq * s['t'] + phases[i]}}, {{out[2*i] = amp_hip * np.sin(ph)}}, {{out[2*i + 1] = amp_knee * np.sin(ph + knee_lag)}}."],
    },
    {
      task: 'Make {{python py/view.py --manual}}: the creature moving live, with five sliders.',
      goal: 'Feel how hard walking is: watch the creature live, with the time and distance on screen, and turn five sliders (hip size, knee size, frequency, right-legs phase, back-legs phase) while it moves.',
      how: [
        'Each tick (20 ms) takes 4 steps of {{step_creature}}: 4 × 0.005 s = 20 ms, so it runs at real speed.',
        'Read the slider values inside {{tick}}, every frame, so a change takes effect at once.',
        'Slider ranges: amplitudes 0 to 0.8 rad, frequency 0.5 to 4 Hz, phases 0 to 360°. Phases for FL, FR, BL, BR: {{(0, right, back, back + right)}}, in radians. Stop stepping once {{fallen(s)}}.',
        '{{p.add_key_event(\'r\', restart)}} puts {{start_state()}} back for a fresh try.',
      ],
      where: '**py/view.py**, a new {{elif \'--manual\' in sys.argv:}} branch in the main block.',
      pattern: "knobs = {'speed': 1.0}\np.add_slider_widget(lambda v: knobs.update(speed=v), [0.0, 3.0], value=1.0, title='speed',\n                    pointa=(0.02, 0.9), pointb=(0.3, 0.9))\nball = {'x': 0.0}\ndef tick(k):\n    ball['x'] += knobs['speed'] * 0.02                 # read the slider every frame\n    p.add_mesh(pv.Sphere(radius=0.1, center=(ball['x'], 0, 0.1)), name='ball')\n    p.add_text(f\"x = {ball['x']:.2f} m\", name='info')\np.add_timer_event(max_steps=100_000, duration=20, callback=tick)",
      names: [['knobs', 'one dictionary holding your five slider values'], ['speed', 'each of the five sliders, each at its own height on screen'], ['ball', 'your state s: 4 steps of {{step_creature}} with targets from {{sine_controller(...)(s)}}, then {{draw(p, s)}}']],
      check: 'With both amplitudes at 0 it stands still. Hip 0.6, knee 0, 3 Hz, right 180°, back 0° may run 3 m forwards or 3 m backwards: restart with **r** a few times and the tiny differences in timing change it. Most other settings shuffle on the spot or fall.',
      mistakes: [['**The window freezes**', 'You ran the whole walk inside one tick. One tick = 4 steps, then return.'], ['**The sliders do nothing**', 'You read the slider values once, before the timer. Read {{knobs}} inside {{tick}}.']],
    },
    {
      task: 'Find a gait by hand and measure it honestly with {{nudged(...)}}: your **baseline**.',
      goal: 'The number your learned controller has to beat. One run is not enough: this creature is **chaotic**, so a change of 1e-12 in a setting can turn 3 m forwards into 2.5 m backwards. Take the **median** of 5 nudged runs instead, and count the falls.',
      how: [
        'Nudge the hip amplitude by 0, 1, 2, 3, 4 × 1e-12: five runs that should be the same, but are not.',
        'The median is the middle of the five when sorted: one lucky run cannot pull it up.',
        'Try a few gaits with the sliders and with {{nudged}}; write your best median, its falls and its five settings in **figures/baseline.txt**.',
      ],
      where: 'A function {{nudged(amp_hip, amp_knee, freq, phases, n=5)}} in **src/rigid.py**, under {{sine_controller}}.',
      pattern: "runs = [walk(sine_controller(a + k * 1e-12, b, f, ph)) for k in range(5)]\nprint(np.median([r[0] for r in runs]), sum(r[1] for r in runs), 'fell')",
      names: [['a, b, f, ph', '{{amp_hip, amp_knee, freq, phases}}'], ['range(5)', '{{range(n)}}']],
      check: 'The 3 Hz pace: single runs **3.17, −2.53, 1.81, −3.15, −2.73 m**, median **−2.53 m**. Over 180 slider settings (5 frequencies, 3 hip and 3 knee amplitudes, 4 phase patterns) the best median was only **0.887 m** (2 Hz, hip 0.6, knee 0.3, back legs half a cycle behind the front), and all 5 of its runs fell. That is the number to beat: below a metre.',
      mistakes: [
        ['**A gait gives 3.17 m, then −2.53 m after a change that should not matter**', 'Not a bug: this creature is **chaotic** for many gaits. {{(0.6, 0.0, 3.0, (0, np.pi, 0, np.pi))}} goes 3.17 m, but with the hip amplitude 0.6 + 1e-12 it goes −2.53 m, and with + 3e-12, −3.15 m. A single run of such a gait is luck: that is why you take the median.'],
        ['**It walks easily and never falls**', 'The guide says: then the creature is too stable to be interesting. Narrow the torso or shorten the legs.'],
      ],
    },
    GIT('Step 4: hand-driven gait and baseline'),
  ],
  // Step 5 (page 5): write the controller and check its gradients
  [
    {
      task: 'Start a class {{Policy(sizes, seed=0)}} in **policy.py**: one weight matrix and bias per layer.',
      goal: 'The controller will be a small neural network: 8 numbers in (what the creature senses), 16 hidden neurons, 4 numbers out (target angles). This card makes its **212** numbers.',
      how: [
        'A weight matrix has one row per neuron and one column per input: (16, 8), then (4, 16).',
        'Random start, scaled by 1 ÷ √(inputs), so no neuron starts squashed flat. The biases start at 0.',
        'Use exactly {{rng = np.random.default_rng(seed)}} and this order: the check numbers depend on it.',
        '8 × 16 + 16 + 16 × 4 + 4 = **212** numbers.',
      ],
      where: '**src/policy.py**, under the two {{sys.path}} lines from **view.py** (they let you run this file directly later) and {{import numpy as np}}.',
      pattern: 'rng = np.random.default_rng(7)\nlayers = [3, 5, 2]\nmats = [rng.normal(0.0, 1.0 / np.sqrt(n_in), (n_out, n_in))\n        for n_in, n_out in zip(layers[:-1], layers[1:])]\nprint([m.shape for m in mats])       # [(5, 3), (2, 5)]: one row per neuron, as in the lesson',
      names: [['7', '{{seed}}'], ['layers', '{{sizes}}'], ['mats', '{{self.weights}}']],
      patternNote: 'In the class: {{def __init__(self, sizes, seed=0):}}, the rng, {{self.weights}} = that list, and {{self.biases = [np.zeros(n_out) for n_out in sizes[1:]]}}.',
      check: '{{Policy(sizes=[8, 16, 4], seed=1)}}: weight shapes **[(16, 8), (4, 16)]**, {{weights[0][0, 0]}} is **0.122182**, and 8 × 16 + 16 + 16 × 4 + 4 = **212** numbers, the lesson\'s count.',
    },
    {
      task: 'Add {{forward(self, x)}}: run the network on many examples at once.',
      goal: 'Run the network on a whole batch: x holds **one example per row**, shape (examples, 8), and the answer has shape (examples, 4). Keep every layer\'s output in {{self.acts}}: backpropagation needs them.',
      how: [
        'The lesson wrote {{W @ x}} for one example as a column. With examples as rows it is {{x @ W.T}}: the same numbers.',
        'Each layer: {{a = np.tanh(a @ W.T + b)}}. tanh squashes every value into −1 to 1.',
        '{{self.acts = [x]}} first, then append each layer\'s output: three arrays for two layers. Return the last one.',
      ],
      where: '**src/policy.py**, inside {{Policy}}.',
      pattern: '# one layer, many examples at once: rows are examples\nx = np.ones((6, 3))              # 6 examples, 3 inputs each\nW, b = np.ones((5, 3)), np.zeros(5)\nh = np.tanh(x @ W.T + b)          # (6, 3) @ (3, 5) -> (6, 5)\nprint(h.shape)',
      names: [['x', 'the running value a, which starts as your x'], ['W, b', 'each pair from {{zip(self.weights, self.biases)}}'], ['h', 'the new a, appended to {{self.acts}}']],
      check: '{{Policy([8, 16, 4], seed=1).forward(np.zeros((6, 8)))}} is all zeros with shape **(6, 4)** (biases 0, tanh 0 = 0). {{self.acts}} then holds three arrays: (6, 8), (6, 16), (6, 4).',
      mistakes: [['**ValueError: matmul: ... size 8 is different from 16**', 'You wrote {{x @ W}}. W is (16, 8): turn it round with {{W.T}}.']],
    },
    {
      task: 'Add {{loss(self, x, y)}}: the squared miss, averaged over every number.',
      goal: 'To check gradients you need one number to take them of: how far the outputs are from some targets y, squared and averaged over all 6 × 4 = 24 numbers.',
      how: [
        'Run {{forward}}, subtract y, square, and take {{np.mean}} over the whole array.',
        'A mean, not a sum: that is where {{backward}}\'s {{/ out.size}} will come from.',
      ],
      where: '**src/policy.py**, inside {{Policy}}.',
      check: "With the test's numbers, {{rng = np.random.default_rng(0)}}, {{x = rng.normal(0.0, 1.0, (6, 8))}}, {{y = rng.normal(0.0, 1.0, (6, 4))}}: {{Policy(sizes=[8, 16, 4], seed=1).loss(x, y)}} is **1.340052**.",
      hints: ['{{return np.mean((self.forward(x) - y) ** 2)}}'],
    },
    {
      task: 'Add {{backward(self, x, y)}}: backpropagation by hand, one gradient per layer.',
      goal: 'For every weight: how fast the loss rises when that weight goes up. Return a list with one gradient array per layer, each the **same shape as its W**, and keep the bias gradients in {{self.bias_grads}}.',
      how: [
        'Run {{forward}} first so {{self.acts}} is filled. Start from the slope of the mean square: {{d = 2 * (out - y) / out.size}}, with out the last layer\'s output.',
        'For each layer, right to left ({{for layer in reversed(range(len(self.weights))):}}): go back through tanh by multiplying d by 1 − out², the lesson\'s 1 − tanh².',
        'The weight gradient is that signal times what came into the layer, {{d.T @ x}}, which has the shape of W. The bias gradient is d summed over the examples.',
        'Then send the signal back with {{d @ W}}: that is where the layer before starts.',
      ],
      where: '**src/policy.py**, inside {{Policy}}.',
      pattern: '# ONE layer, out = tanh(x @ W.T + b), loss = mean((out - y)**2)\nout = np.tanh(x @ W.T + b)\nd = 2 * (out - y) / out.size     # slope of the mean square for every output number\nd = d * (1 - out ** 2)           # back through tanh (the lesson\'s 1 - tanh^2)\ngW = d.T @ x                     # (5, 6) @ (6, 3) -> (5, 3), the shape of W\ngb = d.sum(axis=0)               # the shape of b\nd = d @ W                        # the signal sent back to the layer before',
      names: [['x', 'what came into this layer: {{self.acts[layer]}}'], ['out', 'what came out of it: {{self.acts[layer + 1]}}'], ['W', '{{self.weights[layer]}}'], ['gW, gb', '{{grads[layer]}}, {{self.bias_grads[layer]}}']],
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
      patternNote: 'Pure setup: paste the guide\'s test code as it is. It nudges 20 random weights both ways and compares with your {{backward}}.',
      check: '**1 passed**: the worst of the 20 checked weights differs by about **1.5e-10**, far inside 1e-6. Plain {{pytest}}: **5 passed**. (Pasted before {{backward}} existed it shows **1 failed**, AttributeError: \'Policy\' object has no attribute \'backward\'.)',
      mistakes: [['**It fails by about 0.01 to 0.3**', 'A missing piece of the chain: usually the {{(1 - a**2)}} of one layer, or d not passed back with {{d @ W}}.']],
    },
    {
      task: 'Draw the V: the finite-difference error against the step h, and mark your chosen h.',
      goal: 'The guide asks you to choose the finite-difference step h from the bottom of the error curve, not by guessing. Too big an h loses to truncation, too small loses to rounding: on log–log axes the error makes a **V**.',
      how: [
        'The exact value is your {{backward}}\'s {{grads[0][0, 0]}}. The estimate is the central difference [f(w + h) − f(w − h)] ÷ 2h.',
        'f(w) means: set that weight to w, return {{pol.loss(x, y)}}, and put the weight back afterwards.',
        'h from 1e-1 down to 1e-12 is {{10.0 ** -np.arange(1, 13)}}. Mark your h with {{plt.axvline}} and save **figures/gradcheck.png**.',
      ],
      where: '**src/policy.py**, under {{if __name__ == \'__main__\':}} behind {{if \'--gradcheck\' in sys.argv:}}. Use the test\'s network, x and y. Run {{python src/policy.py --gradcheck}}.',
      pattern: "import matplotlib.pyplot as plt\nhs = 10.0 ** -np.arange(1, 13)\nerrs = [abs((f(w + h) - f(w - h)) / (2 * h) - exact) for h in hs]\nplt.loglog(hs, errs, 'o-')\nplt.xlabel('step h'); plt.ylabel('error')\nplt.savefig('figures/gradcheck.png')",
      names: [['w', 'the starting value of {{pol.weights[0][0, 0]}}'], ['exact', '{{grads[0][0, 0]}}'], ['f', 'a small function that sets the weight, gets the loss and restores it']],
      check: 'h = 1e-1: **2.2e-4**, 1e-3: **2.2e-8**, bottom at 1e-5 and 1e-6: **4.4e-12**, then up again: 1e-9: 3.2e-8, 1e-12: **3.7e-5**. The test\'s 1e-6 sits at the bottom.',
      mistakes: [['**No V, just a line going down**', 'You used the forward difference (f(w + h) − f(w)) ÷ h or never put the weight back. Central difference, and restore it.']],
    },
    GIT('Step 5: policy network and gradient check'),
  ],
  // Step 6 (page 6): teach it by evolution first
  [
    {
      task: 'Write {{sense(s)}} and {{targets(out)}}: what the network reads, and how its outputs become joint targets.',
      goal: 'The network needs numbers in and the creature needs 8 angles out. {{sense(s)}} turns the state into two rows of 8 numbers, one per side; {{targets(out)}} turns the (2, 4) answer into the 8 joint targets.',
      how: [
        'One network drives both sides: row 0 is the left side, row 1 the right, whose clock runs half a cycle behind (minus sin, minus cos).',
        "8 inputs per row: sin and cos of 2π × CLOCK_HZ × t (a clock beating 2.5 times a second), pitch, spin, {{y - HIP_HEIGHT}}, vx, then that side's front and back hip angles (left {{q[0], q[4]}}; right {{q[2], q[6]}}).",
        'Each answer row is [front hip, front knee, back hip, back knee]. {{targets}} puts them in joint order FL, FR, BL, BR and multiplies by ANGLE_SCALE = 0.6 rad: tanh gives −1 to 1, so at most 34°.',
      ],
      where: '**src/policy.py**, under the class. Import {{walk}}, {{HIP_HEIGHT}} and {{start_state}} from {{src.rigid}}. Constants: {{CLOCK_HZ = 2.5}}, {{ANGLE_SCALE = 0.6}}.',
      pattern: "ph = 2 * np.pi * 1.0 * t\nleft = [np.sin(ph), np.cos(ph), speed]\nright = [-np.sin(ph), -np.cos(ph), speed]      # the same clock, half a cycle later\nx = np.array([left, right])                    # shape (2, 3): two rows = two examples",
      names: [['1.0', '{{CLOCK_HZ}}'], ['t', "{{s['t']}}"], ['speed', 'your six other numbers: pitch, spin, height above the start, vx, and the two hip angles of that side']],
      check: '{{sense(start_state())}} is **[[0, 1, 0, 0, 0, 0, 0, 0], [−0, −1, 0, 0, 0, 0, 0, 0]]**. {{targets(Policy([8, 16, 4], seed=0).forward(sense(start_state())))}} is **[0.3043, −0.1164, −0.3043, 0.1164, −0.1115, −0.0148, 0.1115, 0.0148]**: the right side is exactly minus the left, because tanh is odd and the biases start at 0.',
      hints: ['{{t = np.empty(8)}}, {{t[0:2] = out[0, 0:2]}} (FL), {{t[4:6] = out[0, 2:4]}} (BL), {{t[2:4] = out[1, 0:2]}} (FR), {{t[6:8] = out[1, 2:4]}} (BR), {{return ANGLE_SCALE * t}}.'],
    },
    {
      task: 'Write {{controller(pol)}}, {{reward(distance, fell)}} and {{score(pol, seconds=5.0)}}.',
      goal: 'One number says how good a controller is: the **reward**. Here: metres forwards in 5 s, minus 5 if it fell. {{score}} runs one walk and returns (reward, distance, fell, steps).',
      how: [
        '{{controller(pol)}} is one line: {{return lambda s: targets(pol.forward(sense(s)))}}.',
        'The reward is the lesson\'s example without the energy part, with {{FALL_PENALTY = 5.0}} next to the other constants.',
        '{{score}} calls {{walk(controller(pol), seconds)}} and puts the reward in front of what it returns.',
      ],
      where: '**src/policy.py**, under {{targets}}.',
      pattern: 'def judge(lap_time, crashed):\n    return -lap_time - (60.0 if crashed else 0.0)',
      names: [['judge', 'your {{reward}}'], ['-lap_time', '{{distance}}: further is better, so no minus'], ['crashed, 60.0', '{{fell}}, {{FALL_PENALTY}}']],
      check: '{{score(Policy([8, 16, 4], seed=0))}} is **(−2.296, −2.296, False, 1000)**: an untrained network walks backwards 2.3 m. Seeds 1 to 4 give 0.62 m (fell), −2.72 m (fell), −1.06 m, 2.29 m (fell).',
    },
    {
      task: 'Add {{flat()}} and {{set_flat(v)}} to {{Policy}}: all 212 numbers as one vector, and back.',
      goal: 'Evolution nudges all 212 numbers at once, so it is easier to see them as one long vector. {{flat()}} lays them out in a row; {{set_flat(v)}} writes a row back into the arrays.',
      how: [
        'Weights first, then biases: {{self.weights + self.biases}} is one list of all 4 arrays.',
        '{{ravel}} flattens one array; {{np.concatenate}} joins them.',
        'To write back, cut the vector into pieces of each array\'s size and reshape. {{p[...] = ...}} writes **into** the array.',
      ],
      where: '**src/policy.py**, inside {{Policy}}.',
      pattern: 'parts = [np.ones((2, 3)), np.zeros(2)]\nv = np.concatenate([p.ravel() for p in parts])     # 8 numbers in a row\nk = 0\nfor p in parts:\n    p[...] = v[k:k + p.size].reshape(p.shape)       # [...] writes INTO the array\n    k += p.size',
      names: [['parts', '{{self.weights + self.biases}}']],
      check: '{{pol.flat().shape}} is **(212,)**. {{pol.set_flat(pol.flat())}} changes nothing. After {{pol.set_flat(np.zeros(212))}} every output is 0.',
      mistakes: [['**set_flat seems to do nothing**', 'You wrote {{p = v[...]}}: that only renames. {{p[...] = ...}} writes into the array.']],
    },
    {
      task: 'Write {{evolve(gens=40, pop=20, keep=5, sigma=0.1, seed=0, seconds=5.0)}} in **evolve.py**.',
      goal: 'The lesson\'s evolution strategy. Each generation: make 20 nudged copies of the centre, run each, and move the centre to a ranked average of the best 5. After each generation, run the centre once to see how far it walks. Return the trained policy and the learning curve.',
      how: [
        'Start: {{rng = np.random.default_rng(seed)}}, {{pol = Policy([8, 16, 4], seed=seed)}}, {{centre = pol.flat()}}. Draw one {{eps}} array per generation, before any run, from that one rng.',
        '{{run(c)}} means {{pol.set_flat(c)}} then {{score(pol, seconds)}}; rank by the reward, its first number.',
        'Add up the steps of **every** run, the centre\'s too: that is the honest cost.',
        'After each generation append (steps so far, centre distance, centre fell) to the curve. With {{verbose=True}}, print {{g, steps, round(distance, 2), fell}}.',
      ],
      where: '**src/evolve.py**: the two {{sys.path}} lines, {{import numpy as np}}, {{from src.policy import Policy, score}}.',
      pattern: 'eps = rng.normal(0, 1, (pop, n))\ncands = centre + sigma * eps\nscores = np.array([run(c) for c in cands])\nbest = np.argsort(scores)[::-1][:keep]\nshares = np.arange(keep, 0, -1) / (keep * (keep + 1) / 2)\ncentre = shares @ cands[best]',
      names: [['n', '212, {{centre.size}}'], ['run(c)', 'set the weights to c, then score; keep the reward and add the steps'], ['pop, keep, sigma', '20, 5, 0.1']],
      check: 'With {{verbose}} printing each generation: **0 10718 −1.6 False**, **1 23401 −0.63 True**, **2 38094 −0.64 False**. After 40 generations: **569,349** steps, and the centre went **4.868 m** but fell; generation 38 had reached 13.25 m. Seeds 1 to 4 end at **11.50, 14.34, 16.25, 11.48 m**, none falling. These are the reference run\'s digits: walking is chaotic (step 4), so any tiny difference in your arithmetic sends evolution down another path. Expect the same picture (most seeds past 10 m), not the same numbers.',
      mistakes: [['**The numbers differ from the check from generation 0**', 'Draw the random numbers in the same order: one {{eps}} array per generation, before any run, from the one {{rng}}.'], ['**It never improves**', 'You sorted the wrong way: {{np.argsort}} is smallest first. Reverse it with {{[::-1]}}.']],
    },
    {
      task: 'Make **evolve.py** runnable: train, print the time and the steps, save the policy and the curve.',
      goal: 'Train from the command line and keep the results: the wall-clock time, the simulated steps (the honest cost), the trained controller and the learning curve.',
      how: [
        '{{argparse}} reads options like {{--watch}} from the command line; {{args.watch}} is then True or False.',
        '{{t0 = time.time()}} before training; afterwards print the seconds and the steps (the last curve entry\'s first number).',
        "Save with {{np.save('runs/es_policy.npy', pol.flat())}} and plot centre distance against steps into **figures/es_curve.png**.",
        'The guide\'s size, 50 × a few hundred generations, is about **15 million** steps: a quarter of an hour or more on a laptop. 20 × 40 shows the same climb in under a minute.',
      ],
      where: 'Bottom of **src/evolve.py**, under {{if __name__ == \'__main__\':}}. Run {{python src/evolve.py}}.',
      pattern: "import argparse, time\nap = argparse.ArgumentParser()\nap.add_argument('--watch', action='store_true')\nap.add_argument('--gens', type=int, default=40)\nap.add_argument('--pop', type=int, default=20)\nargs = ap.parse_args()",
      patternNote: 'Pure setup for the options: copy it. Then train with {{evolve(gens=args.gens, pop=args.pop)}}.',
      check: 'It prints **569,349** simulated steps and roughly 30 to 60 s (your computer). The curve starts below 0 (−1.6 m after generation 0), reaches about 10 m around generation 20, with sudden dips where the centre fell.',
    },
    {
      task: 'Add {{--watch}}: replay the centre every 10 generations in 3D.',
      goal: 'See it learn: the centre at generations 0, 10, 20 and 30, walking in 3D, one window after another. First falling and going backwards, then bounding, then a stride that repeats.',
      how: [
        'In {{evolve}}, add an argument {{snapshots=None}}. When it is a list, append {{centre.copy()}} at the **start** of every 10th generation (0, 10, 20, 30).',
        "In **py/view.py**, write {{play(ctrl, seconds=5.0, title='')}}: the timer pattern of step 2 with the stepping of step 4 (4 steps per tick), the distance in a text, and the camera following it: {{p.camera.focal_point = to3d(s['x'], 0.5)}}.",
        'In **evolve.py**, {{from py.view import play}} and {{from src.policy import controller}}. Close each window to see the next.',
      ],
      where: '**py/view.py** for {{play}}; the main block of **src/evolve.py** for the replay.',
      pattern: "snaps = []\npol, curve = evolve(gens=args.gens, pop=args.pop, snapshots=snaps)\nif args.watch:\n    for g, v in zip(range(0, args.gens, 10), snaps):\n        pol.set_flat(v)\n        play(controller(pol), title=f'generation {g}')   # close the window for the next one",
      patternNote: 'This is your own main block: use it as it is.',
      check: '{{python src/evolve.py --watch}} (seed 0): generation 0 walks backwards (**−2.30 m**), generation 10 bounds forwards **5.53 m**, generation 20 falls after **0.78 m**, generation 30 runs **10.85 m** with a stride that repeats. Progress is not smooth.',
      mistakes: [['**No module named \'py.view\'; \'py\' is not a package**', '**py/__init__.py** is missing (step 1).'], ['**The camera loses the creature**', 'It runs off screen: in each tick set {{p.camera.focal_point = to3d(s[\'x\'], 0.5)}}.']],
    },
    GIT('Step 6: evolution strategy learns to walk'),
  ],
  // Step 7: Go further: policy gradient (teach it with gradients, and compare fairly)
  [
    {
      task: 'Install PyTorch (the CPU version is enough) and check it loads.',
      goal: 'You already have the network and its gradient check from step 5, and five evolution seeds with their curves (**runs/es_seed0.npy** ... and **runs/es_curve0.npy** ...) from step 7. This Go further adds a second way to train, a policy gradient, and checks your gradients against PyTorch.',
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
      task: 'Add {{--train --seeds 5}}: train the policy gradient with seeds 0 to 4, save every policy, and plot it with your five evolution curves on one axis of simulated steps, with the median and the spread.',
      where: 'The main block of **src/policy.py**. Run {{python src/policy.py --train --seeds 5}}. Evolution is not trained again: load the curves you saved in step 7 with {{np.load(f\'runs/es_curve{k}.npy\')}}.',
      pattern: "grid = np.linspace(0, 600_000, 61)\nruns = [np.interp(grid, steps_k, dist_k) for steps_k, dist_k in curves]   # each seed onto one grid\nmed = np.median(runs, axis=0)\nplt.plot(grid, med, label='method A')\nplt.fill_between(grid, np.min(runs, axis=0), np.max(runs, axis=0), alpha=0.3)",
      patternNote: 'Save the policies as **runs/pg_seed0.npy** ... ({{np.save(path, pol.flat())}}); Go further: unseen worlds loads them. Each seed stops at a different number of steps, so put every curve on one grid with {{np.interp}} before taking the median (step 7 did this for evolution alone). Print the median and the worst and best final distance of each method, and save **figures/compare.png**.',
      check: 'Evolution: median **11.50 m**, spread **4.87 to 16.25 m** (your step 7 numbers). Policy gradient: median **0.38 m**, spread **−0.32 to 5.80 m**. A few minutes for the five policy-gradient seeds. On the same budget, evolution wins clearly here; that is a result, not a failure. Your digits will differ (chaos again): compare your medians and spreads with these, not single runs.',
      mistakes: [['**You report 5.80 m for the policy gradient**', 'That is the best seed. The guide asks for the median and spread: a single best run is not a result.']],
    },
    GIT('Go further, policy gradient: policy gradient, PyTorch check and a fair comparison'),
  ],
  // Step 8: Go further: unseen worlds (change the world and see what it really learned)
  [
    {
      task: 'Give the world three new settings: a slope, steps in the floor, and the friction. Pass them from {{score}} through {{walk}} to {{step_creature}}.',
      goal: 'You already have five trained evolution controllers, **runs/es_seed0.npy** to **runs/es_seed4.npy**, from step 7. This Go further puts them on ground they never trained on.',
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
      check: 'Flat **11.50 m** (1/5 fell). Slope **9.55 m** (2/5 fell), a 17% drop. Steps **2.08 m** (**5/5 fell**), an 82% drop. Low friction **12.75 m** (0/5 fell): **better** than flat. That last one is a finding about the model: the grip comes mostly from the damper, so μ rarely matters. If you did Go further: policy gradient, its controllers give medians 0.38, 0.01, 0.13 and 0.33 m.',
    },
    {
      task: 'Train with random worlds and measure what it buys and what it costs on flat ground.',
      where: '**src/evolve.py**: {{random_world(rng)}} returns {{{\'slope_deg\': rng.uniform(-10, 10), \'step_height\': rng.uniform(0, 0.05), \'mu\': rng.uniform(0.45, 0.8)} }}; {{evolve(..., randomise=False)}} gives each candidate its own world; {{python src/evolve.py --seeds 5 --randomise}} saves **runs/dr_seed0.npy** ... instead of es_seed. **policy.py**: {{--eval --unseen}} prints a second table for them.',
      pattern: "for i in range(pop):\n    world = random_world(rng) if randomise else {}\n    r = score(pol, seconds, **world)",
      patternNote: 'Draw each world right before its run, after the generation\'s {{eps}}, from the same {{rng}}, so the numbers below repeat. The centre is still scored on flat ground.',
      check: 'Randomised controllers: flat **6.55 m** (2/5 fell), slope 0.27 m (4/5), steps 1.02 m (5/5), low friction 9.17 m (0/5). At this laptop budget the variety **cost 43%** on flat ground (11.50 → 6.55) and bought nothing on the unseen worlds: a harder task needs more generations. Report it as it is.',
    },
    GIT('Go further, unseen worlds: unseen worlds and randomised training'),
  ],
  // Step 9 (page 7): teach five creatures, watch the best walk, and write it up
  [
    {
      task: 'Make {{make test}} run every test.',
      goal: 'One short command that runs every check before you write anything up. The main path has **5** tests: 2 physics, 2 contact, 1 gradient.',
      how: [
        'A Makefile has a target name with a colon, then the command on the next line, which must start with a real **Tab**, not spaces.',
        'Git Bash has no {{make}} at first: {{winget install ezwinports.make}}, then close and reopen Git Bash.',
      ],
      where: 'A file **Makefile** in the project folder (no extension).',
      pattern: 'test:\n\tpython -m pytest -q',
      patternNote: 'Pure setup: copy it.',
      check: '{{make test}} prints **5 passed**: 2 physics, 2 contact, 1 gradient. (After Go further: policy gradient it is 6.)',
      mistakes: [['**Makefile:2: *** missing separator. Stop.**', 'Spaces instead of a Tab before {{python}}.'], ['**make: command not found**', 'Install it as above, or run {{python -m pytest -q}} directly: the same tests.']],
    },
    {
      task: 'Add {{--seeds 5}} to **evolve.py**: train seeds 0 to 4 and print the median and spread.',
      goal: 'One run of a chaotic walker is luck, as you saw in step 4. Train five times, with seeds 0 to 4, and report the **median** distance and the spread from worst to best. That is the honest result to set against your hand-tuned baseline of under a metre.',
      how: [
        'Loop {{for k in range(args.seeds):}} and call {{evolve(seed=k)}}. Each seed gives other random nudges, so a different walker.',
        "Save each one: {{np.save(f'runs/es_seed{k}.npy', pol.flat())}} and its curve {{np.save(f'runs/es_curve{k}.npy', np.array(curve, dtype=float))}}.",
        'A walker\'s distance is the middle number of its last curve entry. Print all five, the median ({{np.median}}), the worst and the best, and how many fell.',
        'Five seeds of 20 × 40 is about 2.7 million simulated steps: a few minutes.',
      ],
      where: 'The main block of **src/evolve.py**: {{ap.add_argument(\'--seeds\', type=int, default=0)}}, and the loop under {{if args.seeds:}}. Run {{python src/evolve.py --seeds 5}}.',
      pattern: "results = []\nfor k in range(5):\n    model, log = train(seed=k)\n    np.save(f'runs/model{k}.npy', model)\n    results.append(log[-1][1])          # the last entry's distance\nprint(np.round(results, 2), np.median(results), min(results), max(results))",
      names: [['train', '{{evolve}}'], ['model', '{{pol.flat()}}'], ['log', '{{curve}}, saved too']],
      check: 'Seeds 0 to 4 end at **4.87 (fell), 11.50, 14.34, 16.25, 11.48 m**: median **11.50 m**, spread **4.87 to 16.25 m**, 1 of 5 fell, **2,743,418** steps in all. Your baseline was **0.887 m**: the median goes about **13 times** as far. Your digits may differ (chaos), so compare medians, not single seeds.',
      mistakes: [['**You report 16.25 m**', 'That is the best seed. The median and spread are the result: a single best run is luck.'], ['**Seed 0 here differs from step 6**', 'It should not: {{evolve(seed=0)}} with the same defaults is the same run, 4.87 m. Check you did not change gens, pop or sigma.']],
    },
    {
      task: 'Plot the five learning curves as one median line with a shaded spread.',
      goal: 'The headline picture: distance against simulated steps for all five seeds, drawn as the median line with the band from the worst seed to the best shaded around it, in **figures/es_seeds.png**.',
      how: [
        'Each seed stopped at a different number of steps (503,492 to 584,514), so put every curve on one grid of steps with {{np.interp}} before taking the median.',
        'A grid of 61 points from 0 to 600,000 steps. Past a seed\'s end, {{np.interp}} holds its last value.',
        '{{np.median(runs, axis=0)}} is the middle seed at each grid point; {{fill_between}} shades from the minimum to the maximum.',
      ],
      where: 'The main block of **src/evolve.py**, after the seeds loop. Load each curve with {{c = np.load(f\'runs/es_curve{k}.npy\')}}: column 0 is steps, column 1 distance.',
      pattern: "grid = np.linspace(0, 600_000, 61)\nruns = [np.interp(grid, steps_k, dist_k) for steps_k, dist_k in curves]   # each seed onto one grid\nmed = np.median(runs, axis=0)\nplt.plot(grid, med, label='method A')\nplt.fill_between(grid, np.min(runs, axis=0), np.max(runs, axis=0), alpha=0.3)",
      names: [['curves', 'a list of {{(c[:, 0], c[:, 1])}}, one per seed'], ['method A', "{{'evolution, median of 5 seeds'}}"]],
      check: 'The median line stays below 9 m up to 320,000 steps, reaches **11.07 m** at 330,000, and ends at **11.50 m**; the band ends from **4.87 to 16.25 m**. Every seed first passed 10 m somewhere between generation 12 and 25.',
    },
    {
      task: 'Rerun the five walkers with half the time step, to check the gaits are not a simulator trick.',
      goal: 'The lesson\'s test for an exploit: change the simulator, not the controller. A real gait survives dt = 0.0025 s instead of 0.005 s; a trick that lives on the step size breaks.',
      how: [
        'Load each controller: {{pol = Policy([8, 16, 4]); pol.set_flat(np.load(path))}}.',
        'Run {{walk(controller(pol), 5.0, dt=0.0025)}}: twice as many steps for the same 5 s.',
        'Print the five distances and falls next to the ones from the last card.',
      ],
      where: 'The main block of **src/evolve.py**, behind {{--exploit}}. Run {{python src/evolve.py --exploit}}.',
      pattern: "for k in range(5):\n    m.set_flat(np.load(f'runs/model{k}.npy'))\n    print(k, test(m, step=0.01), test(m, step=0.005))",
      names: [['m', '{{pol = Policy([8, 16, 4])}}'], ['test(m, step=...)', '{{walk(controller(pol), 5.0, dt=...)}} with 0.005, then 0.0025']],
      check: 'At dt 0.005: 4.87 (fell), 11.50, 14.34, 16.25, 11.48 m. At dt 0.0025: **9.40, 9.68, 12.42, 16.16, 9.65 m**, none falling. The distances move (chaos again) but every gait still walks: not a step-size trick.',
    },
    {
      task: 'Add {{--play}} to **evolve.py** and watch your best walker go for 10 s in 3D.',
      goal: 'The finish: your best walker, seed 3 (16.25 m in 5 s), striding across the screen. Let it run for 10 s, twice as long as it ever trained for, to see whether it learned a stride that repeats or just a lucky lunge.',
      how: [
        'Add {{ap.add_argument(\'--play\', default=None)}}: a path to a saved controller. Load it into a {{Policy([8, 16, 4])}}.',
        'Print {{walk(controller(pol), 10.0)}} first, so you have the number as well as the picture.',
        'Then {{play(controller(pol), seconds=10.0, title=args.play)}}: your viewer from step 6, with the camera following.',
      ],
      where: 'The main block of **src/evolve.py**. Run {{python src/evolve.py --play runs/es_seed3.npy}}.',
      pattern: "ap.add_argument('--load', default=None)      # a path, or None when not given\nargs = ap.parse_args()\nif args.load:\n    model.set_flat(np.load(args.load))\n    print(test(model, 10.0))\n    show(model, 10.0)",
      names: [['--load', '{{--play}}'], ['model', '{{pol = Policy([8, 16, 4])}}'], ['test, show', '{{walk(controller(pol), ...)}} and {{play(controller(pol), ...)}}']],
      check: 'It prints **(34.78, False, 2000)**: 34.78 m in 10 s without falling, more than twice its 5 s distance, so the stride repeats. That is about **39 times** your hand-tuned 0.887 m. Seed 1 goes 26.03 m; seed 4 falls after 1,785 steps (8.9 s).',
      mistakes: [['**It walks off the screen**', 'The camera is not following: in each tick of {{play}} set {{p.camera.focal_point = to3d(s[\'x\'], 0.5)}}.']],
    },
    {
      task: 'Write a short README: the checks, the result, and its limits.',
      goal: 'One page someone else can read in two minutes: what you built, the numbers that prove the physics and the gradients are right, what evolution achieved, and what this does **not** say about real legs.',
      how: [
        '**Checks**: pendulum 1.41918 s vs 1.41850 s; energy drift 4e-7 over 10,000 steps; slide angles 30.97° and 38.67° vs 30.96° and 38.66°; gradient check worst 1.5e-10; **5 passed**.',
        '**Result**: link **figures/es_seeds.png**; median **11.50 m** over 5 seeds (spread 4.87 to 16.25 m) against the hand-tuned **0.887 m**; the best walker **34.78 m** in 10 s; every gait survives a halved step.',
        '**Limits**: rigid bodies, no muscles or tendons, point feet, no sensing delay, a reward you chose; and this model\'s own: a side view that cannot fall sideways, weightless legs, a grip that creeps, and a chaotic walk, so every distance is a median.',
        'One behaviour that surprised you, and whether it was a discovery or an exploit of your simulator.',
      ],
      where: '**README.md** in the project folder. Link **figures/es_seeds.png** and **figures/gradcheck.png**.',
      check: 'A README whose headline is the five-seed curve and **11.50 m** against **0.887 m**, with every check number above and a **Limits** section.',
    },
    GIT('Step 7: five seeds, the best walker and the README'),
  ],
];
