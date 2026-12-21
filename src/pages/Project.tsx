import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { usePage } from '../components/Layout';
import { useApp } from '../state/AppState';
import { GUIDES_2D, isUnlocked, milestonesFor, revisionsFor, type Project as P } from '../content/curriculum';
import { FINDINGS, DECISIONS } from '../content/audit';
import type { Lesson, LessonScreen, BuildTask } from '../content/legacy/curriculum.js';
import { effectiveGuide, specText, validationText, type EffGuide, type EffStep } from '../content/guides';
import { HERO_VIZ, guideMarkdown, comeBackCommands } from '../content/legacy/guideExtras.js';
import { REDESIGNED_HERO } from '../content/redesigned';
import { Md, Html, paragraphs, stripMarkup } from '../components/Markup';
import { CodeBlock } from '../components/CodeBlock';
import { VizWidget, StepVisuals } from '../components/VizWidget';
import { Reveal } from '../components/Reveal';
import { QuickNote } from '../components/QuickNote';
import { DomainBadge, WrittenBadge } from '../components/Badges';
import { LESSONS } from '../content/lessons';
import { SNAPSHOTS } from '../content/dataSnapshots';
import { snapshotUrl, snapshotsPage } from '../config';
import EpisodeCard from '../components/EpisodeCard';
import { startEpisode, stepEpisode } from '../content/episodes';

type Tab = 'overview' | 'build' | 'finish' | 'stuck' | 'notes' | 'details';
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' }, { id: 'build', label: 'Build' }, { id: 'finish', label: 'Tests & finish' },
  { id: 'stuck', label: 'If stuck' }, { id: 'notes', label: 'Notes' }, { id: 'details', label: 'Details' },
];
export const OS_LABEL = { win: 'Windows (PowerShell)', gitbash: 'Windows (Git Bash)', unix: 'Linux / Mac' } as const;
const isTestCode = (code: string) => /def test_|import pytest|^\s*assert /m.test(code);

/** Ask the reader (if Listen is on) to read this element now. */
const readNow = (el: HTMLElement | null) => { if (el) window.setTimeout(() => window.dispatchEvent(new CustomEvent('tts:read', { detail: el })), 60); };

const KIND: Record<LessonScreen['kind'], string> = { recall: 'From earlier', everyday: 'Everyday meaning', picture: 'Picture', word: 'The word', board: 'On the board', play: 'Play with it', code: 'In code', turn: 'Your turn' };

/** A lesson, one screen at a time: everyday meaning, picture, the word, the board, play, code, your turn. */
function LessonView({ lesson, i, n, onDone, onSkipAll }: { lesson: Lesson; i: number; n: number; onDone: () => void; onSkipAll: () => void }) {
  const [k, setK] = useState(0);
  const scr = lesson.screens[k], m = lesson.screens.length, last = k === m - 1;
  const lines = scr.board ?? [];
  const [shown, setShown] = useState(1);
  const [guess, setGuess] = useState('');
  const [verdict, setVerdict] = useState<null | boolean>(null);
  const boardDone = shown >= lines.length;
  const ref = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const go = (to: number) => { setK(to); setShown(1); setGuess(''); setVerdict(null); };
  useEffect(() => { readNow(ref.current); ref.current?.closest('.step-card')?.scrollIntoView({ block: 'nearest' }); }, [k]); // each screen is read as it appears
  useEffect(() => { if (shown > 1) { const ls = boardRef.current?.querySelectorAll<HTMLElement>('.board-line'); readNow(ls?.length ? ls[ls.length - 1] : null); } }, [shown]);
  const check = () => {
    const g = Number(guess.replace(/,/g, '').trim());
    if (!guess.trim() || !Number.isFinite(g)) { setVerdict(null); return; }
    setVerdict(Math.abs(g - scr.answer!) <= (scr.tol ?? 0) + 1e-9);
  };
  const next = () => { if (scr.kind === 'board' && !boardDone) setShown(x => x + 1); else if (!last) go(k + 1); else onDone(); };
  const nextLabel = scr.kind === 'board' && !boardDone ? 'Next line' : !last ? 'Next' : i === n - 1 ? 'Done. Now build it' : 'Done. Next lesson';
  return (
    <section className="lesson" aria-label={`Lesson ${i + 1} of ${n}: ${stripMarkup(lesson.title)}`}>
      <div className="lesson-head">
        <span className="lesson-mode">Lesson</span>
        <span className={`subject s-${lesson.subject.toLowerCase()}`}>{lesson.subject}</span>
        <span className="faint small">Lesson {i + 1} of {n}</span>
        <span className="spacer" />
        <button className="btn small ghost" onClick={onSkipAll}>Skip to the build</button>
      </div>
      <h3 className="lesson-title"><Md text={lesson.title} /></h3>
      <div className="screen-dots" aria-label={`Screen ${k + 1} of ${m}`}>{lesson.screens.map((_, j) => <button key={j} className={j < k ? 'done' : j === k ? 'on' : ''} onClick={() => go(j)} aria-label={`Go to screen ${j + 1}`} />)}</div>
      <div ref={ref} key={k} className={`screen k-${scr.kind}`}>
        <div className="screen-kind">{KIND[scr.kind]}</div>
        <h4 className="screen-title"><Md text={scr.title} /></h4>
        {scr.text && <Md as="p" className="lesson-p" text={scr.text} />}
        {scr.svg && <div className="lesson-svg" dangerouslySetInnerHTML={{ __html: scr.svg }} />}
        {lines.length > 0 && <div ref={boardRef} className="board" aria-live="polite">
          {lines.slice(0, shown).map((ln, j) => <Md key={j} as="div" className="board-line" text={ln} />)}
          {!boardDone && <div className="board-all"><button className="btn small ghost" onClick={() => setShown(lines.length)}>Show it all</button></div>}
        </div>}
        {scr.figure && <VizWidget name={scr.figure} preset={scr.params} caption={null} />}
        {scr.code && <CodeBlock code={scr.code} />}
        {scr.kind === 'turn' && <div className="lesson-check">
          {scr.ask && <Md as="p" className="lesson-p" text={scr.ask} />}
          {scr.answer !== undefined && <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <input aria-label="Your answer" inputMode="decimal" value={guess} onChange={e => { setGuess(e.target.value); setVerdict(null); }} onKeyDown={e => { if (e.key === 'Enter') check(); }} style={{ width: 160 }} />
            <button className="btn small" onClick={check}>Check</button>
            {verdict === true && <span className="badge green">Correct</span>}
            {verdict === false && <span className="badge">Not yet. Try again, or open the answer.</span>}
          </div>}
          {scr.reveal && <Reveal label="Show the answer" prompt={scr.answer !== undefined ? 'Stuck?' : 'Answer it in your head first.'}><div className="hint"><Md text={scr.reveal} /></div></Reveal>}
        </div>}
      </div>
      <div className="step-actions">
        <button className="btn ghost" onClick={() => go(k - 1)} disabled={k === 0}>← Back</button>
        <button className="btn ghost" onClick={onDone}>Skip this lesson</button>
        <span className="spacer" />
        <button className="btn lesson-next" onClick={next}>{nextLabel} →</button>
      </div>
    </section>
  );
}

