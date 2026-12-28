/** Comment l'application se présente dans une fenêtre de navigateur. */
export type Presentation =
  | { mode: 'plein' }
  /** Une fenêtre trop basse : on demande de la redresser. */
  | { mode: 'couche' }
  | { mode: 'cadre'; largeur: number; hauteur: number; marge: number; texte: boolean };

/** Épaisseur de la coque autour de l'écran dessiné. */
export const COQUE = 11;
const PROPORTION = 393 / 852;
const LARGE = 600;
const BASSE = 500;
/** Au-dessous, le texte n'a plus la place de se lire à côté du téléphone. */
const AVEC_TEXTE = 780;

/**
 * Le téléphone dessiné suit la hauteur de la fenêtre. Son écran a de vraies dimensions, sans mise à l'échelle : les gestes
 * et la finesse du dessin restent justes. Il ne sort pas de ce que les scènes savent remplir, de 320 à 430 points de large.
 */
export function presenter(largeur: number, hauteur: number): Presentation {
  if (largeur < LARGE && hauteur >= largeur * 0.9) return { mode: 'plein' };
  if (hauteur < BASSE || largeur < LARGE) return { mode: 'couche' };
  const marge = hauteur < 760 ? 12 : 28;
  const haut = Math.min(932, Math.floor(hauteur - 2 * (marge + COQUE)));
  const large = Math.min(430, Math.max(320, Math.round(haut * PROPORTION)));
  return { mode: 'cadre', largeur: large, hauteur: haut, marge, texte: largeur >= AVEC_TEXTE };
}
