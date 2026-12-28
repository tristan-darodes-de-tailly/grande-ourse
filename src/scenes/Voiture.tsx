import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { vibrer } from '@/composants/vibrer';
import { borner, partie, sortieDouce } from '@/dessin/calculs';
import { PANNEAU_VOITURE, trainAQuai, zoneDeLaVoiture } from '@/dessin/gare/miseEnPage';
import { TEMPS, moment } from '@/dessin/gare/temps';
import { laisserLaVue, useCamera } from '@/dessin/voiture/camera';
import { LARGE, LONG, PAS, cadrer, hautDeVoiture, lieuDe, placeSous, zoomEntier, type Cadre } from '@/dessin/voiture/geometrie';
import { useLiteries } from '@/dessin/voiture/literies';
import { majoration, nuitDepuisCle } from '@/domaine/calendrier';
import { DESTINATIONS, type Confort } from '@/domaine/destinations';
import { prixDuVoyage } from '@/domaine/tarifs';
import { libelleDePlace, peutChoisir, placesPrises, placesProposees, planDeVoiture } from '@/domaine/voitures';
import { useParcours } from '@/etat/parcours';
import { couleurs, voile } from '@/theme/couleurs';
import { textes } from '@/theme/textes';

import type { Passage, ProprietesDeScene } from './contrat';
import { Conforts } from './voiture/Conforts';
import { Libelle } from './voiture/Libelle';
import { Toile } from './voiture/Toile';
import { useSortie } from './voiture/useSortie';

/** L'aller porte toute la montée à bord : le jour qui tombe, le train qui entre, puis la vue qui passe au-dessus de lui. */
export const PASSAGE: Passage = { aller: TEMPS.total, retour: 1.9 };

/** Délai entre deux places quand l'application les choisit elle-même, en millisecondes. */
const CADENCE = 420;

