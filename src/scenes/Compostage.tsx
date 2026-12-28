import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { BilletImprime } from '@/composants/billet/BilletImprime';
import { imprimer } from '@/composants/billet/contenu';
import { vibrer } from '@/composants/vibrer';
import { borner, doux, melanger, partie, rebond, sortieDouce } from '@/dessin/calculs';
import { useHorloge } from '@/dessin/horloge';
import { preparerLePaysage } from '@/dessin/paysage';
import type { Billet } from '@/domaine/billets';
import { useBillets } from '@/etat/billets';
import { prixDe, useParcours } from '@/etat/parcours';
import { couleurs, voile } from '@/theme/couleurs';
import { textes } from '@/theme/textes';

import { preparerLeBillet } from './compostage/brouillon';
import { Eclats, VOL } from './compostage/Eclats';
import { Capot, Machine } from './compostage/Machine';
import { descenteDuQuai, disposer } from './compostage/miseEnPage';
import { Quai } from './compostage/Quai';
import type { Passage, ProprietesDeScene } from './contrat';
import { useMontage } from './commun/useMontage';

export const PASSAGE: Passage = { aller: 2.6, retour: 0.8 };

const SANS_REDUCTION = { reduceMotion: ReduceMotion.Never } as const;
const RESSORT = { mass: 1, stiffness: 170, damping: 15, ...SANS_REDUCTION } as const;
/** Le billet sort de l'imprimante en autant d'à-coups qu'il porte de lignes. */
const LIGNES = 7;
/** Instants où se montent, tour à tour : le capot, la machine et le billet, hors champ, avant que le quai descende ; puis les confettis. */
const MONTAGE = [20, 70, 130, 2650] as const;

/** Ce que la réservation en cours donne à imprimer, ou le billet déjà composté si la scène se remonte. */
function billetDeLaScene(): { billet: Billet; composte: boolean } {
  const p = useParcours.getState();
  const connu = p.billet ? useBillets.getState().billets.find((b) => b.numero === p.billet && b.ville === p.ville && b.nuit === p.nuit) : undefined;
  if (connu) return { billet: connu, composte: true };
  return { billet: preparerLeBillet(p, prixDe(p).total, Date.now()), composte: false };
}

