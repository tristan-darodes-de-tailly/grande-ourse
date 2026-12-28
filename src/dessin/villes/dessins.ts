import type { Ville } from '@/domaine/destinations';

import * as barcelone from './barcelone';
import * as berlin from './berlin';
import * as copenhague from './copenhague';
import type { Crayon } from './crayon';
import * as prague from './prague';
import * as rome from './rome';
import * as venise from './venise';
import * as vienne from './vienne';

/** Une ville se dessine en trois plans, du plus lointain au plus proche. */
export type Dessin = Record<'lointain' | 'milieu' | 'premier', (c: Crayon) => void>;

export const DESSINS: Partial<Record<Ville, Dessin>> = { vienne, venise, berlin, rome, barcelone, copenhague, prague };
