/** Hauteur occupée par le nom de la ville, sous l'encoche. */
export const HAUT_DU_NOM = 58;

/** Bas du nom, à partir duquel les monuments ont le ciel pour eux. */
export const basDuNom = (haut: number, corpsDuNom: number) => haut + HAUT_DU_NOM + corpsDuNom * 1.25;

export const tailleDuNom = (largeur: number, lettres: number) => Math.round(Math.min(104, (largeur - 36) / (lettres * 0.6)));

/** Taille des monuments : ceux des petits écrans rapetissent, sans jamais laisser voir le bord du décor. */
export const echelleDeLaVille = (largeur: number, hauteur: number) => Math.min(1.08, Math.max(0.8, largeur / 411), Math.max(0.8, hauteur / 880));
