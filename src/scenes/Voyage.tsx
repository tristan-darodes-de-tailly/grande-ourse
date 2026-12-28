import { router } from 'expo-router';
import { memo, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, withDecay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { vibrer } from '@/composants/vibrer';
import { borner, partie, rebond } from '@/dessin/calculs';
import { preparerVille, retenir } from '@/dessin/villes';
import type { Plan } from '@/dessin/villes';
import { nuitDepuisCle } from '@/domaine/calendrier';
import { arretsDe, DESTINATIONS, dureeDuTrajet } from '@/domaine/destinations';
import { heure } from '@/domaine/heures';
import { phaseDeLaLune } from '@/domaine/lune';
import { minuteDuVoyage, partALaMinute, preparerLaLigne } from '@/domaine/voyage';
import { useParcours } from '@/etat/parcours';
import { couleurs, voile } from '@/theme/couleurs';
import { corps, corpsPourTenir, textes } from '@/theme/textes';

import { versCarnet } from './commun/annexes';
import type { Passage, ProprietesDeScene } from './contrat';
import { echelleDeLaVille } from './destination/miseEnPage';
import { calques, teinteDuCiel } from './voyage/ciel';
import { COURSE, Fenetre } from './voyage/Fenetre';
import { Panneaux, ProchainArret } from './voyage/Gares';
import { Heure } from './voyage/Heure';
import { avancer, fenetreDuTrain, vitre } from './voyage/miseEnPage';
import { BORD, HAUTEUR, Reglette } from './voyage/Reglette';
import { Rideaux } from './voyage/Rideaux';
import { useMontage } from './commun/useMontage';

export const PASSAGE: Passage = { aller: 1.75, retour: 0.9 };

const SANS_REDUCTION = { reduceMotion: ReduceMotion.Never } as const;
/** Le voyage se joue seul en autant de secondes, et reprend quelques instants après un geste. */
const DUREE_SEUL = 44;
const REPRISE = 2.4;
const PRESQUE = 0.975;
const EN_ATTENTE = 0.001;
/**
 * Instants où se montent, tour à tour : la vitre et les panneaux des gares pendant que la caméra s'approche ; puis, une fois à bord,
 * les rideaux, l'heure, la réglette et « Bonjour ». Rien ne se crée pendant que la fenêtre grandit : elle se figerait.
 */
const MONTAGE = [40, 1780, 1900, 2020, 2500] as const;
/** En glissant sur la vitre, le paysage du milieu suit le doigt. */
const PAR_POINT = 1 / (COURSE * 0.42);

export function Voyage({ entree, active, largeur, hauteur, ville, reduit, revenir }: ProprietesDeScene) {
  const marges = useSafeAreaInsets();
  const cle = useParcours((p) => p.nuit);
  const destination = DESTINATIONS[ville];
  const { depart } = destination;
  const duree = dureeDuTrajet(destination);
  const arrets = useMemo(() => arretsDe(ville), [ville]);
  const { parts, instants } = useMemo(() => preparerLaLigne(arrets, depart, duree), [arrets, depart, duree]);
  const gares = useMemo(() => parts.slice(0, -1), [parts]);
  const lune = useMemo(() => {
    const nuit = nuitDepuisCle(cle);
    return nuit ? phaseDeLaLune(nuit.annee, nuit.mois, nuit.jour) : phaseDeLaLune(2027, 1, 1);
  }, [cle]);

  const v = vitre(largeur, hauteur, marges.top, marges.bottom);
  const train = fenetreDuTrain(largeur, hauteur);
  const course = largeur - 2 * BORD;
  // Les deux boutons de l'arrivée tiennent côte à côte, chacun sur une ligne, jusqu'aux écrans de 320 points.
  const corpsDesBoutons = largeur < 340 ? 12 : largeur < 380 ? 13 : 15;
  /** En attendant que la toile soit peinte, la vitre a déjà la couleur du ciel. */
  const cielDuDepart = useMemo(() => teinteDuCiel(depart), [depart]);

  const monte = useMontage(MONTAGE);
  const [arrive, setArrive] = useState(false);
  const { recommencer } = useParcours.getState();
  const avancement = useSharedValue(0);
  const origine = useSharedValue(0);
  const tenu = useSharedValue(0);
  /** Secondes à attendre avant que le voyage reprenne seul ; infinie tant que le doigt est posé. */
  const attente = useSharedValue(0);
  const horloge = useSharedValue(0);
  const vitesse = useSharedValue(0);
  const avant = useSharedValue(0);
  const enRoute = useSharedValue(false);
  const arrivee = useSharedValue(0);
  const store = useSharedValue(0);
  /** Une fois à bord, les rideaux entrent par les côtés et les commandes montent. */
  const rideaux = useSharedValue(0);
  const commandes = useSharedValue(0);
  useEffect(() => {
    if (monte >= 2) rideaux.set(withTiming(1, { duration: 650, easing: Easing.out(Easing.back(1.4)), ...SANS_REDUCTION }));
    if (monte >= 4) commandes.set(withTiming(1, { duration: 450, easing: Easing.out(Easing.cubic), ...SANS_REDUCTION }));
  }, [commandes, monte, rideaux]);

  const minute = useDerivedValue(() => minuteDuVoyage(depart, duree, avancement.get()));
  const part = useDerivedValue(() => partALaMinute(minute.get(), parts, instants));
  const ciel = useDerivedValue(() => calques(minute.get()));

  useEffect(() => {
    enRoute.set(active);
  }, [active, enRoute]);
  useFrameCallback((image) => {
    const dt = Math.min(0.05, (image.timeSincePreviousFrame ?? 16) / 1000);
    horloge.set(horloge.get() + dt);
    const p = part.get();
    if (enRoute.get() && commandes.get() >= 1) {
      if (attente.get() > 0) attente.set(attente.get() - dt);
      else if (avancement.get() < 1) {
        // Le train ralentit à l'approche des gares, et en repart doucement.
        let ecart = 1e9;
        for (let i = 0; i < parts.length; i += 1) ecart = Math.min(ecart, Math.abs(p - (parts[i] as number)));
        avancement.set(Math.min(1, avancement.get() + (dt / DUREE_SEUL) * (0.4 + 0.75 * partie(ecart * COURSE, 60, 420))));
      }
    }
    const allure = ((p - avant.get()) * COURSE) / dt;
    avant.set(p);
    vitesse.set(vitesse.get() + (allure - vitesse.get()) * Math.min(1, dt * 9));
  });

  // Au bout, « Bonjour » s'installe ; il s'efface si on remonte le temps.
  useAnimatedReaction(
    () => avancement.get() >= 0.996,
    (ici, avantCela) => {
      if (ici === avantCela || (avantCela === null && !ici)) return;
      arrivee.set(withTiming(ici ? 1 : 0, { duration: ici ? 1500 : 260, easing: Easing.linear, ...SANS_REDUCTION }));
      scheduleOnRN(setArrive, ici);
      if (ici) scheduleOnRN(vibrer, 'net');
    },
  );
  // Un cran sous le doigt à chaque gare dépassée.
  useAnimatedReaction(
    () => {
      let i = 0;
      while (i < parts.length - 1 && part.get() >= (parts[i + 1] as number)) i += 1;
      return i;
    },
    (gare, precedente) => {
      if (precedente !== null && gare !== precedente && tenu.get() > 0) scheduleOnRN(vibrer, 'leger');
    },
  );

  // La ville d'arrivée se dessine une fois la scène installée : le passage n'attend pas après elle.
  const echelle = echelleDeLaVille(largeur, hauteur);
  const [plans, setPlans] = useState<readonly [Plan, Plan, Plan] | null>(null);
  useEffect(() => {
    const plusTard = setTimeout(() => setPlans(preparerVille(ville, echelle, 160)), reduit ? 0 : PASSAGE.aller * 1000 + 1100);
    return () => clearTimeout(plusTard);
  }, [echelle, reduit, ville]);
  useEffect(() => (plans ? retenir(plans) : undefined), [plans]);

  const prendre = () => {
    'worklet';
    origine.set(avancement.get());
    attente.set(1e9);
    tenu.set(withTiming(1, { duration: 120, ...SANS_REDUCTION }));
  };
  const lacher = () => {
    'worklet';
    attente.set(REPRISE);
    // Lâché tout près du bout, le train entre en gare.
    // Ailleurs, il se pose sur une minute ronde : les chiffres de l'heure ne restent pas entre deux.
    const but = avancement.get() > PRESQUE ? 1 : Math.round(avancement.get() * duree) / duree;
    avancement.set(withTiming(but, { duration: but === 1 ? 400 : 120, ...SANS_REDUCTION }));
    tenu.set(withTiming(0, { duration: 200, ...SANS_REDUCTION }));
  };
  const surLaReglette = usePanGesture({
    enabled: active,
    minDistance: 2,
    onActivate: prendre,
    onUpdate: (e) => {
      'worklet';
      avancement.set(borner(origine.get() + e.translationX / course));
    },
    onDeactivate: lacher,
  });
  const auPoint = useTapGesture({
    enabled: active,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      const vise = borner((e.x - BORD) / course);
      const vers = vise > PRESQUE ? 1 : vise;
      attente.set(REPRISE + 1);
      avancement.set(withTiming(vers, { duration: 500 + 1300 * Math.abs(vers - avancement.get()), easing: Easing.inOut(Easing.cubic), ...SANS_REDUCTION }));
    },
  });
  const gestesDeLaReglette = useCompetingGestures(surLaReglette, auPoint);
  const surLaVitre = usePanGesture({
    enabled: active,
    minDistance: 4,
    onActivate: prendre,
    onUpdate: (e) => {
      'worklet';
      avancement.set(borner(origine.get() - e.translationX * PAR_POINT));
    },
    onDeactivate: (e) => {
      'worklet';
      lacher();
      if (avancement.get() <= PRESQUE) avancement.set(withDecay({ velocity: -e.velocityX * PAR_POINT, deceleration: 0.997, clamp: [0, 1], ...SANS_REDUCTION }));
    },
  });

  const [vx, vy, tx, ty, rapport] = [v.x + v.l / 2, v.y + v.h / 2, train.x + train.l / 2, train.y + train.h / 2, v.l / train.l];
  const scene = useAnimatedStyle(() => {
    const e = entree.get();
    if (reduit) return { opacity: e, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    const { grossir, x, y } = avancer(e, rapport, tx, ty, vx, vy);
    const taille = grossir / rapport;
    return { opacity: partie(e, 0.4, 0.54), transform: [{ translateX: x - largeur / 2 - taille * (vx - largeur / 2) }, { translateY: y - hauteur / 2 - taille * (vy - hauteur / 2) }, { scale: taille }] };
  });
  // D'abord la fenêtre seule, calée sur celle du train ; le compartiment se devine autour quand on y entre.
  const dedans = useAnimatedStyle(() => ({ opacity: reduit ? 1 : partie(entree.get(), 0.66, 0.92) }));
  const montee = useAnimatedStyle(() => ({ opacity: commandes.get() * (reduit ? 1 : partie(entree.get(), 0.66, 0.92)), transform: [{ translateY: 40 * (1 - commandes.get()) }] }));
  const jour = useAnimatedStyle(() => ({ opacity: 0.5 * ciel.get().clarte }));
  const lampe = useAnimatedStyle(() => ({ opacity: ciel.get().nuit }));
  const invite = useAnimatedStyle(() => ({ opacity: 1 - borner(arrivee.get() * 4) }));
  const bouton = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - rebond(partie(arrivee.get(), 0.55, 1), 1.6)) * 200 }] }));
  // Vers le carnet seulement : sa page apparaît sur la nuit. La carte, elle, se déplie sous le compartiment.
  const versLaNuit = useSharedValue(0);
  const voileFinal = useAnimatedStyle(() => ({ opacity: versLaNuit.get() * partie(store.get(), 0.82, 1) }));

  const preparerLeCarnet = () => router.push({ pathname: '/carnet', params: { nouvelle: ville } });
  /** Le store tombe sur la vitre, puis on repart de la carte, ou du carnet où l'étoile gagnée va s'allumer. */
  const finir = (carnet: boolean) => {
    'worklet';
    if (store.get() > 0) return;
    if (!carnet) {
      // La carte se monte sous le compartiment pendant que le store, déjà presque en bas, finit sa course.
      store.set(
        withTiming(0.72, { duration: 684, easing: Easing.linear, ...SANS_REDUCTION }, (fini) => {
          if (!fini) return;
          scheduleOnRN(recommencer);
          store.set(withTiming(1, { duration: 266, easing: Easing.linear, ...SANS_REDUCTION }));
        }),
      );
      return;
    }
    versLaNuit.set(1);
    // La page du carnet se monte, invisible, pendant que le store tombe : elle attend que ce passage soit à 1.
    versCarnet.set(EN_ATTENTE);
    scheduleOnRN(preparerLeCarnet);
    store.set(
      withTiming(1, { duration: 950, easing: Easing.linear, ...SANS_REDUCTION }, (fini) => {
        if (!fini) return;
        // La carte se remonte dessous, déjà réduite à sa constellation. Un retour pressé entre-temps a pu refermer le carnet.
        if (versCarnet.get() > 0) versCarnet.set(1);
        scheduleOnRN(recommencer);
      }),
    );
  };
  const sauter = (sens: 1 | -1) => {
    attente.set(REPRISE);
    avancement.set(withTiming(borner(avancement.get() + sens / 12), { duration: 600, ...SANS_REDUCTION }));
  };

  return (
    <Animated.View style={[styles.plein, scene]} pointerEvents={active ? 'auto' : 'none'}>
      <Animated.View style={[styles.plein, styles.mur, dedans]}>
        <Animated.View style={[styles.matin, jour]} />
      </Animated.View>
      <View style={[styles.cadre, { left: v.x - 9, top: v.y - 9, width: v.l + 18, height: v.h + 18 }]} />
      <GestureDetector gesture={surLaVitre}>
        <View style={[styles.vitre, { left: v.x, top: v.y, width: v.l, height: v.h, backgroundColor: cielDuDepart }]} collapsable={false}>
          {reduit ? null : <Lueurs largeur={v.l} hauteur={v.h} horloge={horloge} />}
          {monte < 1 ? null : <Fenetre
            ville={ville}
            largeur={v.l}
            hauteur={v.h}
            lune={lune}
            plans={plans}
            echelle={Math.min(0.78, (v.h * 0.72) / 330)}
            gares={gares}
            part={part}
            ciel={ciel}
            avancement={avancement}
            horloge={horloge}
            vitesse={vitesse}
          />}
          {monte < 1 ? null : <Panneaux arrets={arrets.slice(0, -1)} part={part} largeur={v.l} hauteur={v.h} />}
          {monte < 5 ? null : <Bonjour nom={destination.nom} largeur={v.l} arrivee={arrivee} />}
          {monte < 2 ? null : <Rideaux hauteur={v.h} pose={rideaux} store={store} vitesse={vitesse} horloge={horloge} />}
        </View>
      </GestureDetector>
      <Animated.View style={[styles.liseuse, { top: v.y - 9, left: largeur / 2 - 60 }, lampe]} pointerEvents="none" />
      <Animated.View style={[styles.tablette, { top: v.y + v.h + 9 }, dedans]} pointerEvents="none" />

      <Animated.View style={[styles.tete, { top: marges.top + 6 }, dedans]} pointerEvents="box-none">
        <Pressable onPress={revenir} accessibilityRole="button" accessibilityLabel="Revenir" style={styles.rond}>
          <View style={styles.chevron} />
        </Pressable>
        <Text style={[textes.sousTitre, styles.clair]} maxFontSizeMultiplier={1.2} accessibilityRole="header">
          Paris – {destination.nom}
        </Text>
      </Animated.View>

      <Animated.View style={[styles.bas, { top: v.y + v.h + 30, paddingBottom: marges.bottom + 10 }, montee]} pointerEvents="box-none">
        <View style={styles.horaire}>
          {monte < 3 ? null : <Heure minute={minute} />}
          {monte < 3 ? null : <ProchainArret arrets={arrets} minute={minute} instants={instants} />}
        </View>
        <GestureDetector gesture={gestesDeLaReglette}>
          <View
            collapsable={false}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={`Heure du voyage, de ${heure(depart)} à ${heure(destination.arrivee)}`}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) => sauter(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
          >
            {monte < 4 ? <View style={{ height: HAUTEUR }} /> : <Reglette largeur={largeur} arrets={arrets} instants={instants} depart={depart} duree={duree} part={part} avancement={avancement} minute={minute} tenu={tenu} />}
          </View>
        </GestureDetector>
        <View style={styles.place} pointerEvents="box-none">
          <Animated.View style={[styles.invite, invite]} pointerEvents="none">
            <Text style={[textes.courant, styles.pale, styles.centre]} maxFontSizeMultiplier={1.2}>
              Faites glisser l’heure pour traverser la nuit
            </Text>
          </Animated.View>
          <Animated.View style={[styles.boutons, bouton]} pointerEvents={arrive ? 'auto' : 'none'} accessibilityElementsHidden={!arrive} importantForAccessibility={arrive ? 'auto' : 'no-hide-descendants'}>
            <Pressable style={[styles.bouton, styles.second]} onPress={() => scheduleOnUI(finir, false)} accessibilityRole="button" accessibilityLabel="Revenir à la carte">
              <Text style={[corps('texteFort', corpsDesBoutons), styles.clair, styles.centre]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                Revenir à la carte
              </Text>
            </Pressable>
            <Pressable style={styles.bouton} onPress={() => scheduleOnUI(finir, true)} accessibilityRole="button" accessibilityLabel="Voir mon étoile dans le carnet">
              <Text style={[corps('texteFort', corpsDesBoutons), styles.sombre, styles.centre]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                Voir mon étoile
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      </Animated.View>
      <Animated.View style={[styles.plein, styles.nuit, voileFinal]} pointerEvents="none" />
    </Animated.View>
  );
}

/** Les lumières de la gare filent derrière la vitre pendant que la toile du paysage se prépare ; elle les recouvre ensuite. */
const LUEURS = [
  { haut: 0.5, long: 60, allure: 1.1, decalage: 0 },
  { haut: 0.58, long: 110, allure: 1.5, decalage: 0.35 },
  { haut: 0.66, long: 44, allure: 1.25, decalage: 0.7 },
  { haut: 0.73, long: 140, allure: 1.9, decalage: 0.15 },
] as const;

const Lueurs = memo(function Lueurs({ largeur, hauteur, horloge }: { largeur: number; hauteur: number; horloge: SharedValue<number> }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[styles.sol, { top: hauteur * 0.8 }]} />
      {LUEURS.map((l) => (
        <Lueur key={l.haut} {...l} largeur={largeur} hauteur={hauteur} horloge={horloge} />
      ))}
    </View>
  );
});

