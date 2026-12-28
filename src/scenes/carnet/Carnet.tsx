import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { vibrer } from '@/composants/vibrer';
import { partie, rebond, sortieDouce } from '@/dessin/calculs';
import { nuitDepuisCle, libelleLong } from '@/domaine/calendrier';
import { DESTINATIONS } from '@/domaine/destinations';
import { aujourdhui } from '@/etat/aujourdhui';
import { useBillets } from '@/etat/billets';
import { couleurs, voile } from '@/theme/couleurs';
import { corps, textes } from '@/theme/textes';

import { CONSTELLATION } from '../carte/constellation';
import { DUREE, fermer, mener, useAnnexe, versCarnet } from '../commun/annexes';
import { APropos } from './APropos';
import { ALLUMAGE } from './Astres';
import { Ciel, pointsDuCiel } from './Ciel';
import { etoileGagnee, hautDuSceau, placerLesEtoiles, SCEAU } from './placement';

const SANS_REDUCTION = { reduceMotion: ReduceMotion.Never } as const;
const { Never } = ReduceMotion;
const OUVERTURE = 1500;
const DUREE_ALLUMAGE = 4200;
const RETOUR_DU_COMPTE = 0.9;
const TOTAL = CONSTELLATION.length;

/** Ce que dit le bas du ciel : le compte des nuits, ou l'étoile qu'on vient de toucher. */
type Message = { titre: string; texte: string };

function compte(nuits: number): Message {
  const reste = TOTAL - nuits;
  if (reste === 0) return { titre: 'Constellation complète', texte: 'Sept nuits, sept étoiles : la prochaine est offerte.' };
  return { titre: `${nuits} nuit${nuits > 1 ? 's' : ''} sur ${TOTAL}`, texte: `Encore ${reste} étoile${reste > 1 ? 's' : ''} avant une nuit offerte.` };
}

