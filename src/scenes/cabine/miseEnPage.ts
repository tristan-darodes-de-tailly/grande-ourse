import type { Marges } from '@/dessin/gare/miseEnPage';
import type { Zone } from '@/dessin/voiture/geometrie';

/** Hauteur du panneau des options, hors barre du système. */
export const PANNEAU_CABINE = 208;

/** Ce qui reste visible de la voiture entre l'en-tête et les options. */
export const zoneDeLaCabine = (largeur: number, hauteur: number, marges: Marges): Zone => ({
  largeur,
  haut: marges.top + 60,
  bas: hauteur - marges.bottom - PANNEAU_CABINE,
});
