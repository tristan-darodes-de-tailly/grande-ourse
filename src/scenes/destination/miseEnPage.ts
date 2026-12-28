/** Hauteur occupée par le nom de la ville, sous l'encoche. */
export const HAUT_DU_NOM = 58;

/** Bas du nom, à partir duquel les monuments ont le ciel pour eux. */
export const basDuNom = (haut: number, corpsDuNom: number) => haut + HAUT_DU_NOM + corpsDuNom * 1.25;

/** Chasse des lettres du titre, en fraction du corps : relevée à l'écran, elle évite d'attendre une mesure pour choisir le corps. */
function chasse(lettre: string): number {
  if (/[ilj]/.test(lettre)) return 0.36;
  if (/[mwMW]/.test(lettre)) return 0.98;
  return /[A-Z]/.test(lettre) ? 0.76 : 0.63;
}

export const tailleDuNom = (largeur: number, nom: string) => Math.floor(Math.min(104, (largeur - 40) / [...nom].reduce((l, c) => l + chasse(c), 0)));

/** Sous cette hauteur d'écran, les vignettes se resserrent pour tenir toutes les trois. */
export const ECRAN_COURT = 760;

/** Taille des monuments : ceux des petits écrans rapetissent, sans jamais laisser voir le bord du décor. */
export const echelleDeLaVille = (largeur: number, hauteur: number) => Math.min(1.08, Math.max(0.8, largeur / 411), Math.max(0.8, hauteur / 880));
