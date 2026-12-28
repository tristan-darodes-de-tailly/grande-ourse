import { Canvas, Circle, Group, Image, LinearGradient, Rect, useFont, vec } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { memo, useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { borner, doux, partie, sortieDouce } from '@/dessin/calculs';
import { imageDeCarte } from '@/dessin/fondDeCarte';
import { useHorloge } from '@/dessin/horloge';
import { LISTE, VILLES } from '@/domaine/destinations';
import { CADRE } from '@/donnees/europe';
import { couleurs, voile } from '@/theme/couleurs';
import { corps, textes } from '@/theme/textes';

import { X_VILLES, Y_VILLES, cadrer, plonger, projeterX, projeterY, voler, vueEnsemble, type Camera } from './carte/camera';
import { CarteDestination } from './carte/CarteDestination';
import { CONSTELLATION, LIENS, MOMENTS } from './carte/constellation';
import { Etoile, Lien } from './carte/Etoile';
import { Ligne, useEpaisseurs } from './carte/Ligne';
import { Lumieres, Paris } from './carte/Lumieres';
import { DUREES, type ProprietesDeScene } from './contrat';

const DERNIERE = VILLES.length - 1;
const FIN_DE_PLONGEE = 0.95 / DUREES.plongee;
const POLICE_DES_NOMS = require('@expo-google-fonts/manrope/700Bold/Manrope_700Bold.ttf') as number;

function cran() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync();
}

interface Props extends ProprietesDeScene {
  passerOuverture: () => void;
}