/** The lessons that come before a step's build. Each lesson is marked done or skipped by the learner; neither is tested. */
function useLessons(lessons: Lesson[] | undefined, guideKey: string, stepKey: string) {
  const { state, update } = useApp();
  const prog = state.guideProgress[guideKey] || {};
  const k = (i: number) => `learn:${stepKey}:${i}`;
  const set = (i: number, v: boolean) => update(s => ({ ...s, guideProgress: { ...s.guideProgress, [guideKey]: { ...(s.guideProgress[guideKey] || {}), [k(i)]: v } } }));
  const list = lessons ?? [];
  const next = list.findIndex((_, i) => !prog[k(i)]);
  return { list, next, set };
}

function LessonsDone({ lessons, onOpen }: { lessons: Lesson[]; onOpen: (i: number) => void }) {
  return (
    <div className="lessons-done">
      <div className="lbl">Lessons for this step</div>
      {lessons.map((c, i) => <div key={i} className="row lessons-done-row"><span className={`subject s-${c.subject.toLowerCase()}`}>{c.subject}</span><span>✓ <Md text={c.title} /></span><span className="spacer" /><button className="btn small ghost" onClick={() => onOpen(i)}>Open again</button></div>)}
    </div>
  );
}

/** One small build task as a card: task, where, pattern, check, hints revealed one by one, and the usual mistakes. */
function TaskCard({ t, i, n, done, onToggle }: { t: BuildTask; i: number; n: number; done: boolean; onToggle: () => void }) {
  const [hints, setHints] = useState(0);
  const total = t.hints?.length ?? 0;
  return (
    <section className={`task-card${done ? ' done' : ''}`} aria-label={`Task ${i + 1} of ${n}`}>
      <div className="task-head">
        <label className="task-tick"><input type="checkbox" checked={done} onChange={onToggle} aria-label={`Task ${i + 1} done`} /><span className="task-num">Task {i + 1} of {n}</span></label>
      </div>
      <Md as="p" className="task-text" text={t.task} />
      {t.goal && <div className="task-goal"><div className="task-lbl">What we want</div><Md as="p" text={t.goal} /></div>}
      {t.how?.length ? <div className="task-how"><div className="task-lbl">How it works</div><ol>{t.how.map((h, j) => <Md key={j} as="li" text={h} />)}</ol></div> : null}
      {t.where && <div className="task-where"><span className="task-lbl">Where</span> <Md text={t.where} /></div>}
      {t.pattern && <div className="task-pattern"><div className="task-lbl">Pattern{t.patternNote ? '' : ' to copy from'}</div>{t.patternNote && <Md as="p" className="faint small" text={t.patternNote} />}<CodeBlock code={t.pattern} />{t.names?.length ? <ul className="task-names">{t.names.map(([n, m], j) => <li key={j}><code>{n}</code> means <Md text={m} /></li>)}</ul> : null}</div>}
      {t.check && <div className="task-check"><span className="task-lbl">Check</span> <Md text={t.check} /></div>}
      {total > 0 && <div className="task-hints">
        {t.hints!.slice(0, hints).map((h, j) => <div key={j} className="hint"><span className="task-lbl">Hint {j + 1}</span> <Md text={h} /></div>)}
        {hints < total && <button className="btn small ghost" onClick={() => setHints(h => h + 1)}>{hints === 0 ? 'Stuck? Show a hint' : hints === total - 1 ? 'Still stuck? Show the answer' : 'Show the next hint'} ({hints + 1} of {total})</button>}
      </div>}
      {t.mistakes?.length ? <details className="task-mistakes"><summary>If it went wrong</summary>
        <ul>{t.mistakes.map(([see, why], j) => <li key={j}><strong><Md text={see} /></strong> <Md text={why} /></li>)}</ul>
      </details> : null}
    </section>
  );
}

