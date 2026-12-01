/**
 * Build guides for the new Stage 5 (HPC and Machine Learning).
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

/* ====================================================== n5p1 Galaxy Collision */
export const GALAXY_GUIDE: Guide = {
  slug: 'galaxy-collision',
  pip: ['numpy', 'vispy', 'pytest'],
  files: [
    ['src/direct.cpp', 'direct summation N-body with leapfrog'],
    ['src/octree.cpp', 'the Barnes-Hut tree'],
    ['src/parallel.cpp', 'OpenMP and SIMD versions'],
    ['src/gpu.cu', 'the GPU force kernel'],
    ['py/initial.py', 'Plummer sphere and exponential disc initial conditions'],
    ['py/rotation.py', 'rotation curves against published observations'],
    ['py/view.py', 'interactive 3D particle rendering'],
    ['tests/', 'the checks'],
    ['figures/', 'force error, speedup and energy drift plots'],
  ],
  words: [
    ['Leapfrog', 'a symplectic integrator: less accurate per step than RK4 but it does not lose energy over time'],
    ['Octree', 'a tree that splits 3D space into eight boxes repeatedly, so distant particles can be grouped'],
    ['Opening angle', 'the parameter that decides when a distant group is treated as one mass; accuracy against speed'],
    ['Softening', 'a small distance added to avoid infinite forces when two particles nearly touch'],
    ['Tidal tail', 'a stream of stars pulled out of a galaxy during a merger'],
  ],
  steps: [
    S(
      'Write direct summation and verify against Stage 3',
      'Before any optimisation, a correct slow version that agrees with code you already trust.',
      [
        'Write **src/direct.cpp**: every pair, with gravitational softening, and a leapfrog integrator.',
        'Run a two-body circular orbit and compare the trajectory with your Stage 3 Python solver, requiring agreement to 1e-6 over one orbit.',
        'If C++ is new: note that you manage memory yourself, arrays start at 0, and you must compile before you run. Compare each construct with the Python you already know.',
      ],
      'make test',
      'The two-body orbit matching your Python solver to 1e-6.',
      'UNVERIFIED: the right softening length depends on your particle count and the mass resolution, so report the value you chose and show that your energy drift is insensitive to halving it. Without softening, two particles passing close produce an enormous force and energy conservation is destroyed.',
    ),
    S(
      'Measure energy conservation',
      'The test that decides whether a long run means anything.',
      [
        'Run a Plummer sphere of 10,000 particles for many dynamical times.',
        'Record total energy every step and report the drift as a fraction of the initial value.',
        'Compare leapfrog with RK4 at the same step size and cost.',
      ],
      'make run',
      'Leapfrog energy oscillating without a trend; RK4 drifting steadily in one direction.',
      'That difference is why galaxy codes use symplectic integrators. It is worth a paragraph in your README.',
    ),
    S(
      'Build the Barnes-Hut octree',
      'The algorithm that turns an impossible calculation into a possible one.',
      [
        'Write **src/octree.cpp**: build the tree each step, store each node\'s total mass and centre of mass.',
        'Traverse it with the opening-angle criterion: if a node is far enough away relative to its size, use its centre of mass.',
        'Verify the forces against direct summation, and plot force error against opening angle.',
      ],
      'make test',
      'Forces agreeing with direct summation to within 0.1% at an opening angle of 0.3, with the error rising as the angle grows.',
      'Plot the trade-off rather than picking a number. The curve of accuracy against speed is the real result of this step.',
    ),
    S(
      'Profile before optimising',
      'The rule that separates engineering from superstition: measure first.',
      [
        'Profile the tree code and report where the time actually goes: tree build, traversal, or the force evaluation itself.',
        'Write the breakdown in your README before you change anything.',
        'Decide your optimisation order from the profile, not from instinct.',
      ],
      'make profile',
      'A profile showing the real hot spot, which is usually traversal rather than tree building.',
      'If you optimise the tree build and it was 5% of the time, your maximum possible gain was 5%. The profile prevents that wasted week.',
    ),
    S(
      'Optimise in stages, verifying each one',
      'Four steps, each with a measured speedup and an identical result.',
      [
        'Stage 1: memory layout. Switch to structure-of-arrays and measure.',
        'Stage 2: OpenMP threads over the force loop. Measure scaling against thread count.',
        'Stage 3: SIMD on the inner force computation. Measure.',
        'Stage 4: a CUDA or OpenCL kernel for the force evaluation. Measure.',
        'After each stage, assert the particle positions match the reference after 100 steps within floating-point tolerance.',
      ],
      'make bench',
      'A speedup table with four rows, each verified to give identical results.',
      'Thread scaling will fall short of linear. Report the measured efficiency rather than the ideal, and say where the bottleneck moved to.',
    ),
    S(
      'Run the galaxy merger',
      'The science, and the picture.',
      [
        'Open **py/initial.py**. Build two galaxies: an exponential disc plus a dark matter halo each.',
        'Set them on a collision course and run until tidal tails form.',
        'Report energy drift over the whole run and the number of particles and steps.',
      ],
      'make run',
      'Two galaxies merging with visible tidal tails, and energy drift under 0.1% over the run.',
      'Start with a few thousand particles and a short run. A million particles on your first attempt will hide every bug behind a long wait.',
    ),
    S(
      'Compare rotation curves with observations',
      'This is where the simulation makes contact with real astronomy.',
      [
        'Open **py/rotation.py**. Measure the circular speed against radius for your disc, with and without the halo.',
        'Compare both with a published observed rotation curve for a real galaxy, cited.',
        'Report which one matches and what that implies.',
      ],
      'python py/rotation.py',
      'A flat rotation curve with the halo and a falling one without it, compared against the published observation.',
      'This is the classic dark matter argument in one figure. Make sure your units are right before you draw conclusions from it.',
    ),
    S(
      'Build the interactive 3D viewer and write it up',
      'A million stars you can orbit is the deliverable people remember.',
      [
        'Open **py/view.py**. Render the particles with VisPy, which can handle a million points interactively.',
        'Colour by galaxy of origin so the tidal tails are legible.',
        'README: the two-body verification, the force error curve, the profile, the four-stage speedup table with verification, the energy drift, and the rotation curve comparison.',
        '**Limits**: collisionless only, no gas or star formation, a static halo potential, and idealised initial conditions.',
      ],
      'python py/view.py',
      'An interactive 3D merger and a README whose headline is the verified speedup table.',
      'Record your hardware with the speedups. A number without the machine it was measured on is not reproducible.',
    ),
  ],
  done: [
    'The two-body orbit matches the Stage 3 solver to 1e-6.',
    'Barnes-Hut forces agree with direct summation to 0.1% at an opening angle of 0.3.',
    'Every optimisation stage gives identical positions after 100 steps.',
    'Energy drift is under 0.1% over the merger run.',
    'Rotation curves with and without a halo are compared with a published observation.',
  ],
  stuck: [
    ['Particles fly off at enormous speed', 'Softening is too small, or two particles started at the same position.'],
    ['The tree gives wrong forces', 'Centre of mass is being computed before all children are inserted. Build bottom-up or recompute after insertion.'],
    ['The GPU result differs from the CPU', 'Floating-point summation order differs. Compare with a tolerance, not exactly, and state the tolerance.'],
  ],
};

