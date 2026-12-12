/**
 * Build tasks for Project 1 (Nobody Is Flying It), steps 1 to 5.
 * Each step's goal is split into small tasks: one change each, where to make it, a pattern to copy from,
 * a check, hints revealed one at a time, and the mistakes a real learner made on this exact step.
 * Numbers are checked in tests/v3viz.test.ts.
 */
import type { BuildTask } from '../legacy/curriculum.js';

export const LAND_TASKS: BuildTask[][] = [
  // Step 1: put a runway on the screen
  [
    {
      task: 'Make the project files: a folder **src** with three files inside: an empty {{__init__.py}}, {{scene.py}} and {{main.py}}.',
      where: 'Your project folder (the one with **.venv** in it).',
      check: 'In Git Bash, {{ls src}} lists **__init__.py  main.py  scene.py**.',
      hints: ['{{__init__.py}} stays empty forever. Its only job is to tell Python that **src** is a package other files can import from.', 'In Git Bash: {{mkdir src}}, then {{touch src/__init__.py src/scene.py src/main.py}}.'],
    },
    {
      task: 'At the very top of **scene.py**, write a comment saying what one unit means, then import Ursina.',
      where: '**src/scene.py**, lines 1 and 2.',
      pattern: '# UNITS: 1 unit = 1 metre. x = right, y = up, z = forward (runway runs along z).\nfrom ursina import *',
      patternNote: 'This one is pure setup, so you can copy it as it is.',
      check: 'Nothing to run yet. Every number you type from now on is in metres.',
    },
    {
      task: 'Write a function {{build_scene()}} that makes a big green ground and **returns it in a dictionary**.',
      where: '**src/scene.py**, under the import.',
      pattern: "def build_table():\n    top = Entity(model='cube', scale=(2, 0.1, 1), color=color.brown)\n    return {'top': top}",
      patternNote: 'A different object, same shape of code. Your ground is a flat **plane** model, 20,000 m wide (x) and 30,000 m long (z), with {{texture=\'grass\'}} and {{texture_scale=(100, 100)}} so the grass repeats instead of stretching.',
      check: 'Nothing to see yet: Ursina needs {{main.py}} to open a window.',
      hints: ['{{scale}} is (x, y, z). For a flat plane, y does not matter, so use 1.', "Your Entity has four settings: {{model='plane'}}, {{scale=(20000, 1, 30000)}}, {{texture='grass'}}, {{texture_scale=(100, 100)}}."],
      mistakes: [["**30,000 m long, why so long?**", 'Your aircraft will hang 11,449 m behind the runway in step 2. A shorter ground leaves it floating over empty background.']],
    },
    {
      task: 'Add a grey runway **45 m wide and 3,000 m long**, with its near end (the **threshold**) at z = 0. Put it in the dictionary too.',
      where: 'Inside {{build_scene()}}, before the {{return}}.',
      check: 'Still nothing to see yet. The runway goes from z = 0 to z = 3,000.',
      hints: ['Ursina puts the **middle** of an object at its position. A 3,000 m runway centred on z = 0 would run from −1,500 to +1,500.', 'To make it run from 0 to 3,000, its middle must be at z = **1,500**.', "{{runway = Entity(model='plane', scale=(45, 1, 3000), color=color.gray, position=(0, 0.1, 1500))}}, then add {{'runway': runway}} to the dictionary."],
      mistakes: [["**Error about a colour string, or 'gray' not working**", "Ursina colours are not text: write {{color.gray}}, not {{'gray'}}."], ['**Runway flickers against the grass**', 'The two surfaces are at almost the same height and the screen cannot decide which is in front (z-fighting). The 0.1 in y lifts the runway; task 6 fixes the rest.']],
    },
    {
      task: 'In **main.py**, start Ursina, build the scene, and run the app.',
      where: '**src/main.py**: the whole file is these few lines, in this order.',
      pattern: 'from ursina import *\nfrom src.scene import build_scene\n\napp = Ursina()        # always first: the window must exist before any Entity\nscene = build_scene()\n\napp.run()             # always last: nothing after this line runs',
      patternNote: 'Pure setup, copy it. The order matters.',
      check: 'Run {{python -m src.main}} from the project folder. A window opens with a green field and a grey strip.',
      mistakes: [
        ['**ModuleNotFoundError: No module named \'src\'**', 'You ran {{python src/main.py}}, or ran it from inside **src**. Run {{python -m src.main}} from the project folder.'],
        ['**An error about Entity before Ursina**', '{{app = Ursina()}} must come before {{build_scene()}}.'],
        ['**ground and runway are text, not objects**', '{{ground, runway = build_scene()}} on a dictionary gives you the two **keys** (the words). Keep the dictionary and open it by name: {{scene[\'runway\']}}.'],
      ],
    },
    {
      task: 'Add a camera you can orbit with the mouse, and tell the camera how near and far it can see.',
      where: '**src/main.py**, between {{build_scene()}} and {{app.run()}}.',
      pattern: 'ec = EditorCamera()\nec.target_z = -200            # zoom: 200 m behind the pivot (negative = behind)\ncamera.clip_plane_near = 5    # stops the runway flickering\ncamera.clip_plane_far = 50000 # lets you see 50 km',
      patternNote: 'Setup again: copy, then try other numbers.',
      check: 'Right-drag to orbit, scroll to zoom. The runway does not flicker.',
      hints: ['If it still flickers, raise {{clip_plane_near}} to 20. The bigger the near distance, the more precisely the screen can tell what is in front.'],
    },
  ],
  // Step 2: hang your aircraft on the approach
  [
    {
      task: 'Put two named numbers at the top of **scene.py**: the 3° glide slope and the 600 m starting height. Also import {{math}}.',
      where: '**src/scene.py**, under the imports, outside any function.',
      pattern: 'import math\n\nGLIDE_SLOPE_DEG = 3      # standard approach angle at real airports\nAPPROACH_HEIGHT = 600    # metres',
      patternNote: 'Names in capitals mean "a fixed number that never changes". Outside a function, every function in the file can use them.',
      check: 'Nothing to run yet.',
      mistakes: [['**Put them inside a function**', 'Then only that function can see them. Later steps need these numbers elsewhere.']],
    },
    {
      task: 'Start a function {{build_aircraft(size=5)}}. As its first job, **calculate** how far back the aircraft must be so the line down to the threshold slopes at 3°.',
      where: '**src/scene.py**, a new function above {{build_scene()}}.',
      check: 'Add {{print(distance)}} for one run. It prints about **11448.68**. Then delete the print.',
      hints: ['It is the triangle from the lesson: the height is **opposite** the 3° angle, the distance is **adjacent**. Which ratio has both? TOA.', 'tan 3° = 600 ÷ distance, so distance = 600 ÷ tan 3°.', '{{distance = APPROACH_HEIGHT / math.tan(math.radians(GLIDE_SLOPE_DEG))}}'],
      mistakes: [['**It prints about −4209**', 'You wrote {{math.tan(3)}}: Python read 3 as radians, not degrees. Wrap it: {{math.tan(math.radians(3))}}.']],
    },
    {
      task: 'Make the invisible **root** at that spot: 600 m up, and **behind** the threshold.',
      where: 'Inside {{build_aircraft}}, after the distance line.',
      check: 'Nothing visible yet: the root has no shape.',
      hints: ['Behind the threshold means **negative** z.', '{{root = Entity(position=(0, APPROACH_HEIGHT, -distance), scale=size)}}'],
      mistakes: [['**The aircraft appears past the runway**', 'You forgot the minus sign on distance.']],
    },
    {
      task: 'Give the root its parts: a body, two wings and a tail fin, all with {{parent=root}}. Nose along +z. Crude is fine.',
      where: 'Inside {{build_aircraft}}, after the root.',
      pattern: "body = Entity(parent=root, model='sphere', color=color.white, scale=(1.2, 1.2, 8))\nwing = Entity(parent=root, model='cube', color=color.light_gray, scale=(9, 0.1, 1.6), position=(0, -0.2, 0.3))\nfin  = Entity(parent=root, model='cube', color=color.gray, scale=(0.1, 1.8, 1.4), position=(0, 1.2, -3.3))",
      patternNote: 'The shape is not the lesson, so copy this or make your own. Positions are measured **from the root**, not the world.',
      check: 'Still need task 6 to see it.',
    },
    {
      task: 'End {{build_aircraft}} with {{return root}}. In {{build_scene()}}, call it and add the result to the dictionary as {{\'aircraft\'}}.',
      where: 'End of {{build_aircraft}}, and inside {{build_scene()}}.',
      hints: ["{{aircraft = build_aircraft()}}, then {{'aircraft': aircraft}} in the dictionary."],
    },
    {
      task: 'In **main.py**, put the camera\'s pivot on the aircraft so you start looking at it.',
      where: '**src/main.py**, after {{ec = EditorCamera()}}.',
      pattern: "ec.position = scene['aircraft'].position\nec.rotation_x = 30",
      check: 'Run it. The aircraft hangs in the sky. Zoom out and look forward and down: the runway is a thin grey strip far away. Look straight down: grass, not empty background.',
      mistakes: [['**Empty background under the aircraft**', 'The ground is not long enough. It must reach past z = −11,449: scale z of 30,000 covers −15,000 to +15,000.']],
    },
  ],
  // Step 3: make it fly towards the runway
  [
    {
      task: 'On paper first: the aircraft starts **11,449 m** from the threshold and flies at **70 m/s**. How many seconds until it gets there?',
      check: 'About **164 s** (11,449 ÷ 70 = 163.6). Keep this number: the program must agree with it.',
    },
    {
      task: 'Give the aircraft a short name in **main.py**, so you stop writing {{scene[\'aircraft\']}} everywhere.',
      where: '**src/main.py**, under {{scene = build_scene()}}.',
      pattern: "plane = scene['aircraft']",
      patternNote: 'Same object, shorter name. Use {{plane}} from now on.',
    },
    {
      task: 'Write an {{update()}} function that moves the plane forward (+z) at 70 m/s.',
      where: '**src/main.py**, above {{app.run()}}. Ursina calls it by itself, every frame.',
      pattern: 'def update():\n    ball.x += 2 * time.dt     # 2 m/s to the right',
      patternNote: 'Three things change for your plane: the object, the direction (z, not x) and the speed.',
      check: 'Run it. The plane glides slowly away from you towards the runway.',
      hints: ['{{time.dt}} is the seconds since the last frame. Speed × time = distance moved this frame.', '{{plane.z += 70 * time.dt}}'],
      mistakes: [['**IndentationError**', 'A {{def}} cannot be empty. Put the line inside it, indented 4 spaces.'], ['**The plane shoots off in a second**', 'You forgot {{* time.dt}}: it moved 70 m every **frame**, about 4,200 m/s.']],
    },
    {
      task: 'Make the camera follow the plane.',
      where: 'Inside {{update()}}, under the movement line.',
      check: 'The plane stays in the middle of the screen while the grass slides underneath.',
      hints: ['You already have the line that puts the pivot on the plane, near the top. Run once, it stays behind. Run every frame, it follows.', '{{ec.position = plane.position}} inside {{update()}}.'],
    },
    {
      task: 'Make the program time the flight: read the clock at the start, and when the plane reaches the threshold, print how long it took and pause.',
      where: '{{start = ...}} just above {{def update():}}; the check inside {{update()}}.',
      pattern: "start = time.time()          # clock time in seconds, read once\n\n# later, inside some function:\nif something >= limit:\n    print(f'took {time.time() - start} s')\n    application.pause()      # freeze, so it prints only once",
      check: 'Wait about three minutes. It prints roughly **162 to 164 s**, close to your paper answer.',
      hints: ['The threshold is z = 0. The plane starts at negative z and climbs towards it, so it has arrived when z is **0 or more**.', '{{if plane.z >= 0:}}'],
      mistakes: [['**It prints about 0 s straight away**', 'You wrote {{<= 0}}. The plane starts at −11,449, which is already ≤ 0. Flip it to {{>= 0}}.'], ['**It prints hundreds of lines**', 'You forgot {{application.pause()}}, so it prints on every frame after arriving.'], ['**About 1 s faster than paper**', 'Normal. Ursina\'s clock starts before your {{start}} line, so the first {{time.dt}} is a big jump. Step 10 fixes this properly.']],
    },
  ],
  // Step 4: switch gravity on
  [
    {
      task: 'Store the plane\'s two speeds **on the plane**, as attributes: forward {{vz}} = 70 and up {{vy}} = 0.',
      where: '**src/scene.py**, inside {{build_aircraft}}, right after the {{root = Entity(...)}} line.',
      pattern: 'thing.colour = "red"     # gives thing a new slot called colour',
      patternNote: 'The dot means "the ___ belonging to". Writing to a slot that does not exist yet creates it.',
      check: 'Nothing changes on screen yet.',
      hints: ['Two lines, both starting {{root.}}.', '{{root.vz = 70}} and {{root.vy = 0}}'],
      mistakes: [['**Made them function parameters instead**', 'A parameter disappears when the function returns. An attribute stays on the plane, so {{update()}} can read it every frame.'], ['**Used capitals (Vz)**', 'Capitals mean a number that never changes. These change every frame: use lowercase.']],
    },
    {
      task: 'In **main.py**, make the forward movement use {{plane.vz}} instead of the typed 70.',
      where: 'Your movement line in {{update()}}.',
      check: 'Run it. It flies exactly as before. Nothing should look different: you only changed where the number lives.',
      hints: ['Replace 70 with {{plane.vz}}.'],
    },
    {
      task: 'Switch gravity on: every frame, first change the **speed** {{vy}}, then move the **height** {{y}} with it.',
      where: 'Put {{g = 9.81}} above {{def update():}}. The two lines go inside {{update()}}.',
      pattern: 'speed = speed + acceleration * dt     # 1: speed changes\nposition = position + speed * dt      # 2: position moves',
      patternNote: 'This pair is the heart of every simulation you will write. Gravity points down, so it makes vy go down.',
      check: 'Run it. The plane curves downwards, slowly at first, then faster. It goes **through** the grass: that is task 4.',
      hints: ['Line 1 makes vy smaller by g × dt every frame. Line 2 is just like your z line, for y.', '{{plane.vy = plane.vy - g * time.dt}} then {{plane.y += plane.vy * time.dt}}'],
      mistakes: [['**Plane does not fall**', 'You changed vy but never used it. Add the y line.']],
    },
    {
      task: 'Stop the plane at the ground, and print the time it took and how fast it was falling.',
      where: 'Inside {{update()}}, a new {{if}} under your threshold check.',
      check: 'Paper says **11.06 s** and about **−108.5 m/s** (negative because it is going down). Expect about 10 s on your stopwatch (the 1 s head start again) and about **−107 to −108 m/s**.',
      hints: ['The ground is y = 0. Here it has hit when y is **0 or less**: {{<=}} is right this time.', "{{if plane.y <= 0:}} then set {{plane.y = 0}}, print the time and {{plane.vy}}, and pause."],
      mistakes: [['**The speed is right but the time is 1 s short**', 'Check: speed ÷ 9.81 gives the plane\'s own time, about 10.97 s. The gap to your stopwatch is the head start from the first {{time.dt}}.']],
    },
  ],
  // Step 5: draw the four forces
  [
    {
      task: 'Give the plane its mass: **2,200 kg**, as an attribute next to {{vz}} and {{vy}}.',
      where: '**src/scene.py**, inside {{build_aircraft}}.',
      check: 'For one run, print {{plane.mass * g}} at the top of **main.py**: **21582**, the weight in newtons. Then delete the print.',
      hints: ['{{root.mass = 2200}}'],
    },
    {
      task: 'Rewrite the vertical motion in three stages: **forces**, then **net force**, then **acceleration = net force ÷ mass**. The plane must fall exactly as before.',
      where: 'Top of {{update()}}. Replace your {{- g * time.dt}} line.',
      pattern: 'push = 100              # forces first (newtons)\nfriction = 30\nnet = push - friction    # net force: one direction counts positive\nacc = net / mass         # a = F / m\nspeed = speed + acc * dt',
      patternNote: 'Up counts positive. Lift pushes up, weight pulls down. Lift, thrust and drag are 0 for now.',
      check: 'Run it. Still about **11 s** and **−108 m/s**. Different numbers mean a bug.',
      hints: ['{{weight = plane.mass * g}}, {{lift = 0}}, {{net_up = lift - weight}}, {{ay = net_up / plane.mass}}.', 'Then {{plane.vy = plane.vy + ay * time.dt}}. **Plus**, because ay is already negative.'],
      mistakes: [['**The plane flies UP**', 'You wrote {{vy - ay * time.dt}}. ay is already negative (−9.81), and minus a minus is a plus. Add it: {{+ ay}}.'], ['**Used abs()**', 'It works now but breaks in step 6: when lift beats weight, ay is positive and the plane must climb, but {{- abs(ay)}} always pulls down. Keep the sign.']],
    },
    {
      task: 'Draw the weight as a red arrow under the plane: a thin box, child of the root, pointing down.',
      where: '**src/scene.py**, inside {{build_aircraft}}. Store it as {{root.weight_arrow}} so **main.py** can change it.',
      pattern: "root.lift_arrow = Entity(parent=root, model='cube', color=color.green,\n                         scale=(0.15, 3, 0.15), position=(0, 0.6 + 1.5, 0))",
      patternNote: 'This is the **lift** arrow, pointing up: its middle sits half its length (1.5) above the top of the body (0.6). Yours points down, so its middle goes below the bottom of the body.',
      check: 'Run it. A red stick hangs below the plane and moves with it.',
      hints: ['Down means negative y. Its middle goes at −(0.6 + 1.5).', "{{root.weight_arrow = Entity(parent=root, model='cube', color=color.red, scale=(0.15, 3, 0.15), position=(0, -2.1, 0))}}"],
    },
    {
      task: 'Make the arrow\'s length follow the real force: 1 unit of length for every **7,000 N**. Keep its top touching the plane.',
      where: 'Inside {{update()}}, after you work out the weight.',
      pattern: 'bar.scale_y = value / 7000          # longer for a bigger force\nbar.y = -(0.6 + bar.scale_y / 2)    # keep its top at the bottom of the body',
      check: 'The arrow is about **3.1** units long (21,582 ÷ 7,000 = 3.08). Make the lift and other arrows the same way; they are 0 for now.',
      mistakes: [['**Warnings about a singular transform, or a vanished arrow**', 'A scale of exactly 0 confuses the 3D engine. Use {{max(lift / 7000, 0.01)}} so a zero force draws a tiny stub.']],
    },
    {
      task: 'Save your work to Git.',
      where: 'Git Bash, in the project folder.',
      pattern: 'git add src/\ngit commit -m "Step 5: motion from forces, weight arrow"\ngit push',
      check: '{{git status}} afterwards says **nothing to commit**. **.venv** must never be added.',
    },
  ],
];
