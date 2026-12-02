# Curriculum v3 (Dec 2026): 27 projects + research stage

Replaces the original small projects with fewer, bigger, 3D portfolio projects. Every project states who
uses that kind of model in the real world. The originals are archived, not deleted: 35 base projects, or 40
once the five audit-proposed projects are approved.

Two rules used when choosing. **If I cannot say in one line who uses it and what it prevents or
discovers, it is not in the curriculum.** And, added in Dec 2026 after the learner reviewed every
title: **a project needs a goal and something that pushes back.** Projects that were a phenomenon to
observe were replaced or reframed around the decision they lead to, because a simulation you only
watch does not make anyone want to build the next one. That removed the Galton board, the plain projectile explorer and the
"3D fluid simulator" with no application; fluids now appear as a tsunami warning, clinic airflow and
groundwater transport.

A third rule, added while the guides were being written: **step one of every guide draws something.**
No guide opens with a failing import or a page of setup; the first command puts the aircraft, the hall,
the creature, the field or the valley on the screen, and every later step ends in something you can look
at. Stages 0 to 5 all follow this.

## The projects

| New | Project | Stage | Replaces (old ids) |
|---|---|---|---|
| n0p1 | Nobody Is Flying It (aircraft autoland) | 0 Foundations | s0p1, s0p2, s0p4 |
| n0p2 | The Edge of Grip (the friction limit) | 0 | s0p3, s1p3 |
| n0p3 | Blood Over the Ridge (medical drone delivery) | 0 | s0p2, s3p5 |
| n1p1 | Dodge the Debris | 1 Scientific Programming | s1p2, s1p5 |
| n1p2 | Locust War | 1 | s1p4 |
| n1p3 | Ranger Patrol: Stopping the Poachers | 1 | s4p3 (agents) |
| n2p1 | Find the Submarine | 2 Mathematical Computing | s2p1 |
| n2p2 | Radiation Shield: Keep the Crew Alive | 2 | s2p2 |
| n2p3 | Build a Bridge That Doesn't Fall | 2 | s4p4, s1p3 |
| n2p4 | Ambulance Rush | 2 | s2p3, s2p4, s2p5, s1p1 |
| n3p1 | Voyager: Reach Neptune on One Tank | 3 Numerical Methods | s3p1, s3p2 |
| n3p2 | Landing on a Comet | 3 | new |
| n3p3 | Cholera: Stop It Before It Reaches the Town | 3 | s3p3 |
| n3p4 | The Drug Is Losing | 3 | s3p4 (nonlinear dynamics) |
| n4p1 | Beat the Wave | 4 PDEs | s5p6 |
| n4p2 | How Many Seconds Can You Buy? | 4 | s4p6 |
| n4p3 | Clear the Air | 4 | new (fluids with a use) |
| n4p4 | Restart the Heart | 4 | s4p7 |
| n4p5 | Fire Chief | 4 | new |
| n4p6 | Poison in the Well | 4 | s4p1, s4p2 |
| n5p1 | Galaxy Collision: A Billion Years in an Afternoon | 5 HPC + ML | s5p1, s5p3 |
| n5p2 | Crowd Crush: Get Them Out in Time | 5 | new |
| n5p3 | Teach a Creature to Walk | 5 | s5p4 |
| n5p4 | Hunt the Blight from the Air | 5 | new |
| n5p5 | AI Pilot: Landing the Booster | 5 | new |
| n5p6 | Flood Rescue Drones | 5 | new |
| n5p7 | Herds and Grassland | 5 | s4p5, s5p5 |
| n6p1 | Reproduce a Published Result | 6 Research | s6p1 |
| n6p2 | Uncertainty and Sensitivity | 6 | s6p2, s5p2 |
| n6p3 | Research Proposal and Pilot | 6 | s6p3 |

Capstone (stage 7): learner's choice. Malaria Defence is the suggested default, since it needs a
model, an optimiser, an AI and a 3D visual together.

## Core path

16 projects cover every concept: n0p1, n0p3, n1p1, n1p2, n2p1, n2p2, n2p4, n3p1, n3p2, n3p3, n3p4,
n4p1, n4p2, n4p3, n5p1, n5p3. The rest add depth.

## Concept coverage check against the original 35 (40 with audit items)

Covered: units and uncertainty propagation, significant figures, law of large numbers, Monte Carlo
convergence, kinematics, projectile motion with drag, exponential growth and decay, vectors,
root-finding, numerical differentiation and step-size error, convergence order, object-oriented
design, vectorisation, spatial neighbour search, Gaussian elimination and LU, conditioning and
regularisation, least squares (linear and nonlinear), Markov chains and stationary distributions,
eigenvectors and power iteration, graphs and shortest paths, priority queues, constrained
optimisation, ODE solvers and adaptive stepping, energy and angular momentum conservation,
calibration to real data, R0 as an eigenvalue, equilibria and stability, stiff systems and implicit
solvers, finite differences, CFL stability, advection-diffusion and upwinding, numerical dispersion,
the wave equation, reaction-diffusion, finite element assembly, agent-based and cellular models,
ensembles and uncertainty, profiling, threads, SIMD, GPU, octrees, backpropagation from scratch,
CNNs, surrogates, reinforcement learning, neuroevolution, time series and forecast skill,
reproducibility, Sobol sensitivity.

