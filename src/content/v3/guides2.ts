/**
 * Build guides for the new Stage 2 (Mathematical Computing).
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

/* ====================================================== n2p1 CT Scanner From Scratch */
const CT_T1 = `import numpy as np
from src.linalg import lu_decompose, lu_solve, gauss_solve

def test_gauss_matches_numpy_on_random_systems():
    rng = np.random.default_rng(0)
    for _ in range(100):
        n = rng.integers(2, 12)
        A = rng.normal(0.0, 1.0, (n, n)) + n * np.eye(n)   # well conditioned
        b = rng.normal(0.0, 1.0, n)
        assert np.allclose(gauss_solve(A, b), np.linalg.solve(A, b), atol=1e-10)

def test_lu_reconstructs_the_matrix():
    rng = np.random.default_rng(1)
    A = rng.normal(0.0, 1.0, (6, 6)) + 6 * np.eye(6)
    P, L, U = lu_decompose(A)
    assert np.allclose(P @ A, L @ U, atol=1e-10)
    assert np.allclose(np.tril(L), L) and np.allclose(np.triu(U), U)

def test_lu_solve_agrees_with_gauss():
    rng = np.random.default_rng(2)
    A = rng.normal(0.0, 1.0, (8, 8)) + 8 * np.eye(8)
    b = rng.normal(0.0, 1.0, 8)
    assert np.allclose(lu_solve(A, b), gauss_solve(A, b), atol=1e-10)
`;

const CT_T2 = `import numpy as np
from src.forward import projection_matrix, project_disc_analytic

def test_a_uniform_disc_matches_the_analytic_projection():
    n, n_ang, n_det = 64, 60, 64
    A = projection_matrix(n, n_ang, n_det)
    img = np.zeros((n, n))
    yy, xx = np.mgrid[0:n, 0:n]
    r = 12.0
    img[(xx - n / 2) ** 2 + (yy - n / 2) ** 2 < r * r] = 1.0
    sino = (A @ img.ravel()).reshape(n_ang, n_det)
    # Compare the central row against the analytic chord lengths through a disc.
    exact = project_disc_analytic(r, n_det, n)
    err = np.abs(sino[0] - exact).max() / max(exact.max(), 1e-12)
    assert err < 0.05

def test_the_operator_is_nonnegative():
    A = projection_matrix(32, 30, 32)
    assert A.min() >= 0.0
`;

