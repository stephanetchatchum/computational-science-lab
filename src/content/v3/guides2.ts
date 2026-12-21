/**
 * Build guides for the new Stage 2 (Mathematical Computing).
 * Every guide opens by drawing something. VERIFIED numbers were computed while writing.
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

/* ====================================================== n2p1 Find the Submarine */
const SUB_T1 = `import numpy as np
from src.linalg import gauss_solve, lu_decompose, lu_solve

def test_gauss_matches_numpy_on_random_systems():
    rng = np.random.default_rng(0)
    for _ in range(100):
        n = int(rng.integers(2, 12))
        A = rng.normal(0.0, 1.0, (n, n)) + n * np.eye(n)   # well conditioned on purpose
        b = rng.normal(0.0, 1.0, n)
        assert np.allclose(gauss_solve(A, b), np.linalg.solve(A, b), atol=1e-10)

def test_lu_reconstructs_the_matrix():
    rng = np.random.default_rng(1)
    A = rng.normal(0.0, 1.0, (6, 6)) + 6 * np.eye(6)
    P, L, U = lu_decompose(A)
    assert np.allclose(P @ A, L @ U, atol=1e-10)
    assert np.allclose(np.tril(L), L) and np.allclose(np.triu(U), U)

def test_lu_and_gauss_agree():
    rng = np.random.default_rng(2)
    A = rng.normal(0.0, 1.0, (8, 8)) + 8 * np.eye(8)
    b = rng.normal(0.0, 1.0, 8)
    assert np.allclose(lu_solve(A, b), gauss_solve(A, b), atol=1e-10)
`;

const SUB_T2 = `import numpy as np
from src.sonar import arrival_times, locate, layout_condition

SPREAD = np.array([[-3000.0, -3000.0, 0.0], [3000.0, -3000.0, 0.0],
                   [0.0, 3000.0, 0.0], [0.0, 0.0, 0.0]])
LINE = np.array([[-3000.0, 0.0, 0.0], [-1000.0, 0.0, 0.0],
                 [1000.0, 0.0, 0.0], [3000.0, 0.0, 0.0]])

def test_perfect_data_gives_the_exact_position():
    true = np.array([800.0, -400.0, -2000.0])
    t = arrival_times(true, SPREAD, c=1500.0)
    found = locate(t, SPREAD, c=1500.0)
    assert np.allclose(found, true, atol=1e-6)

def test_a_millisecond_is_a_metre_and_a_half():
    assert np.isclose(1500.0 * 0.001, 1.5)

def test_spread_hydrophones_are_well_conditioned():
    assert layout_condition(SPREAD, target=np.array([0.0, 0.0, -2000.0])) < 2.0

def test_a_straight_line_is_singular():
    assert layout_condition(LINE, target=np.array([0.0, 0.0, -2000.0])) > 1e6
`;

const SUB_T3 = `import numpy as np
from src.geometry import design_matrix

def test_condition_number_is_the_singular_value_ratio():
    A = design_matrix(layout="spread")
    sv = np.linalg.svd(A, compute_uv=False)
    assert abs(np.linalg.cond(A) - sv[0] / sv[-1]) < 1e-9

def test_normal_equations_square_the_condition_number():
    A = design_matrix(layout="spread")
    assert abs(np.linalg.cond(A.T @ A) - np.linalg.cond(A) ** 2) / np.linalg.cond(A) ** 2 < 1e-6

def test_svd_solve_matches_lstsq():
    A = design_matrix(layout="collinear")
    b = np.array([1.0, 2.0, 3.0, 4.0])[: A.shape[0]]
    U, S, Vt = np.linalg.svd(A, full_matrices=False)
    keep = S > 1e-10 * S[0]
    x = Vt[keep].T @ ((U[:, keep].T @ b) / S[keep])
    assert np.allclose(x, np.linalg.lstsq(A, b, rcond=None)[0], atol=1e-8)
`;

