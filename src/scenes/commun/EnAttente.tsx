import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnUI } from 'react-native-worklets';

import { couleurs, voile } from '@/theme/couleurs';
import { textes } from '@/theme/textes';

import type { ProprietesDeScene } from '../contrat';

interface Props extends ProprietesDeScene {
  titre: string;
  /** Libellé du bouton qui mène à la suite ; absent à la dernière étape. */
  suite?: string;
}

/** Tient la place d'une scène qui n'est pas encore dessinée : le parcours se traverse déjà de bout en bout. */
export function EnAttente({ titre, suite, entree, sortie, active, continuer, revenir }: Props) {
  const marges = useSafeAreaInsets();
  const fondu = useAnimatedStyle(() => ({ opacity: entree.get() * (1 - sortie.get()) }));
  return (
    <Animated.View style={[styles.plein, { paddingTop: marges.top + 12, paddingBottom: marges.bottom + 14 }, fondu]} pointerEvents={active ? 'auto' : 'none'}>
      <Pressable onPress={revenir} accessibilityRole="button" accessibilityLabel="Revenir" style={styles.retour}>
        <Text style={[textes.bouton, styles.clair]}>‹</Text>
      </Pressable>
      <View style={styles.milieu}>
        <Text style={[textes.ville, styles.clair]}>{titre}</Text>
        <Text style={[textes.courant, styles.pale]}>Scène à venir</Text>
      </View>
      {suite ? (
        <Pressable style={styles.bouton} onPress={() => scheduleOnUI(continuer)} accessibilityRole="button" accessibilityLabel={suite}>
          <Text style={[textes.bouton, styles.sombre]}>{suite}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  plein: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: couleurs.nuit, paddingHorizontal: 18 },
  retour: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: voile(couleurs.acier, 0.4) },
  milieu: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  bouton: { minHeight: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.or },
  clair: { color: couleurs.creme },
  pale: { color: couleurs.acier },
  sombre: { color: couleurs.nuit },
});