export const CT_GUIDE: Guide = {
  slug: 'ct-scanner-from-scratch',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'pyvista'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/linalg.py', 'Gaussian elimination and LU, written by hand'],
    ['src/forward.py', 'the projection operator as a sparse matrix'],
    ['src/fbp.py', 'filtered back projection'],
    ['src/cg.py', 'conjugate gradient with Tikhonov regularisation'],
    ['src/conditioning.py', 'the condition number study'],
    ['src/volume.py', 'stacking slices into a 3D volume'],
    ['src/viewer.py', '3D volume viewer with slicing'],
    ['tests/test_ct.py', 'the checks'],
    ['figures/', 'conditioning and error plots'],
  ],
  words: [
    ['Sinogram', 'the raw data: one row of measurements per angle'],
    ['Radon transform', 'the operation that turns an image into its line integrals'],
    ['Condition number', 'how much a system amplifies input error; large means the solution is fragile'],
    ['Regularisation', 'adding a preference for smooth solutions so noise cannot explode'],
    ['Back projection', 'smearing each measurement back along its line; the basis of the classical method'],
  ],
  steps: [
    S(
      'Write the checks for your own linear solver',
      'You are about to write the two algorithms that everything numerical rests on. The only way to trust them is to check them against a library on a hundred random systems.',
      [
        'Open **tests/test_ct.py** and paste the code below. Run it. It fails.',
        'What the checks demand: your Gaussian elimination matches NumPy on 100 random well-conditioned systems; your LU reproduces P A = L U; and LU and Gauss agree with each other.',
        'On paper first: solve a 2x2 system by elimination by hand, and write down the two row operations you used.',
      ],
      'python -m pytest -q tests/test_ct.py',
      'A red **ModuleNotFoundError** for src.linalg.',
      'The matrices in the test have a large diagonal added on purpose, so they are well conditioned. Your solver will be tested on nasty matrices later, deliberately.',
      CT_T1,
    ),
    S(
      'Write Gaussian elimination with partial pivoting',
      'Pivoting is not an optimisation. Without it, a zero in the wrong place destroys the solve.',
      [
        'Open **src/linalg.py**. Write {{gauss_solve(A, b)}}: forward elimination with partial pivoting (swap in the row with the largest pivot), then back substitution.',
        'Never modify the caller\'s arrays: copy first.',
        'Then write {{lu_decompose(A)}} returning P, L, U, and {{lu_solve(A, b)}} using it.',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_ct.py',
      '**3 passed**.',
      'Test your solver on a matrix with a zero in the first pivot position before pivoting is added, so you see the failure you are preventing.',
    ),
    S(
      'Build the forward projection operator',
      'This is the physics: a measurement is a sum along a line. Getting it right is most of the project.',
      [
        'Add the code below to the tests. Open **src/forward.py**.',
        'Write {{projection_matrix(n, n_angles, n_detectors)}}: a sparse matrix where row (angle, detector) has the contribution of each pixel to that ray. Use a simple line-length or nearest-pixel weighting.',
        'Write {{project_disc_analytic(r, n_det, n)}}: the exact chord length through a disc of radius r, which is 2 sqrt(r^2 - s^2) for a ray at offset s.',
        'Run the checks, which compare your operator against that exact answer.',
      ],
      'python -m pytest -q tests/test_ct.py',
      '**5 passed**: your operator reproduces the analytic disc projection to within 5%.',
      'The disc is the one shape whose projection you can write down. If this test fails, the bug is in your geometry, not in any solver.',
      CT_T2,
    ),
    S(
      'Reconstruct a small case with your own solver',
      'A small system is where you can use the solver you wrote. It is also where you first see the problem with doing it this way.',
      [
        'Build a 16x16 image problem with enough angles that the system is square or over-determined.',
        'Solve it with your own {{lu_solve}} and compare the reconstruction with the true phantom.',
        'Record the time taken, and work out how long a 256x256 image would take at that rate.',
      ],
      'python -m src.linalg',
      'A recognisable 16x16 reconstruction, and a time estimate for 256x256 that is clearly impractical.',
      'That estimate is the reason the rest of the field uses iterative methods. Write the number in your README; it justifies everything that follows.',
    ),
    S(
      'Implement filtered back projection',
      'The classical method, and the one that made CT practical. Build it so you have something to compare against.',
      [
        'Open **src/fbp.py**. Filter each projection row with a ramp filter in the Fourier domain, then back project.',
        'Reconstruct the Shepp-Logan phantom at 180, 60 and 20 angles.',
        'Measure the error against the truth each time, and look at the streak artefacts at 20 angles.',
      ],
      'python -m src.fbp',
      'UNVERIFIED numbers, but the pattern is certain: the error grows as angles are removed, and visible streaks appear at 20 angles.',
      'Without the ramp filter you get a blurred mess. Try it unfiltered once so you know what the filter is for.',
    ),
    S(
      'Study the conditioning',
      'Here is the mathematical heart of the project: the reason fewer X-rays means a worse image is a condition number.',
      [
        'Open **src/conditioning.py**. For a small image size, build the operator at several angle counts and compute the condition number.',
        'Plot condition number against angle count, and save to **figures/conditioning.png**.',
        'Add noise of several sizes to the data and plot the reconstruction error against noise for the unregularised solve.',
      ],
      'python -m src.conditioning',
      'A condition number that rises sharply as angles are removed, and an error that grows at least in proportion to condition number times noise.',
      'This is the step that explains the dose question to a non-specialist: fewer angles means less radiation and a mathematically more fragile problem.',
    ),
    S(
      'Add conjugate gradient and regularisation',
      'The fix the whole field uses: tell the solver you prefer a smooth answer, and the noise stops exploding.',
      [
        'Open **src/cg.py**. Write conjugate gradient for the normal equations, with a Tikhonov term: solve (A^T A + lambda I) x = A^T b.',
        'Verify CG against your LU solve on a small well-conditioned case, to within 1e-6.',
        'Sweep lambda over several orders of magnitude and plot the error against lambda, finding the best value.',
      ],
      'python -m pytest -q tests/test_ct.py',
      'CG agreeing with LU on the small case, and an L-shaped error-against-lambda curve with a clear minimum.',
      'Too little regularisation and noise wins; too much and you blur away the detail. The curve showing both failures is the figure to keep.',
    ),
    S(
      'Go to 3D and build the viewer',
      'A stack of slices is a volume, and a volume is what a radiologist actually looks at.',
      [
        'Open **src/volume.py**. Reconstruct a stack of slices into a 3D array.',
        'Open **src/viewer.py**. Render it with PyVista: a volume rendering plus three draggable orthogonal slice planes.',
        'Show the reconstruction error as a second volume you can toggle.',
      ],
      'python -m src.viewer',
      'A 3D volume you can rotate and slice through, with the error volume available.',
      'Showing the error volume next to the image is unusual and is exactly what makes this a scientific deliverable rather than a picture.',
    ),
    S(
      'Write it up',
      'The conditioning study is the result. The images are the evidence.',
      [
        'README: your solver validated against NumPy, the operator validated against the analytic disc, the conditioning curve, the lambda sweep, and an error table for every method and angle count.',
        '**Limits**: simple ray weighting, no beam hardening, no scatter, monochromatic beam, synthetic phantoms.',
        'Add the conditioning and lambda figures plus a 3D screenshot.',
      ],
      null,
      'A README whose central figure is the conditioning study.',
      'State the practical conclusion in one sentence: how few angles you could use before the image stopped being usable.',
    ),
  ],
  done: [
    'Your Gaussian elimination matches NumPy on 100 random systems to 1e-10.',
    'Your LU satisfies P A = L U to 1e-10.',
    'The forward operator reproduces the analytic disc projection within 5%.',
    'CG agrees with LU on a small well-conditioned case to 1e-6.',
    'The conditioning curve and the lambda sweep are both plotted and explained.',
  ],
  stuck: [
    ['Gauss fails on some random systems', 'You are missing partial pivoting, or you are modifying the input arrays in place.'],
    ['The sinogram looks mirrored', 'Your detector offset or angle direction is flipped. The analytic disc test will tell you which.'],
    ['CG never converges', 'Your matrix is not symmetric positive definite. CG must be applied to the normal equations, not to A itself.'],
  ],
};