export const SUB_GUIDE: Guide = {
  slug: 'find-the-submarine',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'pyvista'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/scene.py', 'the ocean, the sea floor and the hydrophones'],
    ['src/linalg.py', 'Gaussian elimination and LU, written by hand'],
    ['src/sonar.py', 'arrival times, locating, and the conditioning of a layout'],
    ['src/svd.py', 'Go further: the singular value decomposition and what it says about the layout'],
    ['src/geometry.py', 'the test layouts, the target, and a blend from one layout to the other'],
    ['src/noise.py', 'timing error, and what it does to the fix'],
    ['src/track.py', 'following a moving target over time'],
    ['src/main.py', 'watch the hunt'],
    ['tests/test_sub.py', 'the checks'],
    ['figures/', 'the conditioning study'],
  ],
  words: [
    ['Singular values', 'the stretch factors of a matrix; their ratio is the condition number, and the smallest one names the direction you cannot see'],
    ['Hydrophone', 'a microphone on the sea floor'],
    ['Trilateration', 'working out a position from distances to several known points'],
    ['Condition number', 'how much a system multiplies the error already in your data'],
    ['Singular', 'a system with no unique answer: the geometry has thrown information away'],
    ['Regularisation', 'telling the solver to prefer a sensible answer when the data cannot choose'],
  ],
  steps: [
    S(
      'Put the ocean on screen',
      'Draw the problem before you solve it. You need to see where the hydrophones are, because this whole project turns out to be about exactly that.',
      [
        'Make the files above, then open **src/scene.py**.',
        'Build a PyVista or Ursina scene: a sea surface, a sea floor 3 km down, and four hydrophones sitting on the floor.',
        'Draw a submarine as a small shape somewhere between them, and a line showing its path.',
        'Open **src/main.py**, import the scene, and run it.',
      ],
      'python -m src.main',
      'A 3D ocean you can orbit, with four hydrophones on the floor and a submarine track running past them.',
      'Spread the hydrophones out widely for now. Later you will move them into a line on purpose and watch everything break.',
    ),
    S(
      'Write the checks for your own solver',
      'You are about to write the two algorithms every numerical library rests on. The only way to trust them is a hundred random systems.',
      [
        'Open **tests/test_sub.py** and paste the code below. Run it. It fails.',
        'Before coding: solve a 2x2 system by elimination by hand and write down the two row operations you used.',
        'Note that the test matrices have a large diagonal added. They are well conditioned on purpose; the nasty ones come later and deliberately.',
      ],
      'python -m pytest -q tests/test_sub.py',
      'A red **ImportError** (cannot import name from src.linalg): the file exists from step 1 but is still empty.',
      'Pivoting is not an optimisation. Without it a zero in the wrong place destroys the solve, and you will meet exactly that situation in step 6.',
      SUB_T1,
    ),
    S(
      'Write Gaussian elimination and LU',
      'Two algorithms, one afternoon, and you never have to take a linear solver on faith again.',
      [
        'Open **src/linalg.py**. Write {{gauss_solve(A, b)}}: forward elimination with partial pivoting, then back substitution. Copy the inputs; never modify the caller arrays.',
        'Write {{lu_decompose(A)}} returning P, L, U, and {{lu_solve(A, b)}} that uses it.',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_sub.py',
      '**3 passed**: your solver matches NumPy on 100 random systems to 1e-10.',
      'Try it once without pivoting on a matrix whose first pivot is zero, so you see the failure you are preventing rather than just reading about it.',
    ),
    S(
      'Hear the submarine',
      'The forward problem first: if you know where it is, when does each hydrophone hear it? That is three lines, and it is the thing you will invert.',
      [
        'Add the tests below. Open **src/sonar.py**.',
        'Write {{arrival_times(source, hydrophones, c)}}: distance divided by the speed of sound, 1500 m/s in seawater.',
        'In the 3D view, draw expanding spheres from the source and light each hydrophone as the sound reaches it.',
      ],
      'python -m src.main',
      'A sound front expanding from the submarine, with the hydrophones lighting up a few seconds apart in the order their distances imply.',
      'VERIFIED: a 1 millisecond timing error is 1.5 m of range error. Keep that number in your head: it tells you how good your clock has to be for the accuracy you want.',
      SUB_T2,
    ),
    S(
      'Invert it, with perfect data first',
      'With no noise the answer should be exact. If it is not, the bug is in your algebra, and finding it now is far cheaper than finding it later.',
      [
        'Write {{locate(times, hydrophones, c)}}: subtract one equation from the others to remove the quadratic terms, build A x = b, and solve it with your own LU. With every hydrophone on the same flat floor the depth column of A is all zeros, so solve the 2 × 2 system for x and y, then get the depth from one sphere and take the root below the hydrophones, as the lessons show.',
        'Run the perfect-data test: with no noise it must recover the true position to machine precision.',
        'Draw the fix in the 3D view next to the true position.',
      ],
      'python -m pytest -q tests/test_sub.py',
      'A fix sitting exactly on the true position, to 1e-6 or better.',
      'If your fix is consistently a long way off in one direction, you have subtracted the wrong reference equation or mixed up a sign in the distance-squared terms.',
    ),
    S(
      'Break it on purpose',
      'This is the step the project exists for. Move the hydrophones into a line and watch a correct solver produce nonsense.',
      [
        'Write {{layout_condition(hydrophones, target)}}: build the matrix of unit vectors from the target to each hydrophone and return its condition number.',
        'Compute it for a spread layout and for a straight line.',
        'Run the locate with a line layout and a millisecond of timing noise, and look at the answer it gives you.',
      ],
      'python -m pytest -q tests/test_sub.py',
      'VERIFIED: **7 passed**. The spread layout has a condition number near 1.44; the exact straight line is singular, so the solver divides by zero and returns nan and inf. A nearly straight line (condition number about 1,000) is worse in a quieter way: the fix comes back about 700 m off, with no warning at all.',
      'This is why sonar arrays, GPS constellations and seismic networks are laid out the way they are. Geometry beats clock quality, every time.',
    ),
    S(
      'Measure how bad it gets',
      'Conditioning is not a yes or no. It is a multiplier, and you can measure it.',
      [
        'Open **src/noise.py**. For layouts between fully spread and nearly collinear, add timing noise and measure the position error over 500 trials.',
        'Plot position error against condition number on log-log axes.',
        'Confirm the relationship: error grows roughly as condition number times timing error.',
      ],
      'python -m src.noise',
      'A straight line on log-log axes. Ten times the condition number, roughly ten times the error.',
      'Save this figure. It is the most transferable thing in the project: the same rule governs every inverse problem you will meet, including the CT scanner and the earthquake locator.',
    ),
    S(
      'Look inside the matrix with the SVD',
      'The condition number told you the layout was bad. The singular values tell you which direction is bad, and that is the thing you can act on.',
      [
        'Compute the singular value decomposition of your geometry matrix and print the singular values for the good and the bad layout.',
        'Confirm two identities on your own matrices: the 2-norm condition number is the largest singular value divided by the smallest, and solving through the normal equations squares it.',
        'Plot the right singular vector belonging to the smallest singular value on top of your map: that direction is the one your hydrophones cannot see.',
      ],
      'python -m src.svd',
      'Your sensor map with an arrow along the badly determined direction, next to the bar chart of singular values.',
      'VERIFIED by construction: cond2(A) equals sigma_max over sigma_min exactly, and cond2(A^T A) equals cond2(A) squared. So a layout with a condition number of 1,000 becomes 1,000,000 the moment you form the normal equations, which is why least squares is solved by QR or SVD and not by A^T A.',
      SUB_T3,
    ),
    S(
      'Rescue the bad geometry',
      'You cannot always move the hydrophones. Regularisation is what you do instead, and it is not free.',
      [
        'Add least squares with more hydrophones than unknowns, and confirm the error falls.',
        'Add a Tikhonov term: solve (A^T A + lambda I) x = A^T b, and sweep lambda.',
        'Plot error against lambda for both the good and the bad layout, and report what regularisation costs you when the geometry was fine all along.',
      ],
      'python -m src.noise',
      'An L-shaped curve for the bad layout (the error drops sharply as λ grows, then flattens), and a curve that only gets worse for the good one.',
      'That is the trade in one picture: regularisation buys stability with accuracy. Use it when you need it and not before.',
    ),
    S(
      'Let the sound bend',
      'Real sea water is not one speed all the way down. Sound bends toward slower water, so straight-line ranges are slightly wrong, and that error does not average away.',
      [
        'You already have {{true_track}} and {{run_track}} in **src/track.py** from step 8, and a plain track that misses by 3.40 m on average.',
        'Add a simple depth-dependent sound speed, 1,520 m/s at the surface to 1,480 m/s at the floor, and arrival times that use it, while {{locate}} still assumes 1,500 m/s.',
        'Give {{run_track}} a {{refraction}} switch, and report both runs as a mean and a 95th percentile. Run it once with no noise to see how much of the error is bias.',
        'Plot the miss against time for both runs, and add the bent run to the 3D view in a second colour.',
      ],
      'python -m src.track && python -m src.main',
      'A second line of dots a few tens of metres off the true track, drifting further at the ends: a mean miss of about 38.5 m against 3.40 m without refraction.',
      'VERIFIED: with refraction the mean miss is 38.53 m and the 95th percentile 51.17 m; with no timing noise at all the mean is still 38.44 m, so nearly all of it is bias. Report the 95th percentile, not just the mean. A tracker that is excellent on average and catastrophic once is not a tracker.',
    ),
    S(
      'Track the submarine, and write it up',
      'One fix is a dot. A track is a result. Put everything together once a second for twenty minutes, then write down what you found.',
      [
        'Open **src/track.py**. Move the submarine along its path from the scene, 1,201 positions, one a second for 20 minutes.',
        'Each second: arrival times, plus 1 ms of timing noise, then your own {{locate}}. Report the miss against the true track as a mean and a 95th percentile.',
        'Draw your fixes in the 3D view as dots along the true path, and save a screenshot.',
        'README: the result first (the track and its two numbers), then why to trust it (7 tests, the exact fix on perfect data), why the layout matters (1.44 against inf, and the conditioning figure), and the limits in a sentence.',
      ],
      'python -m src.track && python -m src.main',
      'A line of orange dots, your fixes, lying along the white path from end to end. The tracker prints a mean miss of **3.40 m** and a 95th percentile of **7.85 m**.',
      'VERIFIED: with 1 ms of timing noise (seed 7) the mean miss is 3.40 m, the 95th percentile 7.85 m and the worst 16.07 m, near the far end where the submarine is far from the array; with no noise every fix is exact to better than 1e-9 m. State the practical conclusion in a sentence: with the spread layout, 5 m accuracy needs a clock good to about 1.8 ms. If you did any Go further steps, add their numbers under their own heading.',
    ),
  ],
  done: [
    'Your Gaussian elimination and LU match NumPy on 100 random systems to 1e-10.',
    'With perfect data the fix is exact to machine precision.',
    'A spread layout has a condition number near 1.44; a collinear one is singular.',
    'Position error grows in proportion to condition number times timing error.',
    'The submarine is tracked for 20 minutes with 1 ms of timing noise: a mean miss of 3.40 m and a 95th percentile of 7.85 m.',
    'Go further (optional): the SVD and the direction a layout cannot see, least squares and Tikhonov regularisation, and the bias from sound that bends.',
  ],
  stuck: [
    ['The fix is always at the origin', 'Your reference equation is being subtracted from itself. Drop one hydrophone from the system and use it as the reference only.'],
    ['Gauss fails on some random systems', 'Missing partial pivoting, or you are modifying the input arrays in place.'],
    ['The collinear layout returns a plausible answer', 'Your solver is silently regularising, usually through a least-squares call. Use your own LU to see the failure.'],
    ['Every tracked fix is about 4,000 m off', 'The scene\'s hydrophones are on the floor, so the submarine is above them: call {{locate}} with {{above=True}}, or every fix is the mirror image under the floor.'],
  ],
};