/* ====================================================== n5p2 Drug Docking */
export const DOCK_GUIDE: Guide = {
  slug: 'drug-docking',
  pip: ['numpy', 'rdkit', 'pyvista', 'pytest'],
  files: [
    ['src/md.cpp', 'the molecular dynamics engine'],
    ['src/neighbour.cpp', 'neighbour lists and periodic boundaries'],
    ['src/score.cpp', 'the scoring function'],
    ['py/dock.py', 'the docking search'],
    ['py/benchmark.py', 'actives against decoys, and enrichment'],
    ['py/view.py', '3D molecular viewer'],
    ['tests/', 'the checks'],
    ['data/', 'protein structures and the benchmark set'],
  ],
  words: [
    ['Force field', 'the set of energy terms that describe how atoms interact'],
    ['Lennard-Jones', 'the standard model of atoms repelling when close and attracting when near'],
    ['Equipartition', 'energy is shared equally among degrees of freedom; a test of a correct simulation'],
    ['Pose', 'a specific position, orientation and shape of the ligand in the pocket'],
    ['Enrichment', 'how much better than random your ranking puts known binders at the top'],
  ],
  steps: [
    S(
      'Write the checks for energy and temperature',
      'Molecular dynamics has two exact properties you can test: energy is conserved, and temperature follows equipartition.',
      [
        'Write a test that total energy in a microcanonical run drifts by under 0.1% over 100,000 steps.',
        'Write a second test that temperature computed from kinetic energy matches the equipartition prediction within statistical error.',
        'Run them. They fail.',
      ],
      'make test',
      'Failing tests for undefined functions.',
      'VERIFIED anchor: equipartition says the kinetic energy is (3/2) N kB T, so 1000 atoms at 300 K carry 6.2129e-18 J. Check your units against that before trusting anything else.',
    ),
    S(
      'Write Lennard-Jones molecular dynamics',
      'One potential, one integrator. This is the simplest real molecular simulation.',
      [
        'Write **src/md.cpp**: Lennard-Jones forces, velocity Verlet integration, and periodic boundaries.',
        'Use reduced units first so your numbers are order one and errors are obvious.',
        'Run the energy conservation test.',
      ],
      'make test',
      'Energy drift under 0.1% over 100,000 steps.',
      'Velocity Verlet is symplectic, like leapfrog. If energy drifts steadily you have probably written plain Euler without realising.',
    ),
    S(
      'Add neighbour lists and measure the speedup',
      'The same algorithmic idea as Stage 1, applied to atoms.',
      [
        'Write **src/neighbour.cpp**: a cell list with a cutoff and a skin distance, rebuilt only when atoms have moved far enough.',
        'Verify the total energy matches the all-pairs version to within 1e-10 for the same configuration.',
        'Measure the speedup at 1,000, 10,000 and 100,000 atoms.',
      ],
      'make bench',
      'Identical energies and a speedup that grows with system size.',
      'The skin distance is a trade-off: larger means fewer rebuilds but more pairs checked. Report the value you chose and why.',
    ),
    S(
      'Validate against the equation of state',
      'The test that proves your simulation is physically right, not just internally consistent.',
      [
        'Compute pressure via the virial and energy per particle at two state points.',
        'Compare both with published Lennard-Jones equation-of-state values, cited, requiring 5%.',
        'Report your state points in reduced units so the comparison is unambiguous.',
      ],
      'make test',
      'Pressure and energy within 5% of published values at both state points.',
      'This is the step most hobby MD projects skip, and it is exactly the step that makes yours credible.',
    ),
    S(
      'Add the scoring function and a protein pocket',
      'Now the chemistry: electrostatics, desolvation, and a real binding site.',
      [
        'Write **src/score.cpp**: Lennard-Jones plus Coulomb plus a simple desolvation term.',
        'Load a protein structure from the PDB for a malaria or TB target, and define the pocket.',
        'Score a known binder in its crystallographic pose and check the energy is favourable.',
      ],
      'make run',
      'A favourable score for the known crystal pose.',
      'Use RDKit to handle the ligand chemistry. Writing your own molecule parser is a separate project and not this one.',
    ),
    S(
      'Search over poses',
      'Global optimisation over position, orientation and torsions. Many local minima, so a naive search will fail.',
      [
        'Open **py/dock.py**. Parameterise a pose: three translations, three rotations and the rotatable torsions.',
        'Search with simulated annealing or a genetic algorithm, with multiple restarts.',
        'Test on the known binder: can you recover the crystal pose to within 2 Angstroms of root-mean-square deviation?',
      ],
      'python py/dock.py',
      'The crystal pose recovered to within 2 Angstroms RMSD for at least one known binder.',
      'Two Angstroms is the standard success criterion in the docking literature. Use it rather than inventing your own.',
    ),
    S(
      'Benchmark against decoys with a real baseline',
      'The only evaluation that counts: can your score separate real binders from lookalikes?',
      [
        'Open **py/benchmark.py**. Load a benchmark set of actives and decoys for your target, cite it, and dock all of them.',
        'Plot the enrichment curve and report the enrichment factor at 1% and 10%.',
        'Run AutoDock Vina on the same set as a baseline and report both.',
      ],
      'python py/benchmark.py',
      'UNVERIFIED: your numbers. The requirement is an enrichment curve with Vina reported alongside as the baseline.',
      'If Vina beats your score, that is the expected outcome and still a strong result, because you built yours from physics. Report it honestly.',
    ),
    S(
      'Build the 3D molecular viewer and write it up',
      'A ligand settling into a pocket is the image; the enrichment curve is the result.',
      [
        'Open **py/view.py**. Render the protein surface and the ligand in PyVista or NGLView, and animate the best pose arriving.',
        'README: the equipartition check, the energy drift, the neighbour-list verification, the equation-of-state validation, pose recovery RMSD, and the enrichment curve with the Vina baseline.',
        '**Limits**: rigid receptor, no explicit water, a simple desolvation term, and no entropy.',
      ],
      'python py/view.py',
      'A 3D docking animation and a README whose headline is the enrichment curve against Vina.',
      'Say plainly that this is a screening study, not a drug discovery claim. Pose prediction and binding affinity are different problems.',
    ),
  ],
  done: [
    'Energy drift under 0.1% over 100,000 steps in a microcanonical run.',
    'Temperature matches equipartition within statistical error.',
    'Neighbour-list energies match all-pairs to 1e-10.',
    'Pressure and energy match published Lennard-Jones values within 5%.',
    'At least one crystal pose is recovered within 2 Angstroms RMSD.',
    'Enrichment is reported with Vina as a baseline.',
  ],
  stuck: [
    ['Energy explodes immediately', 'Two atoms overlap in the initial configuration. Add a minimisation step or push them apart first.'],
    ['Temperature drifts upward', 'Your integrator is not symplectic, or you are applying the force at the wrong half step in Verlet.'],
    ['Docking never finds the crystal pose', 'Too few restarts, or your pocket definition is too tight. Widen the search box first.'],
  ],
};

