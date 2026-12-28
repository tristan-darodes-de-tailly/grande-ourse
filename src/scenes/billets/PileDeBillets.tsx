import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withDecay, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { Reflet } from '@/composants/billet/Reflet';
import { VersoDuBillet } from '@/composants/billet/VersoDuBillet';
import { vibrer } from '@/composants/vibrer';
import { borner, melanger, partie, rebond, sortieDouce } from '@/dessin/calculs';
import { preparerLePaysage } from '@/dessin/paysage';
import { estAVenir, type Billet } from '@/domaine/billets';
import { etoilesAllumees } from '@/domaine/carnet';
import { lireAdresse } from '@/domaine/etapes';
import { aujourdhui } from '@/etat/aujourdhui';
import { useBillets } from '@/etat/billets';
import { useParcours } from '@/etat/parcours';
import { couleurs, voile } from '@/theme/couleurs';
import { corps, textes } from '@/theme/textes';

import { DUREE, fermer, mener, useAnnexe, versBillets, versCarnet } from '../commun/annexes';
import { BilletDeLaPile, deFace, transformer, type Mouvements } from './BilletDeLaPile';
import { billetTouche, disposer } from './miseEnPage';
import { Poche } from './Poche';
import { COUVERT, TrainQuiPasse } from './TrainQuiPasse';

const SANS_REDUCTION = { reduceMotion: ReduceMotion.Never } as const;
const { Never } = ReduceMotion;
/**
 * Autant que d'étoiles au carnet ; au-delà, les billets les plus anciens restent au fond de la poche. Chaque billet a sa toile :
 * sur un écran à trois pixels par point, c'est 17 Mo, et un navigateur n'en garde que seize vivantes, les autres dessins compris.
 */
const MONTRES = 7;
/** Les billets se montent un par un : chacun jaillit de la poche à son tour, et le passage ne se fige pas. */
const POCHE = 40;
const PREMIER_BILLET = 340;
const CADENCE = 95;
const DUREE_DU_TRAIN = 2200;

