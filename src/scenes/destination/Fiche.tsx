import { Path } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { partie, rebond, sortieDouce } from '@/dessin/calculs';
import { ToileFixe } from '@/dessin/ToileFixe';
import { arretsDe, dureeDuTrajet, type Arret, type Destination, type Vignette } from '@/domaine/destinations';
import { duree, heure } from '@/domaine/heures';
import { couleurs, voile } from '@/theme/couleurs';
import { textes } from '@/theme/textes';

import { s } from './Decor';
import { iconeDe } from './icones';

interface Props {
  destination: Destination;
  haut: number;
  course: number;
  entree: SharedValue<number>;
  fiche: SharedValue<number>;
  serree: boolean;
  basculer: () => void;
  mesurerHaut: (e: LayoutChangeEvent) => void;
  mesurerBas: (e: LayoutChangeEvent) => void;
}

/** La fiche du trajet : horaires et arrêts au repos ; les vignettes « à l'arrivée » viennent quand on la monte. */
export function Fiche({ destination, haut, course, entree, fiche, serree, basculer, mesurerHaut, mesurerBas }: Props) {
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - rebond(partie(entree.get(), s(1), s(1.65)), 0.8)) * 420 - course * fiche.get() }],
  }));
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${45 + 180 * fiche.get()}deg` }] }));
  // Trois petites toiles de plus à créer : elles attendent la fin du passage, puis viennent une par une.
  const [arrivee, setArrivee] = useState(false);
  const [dessinees, setDessinees] = useState(0);
  useEffect(() => {
    if (!arrivee || dessinees >= destination.vignettes.length) return;
    const attente = setTimeout(() => setDessinees(dessinees + 1), 120);
    return () => clearTimeout(attente);
  }, [arrivee, dessinees, destination]);
  useAnimatedReaction(
    () => entree.get() >= 1,
    (fini, avant) => {
      if (fini && !avant) scheduleOnRN(setArrivee, true);
    },
  );
  const titre = useAnimatedStyle(() => ({ opacity: partie(fiche.get(), 0.05, 0.3) }));
  const arrets = arretsDe(destination.ville);
  return (
    <Animated.View style={[styles.fiche, { top: haut }, style]}>
      <View onLayout={mesurerHaut}>
        <Pressable onPress={basculer} accessibilityRole="button" accessibilityLabel="Ce qui vous attend à l’arrivée" style={styles.poignee}>
          <Animated.View style={[styles.chevron, chevron]} />
        </Pressable>
        <View style={styles.trajet}>
          <View>
            <Text style={[textes.sousTitre, styles.gare]} maxFontSizeMultiplier={1.2}>
              Paris
            </Text>
            <Text style={[textes.horaire, styles.heure]} maxFontSizeMultiplier={1.2}>
              {heure(destination.depart)}
            </Text>
          </View>
          <View style={styles.milieu}>
            <Text style={[textes.etiquette, styles.duree]} maxFontSizeMultiplier={1.2}>
              {duree(dureeDuTrajet(destination))} de nuit
            </Text>
            <View style={styles.fleche}>
              <View style={styles.hampe} />
              <View style={styles.pointe} />
            </View>
          </View>
          <View style={styles.droite}>
            <Text style={[textes.sousTitre, styles.gare]} maxFontSizeMultiplier={1.2}>
              {destination.nom}
            </Text>
            <Text style={[textes.horaire, styles.heure]} maxFontSizeMultiplier={1.2}>
              {heure(destination.arrivee)}
            </Text>
          </View>
        </View>
        <LigneDesArrets arrets={arrets} entree={entree} />
      </View>
      <View onLayout={mesurerBas} style={[styles.arrivee, serree && styles.arriveeSerree]}>
        <Animated.View style={titre}>
          <Text style={[textes.sousTitre, styles.gare]} maxFontSizeMultiplier={1.2}>
            À l’arrivée
          </Text>
        </Animated.View>
        {destination.vignettes.map((v, i) => (
          <CarteVignette key={v.titre} vignette={v} rang={i} fiche={fiche} dessinee={i < dessinees} serree={serree} />
        ))}
      </View>
    </Animated.View>
  );
}

/** Les arrêts s'allument en chaîne, de Paris à l'arrivée. */
function LigneDesArrets({ arrets, entree }: { arrets: Arret[]; entree: SharedValue<number> }) {
  const dernier = arrets.length - 1;
  const courant = useAnimatedStyle(() => ({ transform: [{ scaleX: partie(entree.get(), s(1.45), s(2.2)) }] }));
  return (
    <View style={styles.ligne}>
      <View style={styles.rail}>
        <Animated.View style={[styles.courant, courant]} />
      </View>
      {arrets.map((a, i) => (
        <Noeud key={a.nom} arret={a} place={i / dernier} bout={i === 0 || i === dernier} entree={entree} />
      ))}
    </View>
  );
}

function Noeud({ arret, place, bout, entree }: { arret: Arret; place: number; bout: boolean; entree: SharedValue<number> }) {
  const debut = s(1.42 + place * 0.75);
  const feu = useAnimatedStyle(() => {
    const t = partie(entree.get(), debut, debut + s(0.12));
    return { opacity: 0.25 + 0.75 * t, transform: [{ scale: 0.6 + 0.4 * rebond(t, 5) }] };
  });
  const nom = useAnimatedStyle(() => {
    const t = partie(entree.get(), debut, debut + s(0.12));
    return { opacity: t, transform: [{ translateY: 8 * (1 - t) }] };
  });
  return (
    <View style={[styles.noeud, { left: `${place * 100}%` }]}>
      <Animated.View style={[styles.halo, feu]}>
        <View style={bout ? styles.bout : styles.feu} />
      </Animated.View>
      {bout ? null : (
        <Animated.View style={[styles.arret, nom]}>
          <Text style={[textes.etiquette, styles.nomArret]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
            {arret.nom}
          </Text>
          <Text style={[textes.horairePetit, styles.heureArret]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
            {heure(arret.minutes)}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

function CarteVignette({ vignette, rang, fiche, dessinee, serree }: { vignette: Vignette; rang: number; fiche: SharedValue<number>; dessinee: boolean; serree: boolean }) {
  const style = useAnimatedStyle(() => {
    const t = partie(fiche.get(), 0.2 + rang * 0.2, 0.6 + rang * 0.2);
    return { opacity: Math.min(1, t * 2), transform: [{ translateX: (1 - sortieDouce(t)) * 150 }, { translateY: (1 - t) * 40 }, { rotate: `${(1 - sortieDouce(t)) * 9}deg` }] };
  });
  return (
    <Animated.View style={[styles.vignette, serree && styles.vignetteSerree, style]}>
      <View style={[styles.dessin, serree && styles.dessinSerre]}>
        {dessinee ? (
          <ToileFixe style={styles.toile}>
            <Path path={iconeDe(vignette.icone)} style="stroke" strokeWidth={2.2} strokeCap="round" strokeJoin="round" color={couleurs.encre} />
          </ToileFixe>
        ) : null}
      </View>
      <View style={styles.texte}>
        <Text style={[textes.bouton, styles.titreVignette]} maxFontSizeMultiplier={1.15}>
          {vignette.titre}
        </Text>
        <Text style={[textes.petit, styles.texteVignette]} maxFontSizeMultiplier={1.15}>
          {vignette.texte}
        </Text>
      </View>
    </Animated.View>
  );
}

export const FOND_DE_FICHE = '#111736';
const styles = StyleSheet.create({
  fiche: { position: 'absolute', left: 0, right: 0, paddingBottom: 460, marginBottom: -460, backgroundColor: FOND_DE_FICHE, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderColor: voile(couleurs.acier, 0.35) },
  poignee: { height: 44, marginBottom: -14, alignItems: 'center', paddingTop: 16 },
  chevron: { width: 11, height: 11, borderLeftWidth: 2.4, borderTopWidth: 2.4, borderColor: couleurs.or, borderTopLeftRadius: 2 },
  trajet: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
  droite: { alignItems: 'flex-end' },
  gare: { color: couleurs.creme },
  heure: { color: couleurs.or, paddingHorizontal: 4, marginTop: 1 },
  milieu: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  duree: { color: couleurs.acier, textAlign: 'center' },
  fleche: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  hampe: { flex: 1, height: 1.5, backgroundColor: voile(couleurs.acier, 0.6) },
  pointe: { width: 7, height: 7, marginLeft: -7, borderTopWidth: 1.5, borderRightWidth: 1.5, borderColor: couleurs.acier, transform: [{ rotate: '45deg' }] },
  ligne: { marginTop: 16, marginHorizontal: 30, minHeight: 64 },
  rail: { position: 'absolute', left: 0, right: 0, top: 9, height: 2, backgroundColor: voile(couleurs.acier, 0.35) },
  courant: { height: 2, backgroundColor: couleurs.or, transformOrigin: 'left center' },
  noeud: { position: 'absolute', top: 0, width: 80, marginLeft: -40, alignItems: 'center' },
  halo: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: voile(couleurs.or, 0.28) },
  feu: { width: 10, height: 10, borderRadius: 5, backgroundColor: couleurs.lueur },
  bout: { width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: couleurs.or, backgroundColor: couleurs.nuit },
  arret: { alignItems: 'center', marginTop: 3 },
  nomArret: { color: couleurs.creme },
  heureArret: { color: couleurs.acier },
  arrivee: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, gap: 10 },
  vignette: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 18, backgroundColor: couleurs.creme },
  arriveeSerree: { paddingTop: 4, paddingBottom: 6, gap: 6 },
  vignetteSerree: { padding: 7, gap: 10 },
  dessinSerre: { width: 50, height: 50 },
  dessin: { width: 60, height: 60, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.or },
  toile: { width: 48, height: 48 },
  texte: { flex: 1 },
  titreVignette: { color: couleurs.encre },
  texteVignette: { color: couleurs.encrePale, marginTop: 2 },
});
