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
    title: 'Asteroid Impact Risk: Will It Hit Us?',
    stage: 0,
    domain: 'Planetary Defence',
    difficulty: 'Beginner',
    time: '2 weeks',
    prereqs: [],
    concepts: {
      math: [
        'Units and orders of magnitude: joules, megatons, kilometres',
        'Propagating measurement error through a calculation',
        'Monte Carlo: why the average of many random runs converges, and how fast (1/sqrt(N))',
      ],
      physics: [
        'Kinetic energy, and how impact energy scales with size and speed',
        'Straight-line motion with a constant velocity, in three dimensions',
        'Crater scaling: energy in, crater out',
      ],
      programming: [
        'Python basics: variables, functions, loops, lists',
        'NumPy arrays and random number generators with a fixed seed',
        'A 3D scene: drawing Earth, an orbit path and a cone of possible positions',
      ],
    },
    context:
      "NASA's Center for Near-Earth Object Studies and ESA's planetary defence office do this calculation every week. A new asteroid is spotted, its position is measured a handful of times with error, and the question is whether the uncertainty region intersects Earth. The 2024 asteroid 2024 YR4 went to a 1-in-50 chance and back to zero as more measurements came in. You build the small version of that pipeline.",
    explain:
      "A telescope sees a dot three times. Each sighting is slightly wrong. From those you work out where the rock is going, and because every sighting has error, you do not get one path: you get a swarm of possible paths. Fire a thousand of them and see how many hit Earth. That fraction is the impact probability you read in the news. Then work out what one would do if it landed: energy in megatons, crater size, and how that compares to the bomb at Hiroshima or the rock that flattened a Siberian forest in 1908.",
    firstWin:
      'Early win: a 3D Earth with your asteroid flying past, trailing a widening cone of a thousand possible positions.',
    problem:
      'Take three noisy sightings of an asteroid in 3D. Estimate its velocity by finite differences, then propagate it forward in straight lines. Add Gaussian error to each sighting and run 10,000 Monte Carlo trials to get the fraction of trials that pass within one Earth radius. Report the probability with its own uncertainty (the standard error), and show how the answer tightens as you add a fourth and fifth sighting. Then compute impact energy in joules and megatons for a range of diameters and densities, and crater diameter from an energy scaling law. Compare against Chelyabinsk (2013), Tunguska (1908) and Chicxulub.',
    deliverableType: '3D risk viewer (Ursina) plus tested Python modules',
    deliverableWhy:
      'The 3D cone is what makes "1-in-50 chance" mean something you can see. The claims rest on tests: the Monte Carlo error falls as 1/sqrt(N), and the energy conversions match published values for known impacts.',
    dataSource:
      'Self-generated sightings with controlled error, checked against published figures for Chelyabinsk, Tunguska and Chicxulub.',
    milestones: [
      'Units and energy: a tested function from diameter, density and speed to joules and megatons, matching published Chelyabinsk and Tunguska figures.',
      'Three noisy sightings to a velocity estimate, with the error in that estimate reported, not hidden.',
      'A straight-line propagator in 3D and a miss-distance function.',
      'Monte Carlo: 10,000 perturbed trials, an impact probability, and its standard error.',
      'Convergence study: the error falls as 1/sqrt(N), shown on a log-log plot with the fitted slope.',
      '3D viewer: Earth, the nominal path, and the cone of trials, with the probability on screen.',
    ],
    validation: [
      'Impact energy for the Chelyabinsk event (about 20 m, 19 km/s) lands within a factor of two of the published 0.4-0.5 megatons.',
      'The Monte Carlo standard error halves when the number of trials is multiplied by four (fitted log-log slope within 0.05 of -0.5).',
      'With zero measurement error the probability is exactly 0 or 1, and the velocity estimate recovers the true velocity to machine precision.',
    ],
    tools: ['Python 3', 'NumPy', 'Ursina', 'pytest', 'Matplotlib'],
    extensions: [
      'Add the Sun\'s gravity and compare the straight-line answer with the curved one.',
      'Add a deflection: shift the velocity by 1 cm/s and see how the impact probability changes (this is Stage 3\'s project).',
      'Fit the energy-to-crater law to the published crater database instead of using a textbook constant.',
    ],
  },
  {
    id: 'n0p2',
    title: 'Vaccine Cold Chain: Which Vials Survive the Journey?',
    stage: 0,
    domain: 'Global Health Logistics',
    difficulty: 'Beginner',
    time: '2 weeks',
    prereqs: ['n0p1'],
    concepts: {
      math: [
        'Exponential decay and growth, and the meaning of a time constant',
        'Reading a rate of change from data, and the first numerical step (Euler)',
        'Averages, spread and a histogram of outcomes',
      ],
      physics: [
        "Newton's law of cooling, and why a cold box warms fast when it is nearly empty",
        'Heat capacity and insulation as two separate numbers',
        'Thermal mass: why a full box survives longer than a half-empty one',
      ],
      programming: [
        'Simulating in time steps, and checking that a smaller step changes nothing important',
        'Reading a temperature table from a CSV file',
        'A 3D route animation with a live temperature readout',
      ],
    },
    context:
      'WHO and UNICEF run the largest cold chain on Earth, and heat damage is one of the main reasons vaccines are discarded before they reach a child. Freeze damage matters too: a vaccine held below zero can be ruined without any visible sign. Every cold box has a published "cold life", and that number comes from exactly this calculation.',
    explain:
      'A cold box leaves a depot at 2 degrees and drives six hours through 35-degree heat. How warm is it when it arrives? A warm thing cools, and a cold thing warms, at a rate proportional to how far it is from its surroundings. That one sentence is a differential equation, and you solve it by taking small steps. Then make it real: open the lid at every stop, half-empty the box, let the air conditioning fail, and count how many vials crossed the line that spoils them.',
    firstWin:
      'Early win: a 3D truck crossing a landscape with a temperature curve drawing itself underneath, and vials turning red the moment they cross 8 degrees.',
    problem:
      "Model the vaccine carrier with Newton's law of cooling: dT/dt = -k (T - T_outside). Fit k from a measured warm-up table instead of guessing it. Step it forward in time and show that halving the time step changes the final temperature by less than 1%. Add the real complications: a daily outside-temperature cycle, lid openings that inject warm air, and the thermal mass of ice packs. Define spoilage as cumulative time above 8 degrees C (and separately below 0 degrees C), and run 1,000 journeys with random delays and stop counts to get the distribution of vials lost. Finish with a 3D route animation.",
    deliverableType: '3D route animation (Ursina) plus a tested cooling model',
    deliverableWhy:
      'Seeing the curve bend upward at each stop is what makes the model intuitive. The claim that the model is right rests on the fitted k reproducing the measured warm-up table within its error, and on the step-size check.',
    dataSource:
      'A warm-up table you generate with known k plus noise, so you can check your fit recovers the truth. Ambient temperature cycle from a NASA POWER daily series.',
    milestones: [
      "Newton's cooling as a tested function, with an analytic solution to check the numerical one against.",
      'Fit k from noisy warm-up data by least squares, and report the uncertainty in k.',
      'Step-size convergence: halving dt changes the answer by under 1%.',
      'Lid openings, ice-pack thermal mass and a daily ambient cycle.',
      'A spoilage rule and a 1,000-journey Monte Carlo giving the distribution of vials lost.',
      '3D route animation with the live temperature curve and vial status.',
    ],
    validation: [
      'The numerical solution matches the analytic solution T_out + (T0 - T_out) e^(-kt) to within 1e-6 for a small step.',
      'The fitted k recovers the true k used to generate the data, to within the reported uncertainty.',
      'With no lid openings and constant ambient temperature the simulation reproduces the published cold-life definition: the time to reach 8 degrees C from 2 degrees C.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina', 'pytest'],
    extensions: [
      'Add a second compartment (an inner vial pack) and watch the two temperatures separate.',
      'Optimise ice-pack mass against payload: more ice means fewer vials per trip.',
      'Add a solar-powered fridge at a halfway clinic and ask whether it pays for itself.',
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
    title: 'Space Debris: The Collision Warning System',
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
      'Twenty thousand objects are circling the Earth at eight kilometres a second, and your job is to find out which pairs come dangerously close in the next week. Checking every pair is 200 million comparisons per time step, which is too slow, so you learn the trick that makes it possible: only objects in the same patch of sky can be close, so sort them into boxes first. Then, once you have candidate pairs, you find the exact moment of closest approach by solving for where the distance stops shrinking, which is root-finding on the derivative.',
    firstWin:
      'Early win: a 3D Earth with thousands of objects orbiting it, and a red flash whenever two pass within a kilometre.',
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
    title: 'Locust Swarm Forecaster',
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
      'A locust swarm is not steered by anything. Each insect only reacts to the few around it and to the wind, and out of that comes a cloud that crosses countries. You build it twice: first as objects, one Python object per locust, which is slow and clear, then as arrays, which is fast and lets you run a hundred thousand. Then you add the real driver: rain makes vegetation, vegetation makes a new generation, and wind decides where that generation goes.',
    firstWin:
      'Early win: a 3D swarm of ten thousand locusts, drifting over East African terrain on real wind data.',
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
    title: 'Fall Armyworm: Scouting the Invasion',
    stage: 1,
    domain: 'Crop Protection',
    difficulty: 'Intermediate',
    time: '2-3 weeks',
    prereqs: ['n1p2'],
    concepts: {
      math: [
        'Probability on a grid: infestation as a spatial random process',
        'Expected loss, and choosing where to look under a budget',
        'Growth with a temperature-dependent rate (degree days)',
      ],
      physics: [
        'Two movement modes: short crawling and long wind-borne flight',
        'Temperature driving development rate',
        'Spatial correlation: why infestations come in patches, not at random',
      ],
      programming: [
        'Grids and neighbourhoods, and boundary handling',
        'Sampling strategies, and measuring one against another fairly',
        'A 3D field view with per-field infestation level',
      ],
    },
    context:
      'Fall armyworm arrived in West Africa in 2016 and spread across the continent within two years, and it now costs maize harvests across sub-Saharan Africa. Extension officers cannot inspect every field, so where to scout, with a fixed number of visits, decides how much of the outbreak is caught early.',
    explain:
      'The pest crawls between neighbouring fields and flies long distances on the wind, and it develops faster when it is warm. You build that spread on a grid of fields. Then the real question: you have twenty scouting visits and a thousand fields, so where do you look? You compare strategies, random, grid-sweep, follow-the-wind, and the honest answer is whichever finds more infestation in simulations the strategy did not design.',
    firstWin:
      'Early win: a 3D landscape of maize fields turning from green to brown as the pest spreads, with your scouting visits marked.',
    problem:
      'Build a grid model of fields with a per-field larval population, local crawling spread, wind-borne long jumps, and development driven by degree days from real temperature data. Define yield loss as a function of infestation level and crop stage. Then build and compare scouting strategies under a fixed visit budget: random, systematic sweep, wind-informed, and a simple information-gain rule. Score every strategy over 500 simulated seasons with different seeds, and report mean detection delay and yield saved with confidence intervals. Finish with a 3D field viewer.',
    deliverableType: '3D field viewer plus a tested spread model and strategy comparison',
    deliverableWhy:
      'Comparing strategies is the portfolio content, and it is only honest with confidence intervals over many seeds. The 3D view is how you see a patchy outbreak rather than a number.',
    dataSource:
      'Temperature from NASA POWER for degree days. Field layout generated; infestation is the model\'s own output, so there is no fitting to real pest data.',
    milestones: [
      'A field grid with local spread, tested against a hand-computed small case.',
      'Degree-day development from real temperature data.',
      'Wind-borne long jumps, with a tested jump distribution.',
      'A yield-loss function and a seasonal loss calculation.',
      'Four scouting strategies, scored over 500 seasons with confidence intervals.',
      '3D field viewer with infestation level and scouting history.',
    ],
    validation: [
      'With wind jumps off and one infested field, the infested area grows at the rate the crawling probability implies (checked against a hand calculation).',
      'Degree-day accumulation matches a hand calculation for a week of known temperatures.',
      'Strategy comparison uses the same 500 seeds for every strategy, and the reported difference exceeds the confidence interval before it is called a difference.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina', 'pytest'],
    extensions: [
      'Add a cost per visit and per spray, and optimise net benefit rather than detection.',
      'Add natural enemies and ask whether they change the best strategy.',
      'Replace the hand-written rule with reinforcement learning (Stage 5 territory).',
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
