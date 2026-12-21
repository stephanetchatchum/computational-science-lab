/**
 * Build guides for the new Stage 4 (PDEs and Complex Systems).
 * VERIFIED numbers were computed while writing this guide.
 */
import type { Guide, GuideStep } from '../legacy/curriculum.js';

const S = (
  t: string,
  why: string,
  d: string[],
  run: string | null,
  see: string | null,
  hint: string | null,
  code: string | null = null,
): GuideStep => ({ t, why, do: d, run, see, hint, code });

/* ====================================================== n4p1 Beat the Wave */
const TSU_T1 = `using Test
include("../src/shallow.jl")

@testset "a lake at rest stays at rest" begin
    h = fill(100.0, 64, 64); hu = zeros(64, 64); hv = zeros(64, 64)
    for _ in 1:10_000
        h, hu, hv = step_sw(h, hu, hv, dx=1000.0, dt=1.0)
    end
    @test maximum(abs.(h .- 100.0)) < 1e-13
    @test maximum(abs.(hu)) < 1e-13
end

@testset "long wave speed matches sqrt(g h)" begin
    # depth 4000 m: 198.09 m/s (VERIFIED)
    @test isapprox(wave_speed(4000.0), 198.09, atol = 0.02)
end

@testset "CFL limit" begin
    # dx = 1000 m, depth 4000 m: dt limit 5.048 s (VERIFIED)
    @test isapprox(cfl_dt(1000.0, 4000.0), 5.048, atol = 0.01)
end

@testset "Ritter dam break" begin
    # h0 = 10 m on a dry bed: h at the dam is 4/9 h0 = 4.4444 m,
    # water speed there 6.6030 m/s, front speed 19.8091 m/s (VERIFIED)
    h, u, front = dam_break_analytic(10.0)
    @test isapprox(h, 4.4444, atol = 1e-3)
    @test isapprox(u, 6.6030, atol = 1e-3)
    @test isapprox(front, 19.8091, atol = 1e-3)
end
`;

