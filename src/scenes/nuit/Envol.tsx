import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { partie } from '@/dessin/calculs';

/** Place dans le vol, taille et rythme des ailes de chaque oiseau. */
const OISEAUX = [
  { x: 0, y: 0, taille: 17, rythme: 21 },
  { x: 34, y: -16, taille: 14, rythme: 24 },
  { x: 40, y: 17, taille: 15, rythme: 19 },
  { x: 74, y: -28, taille: 12, rythme: 26 },
  { x: 82, y: 30, taille: 13, rythme: 22 },
] as const;
const DUREE = 1700;

/** Un vol d'oiseaux passe avec le ciel du soir : il traverse l'écran pendant que la toile du quai se prépare, puis s'en va. */
export function Envol({ largeur, horizon }: { largeur: number; horizon: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withTiming(1, { duration: DUREE, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
  }, [t]);
  const vol = useAnimatedStyle(() => {
    // Il entre avec le rideau, qui l'entraîne, puis garde son allure.
    const a = t.get();
    const x = largeur + 30 - (largeur + 180) * (0.55 * partie(a, 0.05, 0.32) + 0.45 * partie(a, 0.32, 1));
    return { opacity: a >= 1 ? 0 : 1, transform: [{ translateX: x }, { translateY: horizon * (0.62 - 0.12 * a) }] };
  });
  return (
    <Animated.View style={[styles.vol, vol]} pointerEvents="none">
      {OISEAUX.map((o, i) => (
        <Oiseau key={i} {...o} t={t} />
      ))}
    </Animated.View>
  );
}

function Oiseau({ x, y, taille, rythme, t }: (typeof OISEAUX)[number] & { t: SharedValue<number> }) {
  const ailes = useAnimatedStyle(() => ({ transform: [{ scaleY: 0.55 + 0.4 * Math.sin(t.get() * rythme + x) }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: y }, ailes]}>
      <View style={[styles.ailes, { width: taille, height: taille }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  vol: { position: 'absolute', left: 0, top: 0 },
  ailes: { borderLeftWidth: 2.6, borderBottomWidth: 2.6, borderColor: '#2B3266', transform: [{ rotate: '-45deg' }] },
});