export function Compostage({ entree, sortie, active, largeur, hauteur, reduit, continuer, revenir }: ProprietesDeScene) {
  const marges = useSafeAreaInsets();
  const [depart] = useState(billetDeLaScene);
  const { billet } = depart;
  const [composte, setComposte] = useState(depart.composte);
  const lieu = useMemo(() => disposer(largeur, hauteur, marges.top, marges.bottom), [hauteur, largeur, marges.bottom, marges.top]);
  const { largeurBillet, hauteurBillet, imprimante, repos, fente, comptoir, course, vide, arrivee } = lieu;
  const horloge = useHorloge();
  const monte = useMontage(MONTAGE);

  /** 0 : le billet attend ; 1 : la machine le tient ; 2 : il est validé. */
  const phase = useSharedValue(depart.composte ? 2 : 0);
  const tirage = useSharedValue(depart.composte ? arrivee : 0);
  const derive = useSharedValue(0);
  const origine = useSharedValue({ x: 0, y: 0 });
  const tenu = useSharedValue(0);
  const morsure = useSharedValue(0);
  const secousse = useSharedValue(0);
  const envol = useSharedValue(0);
  const frappe = useSharedValue(depart.composte ? 1 : 0);
  const apres = useSharedValue(depart.composte ? 1 : 0);
  const balance = useSharedValue(0);

  const emettre = () => {
    const parcours = useParcours.getState();
    // Une seule fois : un billet déjà émis pour ce parcours ne se réémet pas.
    if (parcours.billet === billet.numero) return;
    useBillets.getState().ajouter({ ...billet, emisLe: Date.now() });
    parcours.emettre(billet.numero);
    vibrer('succes');
    setComposte(true);
  };

  /** Le claquement : la mâchoire se referme sur la souche, la machine tremble, puis rend le billet validé. */
  const composter = () => {
    'worklet';
    if (phase.get() !== 0) return;
    phase.set(1);
    tenu.set(withTiming(0, { duration: 120, ...SANS_REDUCTION }));
    derive.set(withTiming(0, { duration: 60, ...SANS_REDUCTION }));
    tirage.set(withSequence(ReduceMotion.Never, withTiming(course, { duration: 60, ...SANS_REDUCTION }), withDelay(560, withSpring(arrivee, { mass: 1, stiffness: 120, damping: 13, ...SANS_REDUCTION }), ReduceMotion.Never)));
    morsure.set(
      withDelay(50, withSequence(ReduceMotion.Never, withTiming(1, { duration: 70, easing: Easing.in(Easing.quad), ...SANS_REDUCTION }), withDelay(330, withTiming(0, { duration: 170, ...SANS_REDUCTION }), ReduceMotion.Never)), ReduceMotion.Never),
    );
    secousse.set(withDelay(110, withSequence(ReduceMotion.Never, withTiming(reduit ? 0.25 : 1, { duration: 1, ...SANS_REDUCTION }), withTiming(0, { duration: 620, ...SANS_REDUCTION })), ReduceMotion.Never));
    envol.set(withDelay(110, withTiming(1, { duration: VOL * 1000, easing: Easing.linear, ...SANS_REDUCTION }), ReduceMotion.Never));
    frappe.set(withDelay(1080, withTiming(1, { duration: 150, easing: Easing.in(Easing.quad), ...SANS_REDUCTION }), ReduceMotion.Never));
    balance.set(withDelay(1220, withSequence(ReduceMotion.Never, withTiming(1, { duration: 50, ...SANS_REDUCTION }), withSpring(0, { mass: 1, stiffness: 260, damping: 7, ...SANS_REDUCTION })), ReduceMotion.Never));
    apres.set(
      withDelay(
        1250,
        withTiming(1, { duration: 750, easing: Easing.linear, ...SANS_REDUCTION }, (fini) => {
          if (fini) phase.set(2);
        }), ReduceMotion.Never),
    );
    scheduleOnRN(emettre);
  };

  // Pour un lecteur d'écran. Une seule fonction pour toute la scène : le billet ne se redessine pas à cause d'elle.
  const [activer] = useState(() => () => scheduleOnUI(composter));

  const glisser = usePanGesture({
    enabled: active,
    minDistance: 3,
    onActivate: () => {
      'worklet';
      if (phase.get() !== 0 || entree.get() < 1) return;
      origine.set({ x: derive.get(), y: tirage.get() });
      tenu.set(withTiming(1, { duration: 120, ...SANS_REDUCTION }));
    },
    onUpdate: (e) => {
      'worklet';
      // Le billet ne se tire qu'une fois sorti de l'imprimante.
      if (phase.get() !== 0 || entree.get() < 1) return;
      const y = origine.get().y + e.translationY;
      const x = origine.get().x + e.translationX;
      const bas = Math.min(course, y < 0 ? y * 0.15 : y);
      tirage.set(bas);
      // Une fois engagé dans la fente, le billet file droit.
      derive.set(70 * Math.tanh(x / 90) * (1 - partie(bas, vide - 40, vide + 6)));
      if (bas >= course * 0.94) composter();
    },
    onDeactivate: (e) => {
      'worklet';
      if (phase.get() !== 0) return;
      tenu.set(withTiming(0, { duration: 160, ...SANS_REDUCTION }));
      // Lâché presque au fond, ou lancé d'un geste vif vers la fente, il finit sa course seul.
      if (tirage.get() > course * 0.8 || (e.velocityY > 1100 && tirage.get() > vide * 0.7)) {
        composter();
        return;
      }
      tirage.set(withSpring(0, RESSORT));
      derive.set(withSpring(0, RESSORT));
    },
  });
  const toucher = useTapGesture({
    enabled: active,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || entree.get() < 1) return;
      if (phase.get() === 2) {
        balance.set(withSequence(ReduceMotion.Never, withTiming(1, { duration: 90, ...SANS_REDUCTION }), withSpring(0, { mass: 1, stiffness: 200, damping: 6, ...SANS_REDUCTION })));
        return;
      }
      if (phase.get() !== 0 || e.y > comptoir || e.y < imprimante) return;
      if (e.y > fente - 40) {
        // La machine mord dans le vide.
        morsure.set(withSequence(ReduceMotion.Never, withTiming(1, { duration: 80, ...SANS_REDUCTION }), withTiming(0, { duration: 220, ...SANS_REDUCTION })));
        secousse.set(withSequence(ReduceMotion.Never, withTiming(0.4, { duration: 60, ...SANS_REDUCTION }), withTiming(0, { duration: 300, ...SANS_REDUCTION })));
      }
      // Le billet montre le chemin : il plonge vers la fente et remonte.
      tirage.set(withSequence(ReduceMotion.Never, withTiming(vide + 18, { duration: 260, easing: Easing.out(Easing.quad), ...SANS_REDUCTION }), withSpring(0, RESSORT)));
      scheduleOnRN(vibrer, 'leger');
    },
  });
  const gestes = useCompetingGestures(glisser, toucher);

  const descente = useDerivedValue(() => (reduit ? 1 : descenteDuQuai(entree.get())));
  const approche = useDerivedValue(() => (phase.get() === 0 ? partie(tirage.get(), 0, vide) : 1));
  const place = useDerivedValue(() => {
    const e = entree.get();
    const s = secousse.get();
    const monte = (1 - rebond(partie(e, 0.28, 0.44), 1.1)) * 330;
    const part = 420 * doux(apres.get()) + 420 * doux(partie(sortie.get(), 0, 0.3));
    return { x: 9 * s * Math.sin(s * 52), y: monte + part - 16 * s * Math.abs(Math.sin(s * 21)), angle: 2.2 * s * Math.sin(s * 44) };
  });

  const papier = useAnimatedStyle(() => {
    const e = partie(entree.get(), 0.36, 0.96);
    const rang = Math.min(LIGNES, e * LIGNES * 1.12);
    const ligne = Math.floor(rang);
    // Chaque ligne sort d'un coup, puis l'imprimante marque un temps.
    const sorti = reduit ? partie(entree.get(), 0.2, 0.5) : Math.min(1, (ligne + sortieDouce(partie(rang - ligne, 0, 0.55))) / LIGNES);
    const detache = rebond(partie(entree.get(), 0.9, 1), 3);
    const s = doux(partie(sortie.get(), 0, 0.34));
    const b = balance.get();
    const libre = phase.get() === 1 ? 0 : entree.get() >= 1 ? 1 - tenu.get() : 0;
    const vif = phase.get() === 1 ? 5 * secousse.get() * Math.sin(secousse.get() * 52) : 0;
    const haut = imprimante - repos;
    return {
      transform: [
        { translateX: derive.get() + vif },
        { translateY: haut * (1 - detache) - (1 - sorti) * (hauteurBillet + 14) + tirage.get() - s * hauteur },
        { rotate: `${derive.get() * 0.07 + 0.7 * libre * Math.sin(horloge.get() * 1.7) + 4 * b - 9 * s}deg` },
        { scale: 1 + 0.025 * tenu.get() + 0.05 * b },
      ],
    };
  });
  // Le billet n'existe qu'entre l'imprimante et la fente ; une fois validé, plus rien ne le coupe.
  const [decoupe, setDecoupe] = useState(true);
  useEffect(() => {
    if (!composte) return;
    // Le paysage du voyage se dessine d'avance, pendant qu'on regarde son billet : le départ n'attendra pas.
    const paysage = setTimeout(() => preparerLePaysage(90), 2600);
    const attente = setTimeout(() => setDecoupe(false), 1500);
    return () => {
      clearTimeout(attente);
      clearTimeout(paysage);
    };
  }, [composte]);

  const cadre = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - doux(partie(entree.get(), 0.08, 0.32))) * -160 - 200 * doux(partie(sortie.get(), 0, 0.3)) }] }));
  const plateau = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - doux(partie(entree.get(), 0.2, 0.42))) * 260 + 260 * doux(partie(sortie.get(), 0, 0.3)) }] }));
  const consigne = useAnimatedStyle(() => ({ opacity: partie(entree.get(), 0.85, 1) * (1 - Math.max(partie(apres.get(), 0, 0.3), partie(envol.get(), 0, 0.12))) }));
  const bouton = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - rebond(partie(apres.get(), 0.35, 1), 1.6)) * 190 }] }));
  const range = useAnimatedStyle(() => {
    const t = partie(apres.get(), 0.4, 1);
    return { opacity: t * (1 - partie(sortie.get(), 0, 0.2)), transform: [{ translateY: 24 * (1 - sortieDouce(t)) }] };
  });
  const voileDuFond = useAnimatedStyle(() => ({ opacity: reduit ? entree.get() : 1 }));

  const date = useMemo(() => imprimer(billet).dateCourte, [billet]);
  const commun = { largeur, largeurBillet, fente, comptoir, place, morsure, approche };

  return (
    <Animated.View style={[styles.plein, voileDuFond]} pointerEvents={active ? 'auto' : 'none'} collapsable={false}>
      <GestureDetector gesture={gestes}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          <Quai largeur={largeur} hauteur={hauteur} haut={marges.top} bas={marges.bottom} descente={descente} sortie={sortie} apres={apres} reduit={reduit} />
          {monte < 1 ? null : <Capot {...commun} />}

          <View style={[styles.passe, { top: imprimante, height: decoupe ? fente - imprimante : hauteur }, !decoupe && styles.visible]} pointerEvents="none">
            <Animated.View
              style={[{ position: 'absolute', left: (largeur - largeurBillet) / 2, top: repos - imprimante }, papier]}
            >
              {monte < 3 ? null : <BilletImprime billet={billet} largeur={largeurBillet} composte={composte} frappe={frappe} action="Composter" activer={composte ? undefined : activer} />}
            </Animated.View>
          </View>

          {monte < 4 ? null : <Fleches fente={fente} vide={vide} entree={entree} approche={approche} apres={apres} morsure={morsure} horloge={horloge} />}
          {monte < 2 ? null : <Machine {...commun} date={date} valide={frappe} />}
          {monte < 4 ? null : <Eclats x={largeur / 2} y={fente} envergure={largeurBillet} envol={envol} />}

          <Animated.View style={[styles.range, { top: comptoir - 46 }, range]} pointerEvents="none">
            <Text style={[textes.sousTitre, styles.creme]} maxFontSizeMultiplier={1.2}>
              Bonne nuit à bord
            </Text>
          </Animated.View>
        </View>
      </GestureDetector>

      {/* Hors du détecteur : un doigt qui dérive un peu sur un bouton l'appuie quand même. Le reste du comptoir laisse passer le geste. */}
      <Animated.View style={[styles.comptoir, { top: comptoir, paddingBottom: marges.bottom + 10 }, plateau]} pointerEvents="box-none">
        <View style={styles.place} pointerEvents="box-none">
          <Animated.View style={[styles.consigne, consigne]} pointerEvents="none">
            <Text style={[textes.bouton, styles.creme, styles.centre]} maxFontSizeMultiplier={1.2}>
              Tirez le billet jusque dans la fente
            </Text>
          </Animated.View>
          <Animated.View style={bouton} pointerEvents={composte ? 'auto' : 'none'}>
            <Pressable style={styles.bouton} onPress={() => scheduleOnUI(continuer)} accessibilityRole="button" accessibilityLabel="Suivre mon train" accessibilityElementsHidden={!composte} importantForAccessibility={composte ? 'auto' : 'no-hide-descendants'}>
              <Text style={[textes.bouton, styles.nuit]} maxFontSizeMultiplier={1.2}>
                Suivre mon train
              </Text>
            </Pressable>
          </Animated.View>
        </View>
        <Text style={[textes.petit, styles.mention]} pointerEvents="none" maxFontSizeMultiplier={1.15}>
          Paiement simulé : démonstration, aucune carte demandée
        </Text>
      </Animated.View>

      <Animated.View style={[styles.imprimante, { height: imprimante }, cadre]} pointerEvents="box-none">
        <View style={[styles.tete, { top: marges.top + 6 }]} pointerEvents="box-none">
          <Pressable onPress={revenir} accessibilityRole="button" accessibilityLabel={composte ? 'Revenir à la carte' : 'Revenir à la cabine'} style={styles.rond}>
            <View style={styles.chevron} />
          </Pressable>
          <Text style={[textes.sousTitre, styles.creme]} maxFontSizeMultiplier={1.2} accessibilityRole="header">
            {composte ? 'Votre billet est validé' : 'Votre billet'}
          </Text>
        </View>
        <View style={styles.levre} />
      </Animated.View>
    </Animated.View>
  );
}