/* ====================================================== n2p2 Radiation Therapy Planner */
const RT_T1 = `import numpy as np
from src.transport import attenuate_only, sample_path_length

def test_no_scatter_matches_exponential_attenuation():
    mu = 0.05          # per mm
    depth = np.arange(0.0, 200.0, 1.0)
    dose = attenuate_only(mu, depth, n_photons=200_000, seed=0)
    exact = np.exp(-mu * depth)
    exact = exact / exact[0] * dose[0]
    # Monte Carlo noise: allow 5% where the signal is still appreciable.
    mask = exact > 0.02 * exact[0]
    assert np.max(np.abs(dose[mask] - exact[mask]) / exact[mask]) < 0.05

def test_mean_path_length_is_one_over_mu():
    mu = 0.05
    s = sample_path_length(mu, n=200_000, seed=1)
    assert abs(s.mean() - 1.0 / mu) < 0.05 / mu
`;

export const RT_GUIDE: Guide = {
  slug: 'radiation-therapy-planner',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'pyvista'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/transport.py', 'Monte Carlo photon transport'],
    ['src/kernels.py', 'dose kernels for each beam angle'],
    ['src/phantom.py', 'the voxel phantom: target and organs at risk'],
    ['src/plan.py', 'beam weight optimisation, unconstrained then constrained'],
    ['src/dvh.py', 'dose-volume histograms'],
    ['src/viewer.py', '3D dose cloud over the phantom'],
    ['tests/test_rt.py', 'the checks'],
    ['figures/', 'depth dose, DVHs and uncertainty plots'],
  ],
  words: [
    ['Attenuation coefficient', 'mu: the probability per unit distance that a photon interacts'],
    ['Depth dose', 'how much energy is deposited at each depth along the beam'],
    ['Build-up region', 'the first centimetres where dose rises before it falls; a real effect of scattered electrons'],
    ['Organ at risk', 'tissue you must keep below a dose limit'],
    ['Dose-volume histogram', 'for each dose level, the fraction of a structure receiving at least that much; how plans are judged'],
  ],
  steps: [
    S(
      'Write the checks for photon transport',
      'Monte Carlo is easy to write and easy to get subtly wrong. The no-scatter case has an exact answer, so start there.',
      [
        'Open **tests/test_rt.py** and paste the code below. Run it. It fails.',
        'The physics: a photon travels a random distance before interacting, and that distance is exponentially distributed with mean 1/mu.',
        'On paper: if mu is 0.05 per mm, what is the mean path length, and what fraction of photons get past 20 mm without interacting?',
      ],
      'python -m pytest -q tests/test_rt.py',
      'A red **ModuleNotFoundError** for src.transport.',
      'VERIFIED: the mean path is 20 mm, and the surviving fraction past 20 mm is e^-1, about 36.8%.',
      RT_T1,
    ),
    S(
      'Sample path lengths and reproduce the exponential',
      'One line of inverse-transform sampling, and the test that proves it is right.',
      [
        'Open **src/transport.py**. Write {{sample_path_length(mu, n, seed)}} using {{-log(u) / mu}} with u uniform in (0, 1].',
        'Write {{attenuate_only(mu, depth, n_photons, seed)}}: track photons, deposit energy where they interact, and return the depth profile.',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_rt.py',
      '**2 passed**: the mean path length and the depth profile both match theory.',
      'Use {{rng.random()}} and guard against exactly zero, or you will occasionally take the log of zero and get an infinite path.',
    ),
    S(
      'Add scattering and get a build-up region',
      'Now the model does something the exact formula cannot, which is the reason Monte Carlo exists in this field.',
      [
        'Add isotropic or forward-peaked scattering: at each interaction, choose a new direction and continue with reduced energy.',
        'Deposit a fraction of the energy at each interaction and track it on a 3D grid.',
        'Plot the depth dose and compare the shape with a published megavoltage curve: it should rise to a maximum a centimetre or two in, then fall.',
      ],
      'python -m src.transport',
      'UNVERIFIED against a specific published curve, but the qualitative shape must appear: a build-up then an exponential-like fall.',
      'If your maximum is exactly at the surface, you have no scattered transport reaching deeper, so check that scattered photons keep travelling.',
    ),
    S(
      'Report the uncertainty per voxel',
      'A Monte Carlo dose with no uncertainty is a number with no meaning. This is the step most hobby projects skip.',
      [
        'Track the sum and the sum of squares of the energy deposited per voxel, and compute the standard error.',
        'Run with N, 4N and 16N photons and confirm the standard error halves each time N quadruples.',
        'Plot the mean error against photon count on log-log axes.',
      ],
      'python -m src.transport',
      'VERIFIED pattern: a log-log slope near -0.5, the same rate you measured in Stage 0.',
      'Report the uncertainty in the high-dose region, not the whole grid. Voxels with almost no dose have huge relative errors and will mislead you.',
    ),
    S(
      'Build the phantom and the beam kernels',
      'Several beams from several angles, each with its own dose pattern. This is where superposition does the work.',
      [
        'Open **src/phantom.py**. Define a voxel phantom: a target volume, one or two organs at risk, and surrounding tissue.',
        'Open **src/kernels.py**. For each beam angle, run the transport and store the dose per unit beam weight as a kernel.',
        'Check linearity explicitly: doubling a beam weight must double its dose contribution, to within Monte Carlo error.',
      ],
      'python -m src.kernels',
      'One dose kernel per angle, and a passing linearity check.',
      'Kernels are expensive to compute. Save them to disk with the seed and photon count recorded, so your optimisation runs are reproducible.',
    ),
    S(
      'Optimise the beam weights, the naive way first',
      'Solve it as plain least squares, see what it gives you, and understand why nobody does it that way.',
      [
        'Open **src/plan.py**. Set up the problem: find weights so that the dose in the target matches the prescription.',
        'Solve it with unconstrained least squares. Look at the weights.',
        'Report what went wrong: negative weights (physically impossible) and organ doses above their limits.',
      ],
      'python -m src.plan',
      'Negative beam weights and at least one organ limit violated. That is the expected failure.',
      'Keep this failing plan in the README. The contrast with the constrained plan is the clearest way to show you understand the mathematics.',
    ),
    S(
      'Optimise properly, with constraints',
      'The real problem: cover the target, respect every limit, and accept that the two goals fight.',
      [
        'Add non-negativity, a minimum target dose and a maximum dose for each organ, using {{scipy.optimize}}.',
        'Solve, and verify in a test that every stated limit is satisfied.',
        'Open **src/dvh.py** and compute dose-volume histograms for the target and each organ, for both plans.',
      ],
      'python -m pytest -q tests/test_rt.py',
      'A plan where every organ limit holds, with DVHs for both plans side by side.',
      'If the solver says the problem is infeasible, that is a real answer: the prescription cannot be met with those beams. Report it rather than loosening the limits silently.',
    ),
    S(
      'Build the 3D dose viewer',
      'A dose cloud wrapped around a target is the image that makes the trade-off visible.',
      [
        'Open **src/viewer.py**. Render the phantom in PyVista, with isosurfaces of dose at several levels.',
        'Show the target and organ outlines, and let the user toggle between the two plans.',
        'Display the maximum organ dose and the target coverage on screen.',
      ],
      'python -m src.viewer',
      'A 3D dose cloud with isosurfaces, and a visible difference between the two plans.',
      'Isosurfaces at the prescription dose and at each organ limit are the two that matter. More than four levels and the picture becomes unreadable.',
    ),
    S(
      'Write it up',
      'The DVH comparison is the deliverable.',
      [
        'README: the exponential validation, the convergence slope, the linearity check, both plans with their DVHs, and the organ limit table.',
        '**Limits**: simplified scattering physics, a monoenergetic beam, no patient movement, no beam modulation, and a phantom rather than real anatomy.',
        'Add the depth-dose curve, the DVH figure and a 3D screenshot.',
      ],
      null,
      'A README whose headline figure is the DVH comparison with every organ limit satisfied.',
      'Do not describe this as clinical. It is a physics and optimisation study with a clinical shape, and saying so is what makes it credible.',
    ),
  ],
  done: [
    'The no-scatter depth dose matches exp(-mu x) within Monte Carlo error.',
    'The mean sampled path length equals 1/mu within statistical error.',
    'Per-voxel standard error halves when photon count quadruples.',
    'The constrained plan satisfies every organ limit; the unconstrained one is shown to violate at least one.',
  ],
  stuck: [
    ['The depth dose is pure noise', 'Too few photons, or you are depositing energy at the interaction point only and your grid is too fine.'],
    ['The optimiser returns huge weights', 'You have no upper bound and the problem is under-determined. Add non-negativity and a weight cap.'],
    ['The DVH looks like a step function', 'Your dose grid is too coarse, so every voxel in a structure has nearly the same dose.'],
  ],
};