/* ====================================================== n5p3 Neural Surrogate */
const SURR_T1 = `import numpy as np
from src.net import Net

def test_gradients_match_finite_differences():
    rng = np.random.default_rng(0)
    net = Net(sizes=[3, 5, 2], seed=1)
    x = rng.normal(0.0, 1.0, (4, 3))
    y = rng.normal(0.0, 1.0, (4, 2))
    grads = net.backward(x, y)
    eps = 1e-6
    for layer in range(len(net.weights)):
        W = net.weights[layer]
        for _ in range(10):                      # spot-check ten entries
            i = rng.integers(W.shape[0]); j = rng.integers(W.shape[1])
            W[i, j] += eps; up = net.loss(x, y)
            W[i, j] -= 2 * eps; down = net.loss(x, y)
            W[i, j] += eps
            fd = (up - down) / (2 * eps)
            assert abs(fd - grads[layer][i, j]) < 1e-6
`;

export const SURROGATE_GUIDE: Guide = {
  slug: 'neural-surrogate',
  pip: ['numpy', 'torch', 'pyvista', 'pytest'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/net.py', 'the network written from scratch in NumPy'],
    ['src/torch_net.py', 'the same model in PyTorch'],
    ['src/dataset.py', 'generating training data from your Stage 4 solver'],
    ['src/train.py', 'training with proper splits'],
    ['src/extrapolate.py', 'the deliberate failure study'],
    ['src/physics_loss.py', 'the physics-informed loss term'],
    ['py/view.py', '3D side-by-side viewer with the error field'],
    ['tests/test_net.py', 'the checks'],
  ],
  words: [
    ['Backpropagation', 'the chain rule applied layer by layer to get every gradient in one backward pass'],
    ['Gradient checking', 'comparing your analytic gradients against finite differences; the only way to trust them'],
    ['Surrogate', 'a fast approximation of an expensive simulation'],
    ['Extrapolation', 'asking the model about inputs unlike anything it trained on; where surrogates fail'],
    ['Held-out test set', 'data never used for training or model selection'],
  ],
  steps: [
    S(
      'Write the gradient check first',
      'Backpropagation is the one algorithm where a subtle bug still trains, just worse. The finite-difference check is the only real defence.',
      [
        'Open **tests/test_net.py** and paste the code below. Run it. It fails.',
        'What it does: perturbs one weight up and down, measures the loss change, and compares with your analytic gradient.',
        'On paper: write the chain rule for a two-layer network before you code it. You will need it in a minute.',
      ],
      'python -m pytest -q tests/test_net.py',
      'A red **ModuleNotFoundError** for src.net.',
      'Spot-checking ten entries per layer is enough. Checking every weight is slow and finds nothing extra.',
      SURR_T1,
    ),
    S(
      'Write the network from scratch',
      'No libraries. This is the one time you should write backpropagation yourself, and then never again.',
      [
        'Open **src/net.py**. Write a {{Net}} class with forward, loss and backward, using tanh or ReLU and a mean squared error loss.',
        'Store activations in the forward pass so backward can use them.',
        'Run the gradient check until it passes for every layer.',
      ],
      'python -m pytest -q tests/test_net.py',
      'Gradients matching finite differences to 1e-6 for every layer.',
      'If one layer fails and the others pass, you have an index or transpose error in that layer\'s weight gradient. The check tells you exactly where.',
    ),
    S(
      'Reproduce it in PyTorch and compare gradients',
      'Now you earn the right to use the library, because you can check it against your own.',
      [
        'Open **src/torch_net.py**. Build the same architecture in PyTorch.',
        'Copy your weights across and confirm the loss and all gradients match to 1e-6 on identical inputs.',
        'Then train both on a small known function and compare the loss curves.',
      ],
      'python -m pytest -q tests/test_net.py',
      'Identical losses and gradients between your implementation and PyTorch.',
      'Watch the default initialisations and whether the loss is summed or averaged. Those two differences account for most mismatches.',
    ),
    S(
      'Generate the training set reproducibly',
      'The dataset is part of the result, so it has to be regenerable exactly.',
      [
        'Open **src/dataset.py**. Sample source parameters for your Stage 4 tsunami or earthquake solver over a stated range.',
        'Run several hundred to a few thousand simulations, saving the inputs, the outputs, the seeds and the solver version.',
        'Record the total compute time: this is the number the speedup is measured against.',
      ],
      'python -m src.dataset',
      'A dataset with its generation script, seeds and solver version recorded, and a total compute time.',
      'Save the parameter ranges in the dataset file itself. You will need them for the extrapolation study, and remembering them later is not an option.',
    ),
    S(
      'Train with honest splits',
      'The discipline that separates a result from a demo.',
      [
        'Open **src/train.py**. Split into train, validation and test. Use validation for every choice you make and the test set exactly once.',
        'Train the surrogate to predict arrival times and peak amplitudes from source parameters.',
        'Report test error and the speedup against the solver.',
      ],
      'python -m src.train',
      'UNVERIFIED: your numbers. The requirement is a test error reported from a set used once, next to a measured speedup.',
      'If you look at the test set and then change the model, it is no longer a test set. Say in the README how many times you used it.',
    ),
    S(
      'Break it on purpose',
      'The most valuable step in the project: find where your model fails before someone else does.',
      [
        'Open **src/extrapolate.py**. Generate cases outside the training parameter range, deliberately.',
        'Report error against distance from the training distribution.',
        'Identify the boundary where the surrogate stops being usable and state it as a usage limit.',
      ],
      'python -m src.extrapolate',
      'An error curve that climbs sharply outside the training range, with a stated usability boundary.',
      'A surrogate with a documented valid domain is engineering. One without is a liability. This step is what makes yours the former.',
    ),
    S(
      'Add a physics-informed loss and test whether it helps',
      'A popular idea that sometimes helps. Measure whether it helps here rather than assuming.',
      [
        'Open **src/physics_loss.py**. Add a penalty for predictions that violate a conservation law or a known scaling.',
        'Retrain with the same splits and the same seeds, and compare test error and extrapolation error.',
        'Report whether it helped, and by how much, including if the answer is that it did not.',
      ],
      'python -m src.train',
      'A fair comparison with and without the physics term, on identical splits.',
      'Physics-informed losses often help most in extrapolation and barely at all in-distribution. Report both separately.',
    ),
    S(
      'Build the side-by-side 3D viewer and write it up',
      'Simulation, surrogate and the error between them, all visible at once.',
      [
        'Open **py/view.py**. Show the solver result and the surrogate result side by side in PyVista, with a third panel for the error field.',
        'Display the runtime of each.',
        'README: the gradient check, the PyTorch agreement, the dataset provenance, test error, speedup, the extrapolation boundary, and the physics-loss comparison.',
        '**Limits**: trained on one solver configuration, a single output type, and valid only inside the stated parameter range.',
      ],
      'python py/view.py',
      'A three-panel 3D comparison and a README with a documented valid domain.',
      'Put the valid domain in the README\'s first paragraph. It is the single most important fact about a surrogate.',
    ),
  ],
  done: [
    'Analytic gradients match finite differences to 1e-6 in every layer.',
    'Your implementation and PyTorch agree on loss and gradients to 1e-6.',
    'The dataset is regenerable from a recorded script, seeds and solver version.',
    'Test error comes from a set used exactly once, reported with the speedup.',
    'The extrapolation boundary is measured and stated as a usage limit.',
  ],
  stuck: [
    ['Gradient check fails everywhere', 'You are comparing gradients from a different weight configuration than the one you perturbed. Recompute the loss after each change.'],
    ['Training loss goes to NaN', 'Learning rate too high, or unnormalised inputs. Normalise using training statistics only.'],
    ['The surrogate is suspiciously accurate', 'Check for leakage: the same simulation appearing in both training and test, often through a shared random seed.'],
  ],
};

