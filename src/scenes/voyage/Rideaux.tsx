import { Path, Skia } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { doux } from '@/dessin/calculs';
import { ToileFixe } from '@/dessin/ToileFixe';
import { couleurs } from '@/theme/couleurs';

const PLIS = 5;
/** Le tissu dépasse derrière le montant : penché, il ne laisse pas voir de jour. */
const REVERS = 34;
const REPLIE = 42;
const LARGE = REPLIE + REVERS;

/** Un rideau à plis, vu une fois ramené contre le montant. */
function toile(h: number) {
  const [fond, creux, lumiere] = [Skia.PathBuilder.Make(), Skia.PathBuilder.Make(), Skia.PathBuilder.Make()];
  const pas = LARGE / PLIS;
  fond.addRect(Skia.XYWHRect(0, 0, LARGE, h));
  for (let i = 0; i < PLIS; i += 1) {
    creux.addRect(Skia.XYWHRect((i + 0.68) * pas, 0, pas * 0.32, h));
    lumiere.addRect(Skia.XYWHRect((i + 0.2) * pas, 0, pas * 0.14, h));
  }
  return { fond: fond.build(), creux: creux.build(), lumiere: lumiere.build() };
}

interface Props {
  hauteur: number;
  /** De 0 (hors de la vitre) à 1 (en place). */
  pose: SharedValue<number>;
  /** De 0 (levé) à 1 (baissé) : le store clôt le voyage. */
  store: SharedValue<number>;
  vitesse: SharedValue<number>;
  horloge: SharedValue<number>;
}

/** Les rideaux du compartiment et le store. */
export const Rideaux = memo(function Rideaux({ hauteur, pose, store, vitesse, horloge }: Props) {
  // Le train tire sur les rideaux : ils penchent avec la vitesse, dans son sens.
  const penche = useDerivedValue(() => {
    const v = vitesse.get();
    return -4.2 * Math.tanh(v / 1800) + 0.35 * Math.sin(horloge.get() * 2.3) * Math.min(1, Math.abs(v) / 200);
  });
  const baisse = useAnimatedStyle(() => ({ transform: [{ translateY: -(hauteur + 40) * (1 - doux(store.get())) }] }));
  const commun = { hauteur, pose, penche };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Rideau {...commun} />
      <Rideau {...commun} aDroite />
      <Animated.View style={[styles.store, { height: hauteur }, baisse]} />
    </View>
  );
});

/** La toile se dessine une fois : seule la vue bouge, l'affichage n'a rien à repeindre. */
function Rideau({ hauteur, pose, penche, aDroite }: { hauteur: number; pose: SharedValue<number>; penche: SharedValue<number>; aDroite?: boolean }) {
  const { fond, creux, lumiere } = useMemo(() => toile(hauteur + 40), [hauteur]);
  const sens = aDroite ? -1 : 1;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: sens * -LARGE * (1 - pose.get()) }, { scaleX: sens }, { rotate: `${sens * penche.get()}deg` }] }));
  return (
    <Animated.View style={[styles.rideau, { width: LARGE, height: hauteur + 40 }, aDroite ? { right: -REVERS } : { left: -REVERS }, style]}>
      <ToileFixe style={StyleSheet.absoluteFill}>
        <Path path={fond} color="#A8432F" />
        <Path path={creux} color="#7E2C22" />
        <Path path={lumiere} color="#C95F46" />
      </ToileFixe>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  rideau: { position: 'absolute', top: -20, transformOrigin: 'top' },
  store: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: '#3A2A5A', borderBottomWidth: 12, borderBottomColor: couleurs.or },
});