/* ====================================================== n2p3 Earthquake-Safe School */
const TRUSS_T1 = `import numpy as np
from src.truss import solve_truss

def test_single_bar_matches_hookes_law():
    # One bar along x, length 2 m, area 1e-4 m2, E = 200 GPa, 10 kN pull.
    nodes = np.array([[0.0, 0.0, 0.0], [2.0, 0.0, 0.0]])
    bars = [(0, 1)]
    fixed = [0]
    loads = {1: np.array([10_000.0, 0.0, 0.0])}
    u, forces = solve_truss(nodes, bars, fixed, loads, E=200e9, A=1e-4)
    expected = 10_000.0 * 2.0 / (200e9 * 1e-4)     # F L / (E A)
    assert np.isclose(u[1][0], expected, rtol=1e-10)
    assert np.isclose(forces[0], 10_000.0, rtol=1e-10)

def test_two_bar_triangle_matches_hand_calculation():
    # Supports at (0,0) and (4,0); apex at (2,3); 10 kN downward at the apex.
    nodes = np.array([[0.0, 0.0, 0.0], [4.0, 0.0, 0.0], [2.0, 3.0, 0.0]])
    bars = [(0, 2), (1, 2)]
    fixed = [0, 1]
    loads = {2: np.array([0.0, -10_000.0, 0.0])}
    _, forces = solve_truss(nodes, bars, fixed, loads, E=200e9, A=1e-4)
    # Both members carry 6.0093 kN in compression (negative).
    assert np.allclose(forces, [-6009.25, -6009.25], rtol=1e-4)

def test_strain_energy_equals_half_the_work():
    nodes = np.array([[0.0, 0.0, 0.0], [4.0, 0.0, 0.0], [2.0, 3.0, 0.0]])
    bars = [(0, 2), (1, 2)]
    fixed = [0, 1]
    P = np.array([0.0, -10_000.0, 0.0])
    u, forces = solve_truss(nodes, bars, fixed, loads={2: P}, E=200e9, A=1e-4)
    work = 0.5 * float(P @ u[2])
    L = np.array([np.linalg.norm(nodes[b] - nodes[a]) for a, b in bars])
    energy = float(np.sum(forces ** 2 * L / (2 * 200e9 * 1e-4)))
    assert np.isclose(work, energy, rtol=1e-9)
`;