/* ====================================================== n5p4 Cassava Doctor */
export const CASSAVA_GUIDE: Guide = {
  slug: 'cassava-doctor',
  pip: ['numpy', 'torch', 'opencv-python', 'pytest'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/conv.py', 'convolution and pooling written by hand'],
    ['src/data.py', 'loading the dataset and splitting by field'],
    ['src/model.py', 'the CNN'],
    ['src/train.py', 'training with augmentation'],
    ['src/metrics.py', 'per-class metrics, confusion matrix, calibration'],
    ['src/gradcam.py', 'heat maps and the audit'],
    ['src/robust.py', 'brightness, blur and out-of-distribution tests'],
    ['tests/test_cassava.py', 'the checks'],
  ],
  words: [
    ['Convolution', 'sliding a small filter over an image; the learned filters are what the network sees with'],
    ['Augmentation', 'random flips, crops and colour shifts, so the model does not memorise the exact photos'],
    ['Leakage', 'the same field or session appearing in both training and test, which inflates your score'],
    ['Grad-CAM', 'a heat map showing which part of the image drove the prediction'],
    ['Calibration', 'whether a model that says 90% is right 90% of the time'],
  ],
  steps: [
    S(
      'Write convolution by hand and check it against PyTorch',
      'One function, one exact check. After this you know what the library is doing.',
      [
        'Open **tests/test_cassava.py**. Write a test that your convolution matches {{torch.nn.functional.conv2d}} to 1e-6 on a random input and kernel.',
        'Add a test for max pooling the same way.',
        'Run them. They fail.',
      ],
      'python -m pytest -q tests/test_cassava.py',
      'A red **ModuleNotFoundError** for src.conv.',
      'Watch the conventions: PyTorch convolution is actually cross-correlation (no kernel flip), and padding and stride change the output size. Those are where the mismatch will be.',
    ),
    S(
      'Write convolution and pooling',
      'Slow, explicit, and correct. You will not use it to train, but you will understand what you are using.',
      [
        'Open **src/conv.py**. Write 2D convolution with padding and stride, then max pooling.',
        'Make them pass the comparison tests.',
        'Time yours against PyTorch and record how much slower it is.',
      ],
      'python -m pytest -q tests/test_cassava.py',
      'Both matching PyTorch to 1e-6, with a recorded speed ratio.',
      'The speed ratio is usually a factor of hundreds or thousands. Write it down: it is why nobody trains with hand-written loops.',
    ),
    S(
      'Load the data and split it honestly',
      'The single most important step in the project, and the one most people get wrong.',
      [
        'Open **src/data.py**. Load the public cassava leaf dataset, record its licence and citation in your README.',
        'Split by field or capture session, never randomly by photo.',
        'Write a test that asserts no field identifier appears in both training and test.',
      ],
      'python -m pytest -q tests/test_cassava.py',
      'A passing leakage test, and class counts printed for each split.',
      'Random photo splits put near-duplicate photos of the same leaf on both sides. The score looks great and means nothing. The test is your protection.',
    ),
    S(
      'Train the model with the right baselines',
      'A number with no baseline is not a result.',
      [
        'Open **src/model.py** and **src/train.py**. Build a small CNN and train it with augmentation.',
        'Report the majority-class baseline first: what accuracy do you get by always guessing the commonest class?',
        'Then train a transfer-learning model with a pretrained backbone and report that too.',
      ],
      'python -m src.train',
      'UNVERIFIED: your numbers. The requirement is that the majority-class baseline appears next to every model score.',
      'On an unbalanced dataset the majority baseline can be surprisingly high. Reporting it is what makes your improvement meaningful.',
    ),
    S(
      'Report the metrics that matter',
      'Accuracy hides the failure that matters: missing the rare disease.',
      [
        'Open **src/metrics.py**. Report per-class precision and recall and a confusion matrix.',
        'Plot a calibration curve: predicted confidence against observed accuracy.',
        'Report expected calibration error.',
      ],
      'python -m src.metrics',
      'A confusion matrix, per-class recall, and a calibration curve.',
      'A model that is 90% confident and 60% right is dangerous in the field. Calibration is the metric that catches it.',
    ),
    S(
      'Audit where the model looks',
      'The step that turns a classifier into a credible result.',
      [
        'Open **src/gradcam.py**. Produce Grad-CAM heat maps for correct and incorrect predictions.',
        'Sample 50 images and record, by eye, how often the heat map is on the lesion rather than the background.',
        'Report that fraction, and show two examples where it was wrong.',
      ],
      'python -m src.gradcam',
      'A stated fraction of images where the model looked at the lesion, with examples of failures.',
      'This audit is manual and that is fine. Fifty images, honestly scored, is more informative than any automatic metric here.',
    ),
    S(
      'Test robustness and add an abstain option',
      'A field model meets conditions the lab never had.',
      [
        'Open **src/robust.py**. Test brightness shifts, blur, and rotation, reporting accuracy at each level.',
        'Feed in photos of a different crop entirely and see what the model says.',
        'Add an abstain rule based on confidence, and report accuracy and coverage with it enabled.',
      ],
      'python -m src.robust',
      'Accuracy curves against brightness and blur, and a model that abstains on out-of-distribution photos rather than guessing confidently.',
      'A model that confidently labels a maize leaf as a cassava disease is the failure mode to document. Show it.',
    ),
    S(
      'Write it up',
      'The audit and the field-wise split are the content.',
      [
        'README: the convolution check, the leakage test, the majority and transfer baselines, per-class metrics, the calibration curve, the Grad-CAM audit fraction, and the robustness curves.',
        '**Limits**: one public dataset, one geography, photos taken under particular conditions, and no field validation.',
        'Add the confusion matrix, the calibration curve and example heat maps.',
      ],
      null,
      'A README whose headline is the Grad-CAM audit alongside per-class recall.',
      'Do not claim field readiness. The honest claim is a model that works on this dataset with a documented audit, which is already strong.',
    ),
  ],
  done: [
    'Hand-written convolution matches PyTorch to 1e-6.',
    'No field or session appears in both training and test, enforced by a test.',
    'The majority-class baseline is reported next to every model score.',
    'A calibration curve and per-class recall are reported.',
    'The Grad-CAM audit reports a measured fraction, with failure examples.',
  ],
  stuck: [
    ['Validation accuracy is near perfect from epoch one', 'Leakage. Check your split by field, not by photo.'],
    ['The model predicts one class for everything', 'Class imbalance. Use class weights or resampling, and report the baseline.'],
    ['Grad-CAM maps are uniform', 'You are taking gradients at the wrong layer. Use the last convolutional layer.'],
  ],
};