export function Carnet({ largeur, hauteur, ville }: { largeur: number; hauteur: number; ville: unknown }) {
  const marges = useSafeAreaInsets();
  const reduit = useReducedMotion();
  const billets = useBillets((b) => b.billets);
  const { astres, nouvelle } = useMemo(() => {
    const places = placerLesEtoiles(billets, aujourdhui());
    return { astres: places, nouvelle: etoileGagnee(places, billets, ville)?.rang ?? -1 };
  }, [billets, ville]);
  const points = useMemo(() => pointsDuCiel(largeur, hauteur, CONSTELLATION.map((e) => e.x), CONSTELLATION.map((e) => e.y)), [hauteur, largeur]);

  const [message, setMessage] = useState<Message>(() => compte(astres.length - (nouvelle >= 0 ? 1 : 0)));
  const [allumee, setAllumee] = useState(nouvelle < 0);
  const ouverture = useSharedValue(0);
  const depart = useSharedValue(0);
  const gagne = useSharedValue(0);
  const propos = useSharedValue(0);
  const touchee = useSharedValue(-1);
  const pouls = useSharedValue(1);
  const parole = useSharedValue(0);
  const page = useSharedValue(0);
  const sceau = useSharedValue(0);
  const partant = useSharedValue(false);
  const complet = astres.length === TOTAL && allumee;

  const dire = useCallback(
    (m: Message) => {
      setMessage(m);
      parole.set(0);
      parole.set(withTiming(1, { duration: 420, easing: Easing.linear, ...SANS_REDUCTION }));
    },
    [parole],
  );
  const etoileAllumee = () => {
    vibrer('succes');
    setAllumee(true);
  };
  const annoncer = () => dire(compte(astres.length));

  // La carte a fini de se défaire : la page prend sa place, étoile pour étoile, et commence.
  useAnimatedReaction(
    () => versCarnet.get() >= 1,
    (la, avant) => {
      if (!la || avant === true || partant.get()) return;
      page.set(1);
      ouverture.set(withTiming(1, { duration: OUVERTURE, easing: Easing.linear, ...SANS_REDUCTION }));
      parole.set(withDelay(500, withTiming(1, { duration: 450, easing: Easing.linear, ...SANS_REDUCTION }), Never));
      if (nouvelle >= 0) gagne.set(withDelay(OUVERTURE - 100, withTiming(1, { duration: DUREE_ALLUMAGE, easing: Easing.linear, ...SANS_REDUCTION }), Never));
    },
  );
  useAnimatedReaction(
    () => gagne.get() >= ALLUMAGE.impact,
    (oui, avant) => {
      if (oui && avant === false) scheduleOnRN(etoileAllumee);
    },
  );
  // Le compte s'efface pendant que la caméra est près de l'étoile ; il revient, à jour, quand elle a reculé.
  useAnimatedReaction(
    () => gagne.get() >= RETOUR_DU_COMPTE,
    (oui, avant) => {
      if (!oui || avant !== false) return;
      parole.set(0);
      scheduleOnRN(annoncer);
    },
  );
  useEffect(() => {
    if (complet) sceau.set(withDelay(nouvelle >= 0 ? 2700 : 1700, withTiming(1, { duration: 420, easing: Easing.in(Easing.quad), ...SANS_REDUCTION }), Never));
  }, [complet, nouvelle, sceau]);

  const quitter = () => {
    'worklet';
    if (partant.get()) return;
    partant.set(true);
    propos.set(withTiming(0, { duration: 260, ...SANS_REDUCTION }));
    if (page.get() === 0) {
      mener(versCarnet, 0, DUREE.retourDuCarnet * versCarnet.get());
      scheduleOnRN(fermer);
      return;
    }
    // Quitté en plein allumage, le ciel reprend sa place avant de rendre la carte.
    if (gagne.get() < 1) gagne.set(withTiming(0, { duration: 300, ...SANS_REDUCTION }));
    depart.set(
      withTiming(1, { duration: 380, easing: Easing.linear, ...SANS_REDUCTION }, (fini) => {
        if (!fini) return;
        page.set(0);
        mener(versCarnet, 0, DUREE.retourDuCarnet);
        scheduleOnRN(fermer);
      }),
    );
  };
  const revenir = useCallback(() => scheduleOnUI(quitter), []); // eslint-disable-line react-hooks/exhaustive-deps -- `quitter` ne lit que des valeurs partagées
  useAnnexe(versCarnet, DUREE.carnet, revenir);

  const raconter = (rang: number) => {
    vibrer('leger');
    const astre = astres.find((a) => a.rang === rang);
    if (rang < 0) dire(compte(astres.length));
    else if (astre) {
      const nuit = nuitDepuisCle(astre.nuit);
      dire({ titre: DESTINATIONS[astre.ville].nom, texte: `Nuit du ${nuit ? `${libelleLong(nuit)} ${nuit.annee}` : astre.nuit}` });
    } else dire({ titre: 'Encore éteinte', texte: 'Réservez une nuit : elle s’allumera ici.' });
  };
  const ouvrirAPropos = (oui: boolean) => {
    'worklet';
    propos.set(oui ? withSpring(1, { mass: 1, stiffness: 150, damping: 18, ...SANS_REDUCTION }) : withTiming(0, { duration: 320, easing: Easing.inOut(Easing.quad), ...SANS_REDUCTION }));
  };
  const toucher = useTapGesture({
    maxDuration: 600,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || partant.get()) return;
      if (propos.get() > 0.5) {
        ouvrirAPropos(false);
        return;
      }
      // Pendant l'allumage, la caméra bouge : on laisse le voyageur regarder.
      if (ouverture.get() < 1 || (gagne.get() > 0 && gagne.get() < 1) || (nouvelle >= 0 && gagne.get() === 0)) return;
      let vise = -1;
      let plusPres = 44;
      for (let i = 0; i < points.length; i += 1) {
        const loin = Math.hypot((points[i]?.x ?? 0) - e.x, (points[i]?.y ?? 0) - e.y);
        if (loin < plusPres) {
          plusPres = loin;
          vise = i;
        }
      }
      if (vise < 0 && touchee.get() < 0) return;
      touchee.set(vise);
      pouls.set(0);
      pouls.set(withTiming(1, { duration: 620, easing: Easing.out(Easing.quad), ...SANS_REDUCTION }));
      scheduleOnRN(raconter, vise);
    },
  });

  // En mouvement réduit, la carte reste immobile : la page arrive en fondu.
  const visible = useAnimatedStyle(() => ({ opacity: reduit && !partant.get() ? versCarnet.get() : page.get() }));
  const present = useDerivedValue(() => (1 - partie(depart.get(), 0, 0.7)) * (reduit ? 1 : 1 - partie(gagne.get(), 0, 0.12) * (gagne.get() >= RETOUR_DU_COMPTE ? 0 : 1)));
  const tete = useAnimatedStyle(() => {
    const t = sortieDouce(partie(ouverture.get(), 0.05, 0.35)) * (1 - partie(depart.get(), 0, 0.7));
    return { opacity: t, transform: [{ translateY: -40 * (1 - t) }] };
  });
  const paroles = useAnimatedStyle(() => {
    const t = parole.get();
    return { opacity: Math.min(1, t * 2) * present.get() * (1 - partie(propos.get(), 0, 0.4)), transform: [{ translateY: 34 * (1 - rebond(t, 1.8)) }] };
  });
  const pied = useAnimatedStyle(() => ({ transform: [{ translateY: 130 * (1 - rebond(partie(ouverture.get(), 0.45, 0.9), 1.2) * (1 - depart.get())) + 130 * propos.get() }] }));
  const cachet = useAnimatedStyle(() => {
    const s = sceau.get();
    return { opacity: Math.min(1, s * 3) * (1 - depart.get()) * (1 - partie(propos.get(), 0, 0.4)), transform: [{ rotate: `${-12 - 40 * (1 - s)}deg` }, { scale: 3.4 - 2.4 * s }] };
  });

  return (
    <Animated.View style={[styles.plein, visible]}>
      <GestureDetector gesture={toucher}>
        <View style={styles.plein} collapsable={false}>
          <Ciel
            largeur={largeur}
            hauteur={hauteur}
            points={points}
            astres={astres}
            nouvelle={nouvelle}
            ouverture={ouverture}
            depart={depart}
            gagne={gagne}
            propos={propos}
            touchee={touchee}
            pouls={pouls}
            reduit={reduit}
          />
          <Animated.View style={[styles.paroles, { top: hauteur * 0.36 + largeur * 0.76 * 0.3 + 62 }, paroles]} accessibilityLiveRegion="polite">
            <Text style={[corps('titreFort', 30, 1.28), styles.creme, styles.serif, styles.centre]} maxFontSizeMultiplier={1.15}>
              {message.titre}
            </Text>
            <Text style={[textes.courant, styles.pale, styles.centre]} maxFontSizeMultiplier={1.2}>
              {message.texte}
            </Text>
          </Animated.View>
          {complet ? (
            <Animated.View style={[styles.cachet, { top: hautDuSceau(largeur, hauteur, marges.top) }, cachet]}>
              <View style={styles.anneau}>
                <Text style={[corps('titreFort', 30, 1.25), styles.encre, styles.serif]} maxFontSizeMultiplier={1}>1</Text>
                <Text style={[corps('texteFort', 11, 1.3), styles.encre, styles.centre]} maxFontSizeMultiplier={1}>{'nuit\nofferte'}</Text>
              </View>
            </Animated.View>
          ) : null}
        </View>
      </GestureDetector>

      <Animated.View style={[styles.pied, { bottom: marges.bottom + 16 }, pied]} pointerEvents="box-none">
        <Pressable style={styles.bouton} onPress={() => scheduleOnUI(ouvrirAPropos, true)} accessibilityRole="button">
          <Text style={[textes.bouton, styles.creme]} maxFontSizeMultiplier={1.2}>
            À propos
          </Text>
        </Pressable>
      </Animated.View>
      <Animated.View style={[styles.tete, { top: marges.top + 6 }, tete]} pointerEvents="box-none">
        <Pressable onPress={revenir} accessibilityRole="button" accessibilityLabel="Revenir à la carte" style={styles.rond}>
          <View style={styles.chevron} />
        </Pressable>
        <Text style={[textes.marque, styles.creme]} maxFontSizeMultiplier={1.2} accessibilityRole="header">
          Le carnet
        </Text>
      </Animated.View>
      <APropos bas={marges.bottom} propos={propos} fermer={() => scheduleOnUI(ouvrirAPropos, false)} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  plein: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  tete: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rond: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: voile(couleurs.nuit, 0.5), borderWidth: 1, borderColor: voile(couleurs.acier, 0.5) },
  chevron: { width: 12, height: 12, marginLeft: 5, borderLeftWidth: 2.4, borderBottomWidth: 2.4, borderColor: couleurs.creme, transform: [{ rotate: '45deg' }] },
  paroles: { position: 'absolute', left: 24, right: 24, alignItems: 'center', gap: 4 },
  pied: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bouton: { minHeight: 48, paddingHorizontal: 26, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: voile(couleurs.creme, 0.5), backgroundColor: voile(couleurs.nuit, 0.6) },
  cachet: { position: 'absolute', left: 22, width: SCEAU, height: SCEAU, borderRadius: SCEAU / 2, padding: 5, backgroundColor: couleurs.or },
  anneau: { flex: 1, borderRadius: 48, borderWidth: 1.5, borderColor: couleurs.encre, alignItems: 'center', justifyContent: 'center' },
  serif: { paddingHorizontal: 6 },
  centre: { textAlign: 'center' },
  creme: { color: couleurs.creme },
  pale: { color: voile(couleurs.creme, 0.78) },
  encre: { color: couleurs.encre },
});
