import type { Billet } from './billets';
import type { DateCivile } from './calendrier';
import type { Ville } from './destinations';

const ETOILES = 7;

export interface Etoile {
  ville: Ville;
  nuit: string;
  /** Numéro du billet qui l'a allumée. */
  billet: string;
}

/**
 * Une étoile par billet, à venir ou passé, dans l'ordre où on les a pris : deux billets pour la même nuit en allument deux.
 * Au-delà de sept, les plus anciennes cèdent leur place : l'étoile qu'on vient de gagner est toujours là.
 */
export function etoilesAllumees(billets: readonly Billet[], _aujourdhui: DateCivile): Etoile[] {
  return [...billets]
    .sort((a, b) => a.emisLe - b.emisLe)
    .slice(-ETOILES)
    .map(({ ville, nuit, numero }) => ({ ville, nuit, billet: numero }));
}

export function nuitsAvantLaNuitOfferte(billets: readonly Billet[], aujourdhui: DateCivile): number {
  return ETOILES - etoilesAllumees(billets, aujourdhui).length;
}

export function nuitOfferte(billets: readonly Billet[], aujourdhui: DateCivile): boolean {
  return nuitsAvantLaNuitOfferte(billets, aujourdhui) === 0;
}