function Lueur({ haut, long, allure, decalage, largeur, hauteur, horloge }: (typeof LUEURS)[number] & { largeur: number; hauteur: number; horloge: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    // Passé le début du voyage, la toile les cache : elles s'arrêtent.
    const t = (Math.min(4, horloge.get()) * allure + decalage) % 1;
    return { transform: [{ translateX: largeur - t * (largeur + long) }] };
  });
  return <Animated.View style={[styles.lueur, { top: hauteur * haut, width: long }, style]} />;
}

/** « Bonjour Vienne », lettre après lettre, dans le ciel du matin. */
function Bonjour({ nom, largeur, arrivee }: { nom: string; largeur: number; arrivee: ReturnType<typeof useSharedValue<number>> }) {
  const taille = corpsPourTenir(nom, largeur - 110, 64);
  const petit = useAnimatedStyle(() => {
    const t = partie(arrivee.get(), 0.05, 0.3);
    return { opacity: t, transform: [{ translateY: -20 * (1 - t) }] };
  });
  return (
    <View style={styles.bonjour} pointerEvents="none">
      <Animated.View style={petit}>
        <Text style={[corps('titre', 26, 1.3), styles.sombre, styles.serif]} maxFontSizeMultiplier={1}>
          Bonjour
        </Text>
      </Animated.View>
      <View style={styles.lettres} accessible accessibilityLabel={`Bonjour ${nom}`}>
        {[...nom].map((lettre, i) => (
          <Lettre key={i} lettre={lettre} rang={i} taille={taille} arrivee={arrivee} />
        ))}
      </View>
    </View>
  );
}

