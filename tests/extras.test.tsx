import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../src/App';
import { GUIDES_V3 } from '../src/content/v3/index';

afterEach(() => { cleanup(); localStorage.clear(); });

describe('Project 1 is one week: 10 main steps, the rest optional', () => {
  it('has 10 main steps and 9 extras', () => {
    const s = GUIDES_V3['n0p1'].steps;
    expect(s.filter(x => !x.extra).length).toBe(10);
    expect(s.filter(x => x.extra).map((_, i) => i).length).toBe(9);
  });
  it('the stepper shows setup, the 10 main steps and Git; extras sit in Go further', async () => {
    window.location.hash = '#/project/n0p1?tab=build&step=6';
    render(<App />);
    expect(await screen.findByText('Step 6 of 11')).toBeInTheDocument();
    expect(document.querySelectorAll('.stepper button:not(.go-further-pill)').length).toBe(12);
    expect(screen.getByRole('button', { name: '+ Go further · 9 optional' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Go further/ })).toBeInTheDocument();
    expect(screen.getByText(/0 of 12 steps done/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Find the stall speed/ }));
    expect(await screen.findByText('Go further 1 of 9')).toBeInTheDocument();
  });
});