export const TSUNAMI_GUIDE: Guide = {
  slug: 'beat-the-wave',
  pip: ['numpy', 'pyvista', 'pytest'],
  files: [
    ['src/shallow.jl', 'the shallow-water solver in Julia'],
    ['src/bathymetry.jl', 'loading real sea-floor depth data'],
    ['src/arrival.jl', 'arrival times at coastal points'],
    ['test/test_shallow.jl', 'the Julia checks'],
    ['py/view.py', 'the 3D animated ocean surface (PyVista)'],
    ['py/compare.py', 'arrival times against published observations'],
    ['data/', 'bathymetry tile'],
    ['figures/', 'arrival-time map and validation plots'],
  ],
  words: [
    ['Shallow-water equations', 'the equations for a fluid layer much wider than it is deep; right for tsunamis'],
    ['CFL condition', 'information must not cross more than one cell per step, or the scheme explodes'],
    ['Shoaling', 'a wave slowing and growing taller as the water gets shallower'],
    ['Finite volume', 'tracking the amount in each cell and the fluxes between cells, so mass is conserved exactly'],
    ['Run-up', 'how far up the land the water reaches'],
  ],
  steps: [
    S(
      'Put the ocean on screen',
      'Draw the basin and the coasts before any equations. You need to see the distances the wave has to cover and the towns waiting at the end of them.',
      [
        'Make the files above, then open **py/view.py**.',
        'Load bathymetry, or generate a basin with a shelf, and draw the sea floor in 3D with PyVista.',
        'Mark four or five coastal towns on it, and put a marker where the quake will be.',
        'Run the viewer and orbit it until you can see the whole basin.',
      ],
      'python py/view.py',
      'A 3D ocean basin you can orbit, with the sea floor shaded by depth and the towns marked. Nothing is moving yet.',
      'Exaggerate the vertical scale and label the factor on screen. At true scale the entire ocean looks like a flat sheet of paper.',
    ),
    S(
      'Set up Julia and write the checks',
      'Julia is new to you, so start with a test file rather than a solver. It teaches the syntax on something small.',
      [
        'Install Julia and add the packages you need. Create **src/shallow.jl** and **test/test_shallow.jl**.',
        'Paste the test code below. Run it. It fails because the functions do not exist.',
        'Note the differences from Python: 1-based indexing, {{end}} instead of indentation, and broadcasting with a dot ({{h .- 100.0}}).',
      ],
      'julia test/test_shallow.jl',
      'One red error: UndefVarError for step_sw in the first test set. Julia stops there, so the other test sets do not run yet. That is the right starting point.',
      'VERIFIED numbers in the tests: wave speed 198.09 m/s at 4000 m depth, CFL limit 5.048 s at dx = 1000 m, and the Ritter dam break values 4.4444 m, 6.6030 m/s and 19.8091 m/s for h0 = 10 m.',
      TSU_T1,
    ),
    S(
      'Write the still-lake case first',
      'A flat lake must not move at all. This is the single most valuable test in PDE work, because almost every sign error breaks it.',
      [
        'Write {{step_sw(h, hu, hv; dx, dt)}}: a finite volume step for the shallow-water equations with flat bathymetry.',
        'Track h (depth), hu and hv (momentum per unit area).',
        'Run only the still-lake test and do not move on until it passes to 1e-13 after 10,000 steps.',
      ],
      'julia test/test_shallow.jl',
      'The still-lake test passing to 1e-13.',
      'If the lake drifts, your flux is not antisymmetric between neighbours. What leaves one cell must be exactly what enters the next.',
    ),
    S(
      'Validate against the dam break',
      'The one case with an exact answer. If your solver gets Ritter right, the physics is in there.',
      [
        'Write {{wave_speed(depth)}}, {{cfl_dt(dx, depth)}} and {{dam_break_analytic(h0)}}.',
        'Run a 1D dam break on a dry bed and compare the depth and velocity at the dam position with the analytic values.',
        'Require agreement within 2% (you will need about 1,600 cells across a 1 km channel), and plot your profile against the exact one.',
      ],
      'julia test/test_shallow.jl',
      'Five test sets passing (the fifth is your 2% dam-break check), and a profile that follows the analytic solution.',
      'The dry-bed front is where most schemes misbehave. If your front speed is too slow, your scheme is adding numerical dissipation; say so rather than tuning it away.',
    ),
    S(
      'Demonstrate the CFL limit',
      'A lesson worth learning once by watching it happen.',
      [
        'Run the same wave with dt at 0.9 and at 1.1 times the CFL limit.',
        'Record the maximum depth each step and plot both.',
        'Put both curves in your README: one stays bounded, the other runs away: at 1.1 × the limit it passes a million metres in under a hundred steps.',
      ],
      'julia src/shallow.jl',
      'One bounded run and one that diverges, with the limit at the value your test verified.',
      'The divergence is exponential, not gradual. That is why a stability condition is a hard limit and not a guideline.',
    ),
    S(
      'Load real bathymetry and go 2D',
      'Real sea floor, real coastlines, and the first result you could compare with the world.',
      [
        'Open **src/bathymetry.jl**. Load a GEBCO tile, or generate a basin with a shelf if you are offline.',
        'Extend the solver to 2D with land-sea boundaries: zero flux into land cells.',
        'Check mass conservation: with reflecting boundaries, total water volume must be constant to 1e-10.',
      ],
      'julia src/shallow.jl',
      'A 2D wave propagating over real depth data, with volume conserved to 1e-10.',
      'Reflecting boundaries first, absorbing later. If volume is not conserved with reflecting walls, the bug is in your boundary handling.',
    ),
    S(
      'Compute arrival times and compare with observations',
      'This is the operational product, and it is checkable against the record.',
      [
        'Open **src/arrival.jl**. Place a seafloor displacement as the initial condition at a historical epicentre.',
        'Record the first arrival above a threshold at several coastal points.',
        'Open **py/compare.py** and compare with published arrival times for that event, reporting the difference in minutes.',
      ],
      'python py/compare.py',
      'VERIFIED anchor: at 4000 m depth the wave travels 713 km/h, so 1700 km takes about 2.4 hours. Published arrivals from Sumatra to Sri Lanka in 2004 were around 2 hours, so your numbers should be in that range.',
      'If your arrivals are hours out, check your depth units and whether your grid spacing is in metres or degrees.',
    ),
    S(
      'Add shoaling and report run-up',
      'The part people care about: not when it arrives, but how big it is when it does. You already have a solver with a sloping floor from step 6 and the coast heights from step 7; this Go further step measures how the wave grows as it climbs.',
      [
        'Run the wave onto a sloping shelf and record the maximum amplitude against depth.',
        'Compare with Green\'s law, which says amplitude grows roughly as depth to the power -1/4.',
        'Report your measured exponent and how close it is. Use a fine grid (dx of 500 m or less): a coarse first-order grid flattens the wave and gives a smaller exponent.',
      ],
      'julia src/shallow.jl',
      'An amplitude growth close to the depth to the power -1/4, with your measured exponent reported.',
      'Green\'s law assumes a gentle slope and no breaking. Where your slope is steep, expect a discrepancy, and say which case you measured.',
    ),
    S(
      'Build the 3D animated ocean',
      'The sea surface is nearly flat, so the honest way to show it is a stated vertical exaggeration.',
      [
        'Open **py/view.py**. Load your solver output and render the surface with PyVista as a warped 3D mesh.',
        'State the vertical exaggeration factor on screen.',
        'Animate the propagation with a clock, and show the arrival-time map as a second view.',
        'Write a short README: the arrival-time table first, then the still lake, Ritter and volume checks in one line each, and the pictures.',
      ],
      'python py/view.py',
      'A 3D ocean with the wave crossing it, an arrival-time map, and a short README whose headline is arrival times: Harbour\'s first arrival at 100.7 min, its peak at 115.5 min against an estimate of 115.1 min.',
      'A real tsunami in deep water is under a metre tall across thousands of kilometres. Without the exaggeration label your animation is misleading.',
    ),
    S(
      'Write it up',
      'The arrival-time comparison is the deliverable. You already have a short README from step 8; this Go further step turns it into a full report.',
      [
        'Rerun the arrivals on a coarser and a finer grid, so every arrival time has its grid next to it.',
        'README: a section each for the still-lake result, the Ritter validation, the CFL demonstration and mass conservation, and the measured shoaling exponent if you did Go further: shoaling.',
        '**Limits**: shallow-water approximation, no wetting and drying, no dispersion, a simplified source, and coarse bathymetry.',
        'Move each validation plot into its own section.',
      ],
      null,
      'A full report: the arrival-time table with its grid study, a section per check, and a Limits section.',
      'Note your grid resolution next to your arrival times. A coarse grid smooths the sea floor and shifts arrivals systematically.',
    ),
  ],
  done: [
    'A flat lake stays flat to 1e-13 after 10,000 steps.',
    'The dam break matches the Ritter solution within 2%.',
    'The CFL limit is demonstrated: stable below, divergent above.',
    'Water volume is conserved to 1e-10 with reflecting boundaries.',
    'Arrival times at four towns are compared in minutes with an independent estimate (or with published observations, for a real event).',
    'The 3D animated ocean and the arrival-time map are on screen, and a short README leads with the arrival table.',
  ],
  stuck: [
    ['The lake drifts', 'Your flux is not conservative. What leaves a cell must exactly enter its neighbour.'],
    ['Everything becomes NaN after a few steps', 'Almost certainly the CFL condition. Compute dt from the maximum |u| + √(g h) every step. In 2D, with x and y fluxes added in one step, use a factor of about 0.45 of the 1D limit, not 0.9.'],
    ['The wave reflects off the open boundary', 'You have reflecting conditions where you wanted absorbing ones.'],
  ],
};

