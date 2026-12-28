import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { ReduceMotion, useAnimatedStyle, withDelay, withSequence, withSpring, withTiming, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { borner } from '@/dessin/calculs';
import { libelleLong, type Nuit } from '@/domaine/calendrier';
import { euros } from '@/domaine/tarifs';
import { couleurs, voile } from '@/theme/couleurs';
import { corps, textes } from '@/theme/textes';

export const HAUT_DE_REGLETTE = 84;
/** Écart entre deux dates. */
const ECART = 68;
const RESSORT = { mass: 1, stiffness: 120, damping: 20, reduceMotion: ReduceMotion.Never } as const;

interface Props {
  nuits: readonly Nuit[];
  prix: readonly number[];
  choisie: number;
  largeur: number;
  position: SharedValue<number>;
  veillee: SharedValue<number>;
  active: boolean;
  choisir: (rang: number) => void;
}

/** Les quatorze nuits à venir. On la fait glisser, ou on touche une date ; `position` suit le doigt et mène toute la scène. */
export function Reglette({ nuits, prix, choisie, largeur, position, veillee, active, choisir }: Props) {
  const derniere = nuits.length - 1;
  const origine = useSharedValue(0);

  const aller = (rang: number, vitesse = 0) => {
    'worklet';
    const but = Math.round(borner(rang, 0, derniere));
    position.set(withSpring(but, { ...RESSORT, velocity: vitesse }));
    veillee.set(withSequence(ReduceMotion.Never, withTiming(1, { duration: 160, reduceMotion: ReduceMotion.Never }), withDelay(900, withTiming(0, { duration: 1100, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never)));
    scheduleOnRN(choisir, but);
  };

  const glisser = usePanGesture({
    enabled: active,
    activeOffsetX: [-6, 6],
    onActivate: () => {
      'worklet';
      origine.set(position.get());
      veillee.set(withTiming(1, { duration: 260, reduceMotion: ReduceMotion.Never }));
    },
    onUpdate: (e) => {
      'worklet';
      const p = origine.get() - e.translationX / ECART;
      position.set(p < 0 ? p * 0.3 : p > derniere ? derniere + (p - derniere) * 0.3 : p);
    },
    onDeactivate: (e) => {
      'worklet';
      aller(position.get() - (e.velocityX / ECART) * 0.14, -e.velocityX / ECART);
    },
  });
  const toucher = useTapGesture({
    enabled: active,
    maxDistance: 12,
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled) aller(position.get() + (e.x - largeur / 2) / ECART);
    },
  });
  const gestes = useCompetingGestures(glisser, toucher);
  const rail = useAnimatedStyle(() => ({ transform: [{ translateX: largeur / 2 - ECART / 2 - position.get() * ECART }] }));
  const nuit = nuits[choisie];

  return (
    <GestureDetector gesture={gestes}>
      <View
        style={styles.fenetre}
        collapsable={false}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Nuit du départ"
        accessibilityValue={{ text: nuit ? `${libelleLong(nuit)}, dès ${euros(prix[choisie] ?? 0)}` : '' }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          const but = borner(choisie + (e.nativeEvent.actionName === 'increment' ? 1 : -1), 0, derniere);
          position.set(withSpring(but, RESSORT));
          choisir(but);
        }}
      >
        <View style={[styles.repere, { left: largeur / 2 - ECART / 2 }]} />
        <Animated.View style={[styles.rail, rail]}>
          {nuits.map((n, i) => (
            <Case key={n.cle} nuit={n} prix={prix[i] ?? 0} rang={i} position={position} />
          ))}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function Case({ nuit, prix, rang, position }: { nuit: Nuit; prix: number; rang: number; position: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const d = Math.min(1, Math.abs(position.get() - rang));
    return { opacity: 1 - 0.42 * d, transform: [{ scale: 1.08 - 0.2 * d }] };
  });
  return (
    <Animated.View style={[styles.case, style]}>
      <Text style={[textes.horairePetit, styles.jour]} maxFontSizeMultiplier={1.1}>
        {nuit.jourCourt}
      </Text>
      <Text style={[corps('titre', 25, 1.25), styles.numero]} maxFontSizeMultiplier={1.1}>
        {nuit.jour}
      </Text>
      <Text style={[textes.etiquette, nuit.finDeSemaine ? styles.cher : styles.prix]} maxFontSizeMultiplier={1.1}>
        {euros(prix)}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fenetre: { height: HAUT_DE_REGLETTE, overflow: 'hidden', justifyContent: 'center' },
  rail: { flexDirection: 'row' },
  case: { width: ECART, alignItems: 'center', justifyContent: 'center' },
  repere: { position: 'absolute', top: 1, bottom: 1, width: ECART, borderRadius: 16, borderWidth: 2, borderColor: couleurs.or, backgroundColor: voile(couleurs.or, 0.12) },
  jour: { color: couleurs.acier },
  numero: { color: couleurs.creme, paddingHorizontal: 4 },
  prix: { color: couleurs.acier },
  cher: { color: couleurs.or },
});