export function Carte({ entree, sortie, active, largeur, hauteur, ville, reduit, choisirVille, continuer, passerOuverture }: Props) {
  const marges = useSafeAreaInsets();
  const [hauteurDesCartes, setHauteurDesCartes] = useState(128);

  const largeurDeCarte = Math.min(292, largeur - 64);
  const pas = largeurDeCarte + 14;
  const basDesCartes = marges.bottom + 20;
  const hautDesCartes = hauteur - basDesCartes - hauteurDesCartes;
  const ex = largeur / 2;
  const ey = (marges.top + 56 + hautDesCartes) / 2;
  const horizon = hauteur * 0.6;

  /** Rang, à virgule, de la carte au centre : tout le reste en découle. */
  const position = useSharedValue<number>(VILLES.indexOf(ville));
  const origine = useSharedValue(0);
  const presse = useSharedValue(0);
  const vol = useSharedValue(1);
  const departDuVol = useSharedValue<Camera>({ x: 0, y: 0, k: 1, ex: 0, ey: 0 });
  const onde = useSharedValue({ x: 0, y: 0 });
  const ondeAvance = useSharedValue(1);

  const plongee = useDerivedValue(() => partie(sortie.get(), 0, FIN_DE_PLONGEE));
  const camera = useDerivedValue<Camera>(() => {
    let c = cadrer(position.get(), largeur, ex, ey);
    if (vol.get() < 1) c = voler(departDuVol.get(), cadrer(Math.round(position.get()), largeur, ex, ey), vol.get());
    const e = entree.get();
    if (e < 1) {
      const loin = vueEnsemble(largeur, hauteur);
      const t = doux(partie(e, MOMENTS.descente[0], MOMENTS.descente[1]));
      c = {
        x: loin.x + (c.x - loin.x) * t,
        y: loin.y + (c.y - loin.y) * t,
        k: loin.k * (c.k / loin.k) ** t,
        ex: loin.ex + (c.ex - loin.ex) * t,
        ey: loin.ey + (c.ey - loin.ey) * t,
      };
    }
    return reduit ? c : plonger(c, plongee.get(), horizon);
  });

  useAnimatedReaction(
    () => Math.round(position.get()),
    (rang, avant) => {
      if (avant !== null && rang !== avant) scheduleOnRN(cran);
    },
  );

  const arriver = (rang: number) => {
    const choisie = VILLES[rang];
    if (choisie) choisirVille(choisie);
  };

  const allerVers = (rang: number, vitesse: number) => {
    'worklet';
    scheduleOnRN(arriver, rang);
    if (Math.abs(rang - position.get()) <= 1.2) {
      position.set(withSpring(rang, { mass: 1, stiffness: 95, damping: 17, velocity: vitesse, reduceMotion: ReduceMotion.Never }));
      return;
    }
    // Ville éloignée : le rang de cartes file jusqu'à elle pendant que la caméra y vole tout droit.
    departDuVol.set(camera.get());
    const reglage = { duration: 1000, easing: Easing.bezier(0.3, 0.1, 0.2, 1), reduceMotion: ReduceMotion.Never };
    vol.set(0);
    vol.set(withTiming(1, reglage));
    position.set(withTiming(rang, reglage));
  };

  /** Pour un lecteur d'écran, qui active une carte sans la toucher. */
  const activer = (rang: number) => {
    'worklet';
    if (rang === Math.round(position.get())) continuer();
    else allerVers(rang, 0);
  };

  const glisser = usePanGesture({
    enabled: active,
    activeOffsetX: [-8, 8],
    onActivate: () => {
      'worklet';
      // Le doigt reprend la main là où se trouve la caméra, même en plein vol.
      vol.set(1);
      origine.set(position.get());
      position.set(position.get());
    },
    onUpdate: (e) => {
      'worklet';
      if (entree.get() < 1) return;
      const voulu = origine.get() - e.translationX / pas;
      const dehors = voulu < 0 ? voulu : voulu > DERNIERE ? voulu - DERNIERE : 0;
      position.set(borner(voulu, 0, DERNIERE) + dehors * 0.3);
    },
    onDeactivate: (e) => {
      'worklet';
      if (entree.get() < 1) return;
      const vitesse = -e.velocityX / pas;
      const depart = Math.round(origine.get());
      allerVers(borner(Math.round(position.get() + vitesse * 0.16), Math.max(0, depart - 2), Math.min(DERNIERE, depart + 2)), vitesse);
    },
  });

  const toucher = useTapGesture({
    enabled: active,
    maxDuration: 600,
    onBegin: (e) => {
      'worklet';
      if (e.y > hautDesCartes) presse.set(withTiming(1, { duration: 70 }));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      if (entree.get() < 1) {
        passerOuverture();
        return;
      }
      onde.set({ x: e.x, y: e.y });
      ondeAvance.set(0);
      ondeAvance.set(withTiming(1, { duration: 620, reduceMotion: ReduceMotion.Never }));
      const centre = Math.round(position.get());
      let vise = -1;
      if (e.y > hautDesCartes) {
        vise = borner(Math.round(position.get() + (e.x - largeur / 2) / pas), 0, DERNIERE);
      } else {
        let plusPres = 46;
        const c = camera.get();
        for (let i = 0; i <= DERNIERE; i += 1) {
          // Le nom, à droite de l'étoile, compte comme elle.
          const dx = projeterX(c, X_VILLES[i] ?? 0) - e.x;
          const d = Math.hypot(dx < 0 ? Math.min(0, dx + 60) : dx, projeterY(c, Y_VILLES[i] ?? 0) - e.y);
          if (d < plusPres) {
            plusPres = d;
            vise = i;
          }
        }
      }
      if (vise < 0) return;
      if (vise === centre) continuer();
      else allerVers(vise, 0);
    },
    onFinalize: () => {
      'worklet';
      presse.set(withDelay(60, withTiming(0, { duration: 160 })));
    },
  });
  const gestes = useCompetingGestures(glisser, toucher);

  const enTete = useAnimatedStyle(() => ({
    opacity: partie(entree.get(), MOMENTS.interface[0], 1) * (1 - partie(plongee.get(), 0, 0.3)),
    transform: [{ translateY: -30 * (1 - sortieDouce(partie(entree.get(), MOMENTS.interface[0], 1))) - 60 * partie(plongee.get(), 0, 0.4) }],
  }));
  const titre = useAnimatedStyle(() => {
    const vient = sortieDouce(partie(entree.get(), MOMENTS.titre[0], MOMENTS.titre[1]));
    const part = partie(entree.get(), MOMENTS.finDuTitre[0], MOMENTS.finDuTitre[1]);
    return { opacity: vient * (1 - part), transform: [{ translateY: 34 * (1 - vient) - 40 * part }, { scale: 1 + 0.08 * part }] };
  });

  const mesurer = (e: LayoutChangeEvent) => setHauteurDesCartes(Math.round(e.nativeEvent.layout.height));

  // Au retour d'une autre scène, la ville a pu changer (adresse directe) : la caméra se recale sans voyage.
  useEffect(() => {
    if (!active) position.set(VILLES.indexOf(ville));
  }, [active, position, ville]);

  return (
    <GestureDetector gesture={gestes}>
      <View style={styles.plein} pointerEvents={active ? 'auto' : 'none'} collapsable={false}>
        <Toile largeur={largeur} hauteur={hauteur} haut={marges.top} hautDesCartes={hautDesCartes} camera={camera} position={position} entree={entree} plongee={plongee} onde={onde} ondeAvance={ondeAvance} />

        <Animated.View style={[styles.enTete, { top: marges.top + 8 }, enTete]}>
          <Text style={[textes.marque, styles.marque]} maxFontSizeMultiplier={1.2}>
            Grande Ourse
          </Text>
          <View style={styles.billets} accessibilityRole="button" accessibilityState={{ disabled: true }}>
            <Text style={[textes.etiquette, styles.billetsTexte]} maxFontSizeMultiplier={1.2}>
              Mes billets
            </Text>
          </View>
        </Animated.View>

        <Animated.View pointerEvents="none" style={[styles.titre, { top: hauteur * 0.55 }, titre]}>
          <Text style={[corps('titreFort', Math.min(54, largeur * 0.125), 1.25), styles.grandTitre]} maxFontSizeMultiplier={1}>
            Grande Ourse
          </Text>
          <Text style={[textes.courant, styles.sousTitre]} maxFontSizeMultiplier={1.2}>
            trains de nuit
          </Text>
        </Animated.View>

        <View style={[styles.rang, { bottom: basDesCartes, height: hauteurDesCartes }]}>
          {LISTE.map((d, i) => (
            <CarteDestination
              key={d.ville}
              destination={d}
              rang={i}
              largeur={largeurDeCarte}
              pas={pas}
              position={position}
              entree={entree}
              plongee={plongee}
              presse={presse}
              toucher={() => scheduleOnUI(activer, i)}
              mesurer={i === 0 ? mesurer : undefined}
            />
          ))}
        </View>
      </View>
    </GestureDetector>
  );
}