/* ====================================================== n4p2 How Many Seconds Can You Buy */
export const QUAKE_GUIDE: Guide = {
  slug: 'how-many-seconds',
  pip: ['numpy', 'scipy', 'pyvista', 'pytest'],
  files: [
    ['src/wave.jl', 'the 3D wave solver (Julia) or wave.cpp if you prefer C++'],
    ['src/boundary.jl', 'absorbing boundaries'],
    ['src/stations.jl', 'synthetic seismograms and arrival picking'],
    ['src/invert.jl', 'source location by least squares'],
    ['py/view.py', '3D volume animation of the wavefield'],
    ['py/timeline.py', 'the warning timeline per city'],
    ['test/test_wave.jl', 'the checks'],
    ['py/figures.py', 'the seismogram and station-count plots'],
    ['figures/', 'seismogram, inversion errors, the wave animation (and the dispersion study, if you go further)'],
  ],
  words: [
    ['P wave', 'the fast compressional wave; it arrives first and does little damage'],
    ['S wave', 'the slower shear wave; it does the damage'],
    ['Numerical dispersion', 'waves travelling at the wrong speed because the grid is too coarse for their wavelength'],
    ['Absorbing boundary', 'an edge that lets waves leave instead of reflecting them back in'],
    ['First arrival', 'the moment a station first detects the wave; the input to the inversion'],
  ],
  steps: [
    S(
      'Put the ground and the stations on screen',
      'Before the wave equation, look at the geometry. Which stations are near the quake and which city is behind them is the entire warning problem.',
      [
        'Make the files above, then open **py/view.py**.',
        'Draw a block of ground in 3D with PyVista, with seven seismic stations on the surface and a city marked further out.',
        'Put a marker at the hypocentre, below the surface.',
        'Run the viewer and check the city really is behind the near stations.',
      ],
      'python py/view.py',
      'A 3D block with stations on top, a city at one edge, and a quake marker buried below. Nothing has happened yet.',
      'Put at least two stations close to the quake and the city far from it. That arrangement is what makes a warning possible at all.',
    ),
    S(
      'Write the travel-time check',
      'A wave in a uniform medium must arrive exactly when distance divided by speed says it will. That is the test everything rests on.',
      [
        'Create **test/test_wave.jl**. Write a test that a point source in a homogeneous medium reaches a receiver at distance d at time d/c, within 1%.',
        'Run it. It fails, because the solver does not exist yet.',
      ],
      'julia test/test_wave.jl',
      'A failing test for an undefined function: **1 errored**, with {{run_wave}} not defined.',
      'VERIFIED anchor: at a P-wave speed of 6 km/s a station 60 km away is reached in exactly 10.0 s, so your travel-time test has a number you can check by hand. Decide now whether you are writing the acoustic equation (one speed) or the full elastic one (P and S): start acoustic, because doing both at once is how this project stalls.',
    ),
    S(
      'Write the 3D acoustic solver',
      'One field, one second-order equation, and a stencil. This is the simplest real PDE in three dimensions.',
      [
        'Write the second-order wave equation with a standard second-order-in-time, second-order-in-space stencil.',
        'Use a Ricker wavelet as the source so the frequency content is known.',
        'Confirm the travel-time test passes to 1% at a sensible resolution.',
      ],
      'julia test/test_wave.jl',
      'The travel-time test passing to 1%: **1 passed**, the peak arriving at 10.0067 s for 10.0 s.',
      'Store two time levels, not the whole history. A 3D field at every step will exhaust your memory in seconds.',
    ),
    S(
      'Measure numerical dispersion',
      'You already have {{run_wave}} and {{peak_time}} from step 3, and the travel-time test passing. Your grid is a filter: this step tells you how fine it must be before you can believe the arrival times.',
      [
        'Add a test that the measured wave speed on the grid approaches the true speed as points per wavelength increases.',
        'Measure the apparent wave speed for 8, 16 and 32 grid points per wavelength. At 4 the pulse breaks up into zigzags, so show that trace instead of a number.',
        'Plot the speed error against points per wavelength and save the figure.',
        'State the resolution you will use, and the error it implies for your arrival times.',
      ],
      'julia test/test_wave.jl && julia src/wave.jl',
      '**4 passed** after the whole main path, and the speed error falling as the grid is refined (1.93%, 0.98%, 0.30% slow at 8, 16, 32 points per wavelength), with your chosen resolution justified by a number.',
      'UNVERIFIED: the common rule of thumb is at least 10 points per wavelength for a second-order scheme, but it depends on your stencil and your run length. Measure it rather than quoting it.',
    ),
    S(
      'Add absorbing boundaries',
      'Without them, your domain is a box with mirrors and every arrival after the first is contaminated.',
      [
        'Open **src/boundary.jl**. Add a damping sponge layer, or a simple one-way boundary condition.',
        'Measure the reflected energy from a wave hitting the boundary, as a ratio to the incident energy.',
        'Require at least 30 dB of reduction in a test, and report what you achieved.',
      ],
      'julia test/test_wave.jl',
      'Reflected energy at least 30 dB below the incident wave (39.9 dB), and **2 passed**.',
      'Measure the reflection with the sponge off and on, same source. Report the energy inside while the pulse is still inside, divided by the energy left after it should have gone, in decibels.',
    ),
    S(
      'Add layers and record seismograms',
      'A real Earth is layered, and layers change which wave arrives first, but only at distance: within a few tens of kilometres the first arrival comes straight through the top layer.',
      [
        'Add a layered velocity model from a published profile, cited.',
        'Open **src/stations.jl**. Place stations and record the field at each as a time series.',
        'Write an automatic first-arrival picker (a simple threshold on a short-term over long-term average ratio) and test it against the known arrival in the homogeneous case.',
      ],
      'julia src/stations.jl',
      'Synthetic seismograms with picked arrivals that match the known times in the test case.',
      'Test the picker on the case where you know the answer before using it on the case where you do not. Pickers fail quietly.',
    ),
    S(
      'Invert for the source',
      'The inverse problem, and the reason the warning is possible at all.',
      [
        'Open **src/invert.jl**. Given picked arrivals at several stations, solve for source position and origin time by least squares.',
        'Run 50 synthetic quakes with known sources (arrival times from the travel-time formula plus a small pick error: fifty full 3D runs would take too long) and report the distribution of location errors, not a single case, including any that run away.',
        'Plot location error against the number of reporting stations.',
      ],
      'julia src/invert.jl',
      'An error distribution over 50 quakes, and an error that falls as stations are added.',
      'Four unknowns (x, y, z, time) need at least four arrivals, and depth is the hardest to pin down. Expect depth error to dominate and say so.',
    ),
    S(
      'Build the warning timeline',
      'The product: how many seconds each city gets.',
      [
        'Open **py/timeline.py**. For each city, compute when the damaging wave arrives and when your inversion produced a location.',
        'The warning time is the difference. Report it per city.',
        'Note the blind zone: the region where the warning arrives after the shaking.',
      ],
      'python py/timeline.py',
      'A per-city warning table with a clearly marked blind zone.',
      'The blind zone is the honest limitation of every early warning system, including the real ones. Leaving it out would overstate your result.',
    ),
    S(
      'Build the 3D volume animation and write it up',
      'Waves spreading through a block of ground is the picture; the timeline is the result.',
      [
        'Open **py/view.py**. Render the wavefield as a 3D volume in PyVista, with stations lighting up as they trigger.',
        'Show the alert going out and Kelby waiting for the shaking, on the animation\'s own clock.',
        'A short README: the warning timeline first, then the travel-time validation, the boundary reflection, the located quake and the inversion error distribution.',
        '**Limits**: acoustic rather than fully elastic (if so), a layered model rather than 3D structure, synthetic data, and a simple picker. If you did Go further: dispersion, add its table under its own heading.',
      ],
      'python py/view.py',
      'A 3D wavefield animation in which ALERT SENT appears at 7.2 s and Kelby turns red at 16.2 s, 8.7 s after the alert, and a README whose headline is the warning timeline: Kelby 8.7 s, a 17.8 km blind zone.',
      'If you stayed acoustic, say it clearly. P and S separation is the physical basis of real early warning, and an acoustic model only approximates it.',
    ),
  ],
  done: [
    'Travel time in a homogeneous medium matches distance over speed within 1%: 10.0067 s for 10.0 s.',
    'Boundary reflections are at least 30 dB below the incident wave: 39.9 dB.',
    'The simulated quake is located 0.22 km from where it really was, and location error is reported as a distribution over 50 quakes, against station count.',
    'The warning timeline gives Kelby 8.7 s and marks a 17.8 km blind zone, and the animation shows the alert going out before the shaking reaches Kelby.',
    'Go further (optional): a dispersion study that justifies the grid resolution with a number.',
  ],
  stuck: [
    ['The field grows without bound', 'The time step violates stability for your stencil. Compute the limit from the maximum velocity and grid spacing.'],
    ['Arrivals are consistently late', 'Numerical dispersion from too coarse a grid. Check your points per wavelength (Go further: dispersion measures it).'],
    ['The inversion returns the wrong depth', 'Expected: depth is poorly constrained with surface stations. Report it rather than fighting it.'],
  ],
};

