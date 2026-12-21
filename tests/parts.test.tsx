import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../src/App';
import { GUIDES_V3 } from '../src/content/v3/index';

afterEach(() => { cleanup(); localStorage.clear(); });

describe('long projects come in parts', () => {
  it('Project 1 has four parts that cover every step in order', () => {
    const g = GUIDES_V3['n0p1'];
    expect(g.parts!.map(p => p.to)).toEqual([6, 11, 15, 19]);
    expect(g.parts![g.parts!.length - 1].to).toBe(g.steps.length);
  });
  it('the build tab shows only the current part, and a part button jumps to the next part', async () => {
    window.location.hash = '#/project/n0p1?tab=build&step=6';
    render(<App />);
    expect(await screen.findByText(/Part 1 of 4/)).toBeInTheDocument();
    // setup (0) and steps 1 to 6
    expect(document.querySelectorAll('.stepper button').length).toBe(7);
    fireEvent.click(screen.getByRole('button', { name: /Part 2 Watch it crash/ }));
    expect(await screen.findByText(/Part 2 of 4/)).toBeInTheDocument();
    expect(document.querySelectorAll('.stepper button').length).toBe(5);
  });
});