/* ====================================================== n2p2 Radiation Shield */
const SHIELD_T1 = `import numpy as np
from src.transport import sample_path, attenuate_only

def test_mean_path_is_one_over_mu():
    mu = 0.05                      # per mm
    s = sample_path(mu, n=200_000, seed=1)
    assert abs(s.mean() - 1.0 / mu) < 0.05 / mu

def test_no_scatter_matches_the_exponential():
    mu = 0.05
    depth = np.arange(0.0, 200.0, 1.0)
    dose = attenuate_only(mu, depth, n_particles=200_000, seed=0)
    exact = np.exp(-mu * depth)
    exact = exact / exact[0] * dose[0]
    mask = exact > 0.02 * exact[0]
    assert np.max(np.abs(dose[mask] - exact[mask]) / exact[mask]) < 0.05

def test_error_halves_when_count_quadruples():
    mu = 0.05
    _, se_small = attenuate_only(mu, np.array([20.0]), n_particles=20_000, seed=2, with_error=True)
    _, se_big = attenuate_only(mu, np.array([20.0]), n_particles=80_000, seed=2, with_error=True)
    assert 1.5 < se_small[0] / se_big[0] < 2.5
`;

export const SHIELD_GUIDE: Guide = {
  slug: 'radiation-shield',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'pyvista'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/habitat.py', 'the geometry: hull, shelter, crew positions'],
    ['src/transport.py', 'Monte Carlo particle transport'],
    ['src/dose.py', 'energy deposited, converted to dose, with its uncertainty'],
    ['src/shield.py', 'the mass-against-dose trade'],
    ['src/viewer.py', '3D habitat with the dose map through it'],
    ['src/main.py', 'watch the particles'],
    ['tests/test_shield.py', 'the checks'],
  ],
  words: [
    ['Attenuation coefficient', 'mu: the chance per unit distance that a particle interacts'],
    ['Mean free path', 'one over mu: how far a particle goes on average before something happens'],
    ['Sievert', 'the unit of radiation dose weighted for biological harm; one sievert is roughly a 5% rise in lifetime fatal cancer risk'],
    ['Secondary particles', 'new particles created when a primary hits the shield, which is why more shielding can make things worse'],
    ['Storm shelter', 'a small heavily shielded volume the crew retreats to during a solar event'],
  ],
  steps: [
    S(
      'Put the habitat on screen',
      'See the thing you are protecting before you simulate anything going through it.',
      [
        'Make the files above, then open **src/habitat.py** and define a simple habitat: a cylinder with a wall thickness, a small shelter at one end, and four crew positions.',
        'Open **src/viewer.py** and draw it in 3D, with the crew marked.',
        'Open **src/main.py**, import the scene, and run it.',
      ],
      'python -m src.main',
      'A 3D habitat you can orbit, with the shelter visible and four crew positions marked inside it.',
      'Keep the geometry simple. Every extra surface costs you in the transport loop, and nothing here needs a realistic spacecraft.',
    ),
    S(
      'Work out the two exact facts, then write them as tests',
      'Monte Carlo is easy to write and easy to get subtly wrong. Both of these have exact answers, so start there.',
      [
        'On paper: if a particle has a chance mu per millimetre of interacting, how far does it travel on average before it does? Write the answer down.',
        'On paper: what fraction of particles get past 20 mm without interacting, if mu is 0.05 per mm?',
        'Paste the tests below and run them.',
      ],
      'python -m pytest -q tests/test_shield.py',
      'A red **ImportError** (cannot import name sample_path from src.transport: the file exists but is still empty), and two numbers on paper.',
      'VERIFIED: the mean free path is 1/mu = 20 mm, and the surviving fraction past 20 mm is e^-1, about 36.8%. Both fall straight out of the exponential law.',
      SHIELD_T1,
    ),
    S(
      'Fire the first particles',
      'Inverse-transform sampling in one line, and then a picture of particles stopping inside your hull.',
      [
        'Open **src/transport.py**. Write {{sample_path(mu, n, seed)}} using {{-log(u) / mu}} with u uniform in (0, 1].',
        'Write {{attenuate_only(...)}}: fire particles into the wall, stop them where they interact, record the depth. When {{with_error=True}}, also return the standard error of each fraction (the third test needs it).',
        'Draw a few thousand tracks in the 3D view, ending where each one stopped.',
      ],
      'python -m pytest -q tests/test_shield.py && python -m src.main',
      '**3 passed**, and a habitat with visible particle tracks ending inside the hull, thinning with depth.',
      'Guard against u being exactly zero or you will occasionally take the log of zero and get an infinite path.',
    ),
    S(
      'Report the uncertainty, or the dose map is decoration',
      'This is the step most projects skip, and it is the one that makes the number usable.',
      [
        'You already have the standard error at one depth from step 3, and the third test shows it halving. Now track the sum and the sum of squares per cell, and compute the standard error in every cell.',
        'Run with N, 4N and 16N particles, and confirm the error halves each time.',
        'Colour the 3D dose map by relative error as well as by dose, and look at where it is noisy.',
      ],
      'python -m src.main',
      'VERIFIED pattern: the per-cell standard error halves when the count quadruples, the same 1/sqrt(N) rate as everywhere else.',
      'Report the error in the high-dose region, not across the whole grid. Cells with almost no dose have enormous relative errors and will mislead you.',
    ),
    S(
      'Add scattering, and find where shielding backfires',
      'Now the simulation does something no formula can, which is the entire reason Monte Carlo exists in this field.',
      [
        'Let an interaction produce a scattered particle with reduced energy and a new direction, and continue tracking it.',
        'Add secondary production: a high-energy primary hitting the hull can make several lower-energy particles going onward.',
        'Sweep wall thickness and plot dose behind the wall against thickness.',
      ],
      'python -m src.transport',
      'A dose curve that falls with thickness and then, for some materials, flattens or rises: the shield is making its own secondaries.',
      'This effect is real and it is why aluminium is a poor cosmic-ray shield compared with hydrogen-rich materials. Note which of your materials shows it.',
    ),
    S(
      'Put the crew in it for a real mission',
      'Now the numbers mean something. Use the published mission profile and the measured deep-space dose rate.',
      [
        'Open **src/dose.py**. Convert deposited energy to dose, and scale to the deep-space rate measured by RAD, about 1.8 mSv per day on the cruise.',
        'Run a reference mission: 180 days out, 500 on the surface, 180 back.',
        'Report total crew dose with its uncertainty, against the 1 sievert career limit ESA uses.',
      ],
      'python -m src.dose',
      'A total dose for your habitat, which should land in the region of 1 sievert for a bare hull. Published estimates for this profile are about 1.01 Sv.',
      'The bare hull matches the RAD rate because you scaled it to RAD, so that number checks your mission sums, not your particle code: only the ratios between shields come from your transport. If a ratio looks wildly wrong, check your dose conversion before your transport.',
    ),
    S(
      'Spend the mass budget',
      'Every kilogram of shielding is a kilogram that does not fly. This is a constrained optimisation with a person on one side of it.',
      [
        'Open **src/shield.py**. Make shielding placeable: wall thickness, shelter thickness, and using stored water and supplies as shielding where they already are.',
        'Minimise total mass subject to the dose staying under a stated limit, using {{scipy.optimize}}.',
        'Plot dose against mass and mark where adding mass stops buying you anything.',
      ],
      'python -m src.shield',
      'A trade curve with a clear knee, and a recommended arrangement with its mass.',
      'Putting the water tanks around the shelter is usually worth more than thickening the whole hull. If your optimiser finds that by itself, it is working.',
    ),
    S(
      'Render the dose map and write it up',
      'The dose cloud through the habitat is the picture; the mass-dose curve is the result.',
      [
        'Finish **src/viewer.py**: volume-render the dose through the habitat, with the shelter and crew visible, and a toggle between arrangements.',
        'A short README: the mean-free-path check, the exponential validation, the 1/sqrt(N) halving from the third test, the mission dose against the published 1 Sv figure, and the mass-dose curve as the headline.',
        '**Limits**: simplified particle physics with no proper nuclear interaction model, one particle species, a static solar environment, and a simple geometry.',
      ],
      'python -m src.main',
      'A 3D dose cloud through the habitat with a toggle: 1.8 mSv/day everywhere for the bare hull, and for the recommended shield (all the stored water round the shelter, about 4.3 t more aluminium on the hull, 0.85 Sv for the mission) 1.62 in the hull and 1.18 in the shelter. And a README whose headline is the mass-dose trade curve.',
      'Be explicit that this is a teaching model, not a radiation transport code. Real work uses codes like GEANT4 or HZETRN with full nuclear physics in them.',
    ),
  ],
  done: [
    'The mean sampled path length equals 1/mu within statistical error: 19.97 mm against 20.',
    'With scattering off, the depth profile matches exp(-mu x) within the error bars, and the standard error halves when the particle count quadruples (3 passed).',
    'Behind 20 mm of aluminium the dose goes up once the hull makes secondaries, and past about 100 mm more aluminium buys nothing (4 passed).',
    'Mission dose for a crew who sleep in the shelter: about 0.937 ± 0.001 Sv, within a factor of two of the published ~1.01 Sv.',
    'The mass-dose curve identifies where more shielding stops helping, and the 3D dose cloud shows the recommended shield: 0.85 Sv for about 4.3 t.',
    'Go further (optional): the error map, with the standard error in every 1 mm cell of the wall and where the dose is too noisy to trust.',
  ],
  stuck: [
    ['Your numbers jump around from run to run', 'The seed changes, or there are too few particles. Fix the seed, use 20,000 or more, and read the standard error: it says how much wobble to expect.'],
    ['Dose rises with thickness from the very start', 'Your secondary production rate is far too high. Check it against the primary count.'],
    ['The optimiser puts all the mass in one place', 'You have no upper bound on local thickness. Add one, and check the dose constraint is actually binding.'],
  ],
};

