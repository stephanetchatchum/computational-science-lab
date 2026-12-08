# Writing lessons

Every build step in a project opens with short lessons that teach what the step needs, **before** the learner builds it. The order is always **learn a small chunk → build it → see it on screen**. Project 1 (`n0p1`) is the finished reference: read `src/content/v3/lessons0.ts` (the lessons) and `src/lab/v3/lessons01.ts` (its interactive pictures) before writing anything.

## Who the learner is

Assume they know **nothing** unless it was taught in an earlier project (see the concept map below). They have ADHD: short screens, something to look at or move on almost every screen, no walls of text. A placement check showed they can do: fractions, solving 2x + 6 = 20, squares and square roots, y = mx + c (slope and intercept), Pythagoras, and they know a derivative is a rate of change. They know the definitions of speed/velocity, acceleration, F = ma and weight, but were weak at using them. In Python they knew variables, loops, functions, `=` vs `==`. Everything else is new to them.

## Lesson shape

A lesson is 3 to 8 screens (14 at most), **one idea per screen**, in this order where it fits:

| kind | builder | what it is |
|---|---|---|
| everyday | `ev(title, text, svg?)` | the idea in everyday life, before any technical word |
| recall | `recall(title, text)` | "From earlier": an idea taught in an earlier project or step, in one or two sentences, naming where it was taught |
| picture | `pic(title, text, widget, preset?)` or `svgPic(title, text, svg)` | something to look at |
| word | `word(title, text)` | the technical word(s), defined in plain language. **At most one or two new words per screen** |
| board | `board(title, lines, text?)` | worked maths, revealed one line at a time. Short lines. Spot the pattern before naming the formula |
| play | `play(title, text, widget, preset?)` | an interactive picture to move |
| code | `code(title, text, snippet)` | a few lines of Python. Show the syntax on a **different, generic example**, never the learner's solution |
| turn | `turnN(ask, answer, tol, reveal)` or `turnR(ask, reveal)` | **every lesson ends with one.** Prefer a number the build will use. The reveal shows the working and the final number in bold: `**11,449 m**` |

