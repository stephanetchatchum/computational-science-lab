/** Every project's lessons, by project id. Project 1 (n0p1) attaches its own in guides0.ts. */
import type { Lesson } from '../../legacy/curriculum.js';
import { LESSONS as L_n0p3 } from './n0p3.js';
import { LESSONS as L_n1p1 } from './n1p1.js';
import { LESSONS as L_n1p2 } from './n1p2.js';
import { LESSONS as L_n2p1 } from './n2p1.js';
import { LESSONS as L_n2p2 } from './n2p2.js';
import { LESSONS as L_n2p4 } from './n2p4.js';
import { LESSONS as L_n3p1 } from './n3p1.js';
import { LESSONS as L_n3p2 } from './n3p2.js';
import { LESSONS as L_n3p3 } from './n3p3.js';
import { LESSONS as L_n3p4 } from './n3p4.js';
import { LESSONS as L_n4p1 } from './n4p1.js';
import { LESSONS as L_n4p2 } from './n4p2.js';
import { LESSONS as L_n4p3 } from './n4p3.js';
import { LESSONS as L_n5p1 } from './n5p1.js';
import { LESSONS as L_n5p3 } from './n5p3.js';

export const LESSONS_BY_PROJECT: Record<string, Lesson[][]> = {
  n0p3: L_n0p3,
  n1p1: L_n1p1,
  n1p2: L_n1p2,
  n2p1: L_n2p1,
  n2p2: L_n2p2,
  n2p4: L_n2p4,
  n3p1: L_n3p1,
  n3p2: L_n3p2,
  n3p3: L_n3p3,
  n3p4: L_n3p4,
  n4p1: L_n4p1,
  n4p2: L_n4p2,
  n4p3: L_n4p3,
  n5p1: L_n5p1,
  n5p3: L_n5p3,
};
