import { Link } from 'react-router-dom';
import { usePage } from '../components/Layout';

/**
 * The report template.
 *
 * Every project ends in a write-up, and this is the shape it takes. Two pages,
 * the same six sections every time, because that is what an engineer reading a
 * portfolio is looking for: not what you built, but whether you checked it.
 */

type Section = { n: string; title: string; what: string; length: string; wrong: string };

const SECTIONS: Section[] = [
  {
    n: '1',
    title: 'The problem, and who has it',
    what:
      'One paragraph. What the thing is for, who would use the answer, and what decision it would change. Name the real system it stands in for, and say plainly that this is a model of it and not the thing itself.',
    length: 'About 120 words.',
    wrong:
      'Starting with the method. Nobody reading a portfolio knows yet why they should care about your solver.',
  },
  {
    n: '2',
    title: 'The model, and every assumption in it',
    what:
      'The governing equations, the quantities and their units, the boundary and initial conditions, and a numbered list of assumptions. Every simplification you made goes in the list, including the ones that feel obvious.',
    length: 'Half a page, equations included.',
    wrong:
      'Writing the assumptions you remember rather than the ones you made. Go back through the code: every constant you hard-coded is an assumption.',
  },
  {
    n: '3',
    title: 'Verification: is the code solving the equations right?',
    what:
      'Exact cases your code reproduces, the convergence study with its measured order, conservation checks, and any comparison against an independent implementation. Give numbers and tolerances, not adjectives.',
    length: 'Half a page, usually a table and one convergence plot.',
    wrong:
      'Calling a test passing when the tolerance was chosen after seeing the answer. State the tolerance and why it is that value.',
  },
  {
    n: '4',
    title: 'Validation: are these the right equations?',
    what:
      'Comparison against measurement, a published benchmark or a commercial solver, with the difference quantified. Where the data is thin, say so. Where your model and reality disagree, say which one you think is wrong and why.',
    length: 'Half a page.',
    wrong:
      'Confusing this with verification. Verification is about the code; validation is about the physics. Most portfolios only do the first and claim the second.',
  },
  {
    n: '5',
    title: 'Results, with their uncertainty',
    what:
      'The answer the project was built to produce, with error bars, a baseline to compare against, and the figure you would put on one slide. One headline number, stated in a sentence someone could repeat.',
    length: 'Half a page and one or two figures.',
    wrong:
      'A result with no baseline. A number on its own cannot be judged, and a reviewer will ask what it is better than.',
  },
  {
    n: '6',
    title: 'Limits, and what you would do next',
    what:
      'What the model cannot answer, which assumption you most distrust, and the experiment or data that would settle it. Then two or three things you would build next, in priority order.',
    length: 'About 150 words.',
    wrong:
      'Treating this as a weakness to hide. It is the section that proves you understand your own work, and it is read closely.',
  },
];

export default function Report() {
  usePage('Report template');
  return (
    <div className="page">
      <h1>The report template</h1>
      <p className="lede">
        Every project ends with one of these. Two pages, six sections, the same every time. It is the
        artefact that survives the project: the code shows you can build, the report shows you can be
        trusted with a result.
      </p>

      <div className="notice" style={{ marginBottom: 18 }}>
        <strong>Why this is not optional.</strong> Simulation and modelling roles screen on whether a
        candidate separates <em>verification</em> (the code solves the equations correctly) from{' '}
        <em>validation</em> (the equations describe reality). Sections 3 and 4 exist to make you write
        them down separately. Most graduate portfolios do neither, which is why doing both is worth more
        than another project.
      </div>

      <ol className="list" style={{ display: 'grid', gap: 18 }}>
        {SECTIONS.map(s => (
          <li key={s.n}>
            <h2 style={{ marginBottom: 4 }}>
              {s.n}. {s.title}
            </h2>
            <p style={{ margin: '0 0 6px' }}>{s.what}</p>
            <p className="faint" style={{ margin: '0 0 4px', fontSize: '.86rem' }}>
              Length: {s.length}
            </p>
            <p className="muted" style={{ margin: 0, fontSize: '.88rem' }}>
              <strong>Usually got wrong:</strong> {s.wrong}
            </p>
          </li>
        ))}
      </ol>

      <h2 style={{ marginTop: 26 }}>Rules that apply to all six</h2>
      <ul className="list">
        <li>
          Two pages. If it runs to four, the extra two are almost always method description that belongs
          in the code.
        </li>
        <li>
          Every number carries its units and its uncertainty. A figure without error bars is an opinion.
        </li>
        <li>
          Every figure is readable in greyscale and has axis labels with units. A reviewer prints things.
        </li>
        <li>
          Anything you did not run yourself is cited. Anything you could not verify is marked unverified,
          in the report as well as in the code.
        </li>
        <li>
          Write it in the repository as <code>REPORT.md</code>, next to the README. The README says how to
          run it; the report says whether to believe it.
        </li>
      </ul>

      <h2 style={{ marginTop: 26 }}>How many of these you actually need</h2>
      <p>
        Not thirty. The <Link to="/core">core path</Link> is sixteen projects, and that is the portfolio
        target; everything beyond it is optional depth. An engineer reviewing a candidate reads six to
        eight reports at most, so six finished projects with honest verification and validation beat
        twenty with none. Finish the report before starting the next project — it is the part that is
        never recoverable later, because by then you will not remember which tolerance you chose or why.
      </p>
    </div>
  );
}
