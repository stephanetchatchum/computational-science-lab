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
    time: '1 week, about 10 h',
    prereqs: [],
    concepts: {
      math: [
        'Vectors, and splitting motion into along-track and vertical',
        'Turning a continuous law into small steps: v += a·dt, with a fixed step so every run gives the same answer',
        'Go further: proving the step is small enough, and the standard error over a thousand noisy approaches',
        'Go further: optimisation by selection: a fitness score, keep the best, mutate, repeat',
        'Proportional, integral and derivative control, and reading damping off an overshoot',
        'Go further: the gain at which a feedback loop stops being stable, found by experiment',
      ],
      physics: [
        'Lift and drag, angle of attack, and the stall',
        'Glide ratio: how far you travel for every metre you lose',
        'The glideslope and the flare, and why sink rate is what kills you, not speed',
        'Go further: crosswind as a vector problem: the aircraft points one way and travels another',
      ],
      programming: [
        'Python functions, loops and dictionaries; flying a whole approach in a fraction of a second, without a window',
        'Go further: seeded random numbers, so a result you get today you can get again tomorrow',
        'pytest against exact hand calculations, and comparing floats with tolerances',
        'Keeping the physics separate from the drawing, so the physics can be tested',
        'Go further: holding the PID as a baseline to compare a learned controller against',
      ],
    },
    context:
      "Nearly half of all commercial jet accidents happen during final approach or landing, a phase that is about 5% of a flight. Garmin's Autoland, certified in May 2020, is the first certified system that lands an aircraft with no one flying it; it is now on more than 2,500 aircraft, and in December 2025 it landed a King Air by itself after both pilots were incapacitated by a pressurisation failure. The certified system is classical control, because certification demands provable behaviour. What you build here is the classical version, a PID on the glideslope; the Go further steps add the research version, a controller that learns.",
    explain:
      "A twin-engine plane, 2,000 feet up, lined up on a runway. The pilot is unconscious. Nobody is flying it. You give it wings that lift and air that drags, and watch it glide. Then you set the controls once and let it fly the approach: it arrives in the right place, coming down too hard, with no way to correct. So you write the thing that flies it: a PID, three numbers, the same kind of controller real autopilots use. It holds the slope, and still hits too hard, until you teach it to flare in the last ten metres and it lands at about one metre a second. Go further, if you want more: let a controller learn to land by itself, put a crosswind in, kill an engine, and give it a runway it has never seen.",
    firstWin:
      'Early win: a 3D runway and an aircraft on final, coming down the glideslope too hard, with the sink-rate readout telling you exactly how badly: about 3.6 metres a second, over the 3 m/s limit.',
    problem:
      'Model an aircraft on approach as a point mass with lift, drag and thrust, with the stall as a hard limit on lift coefficient. Check it against exact results: level-flight lift from the lift equation, the glide distance with the engine out, and the sink rate on a 3-degree glideslope. Step the physics with a fixed time step, fly the approach open loop and measure the touchdown sink rate. Then hold the glideslope with P, PD and PID control, measure overshoot and settling time, and add a flare so the PID touches down under the 3 m/s limit. Go further (optional): prove the time step is small enough, evolve a controller, report survival over 1,000 noisy approaches with its standard error, and test on a runway, wind and weight it never trained on.',
    deliverableType: '3D approach-and-landing viewer, a validated flight model and a PID glideslope controller that flares to a safe landing',
    deliverableWhy:
      'The claim is that the flight model is right and that a PID with a flare can land the aircraft, and both are measured: against paper answers, and as overshoot, settling time and a touchdown sink under 3 m/s. The 3D view and the live sink readout are how you see what it is actually doing on short final.',
    dataSource:
      'Self-generated. The flight model is checked against exact results from the lift equation and the glide ratio, and against published approach speeds for a light twin.',
    milestones: [
      'Lift from the lift equation: level flight at 70 m/s needs C_L 0.4494, and C_L 1.6 holds the weight at 37.10 m/s.',
      'Drag and an engine-off glide, matching the exact glide-ratio distance, with your first test.',
      'The physics as a fixed-step function, and the 3-degree glideslope flown open loop, with sink rate at touchdown as the number that matters.',
      'A PID controller on the glideslope, with overshoot and settling time measured for P, PD and PID.',
      'A flare in the last 10 m and a write-up (hand-checks, results, limits), ending on the safe landing: the PID touches down at about 1.08 m/s of sink, 161 m past the threshold.',
    ],
    validation: [
      'Level flight at 70 m/s needs C_L = mg / (0.5 rho v^2 S) = 0.4494 for 2,200 kg and a 16 m2 wing; at C_L 1.6 the same balance gives 37.10 m/s.',
      'With the engine off at a glide ratio of 17, the aircraft covers exactly 17 km from 1,000 m, and the glide from 600 m lands about 1.2 km short of the threshold, as 600 x 17 = 10,200 m predicts.',
      'The sink rate on a 3-degree slope at 70 m/s is 3.664 m/s; flown open loop at C_L 0.45, the aircraft touches down at about 3.55 m/s.',
      'Measured overshoot matches exp(-pi z / sqrt(1 - z^2)) for the damping ratio you fit: 16.3% at 0.5, 4.33% at 0.707, 1.52% at 0.8.',
      'Without a flare the PID lands at 3.64 m/s; with a 10 m flare it touches down at about 1.08 m/s, on the runway and not stalled.',
      'Go further: halving the time step changes the answer by less than 1%, and a learned controller is reported against the PID on conditions absent from training.',
    ],
    tools: ['Python 3', 'NumPy', 'Ursina', 'pytest', 'Matplotlib'],
    extensions: [
      'Go further (optional steps in the build guide): a stall-speed test, a step-size convergence check, the gain where the PID breaks, an evolved controller, 1,000 noisy approaches, crosswind and an engine failure, and a runway it never trained on.',
      'Add wind shear on short final, which is what brings real aircraft down.',
      'Give the controller a noisy altimeter and see how much worse it gets.',
      'Replace evolution with a policy-gradient method and compare how many approaches each needs.',
      'Schedule the PID gains with airspeed, which is what real flight control laws do.',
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
    title: 'Blood Over the Ridge',
    stage: 0,
    domain: 'Health Logistics',
    difficulty: 'Beginner',
    time: '1 week, about 10 h',
    prereqs: ['n0p1'],
    concepts: {
      math: [
        'Vectors in 3D: position, velocity, adding a wind vector to an air speed',
        'Interpolation: reading a height from a grid between its points',
        'Go further: expected value and the 95th percentile, over a thousand random flights',
        'Go further: solving for the wind vector from two legs flown on different headings',
        'A correction that learns from its own error, and the gain at which it stops converging',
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
        'A loop that updates a parameter from the last flight and converges, or does not',
      ],
    },
    context:
      'Zipline has flown tens of thousands of blood and vaccine deliveries in Rwanda and Ghana since 2016, and the mission planning behind each flight is this calculation: can the battery make the round trip in this wind, and where must the package be released so it lands on the pad? Blood has a short shelf life and rural clinics cannot store every type, so the flight either arrives in time or the unit is wasted.',
    explain:
      'A drone leaves with two units of blood, climbs over a ridge, and has to get back. The wind is against it one way and behind it the other, and the battery does not care about your optimism. Release the package too late and it sails past the pad, because it keeps the drone forward speed. Your GPS lies to you by a few metres, your barometer drifts, and your drag model is wrong. So the drone misses the pad, and corrects its aim from the miss, pass after pass, until the package lands on it. Wind the correction up too far and watch it overshoot further every single flight. Go further, if you want more: size a solar panel to keep it flying, let the drone work the wind out from its own motion, and fly it a thousand times.',
    firstWin:
      'Early win: a 3D ridge with your drone crossing it and the package arcing down onto the clinic pad, missing it the first time.',
    problem:
      'Build a drone mission simulator over a real digital elevation model. Model cruise power as a function of air speed and wind, and integrate energy to get battery state along a route; refuse any route that cannot return. Model the package drop as projectile motion with quadratic drag, and solve for the release point that lands on a pad. Add noise: GPS error of a few metres and barometer drift, keeping the true and the believed position apart. Then let the drone correct its release point from the miss it measured on the last flight, derive the gain at which that loop stops converging, and demonstrate it. Finish in the 3D view: with a drag model that is wrong on purpose, the first drop lands 6.20 m short, and with a gain of 0.5 the miss halves every pass until pass 11 lands within 1 cm. Go further (optional): size a solar panel and battery for a week of flights, work out the wind aloft from air speed, heading and ground track and validate it against the wind you injected, and measure the landing error over 1,000 flights with the correction off and on (mean miss, 95th percentile, fraction refused for energy).',
    deliverableType: '3D terrain flight viewer (Ursina) with the aim correcting itself flight by flight',
    deliverableWhy:
      'The 3D view shows whether the route clears the ridge, which no table can, and the arcs closing in on the pad show the correction working. The claims rest on the drop solver reproducing the analytic no-drag answer when drag is set to zero, on the energy budget refusing a round trip it cannot make, and on the correction settling below its derived gain limit and growing above it.',
    dataSource:
      'A digital elevation model tile (SRTM via a public mirror, or a generated ridge if offline). Go further: a NASA POWER irradiance series for the solar side lab.',
    milestones: [
      'An elevation grid with bilinear interpolation, tested exact at grid points and at the midpoint.',
      'Package drop with quadratic drag, checked against the exact no-drag answer, and a solver for the release point.',
      'A cruise power model and an energy budget that refuses routes with no return margin.',
      'Sensor noise: GPS and barometer error, true against measured state.',
      'A release correction that learns from the last miss, with its stability limit derived and demonstrated.',
      '3D viewer: terrain, route, drone, package arc, pad, battery and wind on screen.',
      'The finish: the aim corrects itself pass by pass in the 3D view, from 6.20 m short to within 1 cm on pass 11, and a short README.',
      'Go further: a solar panel and battery sized for the week, the wind solved from two legs, and a 1,000-flight Monte Carlo with the correction off and on.',
    ],
    validation: [
      'With drag set to zero the drop solver matches the analytic range v sqrt(2h/g) to within 1e-9.',
      'The elevation interpolation returns the exact grid value at grid points, and the average of the four at the midpoint.',
      'A route whose energy requirement exceeds battery capacity is always refused: 5 km out and back against 8 m/s needs 189.91 Wh, more than the 160 Wh allowed.',
      'The release correction converges for a gain under the derived limit and provably diverges above it, both shown in a test.',
      'In the 3D view the miss halves every pass with a gain of 0.5: 6.20, 3.10, 1.55 m short, and under 1 cm on pass 11.',
      'Go further: the wind solved from two legs recovers the injected wind vector to within 1e-12 with noise off.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina', 'pytest', 'rasterio'],
    extensions: [
      'Go further (optional steps in the build guide): a solar panel and battery for the week, the wind solved from the drone\'s own motion, and a thousand noisy flights with the 95th percentile miss.',
      'Add a parachute and compare the landing accuracy against the ballistic drop.',
      'Plan the lowest-energy route over the terrain (this becomes a graph search in Stage 2).',
      'Add a battery degradation model and ask how many flights a battery is good for.',
      'Estimate the wind continuously with a filter rather than from two legs, and compare.',
    ],
  },

  /* ============================================================ STAGE 1 - Scientific Programming */
  {
    id: 'n1p1',
    title: 'Dodge the Debris: Keep the Station Alive',
    stage: 1,
    domain: 'Space Situational Awareness',
    difficulty: 'Intermediate',
    time: '1 week, about 10 h',
    prereqs: ['n0p1'],
    concepts: {
      math: [
        'Root-finding: bisection and Newton, and when each one fails',
        'A numerical derivative: the central difference as a rate of change',
        'Go further: the step size that minimises total error',
        'Relative motion: closest approach as a minimisation in time',
      ],
      physics: [
        'Orbital motion under a central force, and circular orbit speed',
        'Why a lower orbit is a faster orbit, and what that does to relative speeds',
        'Collision energy at 10 km/s, and why a 1 cm bolt matters',
      ],
      programming: [
        'Vectorising: from a Python loop over 20,000 objects to NumPy arrays',
        'Spatial data structures: a uniform grid and a k-d tree that find exactly the pairs brute force finds',
        'Go further: measured speedups of the grid and the tree, with fitted log-log slopes',
        'Classes for objects with state, and why the array version is 100x faster',
      ],
    },
    context:
      'There are more than 35,000 tracked objects in orbit and the US Space Force issues conjunction warnings to satellite operators daily. The ISS has performed dozens of debris avoidance manoeuvres. The 2009 Iridium-Cosmos collision created thousands of new fragments, and Starlink alone now performs tens of thousands of automated avoidance manoeuvres per year. Screening every pair for close approaches is exactly the computation you build.',
    explain:
      'Twenty thousand objects are circling the Earth at eight kilometres a second, and one of them is a space station with people on it. Your job is to find out, every day, which ones are going to come too close, and how long you have to move. Checking every pair is two hundred million comparisons per time step, so the station would learn about the collision afterwards. You find the trick that makes it fast enough to matter, then work out the exact moment of closest approach, list the week\'s warnings, and watch the close passes flash on a moving 3D Earth. Go further, if you want more: measure the best step size for a derivative, and time the three pair finders up to 50,000 objects.',
    firstWin:
      'Early win: a 3D Earth with thousands of objects orbiting it, and a red flash the moment one of them lines up on the station.',
    problem:
      'Propagate 20,000 catalogued objects on circular orbits in 3D, first one object at a time with a leapfrog step, then the whole catalogue as arrays, with a test that both agree. Find close pairs three ways that must return exactly the same set: brute-force pairs, a uniform spatial grid, and a k-d tree. Find the time of closest approach between two objects by bracketing the root of the rate of change of the squared distance (a central difference) with bisection, then refining with Newton, and check it against a hand-computed case to within 1 metre. Report a seven-day warning table for the station with miss distances, times, relative speeds and impact energies. Finish with a 3D viewer showing the moving catalogue and live warnings, and a short README. Go further (optional): measure the derivative step size with the smallest total error, and time the three pair finders up to 50,000 objects with fitted slopes.',
    deliverableType: '3D orbital viewer (Ursina or VisPy) plus a tested screening pipeline and a warning table',
    deliverableWhy:
      'Seeing 20,000 objects orbit makes the scale real. The claim is the warning table, and it must be backed by checks, not asserted: the grid and tree must agree exactly with brute force, and the closest approach must reproduce a hand-computed case to within 1 metre.',
    dataSource:
      'A generated catalogue with realistic altitude and inclination distributions. Optionally real TLEs from CelesTrak if the network allows.',
    milestones: [
      'Root-finding: bisection and Newton, tested against known roots.',
      'An object class and a 3D propagator, then the same thing vectorised, with a measured speedup.',
      'Brute-force screening, then a uniform grid, then a k-d tree, with identical results.',
      'Closest approach between two objects, solved and tested against an analytic case.',
      'A warning report: pairs, times, miss distances, relative speeds and energies.',
      '3D viewer: Earth, the moving catalogue, and live conjunction warnings, with a short README.',
      'Go further: a derivative step-size study, a timing table with fitted slopes, and a full six-section report.',
    ],
    validation: [
      'The grid and k-d tree find exactly the same close pairs as brute force on a 2,000-object catalogue.',
      'For two coplanar circular orbits with a known crossing geometry, the computed closest approach matches the analytic value to within 1 metre.',
      'The array step matches the one-object loop to within 1e-9 m on 100 objects.',
      'Go further: the derivative step-size study shows the expected V shape, with the minimum near the theoretical sqrt(machine epsilon) scale.',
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
    time: '1 week, about 10 h',
    prereqs: ['n0p3'],
    concepts: {
      math: [
        'Vector averages: the three flocking rules as sums over neighbours',
        'Advection: a cloud carried by a wind field',
        'Forecast error and skill against a baseline, with standard errors',
        'Go further: growth rates: how a swarm multiplies between generations',
      ],
      physics: [
        'Transport by wind: downwind drift and why swarms follow seasonal wind systems',
        'Emergence: simple local rules making large-scale structure',
        'Diffusion as the random part of movement',
      ],
      programming: [
        'A clear loop version first, then the same model as NumPy arrays, proved identical by a test',
        'Go further: neighbour search with a grid, and the cost of getting it wrong',
        'Reading gridded wind data, and interpolating it in space and time',
      ],
    },
    context:
      "The FAO's Desert Locust Information Service forecasts swarm movement to direct spraying, because a swarm eats its own weight daily and the 2019-2021 upsurge in the Horn of Africa damaged crops across ten countries. Forecasts combine wind fields with breeding conditions after rain: you build the wind part, and the Go further steps add breeding and spraying.",
    explain:
      'A swarm is eating its way across a country, and someone has to say where it will be next week. Nobody is steering the swarm: each insect reacts only to the few around it and to the wind, and out of that comes a cloud that crosses borders. You build it twice, slowly and clearly first, then as fast arrays, and prove the two are the same model. Then you put it on a wind map, forecast where it will be in 7, 14 and 30 days, score that forecast against plain wind drift, and watch a month of it fly over the hills in 3D. Go further, if you want more: a neighbour grid for really big swarms, a new generation after the rains, and three spray planes to aim.',
    firstWin:
      'Early win: two thousand locusts over 3D hills, spreading into nothing because nobody has given them rules yet.',
    problem:
      'Implement the three flocking rules (separation, alignment, cohesion) for agents in 3D, first as a loop over agents, then vectorised with NumPy. Verify the vectorised version reproduces the loop version to 1e-12 for a small identical seed. Add a wind field from a gridded file, interpolated in space and time, plus a random diffusion term. Forecast swarm position 7, 14 and 30 days ahead, and score the forecast against withheld runs next to a pure-wind-drift baseline. Fly a month in 3D and check the swarm ends where the wind carries it. Go further (optional): a grid-based neighbour search with a measured speedup, a breeding rule driven by rainfall-derived vegetation, and spray planes aimed three ways over 100 seasons.',
    deliverableType: '3D swarm viewer (VisPy) plus a tested forecasting model scored against a wind-drift baseline',
    deliverableWhy:
      'The 3D cloud is the honest way to show a forecast that is a distribution, not a point. The validation is that the two implementations agree, that pure wind moves the swarm exactly at wind speed, and that forecasts are scored against runs the model never saw, next to a baseline.',
    dataSource:
      'A synthetic gridded wind file in the same shape as NASA POWER or ERA5 (swap in a real one if you like); rainfall only in the Go further breeding step. Swarm observations are generated by withheld runs, since real locust observations are sparse.',
    milestones: [
      'The three rules, agent by agent, with a unit test for each rule in isolation.',
      'The vectorised version, matching the agent version to 1e-12 on a small seeded case.',
      'Wind advection and diffusion from gridded data, interpolated in space and time: 262.5 km in the first day.',
      'A forecast scorecard at 7, 14 and 30 days, with the wind-drift baseline beside the model.',
      'A month in 3D and a write-up: the swarm ends on 31 March within a few km of the wind-drift baseline, about 1,762 km from the start.',
      'Go further: grid-based neighbour search with a measured speedup, and a breeding rule driven by rainfall.',
    ],
    validation: [
      'The vectorised model and the agent model give identical positions (to 1e-12) for 200 agents over 100 steps with the same seed.',
      'With the rules switched off and a constant wind, the swarm centre moves exactly at the wind speed.',
      'Forecast skill is reported against withheld runs, with a baseline (pure wind drift) for comparison, so improvement is measurable.',
      'Go further: the grid finds exactly the same neighbour pairs as all-pairs, and spray policies are compared on the same 100 seasons with 95% intervals.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'VisPy', 'pytest', 'xarray'],
    extensions: [
      'Go further (optional steps in the build guide): a neighbour grid and its speedup, breeding driven by rain, and three spray planes aimed three ways.',
      'Use a real ERA5 or NASA POWER wind file in place of the synthetic one.',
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
    title: 'Find the Submarine',
    stage: 2,
    domain: 'Sonar and Inverse Problems',
    difficulty: 'Intermediate',
    time: '1 week, about 10 h',
    prereqs: ['n1p1'],
    concepts: {
      math: [
        'Writing a measurement as a linear system A x = b and solving it',
        'Gaussian elimination and LU decomposition, written by hand',
        'Condition number: how much a system amplifies the error already in your data',
        'Go further: regularisation, and least squares when you have more measurements than unknowns',
      ],
      physics: [
        'Sound in seawater at about 1500 m/s, and why a millisecond is a metre and a half',
        'Ranging from travel time, and trilateration from several listeners',
        'Why the geometry of your listeners matters more than the quality of your clock',
        'Go further: refraction: sound bends toward slower water, so straight lines are a lie',
      ],
      programming: [
        'Go further: the SVD of your own matrix, and reading the badly determined direction off it',
        'Seeded noise over hundreds of trials, summarised as a root mean square, a mean and a 95th percentile',
        'Simulating a noisy measurement and keeping truth and estimate strictly separate',
        'A 3D ocean view with listeners, the true track and your estimated track',
      ],
    },
    context:
      'A submarine is located by listening: several hydrophones hear the same sound at slightly different times, and those differences pin down a position. The same mathematics reconstructs a body in a CT scanner, locates an earthquake from seismometers, and finds a phone from cell towers. In every one of them the hard part is not the measurement, it is that the system can be close to singular, so a tiny timing error becomes a kilometre of position error.',
    explain:
      'Something is moving under the water and you cannot see it. You have four hydrophones on the sea floor and a clock. Each one hears the same sound a few milliseconds apart, and from those differences you work out where the thing is. It works beautifully until you move the hydrophones into a line, and then your solver returns a position about 700 m off with complete confidence and no warning. That failure is the entire lesson of this project, and you will meet it again in every inverse problem you ever touch. Then you put it to work: you follow the submarine for twenty minutes, one fix a second, to within a few metres. Go further, if you want more: look inside the matrix with the SVD, rescue a bad layout with regularisation, and let the sound bend.',
    firstWin:
      'Early win: a 3D ocean with four hydrophones on the floor and your first position fix appearing, slightly wrong, next to the true track.',
    problem:
      'Build the forward problem: given a source position, compute arrival times at each hydrophone. Then invert it. Write your own Gaussian elimination and LU decomposition and validate them against NumPy on 100 random systems. Solve for position from four arrival times. Study conditioning: compute the condition number for several hydrophone layouts, show that a spread layout is well conditioned and a collinear one is singular, and relate the position error to the condition number times the timing error. Then track a moving submarine for 20 minutes with 1 ms of timing noise and report the error against the true track as a mean and a 95th percentile. Go further (optional): the SVD of the layout and its blind direction, least squares with every hydrophone and Tikhonov regularisation to rescue the bad geometry at the cost of accuracy, and refraction bending the rays.',
    deliverableType: '3D ocean tracking view plus linear algebra written by hand and a conditioning study',
    deliverableWhy:
      'The portfolio value is that the solver is yours, not a library call, and that you can show exactly when and why it fails. The track is the result you can see, about 3.4 m off on average; the conditioning figure says why the layout makes it possible.',
    dataSource:
      'Self-generated tracks with controlled timing noise, so the truth is known exactly. Go further: a simple depth profile of sound speed, shaped like published seawater profiles.',
    milestones: [
      'Gaussian elimination and LU by hand, matching NumPy on 100 random systems.',
      'Arrival times from a known position, and a first fix from four hydrophones, exact on perfect data.',
      'A conditioning study across hydrophone layouts, including a singular one: error grows in step with the condition number.',
      'A moving submarine tracked for 20 minutes with 1 ms of timing noise: a mean miss of 3.40 m and a 95th percentile of 7.85 m.',
      'A short write-up (result, verification, the conditioning figure, limits), ending on the track.',
      'Go further: the SVD of the layout, least squares and regularisation with the accuracy they cost, and refraction bending the rays.',
    ],
    validation: [
      'Hand-written LU solves 100 random well-conditioned systems to within 1e-10 of NumPy.',
      'With zero timing noise the recovered position matches the true one to machine precision, for any non-degenerate layout.',
      'Hydrophones spread across the sea floor give a condition number near 1.4; placed in a straight line the system is singular, and the measured position error tracks the condition number times the timing error.',
      'With no timing noise every fix along the 20-minute track is exact to better than 1e-9 m; with 1 ms of noise the mean miss is 3.40 m.',
      'Go further: cond2(A) equals the ratio of largest to smallest singular value to 1e-9, and cond2(A^T A) equals cond2(A) squared, both checked on the project matrices.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina or PyVista', 'pytest'],
    extensions: [
      'Go further (optional steps in the build guide): the SVD and the direction a layout cannot see, least squares and a Tikhonov sweep, and a depth-dependent sound speed with the bias it adds.',
      'Add a sound speed profile that varies with depth and bend the rays properly.',
      'Add a Kalman filter so the track smooths instead of jumping.',
      'Work out where to put a fifth hydrophone to improve the geometry most.',
    ],
  },
  {
    id: 'n2p2',
    title: 'Radiation Shield: Keep the Crew Alive',
    stage: 2,
    domain: 'Space Medicine and Monte Carlo',
    difficulty: 'Advanced',
    time: '1 week, about 10 h',
    prereqs: ['n2p1'],
    concepts: {
      math: [
        'Monte Carlo integration, and sampling from a distribution you can invert',
        'The standard error of a Monte Carlo answer, and why it halves when the particle count quadruples',
        'Go further: standard error per cell, and why a noisy dose map is a useless dose map',
        'Constrained optimisation: minimise mass subject to a dose limit',
      ],
      physics: [
        'Exponential attenuation: the chance of getting through depends on how much material is in the way',
        'Why a heavy shield can make things worse: secondary particles from the shield itself',
        'Dose, and what a sievert means for a person',
      ],
      programming: [
        'Random sampling with a fixed seed, and reproducible Monte Carlo',
        'Tracking particles through a 3D geometry',
        'A 3D habitat with the dose map rendered through it',
      ],
    },
    context:
      "Curiosity's RAD instrument measured about 1.8 mSv per day on the cruise to Mars, and a reference mission of 180 days out, 500 on the surface and 180 back comes to roughly 1 sievert in total. ESA uses 1 sievert as a career limit, and a dose that size carries about a 5% increase in lifetime fatal cancer risk. Shielding is mass, mass is fuel, and fuel is the whole mission, so this is an optimisation with a person's life on one side of it.",
    explain:
      'A crew is going to Mars and cosmic rays are going through the hull the whole way. You fire millions of simulated particles at a habitat and watch where they stop, because there is no formula for this: the particles scatter, split and make new particles inside the walls. Then you have a budget. Every kilogram of shielding is a kilogram that does not fly, so you have to find the least mass that keeps the crew under the limit, and discover that in some places adding shielding makes the dose worse. You finish with the dose glowing through the habitat in 3D, and a click that swaps the bare hull for your lightest safe shield. Go further, if you want more: map the error in every millimetre of the wall.',
    firstWin:
      'Early win: a 3D habitat with a few thousand particle tracks drawn through it, and a bright patch where the dose is piling up on the sleeping quarters.',
    problem:
      'Write a Monte Carlo transport engine: sample path lengths from the exponential attenuation law, scatter, deposit energy on a 3D grid. Validate: with scattering off, the depth profile must match exp(-mu x) within Monte Carlo error, and the mean sampled path must be 1/mu. Report the standard error and show it halves when the particle count quadruples. Build a habitat geometry with a sleeping shelter, and compute crew dose over a reference mission. Then optimise: find the lightest shield arrangement that keeps the dose under a stated limit, including the option of putting water or supplies in the right places. Report dose against mass as a curve, identify where adding mass stops helping, and render the dose through the habitat for the bare hull and the recommended shield. Go further (optional): the standard error in every cell through the wall with N, 4N and 16N particles, and a map of where the dose is too noisy to trust.',
    deliverableType: '3D habitat with a rendered dose map, plus a Monte Carlo engine and a mass-dose trade curve',
    deliverableWhy:
      'The dose-against-mass curve is what a mission designer would read: about 4.3 t of extra aluminium, with all the stored water round the shelter, brings the mission to 0.85 Sv. It is only meaningful because the engine was validated against the exact exponential first, and every Monte Carlo number carries its standard error.',
    dataSource:
      'Published RAD measurements for the deep-space dose rate, and published attenuation data for aluminium, polyethylene and water, all cited.',
    milestones: [
      'Path length sampling validated against a mean of 1/mu.',
      'No-scatter attenuation matching exp(-mu x) within Monte Carlo error, with a standard error that halves when the count quadruples.',
      'Scattering and secondaries, and a thickness sweep where more aluminium stops helping.',
      'A 3D habitat and a crew dose over a reference mission: about 0.937 ± 0.001 Sv.',
      'Mass-dose trade curve, with the point where more mass stops helping.',
      'A 3D dose map rendered through the habitat, toggled between the bare hull and the recommended shield, and a short write-up.',
      'Go further: per-cell standard error through the wall, and a map of where the dose is too noisy to trust.',
    ],
    validation: [
      'The mean sampled path length equals 1/mu within statistical error.',
      'With scattering disabled, the simulated depth dose matches exp(-mu x) to within the error bars.',
      'The standard error halves when the particle count is multiplied by four, and the mission dose is quoted with its uncertainty.',
      'Go further: the per-cell standard error halves in every cell of the wall when the particle count is multiplied by four.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy optimize', 'PyVista', 'pytest'],
    extensions: [
      'Go further (optional step in the build guide): the error map, with the standard error in every 1 mm cell of the wall.',
      'Add a solar particle event and ask how fast the crew has to reach the shelter.',
      'Compare water, polyethylene and aluminium per kilogram.',
      'Optimise the shape of the shelter rather than its thickness.',
    ],
  },
  {
    id: 'n2p3',
    title: "Build a Bridge That Doesn't Fall",
    stage: 2,
    domain: 'Structural Engineering',
    difficulty: 'Intermediate',
    time: '3 weeks',
    prereqs: ['n2p1'],
    concepts: {
      math: [
        'Assembling a global stiffness matrix from element contributions',
        'Solving a sparse symmetric system, and using symmetry to do it faster',
        'Eigenvalues as natural frequencies, and resonance as a matching condition',
      ],
      physics: [
        'Equilibrium: every joint has to balance, and that is what makes it solvable',
        "Hooke's law for a member, and stress against the strength of the material",
        'Buckling: a slender strut in compression fails long before it yields',
        'Resonance: a load arriving at the frequency the structure already wants to move at',
      ],
      programming: [
        'The FFT of a recorded signal, with Parseval as the check that it is right',
        'Sparse assembly and boundary conditions',
        'Automatic checking against hand calculations',
        'A 3D bridge that visibly deflects, with members coloured by how hard they are working',
      ],
    },
    context:
      'A bridge is a linear system and every structural engineer solves one. The Tacoma Narrows bridge tore itself apart in 1940 at a wind speed far below what it was designed to survive, because the wind fed energy into a twisting mode at the frequency that mode already wanted. The same mathematics decides whether a school stands up in an earthquake, which is why this one matters beyond bridges.',
    explain:
      'You design a bridge, then you try to break it. Trucks drive across it one after another and you watch the members load and unload. Then the wind comes up, and if you got the stiffness wrong, the deck starts to twist a little more on every cycle until it comes apart. The failure is not dramatic because the load is huge, it is dramatic because the load arrives at exactly the rhythm the bridge was already moving at.',
    firstWin:
      'Early win: a 3D bridge sagging under its own weight with the most-loaded member glowing red, at a deflection you can exaggerate until you believe it.',
    problem:
      'Build a 3D truss solver: element stiffness, assembly into a sparse global matrix, boundary conditions, and a solve for displacements and member forces. Validate against three hand calculations: a single bar against F L / (E A), a two-bar triangle, and an energy check that strain energy equals half the work done. Compute stress, utilisation against yield, and Euler buckling for compression members. Drive a line of trucks across and record the envelope of maximum force in every member. Then solve the eigenvalue problem for natural frequencies and mode shapes, drive the structure at each one, and show the response growing. Finish with a redesign study: which single change raises the failure load most per kilogram of steel added.',
    deliverableType: '3D bridge viewer with live deflection and a resonance demonstration',
    deliverableWhy:
      'The redesign table is what an engineer would use, and the resonance demonstration is what makes the eigenvalue problem mean something rather than being a number from a library.',
    dataSource:
      'Geometry you define, with steel and timber properties from published tables. The Tacoma Narrows case is used as the qualitative reference, not as a validation.',
    milestones: [
      'Element stiffness and assembly, validated against a single bar.',
      'The two-bar triangle matching a hand calculation, and the energy check.',
      'Member stress, utilisation and buckling flagged separately.',
      'Trucks crossing, and the envelope of maximum force per member.',
      'Natural frequencies and mode shapes, with a driven response that grows at resonance.',
      'A redesign table ranked by improvement per kilogram.',
    ],
    validation: [
      'Member forces, peak displacement and the first three natural frequencies agree with Ansys Student on the same truss, with every difference above one per cent explained.',
      'The spectrum peaks of a thirty-second impulse record land within two frequency bins (2/T = 0.0667 Hz) of the natural frequencies computed from the stiffness matrix, and Parseval holds to machine precision.',
      'A single axial bar reproduces F L / (E A) exactly; for a 2 m steel bar of 1e-4 m2 under 10 kN that is exactly 1.0 mm.',
      'The two-bar triangle gives 6009.25 N of compression in each member, matching the hand calculation to 1e-4.',
      'Total strain energy equals half the work done by the applied loads to within 1e-9, which checks assembly, boundary conditions and force recovery at once.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy sparse', 'Ursina or PyVista', 'Ansys Student', 'pytest'],
    extensions: [
      'Add beam elements with bending, not just axial bars.',
      'Run a real recorded ground motion through it as a time history.',
      'Optimise member sizes for minimum mass subject to a safety factor.',
    ],
  },
  {
    id: 'n2p4',
    title: 'Ambulance Rush',
    stage: 2,
    domain: 'Emergency Response',
    difficulty: 'Intermediate',
    time: '1 week, about 10 h',
    prereqs: ['n2p1'],
    concepts: {
      math: [
        'Graphs and shortest paths, and why Dijkstra needs a priority queue',
        'Markov chains for traffic, and the steady state as an eigenvector',
        'Queueing: what happens when every ambulance is already out',
        'Facility location under a budget, greedy against exhaustive',
      ],
      physics: [
        'Travel time rather than distance: speed depends on the road and the hour',
        'Go further: why the nearest ambulance is not always the right one to send',
      ],
      programming: [
        'Your own binary heap, and the complexity you can measure',
        'Discrete event simulation: calls arriving, crews committing, travelling and returning',
        'A 3D city with ambulances moving and calls flashing',
      ],
    },
    context:
      'Eight minutes is the response-time target most services are measured against for life-threatening calls, and whether you make it depends on where the ambulances were parked when the phone rang. Dispatch and station placement are optimisation problems that every ambulance service in the world solves, badly or well, and the difference is measured in survival.',
    explain:
      'Calls come in across a city, at random, all night. You have six ambulances and a map. Each call takes a crew out of service for forty minutes, so the ambulance you send now is the one you do not have for the next call two streets away. Your dispatcher always sends the nearest, which works beautifully until the night it does not, and part of the city is left uncovered because every crew is out. Then you move the stations and watch the same night go better.',
    firstWin:
      'Early win: a 3D city at night with calls flashing red and your first ambulance moving along real roads toward one.',
    problem:
      'Build a road network over a grid city (or a real street map) with travel times that vary by road type and hour. Write your own binary heap and Dijkstra, and validate it against SciPy on 100 random graphs. Model traffic as a Markov chain over road states and compute the steady state two ways, by eigenvector and by long simulation, requiring agreement to 2e-3. Then build a discrete-event simulation: calls arrive by a Poisson process, the nearest free crew is sent, travels, treats, transports and returns. Choose station placements (greedy against exhaustive for small cases) and compare old and new stations on the same 500 simulated nights, reporting the fraction of calls reached within eight minutes with confidence intervals. Go further: compare dispatch policies (nearest, nearest-with-coverage, and one that prices the next call) on the same nights.',
    deliverableType: '3D city with live dispatch, plus graph algorithms written by hand and a station recommendation',
    deliverableWhy:
      'The deliverable is a response-time distribution and a station recommendation, both of which a service would actually use, and both of which depend on a shortest-path implementation you can defend.',
    dataSource:
      'OpenStreetMap roads for the network, or a generated grid offline. Call arrival rates and service times from published emergency-service statistics, cited.',
    milestones: [
      'Your own binary heap and Dijkstra, matching SciPy exactly on random graphs.',
      'Travel times that vary by road type and hour, over a street network.',
      'Markov traffic with the steady state computed two ways and agreeing.',
      'A discrete-event night: calls, assignment, travel, service, return.',
      'Station placement, greedy against exhaustive, with the optimality gap reported.',
      'Old and new stations compared on identical nights with confidence intervals, and the new city on screen.',
      'Go further: three dispatch policies compared on identical nights with confidence intervals.',
    ],
    validation: [
      'Your Dijkstra matches scipy.sparse.csgraph.dijkstra on 100 random graphs exactly.',
      'The Markov steady state from the eigenvector matches long simulation to within 2e-3.',
      'Old and new stations are run on the same 500 seeded nights, and the eight-minute fraction is reported with a confidence interval.',
      'Go further: every dispatch policy is run on the same 500 seeded nights.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina or PyVista', 'osmnx or a generated grid', 'pytest'],
    extensions: [
      'Add hospital capacity, so the nearest hospital can be full.',
      'Add a major incident that takes four crews at once and see which policy copes.',
      'Let the dispatcher learn with Q-learning and compare it against the handwritten rules.',
    ],
  },

  /* ============================================================ STAGE 3 - Numerical Methods and Dynamical Modelling */
  {
    id: 'n3p1',
    title: 'Voyager: Reach Neptune on One Tank',
    stage: 3,
    domain: 'Orbital Mechanics',
    difficulty: 'Intermediate',
    time: '1 week, about 10 h',
    prereqs: ['n1p1'],
    concepts: {
      math: [
        'Ordinary differential equations as a state vector and a derivative function',
        'Euler, midpoint, RK4: order of accuracy, measured not asserted',
        'Go further: adaptive stepping: error estimates and step control',
      ],
      physics: [
        "Newton's law of gravity and the two-body problem",
        'Orbital energy: fixed while only the Sun pulls, changed by each flyby',
        'Go further: energy and angular momentum drift as a test of your solver',
        'The slingshot as a change of reference frame, not free energy',
      ],
      programming: [
        'A reusable solver interface that any system can plug into',
        'Convergence studies and log-log error plots',
        'Flying hundreds of probes at once as NumPy arrays',
        'A 3D solar system viewer with trajectory trails',
      ],
    },
    context:
      'Voyager 2 reached Neptune only because Jupiter, Saturn and Uranus each threw it faster, and every outer-planet mission since has been designed with the same manoeuvre. The solver you write here is the one you reuse for the rest of the curriculum, which is why its accuracy has to be proved rather than hoped for.',
    explain:
      "You have a probe, a launcher that cannot possibly throw it as far as Neptune, and a row of planets. The trick is that a planet cannot give you speed, but a moving planet can: seen from the planet the probe arrives and leaves at the same speed, just turned, and seen from the Sun that turn adds the planet's own motion. You get a few kilometres per second each time, for free, and you have to find a launch that threads all of them. First you need an integrator you can trust, so you build three and measure which ones are lying to you. Then a launch at 1.33 that could never reach Neptune on its own gets there in 25 years, and you watch a flyby on screen. Go further, if you want more: an adaptive step, energy drift over 100 orbits, the turn angle checked against its formula, and a map of the launch window.",
    firstWin:
      'Early win: a 3D solar system on screen in the first session, the planets going round at their real relative speeds, with your probe parked at Earth.',
    problem:
      'Build a small ODE solver suite: Euler, midpoint and RK4, all behind one interface. Measure the order of each on a problem with an exact solution and confirm the slopes (1, 2, 4) on a log-log plot. Apply it to the two-body problem and test that the exact circular speed holds the radius. Then build a slingshot: Sun, a planet on rails, and a probe, and verify the velocity gain against the reference-frame argument (gain is at most twice the planet speed, and the planet-frame speed barely changes). Put the four outer planets on rails, fly a launch that reaches Neptune on flybys alone, measure what the flybys gave as orbital energy, and show the same launch failing three months late. Finish with a 3D flyby viewer showing both speeds, and a short README. Go further (optional): an adaptive step with a step-size history, energy and angular momentum drift for Euler, RK4 and leapfrog, the turn angle against the analytic hyperbolic formula, a launch window map with the cheapest launch, and a full report.',
    deliverableType: '3D solar system viewer (Ursina) plus a validated ODE solver suite',
    deliverableWhy:
      'The solver is infrastructure for Stage 4, so its measured convergence orders are the real deliverable; the four-flyby mission and the 3D flyby are what make it worth building.',
    dataSource:
      'Self-generated in toy units, with the turn angle checked against the analytic hyperbolic deflection formula.',
    milestones: [
      'A solver interface and Euler, with a tested exact-solution comparison.',
      'Midpoint and RK4, with measured convergence orders on a log-log plot.',
      'Two-body orbits, with a test that the exact circular speed holds the radius.',
      'The slingshot: planet on rails, probe, flyby, velocity gain checked against theory.',
      'The four-planet mission: a launch that reaches Neptune on flybys alone, and fails three months late.',
      '3D flyby viewer with a trail and both speeds on screen, with a short README.',
      'Go further: an adaptive step with a step-size history, energy drift for three solvers, the turn angle checked, a launch window map, and a full report.',
    ],
    validation: [
      'Measured convergence slopes are 1.0, 2.0 and 4.0 within 0.05 for Euler, midpoint and RK4.',
      'For a circular orbit at radius 5 in toy units (G = M = 1), the exact circular speed sqrt(0.2) keeps the radius constant to under 1e-10 over a full orbit with RK4 at dt = 0.01.',
      'The measured speed gain from a flyby never exceeds twice the planet speed, and the planet-frame speed changes by under 5%.',
      'Go further: the turn angle matches sin(delta/2) = 1/(1 + r_p v^2 / (G m)) within 2 degrees.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina', 'pytest', 'Matplotlib'],
    extensions: [
      'Go further (optional steps in the build guide): an adaptive step, energy drift for Euler, RK4 and leapfrog over 100 orbits, the turn angle against its formula, a launch window map with the cheapest launch, and a full report.',
      'Put the planets on their real ellipses with real phases, and search for a real launch date.',
      'Port the solver to Julia and compare speed.',
    ],
  },
  {
    id: 'n3p2',
    title: 'Landing on a Comet',
    stage: 3,
    domain: 'Small-Body Missions',
    difficulty: 'Advanced',
    time: '1 week, about 10 h',
    prereqs: ['n3p1'],
    concepts: {
      math: [
        'Shooting methods: adjust the input until the simulation lands where you want',
        'Go further: sensitivity to initial conditions, and why a millimetre per second matters here',
        'Gravity from a shape rather than a point: summing over mass elements',
      ],
      physics: [
        'Surface gravity a hundred thousand times weaker than Earth, and what that does to everything',
        'Escape speed under one metre per second: you could jump off it',
        'Bouncing: a landing is an inelastic collision, and the coefficient of restitution decides your fate',
        'Non-spherical gravity: over a lumpy body the pull does not point at the centre',
      ],
      programming: [
        'Reusing the Stage 3 solver on a completely different force law',
        'Wrapping a simulation in a search, and keeping it fast enough to search',
        'A 3D irregular body with the lander trajectory and its bounces drawn',
      ],
    },
    context:
      "Rosetta dropped Philae onto comet 67P in November 2014. The harpoons failed, and because 67P's escape speed is about 0.9 m/s, the lander bounced: it touched down, rose for nearly two hours, bounced again, and came to rest in a shaded crack where its solar panels could not keep it alive. Sample return and asteroid deflection both need you to arrive at a small body and stay there, and this is why that is hard.",
    explain:
      'A lump of ice and dust the size of a mountain, spinning, with gravity so weak that a person could jump off it. You have to put a lander on it. Touch down a few centimetres per second too fast and it bounces away for an hour before coming down somewhere you did not choose, probably in shadow, where it dies. The pull does not even point at the centre, because the body is not a sphere, so the trajectory curves in ways your intuition from orbits will get wrong. You solve it backwards: find the release that comes down on the target slowly enough to stay, and watch it settle there. Go further, if you want more: measure how precisely that release has to be flown.',
    firstWin:
      'Early win: a 3D lumpy comet with your lander drifting in and bouncing off, exactly as Philae did.',
    problem:
      'Model gravity from a shape rather than a point: build the comet as a cloud of mass elements and sum their pull, then verify it reduces to GM/r² far away. Use published 67P figures and check the derived surface gravity and escape speed. Propagate the lander with an adaptive RK4 step (step doubling). Model touchdown as an inelastic collision with a coefficient of restitution and verify the bounce height analytically. Then solve the mission: find release conditions that put the lander inside a target region at under a stated touchdown speed, by a shooting method, and verify by feeding the answer back through the forward simulation. Finish in the 3D view: released 100 m above the target, the lander touches down at 0.219 m/s, hops, and settles 27.9 m from the centre of a 50 m target, while the same aim from 2 km up arrives at 0.658 m/s and bounces 483 m away. Go further (optional): report sensitivity, how much the landing site moves per millimetre per second of release error, and per degree of spin phase.',
    deliverableType: '3D comet with the lander trajectory and bounces, plus a shooting solver that finds a release that lands and stays',
    deliverableWhy:
      'A release that lands on the target and stays is the answer a mission planner needs, and seeing a higher release bounce away shows why Philae needed working harpoons. Go further: the sensitivity number says how precisely that release has to be executed.',
    dataSource:
      'Published 67P mass, radius and rotation period; the Philae bounce sequence as a qualitative reference, not a validation.',
    milestones: [
      'Gravity summed over mass elements, verified to reduce to GM/r² far from the body.',
      'Surface gravity and escape speed derived from published figures and checked by hand.',
      'Propagation with the adaptive solver, and a touchdown detector.',
      'Bouncing with a restitution coefficient, verified against the analytic bounce height.',
      'A shooting method for release conditions, verified through the forward model.',
      'The solved release replayed in 3D: it settles inside the target, which turns green, and a release from 2 km up bounces away.',
      'Go further: a sensitivity study in landing-site movement per mm/s and per degree of spin.',
    ],
    validation: [
      'At ten body radii, the summed gravity matches GM/r² to within 1%.',
      'Published 67P figures give a surface gravity of about 2.45e-4 m/s² and an escape speed of about 0.90 m/s, which is 3.2 km/h; a 100 kg lander weighs about 24 grams-force on it.',
      'A drop from 1 m takes about 90 s and arrives at about 0.022 m/s, and the simulated bounce height matches the restitution coefficient squared times the drop height.',
      'The release found by bisection, about −4.53 mm/s sideways from 100 m up, touches down at 0.219 m/s and is still within 50 m of the target an hour later, confirmed by a fresh forward run.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy optimize', 'Ursina or PyVista', 'pytest'],
    extensions: [
      'Go further (optional step in the build guide): the sensitivity of the landing, in metres per mm/s of aim, per metre of release position, and per degree of spin.',
      'Add the harpoons as an impulse and find the minimum anchoring force that prevents a bounce.',
      'Add sunlight and work out which landing sites keep a solar-powered lander alive.',
      'Model outgassing jets as a thrust that varies with the comet day.',
    ],
  },

  {
    id: 'n3p3',
    title: 'Cholera: Stop It Before It Reaches the Town',
    stage: 3,
    domain: 'Epidemiology',
    difficulty: 'Advanced',
    time: '1 week, about 10 h',
    prereqs: ['n3p1', 'n2p4'],
    concepts: {
      math: [
        'Coupled ODE systems, and the basic reproduction number as the sum of two routes',
        'Parameter fitting to real data, with standard errors and a held-back test period',
        'Go further: identifiability (two parameters that trade off)',
        'Go further: the growth threshold found by simulation: when an outbreak grows and when it dies',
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
      'Cholera does not pass directly from person to person very much. People shed bacteria into water, water infects other people, and the water has a memory of days. That one extra compartment changes everything about how you fight it, because you can attack the water instead of the people. You build the model on a real network of wells and pipes, fit it to a published outbreak curve, and then test interventions: chlorinate here, or vaccinate there, and see which bends the curve. You finish with a 3D town where the stain runs down the pipes and the cases follow days later. Go further, if you want more: the growth threshold found by simulation, the identifiability study, chlorine policies on 200 random outbreaks, and a full report.',
    firstWin:
      'Early win: a 3D town where a single contaminated well stains the pipes downstream and cases appear days later, in the right order.',
    problem:
      'Implement the SIWR model (susceptible, infected, water, recovered) for a single community, derive its basic reproduction number, and test that the model reduces exactly to SIR when the water is switched off. Extend to a network: several communities sharing a water network, with transport along the graph and a test that the pipes conserve bacteria. Fit the model to a published outbreak time series by least squares, holding back the last third of the data to test the fit, and report parameter uncertainty. Compare interventions (chlorination, vaccination, improved sanitation) at equal cost, for every split of R0 between the person and water routes. Finish with a 3D town viewer and a short README. Go further (optional): verify R0 = 1 numerically by finding the growth threshold, show the identifiability problem between the person and water routes, test three chlorine policies on 200 random outbreaks with identical seeds, and write a full report.',
    deliverableType: '3D town and water network viewer plus a fitted epidemic model',
    deliverableWhy:
      'The fitted model with a held-back test period is the scientific deliverable; the 3D network view shows why the intervention ranking depends on where the water goes.',
    dataSource:
      'A published cholera outbreak time series (Haiti or Yemen, from the literature). Network geometry generated to resemble a small town.',
    milestones: [
      'SIWR for one community, with R0 derived by hand and the SIR reduction tested.',
      'The network version, assembled from a graph, with transport that conserves bacteria.',
      'Fitting to a real outbreak with a held-back test period, and parameter uncertainty.',
      'Intervention comparison at equal cost, for every water share.',
      'The 3D town viewer, with a short README.',
      'Go further: the growth threshold found by simulation, the identifiability study, chlorine policies on 200 random outbreaks, and a full report.',
    ],
    validation: [
      'With the water compartment removed the model reduces exactly to a standard SIR model, which is tested against a known SIR solution.',
      'With shedding and decay off, the pipes conserve the total bacteria to 1e-10.',
      'Fit quality is reported on the held-back third of the data, not on the data used for fitting.',
      'Go further: the numerically detected growth threshold matches the hand-derived R0 = 1 condition to within 1%.',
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
    title: 'The Drug Is Losing',
    stage: 3,
    domain: 'Evolutionary Medicine',
    difficulty: 'Advanced',
    time: '1 week, about 10 h',
    prereqs: ['n3p3'],
    concepts: {
      math: [
        'Stiff systems: why an explicit solver fails and an implicit one does not',
        'Selection and mutation as coupled growth equations',
        'Comparing treatment schedules: a sequence of decisions, not one number',
        'Go further: phase portraits, and a conserved quantity as a test of a solver',
        'Go further: sensitivity analysis over mutation rate and fitness cost',
      ],
      physics: [
        'Logistic growth under a carrying capacity',
        'Dose-response curves and the minimum inhibitory concentration',
        'Fitness cost of resistance: why resistant strains lose when the drug is gone',
        'Go further: predator and prey, and how a carrying capacity turns closed loops into a spiral',
      ],
      programming: [
        'Implicit time stepping with Newton, and testing it against an explicit solution',
        'Running every schedule through one function, and reporting two numbers for each',
        'A 3D colony viewer with strains coloured by resistance',
        'Go further: a 125-run search drawn as a map of winners',
      ],
    },
    context:
      'Antimicrobial resistance is projected to be one of the leading causes of death this century, and drug cycling schedules in hospitals are a real, contested intervention. The models used to argue about them are population-genetics models with pharmacokinetics attached, which is what you build.',
    explain:
      'You pick a drug. The bacteria pick an answer. Give one drug steadily and you have personally bred the strain that ignores it, and you can watch that happen in front of you: the colony collapses, then a patch of a different colour grows out of nothing. Switch drugs in turns and the resistant strain, which pays a price for its resistance, keeps losing ground while its drug is away. Give both at half dose and the colony empties from the dish within a day. Go further, if you want more: whether that holds depends on numbers you do not know precisely, so you can map where each schedule wins rather than name one winner.',
    firstWin:
      'Early win: a 3D colony where the sensitive strain collapses under treatment and a resistant patch, in another colour, grows out of nothing.',
    problem:
      'Model a bacterial population with several strains (sensitive and resistant to each of two drugs), logistic growth with a carrying capacity, mutation between strains, and a fitness cost of resistance. Add pharmacokinetics: drug concentration rising at each dose and decaying exponentially, with a dose-response kill rate. Show that the system is stiff and that an explicit solver needs an impractically small step, then implement an implicit solver and verify it against the explicit one at small steps. Compare treatment schedules (monotherapy, cycling at several periods, combination) and report the population at 30 days plus the resistant fraction. Finish with a 3D colony viewer that shows one drug losing and combination therapy clearing the dish. Go further (optional): a predator and prey side lab, the sensitivity of the winner to mutation rate and fitness cost, and a full report.',
    deliverableType: '3D colony viewer plus a stiff solver and a schedule comparison',
    deliverableWhy:
      'The schedule comparison, with the resistant fraction next to every total, is a real scientific result, and the stiff-solver work is the numerical lesson that makes it possible. The viewer is how you see the drug lose, and the combination win.',
    dataSource:
      'Published growth rates, mutation rates and minimum inhibitory concentrations for a model organism (E. coli), cited in the report.',
    milestones: [
      'Multi-strain logistic growth with mutation, tested against an analytic single-strain case.',
      'Pharmacokinetics and a dose-response kill rate: 14.86 h of every day above the sensitive strain\'s MIC, none above the resistant one\'s.',
      'Demonstration of stiffness, with the explicit solver\'s step-size limit measured: 0.002 h.',
      'An implicit solver, verified against the explicit one at a tiny step.',
      'Schedule comparison: monotherapy, cycling and combination, each with its 30-day total and resistant fraction.',
      'A 3D colony viewer and a short write-up, ending on the result: drug A alone leaves 7.76e+08 cells by hour 24, 99.9% resistant, while combination empties the dish from hour 17.',
    ],
    validation: [
      'With mutation off and no drug, the single strain follows the analytic logistic curve to within 1e-6 (the RK4 run is about 5e-15 off).',
      'The explicit Euler limit is 2/k: for k = 1,000 it is 0.002 h, and 10% above it the solution grows to 6.86e+15 in 200 steps.',
      'The implicit solver agrees with the explicit solver (at dt = 1e-6, where both are stable) to 4.7e-7, stays stable at dt = 1.0, 500 times the explicit limit, and the speed ratio at matched accuracy is measured and reported.',
      'Go further: the reported best schedule is accompanied by the parameter ranges over which it remains best, so the conclusion is bounded rather than absolute.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Ursina or PyVista', 'pytest'],
    extensions: [
      'Go further (optional steps in the build guide): a predator and prey side lab with a conserved quantity, a sensitivity map of the winning schedule over mutation rate and fitness cost, and a full write-up.',
      'Add spatial structure: a biofilm where the drug does not penetrate fully.',
      'Add a third drug and see whether cycling gets better or worse.',
      'Replace the schedule search with reinforcement learning (Stage 5).',
    ],
  },
];
