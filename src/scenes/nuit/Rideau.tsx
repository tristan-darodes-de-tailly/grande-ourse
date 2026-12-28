import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { doux } from '@/dessin/calculs';

import { CIEL_DU_SOIR } from './Ciel';
import { arrivee } from './temps';

/**
 * Le ciel de la gare et sa première colonne, en simples vues : ils poussent la ville hors de l'écran dès le toucher,
 * pendant que la toile du quai se prépare derrière eux. La toile dessine ensuite le même ciel, au même endroit.
 */
export function Rideau({ entree, largeur, horizon, reduit }: { entree: SharedValue<number>; largeur: number; horizon: number; reduit: boolean }) {
  const lieu = useAnimatedStyle(() =>
    reduit ? { opacity: entree.get() } : { transform: [{ translateX: (1 - doux(arrivee(entree.get(), 0, 0.6))) * (largeur + 24) }] },
  );
  const [c0, c1, c2, c3] = CIEL_DU_SOIR;
  // Mêmes arrêts que le dégradé de la toile, qui commence au quart de la hauteur de l'horizon.
  const arret = (part: number) => `${(25 + 75 * part).toFixed(1)}%`;
  const degrade = `linear-gradient(180deg, ${c0} 0%, ${c0} ${arret(0)}, ${c1} ${arret(0.35)}, ${c2} ${arret(0.8)}, ${c3} 100%)`;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, lieu]} pointerEvents="none">
      <View style={[styles.ciel, { height: horizon, experimental_backgroundImage: degrade, backgroundImage: degrade } as ViewStyle]} />
      <View style={[styles.sol, { top: horizon }]} />
      <View style={styles.colonne}>
        <View style={styles.reflet} />
        <View style={styles.ombre} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ciel: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: '#86A6E6' },
  sol: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#1A1F47' },
  colonne: { position: 'absolute', left: -2, top: 0, bottom: 0, width: 14, flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#1B2550' },
  reflet: { width: 4, backgroundColor: '#3C4C8C' },
  ombre: { width: 4, backgroundColor: '#121A3D' },
});
