import type { TextStyle } from 'react-native';

export const familles = {
  titre: 'Fraunces_600SemiBold',
  titreFort: 'Fraunces_800ExtraBold',
  texte: 'Manrope_500Medium',
  texteFort: 'Manrope_700Bold',
  chiffre: 'DMMono_500Medium',
} as const;

/** Un corps de texte porte toujours sa hauteur de ligne : sans elle, l'iPhone rogne les lettres. */
export function corps(famille: keyof typeof familles, taille: number, interligne = 1.35): TextStyle {
  return { fontFamily: familles[famille], fontSize: taille, lineHeight: Math.ceil(taille * Math.max(1.25, interligne)) };
}

export const textes = {
  marque: { ...corps('titre', 24), paddingHorizontal: 4 },
  ville: { ...corps('titre', 32, 1.28), paddingHorizontal: 4 },
  sousTitre: { ...corps('titre', 20), paddingHorizontal: 4 },
  bouton: corps('texteFort', 17),
  courant: corps('texte', 15, 1.45),
  petit: corps('texte', 13, 1.4),
  etiquette: corps('texteFort', 12, 1.4),
  horaire: corps('texteFort', 16),
  horairePetit: corps('texte', 12.5),
  heurePetite: corps('chiffre', 12),
  prix: { ...corps('titre', 30, 1.28), paddingHorizontal: 4 },
} satisfies Record<string, TextStyle>;

/** Chasse des lettres de la sérif, en fraction du corps : relevée à l'écran, elle évite d'attendre une mesure pour choisir le corps. */
function chasse(lettre: string): number {
  if (/[ilj]/.test(lettre)) return 0.36;
  if (/[mwMW]/.test(lettre)) return 0.98;
  return /[A-Z]/.test(lettre) ? 0.76 : 0.63;
}

/** Le plus grand corps, jusqu'à `maximum`, qui garde ce mot sur une ligne de cette largeur. */
export function corpsPourTenir(mot: string, largeur: number, maximum: number): number {
  return Math.floor(Math.min(maximum, largeur / [...mot].reduce((l, c) => l + chasse(c), 0)));
}