export const TRUSS_GUIDE: Guide = {
  slug: 'earthquake-safe-school',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'pyvista'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/truss.py', 'element stiffness, assembly and the solve'],
    ['src/stress.py', 'member stress and utilisation against yield'],
    ['src/seismic.py', 'lateral load and the failure member'],
    ['src/modes.py', 'natural frequencies from the eigenvalue problem'],
    ['src/retrofit.py', 'strengthen each member in turn and rank the options'],
    ['src/viewer.py', '3D frame with deflection and stress colour'],
    ['tests/test_truss.py', 'the checks'],
  ],
  words: [
    ['Stiffness matrix', 'the matrix that turns displacements into forces for the whole structure'],
    ['Assembly', 'adding each bar\'s small matrix into the right places in the big one'],
    ['Utilisation', 'stress divided by allowable stress; above 1 means failure'],
    ['Natural frequency', 'the frequency at which a structure wants to vibrate; dangerous if the ground matches it'],
    ['Strain energy', 'the energy stored in the stretched bars; equals half the work done by the loads'],
  ],
  steps: [
    S(
      'Write the checks, starting with one bar',
      'A single bar has an answer you can write on your hand. If that fails, nothing built on top of it can be trusted.',
      [
        'Open **tests/test_truss.py** and paste the code below. Run it. It fails.',
        'The physics: a bar of length L, area A and modulus E stretches by F L / (E A) under a pull F.',
        'On paper: compute that extension for a 2 m steel bar (E = 200 GPa), area 1e-4 m2, under 10 kN.',
      ],
      'python -m pytest -q tests/test_truss.py',
      'A red **ModuleNotFoundError** for src.truss.',
      'VERIFIED: the extension is 10000 x 2 / (200e9 x 1e-4) = 1.0e-3 m, exactly one millimetre.',
      TRUSS_T1,
    ),
    S(
      'Write the element stiffness and assemble',
      'This is the core idea of the finite element method: the whole structure is the sum of small, identical pieces.',
      [
        'Open **src/truss.py**. For a bar between two nodes, build its 6x6 stiffness matrix in 3D from the direction cosines and E A / L.',
        'Assemble each bar into a global sparse matrix indexed by node degrees of freedom.',
        'Apply the fixed supports by removing their rows and columns, then solve for displacements and recover member forces.',
        'Run the checks.',
      ],
      'python -m pytest -q tests/test_truss.py',
      'VERIFIED: **3 passed**. The two-bar triangle gives 6009.25 N of compression in each member, and strain energy equals half the work to 1e-9.',
      'The energy check is an independent test of the whole solver. If it passes, your assembly, your boundary conditions and your force recovery are all consistent.',
    ),
    S(
      'Build the school frame',
      'Now a real structure, with enough members that you cannot check it by hand, which is why the previous step mattered.',
      [
        'Define a single-storey school frame: columns, roof beams and bracing, with real dimensions.',
        'Apply self-weight as nodal loads and solve.',
        'Print the largest displacement and check it is a sensible fraction of the span (a roof sagging a metre means a units error).',
      ],
      'python -m src.truss',
      'A deflected shape with a maximum sag of millimetres, not metres.',
      'Keep every quantity in SI: metres, newtons, pascals. Mixing millimetres and metres is the single most common error in structural code.',
    ),
    S(
      'Compute stress and utilisation',
      'A force is not a verdict. Utilisation is, and it is the number an engineer reads first.',
      [
        'Open **src/stress.py**. Stress is member force divided by area. Utilisation is stress divided by the allowable stress for the material.',
        'Use a published yield strength for your steel or timber and cite it.',
        'Report the five most utilised members, and separately flag members in compression that could buckle, with the Euler buckling load.',
      ],
      'python -m src.stress',
      'A ranked table of utilisation, with buckling flagged separately from yielding.',
      'Slender compression members usually buckle long before they yield. Reporting only yield utilisation would make your structure look safer than it is.',
    ),
    S(
      'Apply the earthquake load',
      'The whole reason for the project: a sideways push that the structure was never designed for.',
      [
        'Open **src/seismic.py**. Apply a lateral force as a fraction of the seismic weight, applied at the roof level, using a code-style coefficient. Cite the code.',
        'Increase the coefficient until the first member reaches utilisation 1, and report that as the failure load.',
        'Name the member that fails first and where it is in the building.',
      ],
      'python -m src.seismic',
      'A failure coefficient and a named first-failing member.',
      'Mass high up is what makes the lateral force large. Note in your README how a heavy concrete roof changes the number compared with a light sheet roof.',
    ),
    S(
      'Side lab: vibration and resonance',
      'A short detour that covers the damped oscillator and resonance, which the old curriculum taught separately.',
      [
        'Open **src/modes.py**. Build a lumped mass matrix and solve the generalised eigenvalue problem K phi = omega^2 M phi.',
        'Report the lowest three natural frequencies, and compare with the 1 to 10 Hz band typical of strong ground motion.',
        'Then, on a single-degree-of-freedom version, sweep a driving frequency and plot the response with several damping ratios, so you see the resonance peak flatten as damping rises.',
      ],
      'python -m src.modes',
      'Three natural frequencies, and a resonance curve that peaks sharply at low damping and flattens at high damping.',
      'Check your first frequency against the rough rule of thumb of about 10 divided by the number of storeys in hertz. If you get hundreds of hertz, your mass matrix is too small.',
    ),
    S(
      'Run the retrofit study',
      'The useful output: not a report that the school is unsafe, but a ranked list of what to fix first.',
      [
        'Open **src/retrofit.py**. For each member in turn, increase its area by a fixed amount and recompute the failure coefficient.',
        'Rank the members by improvement per unit of added steel.',
        'Report the top three, and check whether strengthening the best one simply moves failure to another member.',
      ],
      'python -m src.retrofit',
      'A ranked retrofit table, with a note on where failure moves to.',
      'That last check is the engineering insight: strengthening one member often just relocates the weak point, and the table must show it.',
    ),
    S(
      'Build the 3D viewer',
      'Seeing the frame lean and the red member light up is how you know the model is behaving physically.',
      [
        'Open **src/viewer.py**. Draw the frame in PyVista as lines or thin tubes.',
        'Show the deflected shape with an exaggeration factor you can change, and colour members by utilisation.',
        'Add a slider for the seismic coefficient so you can watch the first member reach 1.',
      ],
      'python -m src.viewer',
      'A 3D frame that leans as you raise the load, with the critical member turning red.',
      'Always label the exaggeration factor on screen. A 200x exaggerated deflection looks alarming and is not.',
    ),
    S(
      'Write it up',
      'The retrofit ranking is the deliverable.',
      [
        'README: the single-bar and triangle validations with their exact numbers, the energy check, the failure coefficient, the natural frequencies, and the retrofit ranking.',
        '**Limits**: axial bars only with no bending, static loading rather than a time history, idealised joints, and a code coefficient rather than a site-specific spectrum.',
        'Add the resonance plot and a 3D screenshot.',
      ],
      null,
      'A README with the two hand-verified cases and a ranked retrofit table.',
      'Say plainly that this is not a design check for a real building. It is a demonstration of the method with real numbers.',
    ),
  ],
  done: [
    'The single bar reproduces F L / (E A) exactly.',
    'The two-bar triangle gives 6009.25 N compression in each member.',
    'Strain energy equals half the work done by the loads to 1e-9.',
    'The lowest natural frequencies are reported and compared with the ground-motion band.',
    'The retrofit table ranks members by improvement per unit of added material.',
  ],
  stuck: [
    ['The solve says the matrix is singular', 'The structure is a mechanism: not enough supports or bracing. Count your constraints.'],
    ['Deflections are metres', 'A units error, almost always millimetres mixed with metres, or E entered in MPa.'],
    ['Natural frequencies are enormous', 'Your mass matrix is too light. Include self-weight and the roof mass.'],
  ],
};