/* ====================================================== n5p5 AI Pilot */
export const PILOT_GUIDE: Guide = {
  slug: 'ai-pilot-landing',
  pip: ['numpy', 'gymnasium', 'stable-baselines3', 'ursina', 'pytest'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/rocket.py', 'the dynamics: variable mass, gimballed thrust'],
    ['src/burn.py', 'the suicide-burn calculation, done correctly'],
    ['src/pd.py', 'the PD controller baseline'],
    ['src/env.py', 'the Gymnasium environment'],
    ['src/train.py', 'PPO training'],
    ['src/rewards.py', 'the reward-design study'],
    ['src/viewer.py', '3D landing viewer'],
    ['tests/test_pilot.py', 'the checks'],
  ],
  words: [
    ['Suicide burn', 'waiting until the last possible moment to fire, which uses the least fuel'],
    ['Thrust-to-weight', 'thrust divided by weight; above 1 means the rocket can lift itself'],
    ['PD control', 'a controller using the error and its rate of change; the classical baseline'],
    ['Reward shaping', 'adjusting the reward so the agent learns what you actually wanted'],
    ['Degenerate policy', 'a policy that scores well by exploiting your reward rather than solving the task'],
  ],
  steps: [
    S(
      'Do the burn calculation properly, on paper',
      'There is a well-known trap here, and the old version of this project fell into it. Do the algebra before any code.',
      [
        'A rocket is dropped from 1,000 m with thrust-to-weight 3, so net deceleration under full thrust is about 2g.',
        'Find the height h where the fall speed equals the stopping speed: g(1000 - h) = 2 g h.',
        'Write down h and the speed at that point.',
      ],
      null,
      'VERIFIED: h is about 333 m, and the speed there is about 114 m/s. The often-quoted 500 m is the answer for a rocket already moving at 140 m/s, which is the speed at the ground after a full 1,000 m fall, not at 500 m.',
      'If you use 500 m for a 1,000 m drop, the rocket stops at about 250 m altitude and hovers or climbs. That is the trap.',
    ),
    S(
      'Write the dynamics and validate them',
      'Variable mass and thrust, checked against the case you can solve exactly.',
      [
        'Open **tests/test_pilot.py**. Write a test that with constant thrust and no gimbal, the simulated touchdown speed matches the analytic result to 1e-6.',
        'Open **src/rocket.py**. Implement 2D dynamics: gravity, thrust along the body axis, gimbal angle, and mass decreasing with fuel burn.',
        'Run the test.',
      ],
      'python -m pytest -q tests/test_pilot.py',
      'Touchdown speed matching the analytic value to 1e-6.',
      'With mass changing, the analytic solution needs the rocket equation. Keep a constant-mass case as well, since it is simpler to check.',
    ),
    S(
      'Verify the burn height by simulation',
      'Your paper answer and your simulator must agree before an agent is allowed near either.',
      [
        'Open **src/burn.py**. Implement the burn-height calculation as a function of drop height and thrust-to-weight.',
        'Simulate: fall, ignite at that height, and confirm the rocket arrives at the ground with near-zero speed.',
        'Add a test that the landing speed is under 2 m/s for the computed height, and above it for the 500 m value.',
      ],
      'python -m pytest -q tests/test_pilot.py',
      'A soft landing from the computed height, and a demonstrably worse outcome from 500 m.',
      'Keep the failing 500 m case as a test. It documents the trap and stops anyone reintroducing it.',
    ),
    S(
      'Build and tune the PD baseline',
      'A classical controller you tuned yourself is the only honest thing to compare an agent against.',
      [
        'Open **src/pd.py**. Control vertical speed with a proportional and derivative term on altitude error, and attitude with a second PD loop on the gimbal.',
        'Tune the gains by a coarse grid search over 200 seeded scenarios.',
        'Report success rate, mean fuel used, and mean touchdown speed.',
      ],
      'python -m src.pd',
      'UNVERIFIED: your numbers. The requirement is a tuned baseline with a reported success rate over seeded scenarios.',
      'Do not under-tune the baseline to make the agent look good. A weak baseline is the most common dishonesty in reinforcement learning write-ups.',
    ),
    S(
      'Wrap it as a Gymnasium environment',
      'A clean interface, a documented observation and action space, and an honest reward.',
      [
        'Open **src/env.py**. Implement reset and step, with observation (position, velocity, angle, angular rate, fuel) and action (throttle, gimbal).',
        'Write the reward down in the README before training anything.',
        'Add termination conditions: landed, crashed, out of fuel, out of bounds.',
      ],
      'python -m src.env',
      'An environment that passes the Gymnasium API check.',
      'Normalise your observations. An agent seeing altitude in metres and angle in radians will effectively ignore the angle.',
    ),
    S(
      'Train with PPO and compare fairly',
      'Same scenarios, same seeds, same metrics as the baseline.',
      [
        'Open **src/train.py**. Train with PPO from Stable-Baselines3, logging learning curves.',
        'Evaluate on the same 200 seeded scenarios the PD controller used.',
        'Report success rate, fuel and touchdown speed for both, side by side.',
      ],
      'python -m src.train',
      'A side-by-side comparison on identical scenarios.',
      'Report the training cost too: how many environment steps the agent needed. The PD controller needed none, and that is part of the comparison.',
    ),
    S(
      'Run the reward-design study',
      'The real lesson of applied reinforcement learning, and the most interesting part of the write-up.',
      [
        'Open **src/rewards.py**. Define at least three rewards: terminal only, shaped by altitude and speed, and one with a fuel penalty.',
        'Train on each and describe the resulting behaviour honestly, including the degenerate ones (hovering forever, crashing gently, burning all fuel immediately).',
        'Report which reward produced the behaviour you actually wanted.',
      ],
      'python -m src.rewards',
      'Three trained policies with distinctly different behaviours, including at least one degenerate one.',
      'The degenerate policies are the valuable finding. Describe exactly how each one exploited the reward you wrote.',
    ),
    S(
      'Test on unseen conditions, build the 3D view and write it up',
      'Generalisation is the claim, so it has to be tested on conditions absent from training.',
      [
        'Add wind and mass variation never seen in training, and evaluate both controllers.',
        'Open **src/viewer.py**. Build a 3D landing view in Ursina with the thrust vector, gimbal angle and fuel gauge.',
        'README: the burn-height derivation with the 333 m result, the analytic validation, the tuned PD baseline, the PPO comparison, the reward study, and the unseen-conditions results.',
        '**Limits**: simplified aerodynamics, no sensor noise or delay, a flat pad, and 2D dynamics if you stayed 2D.',
      ],
      'python -m src.viewer',
      'A 3D landing animation and a README whose headline is the comparison on unseen conditions.',
      'If the PD controller degrades more gracefully than the agent, say so. That is a real and common finding.',
    ),
  ],
  done: [
    'The burn height for a 1,000 m drop is derived as about 333 m, not 500 m, and verified by simulation.',
    'Constant-thrust touchdown speed matches the analytic value to 1e-6.',
    'The PD baseline is tuned and reported over 200 seeded scenarios.',
    'PPO is compared against PD on identical scenarios, with training cost reported.',
    'At least three rewards are studied, with degenerate behaviours described.',
  ],
  stuck: [
    ['The rocket always hovers', 'Your reward pays for staying alive. Add a time or fuel penalty, and describe what changed.'],
    ['Training does not improve at all', 'Observations are unnormalised, or the episode ends too early for any reward signal to appear.'],
    ['The agent beats PD only on training scenarios', 'That is overfitting to the scenario distribution. Report it; it is a finding.'],
  ],
};

