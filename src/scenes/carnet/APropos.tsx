import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { couleurs } from '@/theme/couleurs';
import { textes } from '@/theme/textes';

const PHRASES = [
  'Grande Ourse est une compagnie fictive. Cette application est une démonstration : aucun train ne part, aucune place n’est vendue.',
  'Le paiement est simulé : aucune carte n’est demandée, aucun montant n’est prélevé. La nuit offerte fait partie du jeu.',
  'Les villes sont réelles ; les horaires et les prix sont inventés. Vos billets ne quittent pas cet appareil.',
] as const;

/** Une feuille de papier qui monte du bas pendant que le ciel se soulève. */
export function APropos({ bas, propos, fermer }: { bas: number; propos: SharedValue<number>; fermer: () => void }) {
  const [ouvert, setOuvert] = useState(false);
  useAnimatedReaction(
    () => propos.get() > 0.5,
    (oui, avant) => {
      if (avant !== null && oui !== avant) scheduleOnRN(setOuvert, oui);
    },
  );
  const feuille = useAnimatedStyle(() => ({ transform: [{ translateY: `${108 * (1 - propos.get())}%` }, { rotate: `${5 * (1 - propos.get())}deg` }] }));
  return (
    <Animated.View style={[styles.feuille, { paddingBottom: bas + 58 }, feuille]} pointerEvents={ouvert ? 'auto' : 'none'} aria-hidden={!ouvert} accessibilityElementsHidden={!ouvert} importantForAccessibility={ouvert ? 'auto' : 'no-hide-descendants'}>
      <Text style={[textes.marque, styles.encre]} maxFontSizeMultiplier={1.2} accessibilityRole="header">
        À propos
      </Text>
      <View style={styles.filet} />
      {PHRASES.map((p) => (
        <Text key={p} style={[textes.courant, styles.encre]} maxFontSizeMultiplier={1.25}>
          {p}
        </Text>
      ))}
      <Pressable style={styles.bouton} onPress={fermer} disabled={!ouvert} accessibilityRole="button">
        <Text style={[textes.bouton, styles.creme]} maxFontSizeMultiplier={1.2}>
          Fermer
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Le bas dépasse de l'écran : au rebond, on ne voit pas le bout de la feuille.
  feuille: { position: 'absolute', left: 10, right: 10, bottom: -40, paddingTop: 20, paddingHorizontal: 20, gap: 12, borderTopLeftRadius: 22, borderTopRightRadius: 22, backgroundColor: couleurs.creme },
  filet: { height: 2, width: 44, marginLeft: 4, backgroundColor: couleurs.signal },
  bouton: { minHeight: 52, marginTop: 4, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.encre },
  encre: { color: couleurs.encre },
  creme: { color: couleurs.creme },
});