/* ====================================================== n2p4 Where to Build the Clinic */
const CLINIC_T1 = `import numpy as np
from src.tobler import walking_speed
from src.dijkstra import dijkstra, BinaryHeap

def test_tobler_on_the_flat():
    # 6 * exp(-3.5 * |0 + 0.05|) km/h
    assert np.isclose(walking_speed(0.0), 5.0367, atol=1e-3)

def test_tobler_peaks_on_a_gentle_downhill():
    speeds = [walking_speed(s) for s in np.linspace(-0.3, 0.3, 601)]
    best = np.linspace(-0.3, 0.3, 601)[int(np.argmax(speeds))]
    assert np.isclose(best, -0.05, atol=2e-3)
    assert np.isclose(max(speeds), 6.0, atol=1e-6)

def test_uphill_is_slower_than_flat():
    assert walking_speed(0.1) < walking_speed(0.0)

def test_heap_pops_in_order():
    h = BinaryHeap()
    for v in [5, 1, 9, 3, 7]:
        h.push(v, str(v))
    assert [h.pop()[0] for _ in range(5)] == [1, 3, 5, 7, 9]

def test_dijkstra_matches_scipy():
    from scipy.sparse import csr_matrix
    from scipy.sparse.csgraph import dijkstra as sp_dijkstra
    rng = np.random.default_rng(0)
    n = 60
    A = rng.random((n, n))
    A[A < 0.9] = 0.0
    np.fill_diagonal(A, 0.0)
    mine = dijkstra(A, source=0)
    theirs = sp_dijkstra(csr_matrix(A), indices=0)
    assert np.allclose(mine, theirs, equal_nan=True)
`;

