import { memo } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { auClavier } from '@/composants/auClavier';
import { partie, sortieDouce } from '@/dessin/calculs';
import { dureeDuTrajet, type Destination } from '@/domaine/destinations';
import { duree, heure } from '@/domaine/heures';
import { couleurs, voile } from '@/theme/couleurs';
import { corpsPourTenir, textes } from '@/theme/textes';

import { MOMENTS } from './constellation';

interface Props {
  destination: Destination;
  rang: number;
  largeur: number;
  pas: number;
  position: SharedValue<number>;
  entree: SharedValue<number>;
  plongee: SharedValue<number>;
  presse: SharedValue<number>;
  toucher: () => void;
  mesurer?: (e: LayoutChangeEvent) => void;
}

/** Un billet couleur papier : à gauche le trajet, à droite le talon et son prix. */
function Billet({ destination, rang, largeur, pas, position, entree, plongee, presse, toucher, mesurer }: Props) {
  const style = useAnimatedStyle(() => {
    const ecart = rang - position.get();
    const loin = Math.min(1.5, Math.abs(ecart));
    const montee = sortieDouce(partie(entree.get(), MOMENTS.interface[0] + Math.min(2, loin) * 0.03, MOMENTS.interface[1]));
    const chute = plongee.get();
    return {
      opacity: loin > 1.49 ? 0 : 1,
      transform: [
        { translateX: ecart * pas },
        { translateY: loin * 12 + (1 - montee) * 260 + partie(chute, 0, 0.55) ** 1.5 * 320 },
        { rotate: `${ecart * 2.4 + partie(chute, 0, 0.5) * (ecart === 0 ? -5 : ecart * 14)}deg` },
        { scale: 1 - 0.07 * Math.min(1, loin) - 0.05 * presse.get() * Math.max(0, 1 - loin) },
      ],
    };
  });
  const ombre = useAnimatedStyle(() => ({ opacity: 0.52 * Math.min(1, Math.abs(rang - position.get())) }));

  return (
    <Animated.View
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${destination.nom}, ${duree(dureeDuTrajet(destination))} de nuit, dès ${destination.prix.siege} euros`}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={toucher}
      {...auClavier(toucher)}
      onLayout={mesurer}
      style={[styles.carte, { width: largeur, marginLeft: -largeur / 2 }, style]}
    >
      <View style={styles.trajet}>
        <Text style={[textes.ville, styles.ville, { fontSize: corpsPourTenir(destination.nom, largeur - TALON - 36, 32) }]} maxFontSizeMultiplier={1}>
          {destination.nom}
        </Text>
        <Text style={[textes.courant, styles.duree]} maxFontSizeMultiplier={1.2}>
          {duree(dureeDuTrajet(destination))} de nuit
        </Text>
        <Text style={[textes.heurePetite, styles.heures]} maxFontSizeMultiplier={1.2}>
          {heure(destination.depart)} → {heure(destination.arrivee)}
        </Text>
      </View>
      <View style={styles.pointilles}>
        {POINTS.map((i) => (
          <View key={i} style={styles.point} />
        ))}
      </View>
      <View style={styles.talon}>
        <Text style={[textes.petit, styles.des]} maxFontSizeMultiplier={1.2}>
          dès
        </Text>
        <Text style={[textes.prix, styles.prix]} maxFontSizeMultiplier={1.1}>
          {destination.prix.siege}&nbsp;€
        </Text>
      </View>
      <View style={[styles.encoche, { top: -9 }]} />
      <View style={[styles.encoche, { bottom: -9 }]} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.ombre, ombre]} />
    </Animated.View>
  );
}

/**
 * Choisir une ville change l'état du parcours, pas les cartes : elles ne se redessinent que si leur taille change.
 * Leurs deux fonctions ne lisent que des valeurs partagées et l'état du parcours, une ancienne version reste donc juste.
 */
export const CarteDestination = memo(Billet, (a, b) => a.largeur === b.largeur && a.pas === b.pas && a.destination === b.destination);

// Un filet en tirets sur un seul côté devient plein sur Android : la ligne de découpe est faite de petits traits.
const POINTS = Array.from({ length: 10 }, (_, i) => i);
const TALON = 96;
const styles = StyleSheet.create({
  carte: { position: 'absolute', left: '50%', bottom: 0, flexDirection: 'row', backgroundColor: couleurs.creme, borderRadius: 18, overflow: 'hidden' },
  trajet: { flex: 1, paddingVertical: 16, paddingLeft: 14, paddingRight: 6 },
  ville: { color: couleurs.encre },
  duree: { color: couleurs.encre, paddingHorizontal: 4, marginTop: 2 },
  heures: { color: couleurs.encrePale, paddingHorizontal: 4, marginTop: 8 },
  pointilles: { width: 2, paddingVertical: 14, justifyContent: 'space-between' },
  point: { width: 2, height: 5, borderRadius: 1, backgroundColor: voile(couleurs.encre, 0.35) },
  talon: { width: TALON, alignItems: 'center', justifyContent: 'center' },
  des: { color: couleurs.encrePale },
  prix: { color: couleurs.encre },
  encoche: { position: 'absolute', right: TALON - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: couleurs.nuit },
  ombre: { backgroundColor: couleurs.nuit },
});