/* ====================================================== n4p3 Clear the Air */
export const AIR_GUIDE: Guide = {
  slug: 'clear-the-air',
  pip: ['numpy', 'scipy', 'matplotlib', 'pyvista', 'pytest'],
  files: [
    ['src/fluid.cpp', 'the Stable Fluids solver (C++)'],
    ['src/project.cpp', 'the pressure projection'],
    ['src/scalar.cpp', 'the aerosol scalar and buoyancy'],
    ['py/validate.py', 'cavity and Poiseuille validation'],
    ['py/risk.py', 'exposure and the Wells-Riley model'],
    ['py/view.py', '3D volume rendering of the aerosol'],
    ['src/compare_fluent.py', 'your solver against Fluent, on the benchmark and on the room'],
    ['tests/', 'the checks'],
    ['figures/', 'validation and risk comparison plots'],
  ],
  words: [
    ['Incompressible', 'the fluid cannot be squeezed, so the velocity field must have zero divergence'],
    ['Projection', 'the step that removes divergence by solving a pressure equation'],
    ['Semi-Lagrangian advection', 'moving a quantity by tracing backwards along the flow; unconditionally stable'],
    ['Reynolds number', 'the ratio of inertia to viscosity; it decides whether flow is smooth or turbulent'],
    ['Wells-Riley', 'the standard model linking inhaled infectious dose to infection probability'],
  ],
  steps: [
    S(
      'Put the waiting room on screen',
      'Draw the room and the people before any fluid dynamics. Where the door and the windows are is the thing you will be changing.',
      [
        'Make the files above, then open **py/view.py**.',
        'Draw the room in 3D: walls, a door, two windows, and four seated occupants.',
        'Mark one of them as the person who is coughing.',
        'Run the viewer and look at where the windows are relative to that person.',
      ],
      'python py/view.py',
      'A 3D waiting room you can orbit, with four people in it and one of them marked. No air is moving yet.',
      'Keep the geometry to boxes. Every extra surface costs you in the solver and nothing here needs a realistic clinic.',
    ),
    S(
      'Write the divergence check first',
      'Incompressibility is the one property you can test exactly, and it catches almost every bug in the solver.',
      [
        'Create a test that, after the projection step, the velocity divergence everywhere is below 1e-6.',
        'Write it before the solver exists. Run it. It fails to compile or link.',
        'If C++ is new to you: compare with Python as you go. Arrays are raw memory here, indices start at 0, and you must manage allocation yourself.',
      ],
      'make test',
      'A compile or link failure. That is the starting point.',
      'In C++ a 3D field is usually one flat array with an index function like {{i + nx * (j + ny * k)}}. Write that function once and use it everywhere.',
    ),
    S(
      'Write Stable Fluids in 2D first',
      'Two dimensions, three steps: advect, diffuse, project. Get it right flat before adding a third axis.',
      [
        'Write semi-Lagrangian advection: for each cell, trace backwards along the velocity and interpolate.',
        'Write diffusion as an implicit solve or a few Jacobi sweeps.',
        'Write the projection on a **staggered grid** (velocities on cell faces, pressure in cell centres), as the lessons show: solve the pressure Poisson equation, then subtract the pressure gradient. With velocities in cell centres the divergence cannot reach 1e-6.',
        'Run the divergence test.',
      ],
      'make test',
      'Divergence below 1e-6 after projection.',
      'Update the pressure in place (Gauss-Seidel), not into a new array: plain Jacobi stalls on most fields. On a 32 × 32 grid in place takes about 1,600 sweeps to reach 1e-6; over-relaxing (p += 1.9 × (new − p)) cuts it to about 160. Iterate until the divergence is below the target, with a maximum count.',
    ),
    S(
      'Validate against two exact cases',
      'A fluid solver that has not been validated is a smoke animation. These two cases make it a model.',
      [
        'You already have the 2D solver from step 3, and **src/main.cpp** with its {{fluid}} target from step 4: this step adds two cases to it.',
        'Open **py/validate.py**. Run Poiseuille flow in a channel and compare the velocity profile with the analytic parabola, requiring 2% away from the inlet.',
        'Run the lid-driven cavity at Reynolds number 100 and compare centreline velocities with published benchmark values, requiring 5%.',
        'Plot both comparisons.',
      ],
      'python py/validate.py',
      'Poiseuille within 2% and cavity centreline velocities within 5% of the published benchmark.',
      'The cavity benchmark is the standard test in the field. Cite the table you compared against, with its Reynolds number.',
    ),
    S(
      'Go to 3D with a real room',
      'Now the geometry matters: walls, a door, windows and the people in the room.',
      [
        'Extend the solver to 3D, then write **src/main.cpp** and define the clinic in it: walls, a door, one or two windows, and seated occupants as obstacles.',
        'Add inflow at a window and outflow at the door, and check that mass in equals mass out at steady state.',
        'Measure the air change rate per hour and compare it with the WHO ventilation recommendation for a waiting area, cited.',
      ],
      'make run',
      'A 3D flow field with inflow balancing outflow, and a stated air change rate.',
      'Air changes per hour is the number ventilation guidance is written in. Reporting it makes your result comparable with real recommendations.',
    ),
    S(
      'Add buoyancy and the aerosol',
      'Warm bodies drive the flow in a still room, and the aerosol is what you actually care about.',
      [
        'Add a buoyancy force proportional to temperature difference, with occupants as heat sources.',
        'Open **src/scalar.cpp**. Add a passive scalar advected and diffused by the flow, released by a coughing occupant.',
        'Check scalar conservation: with no outflow, the total amount released must be conserved to 1e-6. Plain look-back advection leaks a little every step, so after each step rescale the field so its total matches the amount released minus what has left through the outlets (with no outflow, simply the amount released) (and say so in the README).',
      ],
      'make test',
      'A rising plume above each occupant, and scalar conservation to 1e-6.',
      'If your scalar disappears, your advection interpolation is losing mass at boundaries. The conservation test will tell you exactly when.',
    ),
    S(
      'Compute exposure and infection risk',
      'The step that turns a flow field into a health number.',
      [
        'Open **py/risk.py**. For each occupant, integrate the aerosol concentration at their position over time to get a cumulative dose.',
        'Apply the Wells-Riley model with published parameters, cited, to get an infection probability.',
        'Report per-occupant risk, and the room average, with the parameter uncertainty carried through.',
      ],
      'python py/risk.py',
      'UNVERIFIED absolute risks (they depend on parameters you chose), but per-occupant differences within one run are meaningful.',
      'Absolute Wells-Riley numbers are uncertain by a large factor. Comparing layouts under identical parameters is defensible; quoting an absolute risk is not.',
    ),
    S(
      'Compare ventilation layouts',
      'The deliverable: a ranked list of changes a clinic manager could actually make.',
      [
        'Run five configurations: closed, one window, cross-ventilation, a fan, and increased seat spacing.',
        'Use identical source timing and identical parameters for all five, and run each for at least an hour of room time: the ranking can change with exposure time (in a 30-minute reference run the closed room scored best, because the warm plume carried the cough up to the ceiling).',
        'Report risk reduction for each, relative to closed, with uncertainty.',
      ],
      'python py/risk.py',
      'A ranked table of layouts with risk reduction and uncertainty.',
      'Keep the cough source identical across runs. Any difference in the source makes the comparison meaningless.',
    ),
    S(
      'Check yourself against Fluent',
      'Your solver reproduces two exact cases. Now put it next to the commercial code that an engineering consultancy would have run.',
      [
        'You need your own cavity profile first: do Go further: validation before this one, so **out/cavity.csv** and the Ghia table are already there.',
        'Install Ansys Student and set up the lid-driven cavity at the same Reynolds number in Fluent, on a mesh of comparable resolution.',
        'Compare the centreline velocity profiles from both against the published Ghia benchmark, and plot all three on one chart.',
        'Then run your actual room case in Fluent at steady state and compare the overall flow pattern and the air change rate with your own result.',
      ],
      'python -m src.compare_fluent',
      'Three centreline profiles on one chart: yours, Fluent and the published benchmark.',
      'VERIFIED from the Ansys student licence terms: the free student licence runs up to one million cells for fluids on four cores, which covers the cavity easily and a coarse version of the room. Where your solver and Fluent disagree, say which one is closer to the benchmark rather than assuming the commercial one is right.',
    ),
    S(
      'Build the 3D volume rendering and write it up',
      'Plumes drifting through a room is the image; the ranking is the result.',
      [
        'Open **py/view.py**. Volume-render the aerosol concentration in PyVista over the room geometry, with occupants visible.',
        'README: the divergence test, the air change rate, the conservation test, and the layout ranking (and, if you did Go further: validation, its two comparisons with their published references).',
        '**Limits**: a passive scalar rather than droplet sizes with settling, coarse grid, laminar at the Reynolds number used, and Wells-Riley parameter uncertainty.',
      ],
      'python py/view.py',
      'A 3D aerosol rendering and a README whose headline is the layout ranking.',
      'Say explicitly that this is not a clinical risk assessment. It is a fluid dynamics study with a health-relevant output.',
    ),
  ],
  done: [
    'Velocity divergence after projection is below 1e-6 everywhere, in 2D and in 3D.',
    'The 3D room balances: 0.15 m³/s in at the window and the same out of the door, which is 3.75 air changes per hour against WHO\'s 6.0 for four patients.',
    'Scalar mass is conserved to 1e-6 with no outflow.',
    'Five layouts are compared under identical parameters, with uncertainty, and the aerosol is volume-rendered in 3D.',
    'Go further (optional): Poiseuille within 2% of the analytic parabola, the lid-driven cavity within 5% of the published benchmark, and the same cavity run in Ansys Fluent.',
  ],
  stuck: [
    ['The flow field is full of NaN', 'Your backwards trace is leaving the grid. Clamp the traced position to the domain.'],
    ['Divergence stays high', 'Too few pressure iterations, or your boundary conditions for pressure are wrong at walls.'],
    ['The plume does not rise', 'Buoyancy sign error, or your temperature field is not coupled to the velocity update.'],
  ],
};

