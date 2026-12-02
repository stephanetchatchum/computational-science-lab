/**
 * NEW CURRICULUM (Dec 2026), stages 0-3.
 *
 * Written at the learner's request: fewer, bigger, 3D portfolio projects that each have an obvious
 * real-world use, instead of 40 small exercises. Every project here states who uses this kind of
 * model in the real world. Concept coverage is checked against the old 40 in docs/CURRICULUM_V3.md.
 *
 * Numbers inside guides are marked UNVERIFIED until a reference solution exists and has been run.
 */
import type { LegacyProject } from '../legacy/curriculum.js';

export const PROJECTS_V3_03: LegacyProject[] = [
  /* ============================================================ STAGE 0 - Computational Foundations */
  {
    id: 'n0p1',
    title: 'Nobody Is Flying It',
    stage: 0,
    domain: 'Aviation Safety',
    difficulty: 'Beginner',
    time: '3 weeks',
    prereqs: [],
    concepts: {
      math: [
        'Vectors, and splitting motion into along-track and vertical',
        'Turning a continuous law into small steps: v += a·dt, and proving the step is small enough',
        'Mean, standard deviation and standard error over a thousand noisy approaches',
        'Optimisation by selection: a fitness score, keep the best, mutate, repeat',
      ],
      physics: [
        'Lift and drag, angle of attack, and the stall',
        'Glide ratio: how far you travel for every metre you lose',
        'The glideslope and the flare, and why sink rate is what kills you, not speed',
        'Crosswind as a vector problem: the aircraft points one way and travels another',
      ],
      programming: [
        'Python functions, loops and NumPy arrays; flying a hundred approaches at once',
        'Seeded random numbers, so a result you get today you can get again tomorrow',
        'pytest against exact hand calculations, and comparing floats with tolerances',
        'Keeping the physics separate from the drawing, so the physics can be tested',
      ],
    },
    context:
      "Nearly half of all commercial jet accidents happen during final approach or landing, a phase that is about 5% of a flight. Garmin's Autoland, certified in May 2020, is the first certified system that lands an aircraft with no one flying it; it is now on more than 2,500 aircraft, and in December 2025 it landed a King Air by itself after both pilots were incapacitated by a pressurisation failure. The certified system is classical control, because certification demands provable behaviour. What you build here is the research version: a controller that learns.",
    explain:
      "A twin-engine plane, 2,000 feet up, lined up on a runway. The pilot is unconscious. Nobody is flying it. You write the thing that flies it. It starts out hopeless: it stalls, it porpoises, it flares at thirty metres and drops the plane onto the numbers, it floats the whole runway and goes off the end. You keep whichever attempts got closest to a survivable touchdown, change them slightly, run again. Then you put a crosswind in. Then you kill an engine. Then you give it a runway it has never seen, and find out whether it learned to land or just memorised one approach.",
    firstWin:
      'Early win: a 3D runway and an aircraft on final, with your first controller putting it into the ground at nine metres a second and the sink-rate readout telling you exactly how badly.',
    problem:
      'Model an aircraft on approach as a point mass with lift, drag and thrust, with the stall as a hard limit on lift coefficient. Validate against exact results: trim speed from the lift equation, glide ratio with the engine out, and the sink rate on a 3-degree glideslope. Prove your time step is small enough by halving it. Write a controller as a handful of numbers mapping height and speed to pitch and throttle, and evolve it: fitness is touchdown sink rate, runway position and whether it stalled. Add noise (engine response, wind gusts, altimeter error) and report the survival rate over 1,000 approaches with its standard error. Then test on a runway length, wind and weight the controller never trained on, and report the drop honestly.',
    deliverableType: '3D approach-and-landing viewer plus an evolved controller and a validated flight model',
    deliverableWhy:
      'The claim is that the controller learned to land, and that claim only means something measured on approaches it never trained on. The 3D view is how you see what it is actually doing on the flare.',
    dataSource:
      'Self-generated. The flight model is checked against exact results from the lift equation and the glide ratio, and against published approach speeds for a light twin.',
    milestones: [
      'Lift, drag and the stall, validated against the trim speed from the lift equation.',
      'Glide with the engine out, matching the exact glide-ratio distance, and a step-size convergence check.',
      'The 3-degree glideslope and the flare, with sink rate at touchdown as the number that matters.',
      'A controller written as a few numbers, and an evolution loop that improves it.',
      '1,000 noisy approaches: survival rate with its standard error.',
      'Crosswind and an engine failure, then a test on conditions never trained on.',
    ],
    validation: [
      'Trim speed matches sqrt(2mg / (rho S C_L)) exactly; for 2,200 kg, 16 m2 wing and C_L 1.6 the stall is 37.10 m/s.',
      'With the engine off at a glide ratio of 17, the aircraft covers exactly 17 km from 1,000 m, and the sink rate on a 3-degree slope at 70 m/s is 3.664 m/s.',
      'Halving the time step changes the touchdown sink rate by less than 1%, and the evolved controller is scored on conditions absent from training.',
    ],
    tools: ['Python 3', 'NumPy', 'Ursina', 'pytest', 'Matplotlib'],
    extensions: [
      'Add wind shear on short final, which is what brings real aircraft down.',
      'Give the controller a noisy altimeter and see how much worse it gets.',
      'Replace evolution with a policy-gradient method and compare how many approaches each needs.',
    ],
  },
  {
    id: 'n0p2',
    title: 'The Edge of Grip',
    stage: 0,
    domain: 'Autonomous Vehicles',
    difficulty: 'Beginner',
    time: '3 weeks',
    prereqs: ['n0p1'],
    concepts: {
      math: [
        'Curvature: a corner is one over its radius, and that is what links steering to the path taken',
        'Exponential approach to a limit, and the meaning of a time constant',
        'Monte Carlo over grip, and the distribution of lap times and crashes',
        'Comparing two controllers fairly on identical tracks and identical conditions',
      ],
      physics: [
        'The friction circle: one grip budget, spent on braking or on turning, never fully on both',
        'Centripetal acceleration a = v²/r and the cornering limit v² / r ≤ μg',
        'Stopping distance v² / 2μg, and what happens past the limit when the tyre slides',
        'Tyre temperature: grip depends on it, it builds as you work the tyre and decays toward ambient',
      ],
      programming: [
        'Running fifty cars at once with arrays instead of a loop',
        'Seeded randomness for repeatable laps',
        'Tests written against exact hand calculations',
        'A 3D track viewer with the racing line and the grip budget drawn',
      ],
    },
    context:
      'Every autonomous vehicle has to respect the same limit: the tyres can only produce so much force before they let go, and that budget is shared between braking and turning. Stability control, anti-lock braking and autonomous emergency braking are all built on this one constraint, and the same v² / r ≤ μg comes back when your booster lands in Stage 5 and when your creature learns to walk.',
    explain:
      'A car on a track, and the only thing stopping it going faster is grip. Brake too late and it ploughs straight on; turn too hard and the back steps out. Your program does not know any of that. It starts by spinning out on the first corner. Then it finds the edge of grip on its own, and starts carrying speed through corners it used to crash on. Cold tyres make the first lap treacherous and overdriving them makes grip fall away, so it has to learn patience as well as speed.',
    firstWin:
      'Early win: a 3D track with your car taking a corner at exactly the speed the friction limit allows, and sliding off the moment you ask for one metre per second more.',
    problem:
      'Build a car as a point mass with a friction circle: total grip μg shared between longitudinal and lateral demand. Validate against exact results: the cornering limit sqrt(μgr) and the stopping distance v²/2μg, on dry and wet surfaces. Add tyre temperature as an exponential approach to a working temperature, with grip a function of it. Write a controller as a few numbers mapping speed and upcoming curvature to throttle, brake and steering, and evolve it against a fitness of lap time with a crash penalty. Report the degenerate behaviours you get from a careless score. Run Monte Carlo over grip variation and report lap-time distribution and crash rate with confidence intervals. Finish by testing on a track the controller never saw.',
    deliverableType: '3D track viewer plus an evolved driver and a validated vehicle model',
    deliverableWhy:
      'A lap time means nothing without the crash rate beside it and a track the controller never trained on. The 3D view with the grip budget drawn is how you see whether it is driving at the limit or well inside it.',
    dataSource:
      'Self-generated. The vehicle model is checked against exact friction-limit results, with friction coefficients from published tyre data.',
    milestones: [
      'The friction circle, validated against the exact cornering limit and stopping distance.',
      'A track as a sequence of curvatures, and a car that can be driven round it.',
      'Tyre temperature as an exponential approach, with grip depending on it.',
      'A controller written as a few numbers, and an evolution loop that improves lap time.',
      'A reward study: at least three fitness scores, including one that learns to crawl and never crash.',
      'Monte Carlo over grip, then a test on an unseen track, with confidence intervals.',
    ],
    validation: [
      'On dry tar (μ = 1.0) a 50 m corner is limited to exactly 22.147 m/s, which is 79.7 km/h, and braking from 30 m/s takes 45.87 m.',
      'Wet it to μ = 0.4 and the same corner allows 14.007 m/s and the stopping distance becomes 114.68 m.',
      'Tyre temperature follows T_amb + (T0 - T_amb)·exp(-kt) to within 1e-6 of the analytic solution, and the evolved driver is scored on a track absent from training.',
    ],
    tools: ['Python 3', 'NumPy', 'Ursina', 'pytest', 'Matplotlib'],
    extensions: [
      'Add weight transfer, so braking loads the front tyres and changes where the grip is.',
      'Add a damp patch on one corner and see whether the controller learns to respect it.',
      'Optimise the racing line itself rather than the controller, and compare the two.',
    ],
  },

  {
    id: 'n0p3',
    title: 'Medical Drone Delivery: Blood Over the Hills',
    stage: 0,
    domain: 'Health Logistics',
    difficulty: 'Beginner',
    time: '2-3 weeks',
    prereqs: ['n0p1'],
    concepts: {
      math: [
        'Vectors in 3D: position, velocity, adding a wind vector to an air speed',
        'Interpolation: reading a height from a grid between its points',
        'Expected value: the average cost of a delivery over many random days',
      ],
      physics: [
        'Projectile motion with air drag, for the package drop',
        'Drag and power: why flying into wind costs more energy than flying with it',
        'Energy budget: battery capacity in watt-hours against power in watts',
      ],
      programming: [
        'Reading a digital elevation model and turning it into a 3D surface',
        'Simulating sensor noise, and the difference between true and measured position',
        'A 3D flight viewer with terrain, the drone and the dropped package',
      ],
    },
    context:
      'Zipline has flown tens of thousands of blood and vaccine deliveries in Rwanda and Ghana since 2016, and the mission planning behind each flight is this calculation: can the battery make the round trip in this wind, and where must the package be released so it lands on the pad? Blood has a short shelf life and rural clinics cannot store every type, so the flight either arrives in time or the unit is wasted.',
    explain:
      'A drone takes off with two units of blood, climbs over a ridge, and has to come back. The wind is against it one way and behind it the other, and the battery does not care about your optimism. You build the energy budget, then the drop: release the package too late and it overshoots the pad, because it keeps the drone\'s forward speed and air drag only slows it so much. Then add the part that makes it real: your GPS lies to you by a few metres and your barometer drifts, so the drone does not know exactly where it is.',
    firstWin:
      'Early win: a 3D terrain with your drone crossing it and the package arcing down onto the clinic pad.',
    problem:
      'Build a drone mission simulator over a real digital elevation model. Model cruise power as a function of air speed and wind, and integrate energy to get battery state along a route; refuse any route that cannot return. Model the package drop as projectile motion with quadratic drag, and solve for the release point that lands on a pad. Then add noise: GPS error of a few metres and barometer drift, and measure the landing error distribution over 1,000 flights. Report mean miss distance, 95th percentile, and the fraction of flights that fail to return. Show that the mean miss converges as 1/sqrt(N).',
    deliverableType: '3D terrain flight viewer (Ursina) plus tested mission modules',
    deliverableWhy:
      'The 3D view shows whether the route clears the ridge, which no table can. The claims rest on the drop solver reproducing the analytic no-drag answer when drag is set to zero, and on the energy budget being conservative.',
    dataSource:
      'A digital elevation model tile (SRTM via a public mirror, or a generated ridge if offline) and a NASA POWER wind series.',
    milestones: [
      '3D vectors and an elevation grid with bilinear interpolation, both tested.',
      'A cruise power model and an energy budget that refuses routes with no return margin.',
      'Package drop with quadratic drag, and a solver for the release point.',
      'Sensor noise: GPS and barometer error, true against measured state.',
      '1,000-flight Monte Carlo: landing error distribution and failure rate, with convergence shown.',
      '3D viewer: terrain, route, drone, package arc and pad.',
    ],
    validation: [
      'With drag set to zero the drop solver matches the analytic range v sqrt(2h/g) to within 1e-9.',
      'The elevation interpolation returns the exact grid value at grid points, and is monotone between them.',
      'A route whose energy requirement exceeds battery capacity is always refused, including when the wind is applied in the worst direction.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina', 'pytest', 'rasterio'],
    extensions: [
      'Add a parachute and compare the landing accuracy against the ballistic drop.',
      'Plan the lowest-energy route over the terrain (this becomes a graph search in Stage 2).',
      'Add a battery degradation model and ask how many flights a battery is good for.',
    ],
  },

  /* ============================================================ STAGE 1 - Scientific Programming */
  {
    id: 'n1p1',
    title: 'Dodge the Debris: Keep the Station Alive',
    stage: 1,
    domain: 'Space Situational Awareness',
    difficulty: 'Intermediate',
    time: '3 weeks',
    prereqs: ['n0p1'],
    concepts: {
      math: [
        'Root-finding: bisection and Newton, and when each one fails',
        'Numerical derivatives, and the step size that minimises total error',
        'Relative motion: closest approach as a minimisation in time',
      ],
      physics: [
        'Orbital motion under a central force, and circular orbit speed',
        'Why a lower orbit is a faster orbit, and what that does to relative speeds',
        'Collision energy at 10 km/s, and why a 1 cm bolt matters',
      ],
      programming: [
        'Vectorising: from a Python loop over 20,000 objects to NumPy arrays',
        'Spatial data structures: a uniform grid and a k-d tree, with measured speedups',
        'Classes for objects with state, and why the array version is 100x faster',
      ],
    },
    context:
      'There are more than 35,000 tracked objects in orbit and the US Space Force issues conjunction warnings to satellite operators daily. The ISS has performed dozens of debris avoidance manoeuvres. The 2009 Iridium-Cosmos collision created thousands of new fragments, and Starlink alone now performs tens of thousands of automated avoidance manoeuvres per year. Screening every pair for close approaches is exactly the computation you build.',
    explain:
      'Twenty thousand objects are circling the Earth at eight kilometres a second, and one of them is a space station with people on it. Your job is to find out, every day, which ones are going to come too close, and how long you have to move. Checking every pair is two hundred million comparisons per time step, so the station would learn about the collision afterwards. You find the trick that makes it fast enough to matter, then work out the exact moment of closest approach, then decide whether to burn.',
    firstWin:
      'Early win: a 3D Earth with thousands of objects orbiting it, and a red flash the moment one of them lines up on the station.',
    problem:
      'Propagate 20,000 catalogued objects on circular and slightly elliptical orbits in 3D. Build the screening pipeline three ways and time all three: brute-force pairs, a uniform spatial grid, and a k-d tree. For each candidate pair, find the time of closest approach by minimising the distance (bisection on the derivative, then Newton for refinement) and report the miss distance and relative speed. Compare numerical derivatives against the analytic one and find the step size with the smallest total error. Finish with a 3D viewer showing the catalogue and live warnings, and a table of measured runtimes and speedups.',
    deliverableType: '3D orbital viewer (Ursina or VisPy) plus a timed screening pipeline',
    deliverableWhy:
      'Seeing 20,000 objects orbit makes the scale real. The engineering claim is the speedup table, and it must be measured, not asserted: the grid and tree results must agree exactly with brute force on a small catalogue.',
    dataSource:
      'A generated catalogue with realistic altitude and inclination distributions. Optionally real TLEs from CelesTrak if the network allows.',
    milestones: [
      'An object class and a 3D propagator, then the same thing vectorised, with a measured speedup.',
      'Root-finding: bisection and Newton, tested against known roots, and a derivative step-size study.',
      'Closest approach between two objects, solved and tested against an analytic case.',
      'Brute-force screening, then a uniform grid, then a k-d tree, with identical results and a timing table.',
      'A warning report: pairs, times, miss distances and relative speeds.',
      '3D viewer: Earth, the catalogue, and live conjunction warnings.',
    ],
    validation: [
      'The grid and k-d tree find exactly the same close pairs as brute force on a 2,000-object catalogue.',
      'For two coplanar circular orbits with a known crossing geometry, the computed closest approach matches the analytic value to within 1 metre.',
      'The derivative step-size study shows the expected V shape, with the minimum near the theoretical sqrt(machine epsilon) scale.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina', 'pytest'],
    extensions: [
      'Add J2 (the Earth\'s bulge) and watch orbital planes precess.',
      'Simulate a collision and propagate the fragment cloud (the Kessler syndrome).',
      'Plan an avoidance burn: the smallest velocity change that clears the miss distance.',
    ],
  },
  {
    id: 'n1p2',
    title: 'Locust War: Save the Harvest',
    stage: 1,
    domain: 'Agricultural Early Warning',
    difficulty: 'Intermediate',
    time: '3 weeks',
    prereqs: ['n0p3'],
    concepts: {
      math: [
        'Vector averages: the three flocking rules as sums over neighbours',
        'Advection: a cloud carried by a wind field',
        'Growth rates: how a swarm multiplies between generations',
      ],
      physics: [
        'Transport by wind: downwind drift and why swarms follow seasonal wind systems',
        'Emergence: simple local rules making large-scale structure',
        'Diffusion as the random part of movement',
      ],
      programming: [
        'Object-oriented agents first, then the same model as NumPy arrays',
        'Neighbour search with a grid, and the cost of getting it wrong',
        'Reading gridded wind and rainfall data, and interpolating it in space and time',
      ],
    },
    context:
      "The FAO's Desert Locust Information Service forecasts swarm movement to direct spraying, because a swarm eats its own weight daily and the 2019-2021 upsurge in the Horn of Africa damaged crops across ten countries. Forecasts combine wind fields with breeding conditions after rain, which is the structure of the model you build.",
    explain:
      'A swarm is eating its way across a country and you have three spray planes. Nobody is steering the swarm: each insect reacts only to the few around it and to the wind, and out of that comes a cloud that crosses borders. You build it twice, slowly and clearly first, then fast enough to run a hundred thousand of them. Then you have to decide where to send the planes tomorrow, knowing the swarm will have moved by the time they get there and that rain two weeks ago is about to produce a new generation.',
    firstWin:
      'Early win: a 3D swarm of ten thousand locusts drifting over East African terrain on real wind, with your first spray run cutting a hole in it.',
    problem:
      'Implement the three flocking rules (separation, alignment, cohesion) for agents in 3D, first as a class-per-agent model, then vectorised with a grid-based neighbour search. Verify the vectorised version reproduces the object version exactly for a small identical seed. Add a wind field from gridded reanalysis data, interpolated in space and time, plus a random diffusion term. Add a breeding rule driven by rainfall-derived vegetation, so the swarm grows or shrinks between generations. Forecast swarm position 7, 14 and 30 days ahead, and score the forecast against a withheld run. Report the measured speedup from objects to arrays and from naive to grid neighbour search.',
    deliverableType: '3D swarm viewer (VisPy or Ursina) plus a tested forecasting model',
    deliverableWhy:
      'The 3D cloud is the only honest way to show a forecast that is a distribution, not a point. The validation is that the two implementations agree and that forecasts are scored against data the model never saw.',
    dataSource:
      'Gridded wind and precipitation from NASA POWER or ERA5. Swarm observations are generated by a withheld run, since real locust observations are sparse.',
    milestones: [
      'The three rules, agent by agent, with a unit test for each rule in isolation.',
      'The vectorised version, matching the agent version bit for bit on a small seeded case.',
      'Grid-based neighbour search with a measured speedup over the naive version.',
      'Wind advection and diffusion from real gridded data, interpolated in space and time.',
      'A breeding rule driven by rainfall, and a swarm size trajectory.',
      '3D viewer and a forecast scorecard at 7, 14 and 30 days.',
    ],
    validation: [
      'The vectorised model and the agent model give identical positions (to 1e-12) for 200 agents over 100 steps with the same seed.',
      'With the rules switched off and a constant wind, the swarm centre moves exactly at the wind speed.',
      'Forecast skill is reported against a withheld run, with a baseline (pure wind drift) for comparison, so improvement is measurable.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'VisPy or Ursina', 'pytest', 'xarray'],
    extensions: [
      'Add spraying: remove a fraction of the swarm in a chosen area and measure the effect.',
      'Fit the flocking parameters to an observed swarm shape.',
      'Couple to a vegetation index from satellite data instead of rainfall alone.',
    ],
  },
  {
    id: 'n1p3',
    title: 'Ranger Patrol: Stopping the Poachers',
    stage: 1,
    domain: 'Conservation Enforcement',
    difficulty: 'Intermediate',
    time: '3 weeks',
    prereqs: ['n1p2'],
    concepts: {
      math: [
        'Probability of detection: one over the cells, and what repeated looks do to it',
        'Expected value under a budget: you cannot be everywhere, so where do you go',
        'Comparing strategies on identical scenarios, with confidence intervals',
        'Random walks, and why a poacher who avoids roads is harder to find',
      ],
      physics: [
        'Movement on terrain: slope decides speed, for both sides',
        'Detection range as a function of cover and distance',
        'Why a reserve boundary is the cheapest place to intercept, and the easiest to avoid',
      ],
      programming: [
        'Agents with their own state and intentions, then the same thing as arrays',
        'A grid of cells with a neighbour search, reused from the swarm',
        'Scoring hundreds of seasons and reporting a difference honestly',
      ],
    },
    context:
      'Ranger patrols cover a fraction of a reserve on any given day, and poachers choose where and when to enter. Where to patrol is a live operational question for every protected area in southern and eastern Africa, and systems like SMART and PAWS exist precisely because the answer is not obvious. Rhino and elephant poaching are driven by organised networks that learn patrol habits, which is what makes a predictable patrol worse than a random one.',
    explain:
      'A reserve, a handful of rangers, and people coming over the fence at night to kill rhinos. You cannot watch all of it. You write the thing that decides where the rangers walk tomorrow, and it starts out hopeless: it patrols the same ridge every day while the poachers walk in through the far valley. Then it starts learning where they actually come from, and the poachers start learning where the rangers are. Whichever side adapts faster wins, and you get to watch that happen.',
    firstWin:
      'Early win: a 3D reserve with ranger tracks and poacher tracks crossing it, and the first interception lighting up.',
    problem:
      'Build a reserve as a terrain grid with entry points, water holes and animal density. Model poachers who enter at a chosen point, move toward animals avoiding open ground, and leave. Model rangers with a patrol budget, a travel speed set by slope, and a detection probability that falls with distance and cover. Validate the detection model against exact probabilities: k patrols among N cells catches a fixed poacher with probability k/N, and m independent looks at probability p each give 1 - (1-p)^m. Then compare strategies over 500 seasons on identical seeds: fixed patrol routes, random patrols, hotspot patrols based on past detections, and one that models where poachers will go next. Report interceptions and animals lost with confidence intervals. Finally let the poachers adapt to the ranger pattern and see which strategies survive that.',
    deliverableType: '3D reserve viewer with live patrol and poacher tracks, plus a scored strategy comparison',
    deliverableWhy:
      'The result is a ranked patrol strategy with confidence intervals, and the adaptive-poacher test is what separates it from a strategy that only works against an opponent who never learns.',
    dataSource:
      'Real elevation for the terrain. Poacher behaviour is modelled, not fitted, because real incursion data is restricted for obvious reasons, and the report says so.',
    milestones: [
      'A reserve on real terrain, with movement speed set by slope for both sides.',
      'A detection model validated against the exact k/N and 1-(1-p)^m probabilities.',
      'Poachers with a goal and a route choice, and rangers with a budget.',
      'Four patrol strategies, scored over 500 identical seasons with confidence intervals.',
      'Adaptive poachers who learn the ranger pattern, and the strategies that survive it.',
      '3D viewer with both sides tracks and the interceptions marked.',
    ],
    validation: [
      'With a stationary poacher and k random patrols among N cells, the measured interception rate matches k/N within its confidence interval.',
      'With m independent looks at detection probability p, the measured rate matches 1-(1-p)^m to within 1%.',
      'Every strategy is scored on the same 500 seeds, and no difference is reported as real unless the confidence intervals separate.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina', 'pytest', 'rasterio'],
    extensions: [
      'Add informants: a small chance of knowing an entry point in advance, and what that is worth.',
      'Add a camera trap network and optimise where to put it under a budget.',
      'Let both sides learn at once and look for an equilibrium.',
    ],
  },

  /* ============================================================ STAGE 2 - Mathematical Computing */
  {
    id: 'n2p1',
    title: 'CT Scanner From Scratch: Seeing Inside',
    stage: 2,
    domain: 'Medical Imaging',
    difficulty: 'Intermediate',
    time: '3-4 weeks',
    prereqs: ['n1p1'],
    concepts: {
      math: [
        'Linear systems: writing a measurement as A x = b, and solving it',
        'Gaussian elimination and LU decomposition, written by hand',
        'Ill-conditioning and regularisation: why a tiny noise can wreck a solution',
      ],
      physics: [
        'Beer-Lambert attenuation: how X-rays are absorbed along a line',
        'The Radon transform: a projection is a line integral',
        'Dose against noise: fewer angles means less radiation and a worse image',
      ],
      programming: [
        'Sparse matrices, and why the dense version runs out of memory',
        'Iterative solvers (conjugate gradient) against direct ones',
        'Rendering a 3D volume and slicing through it',
      ],
    },
    context:
      'Every CT scanner in every hospital solves this problem thousands of times a day, and the same mathematics reconstructs fossils in palaeontology, cracks in jet engine turbine blades, and the interior of batteries. Reducing the number of X-ray angles reduces the patient dose, which turns the whole thing into a question about ill-conditioned systems, which is the heart of numerical linear algebra.',
    explain:
      'You cannot see inside something, but you can shine X-rays through it from many directions and measure how much comes out. Each measurement is a sum along a line, which makes a giant system of linear equations, and solving it gives you the inside. You write the solver yourself, Gaussian elimination and then LU, and discover why that fails on real data: the system is nearly singular, so noise explodes. Then you learn the fix that the whole field rests on, which is regularisation, and you watch a body appear out of noise.',
    firstWin:
      'Early win: your own reconstruction of a 2D phantom appearing out of raw projections, side by side with the original.',
    problem:
      'Build the forward model: a sparse matrix A mapping an image to its line integrals, for a chosen set of angles. Verify it against an analytic phantom (a disc) whose projections are known in closed form. Solve the inverse problem three ways: your own Gaussian elimination and LU on a small case, filtered back projection, and conjugate gradient with Tikhonov regularisation on the full case. Study conditioning: report the condition number against the number of angles, and show the error blow-up as noise is added without regularisation. Extend to a 3D volume (a stack of slices) and render it. Report image error against the truth for every method and noise level.',
    deliverableType: '3D volume viewer (PyVista) plus hand-written linear algebra',
    deliverableWhy:
      'The portfolio value is that the solver is yours, not a library call, and that you can show the conditioning study that explains why the naive solution fails.',
    dataSource:
      'Synthetic phantoms (Shepp-Logan and simple discs) so the ground truth is known exactly, with optional real projection data if available offline.',
    milestones: [
      'Gaussian elimination and LU written by hand, tested against NumPy on random systems.',
      'The forward projection operator as a sparse matrix, checked against the analytic disc projection.',
      'Filtered back projection, and its ringing artefacts at low angle counts.',
      'Conjugate gradient with Tikhonov regularisation, and a conditioning study.',
      'Noise study: image error against noise level, with and without regularisation.',
      '3D volume reconstruction and an interactive slicing viewer.',
    ],
    validation: [
      'Hand-written LU solves 100 random well-conditioned systems to within 1e-10 of NumPy\'s solution.',
      'The forward operator reproduces the analytic projection of a uniform disc to within 1% at the matrix resolution used.',
      'Without regularisation, the reconstruction error grows at least as fast as the condition number times the noise, which the report shows numerically.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy sparse', 'PyVista', 'pytest'],
    extensions: [
      'Add a beam-hardening artefact and correct for it.',
      'Try total-variation regularisation and compare edge sharpness.',
      'Reconstruct from only 20 angles and quantify the dose-quality trade-off.',
    ],
  },
  {
    id: 'n2p2',
    title: 'Radiation Therapy Planner: Shaping the Dose',
    stage: 2,
    domain: 'Medical Physics',
    difficulty: 'Advanced',
    time: '3-4 weeks',
    prereqs: ['n2p1'],
    concepts: {
      math: [
        'Monte Carlo integration, and variance reduction',
        'Constrained optimisation: minimise harm subject to covering the target',
        'Least squares with non-negativity, and why the unconstrained answer is unusable',
      ],
      physics: [
        'Photon interactions: attenuation, scattering, and where energy is deposited',
        'Depth-dose curves and why the maximum is below the skin',
        'Superposition: total dose is the sum of beam contributions',
      ],
      programming: [
        'Random sampling with a fixed seed, and reproducible Monte Carlo',
        'Setting up and solving an optimisation problem numerically',
        'A 3D dose cloud rendered over an anatomy volume',
      ],
    },
    context:
      'Every radiotherapy patient has a plan built this way: beams from several angles, weighted so the tumour receives a prescribed dose while the spinal cord and other organs stay under their limits. Treatment planning systems do the optimisation, and Monte Carlo dose engines are the reference standard in the field.',
    explain:
      'You have a tumour wrapped around things you must not damage, and your only tool is radiation beams from the outside. One beam cooks everything in its path, so you use many beams from many angles that overlap on the tumour. Working out the dose each beam deposits is a Monte Carlo problem, millions of simulated photons scattering and depositing energy. Then choosing the beam weights is an optimisation: cover the tumour, spare the organs, and the two goals fight each other.',
    firstWin:
      'Early win: a single beam\'s depth-dose curve, with your Monte Carlo result lying on top of the published shape.',
    problem:
      'Write a Monte Carlo photon transport engine: sample path lengths from the attenuation law, sample scattering, deposit energy on a 3D grid, and verify the depth-dose curve against the analytic exponential for the no-scatter case. Build dose kernels for beams at several angles. Define a target volume and organs at risk on a voxel phantom. Solve for beam weights with non-negative least squares, then with explicit constraints (minimum target dose, maximum organ dose), and compare the resulting dose-volume histograms. Report Monte Carlo uncertainty per voxel and show it falls as 1/sqrt(N). Render the dose cloud in 3D.',
    deliverableType: '3D dose viewer (PyVista) plus a Monte Carlo engine and an optimiser',
    deliverableWhy:
      'Dose-volume histograms are how plans are actually judged, so the deliverable is a plan comparison, with the 3D cloud showing where the dose goes.',
    dataSource:
      'A voxel phantom you define. Depth-dose shapes compared with published reference curves for a megavoltage photon beam.',
    milestones: [
      'Monte Carlo transport with no scattering, matching the analytic exponential attenuation.',
      'Scattering added, and a depth-dose curve with a build-up region.',
      'Per-voxel uncertainty, shown to fall as 1/sqrt(N).',
      'Dose kernels for multiple beam angles, and superposition.',
      'Beam weight optimisation: non-negative least squares, then constrained, with dose-volume histograms.',
      '3D dose cloud over the phantom, with an organ-sparing comparison.',
    ],
    validation: [
      'With scattering disabled, the simulated depth dose matches exp(-mu x) to within the Monte Carlo error bars.',
      'Per-voxel standard error halves when photon count is multiplied by four.',
      'The constrained plan satisfies every stated organ limit, and the unconstrained least-squares plan is shown to violate at least one.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy optimize', 'PyVista', 'pytest'],
    extensions: [
      'Add intensity modulation: split each beam into beamlets.',
      'Add a rotating gantry (arc therapy) and compare with fixed beams.',
      'Add setup error: random patient shifts, and re-optimise for robustness.',
    ],
  },
  {
    id: 'n2p3',
    title: 'Earthquake-Safe School: Which Beam Fails First?',
    stage: 2,
    domain: 'Structural Engineering',
    difficulty: 'Intermediate',
    time: '3 weeks',
    prereqs: ['n2p1'],
    concepts: {
      math: [
        'Assembling a global stiffness matrix from element contributions',
        'Solving a sparse symmetric system, and why symmetry helps',
        'Eigenvalues as natural frequencies, and resonance',
      ],
      physics: [
        'Statics: equilibrium of forces and moments at a joint',
        "Hooke's law for an axial member, and stress against strength",
        'Seismic loading as a lateral force, and why mass high up is dangerous',
      ],
      programming: [
        'Sparse assembly and boundary conditions',
        'Automatic checking of a model against hand calculations',
        'A 3D structure viewer with deflection and member stress colouring',
      ],
    },
    context:
      'School buildings collapse in earthquakes and kill children: the 2005 Kashmir earthquake destroyed thousands of schools and the 2023 Turkey-Syria earthquakes renewed the same argument about retrofitting. Structural engineers assess buildings by assembling exactly this stiffness matrix, and the retrofit decision follows from which member fails first.',
    explain:
      'A building is a set of bars joined at points. Push on it and every bar stretches or shortens a little, and the whole structure settles into the one shape where all the forces balance. Finding that shape is a linear system, and you build it the way real software does, one bar at a time into a big sparse matrix. Then you load it sideways, the way an earthquake does, and find the member that gives way first. Then you ask the question that matters: which single reinforcement buys the most safety per dollar?',
    firstWin:
      'Early win: your 3D school frame sagging under its own weight, with the most-stressed member glowing red.',
    problem:
      'Build a 3D truss solver: element stiffness matrices, assembly into a sparse global matrix, boundary conditions, and a solve for displacements and member forces. Validate against three hand-calculable cases (a single bar, a two-bar triangle, a simply supported truss) and against an energy check. Compute member stresses and a utilisation ratio against yield. Apply a lateral seismic load as a fraction of weight, then compute natural frequencies from the eigenvalue problem and check against resonance with typical ground motion. Finally, run a retrofit study: strengthen each member in turn and report which single change most raises the failure load.',
    deliverableType: '3D structure viewer plus a tested finite element truss solver',
    deliverableWhy:
      'The retrofit table is the useful output, and the 3D deflection view is how you see that the model is behaving physically rather than just returning numbers.',
    dataSource:
      'A school frame geometry you define, with steel and timber properties from published tables. Seismic load from a code-style lateral force coefficient.',
    milestones: [
      'Element stiffness and assembly, validated on a single bar against Hooke\'s law.',
      'Boundary conditions and a solve, validated on a two-bar triangle by hand.',
      'Member forces, stresses and utilisation ratios.',
      'Lateral seismic load and the failure member.',
      'Natural frequencies from the eigenvalue problem, with a resonance check.',
      'Retrofit study and 3D viewer with deflection and stress colouring.',
    ],
    validation: [
      'A single axial bar reproduces F = EA/L times extension exactly.',
      'The two-bar triangle matches a hand calculation of both member forces to 1e-10.',
      'Total strain energy equals half the work done by the applied loads, to within 1e-9 (an independent check on the whole solver).',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy sparse', 'Ursina or PyVista', 'pytest'],
    extensions: [
      'Add beam elements with bending, not just axial bars.',
      'Run a time-history analysis with a recorded ground motion.',
      'Optimise member sizes for minimum mass subject to a safety factor.',
    ],
  },
  {
    id: 'n2p4',
    title: 'Where to Build the Clinic',
    stage: 2,
    domain: 'Health Systems',
    difficulty: 'Intermediate',
    time: '3 weeks',
    prereqs: ['n2p1', 'n0p3'],
    concepts: {
      math: [
        'Graphs: shortest paths, and why Dijkstra needs a priority queue',
        'Least squares fitting of a nonlinear relation (walking speed against slope)',
        'Markov chains: steady state and the meaning of an eigenvector',
        'Facility location as a combinatorial optimisation problem',
      ],
      physics: [
        "Tobler's hiking function: walking speed as a function of gradient",
        'Travel time as a line integral over terrain',
        'Why distance and time are different things in hills',
      ],
      programming: [
        'Priority queues and graph representations, with measured complexity',
        'Greedy against exhaustive search, and the quality gap',
        'A 3D terrain surface coloured by travel time',
      ],
    },
    context:
      'Ministries of health and organisations such as the Global Fund decide clinic placement with accessibility models: the share of the population within two hours of care. The AccessMod tool used with WHO does exactly this, over real elevation and road data, and the answer changes policy and budgets.',
    explain:
      'Distance on a map lies. Two kilometres uphill is not two kilometres on the flat, and in the rainy season a road may not be a road. So you build travel time properly: a grid over real terrain, walking speed that drops on slopes, roads that are faster and sometimes closed, and then the shortest time from every village to the nearest clinic. Colour the map by that time and the gaps are obvious. Then place new clinics to shrink the worst gaps, which is an optimisation problem with no neat answer, so you compare a greedy rule with exhaustive search and see how much you lose by being quick.',
    firstWin:
      'Early win: a 3D terrain where every point is coloured by hours to the nearest clinic, with the red zones impossible to miss.',
    problem:
      "Build a travel-time graph over a real elevation tile: nodes as grid cells, edge costs from Tobler's hiking function, plus road edges with higher speeds. Implement Dijkstra with your own binary heap and verify it against SciPy. Fit the walking-speed-versus-slope relation by least squares to published data and report the fit uncertainty. Model rainy-season road closure as a Markov chain and compute the steady-state fraction of time each road is usable, then compute expected travel time. Compute population coverage within two hours. Place k new clinics: greedy, then exhaustive for small k, and report the optimality gap. Finish with a 3D coverage map.",
    deliverableType: '3D accessibility map (PyVista) plus graph algorithms written by hand',
    deliverableWhy:
      'The deliverable is a coverage number and a siting recommendation, both of which are policy-relevant, and the 3D map is what makes them legible.',
    dataSource:
      'SRTM elevation, OpenStreetMap roads, and gridded population (WorldPop or a generated proxy if offline). Published walking-speed data for the Tobler fit.',
    milestones: [
      'Your own binary heap and Dijkstra, matching SciPy exactly on random graphs.',
      "Tobler's function fitted by least squares, with reported uncertainty.",
      'A travel-time graph over real elevation, with roads.',
      'Markov chain road closure, steady state via the eigenvector, and expected travel time.',
      'Coverage within two hours, and greedy against exhaustive clinic siting with an optimality gap.',
      '3D terrain coverage map with placed clinics.',
    ],
    validation: [
      'Your Dijkstra matches scipy.sparse.csgraph.dijkstra on 100 random graphs exactly.',
      'The Markov steady state computed by eigenvector matches the one from long simulation to within 1e-6.',
      'For k = 3 on a reduced grid, greedy placement is compared with the exhaustive optimum and the gap is reported, not assumed to be zero.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'PyVista', 'rasterio', 'pytest'],
    extensions: [
      'Add ambulance travel on roads only, and compare with walking coverage.',
      'Add capacity: a clinic can only serve so many people, which changes the optimum.',
      'Optimise under a budget where clinics cost different amounts in different places.',
    ],
  },

  /* ============================================================ STAGE 3 - Numerical Methods and Dynamical Modelling */
  {
    id: 'n3p1',
    title: 'Gravitational Slingshot: Stealing a Planet\'s Speed',
    stage: 3,
    domain: 'Orbital Mechanics',
    difficulty: 'Intermediate',
    time: '3-4 weeks',
    prereqs: ['n1p1'],
    concepts: {
      math: [
        'Ordinary differential equations as a state vector and a derivative function',
        'Euler, midpoint, RK4: order of accuracy, measured not asserted',
        'Adaptive stepping: error estimates and step control',
      ],
      physics: [
        "Newton's law of gravity and the two-body problem",
        'Energy and angular momentum conservation as a test of your solver',
        'The slingshot as a change of reference frame, not free energy',
      ],
      programming: [
        'A reusable solver interface that any system can plug into',
        'Convergence studies and log-log error plots',
        'A 3D solar system viewer with trajectory trails',
      ],
    },
    context:
      'Voyager 2 reached Neptune only because Jupiter, Saturn and Uranus each threw it faster, and every outer-planet mission since has been designed with the same manoeuvre. The solver you write here is the one you reuse for the rest of the curriculum, which is why its accuracy has to be proved rather than hoped for.',
    explain:
      "A probe cannot gain speed from a planet's gravity, because what gravity gives on the way in it takes back on the way out. Unless the planet is moving. Seen from the planet, the probe arrives and leaves at the same speed, just turned; seen from the Sun, that turn adds the planet's motion. That is the whole trick, and it is worth a few kilometres per second. To simulate it you need an integrator you trust, so you build four and measure their error, then watch energy drift as the proof of which ones are honest.",
    firstWin:
      'Early win: Euler and RK4 racing the same orbit, with Euler spiralling off while RK4 stays on the circle.',
    problem:
      'Build a general ODE solver suite: Euler, midpoint, RK4 and an adaptive RK45, all behind one interface. Measure the order of each on a problem with an exact solution and confirm the slopes (1, 2, 4) on a log-log plot. Apply it to the two-body problem and show energy and angular momentum conservation as a function of step size. Then build a 3D slingshot: Sun, a planet on rails, and a probe, and find launch conditions that reach a target using the flyby. Verify the velocity gain against the reference-frame argument (gain is at most twice the planet speed) and verify the turn angle against the analytic hyperbolic formula. Finish with a 3D viewer and an energy-drift plot.',
    deliverableType: '3D solar system viewer (Ursina) plus a validated ODE solver suite',
    deliverableWhy:
      'The solver is infrastructure for Stage 4, so its measured convergence orders are the real deliverable; the 3D flyby is what makes it worth building.',
    dataSource:
      'Self-generated in toy units, with the turn angle checked against the analytic hyperbolic deflection formula.',
    milestones: [
      'A solver interface and Euler, with a tested exact-solution comparison.',
      'Midpoint and RK4, with measured convergence orders on a log-log plot.',
      'Adaptive RK45 with error control, and a step-size history plot.',
      'Two-body orbits, with energy and angular momentum drift against step size.',
      'The 3D slingshot: planet on rails, probe, flyby, velocity gain checked against theory.',
      '3D viewer with trails, and a target-reaching search over launch conditions.',
    ],
    validation: [
      'Measured convergence slopes are 1.0, 2.0 and 4.0 within 0.05 for Euler, midpoint and RK4.',
      'For a circular orbit at radius 5 in toy units (G = M = 1), the exact circular speed sqrt(0.2) keeps the radius constant to under 1e-10 over a full orbit with RK4 at dt = 0.01.',
      'The measured speed gain from a flyby never exceeds twice the planet speed, and the turn angle matches sin(delta/2) = 1/(1 + r_p v^2 / (G m)) within 2 degrees.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina', 'pytest', 'Matplotlib'],
    extensions: [
      'Add a second planet and plan a double flyby.',
      'Port the solver to Julia and compare speed.',
      'Add a symplectic integrator (leapfrog) and compare long-term energy behaviour.',
    ],
  },
  {
    id: 'n3p2',
    title: 'Asteroid Deflection: The DART Mission',
    stage: 3,
    domain: 'Planetary Defence',
    difficulty: 'Advanced',
    time: '3 weeks',
    prereqs: ['n3p1', 'n0p1'],
    concepts: {
      math: [
        'Sensitivity: how a tiny change in initial conditions grows over time',
        'Optimisation: finding the smallest impulse that achieves a miss',
        'Root-finding in a simulation loop (shooting methods)',
      ],
      physics: [
        'Momentum transfer and the beta factor (ejecta push back)',
        'Orbital period change from a velocity change',
        'Why deflection works years ahead and not days ahead',
      ],
      programming: [
        'Wrapping a simulation in an optimiser, and keeping it fast enough',
        'Reproducible experiments with seeds and saved configurations',
        'A 3D mission viewer: approach, impact, and the shifted orbit',
      ],
    },
    context:
      "NASA's DART spacecraft hit the asteroid Dimorphos in September 2022 and changed its orbital period by about 32 minutes, far more than the momentum of the spacecraft alone would suggest, because the ejecta thrown off gave an extra push. That factor, called beta, is now the key uncertain number in planetary defence planning.",
    explain:
      'To move an asteroid you do not need a big push, you need an early one. A centimetre per second, applied ten years out, becomes thousands of kilometres at Earth. You build the mission: fly a spacecraft into the rock, transfer momentum with an uncertain ejecta multiplier, and propagate the new orbit with the solver you already trust. Then invert the question: given a predicted impact, what is the smallest, latest push that saves us? That is an optimisation wrapped around a simulation, and the answer is sharply sensitive to how early you act.',
    firstWin:
      'Early win: the same asteroid, two trajectories, one hitting Earth and one missing by a planet radius, from a 1 cm/s nudge.',
    problem:
      'Simulate an Earth-crossing asteroid with your Stage 3 solver. Implement an impulsive deflection with a momentum-transfer factor beta, and propagate both deflected and undeflected orbits to the encounter. Map miss distance against impulse magnitude, direction and lead time, and show the near-linear growth with lead time. Solve the inverse problem: the minimum impulse achieving a one-Earth-radius miss, by a shooting method, for several lead times. Carry the uncertainty in beta through to the required spacecraft mass. Reproduce the published DART period change (about 32 minutes) within its stated uncertainty, given the published masses and speeds. Finish with a 3D mission viewer.',
    deliverableType: '3D mission viewer plus a deflection optimiser',
    deliverableWhy:
      'The deliverable is a trade-off chart (lead time against required spacecraft) that a mission planner would actually read, and it depends on a solver whose accuracy you have already proved.',
    dataSource:
      'Published DART and Dimorphos parameters for the validation case; synthetic threat scenarios for the optimisation study.',
    milestones: [
      'An Earth-crossing orbit and a miss-distance calculation at encounter.',
      'Impulsive deflection with beta, and a tested momentum-transfer function.',
      'Miss distance against impulse and lead time, with the sensitivity explained.',
      'A shooting method for the minimum impulse, verified against the forward map.',
      'Uncertainty in beta propagated to required spacecraft mass.',
      'DART validation and a 3D mission viewer.',
    ],
    validation: [
      'With beta = 1 and a head-on impact, the velocity change equals spacecraft momentum divided by asteroid mass, exactly.',
      'The computed Dimorphos period change reproduces the published value within its uncertainty, using published inputs.',
      'The minimum-impulse solution, fed back through the forward simulation, produces the requested miss distance to within 1%.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy optimize', 'Ursina', 'pytest'],
    extensions: [
      'Replace the impulse with a slow gravity-tractor thrust over years.',
      'Add a keyhole: a resonant return that a sloppy deflection can make worse.',
      'Add measurement uncertainty and ask when you know enough to act.',
    ],
  },
  {
    id: 'n3p3',
    title: 'Cholera and the Water Network',
    stage: 3,
    domain: 'Epidemiology',
    difficulty: 'Advanced',
    time: '4 weeks',
    prereqs: ['n3p1', 'n2p4'],
    concepts: {
      math: [
        'Coupled ODE systems, and the basic reproduction number as an eigenvalue',
        'Parameter fitting to real data, and identifiability (two parameters that trade off)',
        'Equilibria and stability: when an outbreak grows and when it dies',
      ],
      physics: [
        'Transport of bacteria through a pipe and river network',
        'Dose-response: concentration in water to infection probability',
        'Timescales: bacteria decay in days, immunity lasts months',
      ],
      programming: [
        'A network of coupled compartments, assembled from a graph',
        'Fitting with real data, and holding back data to test the fit',
        'A 3D town viewer with wells, pipes and infection levels',
      ],
    },
    context:
      'Cholera outbreaks are fought by deciding where to chlorinate, where to send oral rehydration, and where to vaccinate, often within days. The SIWR model, which tracks bacteria in the water and not only sick people, was built for exactly this, and it was used on the Haiti outbreak after 2010 and on Yemen since 2016. The water compartment is what makes the model different from a standard epidemic model, and it is why interventions on the water work.',
    explain:
      'Cholera does not pass directly from person to person very much. People shed bacteria into water, water infects other people, and the water has a memory of days. That one extra compartment changes everything about how you fight it, because you can attack the water instead of the people. You build the model on a real network of wells and pipes, fit it to a published outbreak curve, and then test interventions: chlorinate here, or vaccinate there, and see which bends the curve.',
    firstWin:
      'Early win: a 3D town where a single contaminated well stains the pipes downstream and cases appear days later, in the right order.',
    problem:
      'Implement the SIWR model (susceptible, infected, water, recovered) for a single community and derive its basic reproduction number, then verify your derivation numerically by finding the growth threshold. Extend to a network: several communities sharing a water network, with transport along the graph. Fit the model to a published outbreak time series by least squares, holding back the last third of the data to test the fit, and report parameter uncertainty and the identifiability problem between shedding rate and dose response. Compare interventions (chlorination, vaccination, improved sanitation) at equal cost. Finish with a 3D town viewer.',
    deliverableType: '3D town and water network viewer plus a fitted epidemic model',
    deliverableWhy:
      'The fitted model with a held-back test period is the scientific deliverable; the 3D network view shows why the intervention ranking depends on where the water goes.',
    dataSource:
      'A published cholera outbreak time series (Haiti or Yemen, from the literature). Network geometry generated to resemble a small town.',
    milestones: [
      'SIWR for one community, with R0 derived by hand and confirmed numerically.',
      'Equilibria and the growth threshold, shown on a phase plot.',
      'The network version, assembled from a graph, with transport.',
      'Fitting to a real outbreak with a held-back test period, and parameter uncertainty.',
      'Identifiability study: which parameter pairs cannot be separated by the data.',
      'Intervention comparison at equal cost, plus the 3D viewer.',
    ],
    validation: [
      'The numerically detected growth threshold matches the hand-derived R0 = 1 condition to within 1%.',
      'With the water compartment removed the model reduces exactly to a standard SIR model, which is tested against a known SIR solution.',
      'Fit quality is reported on the held-back third of the data, not on the data used for fitting.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina or PyVista', 'pytest', 'pandas'],
    extensions: [
      'Add rainfall driving the water compartment seasonally.',
      'Add a reinforcement learning agent that chooses where to chlorinate each week (Stage 5).',
      'Add age structure and compare vaccination strategies by age.',
    ],
  },
  {
    id: 'n3p4',
    title: 'Beat the Superbug: Scheduling Antibiotics',
    stage: 3,
    domain: 'Evolutionary Medicine',
    difficulty: 'Advanced',
    time: '3-4 weeks',
    prereqs: ['n3p3'],
    concepts: {
      math: [
        'Stiff systems: why an explicit solver fails and an implicit one does not',
        'Selection and mutation as coupled growth equations',
        'Optimisation over a schedule: a sequence of decisions, not one number',
      ],
      physics: [
        'Logistic growth under a carrying capacity',
        'Dose-response curves and the minimum inhibitory concentration',
        'Fitness cost of resistance: why resistant strains lose when the drug is gone',
      ],
      programming: [
        'Implicit time stepping, and testing it against an explicit solution',
        'Searching over schedules, and the combinatorial explosion',
        'A 3D colony viewer with strains coloured by resistance',
      ],
    },
    context:
      'Antimicrobial resistance is projected to be one of the leading causes of death this century, and drug cycling schedules in hospitals are a real, contested intervention. The models used to argue about them are population-genetics models with pharmacokinetics attached, which is what you build.',
    explain:
      'Bacteria mutate. Give one drug steadily and you breed the strain that ignores it. Give drugs in turns and the resistant strain, which pays a cost for its resistance, loses ground while its drug is away. Whether that works depends on numbers: mutation rates, fitness costs, how fast the drug clears the body. You build the population with several strains, add the drug concentration rising and falling with each dose, and then search for the schedule that keeps the total population lowest without the resistant strain taking over.',
    firstWin:
      'Early win: a 3D colony where the sensitive strain collapses under treatment and a resistant patch, in another colour, grows out of nothing.',
    problem:
      'Model a bacterial population with several strains (sensitive and resistant to each of two drugs), logistic growth with a carrying capacity, mutation between strains, and a fitness cost of resistance. Add pharmacokinetics: drug concentration rising at each dose and decaying exponentially, with a dose-response kill rate. Show that the system is stiff and that an explicit solver needs an impractically small step, then implement an implicit solver and verify it against the explicit one at small steps. Search over treatment schedules (monotherapy, cycling at several periods, combination) and report the population at 30 days plus the resistant fraction, with sensitivity to mutation rate and fitness cost. Finish with a 3D colony viewer.',
    deliverableType: '3D colony viewer plus a stiff solver and a schedule search',
    deliverableWhy:
      'The schedule comparison with a sensitivity analysis is a real scientific result, and the stiff-solver work is the numerical lesson that makes it possible.',
    dataSource:
      'Published growth rates, mutation rates and minimum inhibitory concentrations for a model organism (E. coli), cited in the report.',
    milestones: [
      'Multi-strain logistic growth with mutation, tested against an analytic single-strain case.',
      'Pharmacokinetics and a dose-response kill rate.',
      'Demonstration of stiffness, with the explicit solver\'s step-size limit measured.',
      'An implicit solver, verified against the explicit one at a tiny step.',
      'Schedule search: monotherapy, cycling, combination, with a sensitivity analysis.',
      '3D colony viewer with strains and drug concentration shown together.',
    ],
    validation: [
      'With mutation off and no drug, each strain follows the analytic logistic curve to within 1e-8.',
      'The implicit solver agrees with the explicit solver (at a step small enough to be stable) to within 1e-6, while running at least 100x faster for the same accuracy.',
      'The reported best schedule is accompanied by the parameter ranges over which it remains best, so the conclusion is bounded rather than absolute.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina or PyVista', 'pytest'],
    extensions: [
      'Add spatial structure: a biofilm where the drug does not penetrate fully.',
      'Add a third drug and see whether cycling gets better or worse.',
      'Replace the schedule search with reinforcement learning (Stage 5).',
    ],
  },
];
