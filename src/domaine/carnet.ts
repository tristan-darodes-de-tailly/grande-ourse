import type { Billet } from './billets';
import type { DateCivile } from './calendrier';
import type { Ville } from './destinations';

const ETOILES = 7;

export interface Etoile {
  ville: Ville;
  nuit: string;
}

/**
 * Une étoile par nuit, voyagée ou réservée : à venir ou passée, elle compte, et la date du jour n'y change rien.
 * Pour une même nuit, le dernier billet émis l'emporte.
 */
export function etoilesAllumees(billets: readonly Billet[], _aujourdhui: DateCivile): Etoile[] {
  const parNuit = new Map<string, Ville>();
  for (const billet of [...billets].sort((a, b) => a.emisLe - b.emisLe)) parNuit.set(billet.nuit, billet.ville);
  return [...parNuit]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, ETOILES)
    .map(([nuit, ville]) => ({ ville, nuit }));
}

export function nuitsAvantLaNuitOfferte(billets: readonly Billet[], aujourdhui: DateCivile): number {
  return ETOILES - etoilesAllumees(billets, aujourdhui).length;
}

export function nuitOfferte(billets: readonly Billet[], aujourdhui: DateCivile): boolean {
  return nuitsAvantLaNuitOfferte(billets, aujourdhui) === 0;
}