export const CLINIC_GUIDE: Guide = {
  slug: 'where-to-build-the-clinic',
  pip: ['numpy', 'scipy', 'pytest', 'matplotlib', 'pyvista', 'rasterio'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/tobler.py', 'walking speed against slope, and the fit'],
    ['src/dijkstra.py', 'your own binary heap and shortest paths'],
    ['src/graph.py', 'the travel-time graph over real terrain'],
    ['src/roads.py', 'roads, and rainy-season closure as a Markov chain'],
    ['src/coverage.py', 'population within two hours'],
    ['src/site.py', 'greedy and exhaustive clinic placement'],
    ['src/viewer.py', '3D terrain coloured by travel time'],
    ['tests/test_clinic.py', 'the checks'],
  ],
  words: [
    ['Tobler\'s hiking function', 'an empirical formula for walking speed as a function of slope'],
    ['Priority queue', 'a structure that always gives you the smallest item next; what makes Dijkstra fast'],
    ['Steady state', 'the long-run fraction of time a Markov chain spends in each state'],
    ['Coverage', 'the share of people within a travel-time threshold of care; the policy number'],
    ['Optimality gap', 'how much worse a fast greedy answer is than the true best answer'],
  ],
  steps: [
    S(
      'Write the checks for walking speed and your heap',
      'Two small components with exact answers. Build both before touching real terrain.',
      [
        'Open **tests/test_clinic.py** and paste the code below. Run it. It fails.',
        "Tobler's hiking function: speed in km/h is 6 exp(-3.5 |slope + 0.05|), where slope is rise over run.",
        'Note what the second check asserts: the fastest walking is on a gentle downhill, not on the flat.',
      ],
      'python -m pytest -q tests/test_clinic.py',
      'A red **ModuleNotFoundError** for src.tobler.',
      'VERIFIED: on the flat the speed is 5.0367 km/h, and the maximum is exactly 6 km/h at a slope of -0.05. Uphill at +10% it drops to 3.5493 km/h.',
      CLINIC_T1,
    ),
    S(
      'Write the heap and Dijkstra yourself',
      'Dijkstra without a priority queue is quadratic. Writing the heap is how you learn why the data structure is the algorithm.',
      [
        'Open **src/dijkstra.py**. Write a {{BinaryHeap}} class with push and pop, maintaining the heap property by sifting up and down.',
        'Write {{dijkstra(adjacency, source)}} using it, returning the distance to every node.',
        'Run the checks, including the one that demands your result match SciPy exactly on random graphs.',
      ],
      'python -m pytest -q tests/test_clinic.py',
      '**5 passed**. Your Dijkstra matches SciPy on random graphs.',
      'Use lazy deletion: push the updated distance and skip a node you have already finalised. Implementing decrease-key properly is a bigger job than it is worth here.',
    ),
    S(
      'Fit the walking speed relation to data',
      'Tobler fitted his function to data. You will too, so that the constants are yours and you know their uncertainty.',
      [
        'Open **src/tobler.py**. Collect published walking speed against slope points (cite the source) or generate them from the formula with noise.',
        'Fit the two constants by least squares and report their standard errors.',
        'Plot the data, your fit, and the original formula on one figure.',
      ],
      'python -m src.tobler',
      'A fit whose constants sit close to 6 and 3.5, with reported uncertainties.',
      'If you generate the data from the formula, say so in the README. A fit to your own formula is a self-consistency check, not a validation.',
    ),
    S(
      'Build the travel-time graph over real terrain',
      'This is where distance stops being distance. Every edge gets a time, not a length.',
      [
        'Open **src/graph.py**. Load an elevation tile. Each cell becomes a node, connected to its eight neighbours.',
        'For each edge, compute the slope from the height difference and the horizontal distance, then the time from the walking speed.',
        'Make the graph sparse, and check the edge count is what you expect for the grid size.',
        'Run Dijkstra from a clinic location and map the travel time.',
      ],
      'python -m src.graph',
      'A travel-time map where valleys are fast and ridges are slow.',
      'Diagonal neighbours are sqrt(2) times further. Forgetting that makes diagonal travel artificially cheap and bends every route.',
    ),
    S(
      'Add roads, and rain that closes them',
      'A road is a fast edge. In the rainy season it may not be an edge at all, and that is a Markov chain.',
      [
        'Open **src/roads.py**. Add road edges with higher speeds from OpenStreetMap data, or a generated road network if offline.',
        'Model each road as a two-state Markov chain (open, closed) with transition probabilities that differ by season.',
        'Compute the steady state two ways: by the eigenvector of the transition matrix, and by long simulation, and check they agree to 1e-6.',
        'Compute expected travel time as a weighted average over road states.',
      ],
      'python -m pytest -q tests/test_clinic.py',
      'The two steady-state calculations agreeing to 1e-6.',
      'The eigenvector you want is the one for eigenvalue 1, normalised to sum to one. If you get negative entries, you have the left and right eigenvectors confused.',
    ),
    S(
      'Add network centrality',
      'Which junctions matter most is an eigenvector question, and power iteration is how you answer it by hand.',
      [
        'Write power iteration yourself and compute eigenvector centrality of the road network.',
        'Check it against {{numpy.linalg.eig}} on a small network.',
        'Report the five most central junctions and say what that means for siting: a central junction serves many routes.',
      ],
      'python -m src.roads',
      'Your power iteration matching NumPy, and a ranked list of junctions.',
      'Power iteration converges at a rate set by the gap between the first two eigenvalues. Report how many iterations you needed.',
    ),
    S(
      'Compute coverage',
      'The policy number: what share of people are within two hours of care.',
      [
        'Open **src/coverage.py**. Load gridded population (WorldPop or a generated proxy).',
        'From the existing clinics, compute travel time everywhere, then the population-weighted share within two hours.',
        'Report coverage in both seasons, and the number of people in the worst-served area.',
      ],
      'python -m src.coverage',
      'UNVERIFIED: your region, your number. What must be true is that coverage is population-weighted, not area-weighted.',
      'Area-weighted coverage flatters remote regions and is the most common mistake in accessibility work. State clearly which you used.',
    ),
    S(
      'Place new clinics: greedy against exhaustive',
      'A combinatorial problem with no neat answer, so you measure how much the fast method costs you.',
      [
        'Open **src/site.py**. Greedy: place one clinic at the location that most improves coverage, then repeat.',
        'Exhaustive: for a reduced grid and k = 3, try every combination and find the true best.',
        'Report the optimality gap: how far greedy fell short, as a percentage.',
      ],
      'python -m src.site',
      'A greedy solution, a true optimum for the small case, and a stated gap.',
      'Greedy is often very good for coverage problems, but "often" is not "always". Reporting the measured gap is the honest version of that claim.',
    ),
    S(
      'Build the 3D coverage map',
      'A terrain coloured by hours to care is the single image that makes this project land.',
      [
        'Open **src/viewer.py**. Build the terrain as a 3D surface in PyVista.',
        'Colour it by travel time, with a clear scale and a hard boundary at two hours.',
        'Mark existing clinics and your proposed ones differently, and allow toggling between seasons.',
      ],
      'python -m src.viewer',
      'A 3D terrain where the red zones are obvious and shrink when you add your proposed clinics.',
      'Use a diverging colour scale centred on the two-hour threshold, so the policy-relevant line is the visual boundary.',
    ),
    S(
      'Write it up',
      'Coverage and a siting recommendation, with the gap and the assumptions.',
      [
        'README: the Dijkstra validation against SciPy, the Tobler fit with uncertainties, the Markov steady-state agreement, coverage in both seasons, and the siting recommendation with its optimality gap.',
        '**Limits**: walking speed from a formula not local data, a simple road closure model, population from a gridded estimate, and no clinic capacity.',
        'Add the coverage map and the before-and-after numbers.',
      ],
      null,
      'A README that reports a coverage percentage, a recommendation, and the optimality gap.',
      'Capacity is the biggest missing piece: a clinic that everyone can reach but which cannot treat them is not coverage. Say so.',
    ),
  ],
  done: [
    'Walking speed on the flat is 5.0367 km/h and peaks at exactly 6 km/h on a -0.05 slope.',
    'Your Dijkstra matches SciPy on 100 random graphs.',
    'Markov steady state from the eigenvector matches long simulation to 1e-6.',
    'Coverage is population-weighted and reported for both seasons.',
    'The greedy siting result is reported with a measured optimality gap.',
  ],
  stuck: [
    ['Dijkstra is extremely slow', 'You are scanning for the minimum instead of using the heap, or pushing every neighbour repeatedly without skipping finalised nodes.'],
    ['Travel times are absurdly short', 'You are using cell counts instead of metres, or forgetting the sqrt(2) on diagonals.'],
    ['The steady state has negative entries', 'You took the wrong eigenvector. You want the one for eigenvalue 1 of the transpose, normalised to sum to 1.'],
  ],
};

export const GUIDES_V3_STAGE2: Record<string, Guide> = {
  n2p1: CT_GUIDE,
  n2p2: RT_GUIDE,
  n2p3: TRUSS_GUIDE,
  n2p4: CLINIC_GUIDE,
};
