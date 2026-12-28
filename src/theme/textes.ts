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