export function PileDeBillets({ largeur, hauteur }: { largeur: number; hauteur: number }) {
  const marges = useSafeAreaInsets();
  const tous = useBillets((b) => b.billets);
  // Le dernier pris est devant.
  const billets = useMemo(() => [...tous].sort((a, b) => b.emisLe - a.emisLe).slice(0, MONTRES), [tous]);
  const nombre = billets.length;
  const d = useMemo(() => disposer(largeur, hauteur, marges.top, marges.bottom, nombre), [hauteur, largeur, marges.bottom, marges.top, nombre]);

  const choisi = useSharedValue(-1);
  const sorti = useSharedValue(0);
  const tour = useSharedValue(0);
  const penche = useSharedValue({ x: 0, y: 0 });
  const defil = useSharedValue(0);
  const ecart = useSharedValue(1);
  const rentree = useSharedValue(0);
  const poche = useSharedValue(0);
  const balayage = useSharedValue(0);
  /** 1 quand le doigt mène le reflet, 0 quand il passe tout seul. */
  const prise = useSharedValue(0);
  const commandes = useSharedValue(0);
  const train = useSharedValue(0);
  const origine = useSharedValue(0);
  const depart = useSharedValue(false);
  const mouvements = useMemo<Mouvements>(() => ({ choisi, sorti, tour, penche, defil, ecart, rentree, poche }), [choisi, defil, ecart, penche, poche, rentree, sorti, tour]);

  // Celui du dessus sort le premier ; les plus anciens montent ensuite derrière lui, et l'éventail s'ouvre.
  const [montes, setMontes] = useState(0);
  useEffect(() => {
    if (montes >= nombre) return;
    const attente = setTimeout(() => setMontes(montes + 1), montes === 0 ? PREMIER_BILLET : CADENCE);
    return () => clearTimeout(attente);
  }, [montes, nombre]);
  // Seul celui du dessus se montre entier d'emblée ; les autres, cachés derrière lui, finissent de s'imprimer, une fois la pile posée.
  const [entiers, setEntiers] = useState(1);
  useEffect(() => {
    if (montes < nombre || entiers >= nombre) return;
    const attente = setTimeout(() => setEntiers(entiers + 1), entiers === 1 ? 500 : 60);
    return () => clearTimeout(attente);
  }, [entiers, montes, nombre]);
  const [billet, setBillet] = useState<Billet | null>(null);
  /** Le verso et le train attendent hors de vue, montés d'avance : les créer au toucher figerait le geste. */
  const [reserve, setReserve] = useState(false);
  useEffect(() => {
    poche.set(withDelay(POCHE, withTiming(1, { duration: 460, easing: Easing.out(Easing.back(1.3)), ...SANS_REDUCTION }), Never));
    const attente = setTimeout(() => setReserve(true), PREMIER_BILLET + CADENCE * MONTRES + 300);
    return () => clearTimeout(attente);
  }, [poche]);

  const montrer = useCallback(
    (rang: number) => {
      setBillet(billets[rang] ?? null);
      setEntiers(nombre);
    },
    [billets, nombre],
  );

  const sortir = useCallback(
    (rang: number) => {
      'worklet';
      if (depart.get() || choisi.get() >= 0 || rang < 0) return;
      choisi.set(rang);
      tour.set(0);
      penche.set({ x: 0, y: 0 });
      sorti.set(withTiming(1, { duration: 620, easing: Easing.bezier(0.25, 0.6, 0.25, 1), ...SANS_REDUCTION }));
      tour.set(withDelay(760, withTiming(1, { duration: 640, easing: Easing.inOut(Easing.cubic), ...SANS_REDUCTION }), Never));
      commandes.set(withDelay(700, withTiming(1, { duration: 420, easing: Easing.linear, ...SANS_REDUCTION }), Never));
      balayage.set(0);
      balayage.set(withDelay(1250, withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad), ...SANS_REDUCTION }), Never));
      scheduleOnRN(montrer, rang);
      scheduleOnRN(vibrer, 'leger');
    },
    [balayage, choisi, commandes, depart, montrer, penche, sorti, tour],
  );

  const retourner = useCallback(
    (sens: number) => {
      'worklet';
      tour.set(withTiming(Math.round(tour.get()) + sens, { duration: 640, easing: Easing.inOut(Easing.cubic), ...SANS_REDUCTION }));
      balayage.set(0);
      balayage.set(withDelay(380, withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad), ...SANS_REDUCTION }), Never));
      scheduleOnRN(vibrer, 'leger');
    },
    [balayage, tour],
  );

  /** Pour un lecteur d'écran ou un clavier, qui active un billet sans le toucher. */
  const activer = useCallback(
    (rang: number) =>
      scheduleOnUI(() => {
        'worklet';
        if (choisi.get() !== rang) sortir(rang);
        else if (sorti.get() > 0.95 && !depart.get()) retourner(1);
      }),
    [choisi, depart, retourner, sorti, sortir],
  );

  /** Le billet se remet de face, replonge dans la pile, et la pile se referme sur lui. */
  const ranger = () => {
    'worklet';
    if (choisi.get() < 0 || depart.get()) return;
    const impair = Math.abs(Math.round(tour.get())) % 2 === 1;
    commandes.set(withTiming(0, { duration: 160, ...SANS_REDUCTION }));
    penche.set(withTiming({ x: 0, y: 0 }, { duration: 160, ...SANS_REDUCTION }));
    tour.set(withTiming(Math.round(tour.get()) + (impair ? 1 : 0), { duration: 420, easing: Easing.out(Easing.quad), ...SANS_REDUCTION }));
    sorti.set(
      withDelay(
        impair ? 170 : 0,
        withTiming(0, { duration: 560, easing: Easing.inOut(Easing.cubic), ...SANS_REDUCTION }, (fini) => {
          if (!fini) return;
          choisi.set(-1);
          // Les boutons n'ont plus de billet : invisibles, ils ne doivent plus rien recevoir.
          scheduleOnRN(setBillet, null);
          ecart.set(withSequence(Never, withTiming(0.8, { duration: 110, ...SANS_REDUCTION }), withSpring(1, { mass: 1, stiffness: 220, damping: 9, ...SANS_REDUCTION })));
          scheduleOnRN(vibrer, 'leger');
        }),
        Never,
      ),
    );
  };

  const glisser = usePanGesture({
    minDistance: 5,
    onActivate: () => {
      'worklet';
      origine.set(defil.get());
      defil.set(defil.get());
      if (choisi.get() >= 0) prise.set(withTiming(1, { duration: 180, ...SANS_REDUCTION }));
    },
    onUpdate: (e) => {
      'worklet';
      if (depart.get()) return;
      if (choisi.get() >= 0) {
        if (sorti.get() > 0.9) penche.set({ x: Math.tanh(e.translationX / 120), y: Math.tanh(e.translationY / 150) });
        return;
      }
      const voulu = origine.get() + e.translationY;
      const y = borner(voulu, 0, d.course);
      defil.set(y);
      // Au bout de la pile, elle s'étire ou se tasse sous le doigt.
      ecart.set(1 + 0.22 * Math.tanh((y - voulu) / 160));
    },
    onDeactivate: (e) => {
      'worklet';
      if (choisi.get() >= 0) {
        // Lâché, le reflet finit de traverser le billet et disparaît.
        balayage.set(1);
        prise.set(withDelay(260, withTiming(0, { duration: 700, easing: Easing.inOut(Easing.quad), ...SANS_REDUCTION }), Never));
        // Poussé franchement vers la poche, le billet s'y range.
        if (e.translationY > 170 && e.velocityY > 200) ranger();
        else penche.set(withSpring({ x: 0, y: 0 }, { mass: 1, stiffness: 130, damping: 8, ...SANS_REDUCTION }));
        return;
      }
      ecart.set(withSpring(1, { mass: 1, stiffness: 200, damping: 10, ...SANS_REDUCTION }));
      defil.set(withDecay({ velocity: e.velocityY, clamp: [0, d.course], ...SANS_REDUCTION }));
    },
  });
  const toucher = useTapGesture({
    maxDuration: 600,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || depart.get()) return;
      if (choisi.get() < 0) {
        sortir(billetTouche(e.x, e.y, nombre, defil.get(), d));
        return;
      }
      if (sorti.get() < 0.95) return;
      const dessus = e.x > d.x && e.x < d.x + d.largeurBillet && e.y > d.sortiY && e.y < d.sortiY + d.hauteurBillet;
      if (!dessus) {
        ranger();
        return;
      }
      // Il tourne du côté où on le touche.
      retourner(e.x < largeur / 2 ? -1 : 1);
    },
  });
  const gestes = useCompetingGestures(glisser, toucher);

  /** Les billets rentrent, la poche redescend, la carte revient ; ou elle continue vers le carnet. */
  const quitter = (carnet: boolean) => {
    'worklet';
    if (depart.get()) return;
    depart.set(true);
    commandes.set(withTiming(0, { duration: 140, ...SANS_REDUCTION }));
    rentree.set(withTiming(1, { duration: 480, easing: Easing.linear, ...SANS_REDUCTION }));
    mener(versBillets, 0, DUREE.retourDesBillets);
    if (carnet) mener(versCarnet, 1, DUREE.carnet);
    poche.set(
      withDelay(
        300,
        withTiming(0, { duration: 320, easing: Easing.in(Easing.quad), ...SANS_REDUCTION }, (fini) => {
          if (fini) scheduleOnRN(carnet ? auCarnet : fermer);
        }),
        Never,
      ),
    );
  };
  const revenir = useCallback(() => scheduleOnUI(quitter, false), []); // eslint-disable-line react-hooks/exhaustive-deps -- `quitter` ne lit que des valeurs partagées
  useAnnexe(versBillets, DUREE.billets, revenir);

  /** Le voyage se monte pendant que le train couvre l'écran. Le billet est déjà émis : en revenir ramène à la carte, pas au composteur. */
  const embarquer = () => {
    if (!billet) return;
    const p = useParcours.getState();
    p.commencer(lireAdresse({ etape: 'voyage', ville: billet.ville, nuit: billet.nuit }));
    p.emettre(billet.numero);
  };
  const partir = () => {
    if (billet) router.dismissTo({ pathname: '/', params: { etape: 'voyage', ville: billet.ville, nuit: billet.nuit } });
  };
  // Un bouton qui n'est pas encore là, ou qui s'en va, ne répond pas.
  const rangerAuBouton = () => {
    'worklet';
    if (commandes.get() > 0.5) ranger();
  };
  const suivre = () => {
    'worklet';
    if (depart.get() || commandes.get() < 0.5) return;
    depart.set(true);
    train.set(
      withTiming(1, { duration: DUREE_DU_TRAIN, easing: Easing.linear, ...SANS_REDUCTION }, (fini) => {
        if (fini) scheduleOnRN(partir);
      }),
    );
  };
  const couvert = useDerivedValue(() => train.get() > COUVERT.debut);
  useAnimatedReaction(
    () => couvert.get(),
    (oui, avant) => {
      if (oui && avant === false) scheduleOnRN(embarquer);
    },
  );

  // Derrière le train, la page s'efface : quand il est passé, on est à bord.
  const page = useAnimatedStyle(() => ({ opacity: train.get() > (COUVERT.debut + COUVERT.fin) / 2 ? 0 : 1 }));
  const fond = useAnimatedStyle(() => ({ opacity: 0.94 * partie(versBillets.get(), 0.1, 1) }));
  const tete = useAnimatedStyle(() => {
    const t = sortieDouce(partie(poche.get(), 0.3, 1)) * (1 - rentree.get());
    return { opacity: t, transform: [{ translateY: -40 * (1 - t) }] };
  });
  const devant = useAnimatedStyle(() => ({
    transform: [{ translateY: d.poche - 14 + (1 - poche.get()) * (hauteur - d.poche + 40) + (d.pocheBasse - d.poche) * sortieDouce(sorti.get()) * (1 - rentree.get()) }],
  }));
  const dessus = useAnimatedStyle(() => {
    const rang = choisi.get();
    return { opacity: rang >= 0 && sorti.get() > 0.96 ? 1 : 0, transform: transformer(Math.max(0, rang), 1, mouvements, d) };
  });
  const verso = useAnimatedStyle(() => ({ opacity: deFace(tour.get(), penche.get().x) ? 0 : 1 }));
  const lumiere = useDerivedValue(() => {
    const { x, y } = penche.get();
    const incline = 0.5 + 0.3 * (x + 0.7 * y);
    return melanger(balayage.get(), incline, prise.get());
  });
  const boutons = useAnimatedStyle(() => ({ opacity: borner(commandes.get() * 2), transform: [{ translateY: 70 * (1 - rebond(commandes.get(), 1.6)) }] }));

  const aVenir = billet !== null && estAVenir(billet, aujourdhui());
  const unTrainAttend = billets.some((b) => estAVenir(b, aujourdhui()));
  // Le paysage du voyage se dessine pendant qu'on regarde son billet : le train ne ralentira pas en passant.
  useEffect(() => {
    if (!aVenir) return;
    const attente = setTimeout(() => preparerLePaysage(90), 2400);
    return () => clearTimeout(attente);
  }, [aVenir]);
  const etoiles = etoilesAllumees(tous, aujourdhui()).length;

  return (
    <View style={styles.plein}>
      <Animated.View style={[styles.plein, page]}>
        <Animated.View style={[styles.plein, styles.nuit, fond]} />
        <GestureDetector gesture={gestes}>
          <View style={styles.plein} collapsable={false}>
            {Array.from({ length: nombre }, (_, i) => nombre - 1 - i).map((rang) => {
              const b = billets[rang];
              if (!b || rang >= montes) return null;
              return <BilletDeLaPile key={b.numero} billet={b} rang={rang} mouvements={mouvements} disposition={d} entier={rang < entiers} activer={activer} />;
            })}
            <Animated.View style={[styles.billet, dessus]} pointerEvents="none" accessibilityElementsHidden={billet === null} importantForAccessibility={billet === null ? 'no-hide-descendants' : 'auto'}>
              {reserve ? (
                <>
                  <Animated.View style={[styles.dos, verso]}>{billets[0] ? <VersoDuBillet billet={billet ?? billets[0]} largeur={d.largeurBillet} /> : null}</Animated.View>
                  <View style={StyleSheet.absoluteFill}>
                    <Reflet largeur={d.largeurBillet} lumiere={lumiere} />
                  </View>
                </>
              ) : null}
            </Animated.View>
          </View>
        </GestureDetector>

        {billet === null ? null : (
          <Animated.View style={[styles.boutons, { top: d.boutonsY, left: d.x, width: d.largeurBillet }, boutons]} pointerEvents="box-none">
            <Pressable style={[styles.bouton, styles.second]} onPress={() => scheduleOnUI(rangerAuBouton)} accessibilityRole="button" accessibilityLabel="Ranger le billet">
              <Text style={[corps('texteFort', 15), styles.creme]} maxFontSizeMultiplier={1.15}>
                Ranger
              </Text>
            </Pressable>
            {aVenir ? (
              <Pressable style={[styles.bouton, styles.premier]} onPress={() => scheduleOnUI(suivre)} accessibilityRole="button" accessibilityLabel="Suivre mon train">
                <Text style={[corps('texteFort', 15), styles.encre]} maxFontSizeMultiplier={1.15}>
                  Suivre mon train
                </Text>
              </Pressable>
            ) : null}
          </Animated.View>
        )}

        <Animated.View style={[styles.poche, { height: hauteur - d.poche + 60 }, devant]} pointerEvents="box-none">
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Poche largeur={largeur} hauteur={hauteur - d.poche + 60} />
          </View>
          <Pressable style={styles.etiquette} onPress={() => scheduleOnUI(quitter, true)} accessibilityRole="button" accessibilityLabel={`Ouvrir le carnet, ${etoiles} étoiles sur 7`}>
            <Text style={[textes.sousTitre, styles.encre]} maxFontSizeMultiplier={1.15}>
              Le carnet
            </Text>
            <Text style={[textes.petit, styles.pale]} maxFontSizeMultiplier={1.15}>
              {etoiles} étoile{etoiles > 1 ? 's' : ''} sur 7
            </Text>
          </Pressable>
        </Animated.View>

        <Animated.View style={[styles.tete, { top: marges.top + 6 }, tete]} pointerEvents="box-none">
          <Pressable onPress={revenir} accessibilityRole="button" accessibilityLabel="Revenir à la carte" style={styles.rond}>
            <View style={styles.chevron} />
          </Pressable>
          <Text style={[textes.marque, styles.creme]} maxFontSizeMultiplier={1.2} accessibilityRole="header">
            Mes billets
          </Text>
        </Animated.View>
      </Animated.View>
      {reserve && unTrainAttend ? (
        // Sur le web, une toile prend les touchers même quand on lui dit de les laisser : c'est la vue autour qui les laisse passer.
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <TrainQuiPasse largeur={largeur} hauteur={hauteur} passage={train} />
        </View>
      ) : null}
    </View>
  );
}

