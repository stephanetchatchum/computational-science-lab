/**
 * NEW CURRICULUM (Dec 2026), stages 4-7.
 * See projects03.ts for the rationale. Numbers inside guides are marked UNVERIFIED
 * until a reference solution exists and has been run.
 */
import type { LegacyProject } from '../legacy/curriculum.js';

export const PROJECTS_V3_47: LegacyProject[] = [
  /* ============================================================ STAGE 4 - PDEs and Complex Systems */
  {
    id: 'n4p1',
    title: 'Beat the Wave',
    stage: 4,
    domain: 'Geophysics',
    difficulty: 'Advanced',
    time: '1 week, about 10 h',
    prereqs: ['n3p1'],
    concepts: {
      math: [
        'Partial differential equations: the shallow-water equations',
        'Finite volume discretisation and conservation',
        'The CFL condition: why a step too big does not just lose accuracy, it explodes',
      ],
      physics: [
        'Long-wave speed sqrt(g h): why a tsunami crosses an ocean in hours',
        'Go further: shoaling, why the wave is small at sea and huge at the coast',
        'Conservation of mass and momentum in a fluid',
      ],
      programming: [
        'Array-based stencil computation over a 2D grid, in Julia',
        'Reading real bathymetry and handling land-sea boundaries',
        'A 3D ocean surface with exaggerated wave height, animated',
      ],
    },
    context:
      'The 2004 Indian Ocean tsunami killed around 230,000 people with no warning system in place. Warning centres in the Pacific and Indian Oceans now run shallow-water models in real time, because the arrival time at each coast is what decides whether an evacuation is possible. The model you build is the same family used operationally.',
    explain:
      'A quake has just happened offshore and the wave is already moving at the speed of a jet. In deep water it is less than a metre high and nobody on a boat would notice it; by the time it reaches the shelf it is a wall. You have hours, and you have to say which coasts to evacuate and in what order. The physics is the shallow-water equations, your first serious PDE, and the first thing you learn is that a time step slightly too large does not give a slightly wrong answer, it gives infinity.',
    firstWin:
      'Early win: your wave crossing a 3D ocean basin with a countdown running against each coast.',
    problem:
      'Implement the 2D shallow-water equations with a finite volume scheme in Julia. Validate on three cases with known answers: a still lake (nothing should move, to machine precision), a 1D dam break against the analytic solution, and a long wave whose speed must match sqrt(g h). Demonstrate the CFL limit by stepping just above and just below it. Then run on real bathymetry with a seafloor displacement as the initial condition, compute arrival times at several coastal points, and compare with the published arrival times for a historical event. Finish with a 3D animated ocean surface, an arrival-time map and a short README led by the arrival table. Go further: add shoaling amplification and measure it against Green\'s law, and turn the README into a full report with a grid study.',
    deliverableType: '3D animated ocean (PyVista or Makie) plus a Julia shallow-water solver',
    deliverableWhy:
      'Arrival times are the operational product, and they can be checked against published observations, which makes this a validated model rather than a pretty animation.',
    dataSource:
      'GEBCO bathymetry (or a generated basin offline). Published arrival times for the 2004 Indian Ocean or 2011 Tohoku event for validation.',
    milestones: [
      'Julia set-up, and a 1D shallow-water solver validated against the analytic dam break.',
      'The still-lake test: zero motion to machine precision (this catches most sign errors).',
      'The CFL study: stable just below the limit, divergent just above.',
      '2D solver with land-sea boundaries on real bathymetry.',
      'Arrival times at coastal points, compared with published observations.',
      '3D animated surface, an arrival-time map and a short README.',
      'Go further: the shoaling exponent against Green\'s law, and a full report with a grid study.',
    ],
    validation: [
      'A flat lake at rest stays at rest to within 1e-13 after 10,000 steps.',
      'The 1D dam break matches the analytic solution to within 2% of wave height at the measured time.',
      'The computed long-wave speed matches sqrt(g h) within 1%, and arrival times at validation points fall within the published uncertainty.',
    ],
    tools: ['Julia', 'Python 3 (for plotting)', 'PyVista or Makie', 'pytest and Julia Test'],
    extensions: [
      'Add Coriolis and see what it does over long distances.',
      'Add wetting and drying so the wave actually floods land.',
      'Invert for the source: given arrival times, where was the quake?',
    ],
  },
  {
    id: 'n4p2',
    title: 'How Many Seconds Can You Buy?',
    stage: 4,
    domain: 'Seismology',
    difficulty: 'Advanced',
    time: '1 week, about 10 h',
    prereqs: ['n4p1'],
    concepts: {
      math: [
        'The wave equation, and finite differences in space and time',
        'Go further: numerical dispersion: why a coarse grid makes waves travel at the wrong speed',
        'Inversion: finding the source from the arrivals (a least-squares problem)',
      ],
      physics: [
        'P and S waves, and why the gap between them gives distance',
        'Absorbing boundaries, and why a reflected wave is a bug not a feature',
        'The blind zone: where the shaking arrives before any warning can',
      ],
      programming: [
        '3D stencil computation, and how memory layout decides speed',
        'Writing simulation snapshots from Julia for 3D visualisation in Python',
        'A 3D volume view of waves spreading through the ground',
      ],
    },
    context:
      'Japan and Mexico operate earthquake early warning systems that stop trains, open lift doors and halt surgery in the seconds before the strong shaking arrives. The warning works because the fast P wave arrives before the destructive S wave, which gives a system a few seconds to locate the quake and estimate its size. Those seconds come from exactly this computation.',
    explain:
      'The fast wave arrives first and does almost nothing. The slow one does the damage. Everything a warning system is, lives in the gap between them: if stations near the epicentre catch the first wave, a city further out can be told before the second one gets there. You simulate the ground, watch both waves spread, and then invert it, because knowing a quake happened is useless until you know where. Then you measure the only number that matters, which is how many seconds each city actually gets, and watch the alert go out on screen while the city waits. Go further, if you want more: measure how much your grid slows the wave down.',
    firstWin:
      'Early win: a 3D block of ground with the fast wave reaching a station and a clock starting on the city behind it.',
    problem:
      'Implement the 3D elastic (or acoustic as a first step) wave equation with finite differences in Julia or C++. Validate against an analytic point-source solution in a homogeneous medium: the travel time over 60 km must be within 1%. Add absorbing boundaries and show that the reflected energy is reduced below a stated threshold. Simulate a quake with a layered velocity structure, record synthetic seismograms at stations, and pick first arrivals automatically. Invert for source location and origin time by least squares, report the error, and measure how the location error shrinks as stations report. Build a warning timeline per city with its blind zone, and finish with a 3D volume animation in which the alert goes out before the shaking reaches the city. Go further (optional): quantify numerical dispersion against grid resolution.',
    deliverableType: '3D wave volume animation plus a solver and a source inversion',
    deliverableWhy:
      'The warning timeline (how many seconds of warning each city gets) is the useful output, and it depends on a solver whose travel time and boundary reflections you have measured.',
    dataSource:
      'Synthetic quakes with known source parameters, plus a published layered velocity model. Optionally real waveforms from IRIS if the network allows.',
    milestones: [
      'An acoustic 3D wave solver validated against the analytic point-source solution.',
      'Absorbing boundaries with measured reflection reduction.',
      'A layered model, synthetic seismograms and automatic arrival picking.',
      'Source inversion by least squares, with error against the number of stations.',
      '3D volume animation and a city-by-city warning timeline.',
      'Go further: a dispersion study: wave speed error against points per wavelength.',
    ],
    validation: [
      'The simulated travel time in a homogeneous medium matches distance divided by wave speed to within 1%.',
      'Reflected energy from the absorbing boundary is at least 30 dB below the incident wave.',
      'For 50 synthetic quakes, the inverted locations are within a stated error, and that error is reported as a distribution rather than a single lucky case.',
      'Go further: the wave speed error falls as points per wavelength rise, and the chosen grid is justified by a measured number.',
    ],
    tools: ['Julia or C++', 'Python 3', 'PyVista or ParaView', 'pytest'],
    extensions: [
      'Go further (optional step in the build guide): a dispersion study that justifies the grid resolution.',
      'Estimate magnitude from amplitude, and see why it saturates for big quakes.',
      'Add full elastic waves with separate P and S speeds (if you started acoustic).',
      'Train a neural network to invert faster than least squares (this is Stage 5).',
      'Add real station locations for a region and compute real warning times.',
    ],
  },
  {
    id: 'n4p3',
    title: 'Clear the Air',
    stage: 4,
    domain: 'Fluid Dynamics and Public Health',
    difficulty: 'Advanced',
    time: '1 week, about 10 h',
    prereqs: ['n4p1'],
    concepts: {
      math: [
        'The Navier-Stokes equations, and the pressure projection that enforces incompressibility',
        'Advection and diffusion of a passive scalar',
        'Iterative linear solves inside a time step (the pressure Poisson equation)',
      ],
      physics: [
        'Incompressible flow, viscosity, and air changes per hour as a ventilation measure',
        'Buoyancy: warm exhaled air rises',
        'Dose over time: the Wells-Riley model linking exposure to infection risk',
        'Go further: the Reynolds number, and the exact flows a solver can be validated against',
      ],
      programming: [
        'Stable Fluids: a semi-Lagrangian advection and a projection step',
        'Boundary conditions for walls, doors and windows',
        'A 3D smoke-like volume rendering of the aerosol field',
      ],
    },
    context:
      'Tuberculosis transmission in crowded clinic waiting rooms is a documented occupational and patient risk in high-burden countries, and the WHO recommendation is ventilation. Which window, which fan and which seating layout actually works is a computational fluid dynamics question, and infection risk is then estimated with the Wells-Riley model. This is the fluid simulator with a reason to exist.',
    explain:
      'Someone in the corner of a packed waiting room has untreated TB and nobody knows yet. The droplets that matter float, so where they go is decided entirely by the air: the windows, the door, a fan, and the warmth coming off forty bodies. You build the fluid solver, release the cough, and watch it spread. Then you get one change: open a window, move a fan, respace the chairs. You have to work out which one actually helps, and by how much. Go further, if you want more: validate the solver against two exact flows, and run the same case in a commercial CFD code.',
    firstWin:
      'Early win: a 3D plume of exhaled air crossing the room, and the moment you open a window and watch it leave instead.',
    problem:
      'Implement a 3D incompressible fluid solver (Stable Fluids: advect, diffuse, project) with walls, inlets and outlets. Verify it as you build it: divergence after projection must be near zero, mass in must equal mass out, and the aerosol must be conserved. Add buoyancy from body heat and an aerosol scalar released by a coughing occupant. Compute per-occupant cumulative exposure, then infection risk with the Wells-Riley model. Compare ventilation layouts (closed, one window, cross-ventilation, a fan, and seat spacing) at equal cost, reporting risk with uncertainty. Finish with a 3D volume rendering. Go further (optional): validate against the analytic Poiseuille profile and the published lid-driven cavity benchmark, and run the same cavity in Ansys Fluent.',
    deliverableType: '3D aerosol volume rendering plus a tested fluid solver and a risk model',
    deliverableWhy:
      'A ranked list of ventilation changes with predicted risk reduction is a genuinely useful output, and the tests the solver has to pass as it is built (divergence, mass balance, conservation) are what separate it from a pretty smoke demo.',
    dataSource:
      'Room geometry defined by you. Wells-Riley parameters from the published literature, cited. Go further: published lid-driven cavity benchmark data for validation.',
    milestones: [
      'A 2D Stable Fluids solver, with divergence after projection measured and near zero.',
      'Extension to 3D, with walls, inlets and outlets, and mass in equal to mass out.',
      'Buoyancy and an aerosol scalar with a cough source, conserved to 1e-6.',
      'Per-occupant exposure and Wells-Riley risk, with uncertainty.',
      'Ventilation comparison and 3D volume rendering.',
      'Go further: validation against the lid-driven cavity benchmark and the analytic Poiseuille profile, and a comparison with Ansys Fluent.',
    ],
    validation: [
      'Velocity divergence after the projection step is below 1e-6 everywhere.',
      'Aerosol mass is conserved to 1e-6 in a closed room, and the flow into the window equals the flow out of the door.',
      'Go further: the Poiseuille profile matches the analytic parabola to within 2% away from the inlet.',
      'Go further: lid-driven cavity centreline velocities match published benchmark values within 5% at the Reynolds number tested, and the same profiles are compared against Ansys Fluent on a comparable mesh.',
    ],
    tools: ['C++ or Julia for the solver', 'Python 3', 'PyVista', 'Ansys Student (Go further)', 'pytest'],
    extensions: [
      'Add droplet sizes with settling, not just a passive scalar.',
      'Add a HEPA filter unit and compare it with opening a window.',
      'Optimise seat layout automatically under a risk constraint.',
    ],
  },
  {
    id: 'n4p4',
    title: 'Restart the Heart',
    stage: 4,
    domain: 'Cardiac Biophysics',
    difficulty: 'Advanced',
    time: '4 weeks',
    prereqs: ['n4p2'],
    concepts: {
      math: [
        'Reaction-diffusion systems, and why they make patterns',
        'Stiff reaction terms with operator splitting',
        'Spiral wave formation and break-up as a dynamical transition',
      ],
      physics: [
        'Excitable media: threshold, refractory period and wave propagation',
        'Why a wave can re-enter and circle forever (the mechanism of arrhythmia)',
        'Defibrillation as resetting every cell at once',
      ],
      programming: [
        'Operator splitting: diffusion with a stencil, reaction pointwise',
        'Working on a 3D mesh or a masked grid shaped like a heart',
        'A 3D animated surface coloured by membrane voltage',
      ],
    },
    context:
      'Ventricular fibrillation kills quickly and is caused by electrical waves re-entering the heart muscle instead of sweeping across it once. Cardiac modelling groups simulate exactly these spiral waves to study why they start and how a shock stops them, and the models (FitzHugh-Nagumo at the simple end, Aliev-Panfilov and ten Tusscher at the realistic end) are standard tools in the field.',
    explain:
      'A heartbeat is a wave sweeping across muscle. Hit that muscle at exactly the wrong moment and the wave curls instead of passing, and a curl becomes a spiral that never stops. That is an arrhythmia, and it is what kills people in minutes. You build it in 3D, create the spiral on purpose, push it until it breaks into chaos, and then you get one shock to put everything back. Too weak and nothing changes, badly timed and you make it worse, and finding out exactly when and how hard is the project.',
    firstWin:
      'Early win: one badly timed stimulus, and a spiral that will not stop rotating on your 3D heart.',
    problem:
      'Implement a reaction-diffusion model of cardiac excitation (start with FitzHugh-Nagumo, then Aliev-Panfilov) using operator splitting: an implicit or explicit diffusion step plus a pointwise reaction step. Validate: a planar wave travels at a measured conduction velocity that matches the published scaling with diffusion coefficient, and a wave fails to propagate below the threshold. Reproduce the refractory period numerically. Create a spiral wave with the standard S1-S2 protocol and measure its period. Push the parameters until the spiral breaks up into multiple wavelets (fibrillation). Apply a defibrillating stimulus and measure the success rate against shock strength and timing. Finish with a 3D animated heart surface.',
    deliverableType: '3D animated cardiac surface plus a validated reaction-diffusion solver',
    deliverableWhy:
      'A defibrillation success curve against shock strength is a real scientific figure, and it is only meaningful if conduction velocity and refractory period are validated first.',
    dataSource:
      'Published parameter sets for FitzHugh-Nagumo and Aliev-Panfilov, with published conduction velocity and refractory period values for comparison, all cited.',
    milestones: [
      'A 1D excitable medium with a measured conduction velocity and a propagation threshold.',
      'Operator splitting validated against a fully explicit solution at a small step.',
      'A 2D spiral wave created with the S1-S2 protocol, with its period measured.',
      'Spiral break-up into fibrillation, with the parameter boundary identified.',
      '3D heart-shaped domain, and defibrillation success against strength and timing.',
      '3D animated voltage surface with the shock visible.',
    ],
    validation: [
      'Conduction velocity scales as sqrt(D) with the diffusion coefficient, within 5%, as theory requires.',
      'A stimulus below threshold produces no propagating wave, and one just above produces one (the threshold is located to within 2%).',
      'Operator splitting matches the unsplit explicit solution within 1e-4 at a step where both are stable.',
    ],
    tools: ['Julia or C++', 'Python 3', 'PyVista', 'pytest'],
    extensions: [
      'Add anisotropy: conduction is faster along muscle fibres.',
      'Add a scar region and see how it anchors a spiral.',
      'Use a realistic ten Tusscher cell model and compare.',
    ],
  },
  {
    id: 'n4p5',
    title: 'Fire Chief',
    stage: 4,
    domain: 'Wildfire Science',
    difficulty: 'Intermediate',
    time: '3 weeks',
    prereqs: ['n1p3'],
    concepts: {
      math: [
        'Cellular automata and stochastic spread probabilities',
        'Ensemble runs: a distribution of fire outcomes, not one fire',
        'Comparing interventions with confidence intervals',
      ],
      physics: [
        'Rothermel-style spread: fuel, wind and slope',
        'Why fire runs uphill faster and spots ahead of itself',
        'Fuel moisture and why the same fire behaves differently at night',
      ],
      programming: [
        'Grid neighbourhoods with wind-weighted and slope-weighted probabilities',
        'Running hundreds of stochastic simulations and summarising them',
        'A 3D terrain with the fire front and burned scar',
      ],
    },
    context:
      'Fire agencies use spread models (FARSITE, FlamMap and the Rothermel model behind them) to place crews, plan firebreaks and order evacuations. Fire seasons are lengthening across the Mediterranean, Australia, California and southern Africa, and the decision of where to cut a break has to be made in hours.',
    explain:
      'The fire is eight kilometres from the town and running uphill with the wind behind it. You have three bulldozers and a water-bombing aircraft, and you have to say now where the break goes, knowing every fire burns differently and the one you get is not the one you planned for. So you do not run it once. You run it five hundred times, look at where it goes most often, and then test your plan against the same five hundred fires the no-action plan faced.',
    firstWin:
      'Early win: fire running up a 3D ridge with the wind behind it, and your first firebreak failing to stop it.',
    problem:
      'Build a cellular automaton fire model over real terrain with fuel, slope and wind effects on spread probability, calibrated so that spread rate matches published Rothermel rates for a few fuel types. Add spotting (embers starting fires ahead of the front) and diurnal fuel moisture. Run 500-member ensembles to produce burn probability maps and a distribution of final burned area. Then evaluate interventions on the same ensemble: firebreak placement, water drops with a limited number of sorties, and early detection. Report mean area saved with confidence intervals, and identify where a break is worth cutting. Finish with a 3D terrain fire animation.',
    deliverableType: '3D terrain fire animation plus an ensemble intervention study',
    deliverableWhy:
      'Burn probability maps and a ranked firebreak recommendation are what an agency uses, and the ensemble is what makes the ranking defensible.',
    dataSource:
      'SRTM elevation, a generated or published fuel map, and NASA POWER wind and humidity. Rothermel spread rates from the published literature for calibration.',
    milestones: [
      'A spread model on a grid, with a hand-checked small case.',
      'Wind and slope factors calibrated against published spread rates.',
      'Spotting and diurnal moisture.',
      '500-member ensembles with burn probability maps.',
      'Intervention comparison on identical ensembles, with confidence intervals.',
      '3D terrain animation of the fire front and scar.',
    ],
    validation: [
      'On flat ground with no wind, the fire front advances at the calibrated rate within 10% of the published Rothermel value for that fuel.',
      'With spread probability set to 1 and no wind, the burned region is exactly the expected geometric shape.',
      'Intervention comparisons use the same random seeds for every option, and differences are reported with confidence intervals.',
    ],
    tools: ['Python 3', 'NumPy', 'PyVista or Ursina', 'pytest', 'rasterio'],
    extensions: [
      'Couple the fire to a simple wind model so the fire makes its own wind.',
      'Add evacuation: roads, travel time and who gets out (reuses Stage 2).',
      'Replace hand-placed breaks with reinforcement learning (Stage 5).',
    ],
  },
  {
    id: 'n4p6',
    title: 'Poison in the Well',
    stage: 4,
    domain: 'Hydrology',
    difficulty: 'Advanced',
    time: '3-4 weeks',
    prereqs: ['n4p1'],
    concepts: {
      math: [
        'Advection-diffusion, and the Peclet number',
        'Numerical dispersion: when your scheme adds diffusion that is not physical',
        'Upwinding and flux limiters, and the accuracy-versus-stability trade',
      ],
      physics: [
        "Darcy's law and flow through porous media",
        'Dispersion and retardation: why a contaminant arrives later and smeared',
        'Drinking water limits, and dose over years',
      ],
      programming: [
        'Solving a steady pressure field, then transporting on it',
        'Convergence studies on a problem with an analytic solution',
        'A 3D aquifer volume with the plume rendered inside it',
      ],
    },
    context:
      'Nitrate from fertiliser and latrines, and arsenic from geology, make well water unsafe for tens of millions of people, and the Bangladesh arsenic crisis is the best known case. Deciding which wells will be affected and when is a groundwater transport problem, and MODFLOW and MT3D solve exactly these equations for regulators.',
    explain:
      'The contamination is already in the ground. It went in years ago, it is moving at a few metres a year, and the village well is four hundred metres downgradient. Nobody can see it and nobody will know until people start getting sick, so the only way to find out when it arrives is to compute it. You build the flow first, then move the contaminant on it, and you walk straight into the classic trap: the obvious scheme smears the plume far more than the physics does, so your own numerical error looks exactly like real spreading until you measure both.',
    firstWin:
      'Early win: a 3D block of aquifer with the plume already moving, and a counter showing years until it reaches the well.',
    problem:
      "Solve the steady groundwater flow equation (Darcy plus mass conservation) on a 3D grid with wells as sinks, validated against the analytic Theis or Thiem solution for a pumped well. Then solve advection-dispersion for a contaminant, validated against the 1D analytic Ogata-Banks solution. Quantify numerical dispersion for upwind and higher-order schemes and show it shrinking with grid refinement. Add retardation and decay. Run a scenario: a latrine or dump as a source, village wells as receptors, and report arrival time and peak concentration at each well against the drinking-water limit. Add parameter uncertainty (permeability) by ensemble. Finish with a 3D plume rendering.",
    deliverableType: '3D aquifer plume rendering plus a validated transport model',
    deliverableWhy:
      'Arrival time and peak concentration at each well, with uncertainty, is the decision-relevant output, and it is worthless unless numerical dispersion has been separated from physical dispersion.',
    dataSource:
      'Analytic solutions (Thiem, Ogata-Banks) for validation. Aquifer properties from published tables; geometry defined by you.',
    milestones: [
      'Steady flow with a pumped well, validated against the analytic drawdown solution.',
      '1D transport validated against the Ogata-Banks analytic solution.',
      'Numerical dispersion quantified for two schemes, with a refinement study.',
      '3D transport with retardation and decay.',
      'A contamination scenario with arrival times and peak concentrations at wells.',
      'Permeability ensemble for uncertainty, plus the 3D plume rendering.',
    ],
    validation: [
      'Steady drawdown around a pumped well matches the Thiem solution to within 2% away from the well bore.',
      '1D transport matches Ogata-Banks to within 2% at three times and three distances.',
      'Numerical dispersion is measured and reported separately from the physical dispersivity, and falls with grid refinement at the expected rate.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy sparse', 'PyVista', 'pytest'],
    extensions: [
      'Add density-driven flow (saltwater intrusion in a coastal aquifer).',
      'Invert for the source location from well measurements.',
      'Optimise where to drill a safe new borehole.',
    ],
  },

  /* ============================================================ STAGE 5 - HPC and Machine Learning */
  {
    id: 'n5p1',
    title: 'Galaxy Collision: A Billion Years in an Afternoon',
    stage: 5,
    domain: 'Astrophysics',
    difficulty: 'Advanced',
    time: '1 week, about 10 h',
    prereqs: ['n3p1'],
    concepts: {
      math: [
        'The N-body problem, and why O(N^2) is a wall',
        'Multipole approximation: treating a distant cluster as one mass',
        'Energy conservation as the measure of a long simulation\'s honesty: leapfrog against RK4 at the same cost',
      ],
      physics: [
        'Gravitational dynamics of collisionless systems',
        'Tidal tails and dynamical friction in galaxy mergers',
        'Dark matter haloes: the unseen mass that sets a disc\'s circular speeds',
        'Go further: testing the halo against a real galaxy\'s observed rotation curve',
      ],
      programming: [
        'C++ with a test file and a Makefile, checked against your own Python solver',
        'Octrees: building, traversing and the opening-angle criterion',
        'Go further: profiling, then threads, then SIMD, then GPU, with measured speedups at each step',
        'Rendering a million particles interactively',
      ],
    },
    context:
      'The Milky Way and Andromeda will merge in a few billion years, and the way we know is simulations of exactly this kind. Cosmological N-body codes (GADGET and its successors) are also the main tool for testing dark matter models against the observed structure of the universe, and the Barnes-Hut octree is the algorithm that made them possible.',
    explain:
      'Every star pulls on every other star, so a million stars means a trillion pairs per step, which is hopeless. You start with the honest slow version, every pair, in C++, checked against code you already trust, and you prove its energy holds. The trick that breaks the wall is that a distant cluster of stars pulls almost exactly like a single mass at its centre, so you build a tree of the sky and lump distant things together, and measure what that costs in accuracy. Then you crash two galaxies with dark halos into each other and watch the tidal tails come out in 3D. Go further, if you want more: profile it, thread it, move the force loop to the GPU with the speedup measured at every step, and test your halo against a real galaxy\'s rotation curve.',
    firstWin:
      'Early win: two 3D galaxies on screen, spinning and drifting through each other, before a single force is computed.',
    problem:
      'Implement direct-summation N-body with a leapfrog integrator in C++, verified against your Stage 3 solver on a two-body orbit. Measure energy conservation on a Plummer sphere, leapfrog against RK4 at the same cost. Implement a Barnes-Hut octree and verify its forces against direct summation to within a stated tolerance as a function of the opening angle. Run a galaxy merger with a disc plus a dark matter halo, show energy conservation over the run, and play it in an interactive 3D viewer. Go further (optional): profile and report where the time goes; optimise in stages (memory layout, OpenMP threads, SIMD and a GPU kernel) with a measured speedup and a verified identical result at each stage; and compare rotation curves with and without the halo against published observed curves.',
    deliverableType: '3D interactive merger viewer plus a verified C++ N-body code with a Barnes-Hut tree',
    deliverableWhy:
      'The claim is that the merger is real physics, not a pretty picture, and every link behind it is measured: the two-body orbit against your Python solver, leapfrog\'s energy against RK4\'s, the tree\'s forces against direct summation, and an energy drift of about 0.0065% over the merger itself. The 3D merger is what makes people look. Go further adds the HPC deliverable (a verified speedup table) and the science one (the rotation curve comparison).',
    dataSource:
      'Self-generated initial conditions (Plummer and exponential disc models). Published galaxy rotation curves for comparison.',
    milestones: [
      'Two spinning discs on screen in 3D, drifting through each other with no physics yet.',
      'Direct N-body with leapfrog in C++, verified on a two-body orbit against Stage 3.',
      'Energy conservation on a Plummer sphere: leapfrog wobbles, RK4 at the same cost drifts.',
      'A Barnes-Hut octree, with force error against opening angle measured.',
      'A galaxy merger with a halo, tidal tails and energy conservation reported.',
      'The merger playing in an interactive 3D viewer, and a short write-up with its limits.',
      'Go further: a profiling report, optimisation stages (layout, threads, SIMD, GPU) with measured speedups and identical results, and rotation curves compared with observations.',
    ],
    validation: [
      'The two-body orbit matches your Stage 3 solver within 1e-6 after one lap.',
      'Over 100 time units on 1,000 particles, leapfrog\'s energy error stays bounded (largest about 4e-6) while RK4 at the same cost drifts steadily one way.',
      'Barnes-Hut forces agree with direct summation to within 0.1% for an opening angle of 0.3, and the error grows as the angle grows (the trade-off is plotted, not assumed).',
      'Total energy drifts by less than 0.1% over the full merger run with the chosen step size (about 0.0065% for 6,000 particles over 2,000 steps).',
      'Go further: every optimisation stage produces particle positions identical to the reference within floating-point tolerance after 100 steps.',
    ],
    tools: ['C++', 'Python 3', 'NumPy', 'VisPy', 'Matplotlib', 'Go further: OpenMP, CUDA or OpenCL'],
    extensions: [
      'Go further (optional steps in the build guide): profile the tree code, speed up the force loop in four verified stages, and compare rotation curves with a real galaxy\'s.',
      'Run the merger with the tree forces instead of direct summation, and compare the energy drift.',
      'Add a tree-code timestep hierarchy (different steps for different particles).',
      'Compare a modified-gravity force law with the dark matter halo on the same rotation curve.',
      'Scale to multiple nodes with MPI.',
    ],
  },
  {
    id: 'n5p2',
    title: 'Crowd Crush: Get Them Out in Time',
    stage: 5,
    domain: 'Crowd Safety',
    difficulty: 'Advanced',
    time: '4 weeks',
    prereqs: ['n5p1'],
    concepts: {
      math: [
        'Many interacting agents, and the neighbour search that makes it possible',
        'Density as a field computed from discrete people, and why the averaging radius matters',
        'Optimisation over a layout: where the barriers go',
      ],
      physics: [
        'The social force model: a desired direction, repulsion from others, and contact force when that fails',
        'Why a crowd above about six people per square metre stops behaving like individuals and starts behaving like a fluid',
        'Pressure propagating through a packed crowd, which is what actually kills people',
      ],
      programming: [
        'Fifty thousand agents in C++, with a spatial grid and measured scaling',
        'Profiling and parallelism, reusing the lessons from the N-body code',
        'A 3D venue with the crowd coloured by local density',
      ],
    },
    context:
      'Crowd disasters are caused by density, not by the number of people and not by panic: the scientific literature is explicit that panic is a myth that distracts from the real cause. Up to about five people per square metre a crowd is cramped but manageable; between eight and ten, pressure can push people off their feet and the crowd collapses progressively. Local densities above six drastically reduce flow. Hillsborough, Love Parade in 2010, the 2015 Mina crush that killed more than 2,400, Astroworld in 2021 and Itaewon in 2022 were all this, and in several of them a barrier funnelled the crowd into an already packed space.',
    explain:
      'Fifty thousand people and eight exits. The match ends, everyone stands up at once, and for the next twenty minutes the only thing that decides whether anybody dies is the geometry you chose months ago. You build the crowd as individuals, each wanting to get out and pushing against whoever is in the way, and then watch where the density climbs: in front of a narrowing corridor, at a corner, behind a barrier somebody put there to keep people orderly. Then you move one barrier and run it again.',
    firstWin:
      'Early win: a 3D stand emptying into a concourse, with the crowd turning red where the density climbs past six people per square metre.',
    problem:
      'Implement the social force model in C++: each person has a desired velocity toward an exit, a repulsive force from neighbours and walls, and a contact force when they actually touch. Use a spatial grid for neighbours and verify it gives identical results to all-pairs for a small crowd. Validate against two known results: the fundamental diagram (walking speed falls as density rises, matching published curves), and specific flow through a doorway in persons per metre per second. Compute a local density field and flag regions above the danger thresholds. Then run the evacuation: 50,000 agents, eight exits, and report clearance time and peak local density. Compare layouts (barrier positions, exit widths, staggered release) on identical starting configurations, with confidence intervals. Profile, then parallelise, measuring the speedup and verifying results are unchanged.',
    deliverableType: '3D venue with the crowd coloured by density, plus a parallel C++ agent engine and a layout comparison',
    deliverableWhy:
      'The deliverable is a ranked set of layout changes with their effect on peak density, which is exactly what a venue safety review produces, and the validation against the fundamental diagram is what makes the densities believable.',
    dataSource:
      'Published fundamental diagrams and doorway flow rates for validation, cited. The venue geometry is yours; the density thresholds come from the crowd-safety literature.',
    milestones: [
      'The social force model in C++, with a grid neighbour search verified against all-pairs.',
      'Validation against the published fundamental diagram and doorway specific flow.',
      'A local density field, with the danger thresholds marked.',
      'A full evacuation of 50,000 agents, with clearance time and peak density.',
      'A layout comparison on identical starting configurations with confidence intervals.',
      'Profiling, then parallelism, with a measured speedup and identical results.',
    ],
    validation: [
      'The grid neighbour search gives identical forces to all-pairs for 2,000 agents, to within floating-point tolerance.',
      'Walking speed against density reproduces the published fundamental diagram within 15%, and doorway flow lands in the published range for specific flow.',
      'Every layout is evaluated on the same starting configurations and the same seeds, and no difference is reported as real unless the confidence intervals separate.',
    ],
    tools: ['C++', 'OpenMP', 'Python 3', 'PyVista or VisPy', 'pytest'],
    extensions: [
      'Add a wheelchair user and someone with a pram and see what the layout does to them.',
      'Add staggered release by section and compare it against widening an exit.',
      'Model the pressure field explicitly and report force per metre on the barriers.',
    ],
  },
  {
    id: 'n5p3',
    title: 'Teach a Creature to Walk',
    stage: 5,
    domain: 'Robotics and Learned Control',
    difficulty: 'Advanced',
    time: '1 week, about 10 h',
    prereqs: ['n0p1', 'n5p1'],
    concepts: {
      math: [
        'Backpropagation derived and implemented by hand, then checked against finite differences',
        'Evolution strategies: a population, a fitness, and search without gradients',
        'A median and a spread over seeds, because one run of a chaotic walker is luck',
        'Go further: generalisation: a controller tested on ground it never trained on',
      ],
      physics: [
        'Rigid bodies with joints: torque, angular momentum and the limits of a motor',
        'Contact and friction: a foot pushes on the ground only while the ground pushes back',
        'Balance: the centre of mass over the support polygon, and what happens when it leaves',
      ],
      programming: [
        'A neural network from scratch in NumPy, its gradients checked against finite differences',
        'A physics loop fast enough to run thousands of lifetimes',
        'A 3D creature you can watch, fall over, and watch again',
        'Go further: the same network in PyTorch with matching gradients, and a policy gradient',
      ],
    },
    context:
      'Every legged robot has to solve this, and until recently almost all of them solved it by hand, with gaits written by engineers. Learned locomotion is what changed that: policies trained in simulation and transferred to hardware now walk over terrain nobody scripted. The same models are used in biomechanics to test why a particular gait is efficient, and in prosthetics to work out what a replacement limb has to do.',
    explain:
      'A body with legs, joints that can push, and no idea what walking is. You try to make it walk by hand with sine waves, and the best you manage is under a metre. Then you let evolution try: the first generation walks backwards and falls over. One of them twitched forward before it fell, and you kept that one. Forty generations later something is striding, and it is not walking the way you would have told it to. Five seeds later you know it was not luck: a median of 11.5 metres in five seconds, and the best one strides 34.8 metres in ten seconds without falling. Go further, if you want more: train it a second way with gradients, and change the ground under it to find out whether it learned to walk or learned one surface.',
    firstWin:
      'Early win: a 3D creature standing for a moment and then collapsing, which is already more than it could do when you started.',
    problem:
      'Build a side-view creature with a torso, four two-segment legs, joint motors, gravity, and ground contact with friction, drawn in 3D. Validate the physics against exact cases: a single pendulum period, energy conservation with no motors or friction, and a block on a slope sliding only past the friction angle. Drive it by hand with sine waves and record a baseline. Write a controller as a small neural network from scratch, and verify its gradients against finite differences. Train it by evolution, counting every simulated step as the cost, over five seeds, and report the median and spread against the baseline. Check the gait survives a halved time step and watch the best one walk. Go further (optional): reproduce the gradients in PyTorch, train with a policy gradient and compare the two methods fairly, and test on slopes, steps and low friction that never appeared in training.',
    deliverableType: '3D creature you watch learn to walk, plus a from-scratch network and a five-seed result against a hand-tuned baseline',
    deliverableWhy:
      'The claim is that evolution finds a gait far better than you can tune by hand, and it is measured honestly: a median over five seeds, not the best run, checked against a halved time step. The from-scratch gradient check is what makes the network yours rather than a library call, and the 3D view is how you see what it actually learned.',
    dataSource:
      'Self-generated. Physics validated against exact mechanical results; no external data needed.',
    milestones: [
      'A creature standing in 3D, and the stepping validated against a pendulum period (1.41918 s against 1.41850 s) and energy conservation.',
      'Ground contact and friction, validated against the friction angle on a slope: 30.97 degrees against arctan 0.6 = 30.96.',
      'The creature driven by hand with sine waves, and an honest baseline: the median of five nudged runs, under a metre.',
      'A network from scratch with gradients checked against finite differences, and the V of error against step size.',
      'Evolution producing a gait, with the learning curve against simulated steps.',
      'Five seeds and a short write-up, ending on the walk: a median of 11.50 m against the 0.887 m baseline, every gait surviving a halved step, and the best walker striding 34.78 m in 10 s.',
    ],
    validation: [
      'A single pendulum with motors off matches the small-angle period 2 pi sqrt(L/g) to within 1%.',
      'With no motors and no friction, total energy drifts by under 0.1% over 10,000 steps.',
      'A block on a slope stays put below the friction angle and slides above it, matching arctan(mu) to within 1 degree.',
      'Hand-computed gradients match finite differences to 1e-6 in every layer.',
      'Go further: forward and backward passes agree with PyTorch to 1e-6, in float64.',
    ],
    tools: ['Python 3', 'NumPy', 'PyVista', 'Matplotlib', 'pytest'],
    extensions: [
      'Go further (optional steps in the build guide): the same network in PyTorch, a policy gradient compared fairly with evolution over five seeds, and slopes, steps and low friction it never trained on, with randomised training.',
      'A fitness study: at least three rewards, including one that learns to fall forward and call it walking.',
      'Add a second creature and evolve them to race.',
      'Damage a leg mid-run and see whether the policy adapts or collapses.',
      'Transfer the learned gait to a different body and measure how much carries over.',
    ],
  },

  {
    id: 'n5p4',
    title: 'Hunt the Blight from the Air',
    stage: 5,
    domain: 'Agricultural AI',
    difficulty: 'Intermediate',
    time: '3-4 weeks',
    prereqs: ['n5p3'],
    concepts: {
      math: [
        'Convolution as an operation, and what a learned filter actually is',
        'Cross-entropy, class imbalance, and why accuracy is a misleading number',
        'Calibration: a model that says 90% should be right 90% of the time',
        'Search under a budget: the drone can only fly so far before it lands',
      ],
      physics: [
        'Image formation: light, colour, and why the same leaf looks different at noon and at five',
        'Camera footprint against altitude, and the resolution you lose by flying higher',
        'Flight energy: every metre flown is battery you cannot spend later',
      ],
      programming: [
        'A convolution written by hand, then the library version, verified to match',
        'Splitting data by field rather than by photo, and the leakage that follows if you do not',
        'Grad-CAM heat maps, and auditing where the model actually looks',
      ],
    },
    context:
      'Cassava feeds hundreds of millions of people, and cassava mosaic and brown streak disease cause large losses across Africa. Makerere University in Uganda published a large labelled dataset of smallholder cassava leaf photos precisely so that models like this could be built. Diagnosis in the field, from the air, under a flight-time budget, is how it would actually be used, and it is a different problem from classifying a photo somebody already chose to take.',
    explain:
      'A drone flies a field at twenty metres, looking down, and its camera sees what the camera sees: motion blur, hard shadows, half a leaf behind another leaf. A network reads those frames and decides which plants are sick, and then the drone has to decide where to go next, because the battery gives you twelve minutes and the field is four hectares. Then you check the part everybody skips: when the model says a plant is diseased, is it looking at the lesion or at the soil behind it?',
    firstWin:
      'Early win: a 3D field from the drone camera view, with your first predictions drawn over the plants and a heat map showing where the model looked.',
    problem:
      'Implement 2D convolution and pooling by hand and verify against PyTorch to 1e-6. Train a small CNN on the public cassava dataset with augmentation, splitting by field or session and asserting programmatically that no field appears in both training and test. Report per-class precision and recall, a confusion matrix, and a calibration curve, alongside a majority-class baseline and a transfer-learning baseline. Produce Grad-CAM maps and audit fifty of them by eye, reporting how often the model looked at the lesion. Then put it on a drone: render the field from a camera at altitude, apply blur and lighting variation, and have the model classify its own view. Add a flight-energy budget and compare search strategies (lawnmower, follow-the-detections) on fraction of diseased plants found per unit battery.',
    deliverableType: '3D field flown from the camera view, with live classification and an audited heat map',
    deliverableWhy:
      'The audited Grad-CAM sample plus the field-wise split is what makes the classifier credible, and the flight-budget comparison is what makes it a system rather than a benchmark score.',
    dataSource:
      'The public cassava leaf disease dataset from Makerere University, with its licence and citation recorded. The aerial view is rendered, and the report says so plainly.',
    milestones: [
      'Hand-written convolution and pooling matching PyTorch exactly.',
      'A CNN trained on a field-wise split, with a programmatic leakage check.',
      'Per-class metrics, a confusion matrix and a calibration curve, against two baselines.',
      'Grad-CAM maps and a fifty-image audit of where the model looks.',
      'The drone view: blur, lighting and partial leaves, with accuracy reported against the clean dataset.',
      'Search strategies compared under a flight-energy budget.',
    ],
    validation: [
      'Hand-written convolution matches torch.nn.functional.conv2d to within 1e-6.',
      'No field or capture session appears in both training and test, enforced by a test.',
      'Reported metrics include per-class recall and a majority-class baseline, and the drone-view accuracy is reported separately from the clean-dataset accuracy.',
    ],
    tools: ['Python 3', 'NumPy', 'PyTorch', 'OpenCV', 'Ursina or PyVista', 'pytest'],
    extensions: [
      'Shrink the model to run on the drone itself and measure the accuracy you lose.',
      'Add a severity score rather than a class, and check it against the dataset labels.',
      'Let the drone choose its altitude: lower sees better, higher covers more.',
    ],
  },

  {
    id: 'n5p5',
    title: 'AI Pilot: Landing the Booster',
    stage: 5,
    domain: 'Control and Reinforcement Learning',
    difficulty: 'Advanced',
    time: '4 weeks',
    prereqs: ['n3p1', 'n5p3'],
    concepts: {
      math: [
        'Optimal control and the suicide-burn calculation',
        'Markov decision processes, value and policy',
        'Policy gradients, and why the reward shape decides the behaviour',
        'Transfer functions, closed-loop poles, and the Routh stability limit',
        'Gain and phase margin: how far from unstable a working controller actually is',
        'LQR: gains from the Riccati equation, and the cost of control as a dial',
      ],
      physics: [
        '2D rocket dynamics with variable mass and gimballed thrust',
        'Stopping distance: v^2 / (2a), and the burn height it implies',
        'PD control, and why a controller with no damping oscillates',
      ],
      programming: [
        'Building a Gymnasium environment with an honest reward',
        'Training, evaluating and seeding reinforcement learning runs properly',
        'A 3D landing viewer with thrust vector and fuel gauge',
        'Building the same control loop twice, in Python and in Simulink, and reconciling them',
      ],
    },
    context:
      'Reusable boosters changed launch economics, and the landing is a real-time optimal control problem solved onboard. The academic version (convex guidance, then learned policies) is active research, and the lesson about reward design is the central practical lesson of applied reinforcement learning.',
    explain:
      'A booster falls, and it must arrive at the pad with almost no speed left, having spent as little fuel as possible. You compute the classical answer first, the burn height from the stopping distance, and you build a PD controller that does the job, because you need a baseline that is not a neural network. Then you let an agent learn it, and you find out the hard way that the reward you wrote is not the reward you meant: it will hover forever, or crash softly, or spend all its fuel, until the reward says what you actually want.',
    firstWin:
      'Early win: your hand-computed burn height landing the rocket in 3D with fuel to spare, before any AI is involved.',
    problem:
      'Build a 2D (then 3D) rocket landing simulator with variable mass, gimballed thrust and a fuel limit. Validate against hand calculations: the suicide-burn height for a given drop, and the analytic touchdown speed for a constant-thrust burn. Implement a PD controller baseline and tune it, reporting landing success rate and fuel used. Then wrap the simulator as a Gymnasium environment and train a policy with PPO. Compare against the PD baseline on identical seeded scenarios: success rate, fuel, and touchdown speed. Run a reward-design study: at least three reward functions, with the resulting behaviours described honestly (including the degenerate ones). Test on wind and mass variation never seen in training. Finish with a 3D landing viewer.',
    deliverableType: '3D landing viewer plus a validated simulator, a PD baseline and a trained policy',
    deliverableWhy:
      'Beating a tuned classical controller on unseen conditions is the only claim worth making, and the reward-design study is the part that shows you understand what you built.',
    dataSource:
      'Self-generated, with physics checked against hand calculations and published thrust-to-weight figures.',
    milestones: [
      'A rocket simulator with variable mass, validated against hand calculations.',
      'The suicide-burn height computed correctly for the given drop height (not the textbook value for a different speed).',
      'A tuned PD controller baseline with a measured success rate.',
      'The Routh stability limit derived on paper and confirmed by the closed-loop poles.',
      'Gain and phase margin reported at the design gain.',
      'LQR gains from the Riccati equation, compared with the hand-tuned PD on fuel and touchdown speed.',
      'The same loop rebuilt in Simulink and reconciled with the Python model.',
      'A Gymnasium environment with a documented reward.',
      'PPO training, compared against PD on identical seeds.',
      'A reward-design study and an unseen-conditions test, plus the 3D viewer.',
    ],
    validation: [
      'With constant thrust and no gimbal, the simulated touchdown speed matches the analytic result to within 1e-6.',
      'The burn height derived for a 1,000 m drop at thrust-to-weight 3 is computed from the correct condition (fall speed equals stopping speed), not copied from a 140 m/s case, and is verified by simulation.',
      'The trained policy and the PD baseline are compared on the same 200 seeded scenarios, including wind and mass variations absent from training.',
      'On the textbook polynomial s^3 + 3s^2 + 2s + K the computed limit is K = 6 with poles at -3 and +/- j*1.4142, the gain margin at K = 2 is 9.54 dB and the phase margin 32.61 degrees at 0.7494 rad/s.',
      'The Simulink and Python step responses agree to 1e-3 on the same input.',
    ],
    tools: ['Python 3', 'NumPy', 'SciPy', 'Gymnasium', 'Stable-Baselines3', 'MATLAB and Simulink', 'Ursina', 'pytest'],
    extensions: [
      'Add a convex guidance solver and compare all three controllers.',
      'Add sensor noise and delay, and see which controller degrades more gracefully.',
      'Land on a moving barge.',
    ],
  },
  {
    id: 'n5p6',
    title: 'Flood Rescue Drones',
    stage: 5,
    domain: 'Disaster Response',
    difficulty: 'Advanced',
    time: '4 weeks',
    prereqs: ['n4p1', 'n5p5'],
    concepts: {
      math: [
        'Search theory: probability of detection and optimal effort allocation',
        'Neuroevolution: evolving a controller without gradients',
        'Multi-agent credit assignment: who deserves the reward',
      ],
      physics: [
        'Shallow-water flooding over real terrain',
        'Sensor footprint and detection probability against altitude',
        'Energy limits: battery against search area',
      ],
      programming: [
        'Coupling two simulations (water and agents) with consistent time steps',
        'Evolving a population of neural controllers, with held-out evaluation',
        'A 3D flood scene with drones, water level and found survivors',
      ],
    },
    context:
      'Floods are the most frequent natural disaster worldwide, and search time decides survival. Drone search is used in real operations, and the allocation of limited search effort over a changing flood is a genuinely hard decision problem that classical search theory addresses only partially.',
    explain:
      'Water is rising over a real landscape and people are stranded on high ground that is shrinking. You have a few drones with limited battery and a camera that sees better low and covers more high. You evolve a team of controllers that decides where to look, and the water keeps moving while they do it, which is what makes it hard. The honest test is a flood and a survivor distribution the team never trained on.',
    firstWin:
      'Early win: your 3D flood rising over terrain, with islands of dry land appearing where people would actually be.',
    problem:
      'Couple your Stage 4 shallow-water solver (or a simplified version) to a multi-agent drone simulation. Model detection probability as a function of altitude and water state. Implement a classical baseline: greedy highest-probability search and a lawnmower sweep. Then evolve neural controllers for a drone team by neuroevolution, with fitness based on survivors found within a time limit, evaluated on multiple flood scenarios per generation. Select the champion on held-out scenarios, then test on a terrain and survivor distribution never seen. Report survivors found against time for every method with confidence intervals, and analyse what the evolved team does differently. Finish with a 3D flood and search viewer.',
    deliverableType: '3D flood search viewer plus an evolved multi-agent controller and baselines',
    deliverableWhy:
      'Survivors-found-against-time curves against classical baselines, on unseen terrain, is the result; the 3D view is how you see the team\'s strategy.',
    dataSource:
      'Real elevation data for the terrain. Flooding from your own solver; survivor locations generated from terrain-based rules, with the generator held out from training.',
    milestones: [
      'A flood simulation over real terrain, with dry-land islands identified over time.',
      'A detection model with a tested altitude trade-off.',
      'Classical baselines: greedy and sweep, scored.',
      'Neuroevolution of a drone team, with multi-scenario fitness.',
      'Champion selection on held-out scenarios and a test on unseen terrain.',
      '3D viewer and the survivors-against-time comparison.',
    ],
    validation: [
      'With detection probability 1 and unlimited battery, every method finds all survivors, which confirms the scoring harness is not the bottleneck.',
      'The evolved champion is selected on scenarios excluded from fitness evaluation, and the final number is from terrain never used in training or selection.',
      'All methods are compared on identical seeds, with confidence intervals reported.',
    ],
    tools: ['Python 3', 'NumPy', 'PyVista or Ursina', 'pytest'],
    extensions: [
      'Add communication limits between drones.',
      'Add a ground rescue team with travel time over flooded roads.',
      'Compare neuroevolution with multi-agent reinforcement learning.',
    ],
  },
  {
    id: 'n5p7',
    title: 'Herds and Grassland',
    stage: 5,
    domain: 'Rangeland Ecology',
    difficulty: 'Advanced',
    time: '4 weeks',
    prereqs: ['n5p3'],
    concepts: {
      math: [
        'Growth with a limit, and a resource that several users draw from at once',
        'Time series: rainfall, the lag before grass responds, and forecasting the next season',
        'Evolution with a shared resource, and why the best individual strategy ruins everyone',
        'Skill against a persistence baseline, with confidence intervals',
      ],
      physics: [
        'Rain to soil moisture to growth, with a lag of weeks',
        'Grazing pressure: grass regrows from what is left, so cutting too low costs you next season',
        'Why a dry year after an overgrazed year is the one that breaks a rangeland',
      ],
      programming: [
        'Agents on a landscape with a resource field underneath them',
        'Real rainfall series, with gaps and seasons handled honestly',
        'A 3D landscape that greens and browns as the seasons run',
      ],
    },
    context:
      'Rangelands support hundreds of millions of pastoralists, and overgrazing followed by drought is how they collapse: grass that was cut too low in a good year cannot respond when the rain fails. Where to move a herd and when is a decision taken every week across the Sahel and East Africa, and it is the textbook common-resource problem, where what is best for one herder is ruinous if everyone does it.',
    explain:
      'Grass grows when it rains, a few weeks later, and your cattle eat it. Graze lightly and it comes back; graze it to the ground and next season there is nothing to come back from. You move the herd across a landscape, watching the grass behind you recover or not, and then a dry year arrives. Then the part that makes it hard: there are four other herders, each doing the sensible thing for their own cattle, and the sensible thing for all of them together is something none of them will choose.',
    firstWin:
      'Early win: a 3D landscape greening after rain and browning behind your herd, with the grass level under them falling as they eat.',
    problem:
      'Build grass as a resource field with logistic regrowth driven by soil moisture, which follows real rainfall with a lag you fit. Validate the growth model against the analytic logistic solution and check the lag against the rainfall series by cross-correlation. Add a herd that moves and eats, with regrowth depending on how much leaf is left. Then forecast: predict next season grass from rainfall and an ENSO index at one, two and three months, with strictly temporal splits and a programmatic leakage check, scored against a persistence baseline with confidence intervals. Finally, evolve herding strategies for several herders sharing the land, and report what happens to the land and to each herd under selfish and cooperative strategies.',
    deliverableType: '3D rangeland that greens and browns through the seasons, plus a forecast scored against persistence',
    deliverableWhy:
      'The forecast skill against persistence on years the model never saw is the scientific result, and the common-resource outcome is the one a policy maker would read.',
    dataSource:
      'Real rainfall from CHIRPS or NASA POWER, and a published ENSO index. Grass and grazing parameters from published rangeland studies, cited.',
    milestones: [
      'Logistic regrowth validated against the analytic solution.',
      'Soil moisture driven by real rainfall, with the growth lag fitted and reported.',
      'A herd that moves and grazes, with regrowth depending on residual leaf.',
      'Strictly temporal splits with a leakage check, and forecasts at one, two and three months.',
      'Skill against persistence with confidence intervals.',
      'Several herders evolving strategies on shared land, under selfish and cooperative rules.',
    ],
    validation: [
      'With grazing off, grass follows the analytic logistic curve to within 1e-6.',
      'The fitted rainfall-to-growth lag is reported with its uncertainty, and cross-correlation confirms it independently.',
      'Normalisation statistics come from training years only, enforced by a test, and the persistence baseline is reported next to every forecast.',
    ],
    tools: ['Python 3', 'NumPy', 'xarray', 'PyTorch', 'PyVista', 'pytest'],
    extensions: [
      'Add a market: cattle can be sold before a drought if you believe the forecast.',
      'Add fences and see whether private land does better or worse than common land.',
      'Couple the grass to a real satellite greenness series and compare.',
    ],
  },

  /* ============================================================ STAGE 6 - Research Preparation */
  {
    id: 'n6p1',
    title: 'Reproduce a Published Result',
    stage: 6,
    domain: 'Research Practice',
    difficulty: 'Advanced',
    time: '3-4 weeks',
    prereqs: ['n5p3'],
    concepts: {
      math: ['Reading methods sections precisely enough to implement them', 'Identifying the figure that is the paper\'s actual claim', 'Quantifying agreement rather than eyeballing it'],
      physics: ['Whatever the chosen paper needs, read from the paper rather than from memory'],
      programming: ['Reproducible environments, pinned versions and seeds', 'Writing code from a methods description, not from an existing repository', 'Publishing a reproduction report with the gaps named'],
    },
    context:
      'Reproducibility is the currency of computational science: a result nobody can rerun is a claim, not a finding. Journals increasingly require code and data, and funders require reproducibility statements. Reproducing someone else\'s figure, including the parts their methods section left out, is the single best preparation for doing your own research.',
    explain:
      'Pick a paper connected to one of your projects and reproduce one figure from it, working from the methods section, not from their code. You will find the gaps: a parameter never stated, a boundary condition implied, an initial condition that matters. You document every gap and what you assumed, and you report how close you got, numerically. This is what referees do, and it is what makes a master\'s application credible.',
    firstWin:
      'Early win: your version of the paper\'s figure next to theirs, with the differences visible and explained.',
    problem:
      'Choose a published computational paper related to one of your projects. Implement the method from the paper\'s description alone. Reproduce one key figure and compare quantitatively (not visually) against the published values, digitising the figure if necessary. Document every ambiguity in the methods and the assumption you made for each. Report where you agree, where you do not, and your best explanation for the differences. Pin your environment, fix your seeds, and publish the reproduction so someone else can rerun it.',
    deliverableType: 'A reproduction report with code, data and a quantitative comparison',
    deliverableWhy:
      'A reproduction with named gaps is a real contribution, and it is a stronger portfolio item than another simulation, because it shows judgement rather than just coding.',
    dataSource: 'The chosen paper and its data if available; digitised figure values if not.',
    milestones: [
      'Paper chosen, with the target figure and the claim it supports identified.',
      'The method implemented from the text alone, with every ambiguity logged.',
      'A quantitative comparison with the published values.',
      'An explanation of the differences, tested where possible.',
      'A pinned, seeded, rerunnable environment.',
      'A published reproduction report.',
    ],
    validation: [
      'The comparison is numerical, with a stated metric and tolerance, rather than a visual impression.',
      'Every assumption not stated in the paper is listed, and the sensitivity of the result to the most important ones is tested.',
      'A second person (or a fresh container) can rerun the reproduction from the repository alone.',
    ],
    tools: ['Whatever the paper requires', 'Docker or a pinned environment', 'Git'],
    extensions: [
      'Extend the paper\'s result to a case they did not try.',
      'Contact the authors about a genuine ambiguity.',
      'Submit the reproduction to a reproducibility venue (ReScience and similar).',
    ],
  },
  {
    id: 'n6p2',
    title: 'Uncertainty and Sensitivity of Your Own Model',
    stage: 6,
    domain: 'Research Practice',
    difficulty: 'Advanced',
    time: '3 weeks',
    prereqs: ['n6p1'],
    concepts: {
      math: ['Monte Carlo and Latin hypercube sampling of parameter space', 'Variance-based sensitivity (Sobol indices) and what first-order and total effects mean', 'Confidence and credible intervals on a model output'],
      physics: ['Which parameters a physical model is genuinely sensitive to, and why'],
      programming: ['Running hundreds to thousands of model evaluations efficiently', 'Storing and analysing ensemble output', 'Plots that show uncertainty rather than hiding it'],
    },
    context:
      'A model result without an uncertainty estimate cannot be used for a decision, and sensitivity analysis is how a modeller finds out which measurements would be worth making. Every serious computational paper now carries this analysis, and reviewers ask for it when it is missing.',
    explain:
      'Take one of your own models and stop asking what it predicts. Ask instead how much that prediction would change if every input were as uncertain as it really is. You sample the parameters, run the model hundreds of times, and get a distribution instead of a number. Then you ask which input is responsible for the spread, because that tells you what to measure next, and that is a research finding in itself.',
    firstWin:
      'Early win: your model\'s single prediction replaced by a shaded uncertainty band that is honest about what you do not know.',
    problem:
      'Pick one of your own models (cholera, tsunami, superbug or drought are good candidates). Define a defensible uncertainty range for every parameter, citing sources. Run a Monte Carlo or Latin hypercube ensemble and report the output distribution with intervals. Compute variance-based sensitivity indices (first-order and total) and rank the parameters, being explicit that the ranking depends on the ranges chosen. Identify which parameter, if measured better, would most reduce output uncertainty. If the model is expensive, use your Stage 5 surrogate and report the extra error that introduces. Publish the analysis with all ranges and seeds.',
    deliverableType: 'An uncertainty and sensitivity report with ensemble code and figures',
    deliverableWhy:
      'This is the section of a paper that reviewers trust a modeller by, and it converts one of your existing projects into a research-grade result.',
    dataSource: 'Your own model, with parameter ranges from published literature, each one cited.',
    milestones: [
      'Parameter ranges defined and cited for every input.',
      'A sampling design (Monte Carlo and Latin hypercube) with convergence checked.',
      'Output distributions with intervals.',
      'Sobol first-order and total indices, with the range-dependence stated.',
      'A measurement recommendation: which parameter to pin down first.',
      'A published, seeded analysis.',
    ],
    validation: [
      'Sensitivity indices are shown to be converged: they change by less than a stated tolerance when the sample size is doubled.',
      'First-order indices sum to no more than one, and the gap to the total indices is interpreted as interaction, not ignored.',
      'The reported ranking is accompanied by the parameter ranges used, so another modeller can see why it came out that way.',
    ],
    tools: ['Python 3', 'SALib', 'NumPy', 'Matplotlib', 'pytest'],
    extensions: [
      'Calibrate the model with Bayesian inference and compare the posterior with your assumed ranges.',
      'Use the surrogate to run a much larger ensemble and check the extra error.',
      'Do a value-of-information calculation for the measurement you recommend.',
    ],
  },
  {
    id: 'n6p3',
    title: 'Research Proposal and Pilot Study',
    stage: 6,
    domain: 'Research Practice',
    difficulty: 'Advanced',
    time: '3-4 weeks',
    prereqs: ['n6p2'],
    concepts: {
      math: ['Framing a question that a computation can actually answer', 'Designing an experiment with a null result that would be informative'],
      physics: ['The science of your chosen area, read from the literature'],
      programming: ['A pilot implementation that tests feasibility before you commit months', 'Version control, data management and a project plan'],
    },
    context:
      'Master\'s and doctoral applications are judged on whether you can pose a question, not only answer one. A proposal with a working pilot behind it is far stronger than a proposal alone, and the pilot is what tells you whether the question is tractable.',
    explain:
      'Write the proposal you would send with a master\'s application: a question nobody has answered, why it matters, what you would compute, what result would count as an answer, and what would count as a failure. Then build the smallest version that tests whether it is feasible. The pilot usually changes the proposal, which is the point.',
    firstWin:
      'Early win: a one-page proposal and a figure from your pilot that shows the question is answerable.',
    problem:
      'Write a research proposal: background with a real literature review, a specific question, a method, a work plan with milestones, and the criteria that would make the result publishable or the question answered negatively. Then implement a pilot: the smallest computation that tests feasibility, with a result and an honest assessment of what it showed. Revise the proposal in light of the pilot, and state what you learned. Include a data management and reproducibility plan.',
    deliverableType: 'A research proposal plus a pilot study with code and results',
    deliverableWhy:
      'This is the document that supports a master\'s application, and the pilot is the evidence that the proposal is not just ambition.',
    dataSource: 'The literature for your chosen question, plus whatever the pilot needs.',
    milestones: [
      'A literature review that establishes what is already known.',
      'A specific, answerable question with success and failure criteria.',
      'A method and a work plan with milestones.',
      'A pilot implementation and its result.',
      'A revised proposal, with what the pilot changed stated explicitly.',
      'A data management and reproducibility plan.',
    ],
    validation: [
      'The question is specific enough that someone else could tell whether it had been answered.',
      'The pilot produces a result, including a negative one, and the proposal is revised in response rather than left unchanged.',
      'Every claim about what is already known is supported by a citation.',
    ],
    tools: ['Zotero or similar', 'LaTeX or Markdown', 'Git', 'whatever the pilot needs'],
    extensions: [
      'Send the proposal to a researcher in the field for comment.',
      'Turn the pilot into a workshop paper or a preprint.',
      'Apply for compute time on a national or regional HPC facility.',
    ],
  },
];
