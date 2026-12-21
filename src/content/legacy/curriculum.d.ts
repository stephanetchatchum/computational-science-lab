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
/** One small build task inside a step: what to change, where, a pattern to copy from, how to check it, hints and the usual mistakes. */
export interface BuildTask {
  task: string;
  /** "What we want": the goal in plain words, before any code. */
  goal?: string;
  /** "How it works": the small ideas behind the code, one per item, in order. Every hidden reason and every number explained. */
  how?: string[];
  /** What each name in the pattern means in the learner's own code: [name in the pattern, what it is for you]. */
  names?: [string, string][];
  where?: string;
  /** A similar example (never the learner's exact solution unless it is pure setup). */
  pattern?: string; patternNote?: string;
  /** What you should see or get when it works. */
  check?: string;
  /** Revealed one at a time; the last may show the line. */
  hints?: string[];
  /** [what you see, why it happens and what to do]. */
  mistakes?: [string, string][];
}
export interface GuideStep { lessons?: Lesson[]; tasks?: BuildTask[]; t: string; why?: string | null; do: string[]; run: string | null; see: string | null; hint: string | null; code: string | null; top?: string; tree?: string }
/** A short part of a long project: about ten hours, ending with something visible. `to` is the last guide step (1-based) in the part. */
export interface GuidePart { t: string; finish: string; to: number }
export interface Guide { slug: string; pip: string[]; files: [string, string][]; words?: [string, string][]; steps: GuideStep[]; done?: string[]; stuck?: [string, string][]; parts?: GuidePart[] }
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
