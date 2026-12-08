/**
 * Lessons for Project 1 (Nobody Is Flying It), steps 1 to 10.
 * Each lesson is a short run of screens, one idea per screen, in this order where it fits:
 * everyday meaning → picture → the word → on the board → play with it → in code → your turn.
 * Numbers asked for are checked in tests/v3viz.test.ts.
 */
import type { Lesson, LessonScreen } from '../legacy/curriculum.js';

const ev = (title: string, text: string, svg?: string): LessonScreen => ({ kind: 'everyday', title, text, ...(svg ? { svg } : {}) });
const pic = (title: string, text: string, figure: string, params?: Record<string, number>): LessonScreen => ({ kind: 'picture', title, text, figure, ...(params ? { params } : {}) });
const svgPic = (title: string, text: string, svg: string): LessonScreen => ({ kind: 'picture', title, text, svg });
const word = (title: string, text: string): LessonScreen => ({ kind: 'word', title, text });
const board = (title: string, lines: string[], text?: string): LessonScreen => ({ kind: 'board', title, board: lines, ...(text ? { text } : {}) });
const play = (title: string, text: string, figure: string, params?: Record<string, number>): LessonScreen => ({ kind: 'play', title, text, figure, ...(params ? { params } : {}) });
const code = (title: string, text: string, snippet: string): LessonScreen => ({ kind: 'code', title, text, code: snippet });
const turnN = (ask: string, answer: number, tol: number, reveal: string): LessonScreen => ({ kind: 'turn', title: 'Your turn', ask, answer, tol, reveal });
const turnR = (ask: string, reveal: string): LessonScreen => ({ kind: 'turn', title: 'Your turn', ask, reveal });
const recall = (title: string, text: string): LessonScreen => ({ kind: 'recall', title, text });

/* Small drawings for the programming lessons. Colours read on the site's dark background. */
const S = (w: number, h: number, body: string) => `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px" role="img" xmlns="http://www.w3.org/2000/svg" font-family="ui-monospace,Menlo,monospace" font-size="14">${body}</svg>`;
const T = (x: number, y: number, t: string, fill = '#e6edf3', anchor = 'start', size = 14) => `<text x="${x}" y="${y}" fill="${fill}" text-anchor="${anchor}" font-size="${size}">${t}</text>`;
const R = (x: number, y: number, w: number, h: number, stroke = '#9d8cff', fill = 'rgba(157,140,255,.12)') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const A = (x1: number, y1: number, x2: number, y2: number, col = '#f0883e') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="2.5" marker-end="url(#ah)"/>`;
const DEFS = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#f0883e"/></marker></defs>`;

const SVG_FILES = S(560, 200, DEFS +
  T(20, 30, 'nobody-is-flying-it/', '#9d8cff') + T(40, 60, 'src/', '#9d8cff') +
  T(60, 90, '__init__.py   (empty: makes src a package)', '#8b949e') + T(60, 120, 'scene.py      def build_scene(): ...') + T(60, 150, 'main.py       from src.scene import build_scene') +
  A(300, 145, 300, 128) + T(320, 185, 'main.py borrows build_scene from scene.py', '#f0883e', 'start', 13));
const SVG_JAR = S(560, 150, R(40, 30, 150, 90) + T(115, 85, '70', '#e6edf3', 'middle', 26) + T(115, 22, 'speed', '#9d8cff', 'middle') +
  T(230, 70, 'speed = 70', '#e6edf3', 'start', 18) + T(230, 100, 'put 70 into the jar called speed', '#8b949e', 'start', 13));
const SVG_MACHINE = S(560, 150, DEFS + R(200, 35, 160, 80, '#3fb950', 'rgba(63,185,80,.12)') + T(280, 82, 'double(n)', '#3fb950', 'middle', 16) +
  T(80, 82, '21', '#e6edf3', 'middle', 22) + A(105, 75, 195, 75) + A(365, 75, 455, 75) + T(490, 82, '42', '#e6edf3', 'middle', 22) +
  T(150, 130, 'in', '#8b949e', 'middle', 13) + T(410, 130, 'return', '#8b949e', 'middle', 13));
const SVG_DRAWERS = S(560, 170, ['ground', 'runway', 'aircraft'].map((k, i) => R(30 + i * 175, 40, 150, 90) + T(105 + i * 175, 30, `'${k}'`, '#9d8cff', 'middle') + T(105 + i * 175, 92, i === 0 ? 'green plane' : i === 1 ? 'grey strip' : 'your plane', '#e6edf3', 'middle', 13)).join('') +
  T(30, 160, "scene['runway']  opens the drawer labelled 'runway'", '#f0883e', 'start', 13));
const SVG_IF = S(560, 190, DEFS + R(190, 20, 180, 46, '#e3b341', 'rgba(227,179,65,.12)') + T(280, 49, 'is y <= 0 ?', '#e3b341', 'middle', 15) +
  A(240, 70, 140, 120) + A(320, 70, 420, 120) + T(170, 100, 'yes', '#3fb950', 'end') + T(390, 100, 'no', '#f85149', 'start') +
  T(130, 150, 'stop on the ground', '#3fb950', 'middle', 13) + T(430, 150, 'keep falling', '#f85149', 'middle', 13));
const SVG_NOTE = S(560, 150, R(40, 50, 230, 50, '#d0d7e2', 'rgba(208,215,226,.12)') + T(155, 82, 'aircraft', '#d0d7e2', 'middle', 16) +
  `<rect x="200" y="14" width="150" height="58" fill="#e3b341" rx="3"/>` + T(275, 38, 'vy = -12.3', '#1b1640', 'middle', 15) + T(275, 60, 'vz = 70', '#1b1640', 'middle', 15) +
  T(370, 92, 'notes stuck on the aircraft', '#8b949e', 'start', 13) + T(370, 112, 'survive from frame to frame', '#8b949e', 'start', 13));
const SVG_TEST = S(560, 150, R(30, 30, 230, 90, '#3fb950', 'rgba(63,185,80,.10)') + T(145, 62, 'trim_speed(...)', '#e6edf3', 'middle') + T(145, 92, 'gives 37.10 ✓', '#3fb950', 'middle') +
  R(300, 30, 230, 90, '#f85149', 'rgba(248,81,73,.10)') + T(415, 62, 'trim_speed(...)', '#e6edf3', 'middle') + T(415, 92, 'gives 1,376 ✗ FAIL', '#f85149', 'middle') +
  T(280, 145, 'a test knows the right answer and shouts when yours is wrong', '#8b949e', 'middle', 13));
const SVG_HUD = S(560, 150, `<rect x="20" y="15" width="520" height="120" rx="10" fill="#0d1117" stroke="#30363d"/>` +
  T(40, 45, 'height   600 m', '#3fb950') + T(40, 70, 'speed    37.1 m/s', '#3fb950') + T(40, 95, 'sink     2.2 m/s', '#3fb950') + T(40, 120, 'to go    11,449 m', '#3fb950') +
  T(330, 80, 'a dashboard: numbers', '#8b949e', 'start', 13) + T(330, 100, 'that change while you fly', '#8b949e', 'start', 13));