interface FlechesProps {
  fente: number;
  vide: number;
  entree: ProprietesDeScene['entree'];
  approche: ProprietesDeScene['entree'];
  apres: ProprietesDeScene['entree'];
  morsure: ProprietesDeScene['entree'];
  horloge: ProprietesDeScene['entree'];
}

/** Deux chevrons descendent vers la fente tant que le billet n'y est pas. */
function Fleches({ fente, vide, ...valeurs }: FlechesProps) {
  return (
    <View style={[styles.fleches, { top: fente - vide + 2 }]} pointerEvents="none">
      <Fleche rang={0} {...valeurs} />
      <Fleche rang={1} {...valeurs} />
    </View>
  );
}

function Fleche({ rang, entree, approche, apres, morsure, horloge }: Omit<FlechesProps, 'fente' | 'vide'> & { rang: number }) {
  const style = useAnimatedStyle(() => {
    const t = (horloge.get() * 0.9 + rang * 0.5) % 1;
    const present = partie(entree.get(), 0.92, 1) * (1 - borner(approche.get() * 4)) * (1 - apres.get()) * (1 - morsure.get());
    return { opacity: present * Math.sin(Math.PI * t), transform: [{ translateY: melanger(-6, 20, t) }, { rotate: '45deg' }] };
  });
  return <Animated.View style={[styles.fleche, style]} />;
}

const styles = StyleSheet.create({
  plein: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  passe: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
  visible: { overflow: 'visible' },
  imprimante: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: couleurs.nuit, borderBottomWidth: 0 },
  tete: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  levre: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 5, backgroundColor: couleurs.or },
  rond: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: voile(couleurs.acier, 0.5) },
  chevron: { width: 12, height: 12, marginLeft: 5, borderLeftWidth: 2.4, borderBottomWidth: 2.4, borderColor: couleurs.creme, transform: [{ rotate: '45deg' }] },
  fleches: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  fleche: { position: 'absolute', width: 20, height: 20, borderRightWidth: 4, borderBottomWidth: 4, borderColor: couleurs.or },
  range: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  comptoir: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 16, paddingHorizontal: 20, justifyContent: 'space-between', backgroundColor: couleurs.nuit, borderTopWidth: 2, borderTopColor: voile(couleurs.acier, 0.35) },
  place: { minHeight: 56, justifyContent: 'center' },
  consigne: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bouton: { minHeight: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.or },
  mention: { color: couleurs.acier, textAlign: 'center' },
  centre: { textAlign: 'center' },
  creme: { color: couleurs.creme },
  nuit: { color: couleurs.nuit },
});
