import { zoomEntier, type Zone } from '../voiture/geometrie';
import { HAUTEUR, PORTE } from '../train/profil';
import { PAR_RANGEE } from './palettes';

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

/** Haut du tableau des départs, sous la ligne du titre, et hauteur où l'arche de la marquise rejoint les colonnes. */
export const HAUT_DU_TABLEAU = 60;
export const niveauDeLArche = (largeur: number, marges: Marges) => marges.top + HAUT_DU_TABLEAU + mesuresDuTableau(largeur).h + 58;

/** Dimensions du tableau à palettes pour une largeur d'écran. */
export function mesuresDuTableau(largeur: number) {
  const l = largeur - 28;
  const pas = (l - 2 * MARGE_DU_TABLEAU) / (PAR_RANGEE + 1.3);
  const haut = pas * 1.44;
  const rangee = TITRE_DU_TABLEAU + haut + 7;
  return { x: 14, l, pas, haut, rangee, h: 2 * rangee + 12 };
}
export const MARGE_DU_TABLEAU = 12;
export const TITRE_DU_TABLEAU = 15;