const SVG_CLOCKS = S(560, 140, [0, 1, 2].map(i => `<circle cx="${100 + i * 180}" cy="60" r="38" fill="none" stroke="#9d8cff" stroke-width="2"/>` + `<line x1="${100 + i * 180}" y1="60" x2="${100 + i * 180 + [20, 30, 10][i]}" y2="${60 - [30, 15, 34][i]}" stroke="#f0883e" stroke-width="3"/>` + T(100 + i * 180, 125, ['0.016 s', '0.021 s', '0.012 s'][i], '#8b949e', 'middle', 13)).join(''));

const SVG_LOOP = S(560, 190, DEFS + R(20, 70, 120, 46) + T(80, 98, 'measure', '#e6edf3', 'middle') + R(220, 70, 120, 46) + T(280, 98, 'decide', '#e6edf3', 'middle') +
  R(420, 70, 120, 46, '#3fb950', 'rgba(63,185,80,.12)') + T(480, 98, 'act', '#e6edf3', 'middle') + A(142, 93, 216, 93) + A(342, 93, 416, 93) +
  `<path d="M480 118 L480 160 L80 160 L80 122" fill="none" stroke="#f0883e" stroke-width="2.5" marker-end="url(#ah)"/>` + T(280, 182, 'the aircraft moves, so you measure again', '#8b949e', 'middle', 13) +
  T(280, 40, 'error = want − have', '#e3b341', 'middle', 14));