/* ====================================================== n5p6 Flood Rescue Drones */
export const FLOOD_GUIDE: Guide = {
  slug: 'flood-rescue-drones',
  pip: ['numpy', 'scipy', 'pyvista', 'pytest'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/flood.py', 'the flood over real terrain'],
    ['src/detect.py', 'detection probability against altitude'],
    ['src/classical.py', 'greedy and lawnmower baselines'],
    ['src/evolve.py', 'neuroevolution of a drone team'],
    ['src/exam.py', 'held-out scenarios and unseen terrain'],
    ['src/viewer.py', '3D flood and search animation'],
    ['tests/test_flood.py', 'the checks'],
  ],
  words: [
    ['Search theory', 'the mathematics of allocating limited search effort to maximise the chance of finding something'],
    ['Detection probability', 'the chance of spotting a target in one pass; it depends on altitude and conditions'],
    ['Neuroevolution', 'evolving the weights of a neural controller instead of using gradients'],
    ['Held-out scenario', 'a scenario used neither for fitness nor for choosing the champion'],
    ['Credit assignment', 'deciding which team member deserves the reward when the team succeeds'],
  ],
  steps: [
    S(
      'Write the sanity checks first',
      'Two checks that confirm your scoring harness is not the thing limiting every method.',
      [
        'Open **tests/test_flood.py**. Write a test that with detection probability 1 and unlimited battery, every method finds all survivors.',
        'Write a second test that with detection probability 0, no method finds any.',
        'Run them. They fail.',
      ],
      'python -m pytest -q tests/test_flood.py',
      'A red **ModuleNotFoundError** for src.flood.',
      'If the perfect-detection test ever fails later, your harness is broken, not your search strategy. That distinction will save you hours.',
    ),
    S(
      'Build the flood',
      'Reuse your Stage 4 solver, or a simpler rising-water model, over real terrain.',
      [
        'Open **src/flood.py**. Either couple your shallow-water solver or use a simpler bathtub model with a rising level.',
        'Identify dry-land islands over time: cells above the water that are surrounded by water.',
        'Place survivors on those islands with a rule based on terrain, and keep the generator separate so it can be held out.',
      ],
      'python -m src.flood',
      'A flood over real terrain with shrinking dry islands and survivors on them.',
      'If you use the bathtub model, say so. It ignores flow and arrives everywhere at once, which changes the search problem.',
    ),
    S(
      'Model detection honestly',
      'The trade-off that makes the problem interesting: fly low and see well, fly high and see more.',
      [
        'Open **src/detect.py**. Detection probability per pass falls with altitude; the footprint area grows with altitude.',
        'Write a test that the expected number of detections per unit time has a maximum at some intermediate altitude.',
        'Report that optimal altitude for your parameters.',
      ],
      'python -m pytest -q tests/test_flood.py',
      'A detection model with an interior optimum, and the optimal altitude reported.',
      'If your optimum is at the lowest or highest altitude, your parameters have removed the trade-off and the project loses its point.',
    ),
    S(
      'Build the classical baselines',
      'Two strategies from the literature, so the evolved team has something real to beat.',
      [
        'Open **src/classical.py**. Lawnmower: systematic sweeps at a fixed altitude.',
        'Greedy: always fly to the highest-probability unsearched cell.',
        'Score both over 100 scenarios with a fixed time limit.',
      ],
      'python -m src.classical',
      'UNVERIFIED: your numbers. The requirement is both baselines scored on the same scenarios.',
      'Greedy with a well-calibrated probability map is a strong baseline. Do not weaken it.',
    ),
    S(
      'Evolve the drone team',
      'A neural controller per drone, evolved rather than trained by gradients.',
      [
        'Open **src/evolve.py**. Give each drone a small network: inputs are local water state, altitude, battery and teammate positions; outputs are heading and altitude change.',
        'Evolve a population with elitism and Gaussian mutation, with fitness as survivors found within the time limit, averaged over several scenarios per generation.',
        'Plot the fitness curve across generations.',
      ],
      'python -m src.evolve',
      'A fitness curve that rises, and a team that visibly spreads out rather than following each other.',
      'Evaluate each candidate on several scenarios per generation, or evolution will exploit one lucky flood and generalise to nothing.',
    ),
    S(
      'Select and test honestly',
      'Three separate sets: fitness, selection, and the final test. Mixing them is the usual way these results become meaningless.',
      [
        'Open **src/exam.py**. Choose the champion on held-out scenarios never used in fitness evaluation.',
        'Then test that champion on a different terrain and a different survivor distribution, used nowhere before.',
        'Report survivors found against time for the champion and both baselines, with confidence intervals.',
      ],
      'python -m src.exam',
      'A final comparison on unseen terrain with confidence intervals.',
      'Write down which scenarios belonged to which set. If you cannot reconstruct that split, the result cannot be defended.',
    ),
    S(
      'Analyse what the team learned',
      'The interesting part: not that it won, but what it does differently.',
      [
        'Measure the team\'s spread over time, its altitude profile, and its revisit rate, and compare with the baselines.',
        'Describe the strategy in words, based on those measurements rather than on impressions.',
        'Note anything it does that you would not have programmed.',
      ],
      'python -m src.exam',
      'Three measured behavioural differences, described in words and backed by numbers.',
      'Evolved controllers often find something unexpected, such as abandoning low-probability areas entirely. Measure it rather than guessing.',
    ),
    S(
      'Build the 3D view and write it up',
      'Drones searching a rising flood is the image; the survivors-against-time curve is the result.',
      [
        'Open **src/viewer.py**. Render terrain and water in 3D with PyVista, with drones and found survivors marked.',
        'Animate the search with a clock and a running count.',
        'README: the harness checks, the detection optimum, both baselines, the evolution curve, the three-way split, the final unseen-terrain comparison, and the behavioural analysis.',
        '**Limits**: simplified flood model, no communication limits, perfect teammate position knowledge, and synthetic survivor placement.',
      ],
      'python -m src.viewer',
      'A 3D flood search animation and a README whose headline is the unseen-terrain comparison.',
      'The survivor placement rule is the weakest assumption. Say how it was generated and that it was held out from training.',
    ),
  ],
  done: [
    'With perfect detection every method finds all survivors (the harness is sound).',
    'The detection model has an interior optimal altitude, which is reported.',
    'Both classical baselines are scored on identical scenarios.',
    'The champion is selected on held-out scenarios and tested on unseen terrain.',
    'Three behavioural differences are measured, not asserted.',
  ],
  stuck: [
    ['Evolution plateaus immediately', 'Fitness is too sparse. Give partial credit for coverage, not only for finding survivors.'],
    ['All drones fly to the same place', 'No incentive to spread. Add teammate positions to the inputs or a penalty for overlap.'],
    ['The champion fails on new terrain', 'Overfitting. Increase the number of scenarios per generation and report the gap.'],
  ],
};

