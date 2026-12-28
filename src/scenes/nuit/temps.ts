import { partie } from '@/dessin/calculs';

import type { Passage } from '../contrat';

/** L'arrivée sur le quai, en secondes. */
export const ARRIVEE: Passage = { aller: 1.9, retour: 0.95 };

/** Avancement, entre deux instants donnés en secondes, de l'arrivée sur le quai. */
export function arrivee(entree: number, debut: number, fin: number): number {
  'worklet';
  return partie(entree * 1.9, debut, fin);
}
