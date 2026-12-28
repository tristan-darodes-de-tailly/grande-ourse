import { Canvas, Circle, Group, Image, Line, LinearGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import { memo, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { ReduceMotion, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnUI } from 'react-native-worklets';

import { borner, partie, sortieDouce } from '@/dessin/calculs';
import { useHorloge } from '@/dessin/horloge';
import { preparerVille, retenir } from '@/dessin/villes';
import { HAUT, LARGE, TONS } from '@/dessin/villes/crayon';
import { DESTINATIONS, type Ville } from '@/domaine/destinations';
import { couleurs, voile } from '@/theme/couleurs';
import { textes } from '@/theme/textes';

import type { ProprietesDeScene } from './contrat';
import { CIELS, CielEtoile, Lune, PARALLAXE, PlanDeVille, Reflets, s } from './destination/Decor';
import { Fiche, FOND_DE_FICHE } from './destination/Fiche';
import { basDuNom, ECRAN_COURT, echelleDeLaVille, tailleDuNom } from './destination/miseEnPage';
import { NomDeVille } from './destination/NomDeVille';
import { Balise, Convoi, Gondole, GrandeRoue } from './destination/Vivants';

const RESSORT = { mass: 1, stiffness: 130, damping: 19, reduceMotion: ReduceMotion.Never } as const;
const COURSE_DU_DOIGT = 190;
/** Hauteurs de la fiche : une estimation, puis la mesure de la visite précédente, pour ne pas redessiner la scène à l'arrivée. */
const mesures = { haut: 160, bas: 345 };

export function Destination({ entree, active, largeur, hauteur, ville, reduit, continuer, revenir }: ProprietesDeScene) {
  const marges = useSafeAreaInsets();
  const destination = DESTINATIONS[ville];
  const echelle = echelleDeLaVille(largeur, hauteur);

  const [hauteurHaut, setHauteurHaut] = useState(mesures.haut);
  const [hauteurBas, setHauteurBas] = useState(mesures.bas);
  const zoneDuBouton = 56 + 12 + marges.bottom + 14;
  const hautDeFiche = hauteur - zoneDuBouton - hauteurHaut;
  // La fiche montée laisse toujours le nom et un morceau de ville au-dessus d'elle.
  const course = Math.min(hauteurBas, hautDeFiche - marges.top - 120);
  const horizon = hautDeFiche - 46;

  const doigt = useSharedValue(0);
  const fiche = useSharedValue(0);
  const origineX = useSharedValue(0);
  const origineFiche = useSharedValue(0);
  /** Sens du geste en cours : 0 tant qu'il n'est pas décidé, puis 1 en travers (parallaxe) ou 2 de bas en haut (fiche). */
  const sens = useSharedValue(0);
  const etoileFilante = useSharedValue(1);
  const pointFilant = useSharedValue({ x: 0, y: 0 });

  const poserFiche = (ouverte: boolean) => fiche.set(withSpring(ouverte ? 1 : 0, RESSORT));

  const glisser = usePanGesture({
    enabled: active,
    minDistance: 10,
    onActivate: () => {
      'worklet';
      sens.set(0);
      origineX.set(doigt.get());
      origineFiche.set(fiche.get());
    },
    onUpdate: (e) => {
      'worklet';
      if (sens.get() === 0) {
        if (Math.hypot(e.translationX, e.translationY) < 3) return;
        sens.set(Math.abs(e.translationY) > Math.abs(e.translationX) ? 2 : 1);
      }
      if (sens.get() === 2) {
        const f = origineFiche.get() - e.translationY / course;
        fiche.set(f > 1 ? 1 + (f - 1) * 0.2 : f < 0 ? f * 0.2 : f);
      } else {
        const x = origineX.get() + e.translationX;
        doigt.set(COURSE_DU_DOIGT * Math.tanh(x / COURSE_DU_DOIGT));
      }
    },
    onDeactivate: (e) => {
      'worklet';
      if (sens.get() === 2) fiche.set(withSpring(fiche.get() - (e.velocityY / course) * 0.18 > 0.5 ? 1 : 0, { ...RESSORT, velocity: -e.velocityY / course }));
      else doigt.set(withSpring(0, { mass: 1, stiffness: 38, damping: 9, velocity: borner(e.velocityX, -900, 900), reduceMotion: ReduceMotion.Never }));
    },
  });
  const toucher = useTapGesture({
    enabled: active,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || e.y < marges.top + 60 || e.y > hautDeFiche - course * fiche.get()) return;
      pointFilant.set({ x: e.x, y: e.y });
      etoileFilante.set(0);
      etoileFilante.set(withTiming(1, { duration: 850, reduceMotion: ReduceMotion.Never }));
    },
  });
  const gestes = useCompetingGestures(glisser, toucher);

  const bouton = useAnimatedStyle(() => {
    const t = sortieDouce(partie(entree.get(), s(1.2), s(1.75)));
    return { transform: [{ translateY: (1 - t) * 160 }] };
  });
  const retour = useAnimatedStyle(() => ({ opacity: partie(entree.get(), s(0.9), s(1.3)), transform: [{ translateX: -60 * (1 - sortieDouce(partie(entree.get(), s(0.9), s(1.3)))) }] }));

  const mesurerHaut = (e: LayoutChangeEvent) => {
    mesures.haut = Math.round(e.nativeEvent.layout.height);
    setHauteurHaut(mesures.haut);
  };
  const mesurerBas = (e: LayoutChangeEvent) => {
    mesures.bas = Math.round(e.nativeEvent.layout.height);
    setHauteurBas(mesures.bas);
  };

  const hautDeLune = Math.max(basDuNom(marges.top, tailleDuNom(largeur, destination.nom)) + 34, horizon - 300 * echelle);

  return (
    <View style={styles.plein} pointerEvents={active ? 'auto' : 'none'} collapsable={false}>
      <GestureDetector gesture={gestes}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          <Toile ville={ville} largeur={largeur} hauteur={hauteur} horizon={horizon} course={course} hautDeLune={hautDeLune} reduit={reduit} entree={entree} doigt={doigt} fiche={fiche} pointFilant={pointFilant} etoileFilante={etoileFilante} />

          <NomDeVille nom={destination.nom} pays={destination.pays} largeur={largeur} haut={marges.top} entree={entree} doigt={doigt} fiche={fiche} />

          <Fiche
            destination={destination}
            haut={hautDeFiche}
            course={course}
            entree={entree}
            fiche={fiche}
            serree={hauteur < ECRAN_COURT}
            basculer={() => poserFiche(fiche.get() < 0.5)}
            mesurerHaut={mesurerHaut}
            mesurerBas={mesurerBas}
          />
        </View>
      </GestureDetector>

      {/* Hors du détecteur : un doigt qui dérive un peu sur un bouton l'appuie quand même. */}
      <Animated.View style={[styles.zoneDuBouton, { paddingBottom: marges.bottom + 14 }, bouton]}>
        <Pressable style={styles.bouton} onPress={() => scheduleOnUI(continuer)} accessibilityRole="button" accessibilityLabel="Choisir ma nuit">
          <Text style={[textes.bouton, styles.boutonTexte]} maxFontSizeMultiplier={1.2}>
            Choisir ma nuit
          </Text>
        </Pressable>
      </Animated.View>

      <Animated.View style={[styles.retour, { top: marges.top + 6 }, retour]}>
        <Pressable onPress={revenir} accessibilityRole="button" accessibilityLabel="Revenir à la carte" style={styles.rond}>
          <View style={styles.chevron} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

interface ToileProps {
  ville: Ville;
  largeur: number;
  hauteur: number;
  horizon: number;
  course: number;
  hautDeLune: number;
  reduit: boolean;
  entree: SharedValue<number>;
  doigt: SharedValue<number>;
  fiche: SharedValue<number>;
  pointFilant: SharedValue<{ x: number; y: number }>;
  etoileFilante: SharedValue<number>;
}

/** Tout le dessin de la scène. Mémorisé : un rendu de plus réenregistrerait la toile entière, en plein passage. */
const Toile = memo(function Toile({ ville, largeur, hauteur, horizon, course, hautDeLune, reduit, entree, doigt, fiche, pointFilant, etoileFilante }: ToileProps) {
  const echelle = echelleDeLaVille(largeur, hauteur);
  // Ville touchée avant d'avoir été dessinée d'avance : ses trois plans se fabriquent l'un après l'autre, le temps de la plongée.
  const plans = preparerVille(ville, echelle, 70);
  // Affichées ici, ses images ne seront pas libérées tant que la scène est là.
  useEffect(() => retenir(plans), [plans]);
  const [lointain, milieu, premier] = plans;
  const horloge = useHorloge();
  const fond = useDerivedValue(() => partie(entree.get(), s(0.66), s(0.98)));
  const fondu = useDerivedValue(() => (reduit ? partie(entree.get(), s(0.5), s(1)) : 1));
  // La fiche monte : tout le décor recule vers le haut et rapetisse, comme vu d'un train qui s'éloigne.
  // Assez petit pour tenir au-dessus d'elle, assez grand pour que le décor aille toujours d'un bord à l'autre.
  const taille = Math.max((largeur * 1.04) / (2 * LARGE * echelle), Math.min(0.64, (horizon - course - 20) / (330 * echelle)));
  const recul = useDerivedValue(() => {
    const f = fiche.get();
    return [{ translateX: largeur / 2 }, { translateY: horizon - f * (course - 14) }, { scale: 1 - (1 - taille) * f }, { translateX: -largeur / 2 }, { translateY: -horizon }];
  });
  const p1 = useDerivedValue(() => ({ x: (largeur / 2) * (1 - sortieDouce(partie(entree.get(), s(0.5), s(0.9)))), y: horizon }));
  const p2 = useDerivedValue(() => ({ x: (largeur / 2) * (1 + sortieDouce(partie(entree.get(), s(0.5), s(0.9)))), y: horizon }));
  const traitHorizon = useDerivedValue(() => partie(entree.get(), s(0.48), s(0.6)) * (1 - 0.6 * partie(entree.get(), s(1.1), s(1.6))));
  const refletMilieu = useDerivedValue(() => [{ translateX: largeur / 2 + doigt.get() * PARALLAXE[1] }, { translateY: horizon }, { scaleX: echelle }, { scaleY: -echelle * 0.42 }]);
  const refletPremier = useDerivedValue(() => [{ translateX: largeur / 2 + doigt.get() * PARALLAXE[2] }, { translateY: horizon }, { scaleX: echelle }, { scaleY: -echelle * 0.42 }]);
  const opaciteReflet = useDerivedValue(() => 0.42 * partie(entree.get(), s(1.3), s(1.8)));
  const surLeau = useDerivedValue(() => partie(entree.get(), s(1.2), s(1.45)));
  const devant = useDerivedValue(() => [{ translateX: largeur / 2 + doigt.get() * 0.66 }, { translateY: horizon + (1 - partie(entree.get(), s(1.2), s(1.8))) * 90 }, { scale: echelle }]);

  const queue = useDerivedValue(() => {
    const t = etoileFilante.get();
    return { x: pointFilant.get().x + 230 * partie(t, 0.25, 1), y: pointFilant.get().y - 100 + 120 * partie(t, 0.25, 1) };
  });
  const tete = useDerivedValue(() => {
    const t = sortieDouce(etoileFilante.get());
    return { x: pointFilant.get().x + 230 * t, y: pointFilant.get().y - 100 + 120 * t };
  });
  const eclat = useDerivedValue(() => (etoileFilante.get() >= 1 ? 0 : 1 - etoileFilante.get() ** 3));

  // Rien de la ville ne se voit sous l'horizon : elle en sort, comme un décor de théâtre.
  const auDessus = useMemo(() => Skia.XYWHRect(-largeur, -hauteur, largeur * 3, hauteur + horizon + 1), [hauteur, horizon, largeur]);
  const ciel = CIELS[ville];
  const commun = { entree, doigt, horloge, largeur, horizon, echelle, reduit };
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Group opacity={fond}>
        <Rect x={0} y={0} width={largeur} height={hauteur}>
          <LinearGradient start={vec(0, 0)} end={vec(0, horizon)} colors={[...ciel]} positions={[0, 0.42, 0.8, 1]} />
        </Rect>
        <CielEtoile largeur={largeur} hauteur={hauteur} entree={entree} doigt={doigt} fiche={fiche} />
      </Group>
      <Group transform={recul} opacity={fondu}>
        <Group clip={auDessus}>
        <Group opacity={fond}>
          <Lune x={largeur * 0.8} y={hautDeLune} horizon={horizon} entree={entree} doigt={doigt} fiche={fiche} />
        </Group>
        <PlanDeVille {...commun} plan={lointain} profondeur={0} socle={TONS[0].corps}>
          {ville === 'berlin' ? <Balise horloge={horloge} /> : null}
        </PlanDeVille>
        <PlanDeVille {...commun} plan={milieu} profondeur={1} socle={TONS[1].corps}>
          {ville === 'vienne' ? <GrandeRoue horloge={horloge} /> : null}
          {ville === 'berlin' ? <Convoi horloge={horloge} sorte="metro" /> : null}
        </PlanDeVille>
        <PlanDeVille {...commun} plan={premier} profondeur={2} socle={TONS[2].corps}>
          {ville === 'vienne' ? <Convoi horloge={horloge} sorte="tram" /> : null}
        </PlanDeVille>
        </Group>
        <Group opacity={fond}>
          <Rect x={-largeur} y={horizon} width={largeur * 3} height={hauteur}>
            <LinearGradient start={vec(0, horizon)} end={vec(0, horizon + 110)} colors={['#2A2654', couleurs.nuit]} />
          </Rect>
          <Group opacity={opaciteReflet}>
            <Group transform={refletMilieu}>
              <Image image={milieu.image} x={-LARGE} y={-HAUT} width={LARGE * 2} height={HAUT} fit="fill" />
            </Group>
            <Group transform={refletPremier}>
              <Image image={premier.image} x={-LARGE} y={-HAUT} width={LARGE * 2} height={HAUT} fit="fill" />
            </Group>
          </Group>
        </Group>
        <Group transform={devant} opacity={surLeau}>
          <Reflets horloge={horloge} entree={entree} />
          {ville === 'venise' ? (
            <>
              <Gondole horloge={horloge} depart={96} y={12} taille={0.72} sens={-1} />
              <Gondole horloge={horloge} depart={-70} y={30} taille={1.12} sens={1} />
            </>
          ) : null}
        </Group>
        <Line p1={p1} p2={p2} color={couleurs.aube} strokeWidth={2.4} strokeCap="round" opacity={traitHorizon} />
      </Group>
      <Group opacity={eclat}>
        <Line p1={queue} p2={tete} color={voile(couleurs.lueur, 0.9)} strokeWidth={2.6} strokeCap="round" />
        <Circle c={tete} r={4} color="#FFFFFF" />
      </Group>
    </Canvas>
  );
});

const styles = StyleSheet.create({
  plein: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  zoneDuBouton: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 12, paddingHorizontal: 20, backgroundColor: FOND_DE_FICHE },
  bouton: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 28, backgroundColor: couleurs.or },
  boutonTexte: { color: couleurs.nuit },
  retour: { position: 'absolute', left: 14 },
  rond: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: voile(couleurs.nuit, 0.6), borderWidth: 1, borderColor: voile(couleurs.acier, 0.5) },
  chevron: { width: 12, height: 12, marginLeft: 5, borderLeftWidth: 2.4, borderBottomWidth: 2.4, borderColor: couleurs.creme, transform: [{ rotate: '45deg' }] },
});
