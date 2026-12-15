import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from '../src/App';
import { CURRICULUM_IDS } from '../src/content/curriculum';
import { LAND_TASKS } from '../src/content/v3/tasks0';

const go = (hash: string) => { window.location.hash = hash; return render(<App />); };
beforeEach(() => { localStorage.clear(); });
afterEach(() => { cleanup(); window.location.hash = ''; });

describe('application shell', () => {
  it('dashboard shows one next action', async () => {
    go('#/');
    expect(await screen.findByText('Your next action')).toBeInTheDocument();
    expect(screen.getByText('Set up your computer')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open Setup/ })).toHaveAttribute('href', '#/setup');
  });
  const routes: [string, RegExp][] = [
    ['#/curriculum', /^Curriculum$/], ['#/lab', /^Concept lab$/], ['#/review', /^Review$/], ['#/journal', /Scientific journal/],
    ['#/setup', /Setup: do this once/], ['#/roadmaps', /^Roadmaps$/], ['#/capstone', /^Capstone$/], ['#/audit', /Scientific audit/],
    ['#/report', /^The report template$/], ['#/settings', /Settings & account/], ['#/about', /How this app teaches/], ['#/nope', /does not exist/],
  ];
  for (const [hash, heading] of routes) {
    it(`renders ${hash}`, async () => {
      go(hash);
      await waitFor(() => expect(screen.getAllByText(heading).length).toBeGreaterThan(0));
    });
  }
});

describe('every project workspace opens', () => {
  for (const id of CURRICULUM_IDS) {
    it(id, async () => {
      go(`#/project/${id}?tab=build`);
      expect((await screen.findAllByText(id)).length).toBeGreaterThan(0);
      expect(screen.queryByText(/Something broke/)).toBeNull();
    });
  }
});

describe('progress is real and persistent', () => {
  it('ticking a build step saves it in the new and the original storage keys', async () => {
    go('#/project/n0p1?tab=build&step=0');
    fireEvent.click(await screen.findByRole('button', { name: /Done — next step/ }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('cslab_state_v1')!).guideProgress.n0p1.s0).toBe(true));
    expect(JSON.parse(localStorage.getItem('cs_guide_progress_v1')!).n0p1.s0).toBe(true);
    cleanup();
    go('#/');
    expect(await screen.findByText(/Step \d/)).toBeInTheDocument();
  });
  it('a step opens on its lessons, one screen at a time, remembers each lesson, and lets the learner skip to the build', async () => {
    go('#/project/n0p1?tab=build&step=1');
    expect(await screen.findByText('Lesson 1 of 4')).toBeInTheDocument();
    expect(screen.getByText('Everyday meaning')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }));
    expect(await screen.findByText('Picture')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Skip this lesson' }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('cslab_state_v1')!).guideProgress.n0p1['learn:s1:0']).toBe(true));
    cleanup();
    go('#/project/n0p1?tab=build&step=1');
    expect(await screen.findByText('Lesson 2 of 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Skip to the build' }));
    expect(await screen.findByText(/Build it, one small task at a time/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Open again' })[0]);
    expect(await screen.findByText('Lesson 1 of 4')).toBeInTheDocument();
  });
  it('a build task reveals its hints one at a time and remembers when it is ticked', async () => {
    // the first card in step 3 to 6 with two hints (a hint, then the answer)
    const sk = [3, 4, 5, 6].find((k) => LAND_TASKS[k - 1].some((t) => (t.hints?.length ?? 0) === 2))!;
    const ti = LAND_TASKS[sk - 1].findIndex((t) => (t.hints?.length ?? 0) === 2);
    go(`#/project/n0p1?tab=build&step=${sk}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Skip to the build' }));
    await screen.findByText(/Build it, one small task at a time/);
    const card = document.querySelectorAll<HTMLElement>('.task-card')[ti];
    expect(card.querySelectorAll('.hint').length).toBe(0);
    fireEvent.click(within(card).getByRole('button', { name: /Stuck\? Show a hint/ }));
    expect(card.querySelectorAll('.hint').length).toBe(1);
    fireEvent.click(within(card).getByRole('button', { name: /Show the answer/ }));
    expect(card.querySelectorAll('.hint').length).toBe(2);
    fireEvent.click(within(card).getByRole('checkbox'));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('cslab_state_v1')!).guideProgress.n0p1[`task:s${sk}:${ti}`]).toBe(true));
  });
  it('a board is written one line at a time, and a numeric answer is checked', async () => {
    go('#/project/n0p1?tab=build&step=3');
    expect(await screen.findByText('Lesson 1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Go to screen 3' }));
    expect(await screen.findByText('On the board')).toBeInTheDocument();
    expect(document.querySelectorAll('.board-line').length).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'Next line →' }));
    expect(document.querySelectorAll('.board-line').length).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Go to screen 6' }));
    const box = await screen.findByLabelText('Your answer');
    fireEvent.change(box, { target: { value: '20' } }); fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByText(/Not yet/)).toBeInTheDocument();
    fireEvent.change(box, { target: { value: '164' } }); fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByText('Correct')).toBeInTheDocument();
  });
  it('original-app progress already in this browser is picked up', async () => {
    localStorage.setItem('compsci_curriculum_progress_v2', JSON.stringify(['s0p1']));
    go('#/curriculum');
    await screen.findAllByText(/^Curriculum$/);
    expect(JSON.parse(localStorage.getItem('cslab_state_v1')!).completed).toContain('s0p1');
  });
  it('marking complete asks for confirmation while checks are open', async () => {
    go('#/project/n0p1?tab=validate');
    fireEvent.click(await screen.findByRole('button', { name: 'Mark this project complete' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, it is validated' }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('compsci_curriculum_progress_v2')!)).toContain('n0p1'));
  });
});

describe('lesson flow', () => {
  it('predict → experiment → explanation', async () => {
    go('#/lesson/integrators');
    fireEvent.click(await screen.findByRole('button', { name: /I have the question in mind/ }));
    fireEvent.click(screen.getByRole('radio', { name: '16×' }));
    expect(await screen.findByText(/Try this:/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /I have seen it happen/ }));
    expect(await screen.findByText(/RK4 is fourth order/)).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem('cslab_state_v1')!).lessons.integrators;
    expect(saved.prediction).toMatchObject({ choice: 2, correct: true });
  });
});

describe('audit decisions change the curriculum reversibly', () => {
  it('rejecting C1 removes s1p6 and restores it on approve', async () => {
    go('#/audit');
    await screen.findByText(/Scientific audit/);
    expect(screen.getByText(/Archived curriculum projects now:/).textContent).toContain('40');
    const groups = screen.getAllByRole('group', { name: 'Decision for C1' });
    fireEvent.click(groups[0].querySelectorAll('button')[2]);
    await waitFor(() => expect(screen.getByText(/Archived curriculum projects now:/).textContent).toContain('39'));
    fireEvent.click(groups[0].querySelectorAll('button')[0]);
    await waitFor(() => expect(screen.getByText(/Archived curriculum projects now:/).textContent).toContain('40'));
  });
});

describe('journal', () => {
  it('saves a linked entry', async () => {
    go('#/journal?new=derivation&ref=s1p2');
    fireEvent.change(await screen.findByRole('textbox', { name: 'Note' }), { target: { value: 'f(x+h) = f + h f\' + h²/2 f\'\'' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save to journal' }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('cslab_state_v1')!).journal[0]).toMatchObject({ kind: 'derivation', ref: { id: 's1p2' } }));
  });
});