/* ====================================================== n4p4 Restart the Heart */
export const HEART_GUIDE: Guide = {
  slug: 'restart-the-heart',
  pip: ['numpy', 'scipy', 'pyvista', 'pytest'],
  files: [
    ['src/cell.jl', 'the cell model: FitzHugh-Nagumo, then Aliev-Panfilov'],
    ['src/tissue.jl', 'diffusion coupling and operator splitting'],
    ['src/spiral.jl', 'the S1-S2 protocol that creates a spiral'],
    ['src/defib.jl', 'the shock, and success against strength and timing'],
    ['py/view.py', '3D animated voltage on a heart-shaped domain'],
    ['test/test_heart.jl', 'the checks'],
    ['figures/', 'conduction velocity, threshold and defibrillation curves'],
  ],
  words: [
    ['Excitable medium', 'tissue that stays quiet until pushed hard enough, then fires and briefly cannot fire again'],
    ['Refractory period', 'the time after firing when tissue cannot be re-excited; what normally stops re-entry'],
    ['Spiral wave', 'a wave that curls and rotates permanently; the mechanism of many arrhythmias'],
    ['Operator splitting', 'handling diffusion and reaction in separate sub-steps'],
    ['Defibrillation', 'a shock that excites everything at once so the spiral has nowhere to go'],
  ],
  steps: [
    S(
      'Put the heart on screen',
      'Draw the tissue and watch a single wave cross it. That is a heartbeat, and everything after this is what happens when it goes wrong.',
      [
        'Make the files above, then open **py/view.py**.',
        'Draw a sheet of tissue in 3D with PyVista, coloured by voltage.',
        'Stimulate one edge by hand and watch a single wave sweep across and die out at the far side.',
        'Run the viewer and watch that wave several times before moving on.',
      ],
      'python py/view.py',
      'A 3D sheet with one wave crossing it and vanishing. That is what a normal beat looks like, and it is the thing you are about to break.',
      'Keep this single-wave case. Putting it beside the spiral later is what makes the spiral mean something.',
    ),
    S(
      'Write the checks for conduction and threshold',
      'Two properties with known behaviour: a wave travels at a speed proportional to the square root of the diffusion coefficient, and a weak stimulus produces nothing at all.',
      [
        'Create **test/test_heart.jl**. Write a test that conduction velocity scales as sqrt(D) within 5% when D is doubled.',
        'Write a second test that a stimulus below threshold produces no propagating wave, and one just above does.',
        'Run them. They fail.',
      ],
      'julia test/test_heart.jl',
      'Failing tests for undefined functions.',
      'VERIFIED: doubling D should multiply conduction velocity by sqrt(2) = 1.4142. That single number is your main physical check in this project.',
    ),
    S(
      'Write the cell model in 1D',
      'One cell, two variables: a fast voltage and a slow recovery. That is the whole mechanism of excitability.',
      [
        'Open **src/cell.jl**. Write FitzHugh-Nagumo: a cubic voltage term and a slow recovery variable.',
        'Couple cells in a line with a diffusion term, and stimulate one end.',
        'Measure conduction velocity by timing the wave front between two points, and run the scaling test.',
      ],
      'julia test/test_heart.jl',
      'Conduction velocity scaling as sqrt(D) within 5%.',
      'Use published FitzHugh-Nagumo parameters and cite them. Inventing parameters gives you a medium that is excitable but not cardiac.',
    ),
    S(
      'Find the threshold and the refractory period',
      'Two numbers that define the medium, and both are measurable in your own simulation.',
      [
        'Bisect on the stimulus strength to locate the propagation threshold to within 2%.',
        'Measure the refractory period: stimulate, then stimulate again at increasing delays, and find the shortest delay that produces a second wave.',
        'Report both, and compare with published values for the parameter set you used.',
      ],
      'julia src/cell.jl',
      'A threshold located to 2% and a measured refractory period.',
      'The refractory period is what makes a spiral possible. Knowing its value tells you the timing your S2 stimulus needs.',
    ),
    S(
      'Add operator splitting and validate it',
      'Reaction is stiff, diffusion is not. Splitting them is the standard approach, and it needs checking.',
      [
        'Open **src/tissue.jl**. Separate the step: diffusion with a stencil, then reaction pointwise.',
        'Compare against a fully explicit unsplit solution at a step where both are stable, requiring 1e-4 agreement.',
        'Report the speed ratio at matched accuracy.',
      ],
      'julia test/test_heart.jl',
      'Split and unsplit agreeing to 1e-4, with the split version faster at matched accuracy.',
      'Strang splitting (half a diffusion step, a full reaction step, half a diffusion step) is second order. Try it and report whether the extra accuracy was worth the cost.',
    ),
    S(
      'Make a spiral with the S1-S2 protocol',
      'The standard way to create an arrhythmia on purpose, and the heart of the project.',
      [
        'Open **src/spiral.jl**. In 2D, stimulate a line (S1) to launch a planar wave.',
        'Then stimulate a region (S2) in the refractory tail of that wave, at a timing you choose from your measured refractory period.',
        'The wave should curl into a rotating spiral. Measure its rotation period.',
      ],
      'julia src/spiral.jl',
      'A rotating spiral wave with a measured period.',
      'If no spiral forms, your S2 timing is wrong. Too early and nothing fires; too late and you get a second planar wave. Sweep the delay.',
    ),
    S(
      'Break the spiral into fibrillation',
      'The transition from one rotating wave to many is the transition from arrhythmia to fibrillation.',
      [
        'Increase the excitability or shorten the refractory period until the spiral breaks into multiple wavelets.',
        'Identify the parameter boundary where break-up starts, and report it.',
        'Count wavelets over time as a measure of the state.',
      ],
      'julia src/spiral.jl',
      'A spiral that breaks into several wavelets, with the parameter boundary identified.',
      'Break-up is sensitive to grid resolution. Check that your boundary does not move much when you refine the grid, or report that it does.',
    ),
    S(
      'Shock it, and measure success',
      'The intervention, and a real scientific figure: success against strength and timing.',
      [
        'Open **src/defib.jl**. Apply a strong stimulus everywhere for a short time.',
        'Sweep shock strength and timing, and record whether the spiral is terminated, over many random initial states.',
        'Plot success rate against strength, with error bars from the number of trials.',
      ],
      'julia src/defib.jl',
      'A success curve rising with shock strength, with error bars.',
      'Run at least 30 random states per point or your error bars will be wider than the effect. Say how many you ran.',
    ),
    S(
      'Go to 3D, animate it and write it up',
      'A spiral on a 3D heart surface is the image; the defibrillation curve is the result.',
      [
        'Extend to a 3D heart-shaped domain (a masked grid is fine) and rerun the spiral and shock.',
        'Open **py/view.py**. Animate the voltage on the surface in PyVista.',
        'README: the sqrt(D) validation, the threshold and refractory period, the splitting validation, the break-up boundary, and the defibrillation curve.',
        '**Limits**: a simplified cell model, isotropic conduction with no fibre direction, no realistic anatomy, and no electrode physics.',
      ],
      'python py/view.py',
      'A 3D animated heart with a spiral, and a README whose headline is the defibrillation curve.',
      'Real cardiac tissue conducts faster along fibres. Adding anisotropy is the single most valuable extension and worth naming in the README.',
    ),
  ],
  done: [
    'Conduction velocity scales as sqrt(D) within 5%.',
    'The propagation threshold is located to within 2%.',
    'Operator splitting agrees with the unsplit solution to 1e-4.',
    'A spiral is created with S1-S2 and its period measured.',
    'Defibrillation success is reported against strength with error bars.',
  ],
  stuck: [
    ['No wave propagates at all', 'Stimulus below threshold, or diffusion coefficient far too small. Test both separately.'],
    ['The whole domain fires at once', 'Diffusion coefficient far too large for your grid spacing, so everything is coupled.'],
    ['The spiral drifts off the domain and vanishes', 'Normal behaviour for some parameters. Report it rather than treating it as a bug.'],
  ],
};

