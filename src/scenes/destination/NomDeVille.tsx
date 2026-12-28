import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { partie, rebond } from '@/dessin/calculs';
import { couleurs } from '@/theme/couleurs';
import { corps, textes } from '@/theme/textes';

import { s } from './Decor';
import { HAUT_DU_NOM, tailleDuNom } from './miseEnPage';

interface Props {
  nom: string;
  pays: string;
  largeur: number;
  haut: number;
  entree: SharedValue<number>;
  doigt: SharedValue<number>;
  fiche: SharedValue<number>;
}

/** Le nom en très grand, lettre après lettre. Quand la fiche monte, il se range à côté du bouton de retour. */
export function NomDeVille({ nom, pays, largeur, haut, entree, doigt, fiche }: Props) {
  const taille = tailleDuNom(largeur, nom.length);
  const reduction = Math.min(1, 34 / taille);
  const range = useAnimatedStyle(() => {
    const f = Math.min(1, Math.max(0, fiche.get()));
    return {
      transform: [{ translateX: doigt.get() * 0.08 * (1 - f) + 54 * f }, { translateY: -(HAUT_DU_NOM - 1) * f }, { scale: 1 + (reduction - 1) * f }],
    };
  });
  const sousNom = useAnimatedStyle(() => ({
    opacity: partie(entree.get(), s(1.4), s(1.8)) * (1 - 2 * fiche.get()),
    transform: [{ translateX: -20 * (1 - partie(entree.get(), s(1.4), s(1.8))) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.nom, { top: haut + HAUT_DU_NOM }, range]}>
      <View accessible accessibilityRole="header" accessibilityLabel={nom} style={styles.lettres}>
        {[...nom].map((lettre, i) => (
          <Lettre key={i} lettre={lettre} rang={i} taille={taille} entree={entree} />
        ))}
      </View>
      <Animated.View style={sousNom}>
        <Text style={[textes.courant, styles.pays]} maxFontSizeMultiplier={1.2}>
          {pays}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

function Lettre({ lettre, rang, taille, entree }: { lettre: string; rang: number; taille: number; entree: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const t = partie(entree.get(), s(0.8 + rang * 0.065), s(1.25 + rang * 0.065));
    const r = rebond(t, 2);
    return { opacity: Math.min(1, t * 3), transform: [{ translateY: (1 - r) * taille * 0.9 }, { rotate: `${(1 - r) * 16}deg` }, { scale: 0.5 + 0.5 * r }] };
  });
  return (
    <Animated.View style={style}>
      {/* La marge intérieure laisse déborder les lettres ; la marge négative la compense. */}
      <Text style={[corps('titreFort', taille, 1.25), styles.lettre]} maxFontSizeMultiplier={1}>
        {lettre}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  nom: { position: 'absolute', left: 14, transformOrigin: 'left top' },
  lettres: { flexDirection: 'row' },
  lettre: { color: couleurs.creme, paddingHorizontal: 5, marginHorizontal: -5 },
  pays: { color: couleurs.or, letterSpacing: 2.5, paddingHorizontal: 6, marginTop: -4 },
});