Writing rules:
- Plain words. Short sentences. Text on everyday/word/recall screens: 90 words at most, usually under 60.
- Never use a word before it is explained. If a screen needs two new ideas, make two screens.
- British spelling (metre, colour, optimise). No exclamation marks. No "simply", "just", "easy".
- Markup: `**bold**` and `{{code}}` only. No backticks, no italics with single asterisks. Inside single-quoted TypeScript strings escape apostrophes: `'it\'s'`.
- Lessons per step: 1 to 4. Give each a `subject`: `'Maths' | 'Physics' | 'Programming' | 'Control' | 'AI' | 'Statistics' | 'Science'`.
- `LESSONS[i]` is taught before `guide.steps[i]` (the guide's step list, in order; there is no entry for the setup step). Every step must have at least one lesson.
- If an idea was taught earlier, use a `recall` screen, not a full lesson. A short reminder plus one new screen is often enough.
- Every number in a lesson must be computed, not typed from memory. Compute it (Python or node), and add a test for it.

## Interactive pictures

Write them in `src/lab/v3/lessons/<id>.ts`. Names **must** start with `<id>_` (for example `n2p1_matrixmul`). Copy the patterns in `src/lab/v3/lessons01.ts`:
- `VIZ.name = { ...STEP, title, eq, note, h, params: [{ k, label, min, max, val, step, unit? }], init(), draw(c, S, P), stats(S, P) }`. Add `autoplay: true, resetOnParam: true` and a `step(S, dt, P)` for animation.
- Slider values arrive as strings: always `Number(P.x)`.
- `c.view(x0, x1, y0, y1, equal)` sets world coordinates. `c.path(points, colour, width)` and `c.dot(x, y, r, colour)` take **world** coordinates. `c.txt(sx, sy, text, colour, size, align)` takes **screen** coordinates (`c.X(x)`, `c.Y(y)`) and draws with its **top** at sy, so to put text above a point use `c.Y(y) - 18`.
- Use the shared `arrow(c, x0, y0, x1, y1, colour, label?, width?, side?)` (the label sits beside the arrow; `side` = 1 or −1 picks which side), `box`, `ground`, the colours `LESSON FORCE UP BACK MUTED`, and `rng(seed)` / `gaussian(r, sigma)` for repeatable randomness.
- Keep `eq` to one line, separating parts with `  ·  `. `note` explains what to do and what to notice, in plain words.
- Export the maths each picture computes as plain functions and test them.
- Labels must never sit on top of lines or other labels. Check by screenshot (below).

Inline drawings for non-numeric ideas (a folder tree, a loop diagram) use `S, T, R, A, DEFS` from `lessonKit`; see `SVG_LOOP` and `SVG_FILES` in `lessons0.ts`.

## Checking your work

1. `npx tsc --noEmit -p .` — no errors in your files (ignore other projects' files, which other people are editing at the same time).
2. `npx vitest run tests/lessons_all.test.ts tests/lessons_<id>.test.ts` — structure, answers, your numbers.
3. Screenshots: run `python3 /home/claude/work/shot.py <port> <id>` while `npx vite --port <port>` is running in the background. It saves every play/picture screen of your project to `/home/claude/work/shots/<id>/`. Open them and fix overlaps, empty pictures and unreadable labels.

## Concept map: who teaches what

A project **owns** the ideas listed against it: it teaches them in full. Anything owned by an **earlier** project is a `recall`, naming where it was taught (for example "Project 4, Locust War, step 3"). If you need an idea nobody owns, teach it, and list it in your report.

**Project 1, n0p1, Nobody Is Flying It (done):** running Python files and packages; variables, functions, `return`; dictionaries; (x, y, z) coordinates and units; parent/child objects; sin, cos, tan and SOH CAH TOA; radians; speed × time; frames, `update()`, `time.dt`; acceleration; vectors and components, speed by Pythagoras; attributes; `if`/`else`; force, newtons, F = ma; mass vs weight, net force; the four forces; lift formula; squaring (v²); rearranging formulas; stall; tests, `assert`, `np.isclose`, pytest, floating-point rounding; drag; splitting a slanted force; glide ratio; sink rate; `Text` and f-strings; fixed time step; truncation error and first order; open vs closed loop; energy ½mv² (briefly); error; a controller as y = mx + c; fitness functions; feedback; P, I and D; integral as accumulated area; overshoot and damping; matplotlib line plots; stability and gain limits; sweeps and `sys.argv`; evolutionary algorithms (population, generation, elite, mutation); the normal distribution and σ; `sorted` and slicing; noise and random seeds; the law of large numbers; survival rate and standard error √(p(1−p)/n); crab angle; moments (force × distance); overfitting and unseen tests; comparing results with their errors; report structure; verification vs validation.

**Project 2, n0p3, Blood Over the Ridge:** NumPy arrays and 2D grids; loading data files; interpolation between grid points; projectile motion with drag as two coupled equations; work, energy, power, joules, watts, battery watt-hours; constrained optimisation with a grid search; measurement noise and averaging; estimating a hidden quantity from measurements (wind from the drone's drift); learning a correction from repeated misses; Monte Carlo runs, histograms and percentiles.

**Project 3, n1p1, Dodge the Debris:** circular orbits and orbital speed; root finding (bisection, Newton's method); numerical derivatives and finite differences; the best step size (truncation against rounding error) and machine epsilon; loops vs vectorised NumPy; timing code; algorithm cost and big-O (n² vs n log n); spatial hashing and k-d trees for close pairs; relative motion and closest approach; kinetic energy of a collision.

**Project 4, n1p2, Locust War:** agent-based models and boid rules (separation, alignment, cohesion); neighbour grids (recall spatial hashing); vector fields such as wind; exponential and logistic population growth; forecasting against a baseline; forecast error measures (mean absolute error, RMSE); allocating a limited resource.

**Project 5, n2p1, Find the Submarine:** matrices and vectors, matrix-vector multiplication, Ax = b; Gaussian elimination; LU factorisation; speed of sound and time of flight; inverse problems; least squares; condition number and how errors grow; the SVD; regularisation; tracking a moving target (a simple Kalman filter).

**Project 6, n2p2, Radiation Shield:** probability and random sampling; exponential attenuation e^(−μx) and mean free path; inverse-transform sampling; Monte Carlo uncertainty (recall standard error); scattering; dose and its units (gray, sievert); spending a mass budget.

**Project 7, n2p4, Ambulance Rush:** graphs (nodes, edges, weights); priority queues and heaps; Dijkstra's shortest path; time-dependent costs; random travel times; discrete-event simulation; comparing policies; choosing locations (facility location).

**Project 8, n3p1, Voyager:** differential equations dy/dt = f(t, y); Euler (recall the fixed step from Project 1), midpoint and RK4; order of accuracy measured on a log-log plot; adaptive step size; Newton's law of gravitation and two-body orbits; conservation of energy and angular momentum; gravity assists and changing reference frame; searching for a launch (shooting method).

**Project 9, n3p2, Landing on a Comet:** G, weak gravity and escape speed; gravity from a shape (adding up many small masses); bouncing and the coefficient of restitution; solving a mission backwards; sensitivity and how precise inputs must be.

**Project 10, n3p3, Cholera:** compartment models (SIR, SEIR); R0 and thresholds; systems of ODEs; networks for spread (recall graphs from Project 7); fitting a model to data and holding data back; identifiability; comparing interventions at equal cost.

**Project 11, n3p4, The Drug Is Losing:** exponential growth and mutation; drug concentration, decay and half-life; stiffness; implicit methods (backward Euler, solved with Newton: recall Project 3); predator and prey (Lotka-Volterra) and phase portraits; searching over schedules; sensitivity analysis.

**Project 12, n4p1, Beat the Wave:** the Julia language basics; partial differential equations; finite differences on a grid (recall Project 3); the shallow-water equations; conservation laws; the CFL condition; wave speed √(gh); shoaling and run-up; validating against observations.

**Project 13, n4p2, How Many Seconds Can You Buy?:** the wave equation in 3D; P and S waves; travel time; numerical dispersion; absorbing boundaries; layers, reflection and refraction (Snell's law); seismograms; locating a source by inversion (recall Project 5).

**Project 14, n4p3, Clear the Air:** velocity fields and pressure; divergence and incompressible flow; advection and diffusion; Stable Fluids (semi-Lagrangian advection, pressure projection, the Poisson equation, Jacobi iteration); buoyancy; aerosol transport; exposure and the Wells-Riley infection risk; validating CFD; Ansys Fluent.

**Project 15, n5p1, Galaxy Collision:** the N-body problem and direct summation (recall big-O); softening; leapfrog and why it conserves energy well; octrees and Barnes-Hut; profiling; optimising in stages; rotation curves and dark matter.

**Project 16, n5p3, Teach a Creature to Walk:** rigid bodies and joints; contact and friction; torque (recall moments); neural networks as controllers; gradients, gradient descent and checking gradients; comparing evolution with gradients fairly; generalisation (recall overfitting).