function TaskList({ tasks, guideKey, stepKey }: { tasks: BuildTask[]; guideKey: string; stepKey: string }) {
  const { state, update } = useApp();
  const prog = state.guideProgress[guideKey] || {};
  const k = (i: number) => `task:${stepKey}:${i}`;
  const toggle = (i: number) => update(s => ({ ...s, guideProgress: { ...s.guideProgress, [guideKey]: { ...(s.guideProgress[guideKey] || {}), [k(i)]: !(s.guideProgress[guideKey] || {})[k(i)] } } }));
  const left = tasks.filter((_, i) => !prog[k(i)]).length;
  return (
    <div className="block tasks">
      <div className="lbl">Build it, one small task at a time{left ? ` · ${left} to go` : ' · all done'}</div>
      {tasks.map((t, i) => <TaskCard key={i} t={t} i={i} n={tasks.length} done={!!prog[k(i)]} onToggle={() => toggle(i)} />)}
    </div>
  );
}

function StepView({ n, label, isLast, st, done, onToggle, onPrev, onNext, pid, guideKey }: { n: number; label: string; isLast: boolean; st: EffStep; done: boolean; onToggle: () => void; onPrev: () => void; onNext: () => void; pid: string; guideKey: string }) {
  const { state } = useApp(); const a = state.settings.assistance;
  const [showOrig, setShowOrig] = useState(false);
  const L = useLessons(st.lessons, guideKey, st.key);
  const [toBuild, setToBuild] = useState(false);
  const inLesson = L.next >= 0 && !toBuild;
  const card = useRef<HTMLElement>(null);
  const wasLesson = useRef(inLesson);
  useEffect(() => { if (wasLesson.current && !inLesson) readNow(card.current); wasLesson.current = inLesson; }, [inLesson]);
  const s = showOrig && st.revised ? { ...st, ...st.revised.original } : st;
  const code = s.code ? (isTestCode(s.code) || a === 'full'
    ? <div className="block"><div className="lbl code">Write this in the file</div><CodeBlock code={s.code} /></div>
    : <div className="block"><div className="lbl code">Code for this step</div><Reveal label="Reveal the code" prompt="Write it from the instructions first. Reveal only to compare."><CodeBlock code={s.code} /></Reveal></div>) : null;
  const doList = s.tasks?.length ? <TaskList tasks={s.tasks} guideKey={guideKey} stepKey={st.key} /> : s.do?.length ? <div className="block"><div className="lbl">Do this</div><ol className="do">{s.do.map((d, i) => <Md key={i} as="li" text={d} />)}</ol></div> : null;
  return (
    <article ref={card} id={`step-${n}`} className={`step-card ${inLesson ? 'is-lesson' : 'is-build'}`} aria-labelledby={`st-${n}`}>
      <div className="tag-row">
        {n > 0 && <span className={`mode-chip ${inLesson ? 'm-lesson' : 'm-build'}`}>{inLesson ? 'Learn' : 'Build'}</span>}
        <span className="kicker">{label}</span>{st.extra && <span className="badge violet">optional</span>}
        {st.origin === 'added' && <span className="badge violet">new step · audit {st.item}</span>}
        {st.revised && <span className="badge violet">revised · audit {st.item}</span>}
        {st.revised && <button className="btn small ghost" onClick={() => setShowOrig(o => !o)}>{showOrig ? 'Show revised' : 'Show original text'}</button>}
        {done && <span className="badge green">done</span>}
      </div>
      <h2 id={`st-${n}`}><Md text={s.t} /></h2>
      {inLesson && <LessonView key={L.next} lesson={L.list[L.next]} i={L.next} n={L.list.length} onDone={() => L.set(L.next, true)} onSkipAll={() => setToBuild(true)} />}
      {!inLesson && <>
      {(() => { const ep = stepEpisode(pid, n); return ep ? <EpisodeCard ep={ep} /> : null; })()}
      {st.optional && <p className="notice violet" style={{ margin: '6px 0 10px' }}>{st.optional}</p>}
      {s.why && <p className="why"><Md text={s.why} /></p>}
      {L.list.length > 0 && <LessonsDone lessons={L.list} onOpen={i => { L.set(i, false); setToBuild(false); }} />}
      <StepVisuals visuals={st.visuals} />
      {a === 'independent' && doList ? <div className="block"><Reveal label="Show detailed instructions" prompt="Independent mode: plan this step from its goal and expected result.">{doList}</Reveal></div> : doList}
      {st.tree && <div className="block"><div className="lbl">Your folder should look like this</div><CodeBlock code={st.tree} kind="tree" /></div>}
      {code}
      {s.run && <div className="block"><div className="lbl run">Run this</div><CodeBlock code={s.run} kind="cmd" /></div>}
      {s.see && <div className="block"><div className="lbl see">You should see</div><div className="see"><Md text={s.see} /></div></div>}
      {s.hint && <div className="block">{a === 'full' ? <div className="hint"><Md text={s.hint} /></div> : <Reveal label="Show hint" prompt="Stuck on this step?"><div className="hint"><Md text={s.hint} /></div></Reveal>}</div>}
      {isLast && <p className="notice" style={{ margin: '10px 0 0' }}>
        This write-up is the artefact that outlives the project. Put it in the repository as <code>REPORT.md</code>,
        in the standard six sections: problem, model and assumptions, verification, validation, results with
        uncertainty, limits. <Link to="/report">The report template</Link> says what goes in each and what is
        usually got wrong. Write it before starting the next project, while you still remember which tolerance
        you chose and why.
      </p>}
      </>}
      {!inLesson && <div className="step-actions">
        <button className="btn ghost" onClick={onPrev} disabled={n === 0}>← Back</button>
        <span className="spacer" />
        <Link className="btn small ghost" to={`/journal?new=debugging&ref=${pid}&step=${n}`}>Log a debugging lesson</Link>
        {<button className={`btn ${done ? '' : 'primary'}`} onClick={() => { onToggle(); if (!done) onNext(); }}>{done ? 'Untick' : isLast ? 'Done' : st.extra ? 'Done — back to the main path →' : 'Done — next step →'}</button>}
        {done && !isLast && <button className="btn ghost" onClick={onNext}>Next →</button>}
      </div>}
    </article>
  );
}

