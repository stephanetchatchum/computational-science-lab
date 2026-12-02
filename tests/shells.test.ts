import { describe, expect, it } from 'vitest';
import { projectCommands, comeBackCommands, setOS, setupStepsData, setupPageHTML } from '../src/content/legacy/guideExtras.js';
import { GUIDES_V3 } from '../src/content/v3';

const FILES: [string, string][] = [['src/plane.py', 'the aircraft'], ['tests/', 'the checks']];
const PKGS = ['numpy', 'ursina'];

describe('the three shells each get commands that work in that shell', () => {
  it('PowerShell uses Windows paths and PowerShell built-ins', () => {
    const c = projectCommands('nobody-is-flying-it', PKGS, FILES, 'win');
    expect(c).toContain('py -m venv .venv');
    expect(c).toContain('.venv\\Scripts\\Activate.ps1');
    expect(c).toContain('New-Item -ItemType File -Force');
    expect(c).not.toContain('source ');
    expect(c).not.toContain('touch ');
    expect(comeBackCommands('x', 'win')).toContain('.venv\\Scripts\\Activate.ps1');
  });

  it('Git Bash uses bash commands with the Windows venv layout', () => {
    const c = projectCommands('nobody-is-flying-it', PKGS, FILES, 'gitbash');
    // bash syntax
    expect(c).toContain('mkdir -p');
    expect(c).toContain('touch ');
    expect(c).toContain('> .gitignore');
    // but the Windows venv layout, which is the mistake this option exists to avoid
    expect(c).toContain('source .venv/Scripts/activate');
    expect(c).not.toContain('.venv/bin/activate');
    expect(c).not.toContain('New-Item');
    expect(comeBackCommands('x', 'gitbash')).toContain('source .venv/Scripts/activate');
  });

  it('Mac and Linux use the posix venv layout', () => {
    const c = projectCommands('nobody-is-flying-it', PKGS, FILES, 'unix');
    expect(c).toContain('python3 -m venv .venv');
    expect(c).toContain('source .venv/bin/activate');
    expect(c).not.toContain('Scripts');
    expect(comeBackCommands('x', 'unix')).toContain('source .venv/bin/activate');
  });

  it('every shell makes the report file and the git repository', () => {
    for (const os of ['win', 'gitbash', 'unix']) {
      const c = projectCommands('nobody-is-flying-it', PKGS, FILES, os);
      expect(c, os).toContain('REPORT.md');
      expect(c, os).toContain('git init');
      expect(c, os).toContain('pip install pytest numpy ursina');
    }
  });
});

describe('the setup page', () => {
  it('offers the three shells in the order PowerShell, Git Bash, Linux/Mac', () => {
    setOS('win');
    const html = setupPageHTML();
    const order = [...html.matchAll(/data-os="(\w+)"/g)].map(m => m[1]).slice(0, 3);
    expect(order).toEqual(['win', 'gitbash', 'unix']);
    expect(html).toContain('Windows (PowerShell)');
    expect(html).toContain('Windows (Git Bash)');
    expect(html).toContain('Linux / Mac');
  });

  it('switches every command when the shell changes', () => {
    setOS('win');
    const ps = setupStepsData();
    setOS('gitbash');
    const gb = setupStepsData();
    setOS('unix');
    const nix = setupStepsData();
    expect(ps[4].run).toContain('.venv\\Scripts\\Activate.ps1');
    expect(gb[4].run).toContain('source .venv/Scripts/activate');
    expect(nix[4].run).toContain('source .venv/bin/activate');
    expect(gb[3].run).toContain('mkdir -p ~/comp-science');
    expect(ps[3].run).toContain('mkdir $HOME\\comp-science');
  });

  it('describes the current curriculum, not the old one', () => {
    setOS('win');
    const html = setupPageHTML();
    // Current project folders.
    expect(html).toContain('nobody-is-flying-it');
    expect(html).toContain('the-edge-of-grip');
    // Not the archived ones.
    expect(html).not.toContain('uncertainty-sandbox');
    expect(html).not.toContain('cannon-game');
    // The tools the later stages actually need, flagged as later.
    for (const t of ['Julia', 'C++ compiler', 'PyTorch', 'Ansys Student', 'MATLAB and Simulink']) {
      expect(html, t).toContain(t);
    }
    // The report rule reached the rules list.
    expect(html).toContain('REPORT.md');
  });

  it('names a first project that exists', () => {
    const slugs = new Set(Object.values(GUIDES_V3).map(g => g.slug));
    for (const slug of ['nobody-is-flying-it', 'the-edge-of-grip', 'blood-over-the-ridge', 'space-debris-warning']) {
      expect(slugs.has(slug), `${slug} must be a real guide slug`).toBe(true);
    }
  });
});
