import { zoomEntier, type Zone } from '../voiture/geometrie';
import { HAUTEUR, PORTE } from '../train/profil';

export interface Marges {
  top: number;
  bottom: number;
}

/** Hauteur du panneau de commandes de chaque scène, hors barre du système. */
export const PANNEAU_NUIT = 262;
export const PANNEAU_VOITURE = 164;

/** Le bord du quai, derrière lequel passe le train. Les voyageurs attendent en dessous. */
export const niveauDuQuai = (hauteur: number, marges: Marges) => hauteur - marges.bottom - PANNEAU_NUIT - Math.min(92, hauteur * 0.1);

/** La place laissée à la voiture entre l'en-tête et les commandes. */
export const zoneDeLaVoiture = (largeur: number, hauteur: number, marges: Marges): Zone => ({
  largeur,
  haut: marges.top + 60,
  bas: hauteur - marges.bottom - PANNEAU_VOITURE,
});

/** Le train à quai : sa taille, la hauteur de son toit, et le point de la voiture qui s'arrête au milieu de l'écran. */
export function trainAQuai(largeur: number, hauteur: number, marges: Marges) {
  const zoom = zoomEntier(zoneDeLaVoiture(largeur, hauteur, marges));
  return { zoom, toit: niveauDuQuai(hauteur, marges) + 8 - HAUTEUR * zoom, arret: PORTE - (0.28 * largeur) / zoom };
}
