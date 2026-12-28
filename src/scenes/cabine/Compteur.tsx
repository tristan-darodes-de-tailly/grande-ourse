import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { familles } from '@/theme/textes';
import { euros } from '@/domaine/tarifs';

import { paru, roulement } from './roulement';

const CHIFFRES = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0';
/** Le temps d'un changement de prix. */
export const ROULER = 1000;

/** Le montant affiché, qui rejoint le total en roulant. À partager entre tous les compteurs de la scène. */
export function useMontant(total: number): SharedValue<number> {
  const montant = useSharedValue(total);
  useEffect(() => {
    montant.set(withTiming(total, { duration: ROULER, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.Never }));
  }, [montant, total]);
  return montant;
}

interface Props {
  montant: SharedValue<number>;
  total: number;
  famille: keyof typeof familles;
  /** Hauteur d'un chiffre ; un multiple de huit tombe juste sur les pixels de tous les écrans. */
  haut: number;
  couleur: string;
}

/** Un compteur à rouleaux : chaque chiffre est une bande de 0 à 9 qui défile derrière sa fente. */
export function Compteur({ montant, total, famille, haut, couleur }: Props) {
  const taille = haut / 1.3;
  const texte: TextStyle = { fontFamily: familles[famille], fontSize: taille, lineHeight: haut, color: couleur, textAlign: 'center' };
  // Un rouleau gagné reste : repasser de 103 à 83 doit voir le « 1 » s'en aller, pas disparaître.
  const chiffres = String(Math.round(total)).length;
  const [rouleaux, setRouleaux] = useState(chiffres);
  if (chiffres > rouleaux) setRouleaux(chiffres);
  return (
    <View style={styles.rang} accessible accessibilityLabel={euros(total)}>
      {Array.from({ length: rouleaux }, (_, i) => rouleaux - 1 - i).map((rang) => (
        <Rouleau key={rang} rang={rang} montant={montant} haut={haut} largeur={taille * 0.66} texte={texte} />
      ))}
      <Text style={[texte, { marginLeft: taille * 0.18 }]} maxFontSizeMultiplier={1}>
        €
      </Text>
    </View>
  );
}

function Rouleau({ rang, montant, haut, largeur, texte }: { rang: number; montant: SharedValue<number>; haut: number; largeur: number; texte: TextStyle }) {
  const bande = useAnimatedStyle(() => ({ opacity: paru(montant.get(), rang), transform: [{ translateY: -haut * roulement(montant.get(), rang) }] }));
  return (
    <View style={{ width: largeur, height: haut, overflow: 'hidden' }}>
      <Animated.View style={[styles.bande, { height: haut * 11 }, bande]}>
        <Text style={texte} maxFontSizeMultiplier={1}>
          {CHIFFRES}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  rang: { flexDirection: 'row' },
  // Sortie du flux : sinon le texte se couperait à la hauteur de la fente.
  bande: { position: 'absolute', left: 0, right: 0, top: 0 },
});
