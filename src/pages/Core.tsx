import { Link } from 'react-router-dom';
import { usePage } from '../components/Layout';
import { useApp } from '../state/AppState';
import { CORE_PATH_V3, weeks, isUnlocked } from '../content/curriculum';
import { ProjectRow } from './Curriculum';
import { projectFraction, stepCount } from '../lib/progress';

/**
 * The core path: the 16 projects that between them cover every concept.
 * Everything else in the library is optional depth. One page, in order, so there
 * is only ever one next thing to do.
 */
export default function Core() {
  usePage('Core path');
  const { projects, state, done } = useApp();
  const core = (CORE_PATH_V3 as readonly string[])
    .map(id => projects.find(p => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const completed = core.filter(p => done.has(p.id));
  const started = core.find(p => !done.has(p.id) && stepCount(state, p) > 0);
  const next = started ?? core.find(p => !done.has(p.id) && isUnlocked(p, done)) ?? core.find(p => !done.has(p.id));
  const weeksLeft = core.filter(p => !done.has(p.id)).reduce((s, p) => s + weeks(p.time), 0);
  const weeksAll = core.reduce((s, p) => s + weeks(p.time), 0);
  const pct = Math.round((completed.length / core.length) * 100);

  const byStage = [0, 1, 2, 3, 4, 5].map(s => ({ stage: s, list: core.filter(p => p.stage === s) }));
  const STAGE_NOTE: Record<number, string> = {
    0: 'Measurement, uncertainty and motion. Python only.',
    1: 'Arrays instead of loops, and your first data structures.',
    2: 'Linear algebra and optimisation, written by hand.',
    3: 'Differential equations, and models fitted to real outbreaks.',
    4: 'Partial differential equations. Julia, then C++.',
    5: 'Making it fast, then making it learn.',
  };

  return (
    <div className="page wide">
      <div className="row" style={{ flexWrap: 'wrap', gap: 14 }}>
        <h1>Core path</h1><span className="spacer" />
        <Link className="btn" to="/curriculum">Full library →</Link>
      </div>

      <p className="lead" style={{ marginTop: 8 }}>
        Sixteen projects that between them teach every concept in the curriculum. The other fourteen in the
        library are depth you add only if a topic grabs you. Work these in order and ignore the rest.
      </p>

      <p className="notice" style={{ marginTop: 10 }}>
        <strong>These sixteen are the portfolio target, not all thirty.</strong> An engineer reviewing a
        candidate reads six to eight write-ups at most, so what decides it is how well each one is verified
        and validated, not how many there are. Every project here ends in a two-page{' '}
        <Link to="/report">report</Link>: finish that before starting the next one.
      </p>

      <section className="section">
        <div className="row" style={{ flexWrap: 'wrap', gap: 18, alignItems: 'baseline' }}>
          <div><b className="mono" style={{ fontSize: '1.6rem' }}>{completed.length}/{core.length}</b> <span className="faint">done</span></div>
          <div><b className="mono" style={{ fontSize: '1.6rem' }}>{weeksLeft}</b> <span className="faint">weeks left of {weeksAll}</span></div>
          <div className="faint" style={{ fontSize: '.85rem' }}>at a steady pace; longer alongside a degree</div>
        </div>
        <span className="bar" style={{ display: 'block', marginTop: 10 }}><span style={{ width: `${pct}%` }} /></span>
      </section>

      {next && (
        <section className="section">
          <div className="kicker">Your next project</div>
          <div className="panel tight" style={{ marginTop: 8 }}>
            <h2 style={{ fontSize: '1.3rem', margin: 0 }}>{next.title}</h2>
            <p className="muted" style={{ margin: '8px 0' }}>{next.firstWin.replace(/^Early win: ?/, '')}</p>
            <p className="faint" style={{ fontSize: '.85rem', margin: '0 0 12px' }}>
              {next.id} · Stage {next.stage} · {next.time}
              {stepCount(state, next) > 0 && <> · {Math.round(projectFraction(state, next) * 100)}% through the guide</>}
            </p>
            <Link className="btn primary" to={`/project/${next.id}?tab=build`}>
              {stepCount(state, next) > 0 ? 'Carry on building' : 'Start building'}
            </Link>
          </div>
        </section>
      )}

      {byStage.map(({ stage, list }) => (
        <section className="section" key={stage}>
          <div className="kicker">Stage {stage}</div>
          <p className="faint" style={{ fontSize: '.88rem', margin: '4px 0 10px' }}>
            {STAGE_NOTE[stage]} · {list.length} project{list.length === 1 ? '' : 's'} ·
            about {list.reduce((s, p) => s + weeks(p.time), 0)} weeks
          </p>
          <div className="proj-list">{list.map(p => <ProjectRow key={p.id} p={p} />)}</div>
        </section>
      ))}

      <section className="section">
        <details>
          <summary className="muted">Why these sixteen, and what the other fourteen add</summary>
          <p className="muted" style={{ margin: '10px 0' }}>
            Every concept the curriculum teaches appears somewhere in these sixteen: uncertainty and Monte Carlo,
            vectorisation and spatial data structures, linear algebra and conditioning, optimisation, ordinary and
            partial differential equations, stiffness, profiling and GPU work, and machine learning from scratch.
            The other fourteen repeat those tools on different science: more fluids, more agents, more applied AI.
            They are worth building when a subject interests you or a job needs it, not for coverage.
          </p>
          <p className="muted" style={{ margin: '10px 0' }}>
            Four concepts have no project of their own and are covered as side labs inside a core project:
            resonance, predator-prey dynamics, solar and battery sizing, and trend significance testing.
          </p>
        </details>
      </section>
    </div>
  );
}