const auCarnet = () => router.replace('/carnet');

const styles = StyleSheet.create({
  plein: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  nuit: { backgroundColor: couleurs.nuit },
  billet: { position: 'absolute', left: 0, top: 0 },
  dos: { transform: [{ scaleX: -1 }] },
  poche: { position: 'absolute', left: 0, right: 0, top: 0 },
  etiquette: { position: 'absolute', left: 38, top: 62, minHeight: 60, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 10, backgroundColor: couleurs.creme, transform: [{ rotate: '-2deg' }] },
  tete: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rond: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: voile(couleurs.nuit, 0.5), borderWidth: 1, borderColor: voile(couleurs.acier, 0.5) },
  chevron: { width: 12, height: 12, marginLeft: 5, borderLeftWidth: 2.4, borderBottomWidth: 2.4, borderColor: couleurs.creme, transform: [{ rotate: '45deg' }] },
  boutons: { position: 'absolute', flexDirection: 'row', gap: 10 },
  bouton: { minHeight: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, flex: 1 },
  premier: { backgroundColor: couleurs.or, flex: 1.7 },
  second: { borderWidth: 1.5, borderColor: voile(couleurs.creme, 0.6) },
  creme: { color: couleurs.creme },
  encre: { color: couleurs.encre },
  pale: { color: couleurs.encrePale, paddingHorizontal: 4 },
});