/* ====================================================== n2p3 Build a Bridge That Doesn't Fall */
const BRIDGE_T1 = `import numpy as np
from src.truss import solve_truss

def test_single_bar_matches_hookes_law():
    # One bar along x, 2 m, area 1e-4 m2, E = 200 GPa, 10 kN pull.
    nodes = np.array([[0.0, 0.0, 0.0], [2.0, 0.0, 0.0]])
    u, forces = solve_truss(nodes, [(0, 1)], fixed=[0],
                            loads={1: np.array([10_000.0, 0.0, 0.0])}, E=200e9, A=1e-4)
    assert np.isclose(u[1][0], 1.0e-3, rtol=1e-10)      # exactly one millimetre
    assert np.isclose(forces[0], 10_000.0, rtol=1e-10)

def test_two_bar_triangle_matches_hand_calculation():
    # Supports at (0,0) and (4,0); apex at (2,3); 10 kN downward at the apex.
    nodes = np.array([[0.0, 0.0, 0.0], [4.0, 0.0, 0.0], [2.0, 3.0, 0.0]])
    _, forces = solve_truss(nodes, [(0, 2), (1, 2)], fixed=[0, 1],
                            loads={2: np.array([0.0, -10_000.0, 0.0])}, E=200e9, A=1e-4)
    assert np.allclose(forces, [-6009.25, -6009.25], rtol=1e-4)

def test_strain_energy_equals_half_the_work():
    nodes = np.array([[0.0, 0.0, 0.0], [4.0, 0.0, 0.0], [2.0, 3.0, 0.0]])
    bars = [(0, 2), (1, 2)]
    P = np.array([0.0, -10_000.0, 0.0])
    u, forces = solve_truss(nodes, bars, fixed=[0, 1], loads={2: P}, E=200e9, A=1e-4)
    work = 0.5 * float(P @ u[2])
    L = np.array([np.linalg.norm(nodes[b] - nodes[a]) for a, b in bars])
    energy = float(np.sum(forces ** 2 * L / (2 * 200e9 * 1e-4)))
    assert np.isclose(work, energy, rtol=1e-9)
`;

