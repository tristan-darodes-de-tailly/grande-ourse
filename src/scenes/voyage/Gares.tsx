import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { partie, sortieDouce } from '@/dessin/calculs';
import type { Arret } from '@/domaine/destinations';
import { heure } from '@/domaine/heures';
import { couleurs } from '@/theme/couleurs';
import { textes } from '@/theme/textes';

import { COURSE } from './Fenetre';

interface Props {
  arrets: readonly Arret[];
  part: SharedValue<number>;
  largeur: number;
  hauteur: number;
}

/** Les panneaux des gares, plantés sur leur quai : ils passent devant la vitre avec lui. */
export function Panneaux({ arrets, part, largeur, hauteur }: Props) {
  return arrets.map((a) => <Panneau key={a.nom} arret={a} part={part} largeur={largeur} hauteur={hauteur} />);
}

const LARGE = 210;

function Panneau({ arret, part, largeur, hauteur }: { arret: Arret } & Omit<Props, 'arrets'>) {
  const lieu = useAnimatedStyle(() => {
    const x = (arret.part - part.get()) * COURSE;
    const loin = Math.abs(x) > 1400;
    return { opacity: loin ? 0 : 1, transform: [{ translateX: largeur / 2 - LARGE / 2 + (loin ? 1400 : x) }] };
  });
  return (
    <Animated.View style={[styles.panneau, { bottom: hauteur * 0.015 + 44 }, lieu]} pointerEvents="none">
      <View style={styles.plaque}>
        <Text style={[textes.sousTitre, styles.nom]} numberOfLines={1} maxFontSizeMultiplier={1}>
          {arret.nom}
        </Text>
      </View>
      <View style={styles.pieds}>
        <View style={styles.pied} />
        <View style={styles.pied} />
      </View>
    </Animated.View>
  );
}

/** « Prochain arrêt » : toutes les réponses sont déjà là, empilées ; le train fait passer de l'une à l'autre. */
export function ProchainArret({ arrets, minute, instants }: { arrets: readonly Arret[]; minute: SharedValue<number>; instants: readonly number[] }) {
  return (
    <View style={styles.pile} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {arrets.slice(1).map((a, i) => (
        <Annonce key={a.nom} arret={a} de={i === 0 ? -1e9 : (instants[i] ?? 0)} a={i === arrets.length - 2 ? 1e9 : (instants[i + 1] ?? 0)} terminus={i === arrets.length - 2} minute={minute} />
      ))}
    </View>
  );
}

function Annonce({ arret, de, a, terminus, minute }: { arret: Arret; de: number; a: number; terminus: boolean; minute: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const m = minute.get();
    // Une annonce remplace l'autre en une dizaine de minutes de voyage, juste après l'arrêt.
    const vient = sortieDouce(partie(m, de + 4, de + 14));
    const part = partie(m, a, a + 6);
    return { opacity: vient * (1 - part), transform: [{ translateX: 60 * (1 - vient) - 60 * part }] };
  });
  return (
    <Animated.View style={[styles.annonce, style]}>
      <Text style={[textes.petit, styles.pale]} maxFontSizeMultiplier={1.1}>
        {terminus ? 'Terminus' : 'Prochain arrêt'}
      </Text>
      <Text style={[textes.sousTitre, styles.clair]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
        {arret.nom}
      </Text>
      <Text style={[textes.heurePetite, styles.or]} maxFontSizeMultiplier={1.1}>
        {heure(arret.minutes)}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panneau: { position: 'absolute', left: 0, width: LARGE, alignItems: 'center' },
  plaque: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 6, borderRadius: 8, borderWidth: 2.5, borderColor: couleurs.creme, backgroundColor: couleurs.indigo },
  nom: { color: couleurs.creme },
  pieds: { flexDirection: 'row', justifyContent: 'space-between', width: LARGE * 0.62 },
  pied: { width: 6, height: 54, backgroundColor: '#2B2F5C' },
  pile: { flex: 1, minHeight: 66 },
  annonce: { position: 'absolute', right: 0, top: 0, alignItems: 'flex-end' },
  pale: { color: couleurs.acier },
  clair: { color: couleurs.creme },
  or: { color: couleurs.or },
});