function BuildTab({ p, eg, guideKey }: { p: P; eg: EffGuide; guideKey: string }) {
  const { state, toggleStep, setSettings } = useApp();
  const [params, setParams] = useSearchParams();
  const prog = state.guideProgress[guideKey] || {};
  const steps = eg.steps;
  const want = params.get('step');
  // The main path; "Go further" extras sit outside it and are numbered separately.
  const main = steps.map((_, i) => i).filter(i => !steps[i].extra);
  const extras = steps.map((_, i) => i).filter(i => steps[i].extra);
  const firstOpen = Math.max(0, steps.findIndex(s => !prog[s.key] && !s.optional && !s.extra));
  const cur = Math.min(steps.length - 1, want !== null ? Number(want) : firstOpen);
  const [all, setAll] = useState(false);
  const go = (n: number) => { params.set('step', String(Math.max(0, Math.min(steps.length - 1, n)))); setParams(params, { replace: true }); window.scrollTo({ top: 0, behavior: state.settings.reducedMotion ? 'auto' : 'smooth' }); };
  const toggle = (i: number) => toggleStep(guideKey, steps[i].key, `${p.id} step ${i}: ${stripMarkup(steps[i].t)}`);
  const req = main.filter(i => !steps[i].optional), doneN = req.filter(i => prog[steps[i].key]).length;
  // Where Back and Next go: along the main path, or back to it from an extra.
  const pos = (i: number) => main.indexOf(i);
  const nextOf = (i: number) => (steps[i].extra ? main.find(m => m > i) ?? main[main.length - 1] : main[pos(i) + 1] ?? i);
  const prevOf = (i: number) => (steps[i].extra ? [...main].reverse().find(m => m < i) ?? 0 : main[pos(i) - 1] ?? i);
  useEffect(() => { if (all && want !== null) document.getElementById(`step-${want}`)?.scrollIntoView(); }, [all]); // eslint-disable-line react-hooks/exhaustive-deps
  const view = (i: number) => steps[i].extra
    ? <StepView key={steps[i].key} n={i} label={`Go further ${extras.indexOf(i) + 1} of ${extras.length}`} isLast={false} st={steps[i]} pid={p.id} guideKey={guideKey} done={!!prog[steps[i].key]} onToggle={() => toggle(i)} onPrev={() => go(prevOf(i))} onNext={() => go(nextOf(i))} />
    : <StepView key={steps[i].key} n={i} label={`Step ${pos(i)} of ${main.length - 1}`} isLast={pos(i) === main.length - 1} st={steps[i]} pid={p.id} guideKey={guideKey} done={!!prog[steps[i].key]} onToggle={() => toggle(i)} onPrev={() => go(prevOf(i))} onNext={() => go(nextOf(i))} />;
  return (
    <div>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <span className="faint" style={{ fontSize: '.85rem' }}>{doneN} of {req.length} steps done</span>
        <span className="spacer" />
        <div className="seg" role="group" aria-label="Commands for">{(['win', 'gitbash', 'unix'] as const).map(o => <button key={o} className={state.settings.os === o ? 'on' : ''} onClick={() => setSettings({ os: o })}>{OS_LABEL[o]}</button>)}</div>
        <select aria-label="Help level" value={state.settings.assistance} onChange={e => setSettings({ assistance: e.target.value as 'full' | 'guided' | 'independent' })} style={{ width: 'auto' }}>
          <option value="full">Help: full</option><option value="guided">Help: guided</option><option value="independent">Help: independent</option>
        </select>
        <button className="btn small ghost" onClick={() => setAll(a => !a)}>{all ? 'One step at a time' : 'Show all steps'}</button>
      </div>
      <nav className="stepper" aria-label="Steps">
        {main.map((i, k) => { const s = steps[i]; return <button key={s.key} title={stripMarkup(s.t)} aria-label={`Step ${k}${prog[s.key] ? ' (done)' : ''}`} aria-current={i === cur ? 'step' : undefined}
          className={`${prog[s.key] ? 'done' : ''} ${i === cur ? 'on' : ''} ${s.origin === 'added' ? 'added' : ''} ${s.optional ? 'opt' : ''}`} onClick={() => { setAll(false); go(i); }}>{prog[s.key] ? '✓' : k}</button>; })}
        {extras.length > 0 && <button className="go-further-pill" onClick={() => document.getElementById('go-further')?.scrollIntoView({ behavior: state.settings.reducedMotion ? 'auto' : 'smooth' })}>+ Go further · {extras.length} optional</button>}
      </nav>
      {cur === 0 && !all && startEpisode(p.id) && !state.guideProgress[p.id]?.['ep:' + startEpisode(p.id)!.id] && <EpisodeCard ep={startEpisode(p.id)!} />}
      {(all ? main : [cur]).map(view)}
      {extras.length > 0 && <section className="extras" id="go-further" aria-labelledby="go-further-h">
        <h3 id="go-further-h">Go further <span className="badge violet">optional</span></h3>
        <p className="faint small">{extras.length} extra steps for after you finish. They don't count towards your progress: pick any, in any order.</p>
        <ul>{extras.map(i => <li key={steps[i].key}><button className={`linklike ${i === cur ? 'on' : ''}`} onClick={() => { setAll(false); go(i); }}>{prog[steps[i].key] ? '✓ ' : ''}{stripMarkup(steps[i].t)}</button> <span className="faint">{steps[i].extra}</span></li>)}</ul>
      </section>}
      {SNAPSHOTS[p.id] && <details style={{ marginTop: 16 }}>
        <summary className="muted" style={{ fontSize: '.88rem' }}>API down? Backup data for this project</summary>
        <ul className="list" style={{ marginTop: 8, fontSize: '.88rem' }}>{SNAPSHOTS[p.id].map(s => <li key={s.file}>{s.what}: <a href={snapshotUrl(s.file)} target="_blank" rel="noreferrer"><code>{s.file}</code></a></li>)}</ul>
        <p className="faint" style={{ fontSize: '.8rem', marginTop: 6 }}>Load it with <code>requests.get(URL).json()</code> instead of the API address. If a link gives 404, run “Refresh data snapshots” once in your repository's Actions tab. <a href={snapshotsPage} target="_blank" rel="noreferrer">All snapshots</a></p>
      </details>}
      <p className="faint" style={{ marginTop: 16, fontSize: '.82rem' }}>Coming back another day? Run these first: <code>{comeBackCommands(eg.guide.slug, state.settings.os).replace('\n', ' ; ')}</code></p>
    </div>
  );
}

