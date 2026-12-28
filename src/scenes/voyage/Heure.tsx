import { PixelRatio, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { doux, partie } from '@/dessin/calculs';
import { couleurs } from '@/theme/couleurs';
import { corps } from '@/theme/textes';

const TAILLE = 38;
/** Un nombre entier de pixels : sinon chaque ligne perd une fraction, et le rouleau des heures finit de travers. */
const HAUT = PixelRatio.roundToNearestPixel(TAILLE * 1.32);

const suite = (combien: number, ecrire: (i: number) => string = String) => [...Array.from({ length: combien }, (_, i) => ecrire(i)), ecrire(0)].join('\n');
const HEURES = suite(24, (i) => String(i).padStart(2, '\u2007'));
const DIZAINES = suite(6);
const UNITES = suite(10);

/** L'heure du voyage, sur trois rouleaux qui tournent avec le train : aucun rendu React pendant qu'elle change. */
export function Heure({ minute }: { minute: SharedValue<number> }) {
  // Un chiffre reste posé, puis roule vers le suivant dans la fin de son tour.
  const unites = useAnimatedStyle(() => {
    const m = minute.get() % 10;
    const entier = Math.floor(m);
    return { transform: [{ translateY: -HAUT * (entier + doux(partie(m - entier, 0.6, 1))) }] };
  });
  const dizaines = useAnimatedStyle(() => {
    const m = minute.get() % 60;
    const entier = Math.floor(m / 10);
    return { transform: [{ translateY: -HAUT * (entier + doux(partie(m % 10, 9.6, 10))) }] };
  });
  const heures = useAnimatedStyle(() => {
    const m = minute.get() % 1440;
    const entier = Math.floor(m / 60);
    return { transform: [{ translateY: -HAUT * (entier + doux(partie(m % 60, 59.6, 60))) }] };
  });
  return (
    <View style={styles.heure} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rouleau chiffres={HEURES} style={heures} />
      <Text style={[corps('chiffre', TAILLE * 0.6, 1.3), styles.h]} maxFontSizeMultiplier={1}>
        h
      </Text>
      <Rouleau chiffres={DIZAINES} style={dizaines} />
      <Rouleau chiffres={UNITES} style={unites} />
    </View>
  );
}

function Rouleau({ chiffres, style }: { chiffres: string; style: ReturnType<typeof useAnimatedStyle> }) {
  return (
    <View style={styles.rouleau}>
      {/* Hauteur imposée : sans elle, Android coupe le texte à la hauteur visible du rouleau. */}
      <Animated.View style={[{ height: HAUT * chiffres.split('\n').length }, style]}>
        {/* Un seul texte de plusieurs lignes : dix fois moins de vues à créer qu'un texte par chiffre. */}
        <Text style={[corps('chiffre', TAILLE, 1.3), styles.chiffre]} maxFontSizeMultiplier={1}>
          {chiffres}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  heure: { flexDirection: 'row', alignItems: 'center' },
  // La fenêtre d'un rouleau montre une ligne : sa hauteur est celle de la ligne, dont l'agrandissement est bloqué.
  rouleau: { height: HAUT, overflow: 'hidden' },
  chiffre: { color: couleurs.or, lineHeight: HAUT },
  h: { color: couleurs.or, paddingHorizontal: 5, marginTop: 9, opacity: 0.8 },
});