function Lettre({ lettre, rang, taille, arrivee }: { lettre: string; rang: number; taille: number; arrivee: ReturnType<typeof useSharedValue<number>> }) {
  const style = useAnimatedStyle(() => {
    const t = partie(arrivee.get(), 0.15 + rang * 0.05, 0.45 + rang * 0.05);
    const r = rebond(t, 2);
    return { opacity: Math.min(1, t * 3), transform: [{ translateY: (1 - r) * taille * 0.9 }, { rotate: `${(1 - r) * 16}deg` }, { scale: 0.5 + 0.5 * r }] };
  });
  return (
    <Animated.View style={style}>
      <Text style={[corps('titreFort', taille, 1.25), styles.lettre]} maxFontSizeMultiplier={1}>
        {lettre}
      </Text>
    </Animated.View>
  );
}

const MUR = '#241C45';

const styles = StyleSheet.create({
  plein: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  mur: { backgroundColor: MUR },
  nuit: { backgroundColor: couleurs.nuit },
  matin: { ...StyleSheet.absoluteFill, backgroundColor: '#6B4A72' },
  cadre: { position: 'absolute', borderRadius: 35, backgroundColor: '#C9A24E', borderWidth: 2, borderColor: '#F0D48C' },
  vitre: { position: 'absolute', borderRadius: 26, overflow: 'hidden' },
  sol: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#12142E' },
  lueur: { position: 'absolute', left: 0, height: 4, borderRadius: 2, backgroundColor: voile(couleurs.or, 0.75) },
  liseuse: { position: 'absolute', width: 120, height: 6, borderRadius: 3, backgroundColor: couleurs.lueur },
  tablette: { position: 'absolute', left: 0, right: 0, height: 12, backgroundColor: '#8A5A3C', borderTopWidth: 3, borderTopColor: '#C08A5A' },
  tete: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rond: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: voile(couleurs.nuit, 0.5), borderWidth: 1, borderColor: voile(couleurs.acier, 0.5) },
  chevron: { width: 12, height: 12, marginLeft: 5, borderLeftWidth: 2.4, borderBottomWidth: 2.4, borderColor: couleurs.creme, transform: [{ rotate: '45deg' }] },
  bas: { position: 'absolute', left: 0, right: 0, bottom: 0, justifyContent: 'space-between' },
  horaire: { minHeight: 74, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, gap: 12 },
  place: { minHeight: 56, marginHorizontal: 20, justifyContent: 'center' },
  invite: { position: 'absolute', left: 0, right: 0 },
  boutons: { flexDirection: 'row', gap: 10 },
  second: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: voile(couleurs.creme, 0.6) },
  bouton: { flex: 1, minHeight: 56, paddingHorizontal: 4, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.or },
  bonjour: { position: 'absolute', left: 0, right: 0, top: 26, alignItems: 'center' },
  lettres: { flexDirection: 'row' },
  lettre: { color: couleurs.nuit, paddingHorizontal: 5, marginHorizontal: -5 },
  serif: { paddingHorizontal: 4 },
  clair: { color: couleurs.creme },
  pale: { color: voile(couleurs.creme, 0.75) },
  sombre: { color: couleurs.nuit },
  centre: { textAlign: 'center' },
});