function FinishTab({ p, eg, guideKey }: { p: P; eg?: EffGuide; guideKey: string }) {
  const { state, done, toggleStep, toggleMilestone, setCompleted, projects } = useApp();
  const nav = useNavigate();
  const prog = state.guideProgress[guideKey] || {};
  const ms = milestonesFor(p, state.approvals); const mprog = state.milestones[p.id] || {};
  const rev = revisionsFor(p.id, state.approvals).approved.filter(r => r.kind !== 'text');
  const coveredByGuide = new Set((eg?.steps ?? []).filter(s => s.origin === 'added').map(s => s.item));
  const extra = rev.filter(r => !coveredByGuide.has(r.item));
  const checks = eg?.done ?? [];
  const openChecks = checks.filter((_, i) => !prog['d' + i]).length;
  const [confirm, setConfirm] = useState(false);
  const isDone = done.has(p.id);
  const nextP = projects[projects.findIndex(x => x.id === p.id) + 1];
  return (
    <div className="stack" style={{ gap: 28 }}>
      <section>
        <h2>How you will know it is right</h2>
        <div className="stack sm" style={{ marginTop: 10 }}>{validationText(p, state.approvals).map((v, i) => <div key={i} className="oracle"><span className="o">CHECK {i + 1}</span><span>{v.text} {v.item && <span className="badge violet">revised · {v.item}</span>}</span></div>)}</div>
      </section>
      {checks.length > 0 && <section>
        <h2>You are finished when all of these are true</h2>
        <ul className="checklist" style={{ marginTop: 10 }}>
          {checks.map((d, i) => <li key={i} className={prog['d' + i] ? 'on' : ''}><input type="checkbox" checked={!!prog['d' + i]} onChange={() => toggleStep(guideKey, 'd' + i, `${p.id} finish check ${i + 1}`)} aria-label={`Finish check ${i + 1}`} /><span>{d.item && <span className="badge violet" style={{ marginRight: 6 }}>revised · {d.item}</span>}<Md text={d.text} /></span></li>)}
        </ul>
      </section>}
      {extra.length > 0 && <section>
        <h2>Audit additions without a written step yet</h2>
        <p className="faint" style={{ fontSize: '.85rem', margin: '4px 0 10px' }}>Approved by you. Their full step-by-step text arrives with this project's stage.</p>
        <ul className="checklist">{extra.map((r, i) => <li key={i} className={mprog['a' + i] ? 'on' : ''}><input type="checkbox" checked={!!mprog['a' + i]} onChange={() => toggleMilestone(p.id, 'a' + i, `${p.id} audit addition ${r.item}`)} aria-label={`Audit addition ${i + 1}`} /><span><span className="badge violet" style={{ marginRight: 6 }}>{r.item}</span>{r.text}</span></li>)}</ul>
      </section>}
      {ms.length > 0 && <details>
        <summary className="muted">Specification milestones ({ms.filter(m => mprog[m.index]).length}/{ms.length})</summary>
        <ul className="checklist" style={{ marginTop: 10 }}>{ms.map(m => <li key={m.index} className={`${mprog[m.index] ? 'on' : ''} ${m.optional ? 'optional' : ''}`}><input type="checkbox" checked={!!mprog[m.index]} onChange={() => toggleMilestone(p.id, m.index, `${p.id} milestone ${m.index + 1}`)} aria-label={`Milestone ${m.index + 1}`} /><span>{m.optional && <span className="badge violet" style={{ marginRight: 6 }}>optional</span>}{m.text}</span></li>)}</ul>
      </details>}
      <section className={`panel ${isDone ? '' : 'accent'}`}>
        {isDone ? <p>Marked complete. <button className="btn small ghost" onClick={() => setCompleted(p.id, false)}>Undo</button></p> : <>
          <p className="muted" style={{ marginBottom: 12 }}>{openChecks === 0 ? 'Every finish check is ticked.' : `${openChecks} finish check(s) are not ticked yet.`} Completion is your honest judgement; it unlocks what depends on this project.</p>
          {!confirm || openChecks === 0 ? <button className="btn primary" onClick={() => (openChecks === 0 ? setCompleted(p.id, true) : setConfirm(true))}>Mark this project complete</button>
            : <div className="row" style={{ flexWrap: 'wrap' }}><span className="notice">Some checks are open. Mark complete anyway?</span><button className="btn primary" onClick={() => { setCompleted(p.id, true); setConfirm(false); }}>Yes, it is validated</button><button className="btn ghost" onClick={() => setConfirm(false)}>Not yet</button></div>}
        </>}
        {isDone && nextP && <div className="row" style={{ marginTop: 10 }}><button className="btn primary" onClick={() => nav(`/project/${nextP.id}`)}>Next: {nextP.id} {nextP.title.split(':')[0]} →</button></div>}
      </section>
    </div>
  );
}