const BRIDGE_T3 = `import numpy as np
from src.modes import natural_frequencies, impulse_response

def test_parseval_holds():
    x = impulse_response(seconds=30.0, fs=200.0)
    X = np.fft.rfft(x)
    time_energy = np.sum(x ** 2)
    freq_energy = (np.abs(X[0]) ** 2 + np.abs(X[-1]) ** 2 + 2 * np.sum(np.abs(X[1:-1]) ** 2)) / len(x)
    assert abs(time_energy - freq_energy) / time_energy < 1e-12

def test_spectrum_peaks_match_the_eigenvalues():
    fs, seconds = 200.0, 30.0
    x = impulse_response(seconds=seconds, fs=fs)
    f = np.fft.rfftfreq(len(x), 1 / fs)
    mag = np.abs(np.fft.rfft(x))
    peaks = sorted(f[np.argsort(mag)[-3:]])
    for measured, computed in zip(peaks, natural_frequencies()[:3]):
        assert abs(measured - computed) < 2 / seconds        # within two bins of 1/T
`;

export const BRIDGE_GUIDE: Guide = {
  slug: 'build-a-bridge',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'pyvista'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/geometry.py', 'the bridge: nodes, members, supports'],
    ['src/truss.py', 'element stiffness, assembly, and the solve'],
    ['src/stress.py', 'utilisation against yield, and buckling'],
    ['src/traffic.py', 'trucks crossing, and the force envelope'],
    ['src/modes.py', 'natural frequencies, mode shapes and resonance'],
    ['src/fft.py', 'the measured spectrum, and Parseval as a check'],
    ['src/compare_ansys.py', 'your results against the commercial solver, in one table'],
    ['src/redesign.py', 'which change buys the most per kilogram'],
    ['src/viewer.py', '3D bridge with live deflection'],
    ['src/main.py', 'watch it load'],
    ['tests/test_bridge.py', 'the checks'],
  ],
  words: [
    ['FFT', 'the fast Fourier transform: turns a record of something moving into the frequencies it moved at'],
    ['Stiffness matrix', 'the matrix turning displacements into forces for the whole structure'],
    ['Assembly', 'adding each member small matrix into the right places in the big one'],
    ['Utilisation', 'stress divided by allowable stress; above 1 means failure'],
    ['Buckling', 'a slender member in compression folding sideways long before it yields'],
    ['Mode shape', 'a pattern the structure naturally moves in, each with its own frequency'],
  ],
  steps: [
    S(
      'Put a bridge on screen',
      'Draw it before you solve it. You will stare at this deflecting for the next three weeks.',
      [
        'Make the files above, then open **src/geometry.py** and define a truss bridge: a deck line of nodes, a top chord, diagonals, and supports at both ends.',
        'Open **src/viewer.py** and draw it in 3D as tubes, with the supports marked.',
        'Open **src/main.py**, import the scene, and run it.',
      ],
      'python -m src.main',
      'A 3D bridge you can orbit. Nothing is loaded yet and nothing moves.',
      'Build the geometry from a loop over panel positions rather than typing coordinates. You will want to change the span and the panel count repeatedly.',
    ),
    S(
      'Do the two hand calculations, then write them as tests',
      'A single bar and a triangle. Both are exact, and together they catch almost every mistake you can make in assembly.',
      [
        'On paper: a bar of length L, area A, modulus E, pulled by force F stretches by **F L / (E A)**. Work it out for 2 m of steel, 1e-4 m², 200 GPa, 10 kN.',
        'On paper: two bars from (0,0) and (4,0) meeting at (2,3), with 10 kN hanging at the apex. Resolve the forces at the joint and find the force in each bar.',
        'Paste the tests below and run them.',
      ],
      'python -m pytest -q tests/test_bridge.py',
      'A red **ModuleNotFoundError** for src.truss, and two numbers on paper.',
      'VERIFIED: the bar stretches exactly 1.0 mm, and each member of the triangle carries 6009.25 N in compression. If your triangle forces are positive, you have tension where there should be compression: check which way the load points.',
      BRIDGE_T1,
    ),
    S(
      'Assemble and solve',
      'This is the core idea of finite elements: the whole structure is just the sum of many small, identical pieces.',
      [
        'Open **src/truss.py**. For a bar between two nodes, build its 6x6 stiffness from the direction cosines and E A / L.',
        'Assemble into a sparse global matrix, apply the supports by removing their rows and columns, solve, and recover member forces.',
        'Run the checks, then load your bridge with its own weight and watch it sag.',
      ],
      'python -m pytest -q tests/test_bridge.py && python -m src.main',
      '**3 passed**, and a bridge that sags by millimetres under its own weight. Add an exaggeration slider so you can actually see it.',
      'The energy check is the valuable one: it tests assembly, boundary conditions and force recovery all at once, and it passes only if all three agree.',
    ),
    S(
      'Find out which member is working hardest',
      'A force is not a verdict. Utilisation is, and compression members have a second way to fail.',
      [
        'Open **src/stress.py**. Stress is force over area; utilisation is stress over allowable stress for your material, cited.',
        'Add Euler buckling for compression members and flag it separately from yielding.',
        'Colour the members in the 3D view by utilisation and name the worst five.',
      ],
      'python -m src.main',
      'A bridge coloured from green to red, with the hardest-working members obvious and the buckling-critical ones flagged separately.',
      'Slender compression members usually buckle long before they yield. Reporting only yield utilisation makes your bridge look safer than it is.',
    ),
    S(
      'Drive trucks across it',
      'A static load is one answer. A moving load gives you an envelope, which is what a real design is checked against.',
      [
        'Open **src/traffic.py**. Move a truck load across the deck one position at a time and solve at each.',
        'Record, for every member, the maximum and minimum force it ever sees: that is the envelope.',
        'Animate it in 3D, with the colours changing as the truck crosses.',
      ],
      'python -m src.traffic',
      'Members that swing between tension and compression as the truck passes, and an envelope that is worse than any single static case.',
      'Some members reverse sign entirely. Those are the ones that fail by fatigue in real bridges, and your envelope is how you spot them.',
    ),
    S(
      'Find the frequencies the bridge wants to move at',
      'Now the eigenvalue problem stops being a library call and becomes the reason a bridge can tear itself apart.',
      [
        'Open **src/modes.py**. Build a lumped mass matrix and solve K phi = omega² M phi.',
        'Report the lowest three natural frequencies and animate each mode shape in 3D.',
        'Sanity-check the first frequency against the rough rule of thumb for a structure of this size.',
      ],
      'python -m src.modes',
      'Three mode shapes you can watch: usually a vertical bend, a sideways sway, and a twist.',
      'If your frequencies come out in the hundreds of hertz, your mass matrix is too light. Include the deck mass, not just the steel.',
    ),
    S(
      'Shake it at exactly the wrong rhythm',
      'The Tacoma lesson, in your own code: a small load at the right frequency beats a large load at the wrong one.',
      [
        'Drive the structure with a small oscillating load, sweeping the driving frequency across your first three modes.',
        'Plot response amplitude against driving frequency: you should get sharp peaks exactly at the natural frequencies.',
        'Add damping and watch the peaks flatten. Report the amplitude at resonance for several damping ratios.',
      ],
      'python -m src.modes',
      'A response curve with sharp peaks at your computed natural frequencies, and a bridge visibly twisting itself apart at the worst one.',
      'The amplitude at resonance is set almost entirely by damping. That is why real bridges have dampers bolted to them, and why Tacoma had almost none.',
    ),
    S(
      'Find the same frequencies again, from the signal alone',
      'You computed the natural frequencies from the matrix. Now measure them the way an engineer on site does, from a record of the bridge moving.',
      [
        'Hit the bridge once, record one point vertically for thirty seconds, and write that out as a time series.',
        'Take the FFT of the record, plot amplitude against frequency, and read off the peaks.',
        'Compare each measured peak with the eigenvalue you computed earlier and report the difference as a percentage.',
      ],
      'python -m src.fft',
      'A spectrum whose peaks sit on top of the natural frequencies you computed from the stiffness matrix.',
      'VERIFIED by construction: sampling for T seconds gives a frequency resolution of exactly 1/T, so a thirty-second record resolves 0.0333 Hz, and sampling at 200 Hz can only represent frequencies below 100 Hz. Check Parseval too: the sum of squares in time equals the sum of squares in frequency divided by N, to machine precision.',
      BRIDGE_T3,
    ),
    S(
      'Check yourself against Ansys',
      'Your solver agrees with your hand calculations. The next question is whether it agrees with the software an engineering office would have used, and that is a different test.',
      [
        'Install Ansys Student and rebuild the same truss in Mechanical: same geometry, same material, same supports, same loads.',
        'Compare member forces, the largest displacement and the first three natural frequencies against your own solver, and tabulate the differences as percentages.',
        'Explain every difference above a percent. Element formulation, self-weight and how the supports are modelled are the usual three culprits.',
      ],
      'python -m src.compare_ansys',
      'A side-by-side table of your results and Ansys results, with the differences in a third column.',
      'VERIFIED from the Ansys student licence terms: it is free for a year and limited to 128,000 nodes or elements for structural models, which is far more than this truss needs. Do this after your own solver works, never instead of writing it. The skill being built is reconciling two independent implementations, which is what verification means in industry.',
    ),
    S(
      'Redesign it, and write it up',
      'The useful output is not that it fails, but what to change first.',
      [
        'Open **src/redesign.py**. Strengthen each member in turn by a fixed amount and recompute the failure load.',
        'Rank by improvement per kilogram added, and check whether fixing the best one simply moves failure elsewhere.',
        'README: both hand calculations, the energy check, the force envelope, the natural frequencies, the resonance curve, and the redesign table.',
        '**Limits**: axial members only with no bending, static and harmonic loading rather than a real wind model, idealised joints.',
      ],
      'python -m src.redesign',
      'A ranked redesign table, with a note on where failure moves to once you fix the worst member.',
      'That relocation is the engineering insight. Strengthening one member usually just promotes the next one, and your table should show it.',
    ),
  ],
  done: [
    'A single bar reproduces F L / (E A) exactly: 1.0 mm for the test case.',
    'The two-bar triangle gives 6009.25 N of compression in each member.',
    'Strain energy equals half the work done, to 1e-9.',
    'The moving-load envelope is worse than any single static case, and sign reversals are identified.',
    'The driven response peaks at the computed natural frequencies, and flattens with damping.',
  ],
  stuck: [
    ['The solve says the matrix is singular', 'The structure is a mechanism: not enough supports or diagonals. Count your constraints against your degrees of freedom.'],
    ['Deflections come out in metres', 'A units error, almost always millimetres mixed with metres, or E entered in MPa instead of Pa.'],
    ['No resonance peak appears', 'Your frequency sweep is too coarse to land on the peak. Refine it around each natural frequency.'],
  ],
};