/* ====================================================== n5p7 Drought Early Warning */
export const DROUGHT_GUIDE: Guide = {
  slug: 'drought-early-warning',
  pip: ['numpy', 'xarray', 'torch', 'pyvista', 'pytest'],
  files: [
    ['src/__init__.py', 'empty file'],
    ['src/pipeline.py', 'loading NDVI, rainfall and ENSO; masking and gap filling'],
    ['src/indicators.py', 'SPI and the vegetation condition index'],
    ['src/splits.py', 'strictly temporal splits and the leakage check'],
    ['src/models.py', 'persistence, lagged regression, neural network'],
    ['src/trend.py', 'trend significance testing'],
    ['src/scores.py', 'skill against persistence, and proper scoring rules'],
    ['src/viewer.py', '3D animated regional map'],
    ['tests/test_drought.py', 'the checks'],
  ],
  words: [
    ['NDVI', 'a satellite index of how green the land is'],
    ['SPI', 'standardised precipitation index: rainfall expressed as a departure from normal'],
    ['Persistence forecast', 'predicting that next month looks like this month; the baseline to beat'],
    ['Leakage', 'letting information from the test period influence training, often through normalisation'],
    ['Proper scoring rule', 'a score that cannot be improved by lying about your confidence'],
  ],
  steps: [
    S(
      'Write the leakage check before anything else',
      'In climate machine learning, leakage is the default outcome. The test has to exist before the code it protects.',
      [
        'Open **tests/test_drought.py**. Write a test asserting that normalisation statistics are computed from training years only.',
        'Write a second test asserting no test-period timestamp appears in any training input, including lagged features.',
        'Run them. They fail.',
      ],
      'python -m pytest -q tests/test_drought.py',
      'A red **ModuleNotFoundError** for src.splits.',
      'Lagged features are the sneaky case: a feature at time t that uses data from t+1 leaks the future. The test should catch it.',
    ),
    S(
      'Build the data pipeline',
      'Real satellite data with clouds, gaps and inconsistent grids. This is most of the work.',
      [
        'Open **src/pipeline.py**. Load NDVI, rainfall and an ENSO index for your region with xarray.',
        'Mask clouds, fill short gaps by interpolation, and record how much data was filled.',
        'Regrid everything to a common grid and resolution, and check the alignment visually.',
      ],
      'python -m src.pipeline',
      'Aligned time series with the filled fraction reported per variable.',
      'Report the filled fraction. A model trained mostly on interpolated values is making predictions about your interpolation, not the climate.',
    ),
    S(
      'Compute and validate the indicators',
      'SPI and vegetation condition have standard definitions, and the validation is against history.',
      [
        'Open **src/indicators.py**. Compute SPI at 3 and 6 months, and a vegetation condition index from NDVI.',
        'Check that your indicators flag the known major drought years for the region, from published sources, cited.',
        'Report any known drought your indicators miss, and any false alarm.',
      ],
      'python -m src.indicators',
      'Indicators that flag the known drought years, with misses and false alarms reported.',
      'If your indicator misses a famous drought, the problem is usually the fitting period for the distribution. Say which period you used.',
    ),
    S(
      'Side lab: is the trend real?',
      'A short detour covering trend significance testing, which the old curriculum taught as its own project.',
      [
        'Open **src/trend.py**. Fit a linear trend to regional rainfall over the full record.',
        'Test its significance with a method that accounts for autocorrelation (Mann-Kendall with a correction, or a block bootstrap).',
        'Report the trend, its confidence interval, and whether it is distinguishable from zero.',
      ],
      'python -m src.trend',
      'A trend with a confidence interval and a clear statement about significance.',
      'Ordinary least squares p-values are too optimistic for autocorrelated climate series. Using a corrected method is the point of this lab.',
    ),
    S(
      'Split the data strictly by time',
      'Train on early years, test on later years, and never the reverse.',
      [
        'Open **src/splits.py**. Split by year: early years to train, middle to validate, late to test.',
        'Compute all normalisation statistics on the training years only.',
        'Run the leakage tests until they pass.',
      ],
      'python -m pytest -q tests/test_drought.py',
      'Both leakage tests passing, with the split years printed.',
      'Random splits on time series are the single most common error in this field. The test is what stops you making it at 2 am.',
    ),
    S(
      'Build three forecasts, starting with the baseline',
      'Persistence first, because it is what you must beat.',
      [
        'Open **src/models.py**. Implement persistence: next month equals this month.',
        'Implement lagged linear regression using rainfall, NDVI and ENSO at several lags.',
        'Implement a small neural network with the same inputs.',
        'Forecast at 1, 2 and 3 months for all three.',
      ],
      'python -m src.models',
      'Three sets of forecasts at three horizons.',
      'Build persistence first and completely. If you build it last you will be tempted to make it weak.',
    ),
    S(
      'Score skill properly',
      'Skill is relative to a baseline, and it needs confidence intervals.',
      [
        'Open **src/scores.py**. Report mean absolute error and a skill score relative to persistence for every model and horizon.',
        'Bootstrap over test years for confidence intervals.',
        'Produce probabilistic forecasts and score them with a proper rule (continuous ranked probability score).',
      ],
      'python -m src.scores',
      'UNVERIFIED: your numbers. The requirement is a skill score against persistence with confidence intervals at every horizon.',
      'Expect skill to fall off sharply with horizon. A model with no skill at 3 months is a normal and publishable result.',
    ),
    S(
      'Build the 3D animated map and write it up',
      'East Africa greening and browning is the image; the skill table is the result.',
      [
        'Open **src/viewer.py**. Render the region as a 3D surface coloured by vegetation index, animated month by month.',
        'Add a panel showing the forecast and the observation together as time advances.',
        'README: the leakage tests, the filled-data fractions, indicator validation against known droughts, the trend result, and the skill table with intervals.',
        '**Limits**: one region, coarse resolution, gap-filled inputs, a short record relative to climate variability, and no downscaling.',
      ],
      'python -m src.viewer',
      'A 3D animated regional map and a README whose headline is the skill table against persistence.',
      'State the number of test years. Skill estimated on five years has very wide intervals, however good the mean looks.',
    ),
  ],
  done: [
    'Normalisation uses training years only, enforced by a test.',
    'No test-period data enters any training input, including lags.',
    'Indicators flag the known drought years, with misses reported.',
    'The rainfall trend is tested with an autocorrelation-aware method.',
    'Skill is reported against persistence with bootstrapped confidence intervals.',
  ],
  stuck: [
    ['The model beats persistence enormously', 'Leakage, almost certainly. Re-run the leakage tests and check your lag construction.'],
    ['NDVI and rainfall will not align', 'Different calendars and grids. Regrid and resample explicitly rather than relying on automatic alignment.'],
    ['Skill is negative everywhere', 'A real possibility at longer horizons. Report it, and check your baseline is implemented correctly.'],
  ],
};

export const GUIDES_V3_STAGE5: Record<string, Guide> = {
  n5p1: GALAXY_GUIDE,
  n5p2: DOCK_GUIDE,
  n5p3: SURROGATE_GUIDE,
  n5p4: CASSAVA_GUIDE,
  n5p5: PILOT_GUIDE,
  n5p6: FLOOD_GUIDE,
  n5p7: DROUGHT_GUIDE,
};