export function Voiture({ entree, sortie, active, largeur, hauteur, ville, reduit, continuer, revenir }: ProprietesDeScene) {
  const marges = useSafeAreaInsets();
  const nuit = useParcours((p) => p.nuit);
  const voyageurs = useParcours((p) => p.voyageurs);
  const confort = useParcours((p) => p.confort);
  const places = useParcours((p) => p.places);
  const { basculerPlace, choisirConfort } = useParcours.getState();

  const zone = useMemo(() => zoneDeLaVoiture(largeur, hauteur, { top: marges.top, bottom: marges.bottom }), [hauteur, largeur, marges.bottom, marges.top]);
  const camera = useCamera(zone, reduit);
  const literies = useLiteries();
  // Le train s'est arrêté devant la voiture qui était choisie en arrivant ; en changer ensuite ne le fait pas repartir.
  const [voitureAQuai] = useState(confort);
  const arret = hautDeVoiture(voitureAQuai) + trainAQuai(largeur, hauteur, marges).arret;

  const refus = useSharedValue<Cadre>({ x: 0, y: 0, l: 0, h: 0 });
  const alerte = useSharedValue(0);
  const [refusee, setRefusee] = useState<number | null>(null);
  const [zoome, setZoome] = useState(places.length > 0);

  const prochaines = useRef<ReturnType<typeof setTimeout>[]>([]);
  const arreterDePlacer = useCallback(() => {
    prochaines.current.forEach(clearTimeout);
    prochaines.current = [];
  }, []);
  useEffect(() => arreterDePlacer, [arreterDePlacer]);

  const voirTout = useCallback(() => {
    camera.viser(cadrer(useParcours.getState().confort, [], zone));
    setZoome(false);
  }, [camera, zone]);

  /** Un toucher sur la voiture, dans le repère du train. */
  const toucherLeTrain = (x: number, y: number) => {
    arreterDePlacer();
    const etat = useParcours.getState();
    const haut = hautDeVoiture(etat.confort);
    const numero = placeSous(etat.confort, x, y - haut);
    if (numero === null) {
      if (zoome) voirTout();
      return;
    }
    const prises = placesPrises(etat.ville, etat.nuit, etat.confort);
    if (!peutChoisir(etat.confort, prises, etat.places, numero, etat.voyageurs)) {
      const cadre = lieuDe(etat.confort, numero)?.cadre;
      if (!cadre) return;
      refus.set({ ...cadre, y: cadre.y + haut });
      alerte.set(withSequence(ReduceMotion.Never, withTiming(1, { duration: 40, reduceMotion: ReduceMotion.Never }), withTiming(0.15, { duration: 160, reduceMotion: ReduceMotion.Never }), withTiming(1, { duration: 160, reduceMotion: ReduceMotion.Never }), withTiming(0, { duration: 900, reduceMotion: ReduceMotion.Never })));
      setRefusee(numero);
      vibrer('net');
      return;
    }
    setRefusee(null);
    basculerPlace(numero);
    setZoome(useParcours.getState().places.length > 0);
    vibrer('leger');
  };

  /** Place ceux qui restent, l'un après l'autre : la caméra les suit. */
  const placer = () => {
    arreterDePlacer();
    setRefusee(null);
    const etat = useParcours.getState();
    const prises = placesPrises(etat.ville, etat.nuit, etat.confort);
    const manque = etat.voyageurs - etat.places.length;
    const [premiere] = etat.places;
    const suite =
      premiere === undefined
        ? placesProposees(etat.confort, prises, manque)
        : planDeVoiture(etat.confort)
            .compartiments.flatMap((c) => c.places.map((p) => p.numero))
            .filter((n) => !prises.includes(n) && !etat.places.includes(n))
            .sort((a, b) => Math.abs(a - premiere) - Math.abs(b - premiere))
            .slice(0, manque);
    suite.forEach((numero, i) => {
      const poser = () => {
        if (useParcours.getState().places.includes(numero)) return;
        basculerPlace(numero);
        setZoome(true);
        vibrer('leger');
      };
      if (i === 0) poser();
      else prochaines.current.push(setTimeout(poser, i * CADENCE));
    });
  };

  const changerDeConfort = (c: Confort) => {
    if (c === confort) return;
    arreterDePlacer();
    setRefusee(null);
    setZoome(false);
    vibrer('leger');
    choisirConfort(c);
  };

  const { vue, voiture } = camera;
  const centre = (zone.haut + zone.bas) / 2;
  const entier = 1 / zoomEntier(zone);
  const origine = useSharedValue({ x: 0, y: 0 });
  /** Garde la voiture sous la caméra pendant qu'on la fait glisser. */
  const bornes = (champ: number) => {
    'worklet';
    const [demiL, demiH] = [(largeur / 2) * champ - 14, ((zone.bas - zone.haut) / 2) * champ - 14];
    const haut = Math.round(voiture.get()) * PAS;
    const [x1, x2] = demiL > LARGE / 2 ? [LARGE / 2, LARGE / 2] : [demiL, LARGE - demiL];
    const [y1, y2] = demiH > LONG / 2 ? [LONG / 2, LONG / 2] : [demiH, LONG - demiH];
    return { x1, x2, y1: haut + y1, y2: haut + y2 };
  };
  const glisser = usePanGesture({
    enabled: active,
    minDistance: 8,
    onActivate: () => {
      'worklet';
      origine.set({ x: vue.get().x, y: vue.get().y });
    },
    onUpdate: (e) => {
      'worklet';
      const { champ } = vue.get();
      const b = bornes(champ);
      const souple = (v: number, a: number, z: number) => (v < a ? a + (v - a) * 0.25 : v > z ? z + (v - z) * 0.25 : v);
      vue.set({ champ, x: souple(origine.get().x - e.translationX * champ, b.x1, b.x2), y: souple(origine.get().y - e.translationY * champ, b.y1, b.y2) });
    },
    onDeactivate: (e) => {
      'worklet';
      const { x, y, champ } = vue.get();
      const b = bornes(champ);
      const but = { champ, x: borner(x - e.velocityX * champ * 0.14, b.x1, b.x2), y: borner(y - e.velocityY * champ * 0.14, b.y1, b.y2) };
      vue.set(withTiming(but, { duration: 380, reduceMotion: ReduceMotion.Never }));
    },
  });
  const toucher = useTapGesture({
    enabled: active,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || e.y < zone.haut - 4 || e.y > zone.bas) return;
      const { x, y, champ } = vue.get();
      scheduleOnRN(toucherLeTrain, x + (e.x - largeur / 2) * champ, y + (e.y - centre) * champ);
    },
  });
  const gestes = useCompetingGestures(glisser, toucher);

  const arrive = (e: number) => {
    'worklet';
    return reduit ? e : sortieDouce(moment(e, 'panneau'));
  };
  const { rangees, partir } = useSortie(sortie, continuer, 0.36);
  const panneau = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - arrive(entree.get()) + rangees.get()) * (PANNEAU_VOITURE + marges.bottom + 20) }] }));
  const entete = useAnimatedStyle(() => ({ opacity: arrive(entree.get()) * (1 - rangees.get()), transform: [{ translateY: -30 * (1 - arrive(entree.get())) }] }));
  // Le retour est là dès le départ du quai : la montée à bord dure près de cinq secondes, et l'iPhone n'a pas de bouton système.
  const retour = useAnimatedStyle(() => ({ opacity: partie(entree.get(), 0.02, 0.1) * (1 - rangees.get()) }));
  const loupe = useAnimatedStyle(() => {
    const t = borner((entier / vue.get().champ - 1.05) * 4);
    return { opacity: t * arrive(entree.get()) * (1 - rangees.get()), transform: [{ scale: 0.6 + 0.4 * t }] };
  });

  const date = nuitDepuisCle(nuit);
  const prixDu = (c: Confort) => prixDuVoyage({ base: DESTINATIONS[ville].prix[c], voyageurs: 1, majoration: date ? majoration(date) : 1, options: [] }).parVoyageur;
  const reste = voyageurs - places.length;
  const derniere = places.at(-1);
  const texte =
    refusee !== null
      ? confort === 'siege'
        ? `Siège ${refusee} · déjà réservé`
        : `${confort === 'cabine' ? `Cabine ${lieuDe(confort, refusee)?.compartiment ?? ''}` : `Couchette ${refusee}`} · déjà réservée`
      : derniere !== undefined
        ? libelleDePlace(confort, derniere)
        : `Voiture ${planDeVoiture(confort).voiture} · touchez une place`;
  const accord = (n: number) => `${n} place${n > 1 ? 's' : ''}`;
  const detail = refusee !== null ? 'Les places libres sont cerclées d’or' : places.length === 0 ? `${accord(voyageurs)} à choisir` : reste > 0 ? `Encore ${accord(reste)} à choisir` : voyageurs > 1 ? `${accord(voyageurs)} choisies` : 'Votre place est choisie';

  return (
    <View style={styles.plein} pointerEvents={active ? 'auto' : 'none'} collapsable={false}>
      <GestureDetector gesture={gestes}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          <Toile
            ville={ville}
            nuit={nuit}
            largeur={largeur}
            hauteur={hauteur}
            marges={marges}
            zone={zone}
            arret={arret}
            reduit={reduit}
            entree={entree}
            camera={camera}
            literies={literies}
            refus={refus}
            alerte={alerte}
          />
        </View>
      </GestureDetector>

      <Animated.View style={[styles.retour, { top: marges.top + 6 }, retour]}>
        <Pressable onPress={revenir} accessibilityRole="button" accessibilityLabel="Revenir au quai" style={styles.rond}>
          <View style={styles.chevron} />
        </Pressable>
      </Animated.View>
      <Animated.View style={[styles.entete, { top: marges.top + 4 }, entete]} pointerEvents="none">
        <Libelle texte={texte} detail={detail} largeur={largeur - 28 - 46 - 10 - (zoome ? 46 + 10 : 0)} />
      </Animated.View>

      <Animated.View style={[styles.loupe, { top: marges.top + 6 }, loupe]} pointerEvents={zoome ? 'auto' : 'none'}>
        <Pressable onPress={voirTout} accessibilityRole="button" accessibilityLabel="Voir toute la voiture" style={styles.rond}>
          <View style={styles.wagon}>
            <View style={styles.cloison} />
            <View style={styles.cloison} />
          </View>
        </Pressable>
      </Animated.View>

      <Animated.View style={[styles.panneau, { height: PANNEAU_VOITURE + marges.bottom, paddingBottom: marges.bottom + 14 }, panneau]}>
        <Conforts choisi={confort} prix={{ siege: prixDu('siege'), couchette: prixDu('couchette'), cabine: prixDu('cabine') }} largeur={largeur - 32} voiture={voiture} choisir={changerDeConfort} />
        {reste > 0 ? (
          <Pressable style={[styles.bouton, styles.creux]} onPress={placer} accessibilityRole="button">
            <Text style={[textes.bouton, styles.dore]} maxFontSizeMultiplier={1.2}>
              {places.length > 0 ? `Placer ${reste > 1 ? 'les autres' : 'le dernier voyageur'}` : voyageurs > 1 ? `Placer les ${voyageurs} voyageurs ensemble` : 'Me proposer une place'}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            style={styles.bouton}
            onPress={() => {
              arreterDePlacer();
              vibrer('net');
              laisserLaVue(camera);
              partir();
            }}
            accessibilityRole="button"
          >
            <Text style={[textes.bouton, styles.sombre]} maxFontSizeMultiplier={1.2}>
              Préparer ma nuit
            </Text>
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  plein: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  retour: { position: 'absolute', left: 14 },
  entete: { position: 'absolute', left: 14 + 46 + 10, right: 14 },
  rond: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#141B40', borderWidth: 1, borderColor: voile(couleurs.acier, 0.5) },
  chevron: { width: 12, height: 12, marginLeft: 5, borderLeftWidth: 2.4, borderBottomWidth: 2.4, borderColor: couleurs.creme, transform: [{ rotate: '45deg' }] },
  loupe: { position: 'absolute', right: 14 },
  /** Une voiture vue de dessus, en petit : le bouton qui la montre en entier ne cache aucune place. */
  wagon: { width: 15, height: 27, borderRadius: 4, borderWidth: 2, borderColor: couleurs.creme, justifyContent: 'space-evenly' },
  cloison: { height: 2, backgroundColor: couleurs.creme },
  panneau: { position: 'absolute', left: 0, right: 0, bottom: 0, justifyContent: 'space-between', paddingTop: 14, backgroundColor: '#111736', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTopWidth: 1, borderColor: voile(couleurs.acier, 0.35) },
  bouton: { minHeight: 56, marginHorizontal: 20, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.or },
  creux: { backgroundColor: voile(couleurs.or, 0.12), borderWidth: 2, borderColor: couleurs.or },
  sombre: { color: couleurs.nuit },
  dore: { color: couleurs.or },
});