/* ====================================================== n2p4 Ambulance Rush */
const AMB_T1 = `import numpy as np
from src.heap import BinaryHeap
from src.graph import dijkstra

def test_heap_pops_in_order():
    h = BinaryHeap()
    for v in [5, 1, 9, 3, 7]:
        h.push(v, str(v))
    assert [h.pop()[0] for _ in range(5)] == [1, 3, 5, 7, 9]

def test_dijkstra_matches_scipy():
    from scipy.sparse import csr_matrix
    from scipy.sparse.csgraph import dijkstra as sp_dijkstra
    rng = np.random.default_rng(0)
    for _ in range(100):
        n = 40
        A = rng.random((n, n))
        A[A < 0.88] = 0.0
        np.fill_diagonal(A, 0.0)
        assert np.allclose(dijkstra(A, source=0), sp_dijkstra(csr_matrix(A), indices=0), equal_nan=True)

def test_steady_state_two_ways():
    from src.traffic import steady_state_eigen, steady_state_simulated
    # Two-state road: open/closed, with given switching probabilities.
    P = np.array([[0.95, 0.05], [0.30, 0.70]])
    a = steady_state_eigen(P)
    b = steady_state_simulated(P, steps=2_000_000, seed=3)
    assert np.allclose(a.sum(), 1.0, atol=1e-12)
    assert np.allclose(a, b, atol=2e-3)   # a 2,000,000-step run wobbles by about 0.0006, so 1e-3 would fail some correct code
`;

