import { partie } from '../calculs';

/** « Monter à bord », seconde par seconde : la scène de la nuit en joue la première partie, celle de la voiture la seconde. */
export const TEMPS = {
  jour: [0, 1.5],
  train: [1.3, 2.7],
  montee: [2.6, 3.15],
  bascule: [3.05, 3.7],
  quart: [3.35, 4.2],
  toit: [3.95, 4.6],
  panneau: [4.1, 4.7],
  total: 4.75,
} as const;

/** Avancement d'un de ces moments, d'après celui du passage entier. */
export function moment(passage: number, nom: Exclude<keyof typeof TEMPS, 'total'>): number {
  'worklet';
  return partie(passage * TEMPS.total, TEMPS[nom][0], TEMPS[nom][1]);
}