export const LAND_LESSONS: Lesson[][] = [
  // Step 1: put a runway on the screen
  [
    { title: 'How Python runs your project', subject: 'Programming', screens: [
      ev('A recipe book', 'Think of a recipe book. Each recipe is a list of steps, read from the top down. A good recipe can say "use the sauce from page 12" instead of writing the sauce out again.'),
      svgPic('Your project is the same', 'Each file is a recipe. main.py is the one you run. It borrows a recipe from scene.py instead of writing it again.', SVG_FILES),
      word('The words', 'A **.py file** is called a **module**. A folder with an empty file called {{__init__.py}} inside it is a **package**: a folder Python can borrow from. Borrowing is called **importing**: {{from src.scene import build_scene}}.'),
      code('How you run it', 'Always run from the project folder, like this. The {{-m}} means "run the module main that lives inside the package src". That is what lets the import find scene.py.', 'python -m src.main'),
      turnR('You type {{python src/main.py}} and see **ModuleNotFoundError: No module named \'src\'**. What do you type instead?', '{{python -m src.main}}, from the project folder: the one that has {{src}} inside it.'),
    ] },
    { title: 'Variables, functions and return', subject: 'Programming', screens: [
      ev('A labelled jar', 'You write "sugar" on a jar and put sugar in it. Later you ask for "sugar" and get whatever is inside.', SVG_JAR),
      word('That jar is a variable', 'A **variable** is a name with a value inside: {{speed = 70}}. The {{=}} means "put the right-hand side into the name on the left". It does not mean "is equal to".'),
      ev('A machine', 'A toaster does the same job every time: bread goes in, toast comes out. You do not need to know how it works inside to use it.', SVG_MACHINE),
      word('That machine is a function', 'A **function** is a named recipe you can run again and again. {{def}} starts it. What follows {{return}} is what comes out, handed back to whoever ran it.'),
      code('In code', 'The name outside does not need to match the name inside. The function hands back a value; your {{=}} decides what to call it.', 'def double(n):\n    result = n * 2\n    return result\n\nanswer = double(21)   # answer is 42'),
      board('The order trap', ['def build():', '    return ground, runway', '', 'ground, runway = build()    ✓ same order', 'runway, ground = build()    ✗ the names are swapped', 'Python matches by position, not by name.']),
      turnN('{{def triple(n): return n * 3}}. What number does {{triple(14)}} give back?', 42, 0, '14 × 3 = **42**.'),
    ] },
    { title: 'Dictionaries: things found by name', subject: 'Programming', screens: [
      ev('A coat check', 'You hand in your coat and get a ticket with a name on it. To get your coat back you show the ticket. Nobody asks "which number in the pile was it?"'),
      svgPic('Drawers with labels', 'A dictionary is a set of drawers. Each drawer has a label, and something inside.', SVG_DRAWERS),
      word('The words', 'A **dictionary** holds pairs of **key → value**. The key is the label, the value is what is inside. You make one with curly brackets and open a drawer with square brackets: {{scene[\'runway\']}}.'),
      code('In code', 'This is why your build function returns a dictionary: you can never mix two parts up.', "scene = {'ground': ground, 'runway': runway}\nscene['runway']   # the runway itself"),
      board('The trap you hit before', ["x, y = scene", "x is 'ground'   ← the LABEL, a piece of text", "not the green plane", "Always open a drawer by its label: scene['ground']"]),
      turnN("{{parts = {'wing': 4, 'tail': 9} }}. What is {{parts['tail']}}?", 9, 0, "**9**: the value in the drawer labelled {{'tail'}}."),
    ] },
    { title: 'Positions in 3D, and what a unit means', subject: 'Maths', screens: [
      ev('Telling a friend where you parked', '"Three rows to the right, two floors up, ten spaces forward." Three numbers, three directions, and your friend finds the car.'),
      pic('Three numbers, one place', 'Move the sliders. Each one moves the dot in one direction only.', 'axes3d'),
      word('The words', 'Those three numbers are **coordinates**, written **(x, y, z)**. In Ursina **x** is right, **y** is up and **z** is forward, away from you. **(0, 0, 0)** is the centre of the world, called the **origin**.'),
      word('What one unit means', 'The numbers have no unit until you pick one. Pick now: **1 unit = 1 metre**. Then a 3,000 m runway is 3000 long and an aircraft 600 m up is at y = 600. Write this as a comment at the top of scene.py.'),
      turnN('An object is at **(10, 600, −500)**. How high is it, in metres?', 600, 0, '**600 m**. Height is the middle number, y.'),
    ] },
  ],
  // Step 2: hang your aircraft on the approach
  [
    { title: 'Parents and children', subject: 'Programming', screens: [
      ev('The problem', 'Your plane is made of five shapes: body, two wings, tail and window. To move the plane 10 m forward you would have to move all five, one by one. Forget one and a wing stays behind in the sky.'),
      ev('The idea: a backpack', 'Put all five shapes in one backpack. Move the backpack and everything inside moves with it. In Ursina the backpack is an empty {{Entity}}: an object with no shape, so you cannot see it. We call it the **root**.'),
      word('The two words', 'The backpack is the **parent**. Each shape inside it is a **child**. You put a shape inside by writing {{parent=root}} when you make it.'),
      code('In code', 'Only the root is ever moved. The parts come along.', "root = Entity()                            # the invisible backpack\nwing = Entity(parent=root, model='cube')   # a cube inside it"),
      play('Where children sit', 'A child\'s position is measured **from the parent**, not from the ground. "The pocket is 10 cm above the bottom of the bag" stays true wherever the bag goes. Slide the root.', 'backpack'),
      turnN('The root is at **600 m**. The tail is **1.2** above the root. How high is the tail in the world?', 601.2, 0.05, '600 + 1.2 = **601.2 m**.'),
    ] },
    { title: 'sin, cos and tan', subject: 'Maths', screens: [
      ev('A ramp', 'Walk up a ramp. The steeper it is, the more height you gain for each metre you walk. The angle alone decides how much of your walk turns into height.'),
      pic('One triangle', 'Any slope makes a right triangle: the ground, the height, and the slope itself. Drag the angle and watch the sides.', 'trigtriangle'),
      word('Naming the sides', 'Pick an angle and call it **θ** (theta). The side **across** from it is the **opposite**. The side **touching** it on the ground is the **adjacent**. The longest side, the slope, is the **hypotenuse**.'),
      word('Three ratios', 'Divide one side by another and you get a number that depends only on the angle. They have names. Remember them as **SOH CAH TOA**: **sin** = opposite / hypotenuse, **cos** = adjacent / hypotenuse, **tan** = opposite / adjacent.'),
      board('Example 1', ['Hypotenuse 10, angle 30°. How long is the opposite side?', 'Which ratio has opposite and hypotenuse?  SOH:  sin θ = opposite / hypotenuse', 'Put the numbers in:  sin 30° = opposite / 10', 'Multiply both sides by 10:  opposite = 10 × sin 30°', 'sin 30° = 0.5, so  opposite = 10 × 0.5 = 5']),
      board('Example 2: your aircraft', ['Height 600 m, slope 3°. How far out is it?', 'The height is OPPOSITE the 3° angle.', 'The distance along the ground is ADJACENT to it.', 'Which ratio has opposite and adjacent?  TOA:  tan θ = opposite / adjacent', 'Put the numbers in:  tan 3° = 600 / distance', 'You finish it on the next screen.']),
      code('In code', 'Python\'s {{math.tan}} wants the angle in **radians**, another way of measuring angles. Convert with {{math.radians}} first.', 'import math\ndistance = 600 / math.tan(math.radians(3))'),
      turnN('Finish example 2: **tan 3° = 600 / distance**. What is the distance in metres? (tan 3° is about 0.0524.)', 11449, 15, 'Swap distance and tan 3°: distance = 600 / tan 3° = 600 / 0.0524 ≈ **11,449 m**. That is where your aircraft goes.'),
    ] },
  ],
  // Step 3: make it fly towards the runway
  [
    { title: 'Speed, distance and time', subject: 'Physics', screens: [
      ev('What 20 m/s means', 'A speed of **20 m/s** (metres per second) means: every second, you move 20 metres. Nothing more mysterious than that.'),
      pic('Watch it', 'The car flashes once every second. Count the metres between flashes.', 'cartravel'),
      board('Spot the pattern', ['1 second  →  20 m', '2 seconds →  40 m', '3 seconds →  60 m', 'distance = speed × time', '5 seconds →  20 × 5 = 100 m']),
      board('The check that catches mistakes: units', ['(m/s) × s  =  m      a distance: right', '(m/s) ÷ s  =  m/s²   not a distance: wrong', 'm ÷ (m/s)  =  s      a time: right'], 'Do the units first. If they come out wrong, the formula is wrong, before you look at any number.'),
      play('Play with it', 'Change the speed and the time and check the distance in your head first.', 'cartravel', { v: 12, T: 4 }),
      turnN('Your plane flies at **70 m/s**. The runway is **11,449 m** away. How many seconds until it gets there?', 163.6, 2, 'time = distance ÷ speed = 11,449 ÷ 70 ≈ **164 s**. Units: m ÷ (m/s) = s.'),
    ] },
    { title: 'Frames, update() and dt', subject: 'Programming', screens: [
      ev('A flip book', 'Flip the pages of a flip book fast and the drawing seems to move. Each page is a still picture, slightly different from the last.'),
      word('The words', 'Each still picture on your screen is a **frame**. Ursina draws many frames a second. Before each one it runs a function called {{update()}}, if you wrote one in main.py. That is where you move things.'),
      word('dt: how long the last frame took', 'Frames are not all the same length. {{time.dt}} is the number of seconds since the last frame, often about 0.016. Move by **speed × dt** each frame and the speed comes out right, whatever the computer.'),
      play('See why', 'Both dots should move 2 m every second. Change the frames per second.', 'framesdt'),
      code('In code', 'One line, every frame.', 'def update():\n    ball.x += 2 * time.dt   # 2 metres per second, on any computer'),
      turnN('A frame lasted **0.02 s** and your plane flies at **70 m/s**. How far does it move in that one frame, in metres?', 1.4, 0.01, '70 × 0.02 = **1.4 m**.'),
    ] },
  ],
  // Step 4: switch gravity on
  [
    { title: 'Acceleration', subject: 'Physics', screens: [
      ev('Pulling away from traffic lights', 'Watch a speedometer as a car pulls away: 0, 10, 20, 30. The speed is not fixed; it keeps growing. How fast it grows is what this lesson is about.'),
      pic('A falling ball', 'Drop something and it falls faster and faster. A dot is left every second; the gaps grow.', 'freefall'),
      word('The word', '**Acceleration** is how much the speed changes every second. Its unit is m/s per second, written **m/s²**. Gravity gives everything **9.81 m/s²** downward on Earth, called **g**.'),
      board('Every second, 9.81 m/s more', ['start:     0 m/s', '1 second:  9.81 m/s', '2 seconds: 19.62 m/s', '3 seconds: 29.43 m/s', 'speed = g × time']),
      code('Two small updates every frame', 'First the speed changes, then the position moves. This pair is the heart of every simulation you will write.', 'vy = vy - 9.81 * dt   # speed changes by acceleration × dt\ny = y + vy * dt       # position changes by speed × dt'),
      turnN('A stone is dropped. How fast is it falling after **3 seconds**, in m/s?', 29.43, 0.1, '9.81 × 3 = **29.4 m/s**.'),
    ] },
    { title: 'Speed with a direction', subject: 'Maths', screens: [
      ev('Throw a ball forward', 'A ball thrown forward is moving forward **and** falling at the same time. Two movements, one ball.'),
      play('Two speeds, one arrow', 'Forward speed and up-down speed combine into one arrow: where the aircraft is really going.', 'vectorsum'),
      word('The word', 'A quantity with a size **and** a direction is a **vector**. The velocity has two parts: forward **vz** and up **vy**. They are called its **components**.'),
      board('How long is the arrow?', ['The two parts make a right angle.', 'So use Pythagoras, like 3, 4 → 5:', 'speed = √(vz² + vy²)', 'vz = 30, vy = −40  →  √(900 + 1600) = √2500 = 50 m/s']),
      turnN('**vz = 60 m/s** and **vy = −80 m/s**. What is the speed?', 100, 0.1, '√(3600 + 6400) = √10,000 = **100 m/s**.'),
    ] },
    { title: 'Remembering numbers, making decisions', subject: 'Programming', screens: [
      ev('A sticky note', 'The speed has to be remembered from one frame to the next. Stick a note on the aircraft with the speed written on it, and update the note every frame.', SVG_NOTE),
      word('The word', 'That note is an **attribute**: a value stored **on** an object. You make it once with {{aircraft.vy = 0}}, then read and change {{aircraft.vy}} inside {{update()}}.'),
      ev('If it rains, take an umbrella', 'You make small decisions all day: **if** something is true, do this, **otherwise** do that.', SVG_IF),
      code('In code: if', 'The indented lines only run when the condition is true. {{else:}} is the "otherwise".', "if aircraft.y <= 0:\n    aircraft.y = 0\n    print('on the ground')\nelse:\n    print('still flying')"),
      turnR('What does this print?  {{y = -3}}  then  {{if y <= 0: print(\'ground\')}}  {{else: print(\'flying\')}}', '**ground**, because −3 is less than or equal to 0.'),
    ] },
  ],
  // Step 5: draw the four forces
  [
    { title: 'Force and F = m·a', subject: 'Physics', screens: [
      ev('A shopping trolley', 'Push an empty trolley gently and it starts slowly. Push harder and it gets going faster. Fill it with heavy shopping and the same push barely moves it.'),
      pic('Draw the push as an arrow', 'Physicists draw every push or pull as an arrow. It points the way it pushes; longer means stronger.', 'trolley'),
      word('The word', 'A push or a pull is a **force**. It is measured in **newtons**, written **N**. One new word at a time: force first; acceleration you already know.'),
      board('Spot the pattern', ['100 N on 50 kg  →  speeds up 2 m/s every second', '200 N on 50 kg  →  twice the push: 4 m/s every second', '100 N on 100 kg →  twice the mass: 1 m/s every second', 'acceleration = force ÷ mass', 'Written the usual way:  F = m × a']),
      play('Play with it', 'Change the push and the mass. Predict the acceleration before you look.', 'trolley', { F: 150, M: 30 }),
      turnN('A **400 N** push on a **80 kg** trolley. What is the acceleration, in m/s²?', 5, 0.01, '400 ÷ 80 = **5 m/s²**.'),
    ] },
    { title: 'Weight, and forces that fight', subject: 'Physics', screens: [
      ev('Carrying a bag', 'A heavier bag pulls your arm down harder. That pull is a force, and it comes from gravity.'),
      word('The words', '**Mass** is how much stuff there is, in kg. **Weight** is the force gravity puts on that mass, in newtons: **W = m × g**.'),
      board('Your aircraft\'s weight', ['m = 2,200 kg', 'g = 9.81 m/s²', 'W = 2,200 × 9.81 = 21,582 N']),
      play('When two arrows fight', 'Two people push opposite ways. Only the difference moves the trolley: the **net force**. Make the pushes equal and nothing speeds up.', 'trolley', { F: 150, B: 150, M: 50 }),
      turnN('Your plane: mass **2,200 kg**, weight **21,582 N** down, lift **25,582 N** up. What is the upward acceleration, in m/s²?', 1.818, 0.03, 'Net force 25,582 − 21,582 = 4,000 N up. 4,000 ÷ 2,200 = **1.82 m/s²**.'),
    ] },
    { title: 'The four forces on an aircraft', subject: 'Physics', screens: [
      ev('A paper plane', 'Throw a paper plane. Something pulls it down, something holds it up, your throw pushes it forward, and the air slows it down. Four forces.'),
      word('Their names', '**Weight** pulls down. **Lift** from the wings pushes up. **Thrust** from the engine pushes forward. **Drag** from the air pushes back.'),
      play('Balance them', 'Lift equal to weight and thrust equal to drag: steady flight. Make one win and see which way the aircraft accelerates.', 'fourforces'),
      turnR('The engine stops. Which force disappears, and what happens to the forward speed?', 'Thrust disappears, so drag wins: the aircraft slows down, unless it points its nose down and lets weight pull it along.'),
    ] },
  ],
  // Step 6: give the wing lift
  [
    { title: 'Where lift comes from', subject: 'Physics', screens: [
      ev('Your hand out of a car window', 'Hold your hand flat out of a moving car\'s window. Tilt the front up a little and the air pushes your hand up. Go faster and the push gets much stronger.'),
      word('The words', 'That upward push is **lift**. How much the wing is tilted into the air is summed up in one number, the **lift coefficient**, **C_L**. Tilt the nose up and C_L goes up.'),
      board('The lift formula, letter by letter', ['L = ½ × ρ × v² × S × C_L', 'ρ (rho): how heavy the air is, 1.225 kg/m³', 'v: the speed through the air', 'S: the wing area, 16 m² for your aircraft', 'C_L: how hard the wing is working']),
      board('Units check', ['kg/m³ × (m/s)² × m²', '= kg/m³ × m²/s² × m²', '= kg·m/s²', '= N, a force. Good.']),
      play('Play with it', 'The purple curve is the lift at every speed. The red line is the weight. Find where they cross.', 'liftcurve'),
    ] },
    { title: 'Why speed counts twice: v²', subject: 'Maths', screens: [
      ev('Crashing at double speed', 'A car crash at twice the speed is not twice as bad; it is about four times as bad. Some things grow with the square of speed.'),
      board('Squaring', ['1² = 1', '2² = 4', '3² = 9', 'twice the speed → 2² = 4 times the lift', 'three times the speed → 9 times the lift']),
      play('See it on the curve', 'Lift equals weight at 37 m/s here. Move to 74 m/s and read lift ÷ weight.', 'liftcurve', { v: 74 }),
      turnN('At **37.1 m/s** lift equals the weight. At **74.2 m/s**, same C_L, how many times the weight is the lift?', 4, 0.05, 'Twice the speed, so 2² = **4** times.'),
    ] },
  ],
  // Step 7: stall speed and your first test
  [
    { title: 'Rearranging a formula', subject: 'Maths', screens: [
      ev('A balance scale', 'A balance stays level as long as you do the same thing to both sides: add a kilo to each side, or halve both. That is all rearranging is.'),
      board('You already did this', ['2x + 6 = 20', 'take 6 from both sides:  2x = 14', 'divide both sides by 2:  x = 7']),
      board('Same moves, letters instead of numbers', ['F = m × a     want m on its own', 'divide both sides by a:', 'F ÷ a = m', 'so  m = F / a']),
      board('The one you need: lift = weight', ['½ × ρ × v² × S × C_L = m × g', 'multiply both sides by 2:   ρ × v² × S × C_L = 2mg', 'divide both by ρ × S × C_L:   v² = 2mg / (ρ S C_L)', 'square root of both:   v = √(2mg / (ρ S C_L))']),
      turnN('**F = m × a**. F = 4,000 N and a = 2 m/s². What is m, in kg?', 2000, 0, 'm = F / a = 4,000 / 2 = **2,000 kg**.'),
    ] },
    { title: 'Stall: the wing has a limit', subject: 'Physics', screens: [
      ev('Tilting your hand too far', 'Back at the car window: tilt your hand up more and more. At some point the push suddenly drops and your hand starts shaking. The air has stopped flowing smoothly over it.'),
      word('The word', 'That is a **stall**. C_L cannot rise forever; for your aircraft it tops out at **1.6**. Put the biggest C_L into the formula from the last lesson and you get the slowest speed the aircraft can fly at all: the **stall speed**.'),
      play('Find it', 'This shows the speed where lift equals weight. Set C_L to 1.6 and read it.', 'glideslope', { cl: 1.6 }),
      turnN('For **2,200 kg**, a **16 m²** wing, **ρ = 1.225** and **C_L = 1.6**, what is the stall speed in m/s? Use v = √(2mg / (ρ S C_L)).', 37.1, 0.1, '2 × 2,200 × 9.81 = 43,164. 1.225 × 16 × 1.6 = 31.36. 43,164 ÷ 31.36 = 1,376. √1,376 = **37.1 m/s**.'),
    ] },
    { title: 'Tests: code that checks your code', subject: 'Programming', screens: [
      ev('Checking a calculator', 'Before trusting a new calculator with something important, you would type 2 + 2 and check it says 4. You already know that answer, so it tells you whether the calculator works.', SVG_TEST),
      word('The word', 'A **test** is a small function that runs your code on a case where you already know the answer, and fails loudly if it is wrong. {{assert}} means "this must be true, or stop".'),
      board('One surprise about decimals', ['0.1 + 0.2', '= 0.30000000000000004', 'computers store decimals slightly rounded', 'so never check decimals with ==', 'check they are CLOSE: np.isclose(a, b, atol=0.02)']),
      code('In code', '{{pytest}} finds every function whose name starts with {{test_}} and runs it.', 'import numpy as np\n\ndef test_double():\n    assert np.isclose(2.5 * 2, 5.0)'),
      turnR('Why use {{np.isclose}} instead of {{==}} for decimals?', 'Decimals are stored slightly rounded, so two correct ways of computing the same value can differ in the last digit. {{==}} would fail for no real reason.'),
    ] },
  ],
  // Step 8: add drag, and glide with the engine off
  [
    { title: 'Drag: the air pushing back', subject: 'Physics', screens: [
      ev('Running with an open umbrella', 'Run holding an open umbrella behind you. The air drags it back, and the faster you run, the harder it pulls.'),
      word('The word', 'That backward push is **drag**. Its formula has the same shape as lift, with its own number, the **drag coefficient C_D**: **D = ½ × ρ × v² × S × C_D**. It always points **backwards along the way you are moving**.'),
      turnR('Your aircraft is gliding down a slope. Which way does drag point?', 'Backwards **along the slope**, opposite to the way the aircraft is moving. Not straight back, and not up.'),
    ] },
    { title: 'Splitting a slanted force', subject: 'Maths', screens: [
      ev('Pulling a suitcase', 'Pull a suitcase by its handle at an angle. Part of your pull moves it forward; part lifts it off the floor.'),
      play('Two parts', 'Change the angle. At 0° it is all forward; at 90° it is all up.', 'forcesplit'),
      board('Back to SOH CAH TOA', ['The force is the hypotenuse.', 'The forward part is ADJACENT to the angle:  forward = F × cos θ', 'The up part is OPPOSITE the angle:  up = F × sin θ', '1,000 N at 30°:  forward = 866 N,  up = 500 N']),
      word('Why your aircraft needs this', 'When the aircraft goes downhill at angle **γ** (gamma), drag points back along the path and lift points at right angles to the path. Both are slanted, so each must be split into a forward part and an up part before you add them up.'),
      board('The formulas you will use', ['forward = −D × cos γ − L × sin γ', 'up = −D × sin γ + L × cos γ − weight', 'check with a flat path, γ = 0:  cos 0 = 1, sin 0 = 0', 'forward = −D,  up = L − weight   ✓ what you had before']),
      turnN('A **1,000 N** force at **60°**. How big is its up part, in N?', 866, 2, '1,000 × sin 60° = 1,000 × 0.866 = **866 N**.'),
    ] },
    { title: 'Glide ratio', subject: 'Physics', screens: [
      ev('A paper plane from a balcony', 'Throw a paper plane from higher up and it lands further away. A good paper plane goes far for every metre it drops; a bad one falls almost straight down.'),
      word('The word', '**L/D**, lift divided by drag, is the **glide ratio**: metres forward for every metre down, with the engine off. Your aircraft\'s is **17**.'),
      play('Can it reach the runway?', 'The runway is 11,449 m away. Start from 600 m.', 'glidepath'),
      board('The sum', ['glide distance = height × L/D', '600 × 17 = 10,200 m', 'runway is 11,449 m away', '11,449 − 10,200 = 1,249 m short']),
      turnN('From **1,000 m** with **L/D = 17**, how far can it glide, in metres?', 17000, 0, '1,000 × 17 = **17,000 m**.'),
    ] },
  ],
  // Step 9: put the instruments on screen
  [
    { title: 'Sink rate', subject: 'Physics', screens: [
      ev('Going down a slide', 'On a slide you move along it fast, but you get lower more slowly. How fast you get lower is what hurts if you land badly.'),
      play('The velocity triangle', 'The aircraft\'s speed points down the slope. The green part is how fast it gets lower.', 'sinktri'),
      word('The word', 'How fast the aircraft gets lower is the **sink rate**. It is the opposite side of the velocity triangle: **sink = speed × sin θ**. Under about **3 m/s** is a normal landing.'),
      turnN('At **70 m/s** on a **3°** slope, what is the sink rate in m/s? (sin 3° is about 0.0523.)', 3.664, 0.01, '70 × sin 3° = **3.664 m/s**.'),
    ] },
    { title: 'Text on the screen', subject: 'Programming', screens: [
      ev('A car dashboard', 'A dashboard shows numbers that change as you drive. You glance at it to catch problems early.', SVG_HUD),
      word('The word', 'In Ursina a {{Text}} entity puts words on the screen. Change its {{.text}} every frame to show live numbers.'),
      word('Building text from numbers', 'An **f-string** starts with {{f}} and puts values inside curly brackets: {{f\'{speed:.1f} m/s\'}}. The {{:.1f}} means "one decimal place".'),
      code('In code', '', "label = Text(text='', position=(-0.85, 0.45))\n\ndef update():\n    label.text = f'height {aircraft.y:.0f} m'"),
      turnN("What number does {{f'{3.14159:.1f}'}} show?", 3.1, 0, '**3.1**: one decimal place.'),
    ] },
  ],
  // Step 10: prove your time step is small enough
  [
    { title: 'One fixed step for physics', subject: 'Programming', screens: [
      ev('A race with different stopwatches', 'Imagine every runner in a race timed by a stopwatch that ticks at its own speed. Run it again and you get a different winner. Not a fair test.', SVG_CLOCKS),
      word('The problem with time.dt', 'Your frames are not all the same length, so a simulation driven by {{time.dt}} comes out slightly different every run. Science needs the same inputs to give the same answer.'),
      word('The fix', 'Give the physics its own **fixed** step, **dt**, say 0.05 s, inside one function {{step_aircraft(state, cl, cd, throttle, dt)}}. It takes where the aircraft is now and returns where it is one step later. The 3D view just shows the result.'),
      turnR('Why not use {{time.dt}} in the physics?', 'Because it changes from frame to frame and from computer to computer, so the same flight would give different answers each run.'),
    ] },
    { title: 'Every step is slightly wrong', subject: 'Maths', screens: [
      ev('Walking a curve with straight strides', 'Walk around a curved path taking only straight strides. Long strides cut the corners badly. Short strides follow the curve closely.'),
      pic('Big steps, small steps', 'The smooth curve is the exact fall from 600 m. The dots are what your code computes.', 'eulerdt'),
      word('The word', 'Each step pretends the speed stays the same for the whole step. It does not, so every step is slightly wrong. This is the **truncation error**. With the method you are using, halving dt about halves the error: it is called **first order**.'),
      board('The error at 10 seconds of falling', ['dt = 0.1 s   →  4.91 m', 'dt = 0.05 s  →  2.45 m', 'halve dt, halve the error', 'if halving dt barely changes your answer, dt is small enough']),
      play('Try it', 'Make dt smaller and watch the dots close in on the curve.', 'eulerdt', { dt: 0.5 }),
      turnN('At dt = 0.05 s the error is **2.45 m**. Roughly what is it at **dt = 0.025 s**, in metres?', 1.23, 0.05, 'About half: **1.23 m**.'),
    ] },
  ],
  // Step 11: fly the glideslope and crash
  [
    { title: 'Open loop: flying with your eyes shut', subject: 'Control', screens: [
      ev('Taping the steering wheel', 'Imagine driving with the steering wheel taped in one position. On a perfectly straight road you would be fine. One bend, one gust of wind, and nothing corrects it.'),
      word('The word', 'Controls set once and never changed are called **open loop**. Nothing looks at where the aircraft actually is, so nothing fixes a mistake.'),
      recall('You have seen this already', 'In step 8 your glide started with a slow wobble, the phugoid: height and speed swapping back and forth. With fixed controls, nothing stops that wobble from carrying the aircraft off the 3° line.'),
      turnR('Why can a fixed C_L and throttle not hold the 3° line all the way down?', 'Because nothing measures how far off the line the aircraft is. Any wobble, gust or small error just stays and grows.'),
    ] },
    { title: 'What survivable means', subject: 'Physics', screens: [
      ev('A chair or a roof', 'Jump off a chair and you are fine. Jump off a roof and you are not. Same you, same ground. What changed is how fast you were going down when you hit.'),
      recall('From step 9', 'How fast the aircraft goes down is the **sink rate**: speed × sin θ. Under about 3 m/s is a normal landing.'),
      board('Why a little more sink hurts a lot', ['The energy the wheels must absorb is ½ × m × sink²', 'sink 3 m/s  →  3² = 9', 'sink 9 m/s  →  9² = 81', '81 ÷ 9 = 9 times the energy, from 3 times the sink']),
      word('Recording a landing', 'Your {{touchdown}} function will store what happened in a dictionary, by name: {{{\'sink\': 2.1, \'speed\': 38.0, \'x\': 420} }}. You already know dictionaries from step 1.'),
      turnN('Landing at **9 m/s** of sink instead of **3 m/s**: how many times more energy does the undercarriage absorb?', 9, 0, '(9 ÷ 3)² = 3² = **9** times.'),
    ] },
  ],
  // Step 12: write the controller as numbers
  [
    { title: 'Error: the one number a controller looks at', subject: 'Control', screens: [
      ev('Parking', 'When you park you do not think about the whole car park. You look at one thing: the gap between the car and the kerb.'),
      play('Drag the aircraft', 'The grey line is the 3° glideslope. The arrow is the gap between where you are and where you want to be.', 'errorslope'),
      word('The word', 'That gap is the **error**: where you want to be minus where you are. Positive means too low, negative means too high.'),
      turnN('6,000 m from the runway the glideslope is at **314 m**. The aircraft is at **300 m**. What is the height error, in metres?', 14, 1, '314 − 300 = **+14 m**: 14 m too low.'),
    ] },
    { title: 'A controller is a straight line', subject: 'Maths', screens: [
      recall('You know this one', 'y = mx + c: a straight line. **c** is where it crosses the y axis; **m** is its slope. You answered this in the maths check.'),
      word('Same line, new names', 'Your controller is **C_L = w0 + w1 × error**. **w0** is the C_L when the error is zero. **w1** says how much more C_L for each metre too low. These numbers are called **weights**.'),
      play('Play with it', 'Change w0 and w1 and read the C_L at the dot.', 'linearbrain'),
      board('Worked example', ['w0 = 0.45,  w1 = 0.01,  error = 20 m', 'C_L = 0.45 + 0.01 × 20', 'C_L = 0.45 + 0.2 = 0.65']),
      turnN('**w0 = 0.5**, **w1 = 0.02**, error = **10 m**. What C_L does the controller ask for?', 0.7, 0.001, '0.5 + 0.02 × 10 = **0.7**.'),
    ] },
    { title: 'Fitness: one number that scores a landing', subject: 'AI', screens: [
      ev('A diving judge', 'A diving judge watches a whole dive, twists and splash and all, and turns it into one score. Then dives can be compared.'),
      word('The word', 'A **fitness function** turns a whole flight into one number. Higher is better. Later, the computer will search for the weights that give the highest fitness.'),
      play('An example', 'This is one possible fitness. Change the landing and watch the score.', 'fitnessscore'),
      word('It gets exactly what you ask for', 'The search chases the number, not what you meant. Forget to punish a stall and it will happily find controllers that stall. Keep the fitness in one function so you can change it.'),
      turnN('Using the example: sink **2 m/s**, touchdown at **700 m**, not stalled. What is the score?', -22, 0.01, '−10 × 2 − |700 − 500| ÷ 100 − 0 = −20 − 2 = **−22**.'),
    ] },
  ],
  // Step 13: write a PID
  [
    { title: 'Feedback: measure, decide, act, repeat', subject: 'Control', screens: [
      ev('Adjusting a shower', 'Too cold: turn it warmer. Still a bit cold: turn a little more. Now too hot: turn back. You keep feeling the water and adjusting.', SVG_LOOP),
      word('The word', 'Measuring, deciding from the error, acting, and measuring again is **feedback**, or **closed-loop control**. It is the opposite of the taped steering wheel.'),
      turnR('What does a feedback controller need that an open-loop one does not?', 'A measurement of where the aircraft actually is, so it can compute the error every step.'),
    ] },
    { title: 'P, I and D', subject: 'Control', screens: [
      ev('P: steer harder the further you drift', 'The further your car drifts from the middle of the lane, the harder you steer back. Small drift, small correction.'),
      board('P for proportional', ['C_L = trim C_L + Kp × error', 'Kp = 0.01,  error = 30 m', 'extra C_L = 0.01 × 30 = 0.3']),
      play('P on its own', 'Proportional only. Watch where it settles.', 'pidtune', { kp: 1.2, kd: 0, ki: 0 }),
      word('Why P leaves a gap', 'P only pushes when there **is** an error. To keep pushing it needs some error left over, so it settles a little off the line. That leftover is the **steady offset**.'),
      ev('D: brake before you hit', 'Driving towards a wall you start braking early, because you can see you are closing fast. You react to how fast the gap is changing, not just its size.'),
      recall('From the maths check', 'The derivative of position is velocity: how fast something changes. The D term uses the derivative of the error.'),
      board('D for derivative', ['error goes from 20 m to 14 m in 0.5 s', 'rate of change = (14 − 20) ÷ 0.5 = −12 m/s', 'D term = Kd × (−12): it eases off before you overshoot']),
      ev('I: small amounts add up', 'Put a coin in a jar every day. One coin is nothing; a year of coins is real money. The I term does the same with a small error that will not go away.'),
      pic('Adding up area', 'An integral is the area built up under a curve, slice by slice.', 'integral'),
      board('I for integral', ['every step:  I = I + error × dt', 'error of 2 m held for 10 s  →  I = 20', 'Ki = 0.005  →  extra C_L = 0.1', 'it keeps growing until the offset is gone']),
      code('All three in code', '', 'I = I + error * dt\nrate = (error - last_error) / dt\ncl = trim_cl + Kp * error + Ki * I + Kd * rate\nlast_error = error'),
      play('All three', 'Add Kd to calm the swings, then Ki to remove the offset. Too much Ki and it starts to porpoise.', 'pidtune'),
      turnN('The error is **3 m** and stays there for **8 s**. How big has I grown?', 24, 0.01, '3 × 8 = **24**.'),
    ] },
    { title: 'Overshoot and damping', subject: 'Control', screens: [
      ev('Car suspension', 'Soft suspension bounces several times after a bump. Very stiff suspension does not bounce but jolts. Good suspension settles in about one gentle swing.'),
      play('Overshoot', 'The line is the error returning to zero after a sudden jump. Change the damping.', 'dampresp'),
      word('The words', 'Swinging past the target is **overshoot**. How quickly the swings die away is **damping**, written **ζ** (zeta). Low ζ rings; ζ near 1 creeps in.'),
      board('The formula predicts it', ['overshoot = exp(−π ζ ÷ √(1 − ζ²))', 'ζ = 0.5    →  16.3%', 'ζ = 0.707  →  4.33%', 'ζ = 0.8    →  1.52%']),
      turnR('Your PID overshoots by about 16%. Roughly what is its damping ζ?', 'About **0.5**: the formula gives 16.3% at ζ = 0.5.'),
    ] },
    { title: 'Drawing a graph in Python', subject: 'Programming', screens: [
      ev('A whole flight at once', 'Watching the aircraft fly shows one moment at a time. A graph of error against time shows the whole flight in one picture.'),
      word('The tool', '**matplotlib** draws graphs. Collect two lists while you fly, the times and the errors, then hand both lists to {{plt.plot}}.'),
      code('In code', 'One line per controller, all on the same axes, with a legend so you can tell them apart.', "import matplotlib.pyplot as plt\n\nplt.plot(times, errors_p, label='P')\nplt.plot(times, errors_pid, label='PID')\nplt.xlabel('time, s'); plt.ylabel('height error, m')\nplt.legend(); plt.show()"),
      turnR('Why must {{times}} and {{errors_p}} be the same length?', 'Each point on the graph needs one time and one error. Python pairs them up in order.'),
    ] },
  ],
  // Step 14: turn the gain up until it breaks
  [
    { title: 'Stability: correcting too hard', subject: 'Control', screens: [
      ev('Over-steering', 'A learner driver drifts left, yanks the wheel right, overshoots, yanks left even harder. Each correction is bigger than the last and the car weaves more and more.'),
      play('A correction that is too strong', 'Each try moves the aim by k × the miss. Wind the gain up past the limit.', 'aimlearn'),
      board('Why there is a limit', ['each try, the miss is multiplied by (1 − k a)', 'k a = 0.5  →  × 0.5: shrinks', 'k a = 1.5  →  × −0.5: flips side, still shrinks', 'k a = 2.5  →  × −1.5: flips side and GROWS', 'stable only while 0 < k a < 2']),
      word('The word', 'A controller whose swings grow is **unstable**. Every controller has a gain past which this happens. Real control engineers measure how far below that gain they are: the **stability margin**.'),
      turnN('k a = **2.5** and the last miss was **10 m**. How big is the next miss, in metres? (Ignore which side.)', 15, 0.01, '10 × |1 − 2.5| = 10 × 1.5 = **15 m**: bigger than before.'),
    ] },
    { title: 'Sweeps: one experiment, many settings', subject: 'Programming', screens: [
      ev('Testing an oven', 'To find the best temperature for a cake you bake one at 160°, one at 180°, one at 200°, and compare. Same recipe, one setting changed.'),
      code('A loop over settings', 'Run the same flight for each Kp and keep every result.', 'results = []\nfor kp in [0.5, 1, 2, 4, 8]:\n    overshoot, settle = fly_pid(kp)\n    results.append((kp, overshoot, settle))'),
      word('Choosing what to run', '{{python -m src.pid --sweep}} passes the word {{--sweep}} to your program. Python keeps those words in a list, {{sys.argv}}. Check it with {{if \'--sweep\' in sys.argv:}}.'),
      turnR('Why change only Kp in the sweep and keep Kd and Ki fixed?', 'So any change in the result can only come from Kp. Change two things at once and you cannot tell which one did it.'),
    ] },
  ],
  // Step 15: let it learn
  [
    { title: 'Learning by trial and error', subject: 'AI', screens: [
      ev('Breeding racing pigeons', 'Race a flock of pigeons. Keep the fastest few. Breed from them; the chicks are similar to their parents but not identical. Race again. Over generations the flock gets faster.'),
      play('Watch it learn to land', 'Each faint line is one controller flying one approach. Red ones hit too hard.', 'landlearn'),
      word('The words', 'Each controller is one set of weights. The group is a **population**. One round of fly, score, keep the best, copy with changes is a **generation**. The best kept unchanged are the **elite**. The small random change is a **mutation**. This is an **evolutionary algorithm**.'),
      board('One generation', ['fly all 60 controllers and score each', 'keep the best 10 exactly as they are', 'make 50 copies of the best, each with a small random nudge', 'that is the next 60. Repeat.']),
      turnN('Population **60**, best **10** kept. How many new nudged copies are made each generation?', 50, 0, '60 − 10 = **50**.'),
    ] },
    { title: 'Random nudges: the bell curve', subject: 'Statistics', screens: [
      ev('People\'s heights', 'Most adults are near average height. Some are a bit taller or shorter. Very few are giants. Plot them and you get a bell shape.'),
      play('Draw it', 'Each bar counts random samples. Change the spread.', 'gaussnoise'),
      word('The words', 'This shape is the **normal distribution**, or **Gaussian**. Its width is **σ** (sigma), the **standard deviation**. About 68% of samples land within ±σ of the middle, about 95% within ±2σ.'),
      code('In code', 'Eight small nudges, one for each weight, with σ = 0.1.', 'import numpy as np\nrng = np.random.default_rng(42)\nnudges = rng.normal(0, 0.1, size=8)'),
      turnN('Nudges with **σ = 0.1**. Roughly what percent of them are between −0.1 and +0.1?', 68, 2, 'About **68%**: that is what ±σ means.'),
    ] },
    { title: 'Sorting and keeping the best', subject: 'Programming', screens: [
      ev('Race results', 'After a race the results are listed fastest first. The top three get medals. You sort, then take the top of the list.'),
      code('In code', '{{sorted}} puts things in order. {{key=}} says what to sort by, and {{reverse=True}} puts the biggest first. {{[:10]}} takes the first ten.', 'ranked = sorted(population, key=fitness, reverse=True)\nelite = ranked[:10]'),
      turnR('What does {{sorted([5, 9, 2, 7], reverse=True)[:2]}} give?', '**[9, 7]**: sorted biggest first is [9, 7, 5, 2], and [:2] takes the first two.'),
    ] },
  ],
  // Step 16: make the world honest
  [
    { title: 'Noise, and why we fix the seed', subject: 'Statistics', screens: [
      ev('No two landings alike', 'Real approaches differ every time: a gust here, a heavier load there, an altimeter a metre out. A controller must cope with all of them.'),
      word('The words', 'Random variation added to a simulation is **noise**. Computers make random numbers from a starting number called the **seed**. The same seed gives the same sequence, so your whole experiment can be repeated exactly.'),
      code('In code', 'Pass this one generator everywhere you need randomness.', 'rng = np.random.default_rng(seed=1)\ngust = rng.normal(0, 2.0)   # m/s'),
      turnR('Why fix the seed instead of letting it change each run?', 'So anyone, including you next week, can rerun the experiment and get exactly the same numbers.'),
    ] },
    { title: 'How sure is a survival rate?', subject: 'Statistics', screens: [
      ev('A coin that lands heads 6 times in 10', 'Is the coin unfair? Probably not: 10 throws is too few to tell. After 10,000 throws you would know. The more trials, the surer the answer.'),
      pic('Averages settle down', 'Each dot is one noisy measurement; the line is the running average.', 'lln'),
      word('The words', 'Fly **n** approaches; the fraction that survive is the **survival rate p**. Do it again and p comes out a little different. How much it wobbles is the **standard error**.'),
      board('The formula', ['standard error = √(p × (1 − p) ÷ n)', 'p = 0.9,  n = 1,000  →  √(0.09 ÷ 1,000) = 0.0095', 'report it as 90.0% ± 0.9 points', 'n = 4,000  →  0.0047: four times the trials, half the error']),
      play('Run the experiment 40 times', 'Each dot is one experiment of n approaches. Make n four times bigger.', 'survivalerr'),
      turnN('**p = 0.8** over **n = 400** approaches. What is the standard error? (Give it as a decimal.)', 0.02, 0.0005, '√(0.8 × 0.2 ÷ 400) = √0.0004 = **0.02**, so 80% ± 2 points.'),
    ] },
  ],
  // Step 17: one engine out, and a crosswind
  [
    { title: 'Crosswind and the crab angle', subject: 'Physics', screens: [
      ev('Rowing across a river', 'Row straight across a flowing river and you land downstream. To land opposite where you started, you point the boat a little upstream.'),
      recall('From step 4', 'Velocities are vectors: arrows that add up. The aircraft\'s motion through the air plus the wind gives its motion over the ground.'),
      play('Seen from above', 'Add crosswind and watch the nose turn into it.', 'crabwind'),
      board('Finding the angle', ['the wind is the side opposite the crab angle', 'the airspeed is the hypotenuse', 'sin(crab) = wind ÷ airspeed  →  SOH', 'wind 8, airspeed 40:  sin(crab) = 0.2  →  crab = 11.5°']),
      turnN('Wind **10 m/s**, airspeed **40 m/s**. What is the crab angle in degrees?', 14.48, 0.1, 'sin⁻¹(10 ÷ 40) = sin⁻¹(0.25) = **14.5°**.'),
    ] },
    { title: 'Moments: why one engine turns you', subject: 'Physics', screens: [
      ev('Opening a door', 'Push a door near its handle and it swings easily. Push right next to the hinges and it barely moves. Same push, different distance.'),
      word('The word', 'How strongly a force turns something is its **moment**: **force × distance** from the turning point, in newton-metres (N·m).'),
      play('Cut one engine', 'The working engine\'s moment swings the nose. The rudder must push back with the same moment.', 'engineyaw'),
      turnN('**3,000 N** of thrust, **2.2 m** from the centre. What is the moment in N·m?', 6600, 1, '3,000 × 2.2 = **6,600 N·m**.'),
    ] },
  ],
  // Step 18: test it on a runway it has never seen
  [
    { title: 'Training and unseen: overfitting', subject: 'AI', screens: [
      ev('Memorising last year\'s exam', 'A student who memorises last year\'s answers scores perfectly on last year\'s paper and badly on this year\'s. A student who understood the subject does well on both.'),
      play('Fit the past, predict worse', 'Raise the degree. Training error always falls. Error on data it never saw falls, then rises.', 'overfit'),
      word('The words', 'Doing well on the training conditions but badly on new ones is **overfitting**. The only honest score comes from **unseen** conditions: ones that played no part in the learning.'),
      turnR('Your controller scores the same on training and unseen conditions. What should you check first?', 'That the unseen conditions really are different from training. Identical scores usually mean a bug, such as testing on the training set.'),
    ] },
    { title: 'Comparing two results honestly', subject: 'Statistics', screens: [
      recall('From step 16', 'Every survival rate comes with a standard error: how much it would wobble if you ran it again.'),
      board('Is the drop real?', ['training: 96% ± 0.6 points', 'unseen:   88% ± 1.0 points', 'gap = 8 points', 'the gap is far bigger than either error: the drop is real']),
      word('The rule of thumb', 'If two results differ by less than about two standard errors, you cannot tell them apart. Say so, rather than claiming one is better.'),
      turnN('Training **95%**, unseen **90%**. How big is the gap, in percentage points?', 5, 0, '95 − 90 = **5 points**.'),
    ] },
  ],
  // Step 19: write it up
  [
    { title: 'How a results report is built', subject: 'Science', screens: [
      ev('A court case', 'A good case states the claim, shows the evidence, and is honest about what it cannot prove. A good report does the same.'),
      word('The six parts', '**Question**, **model and assumptions**, **verification** (is the code doing the maths right?), **validation** (is the maths a good enough picture of reality?), **results with uncertainty**, and **limits**. The Report template page has all six.'),
      word('Verification and validation', 'Your trim-speed test is **verification**: the code matches the formula. Comparing against a real aircraft\'s numbers would be **validation**. They answer different questions.'),
      turnR('Your tests pass. Does that prove the simulation matches a real aircraft?', 'No. Passing tests is verification: the code computes your formulas correctly. Whether the formulas describe a real aircraft is validation, a separate question.'),
    ] },
    { title: 'Why real autopilots are not learned', subject: 'Control', screens: [
      ev('A bridge', 'Nobody opens a bridge because it held up during a few test drives. Engineers calculate that it will hold, with a margin, before anyone crosses it.'),
      word('Proof, not just results', 'An aircraft autopilot must be certified. A PID has a stability margin you can calculate and prove. A controller found by evolution has numbers that work in tests, but no proof of what it does in a situation nobody tried.'),
      turnR('Why does a certified autopilot use PID rather than your evolved controller, even if the evolved one scored better?', 'Because a PID\'s stability can be proved mathematically; the evolved controller\'s behaviour can only be tested, never proved, and certification needs proof.'),
    ] },
  ],
];