export const AMB_GUIDE: Guide = {
  slug: 'ambulance-rush',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'pyvista', 'osmnx'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/city.py', 'the street network and the 3D scene'],
    ['src/heap.py', 'your own binary heap'],
    ['src/graph.py', 'Dijkstra, written by hand'],
    ['src/traffic.py', 'road states as a Markov chain'],
    ['src/night.py', 'the discrete event simulation: calls, crews, hospitals'],
    ['src/stations.py', 'where to park them, judged on 500 nights'],
    ['src/dispatch.py', 'Go further: two smarter dispatch policies'],
    ['src/main.py', 'watch a night'],
    ['tests/test_amb.py', 'the checks'],
  ],
  words: [
    ['Priority queue', 'a structure that always hands you the smallest item next; what makes Dijkstra fast'],
    ['Discrete event simulation', 'jumping from one thing happening to the next rather than ticking a clock'],
    ['Poisson arrivals', 'events happening independently at a steady average rate, which is how emergency calls behave'],
    ['Coverage', 'whether, right now, there is a free crew close enough to reach a new call in time'],
    ['Eight minutes', 'the response-time target most services are measured against for life-threatening calls'],
  ],
  steps: [
    S(
      'Put the city on screen',
      'A map first. Everything in this project is a decision about where things are.',
      [
        'Make the files above, then open **src/city.py**. Load a street network with osmnx for a city you know, or generate a grid of roads if you are offline.',
        'Draw it in 3D: roads as lines, a few hospitals, and six ambulance stations.',
        'Put an ambulance at each station and run it.',
      ],
      'python -m src.main',
      'A 3D city at night: roads, hospitals, and six ambulances parked and waiting. Nothing has happened yet.',
      'Keep the network small to start, a few thousand nodes. You will run Dijkstra on it thousands of times per simulated night.',
    ),
    S(
      'Write your own heap and Dijkstra, and check them',
      'Dijkstra without a priority queue is quadratic. Writing the heap yourself is how you learn that the data structure is the algorithm.',
      [
        'Open **tests/test_amb.py**, paste the code below, and run it.',
        'Open **src/heap.py**. Write a {{BinaryHeap}} with push and pop, maintaining the heap property by sifting up and down.',
        'Open **src/graph.py**. Write {{dijkstra(adjacency, source)}} using it.',
      ],
      'python -m pytest -q tests/test_amb.py',
      '**2 passed, 1 failed**: your Dijkstra matches SciPy exactly on 100 random graphs; the third test needs {{src.traffic}}, which is step 4. Run {{-k "heap or dijkstra"}} to see only the two.',
      'Use lazy deletion: push the improved distance and skip any node you have already finalised. A proper decrease-key is a bigger job than it is worth here.',
      AMB_T1,
    ),
    S(
      'Make travel time depend on the road and the hour',
      'Distance is not time. This is the step where the map stops lying to you.',
      [
        'Give each road a speed by type, and a multiplier by hour of day.',
        'Compute travel time from every station to everywhere, and colour the city by reachable-within-eight-minutes.',
        'Look at the holes.',
      ],
      'python -m src.main',
      'A 3D city with a glowing region around each station and dark gaps between them. The gaps are the project.',
      'Compute the eight-minute region once per hour-of-day and cache it. Recomputing it inside the simulation loop will make a night take minutes instead of seconds.',
    ),
    S(
      'Make the traffic uncertain',
      'A road is not simply fast or slow. It switches, and the long-run fraction of time it spends in each state is an eigenvector.',
      [
        'Open **src/traffic.py**. Model each major road as a two-state Markov chain, free-flowing or congested, with transition probabilities.',
        'Write {{steady_state_eigen}} and {{steady_state_simulated}} and require them to agree to 2e-3.',
        'Use the steady state to compute expected travel time, and compare it with the free-flow time.',
      ],
      'python -m pytest -q tests/test_amb.py',
      '**3 passed**. The eigenvector and the long simulation agree, which means your chain is right.',
      'The eigenvector you want is the one for eigenvalue 1 of the transposed matrix, normalised to sum to one. Negative entries mean you took the wrong one.',
    ),
    S(
      'Run a night',
      'Now it becomes a simulation rather than a map. Calls arrive, crews commit, and the next call does not care that you are busy.',
      [
        'Open **src/night.py**. Generate calls as a Poisson process with a rate that varies by hour, at locations weighted by population.',
        'When a call arrives: pick a crew, travel, treat for a sampled time, transport to a hospital, then return to station.',
        'Run one night in 3D and watch it.',
      ],
      'python -m src.main',
      'Calls flashing red across the city, ambulances moving along real roads, and the moment when all six are committed and a new call has to wait.',
      'That waiting moment is the heart of the problem. Note the first time it happens in your run; it will drive everything in the next two steps.',
    ),
    S(
      'Compare dispatch policies',
      'Sending the nearest crew is the obvious answer and it is not the best one, which is the interesting part.',
      [
        'You already have {{nearest}} from step 5, and {{night_figures}}, {{interval}} and {{compare}} in **stations.py** from step 6.',
        'Open **src/dispatch.py**. Write two more policies: send the nearest unless it would leave a region uncovered; and one that weighs the expected cost of the next call.',
        'Run all three with {{compare}} over the same 500 seeded nights, with the old stations, and compare each with {{nearest}} night by night.',
      ],
      'python -m src.dispatch',
      'VERIFIED: fraction within eight minutes **0.459**, **0.462** and **0.464** (each ± 0.008); paired against nearest, the best rule adds **+0.0046 ± 0.0030**. With the new stations from step 6 the gain is gone: **+0.0035 ± 0.0040**.',
      'Report the 95th percentile as well as the mean. A service with a good average and a terrible tail is a service that loses people.',
    ),
    S(
      'Decide where to park them',
      'Dispatch is what you do with the ambulances. Placement is the decision you make once and live with.',
      [
        'Open **src/stations.py**. Greedy: place one station where it most improves eight-minute coverage, then repeat.',
        'Exhaustive for a small case (say 3 stations among 12 candidates) and report the gap between greedy and the true optimum.',
        'Run the same 500 seeded nights with nearest dispatch, old stations and new, and report the improvement night by night, with intervals.',
      ],
      'python -m src.stations',
      'VERIFIED: greedy covers **95.5%** of people against **84.4%** now, with a measured gap of **4.72 points** on the small case. On the same 500 nights the eight-minute fraction rises from **0.459** to **0.567**: paired, **+0.108 ± 0.008**.',
      'Greedy is often very close for coverage problems, but "often" is not "always", and reporting the measured gap is the honest version of that sentence.',
    ),
    S(
      'Watch the holes close, and write it up',
      'The response-time distribution and the station recommendation are the deliverable. Then you see them work.',
      [
        'Save the coverage map before and after, and the response-time curve for old and new stations.',
        'Park the crews at the new stations in **main.py** and watch the same night again.',
        'A short README: Dijkstra validated against SciPy, the Markov steady state agreeing two ways, the station study with its optimality gap and 500-night result, and **Limits**: no hospital capacity, a single call priority, simplified traffic, made-up arrival rates.',
      ],
      'python -m src.main',
      'VERIFIED: the same night in the same city with the crews parked better: **2,178 → 2,349** junctions within eight minutes, and seed 17\'s 95th percentile down from **40.3** to **29.1 min**. A README whose headline is the eight-minute fraction, **56.7% ± 0.8%**, with the 95th percentile, **21.7 ± 0.8 min**, next to it.',
      'Say clearly which city and which data. A coverage result is about one place, and quoting it without the place is meaningless.',
    ),
  ],
  done: [
    'Your Dijkstra matches SciPy on 100 random graphs exactly.',
    'The Markov steady state from the eigenvector matches long simulation to 2e-3.',
    'Station placement reports a measured optimality gap against exhaustive search.',
    'Old and new stations are compared on identical 500 nights, night by night, with confidence intervals.',
    'The eight-minute fraction is reported with its 95th percentile.',
    'Go further: dispatch policies: three dispatch policies are compared on the same 500 nights.',
  ],
  stuck: [
    ['A night takes minutes to simulate', 'You are recomputing shortest paths inside the loop. Precompute travel times from every station and cache by hour.'],
    ['Go further: dispatch policies: every policy gives the same answer', 'Your call rate is too low for the crews ever to be busy. Raise it until contention happens.'],
    ['The steady state has negative entries', 'You took the wrong eigenvector. Use the transposed matrix, eigenvalue 1, normalised to sum to one.'],
  ],
};

export const GUIDES_V3_STAGE2: Record<string, Guide> = {
  n2p1: SUB_GUIDE,
  n2p2: SHIELD_GUIDE,
  n2p3: BRIDGE_GUIDE,
  n2p4: AMB_GUIDE,
};
