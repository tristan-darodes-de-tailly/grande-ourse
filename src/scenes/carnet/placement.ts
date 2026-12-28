import type { Billet } from '@/domaine/billets';
import { etoilesAllumees } from '@/domaine/carnet';
import type { DateCivile } from '@/domaine/calendrier';
import type { Ville } from '@/domaine/destinations';

import { CONSTELLATION, LIENS } from '../carte/constellation';

export interface Astre {
  /** Rang dans la constellation. */
  rang: number;
  ville: Ville;
  nuit: string;
  billet: string;
}

/**
 * Chaque nuit allume l'étoile de sa ville, celle que la carte montre. Une ville où l'on retourne en allume une autre,
 * la première encore libre : sept nuits font sept étoiles, même si l'on va sept fois à Vienne.
 */
export function placerLesEtoiles(billets: readonly Billet[], aujourdhui: DateCivile): Astre[] {
  const prises = new Map<number, Astre>();
  const enTrop: Omit<Astre, 'rang'>[] = [];
  for (const etoile of etoilesAllumees(billets, aujourdhui)) {
    const rang = CONSTELLATION.findIndex((e) => e.ville === etoile.ville);
    if (prises.has(rang)) enTrop.push(etoile);
    else prises.set(rang, { rang, ...etoile });
  }
  for (const etoile of enTrop) {
    const rang = CONSTELLATION.findIndex((_, i) => !prises.has(i));
    prises.set(rang, { rang, ...etoile });
  }
  return [...prises.values()].sort((a, b) => a.rang - b.rang);
}

/** L'étoile de la dernière réservation vers cette ville, ou null si aucune ne lui correspond. */
export function etoileGagnee(astres: readonly Astre[], billets: readonly Billet[], ville: unknown): Astre | null {
  const dernier = billets.filter((b) => b.ville === ville).sort((a, b) => b.emisLe - a.emisLe)[0];
  return astres.find((a) => a.billet === dernier?.numero) ?? null;
}

/** Pour chaque trait de la constellation, vrai si ses deux étoiles sont allumées. */
export function liensAllumes(astres: readonly Astre[]): boolean[] {
  const rangs = new Set(astres.map((a) => a.rang));
  return LIENS.map(([a, b]) => rangs.has(a) && rangs.has(b));
}

export const SCEAU = 104;

/**
 * Haut du sceau « nuit offerte ». Le seul coin de ciel toujours libre est à gauche, entre l'en-tête et le nom posé
 * au-dessus de la deuxième étoile : il s'y met au milieu, encoche comprise.
 */
export function hautDuSceau(largeur: number, hauteur: number, encoche: number): number {
  const bas = hauteur * 0.36 + (CONSTELLATION[1]?.y ?? 0) * largeur * 0.76 - 45;
  const haut = encoche + 56;
  return haut + Math.max(0, (bas - haut - SCEAU) / 2);
}
