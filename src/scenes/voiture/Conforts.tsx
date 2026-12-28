import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { CONFORTS } from '@/dessin/voiture/geometrie';
import type { Confort } from '@/domaine/destinations';
import { euros } from '@/domaine/tarifs';
import { couleurs, voile } from '@/theme/couleurs';
import { textes } from '@/theme/textes';

const NOMS: Record<Confort, string> = { siege: 'Siège', couchette: 'Couchette', cabine: 'Cabine privée' };

/** Les trois conforts. Le repère d'or glisse avec la caméra : il va d'une voiture à l'autre en même temps qu'elle. */
export function Conforts({ choisi, prix, largeur, voiture, choisir }: { choisi: Confort; prix: Record<Confort, number>; largeur: number; voiture: SharedValue<number>; choisir: (confort: Confort) => void }) {
  const case_ = largeur / 3;
  const repere = useAnimatedStyle(() => ({ transform: [{ translateX: voiture.get() * case_ }] }));
  return (
    <View style={[styles.rang, { width: largeur }]} accessibilityRole="radiogroup">
      <Animated.View style={[styles.repere, { width: case_ - 6 }, repere]} />
      {CONFORTS.map((c) => (
        <Pressable
          key={c}
          style={styles.case}
          onPress={() => choisir(c)}
          accessibilityRole="radio"
          accessibilityState={{ checked: c === choisi }}
          accessibilityLabel={`${NOMS[c]}, ${euros(prix[c])} par personne`}
        >
          <Text style={[textes.etiquette, c === choisi ? styles.vif : styles.pale]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
            {NOMS[c]}
          </Text>
          <Text style={[textes.horaire, c === choisi ? styles.or : styles.pale]} maxFontSizeMultiplier={1.1}>
            {euros(prix[c])}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rang: { flexDirection: 'row', height: 60, alignSelf: 'center', borderRadius: 18, backgroundColor: voile(couleurs.indigo, 0.55) },
  repere: { position: 'absolute', left: 3, top: 3, bottom: 3, borderRadius: 15, borderWidth: 2, borderColor: couleurs.or, backgroundColor: voile(couleurs.or, 0.14) },
  case: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  vif: { color: couleurs.creme },
  or: { color: couleurs.or },
  pale: { color: couleurs.acier },
});