interface ToileProps {
  largeur: number;
  hauteur: number;
  /** Hauteur de l'encoche. */
  haut: number;
  hautDesCartes: number;
  camera: SharedValue<Camera>;
  position: SharedValue<number>;
  entree: SharedValue<number>;
  plongee: SharedValue<number>;
  onde: SharedValue<{ x: number; y: number }>;
  ondeAvance: SharedValue<number>;
}

/** Tout le dessin de la scène. Mémorisé : changer de ville ou d'étape ne réenregistre pas la toile. */
const Toile = memo(function Toile({ largeur, hauteur, haut, hautDesCartes, camera, position, entree, plongee, onde, ondeAvance }: ToileProps) {
  const police = useFont(POLICE_DES_NOMS, 13);
  const horloge = useHorloge();
  const epaisseurs = useEpaisseurs(camera);
  const vue = useDerivedValue(() => {
    const c = camera.get();
    return [{ translateX: c.ex }, { translateY: c.ey }, { scale: c.k }, { translateX: -c.x }, { translateY: -c.y }];
  });
  const europe = useDerivedValue(() => partie(entree.get(), MOMENTS.europe[0], MOMENTS.europe[1]));
  const assombri = useDerivedValue(() => 0.85 * partie(plongee.get(), 0.66, 1));
  const voileDeLecture = useDerivedValue(() => partie(entree.get(), MOMENTS.interface[0], 1) * (1 - plongee.get()));

  const rayonOnde = useDerivedValue(() => 10 + 64 * sortieDouce(ondeAvance.get()));
  const opaciteOnde = useDerivedValue(() => 0.8 * (1 - ondeAvance.get()));

  const etoiles = useMemo(() => CONSTELLATION.map((e) => ({ ...e, carte: VILLES.indexOf(e.ville), nom: LISTE.find((d) => d.ville === e.ville)?.nom ?? '' })), []);
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Rect x={0} y={0} width={largeur} height={hauteur}>
        <LinearGradient start={vec(0, 0)} end={vec(0, hauteur)} colors={[couleurs.nuit, '#0D1433', '#121A40']} />
      </Rect>
      <Group transform={vue}>
        <Group opacity={europe}>
          <Image image={imageDeCarte} x={0} y={0} width={CADRE.largeur} height={CADRE.hauteur} fit="fill" />
        </Group>
        {VILLES.map((v, i) => (
          <Ligne key={v} ville={v} carte={i} camera={camera} epaisseurs={epaisseurs} position={position} entree={entree} horloge={horloge} />
        ))}
        <Lumieres camera={camera} position={position} plongee={plongee} />
      </Group>
      {LIENS.map((_, i) => (
        <Lien key={i} rang={i} camera={camera} entree={entree} largeur={largeur} hauteur={hauteur} />
      ))}
      <Paris camera={camera} entree={entree} plongee={plongee} horloge={horloge} />
      {etoiles.map((e, i) => (
        <Etoile
          key={e.ville}
          rang={i}
          carte={e.carte}
          nom={e.nom}
          police={police}
          camera={camera}
          entree={entree}
          largeur={largeur}
          hauteur={hauteur}
          position={position}
          plongee={plongee}
          horloge={horloge}
        />
      ))}
      <Circle c={onde} r={rayonOnde} style="stroke" strokeWidth={2.5} color={couleurs.or} opacity={opaciteOnde} />
      <Group opacity={voileDeLecture}>
        <Rect x={0} y={0} width={largeur} height={haut + 110}>
          <LinearGradient start={vec(0, 0)} end={vec(0, haut + 110)} colors={[voile(couleurs.nuit, 0.92), voile(couleurs.nuit, 0)]} />
        </Rect>
        <Rect x={0} y={hautDesCartes - 90} width={largeur} height={hauteur - hautDesCartes + 90}>
          <LinearGradient start={vec(0, hautDesCartes - 90)} end={vec(0, hauteur)} colors={[voile(couleurs.nuit, 0), voile(couleurs.nuit, 0.9), couleurs.nuit]} />
        </Rect>
      </Group>
      <Rect x={0} y={0} width={largeur} height={hauteur} color={couleurs.nuit} opacity={assombri} />
    </Canvas>
  );
});

const styles = StyleSheet.create({
  plein: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  enTete: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  marque: { color: couleurs.creme },
  billets: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: voile(couleurs.acier, 0.45), backgroundColor: voile(couleurs.nuit, 0.55), opacity: 0.7 },
  billetsTexte: { color: couleurs.creme },
  titre: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  grandTitre: { color: couleurs.creme, paddingHorizontal: 6, textAlign: 'center' },
  sousTitre: { color: couleurs.or, letterSpacing: 3, marginTop: 4 },
  rang: { position: 'absolute', left: 0, right: 0 },
});