/* ====================================================== n4p5 Fire Chief */
export const FIRE_GUIDE: Guide = {
  slug: 'fire-chief',
  pip: ['numpy', 'scipy', 'rasterio', 'pyvista', 'pytest'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/spread.py', 'the cellular automaton with wind and slope'],
    ['src/calibrate.py', 'matching published spread rates'],
    ['src/spotting.py', 'embers starting fires ahead of the front'],
    ['src/ensemble.py', '500-member runs and burn probability maps'],
    ['src/actions.py', 'firebreaks, water drops and early detection'],
    ['src/viewer.py', '3D terrain fire animation'],
    ['tests/test_fire.py', 'the checks'],
    ['src/main.py', 'runs the 3D view'],
  ],
  words: [
    ['Cellular automaton', 'a grid where each cell changes state based on its neighbours and a rule'],
    ['Rothermel model', 'the standard empirical fire spread model, built from fuel, wind and slope'],
    ['Ensemble', 'many runs with different random draws, summarised as a probability'],
    ['Burn probability', 'the fraction of ensemble members in which a cell burned'],
    ['Firebreak', 'a cleared strip that fire cannot cross'],
  ],
  steps: [
    S(
      'Put the valley on screen',
      'Draw the terrain, the fuel and the town before any fire. Where the slope and the wind point is what decides everything that follows.',
      [
        'Make the files above, then open **src/viewer.py**.',
        'Load elevation and draw it in 3D, coloured by fuel type, with a town marked at one end of the valley.',
        'Draw a wind arrow, and mark where the fire will start.',
        'Open **src/main.py**, import the scene, and run it.',
      ],
      'python -m src.main',
      'A 3D valley with a town in it, fuel shaded across the slopes, and a wind arrow pointing straight at the town.',
      'Put the town uphill and downwind. That is the arrangement that makes the decision in step 6 difficult rather than obvious.',
    ),
    S(
      'Write the checks for spread geometry',
      'A deterministic case with a known answer, before any randomness enters.',
      [
        'Open **tests/test_fire.py**. Write a test that with spread probability 1, no wind and flat ground, the burned region after n steps is exactly the expected diamond (or circle for eight-neighbour spread).',
        'Write a second test that with probability 0 nothing spreads at all.',
        'Run them. They fail.',
      ],
      'python -m pytest -q tests/test_fire.py',
      'A red **ModuleNotFoundError** for src.spread.',
      'The deterministic shape test is the only exact check you get in a stochastic model. It catches neighbour and boundary errors immediately.',
    ),
    S(
      'Build the spread rule',
      'Fuel, wind and slope, each as a multiplier on a base probability.',
      [
        'Open **src/spread.py**. Each burning cell ignites each neighbour with a probability that depends on fuel type, wind alignment and slope.',
        'Use eight neighbours, with diagonal distance accounted for.',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_fire.py',
      '**2 passed**.',
      'Pass a seeded generator in rather than calling the global random functions, or your tests will be flaky and your ensembles irreproducible.',
    ),
    S(
      'Calibrate against published spread rates',
      'Without calibration your fire is a cellular automaton, not a fire model.',
      [
        'Open **src/calibrate.py**. For flat ground with no wind, measure the front advance rate in metres per minute.',
        'Adjust your base probability so it matches a published Rothermel rate for one or two fuel types, within 10%.',
        'Report the fuel types, the published rates and the source.',
      ],
      'python -m src.calibrate',
      'UNVERIFIED: published Rothermel rates vary widely by fuel model, so quote the exact fuel model you calibrated against. Front advance should land within 10% of it.',
      'Quote the rate in metres per minute, which is how fire literature reports it. Cells per step means nothing to anyone else.',
    ),
    S(
      'Add spotting and diurnal moisture',
      'The two mechanisms that make real fires hard: embers jumping ahead, and fuel drying through the day.',
      [
        'Open **src/spotting.py**. With a small probability, start a new fire downwind at a distance drawn from a heavy-tailed distribution.',
        'Add a daily fuel moisture cycle that lowers spread probability at night.',
        'Show two runs with the same seed, with and without spotting.',
      ],
      'python -m src.spotting',
      'A run with satellites ahead of the front, and a visible slowdown overnight.',
      'Real fires lie down at night and run in the afternoon. If your fire spreads at a constant rate, the moisture cycle is not connected.',
    ),
    S(
      'Run 500-member ensembles',
      'One fire is a story. A burn probability map is information.',
      [
        'Open **src/ensemble.py**. Run 500 members with different seeds and the same ignition.',
        'Produce a burn probability map and a distribution of final burned area.',
        'Report the mean area with a confidence interval, and show the convergence as members are added.',
      ],
      'python -m src.ensemble',
      'A burn probability map, an area distribution, and a mean with a confidence interval.',
      'Check how the confidence interval narrows with more members, so you can justify 500 rather than guessing at it.',
    ),
    S(
      'Compare interventions on identical ensembles',
      'The decision content, and it only works if every option sees exactly the same 500 fires.',
      [
        'Open **src/actions.py**. Implement firebreaks at chosen locations, a limited number of water drops, and earlier detection.',
        'Run each option on the same 500 seeds as the no-action baseline.',
        'Report area saved with confidence intervals, and state which differences are larger than their intervals.',
      ],
      'python -m src.actions',
      'A ranked table of interventions with confidence intervals and an explicit statement of which differences are real.',
      'If two options overlap, say you could not distinguish them with 500 members. That is a result, not a failure.',
    ),
    S(
      'Build the 3D fire animation and write it up',
      'Fire running uphill is the picture; the burn probability map is the result.',
      [
        'Open **src/viewer.py**. Render terrain in 3D with PyVista, colour cells by state, and animate the front.',
        'Overlay the burn probability map as a second view, and show your firebreaks.',
        'README: the deterministic shape test, the calibration against published rates, the ensemble convergence, and the intervention ranking.',
        '**Limits**: no fire-atmosphere coupling, an empirical spread rule, a synthetic or coarse fuel map, and no suppression resource modelling.',
      ],
      'python -m src.viewer',
      'A 3D fire animation and a README with a ranked firebreak recommendation.',
      'Fire makes its own wind, which this model does not capture. That is the most important limit and belongs first in the list.',
    ),
  ],
  done: [
    'With probability 1 and no wind the burned region is exactly the expected shape.',
    'Front advance matches a published Rothermel rate within 10%.',
    'Burn probability maps come from 500 members with a shown convergence.',
    'Interventions are compared on identical seeds with confidence intervals.',
  ],
  stuck: [
    ['The fire spreads as a perfect square', 'You are using four neighbours without diagonal weighting, or ignoring the diagonal distance.'],
    ['Every run is identical', 'You are reseeding with the same value inside the loop.'],
    ['Spotting dominates everything', 'Your jump probability is orders of magnitude too high. Calibrate it against observed spotting distances.'],
  ],
};

/* ====================================================== n4p6 Poison in the Well */
export const GW_GUIDE: Guide = {
  slug: 'poison-in-the-well',
  pip: ['numpy', 'scipy', 'pyvista', 'pytest'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/flow.py', 'steady Darcy flow with wells'],
    ['src/transport.py', 'advection-dispersion, upwind and higher order'],
    ['src/dispersion.py', 'measuring numerical against physical dispersion'],
    ['src/scenario.py', 'a source, village wells, arrival times'],
    ['src/ensemble.py', 'permeability uncertainty'],
    ['src/viewer.py', '3D aquifer with the plume'],
    ['tests/test_gw.py', 'the checks'],
    ['src/main.py', 'runs the 3D view'],
  ],
  words: [
    ["Darcy's law", 'flow through porous media is proportional to the pressure gradient'],
    ['Advection', 'being carried by the flow'],
    ['Dispersion', 'spreading caused by the varied paths through the pores'],
    ['Numerical dispersion', 'extra spreading your scheme adds that the physics does not'],
    ['Retardation', 'a contaminant moving slower than the water because it sticks to the solid'],
  ],
  steps: [
    S(
      'Put the aquifer on screen',
      'Draw the ground, the source and the wells before any transport. The distance between them is the number the whole project is about.',
      [
        'Make the files above, then open **src/viewer.py**.',
        'Draw a block of aquifer in 3D with PyVista, cut open so you can see inside.',
        'Mark the contamination source at one end and three village wells downgradient.',
        'Open **src/main.py**, import the scene, and run it.',
      ],
      'python -m src.main',
      'A 3D block of ground, cut open, with a source and three wells marked and the distance between them visible.',
      'Put the wells at different distances. The arrival times you compute later will differ by years, and that spread is the result.',
    ),
    S(
      'Write the checks against two analytic solutions',
      'Groundwater has two classic exact solutions, and both are available to you as tests.',
      [
        'Open **tests/test_gw.py**. Write a test comparing steady drawdown around a pumped well with the Thiem solution, requiring 2% away from the well bore.',
        'Write a second test comparing 1D transport with the Ogata-Banks analytic solution, requiring 2% at three times and three distances.',
        'Run them. They fail.',
      ],
      'python -m pytest -q tests/test_gw.py',
      'A red **ModuleNotFoundError** for src.flow.',
      'Both solutions are standard and in every groundwater textbook. Write down the formulas with their assumptions before you code them, since the assumptions are what the test depends on.',
    ),
    S(
      'Solve steady Darcy flow',
      'A sparse linear system, solved with the tools you built in Stage 2.',
      [
        'Open **src/flow.py**. Discretise the steady flow equation on a 3D grid with wells as sinks.',
        'Assemble a sparse matrix and solve it with conjugate gradient.',
        'Run the Thiem test.',
      ],
      'python -m pytest -q tests/test_gw.py',
      'Drawdown matching Thiem within 2% away from the well.',
      'Close to the well the grid cannot resolve the steep gradient, so the test excludes it. State that exclusion in your README rather than hiding it.',
    ),
    S(
      'Transport with upwinding',
      'The classic numerical trap: the obvious scheme smears your plume more than the physics does.',
      [
        'Open **src/transport.py**. Implement advection-dispersion with first-order upwinding, then with a higher-order flux-limited scheme.',
        'Run the Ogata-Banks test for both.',
        'Note which one passes at your grid resolution and which does not.',
      ],
      'python -m pytest -q tests/test_gw.py',
      'Both tests passing for at least the higher-order scheme.',
      'First-order upwinding is stable and heavily diffusive. Seeing it fail the analytic test at a coarse grid is the lesson of this step.',
    ),
    S(
      'Separate numerical from physical dispersion',
      'This is the step that makes the project scientific rather than decorative.',
      [
        'Open **src/dispersion.py**. Set the physical dispersivity to zero and measure the spreading your scheme still produces.',
        'Repeat at three grid resolutions and show the numerical dispersion falling at the expected rate.',
        'Report your numerical dispersion as a fraction of the physical dispersivity you intend to use.',
      ],
      'python -m src.dispersion',
      'Numerical dispersion measured separately, falling with refinement, and reported next to the physical value.',
      'If your numerical dispersion is larger than the physical one, your plume width means nothing. That is worth knowing before you report arrival times.',
    ),
    S(
      'Add retardation and decay, then run the scenario',
      'The real question: when does the well become unsafe?',
      [
        'Add a retardation factor and first-order decay, with values from published tables, cited.',
        'Open **src/scenario.py**. Place a latrine or dump as a source and village wells as receptors.',
        'Report arrival time and peak concentration at each well, against the drinking-water limit.',
      ],
      'python -m src.scenario',
      'UNVERIFIED: your geometry, your numbers. What must be reported is arrival time and peak concentration per well, with the limit stated.',
      'Arrival time is usually defined as the time to reach a stated fraction of the limit. Say which definition you used.',
    ),
    S(
      'Run the permeability ensemble',
      'Permeability varies by orders of magnitude and is the dominant uncertainty. One number would be dishonest.',
      [
        'Open **src/ensemble.py**. Draw permeability from a log-normal distribution over a published range.',
        'Run 200 members and report arrival time as a distribution, with the 5th and 95th percentiles.',
        'Plot the spread of arrival times per well.',
      ],
      'python -m src.ensemble',
      'An arrival-time distribution per well, with percentiles rather than a single value.',
      'The spread will probably be years wide. That is the honest answer and it is more useful than a false precision.',
    ),
    S(
      'Build the 3D plume view and write it up',
      'A plume creeping toward a well inside a block of aquifer is the image; the arrival distribution is the result.',
      [
        'Open **src/viewer.py**. Volume-render the concentration inside the aquifer block with PyVista, with wells marked.',
        'Animate it over years, with a date and the well concentrations on screen.',
        'README: both analytic validations, the numerical dispersion study, arrival times with percentiles, and the limits.',
        '**Limits**: steady flow, no density effects, homogeneous layers, and a single-species contaminant.',
      ],
      'python -m src.viewer',
      'A 3D plume animation and a README with per-well arrival distributions.',
      'Say clearly that this is not a site assessment. Real ones need measured heads and local geology.',
    ),
  ],
  done: [
    'Steady drawdown matches the Thiem solution within 2% away from the well.',
    '1D transport matches Ogata-Banks within 2% at three times and three distances.',
    'Numerical dispersion is measured separately and shown to fall with refinement.',
    'Arrival times are reported as distributions with 5th and 95th percentiles.',
  ],
  stuck: [
    ['The plume moves far too fast', 'You are using the Darcy velocity instead of the pore velocity. Divide by porosity.'],
    ['Concentrations go negative', 'A high-order scheme without a flux limiter. Add the limiter.'],
    ['CG will not converge on the flow solve', 'Your matrix is not symmetric, usually because of inconsistent boundary handling at wells.'],
  ],
};

export const GUIDES_V3_STAGE4: Record<string, Guide> = {
  n4p1: TSUNAMI_GUIDE,
  n4p2: QUAKE_GUIDE,
  n4p3: AIR_GUIDE,
  n4p4: HEART_GUIDE,
  n4p5: FIRE_GUIDE,
  n4p6: GW_GUIDE,
};