### Gaps found, and how they are closed

These concepts from the original curriculum no longer have a full project. They are planned as **side labs**:
short, one-session exercises attached to the project that needs them, not standalone projects.

| Gap | Old id | Plan |
|---|---|---|
| Damped and driven oscillator, resonance | s1p3 | Promoted into n2p3 (Build a Bridge That Doesn't Fall) as two full steps: natural frequencies from the eigenvalue problem, then a driven frequency sweep showing the resonance peak flatten with damping |
| Lotka-Volterra predator-prey, phase plane | s3p4 | Side lab attached to n3p4; full version available as the optional Lake Fishing Quotas project |
| Solar-plus-battery sizing | s3p5 | Side lab attached to n0p2 (cold chain already needs a power budget); full version as the optional Village Microgrid project |
| Pure 1D/2D heat equation as its own project | s4p1 | Folded into n4p6 (advection-diffusion) and n4p4 (reaction-diffusion); the pure diffusion case is the first validation step of both |
| Live HTTP API and JSON handling | s0p4 | Folded into n5p7's rainfall pipeline; n0p2 and n0p3 read local files |
| Statistical hypothesis testing of a trend | s4p5 | Kept as the side lab in step 5 of the n5p7 guide (trend significance with autocorrelation) |
| pandas-heavy tabular work | s1p1 | Reduced; appears in n3p3 (fitting to an outbreak series) and n5p7 (rainfall series) |

## Ideas kept but not placed

From the 20 future ideas: TB Hotspot Hunter, Malaria Defence, Smart Irrigation, Lake Fishing Quotas,
Village Microgrid, Smart Traffic Lights. They remain available as alternatives or capstones
(`src/content/ideas.ts`). Three of the list have since been placed: Stadium Evacuation became n5p2
(Crowd Crush), Herds and Grassland became n5p7, and Ambulance Placement became n2p4 (Ambulance Rush).

## Visuals

Every project has a 3D deliverable the learner builds. Separately, the app carries concept visuals
drawn on the 2D canvas by a small hand-rolled 3D layer (`src/lab/viz3d.ts`), attached to individual
guide steps in `src/content/v3/visuals.ts`. Stage 0 gained `aimlearn` (a release point that corrects itself from its own miss, and
the gain at which that loop diverges). Stage 5's are `crowdflow` (the hall and the doorway),
`walklearn` (an evolution strategy improving a gait), `dronescan` (footprint against altitude) and
`grassgraze` (regrowth, rain and a grazing trail), alongside `octree`, `merger` and `gradcheck`.
Every number a widget prints is computed by the same formula the guide asks the learner to write,
and the exported formulas are checked against the guides' VERIFIED numbers in `tests/v3viz.test.ts`.

## Honesty rules carried over

- Numbers in a guide are marked UNVERIFIED until a reference solution exists and has been run.
- Validation items name a number and a tolerance, or they are not validation.
- Where a project uses real data, the source and licence are recorded in the project's report.

## What employers screen on, added without adding projects (December 2026)

A career review of modelling-and-simulation, flight-dynamics and GNC roles turned up four things the
curriculum taught implicitly or not at all. None of them became a new project; each was absorbed into
work that already existed.

| Gap | Where it went | Net cost |
|---|---|---|
| MATLAB / Simulink | n5p5, as a second implementation of the PD loop, reconciled with the Python one to 1e-3 | one step |
| A commercial solver | n2p3 against Ansys Mechanical, n4p3 against Fluent, both after the learner's own solver works | one step each |
| Control theory | PID, overshoot and the gain limit in n0p1; root locus, margins and LQR in n5p5 | two steps + three steps |
| A written report | the existing final step of every guide, reshaped; `src/pages/Report.tsx` holds the template | zero |

Two rules govern these:

1. **The tool always comes after the learner's own implementation, never instead of it.** Reversed, the
   learner practises driving a GUI and loses the fundamental. Verification against an independent
   implementation is the skill; the commercial solver is just the independent implementation.
2. **The core 16 are the portfolio target, not all 30.** Stated on the Core page and in the report
   template, because six well-verified projects beat twenty unverified ones.

A second audit, prompted by the same review, checked which fundamentals the curriculum names. Present
and heavily used: Newton's method, matrices, sparse structure, interpolation, Monte Carlo, finite
differences, finite elements, eigenvalues, condition number, least squares, confidence intervals,
bootstrap, convergence order, resonance. Missing, and now added as single steps inside existing
projects: the SVD (n2p1, where the condition number already lives), the FFT and Parseval (n2p3, where
the natural frequencies already live), and Taylor expansion and truncation error, which the step-size
work already measured without naming (n0p1).

Not covered, and deliberately not: proof-based mathematics. Real analysis and linear algebra as theory
come from coursework, and the app says so rather than pretending otherwise.
