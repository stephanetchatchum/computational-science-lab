/**
 * Shared building blocks for lessons: one function per kind of screen, and helpers for small inline drawings.
 * Every lesson file imports from here so all lessons look and behave the same.
 */
import type { LessonScreen } from '../legacy/curriculum.js';

export const ev = (title: string, text: string, svg?: string): LessonScreen => ({ kind: 'everyday', title, text, ...(svg ? { svg } : {}) });
export const pic = (title: string, text: string, figure: string, params?: Record<string, number>): LessonScreen => ({ kind: 'picture', title, text, figure, ...(params ? { params } : {}) });
export const svgPic = (title: string, text: string, svg: string): LessonScreen => ({ kind: 'picture', title, text, svg });
export const word = (title: string, text: string): LessonScreen => ({ kind: 'word', title, text });
export const board = (title: string, lines: string[], text?: string): LessonScreen => ({ kind: 'board', title, board: lines, ...(text ? { text } : {}) });
export const play = (title: string, text: string, figure: string, params?: Record<string, number>): LessonScreen => ({ kind: 'play', title, text, figure, ...(params ? { params } : {}) });
export const code = (title: string, text: string, snippet: string): LessonScreen => ({ kind: 'code', title, text, code: snippet });
export const turnN = (ask: string, answer: number, tol: number, reveal: string): LessonScreen => ({ kind: 'turn', title: 'Your turn', ask, answer, tol, reveal });
export const turnR = (ask: string, reveal: string): LessonScreen => ({ kind: 'turn', title: 'Your turn', ask, reveal });
export const recall = (title: string, text: string): LessonScreen => ({ kind: 'recall', title, text });

/* Small drawings for the programming lessons. Colours read on the site's dark background. */
export const S = (w: number, h: number, body: string) => `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px" role="img" xmlns="http://www.w3.org/2000/svg" font-family="ui-monospace,Menlo,monospace" font-size="14">${body}</svg>`;
export const T = (x: number, y: number, t: string, fill = '#e6edf3', anchor = 'start', size = 14) => `<text x="${x}" y="${y}" fill="${fill}" text-anchor="${anchor}" font-size="${size}">${t}</text>`;
export const R = (x: number, y: number, w: number, h: number, stroke = '#9d8cff', fill = 'rgba(157,140,255,.12)') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
export const A = (x1: number, y1: number, x2: number, y2: number, col = '#f0883e') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="2.5" marker-end="url(#ah)"/>`;
export const DEFS = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#f0883e"/></marker></defs>`;

