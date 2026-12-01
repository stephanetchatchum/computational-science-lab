/**
 * Build guides for the new Stage 6 (Research Preparation).
 * These guides are deliberately lighter on code: the work is judgement, not implementation.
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

export const REPRO_GUIDE: Guide = {
  slug: 'reproduce-a-published-result',
  pip: ['numpy', 'scipy', 'matplotlib', 'pytest'],
  files: [
    ['notes/paper.md', 'the paper, the target figure, and the claim it supports'],
    ['notes/ambiguities.md', 'every gap in the methods, and what you assumed'],
    ['src/', 'your implementation, written from the text alone'],
    ['data/digitised.csv', 'values read off the published figure, if the data is not available'],
    ['report/README.md', 'the reproduction report'],
    ['environment.yml', 'pinned versions so it reruns'],
  ],
  words: [
    ['Reproduction', 'getting the same result from the same method, written independently'],
    ['Digitising', 'reading numbers off a published plot when the data is not released'],
    ['Ambiguity log', 'the list of things the methods section did not say'],
    ['Pinned environment', 'exact package versions, so the result does not change under you'],
  ],
  steps: [
    S(
      'Choose the paper and name the claim',
      'Most reproductions fail because the target was never defined. Pick one figure and one claim.',
      [
        'Choose a computational paper connected to a project you have built, so you already know the physics.',
        'Open **notes/paper.md**. Write down the full citation, the figure you will reproduce, and in one sentence the claim that figure supports.',
        'Write down what agreement would count as success, with a number, before you start.',
      ],
      null,
      'A one-page note naming the paper, the figure and a numerical success criterion.',
      'Pick a paper with a figure you could plausibly reproduce in two weeks. A whole-paper reproduction is a different project.',
    ),
    S(
      'Implement from the text alone',
      'Not from their code. The gaps you find are the point of the exercise.',
      [
        'Read the methods section and implement it in **src/**, without looking at any released code.',
        'Every time the text is unclear, stop and write the ambiguity in **notes/ambiguities.md**, along with the assumption you chose and why.',
        'Keep your own tests: the validation habits from earlier stages still apply.',
      ],
      null,
      'A working implementation and an ambiguity log with at least a few entries.',
      'If your ambiguity log is empty, you are either reading an unusually complete paper or you are filling gaps without noticing. The second is more likely.',
    ),
    S(
      'Get the comparison data',
      'You cannot compare against a picture, so turn the picture into numbers.',
      [
        'If the paper released data, use it and cite the repository.',
        'If not, digitise the published figure (WebPlotDigitizer or similar) into **data/digitised.csv**, and record the digitising error you estimate.',
        'State which of the two you did, because it changes how precise the comparison can be.',
      ],
      null,
      'A CSV of target values with a stated uncertainty.',
      'Digitising adds its own error, usually a few percent. Your agreement criterion has to be looser than that error.',
    ),
    S(
      'Compare numerically, not visually',
      'Two curves that look the same can differ by 20%. Measure it.',
      [
        'Compute your chosen metric between your result and the target values.',
        'Report it as a number against your pre-stated criterion.',
        'Plot both on the same axes, with the difference underneath.',
      ],
      null,
      'A number, compared against the criterion you set before you started.',
      'Stating the criterion first is what stops you adjusting it afterwards. Keep the original note unedited.',
    ),
    S(
      'Explain the differences, and test the explanation',
      'A reproduction that disagrees is still a result, provided you can say why.',
      [
        'For each significant difference, propose an explanation and test it where you can by varying the assumption.',
        'Run a sensitivity test on your two or three most important assumptions from the ambiguity log.',
        'Report which assumptions mattered and which did not.',
      ],
      null,
      'A sensitivity table showing which of your assumptions drove the difference.',
      'The most common cause is a parameter stated to too few digits, or a boundary condition implied but never written.',
    ),
    S(
      'Make it rerunnable and publish',
      'A reproduction that only runs on your machine has not reproduced anything.',
      [
        'Pin every version in **environment.yml**, fix every seed, and record the hardware.',
        'Rerun from a clean container or environment and confirm you get the same numbers.',
        'Write **report/README.md**: the claim, your result, the comparison, the ambiguity log, the sensitivity table, and how to rerun it.',
      ],
      null,
      'A clean rerun giving identical numbers, and a published report.',
      'Consider submitting it to a reproducibility venue, or writing to the authors about a genuine ambiguity. Both are normal scientific practice.',
    ),
  ],
  done: [
    'The target figure, claim and success criterion were written before the work started.',
    'The implementation was written from the text alone, with an ambiguity log.',
    'The comparison is numerical, against a stated criterion.',
    'A sensitivity test identifies which assumptions mattered.',
    'A clean rerun reproduces your own numbers exactly.',
  ],
  stuck: [
    ['Nothing matches at all', 'Check units and normalisation first. Most total mismatches are a scale factor.'],
    ['You cannot find a parameter value', 'That is an ambiguity, not a failure. Log it, pick a defensible value, and test the sensitivity.'],
    ['Your result is better than the paper\'s', 'Suspicious. Check you are not accidentally comparing against your own output.'],
  ],
};

export const UQ_GUIDE: Guide = {
  slug: 'uncertainty-and-sensitivity',
  pip: ['numpy', 'scipy', 'SALib', 'matplotlib', 'pytest'],
  files: [
    ['notes/ranges.md', 'every parameter range, with a citation'],
    ['src/sample.py', 'Monte Carlo and Latin hypercube designs'],
    ['src/run_ensemble.py', 'running the model over the sample'],
    ['src/sobol.py', 'variance-based sensitivity indices'],
    ['src/report.py', 'intervals, rankings and the measurement recommendation'],
    ['figures/', 'output distributions and sensitivity plots'],
  ],
  words: [
    ['Latin hypercube', 'a sampling design that covers each parameter range evenly with fewer runs'],
    ['Sobol indices', 'the share of output variance attributable to each input, and to interactions'],
    ['First-order index', 'the effect of one parameter on its own'],
    ['Total index', 'that parameter including every interaction it takes part in'],
    ['Value of information', 'how much output uncertainty you would remove by measuring one input better'],
  ],
  steps: [
    S(
      'Choose the model and write down every range',
      'The ranking you produce depends entirely on the ranges you choose, so they have to be defensible and written down first.',
      [
        'Pick one of your own models: cholera, tsunami, superbug and drought are all good candidates.',
        'Open **notes/ranges.md**. For every parameter, give a range and a citation. Where you have no source, say so explicitly.',
        'Write down which output you are analysing, in one sentence.',
      ],
      null,
      'A table of parameters, ranges and citations, with any guesses marked as guesses.',
      'An uncited range is a guess. A guess is allowed, but it must be labelled, because it limits every conclusion that follows.',
    ),
    S(
      'Build the sampling designs',
      'Two designs, so you can show your result does not depend on the sampler.',
      [
        'Open **src/sample.py**. Implement plain Monte Carlo and Latin hypercube sampling over your ranges.',
        'Check coverage: plot the samples pairwise and confirm the Latin hypercube fills the space more evenly at the same count.',
        'Fix and record the seeds.',
      ],
      'python -m src.sample',
      'Pairwise scatter plots showing the Latin hypercube covering the space more evenly than plain Monte Carlo.',
      'Latin hypercube usually needs far fewer runs for the same coverage. That matters when each run is expensive.',
    ),
    S(
      'Run the ensemble and check convergence',
      'An ensemble that has not converged gives a confident answer that changes when you add runs.',
      [
        'Open **src/run_ensemble.py**. Run the model over the sample, saving inputs and outputs together.',
        'Report the output distribution with 5th, 50th and 95th percentiles.',
        'Double the sample size and confirm the percentiles move by less than a tolerance you state.',
      ],
      'python -m src.run_ensemble',
      'An output distribution whose percentiles are stable when the sample size doubles.',
      'If your model is expensive, use the Stage 5 surrogate for the large ensemble and report the extra error that introduces.',
    ),
    S(
      'Compute Sobol indices',
      'The question that makes this research rather than reporting: which input is responsible for the spread?',
      [
        'Open **src/sobol.py**. Compute first-order and total indices with SALib.',
        'Check convergence: indices should change by less than your stated tolerance when the sample doubles.',
        'Check that first-order indices sum to at most one, and interpret the gap to the total indices as interaction.',
      ],
      'python -m src.sobol',
      'Converged first-order and total indices, with the interaction gap interpreted rather than ignored.',
      'A large gap between first-order and total for one parameter means it matters mainly through interactions. That is a finding worth a sentence.',
    ),
    S(
      'Make the measurement recommendation',
      'The useful output: what should somebody measure next.',
      [
        'Open **src/report.py**. Rank parameters by total index.',
        'For the top one or two, estimate how much output uncertainty would shrink if that range were halved.',
        'State the recommendation explicitly, together with the ranges that produced it.',
      ],
      'python -m src.report',
      'A ranked list and a specific recommendation of which parameter to measure better, with the expected gain.',
      'Always restate the ranges with the ranking. The same model with different plausible ranges can produce a different top parameter, and a reader needs to see that.',
    ),
    S(
      'Write it up',
      'This is the section of a paper that modellers are trusted by.',
      [
        'Report: the parameter table with citations, both sampling designs, the output distribution with intervals, the converged indices, the interaction discussion, and the recommendation.',
        '**Limits**: ranges chosen by you, independence assumed between parameters, one output analysed, and surrogate error if you used one.',
        'Add the output distribution and the sensitivity bar chart.',
      ],
      null,
      'A report whose conclusion is a measurement recommendation, bounded by the ranges you used.',
      'Assuming parameters are independent is usually wrong and almost always unstated. Saying it out loud puts you ahead of a lot of published work.',
    ),
  ],
  done: [
    'Every parameter range is written down with a citation or marked as a guess.',
    'Latin hypercube coverage is shown to be more even than plain Monte Carlo at the same count.',
    'Output percentiles are stable when the sample size doubles.',
    'Sobol indices are converged, and the interaction gap is interpreted.',
    'A specific measurement recommendation is made, with the ranges stated.',
  ],
  stuck: [
    ['Indices are negative', 'Normal for an unconverged estimate near zero. Increase the sample and report the convergence.'],
    ['Every index is tiny', 'Your output may be dominated by something not in your parameter list, such as a boundary condition.'],
    ['The ensemble takes days', 'Use the surrogate, and report the extra error it adds as a separate line.'],
  ],
};

export const PROPOSAL_GUIDE: Guide = {
  slug: 'research-proposal-and-pilot',
  pip: ['numpy', 'matplotlib'],
  files: [
    ['notes/literature.md', 'what is already known, with citations'],
    ['notes/question.md', 'the question, and what would count as an answer'],
    ['proposal/proposal.md', 'the proposal itself'],
    ['pilot/', 'the smallest computation that tests feasibility'],
    ['notes/revision.md', 'what the pilot changed'],
    ['notes/data-plan.md', 'data management and reproducibility plan'],
  ],
  words: [
    ['Literature review', 'an account of what is known and where the gap is, not a list of papers'],
    ['Answerable question', 'one where someone else could tell whether you had answered it'],
    ['Negative result', 'an outcome where the answer is no; informative if the question was well posed'],
    ['Pilot', 'a small computation that tests whether the plan is feasible before you commit months'],
  ],
  steps: [
    S(
      'Write the literature review',
      'A proposal is judged on whether you know what is already known.',
      [
        'Open **notes/literature.md**. Find and read the key papers in your chosen area, starting from the ones your own projects cited.',
        'Write what is established, what is contested, and where the gap is. Every claim gets a citation.',
        'End with one paragraph: the gap you intend to address.',
      ],
      null,
      'A review that ends with a clearly stated gap, with every claim cited.',
      'If you cannot find a gap, you have not read enough yet, or the area is not the right one for you. Both are useful to know now.',
    ),
    S(
      'State the question so it can be answered',
      'The hardest step. Most proposals fail here, not at the method.',
      [
        'Open **notes/question.md**. Write the question in one sentence.',
        'Write what result would count as yes, what would count as no, and what would count as inconclusive.',
        'Check it against a stranger test: could someone else tell whether you had answered it?',
      ],
      null,
      'A question with explicit yes, no and inconclusive criteria.',
      'A question that cannot come out negative is not a research question. If no result would surprise you, sharpen it.',
    ),
    S(
      'Design the method and the work plan',
      'What you would compute, with what, and in what order.',
      [
        'Open **proposal/proposal.md**. Describe the method, and say which of your existing projects it builds on.',
        'Break it into milestones with rough durations, and name the risk at each one.',
        'State what compute and data you would need, and whether you have access.',
      ],
      null,
      'A work plan with milestones, durations and the named risk at each.',
      'Name the one thing most likely to sink the project. A proposal that admits its main risk reads as competent, not weak.',
    ),
    S(
      'Build the pilot',
      'The smallest computation that tells you whether the plan is feasible.',
      [
        'In **pilot/**, implement the smallest version that tests the riskiest assumption.',
        'Run it, and produce one figure.',
        'Write down honestly what it showed, including if it showed the plan will not work as written.',
      ],
      null,
      'One figure and an honest paragraph about what it means for the plan.',
      'A pilot that kills your plan has saved you months. That is a successful pilot.',
    ),
    S(
      'Revise the proposal in light of the pilot',
      'This is the step that proves the pilot was real.',
      [
        'Open **notes/revision.md**. State what the pilot changed: the question, the method, the scope or the timeline.',
        'Update **proposal/proposal.md** accordingly, keeping the original for comparison.',
        'If nothing changed, say why, and be suspicious of that answer.',
      ],
      null,
      'A revised proposal with an explicit record of what changed and why.',
      'A proposal unchanged by its pilot usually means the pilot did not test anything that mattered.',
    ),
    S(
      'Write the data and reproducibility plan, then share it',
      'The part funders and supervisors read closely, and the part that makes you easy to work with.',
      [
        'Open **notes/data-plan.md**. Say where data comes from, its licence, where it will live, and how it will be shared.',
        'State how results will be made reproducible: pinned environments, fixed seeds, published code.',
        'Send the proposal to a researcher in the field for comment, and record what they said.',
      ],
      null,
      'A data and reproducibility plan, and at least one piece of outside feedback recorded.',
      'Asking a researcher for ten minutes of comment is normal and usually works. The worst outcome is no reply.',
    ),
  ],
  done: [
    'The literature review ends with a stated gap, every claim cited.',
    'The question has explicit yes, no and inconclusive criteria.',
    'The work plan names a risk at every milestone.',
    'The pilot produced a figure and an honest assessment.',
    'The proposal was revised, with the change recorded.',
  ],
  stuck: [
    ['Every question feels too big', 'Take the smallest sub-question your existing projects could answer and start there.'],
    ['The pilot keeps growing', 'That is the project starting. Cut it back to the one risky assumption.'],
    ['No researcher replies', 'Normal. Ask three, keep it to one paragraph, and attach the one-page proposal.'],
  ],
};

export const GUIDES_V3_STAGE6: Record<string, Guide> = {
  n6p1: REPRO_GUIDE,
  n6p2: UQ_GUIDE,
  n6p3: PROPOSAL_GUIDE,
};
