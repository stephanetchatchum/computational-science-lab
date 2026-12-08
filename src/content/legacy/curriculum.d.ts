export interface Concepts { math: string[]; physics: string[]; programming: string[] }
export interface LegacyProject {
  id: string; title: string; stage: number; domain: string; difficulty: string; time: string;
  prereqs: string[]; concepts: Concepts; context: string; explain: string; firstWin: string; problem: string;
  deliverableType: string; deliverableWhy: string; dataSource: string; milestones: string[]; validation: string[];
  tools: string[]; extensions: string[];
}
export interface LegacyStage { id: number; name: string; tagline: string; summary: string }
/** One screen of a lesson: one idea. */
export interface LessonScreen {
  kind: 'everyday' | 'recall' | 'picture' | 'word' | 'board' | 'play' | 'code' | 'turn';
  title: string;
  text?: string;
  /** Worked maths, revealed one line at a time. */
  board?: string[];
  /** A VIZ widget, with optional starting slider values. */
  figure?: string; params?: Record<string, number>;
  /** A small inline drawing (trusted, written in the content files). */
  svg?: string;
  code?: string;
  /** Your-turn question; a numeric answer is checked within tol. */
  ask?: string; answer?: number; tol?: number; reveal?: string;
}
/** A short lesson taught before a build step. */
export interface Lesson { title: string; subject: 'Maths' | 'Physics' | 'Programming' | 'Control' | 'AI' | 'Statistics' | 'Science'; screens: LessonScreen[] }
export interface GuideStep { lessons?: Lesson[]; t: string; why?: string | null; do: string[]; run: string | null; see: string | null; hint: string | null; code: string | null; top?: string; tree?: string }
export interface Guide { slug: string; pip: string[]; files: [string, string][]; words?: [string, string][]; steps: GuideStep[]; done?: string[]; stuck?: [string, string][] }
export interface Capstone {
  primary: { title: string; domain: string; integrates: string[]; description: string; dataSource: string; deliverableType: string; validation: string };
  alternatives: { title: string; domain: string; description: string }[];
}
export const STAGES: LegacyStage[];
export const PROJECTS: LegacyProject[];
export const CAPSTONE: Capstone;
export const GUIDES: Record<string, Guide>;
export const GUIDES_2D: Record<string, Guide>;
export function S(...a: unknown[]): GuideStep;