function SpecOnly({ p }: { p: P }) {
  return (
    <div className="stack">
      {p.labWidget && <VizWidget name={p.labWidget} />}
      <p className="lead">{p.summary}</p>
      <div className="notice violet">New project from the audit ({p.auditItem}). Its full build guide — tests first, numbered steps, every expected value computed and checked — is being written stage by stage and arrives with Stage {p.stage}. Nothing here is invented ahead of that.</div>
      <section><h2>Expected results</h2><div className="stack sm" style={{ marginTop: 8 }}>{(p.oracles ?? []).map((o, i) => <div key={i} className="oracle"><span className="o">ORACLE</span><span>{o}</span></div>)}</div></section>
      {p.labWidget && <Link className="btn" to={`/lesson/${p.labWidget}`}>Open the lesson for this idea</Link>}
    </div>
  );
}

export default function Project() {
  const { id = '' } = useParams();
  const { projectById, state, done, log } = useApp();
  const p = projectById(id);
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab'); const tab = (raw === 'validate' ? 'finish' : raw === 'debug' ? 'stuck' : raw === 'science' || raw === 'audit' ? 'details' : raw) as Tab | null;
  const twoDAllowed = state.decisions.twoD === 'toggle' && !!GUIDES_2D[id];
  const [twoD, setTwoD] = useState(false);
  const eg = useMemo(() => (p ? effectiveGuide(p, state.approvals, twoD && twoDAllowed) : undefined), [p, state.approvals, twoD, twoDAllowed, state.settings.os]); // eslint-disable-line react-hooks/exhaustive-deps
  usePage(p ? `${p.id} · ${p.title.split(':')[0]}` : 'Project not found', p ? [{ label: 'Curriculum', to: '/curriculum' }, { label: `Stage ${p.stage}`, to: `/curriculum?stage=${p.stage}` }, { label: p.id }] : undefined);
  useEffect(() => { if (p) log({ kind: 'visit', ref: p.id, label: `Opened ${p.id}` }); }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return <div className="empty">No project with id “{id}”. <Link to="/curriculum">Back to the curriculum</Link></div>;
  const guideKey = twoD && twoDAllowed ? `${id}@2d` : id;
  const active: Tab = tab ?? (eg && state.guideProgress[guideKey] ? 'build' : 'overview');
  const setTab = (t: Tab) => { params.set('tab', t); params.delete('step'); setParams(params); };
  const locked = !isUnlocked(p, done);
  const stepWidget = (() => { // fallback: the widget the guide uses most (scene windows excluded)
    const n: Record<string, number> = {};
    eg?.steps.forEach(x => x.visuals?.forEach(v => { if (!/^win/.test(v.widget)) n[v.widget] = (n[v.widget] || 0) + 1; }));
    return Object.entries(n).sort((x, y) => y[1] - x[1])[0]?.[0];
  })();
  const NEW_HERO: Record<string, [string, string]> = {
    s4p8: ['poisson', 'Play with the idea first: a 2D potential relaxing towards the solution, the heart of this project.'],
    s4p9: ['ising', 'Play with the idea first: a magnet made of spins. Change the temperature and watch order appear or melt.'],
    s5p7: ['traces', 'Play with the idea first: four random walkers that start far apart and end up sampling the same answer.'],
  };
  const hero = REDESIGNED_HERO[p.id] ?? HERO_VIZ[p.id] ?? NEW_HERO[p.id] ?? (p.labWidget ? [p.labWidget, ''] as [string, string] : stepWidget ? [stepWidget, 'Play with the idea first. This is the heart of the project.'] as [string, string] : undefined);
  const stepVisualCount = eg?.steps.filter(x => x.visuals?.length).length ?? 0;
  const lessons = Object.values(LESSONS).filter(l => hero?.[0] === l.id);
  const download = () => { if (!eg) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([guideMarkdown(p, eg.guide)], { type: 'text/markdown' })); a.download = `${eg.guide.slug}-GUIDE.md`; document.body.appendChild(a); a.click(); a.remove(); };
  const why = specText(p, 'deliverableWhy', state.approvals);
  const f = FINDINGS[p.id]; const rv = revisionsFor(p.id, state.approvals);

  return (
    <div className="page">
      <div className="tag-row"><span className="mono faint">{p.id}</span><span className="faint">· Stage {p.stage} · {p.time}</span><DomainBadge domain={p.domain} /><WrittenBadge p={p} />
        {done.has(p.id) && <span className="badge green">complete</span>}{locked && <span className="badge amber">locked</span>}</div>
      <h1 style={{ margin: '8px 0 6px' }}>{p.title}</h1>
      {p.specRevised && <p className="faint" style={{ fontSize: '.8rem', margin: '0 0 6px' }}><span className="badge violet">revised · {p.specRevised}</span> The description was corrected to match what the guide actually builds. The original text is under Details.</p>}
      {p.firstWin && <p className="lead"><b style={{ color: 'var(--accent)' }}>Your first win · </b>{p.firstWin.replace(/^(Early win|Within the first (hour|sitting)): ?/, '')}</p>}
      {locked && <p className="notice" style={{ marginTop: 12 }}>Locked until {p.prereqs.filter(q => !done.has(q)).map((q, i) => <span key={q}>{i ? ', ' : ''}<Link to={`/project/${q}`}>{q}</Link></span>)} {p.prereqs.filter(q => !done.has(q)).length > 1 ? 'are' : 'is'} complete. You can still read everything.</p>}

      <div className="tabs" role="tablist">
        {TABS.filter(t => eg || ['overview', 'notes', 'details'].includes(t.id)).map(t => <button key={t.id} role="tab" aria-selected={active === t.id} className={active === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </div>

      {active === 'overview' && (!eg ? <SpecOnly p={p} /> : (
        <div className="stack" style={{ gap: 24 }}>
          {startEpisode(p.id) && <EpisodeCard ep={startEpisode(p.id)!} />}
          {hero && <section><VizWidget name={hero[0]} caption={hero[1] || null} /></section>}
          {stepVisualCount > 0 && <p className="faint" style={{ fontSize: '.85rem', margin: '-8px 0 0' }}>▶ {stepVisualCount} of the {eg!.steps.length} build steps have their own live visual. Open <button className="linklike" onClick={() => setTab('build')}>Build</button> to see them, one per step.</p>}
          <section>
            <h2>What you are building</h2>
            <div style={{ marginTop: 8 }}>{paragraphs(p.explain).map((h, i) => <Html key={i} html={h} className="g-p" />)}</div>
          </section>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn primary" style={{ fontSize: '1rem', padding: '11px 20px' }} onClick={() => setTab('build')}>Start building →</button>
            {lessons.map(l => <Link key={l.id} className="btn ghost" to={`/lesson/${l.id}`}>Lesson: {l.question}</Link>)}
          </div>
        </div>))}

      {active === 'build' && eg && <>
        {twoDAllowed && <div className="seg" style={{ marginBottom: 12 }}><button className={!twoD ? 'on' : ''} onClick={() => setTwoD(false)}>3D (Ursina)</button><button className={twoD ? 'on' : ''} onClick={() => setTwoD(true)}>2D version</button></div>}
        <BuildTab key={p.id + guideKey} p={p} eg={eg} guideKey={guideKey} />
      </>}
      {active === 'finish' && <FinishTab p={p} eg={eg} guideKey={guideKey} />}
      {active === 'stuck' && (eg?.stuck.length ? <div className="stack">
        <p className="muted">Symptom on the left, cause and fix on the right.</p>
        <div className="stuck">{eg.stuck.flatMap(([a, b, item], i) => [<div key={'a' + i}>{item && <span className="badge violet" style={{ marginRight: 6 }}>revised</span>}<Md text={a} /></div>, <div key={'b' + i}><Md text={b} /></div>])}</div>
        <details><summary className="muted">Log a debugging lesson</summary><div style={{ marginTop: 10 }}><QuickNote defaultKind="debugging" refTo={{ type: 'project', id: p.id, label: p.id }} placeholder="Symptom → cause → fix." /></div></details>
      </div> : <div className="empty">No stuck table for this project.</div>)}
      {active === 'notes' && <NotesTab p={p} />}
      {active === 'details' && (
        <div className="stack" style={{ gap: 22 }}>
          <section><h3>Why it matters</h3><p style={{ marginTop: 6 }}>{p.context}</p></section>
          <section><h3>Deliverable</h3><p style={{ marginTop: 6 }}><b>{p.deliverableType}.</b> {why.text} {why.item && <span className="badge violet">revised · {why.item}</span>}</p><p className="muted" style={{ marginTop: 6 }}>Data: {p.dataSource}</p></section>
          <div className="concepts">{(['math', 'physics', 'programming'] as const).map(k => <div key={k}><h4>{k === 'math' ? 'Mathematics' : k === 'physics' ? 'Physics & science' : 'Computing'}</h4><ul className="list" style={{ fontSize: '.88rem' }}>{p.concepts[k].map(c => <li key={c}>{c}</li>)}</ul></div>)}</div>
          {eg?.guide.words?.length ? <section><h3>Words you will meet</h3><dl className="dl" style={{ marginTop: 8 }}>{eg.guide.words.map(([t, m]) => [<dt key={'t' + t}><Md text={t} /></dt>, <dd key={'d' + t}><Md text={m} /></dd>])}</dl></section> : null}
          {p.extensions.length > 0 && <section><h3>Extensions</h3><ul className="list" style={{ marginTop: 6 }}>{p.extensions.map(e => <li key={e}>{e}</li>)}</ul></section>}
          {(f || rv.approved.length > 0) && <section><h3>Scientific audit</h3>
            {f && <p className="muted" style={{ marginTop: 6 }}><span className="badge">{f.depth}</span> {f.issue}</p>}
            {rv.approved.length > 0 && <ul className="list" style={{ marginTop: 8, fontSize: '.9rem' }}>{rv.approved.map((x, i) => <li key={i}><span className="badge violet">{x.item}</span> {x.text}</li>)}</ul>}
          </section>}
          <details><summary className="muted">Original technical specification</summary><p style={{ marginTop: 8, fontSize: '.92rem' }}>{p.problem}</p></details>
          <div className="row">{eg && <button className="btn small ghost" onClick={download}>Download guide (.md)</button>}{!eg && state.decisions.guides && <span className="faint" style={{ fontSize: '.8rem' }}>Decision 1: {DECISIONS[0].options.find(o => o.id === state.decisions.guides)?.label}</span>}</div>
        </div>)}
    </div>
  );
}

function NotesTab({ p }: { p: P }) {
  const { state } = useApp();
  const notes = state.journal.filter(j => j.ref?.id === p.id || j.ref?.id?.startsWith?.(`/project/${p.id}`));
  return (
    <div className="stack">
      <section className="panel">
        <h3 style={{ marginBottom: 6 }}>Reflect and report</h3>
        <p className="muted" style={{ fontSize: '.9rem', marginBottom: 10 }}>Which check would have caught a wrong answer? Where does your model stop being trustworthy? What would you test next?</p>
        <QuickNote defaultKind="reflection" refTo={{ type: 'project', id: p.id, label: p.id }} />
      </section>
      {notes.map(n => <div key={n.id} className="entry"><header><span className="badge">{n.kind}</span><b>{n.title}</b></header><div className={`body ${n.kind === 'derivation' ? 'mono' : ''}`}>{n.body}</div></div>)}
    </div>
  );
}
