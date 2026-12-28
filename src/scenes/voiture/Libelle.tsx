import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { couleurs } from '@/theme/couleurs';
import { corps, textes } from '@/theme/textes';

const FOND = '#141B40';
/** Une lettre toutes les 26 ms. */
const FRAPPE = 26;

/** Une ligne qui s'écrit : un cache de la couleur du fond recule d'une lettre à la fois, son curseur devant lui. */
export function Libelle({ texte, detail, largeur }: { texte: string; detail: string; largeur: number }) {
  return (
    <View style={[styles.cadre, { width: largeur }]} accessible accessibilityLiveRegion="polite" accessibilityLabel={`${texte}. ${detail}`}>
      <Ligne key={texte} texte={texte} largeur={largeur - 30} />
      <Text style={[textes.petit, styles.detail]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
        {detail}
      </Text>
    </View>
  );
}

function Ligne({ texte, largeur }: { texte: string; largeur: number }) {
  const frappe = useSharedValue(0);
  const longue = useSharedValue(0);
  const lettres = texte.length;
  // Sur un écran étroit, le corps diminue plutôt que de couper le libellé.
  const taille = Math.min(16, largeur / (lettres * 0.5));
  useEffect(() => {
    frappe.set(withTiming(1, { duration: lettres * FRAPPE, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
  }, [frappe, lettres]);
  const cache = useAnimatedStyle(() => ({ transform: [{ translateX: (Math.floor(frappe.get() * lettres) / lettres) * longue.get() }], opacity: frappe.get() < 1 ? 1 : 0 }));
  return (
    <View style={styles.ligne}>
      <Text style={[corps('texteFort', taille), styles.texte]} onLayout={(e) => longue.set(e.nativeEvent.layout.width)} numberOfLines={1} maxFontSizeMultiplier={1}>
        {texte}
      </Text>
      <Animated.View style={[styles.cache, cache]}>
        <View style={styles.curseur} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  cadre: { minHeight: 50, justifyContent: 'center', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4, backgroundColor: FOND, borderWidth: 1, borderColor: '#8FA3D966' },
  ligne: { alignSelf: 'stretch', alignItems: 'flex-start', overflow: 'hidden' },
  texte: { color: couleurs.creme },
  cache: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '100%', backgroundColor: FOND },
  curseur: { width: 9, height: '78%', marginTop: 2, backgroundColor: couleurs.or },
  detail: { color: couleurs.acier },
});
