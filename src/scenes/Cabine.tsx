import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { vibrer } from '@/composants/vibrer';
import { partie, sortieDouce } from '@/dessin/calculs';
import { zoneDeLaVoiture } from '@/dessin/gare/miseEnPage';
import { disposer, objetSous, vueDeRepos, vueSur } from '@/dessin/objets/lieux';
import { DUREES } from '@/dessin/objets/temps';
import { enChamp, useCamera, vueLaissee } from '@/dessin/voiture/camera';
import { hautDeVoiture } from '@/dessin/voiture/geometrie';
import { useLiteries } from '@/dessin/voiture/literies';
import type { Confort } from '@/domaine/destinations';
import type { Option } from '@/domaine/tarifs';
import { planDeVoiture } from '@/domaine/voitures';
import { prixDe, useParcours } from '@/etat/parcours';
import { couleurs, voile } from '@/theme/couleurs';
import { corps, textes } from '@/theme/textes';

import { Compteur, useMontant } from './cabine/Compteur';
import { PANNEAU_CABINE, zoneDeLaCabine } from './cabine/miseEnPage';
import { Options } from './cabine/Options';
import { Toile } from './cabine/Toile';
import { useDepart } from './cabine/useDepart';
import { animer, sursauter, useObjets } from './cabine/useObjets';
import { useMontage } from './commun/useMontage';
import type { Passage, ProprietesDeScene } from './contrat';
import { useSortie } from './voiture/useSortie';

export const PASSAGE: Passage = { aller: 1.5, retour: 0.95 };

/**
 * Instants où se montent les options, où leur panneau entre, puis où se monte la voiture : créer des vues fige un moment celles qui
 * bougent, la voiture attend donc que le panneau soit en place. D'ici là, la toile de la scène qu'on quitte la montre toujours,
 * et sa caméra glisse vers le cadrage de celle-ci.
 */
const MONTAGE = [0, 40, 780] as const;
/** Sans scène d'où partir (adresse directe, retour du compostage), rien ne bouge encore : tout se monte aussitôt. */
const MONTAGE_DIRECT = [0, 40, 60] as const;
/** L'instant où la voiture est peinte et posée, dans un cas et dans l'autre. */
const PEINTE = 1150;
const PEINTE_DIRECT = 420;
/** Le trajet jusqu'au râtelier, le mouvement vers un objet proche, et le temps passé à le regarder avant de reculer. */
const VOYAGE = 850;
const APPROCHE = 480;
const COURBE = { easing: Easing.inOut(Easing.cubic), reduceMotion: ReduceMotion.Never } as const;

const RANGEMENT: Record<Confort, string> = { siege: 'Rangé sous le siège', couchette: 'Rangé sous la couchette', cabine: 'Rangé sous le lit' };
const DITS: Record<Option, { oui: string; non: string }> = {
  'petit-dejeuner': { oui: 'Café et croissant au réveil', non: 'Sans petit-déjeuner' },
  'kit-nuit': { oui: 'Un masque et des bouchons', non: 'Sans kit nuit' },
  velo: { oui: 'Au bout de la voiture', non: 'Sans vélo' },
  animal: { oui: 'Son panier est près de vous', non: 'Sans animal' },
  'grand-bagage': { oui: '', non: 'Sans grand bagage' },
};

function nommer(confort: Confort, places: readonly number[]): string {
  const { compartiments } = planDeVoiture(confort);
  const numeros = confort === 'cabine' ? [...new Set(compartiments.filter((c) => c.places.some((p) => places.includes(p.numero))).map((c) => c.numero))] : [...places].sort((a, b) => a - b);
  const nom = { siege: 'Siège', couchette: 'Couchette', cabine: 'Cabine' }[confort];
  return numeros.length ? `${nom}${numeros.length > 1 ? 's' : ''} ${numeros.join(', ')}` : nom;
}

export function Cabine({ entree, sortie, active, largeur, hauteur, ville, reduit, continuer, revenir }: ProprietesDeScene) {
  const marges = useSafeAreaInsets();
  const nuit = useParcours((p) => p.nuit);
  const voyageurs = useParcours((p) => p.voyageurs);
  const confort = useParcours((p) => p.confort);
  const places = useParcours((p) => p.places);
  const options = useParcours((p) => p.options);
  const { basculerOption } = useParcours.getState();

  const zone = useMemo(() => zoneDeLaCabine(largeur, hauteur, { top: marges.top, bottom: marges.bottom }), [hauteur, largeur, marges.bottom, marges.top]);
  const zoneAvant = useMemo(() => zoneDeLaVoiture(largeur, hauteur, { top: marges.top, bottom: marges.bottom }), [hauteur, largeur, marges.bottom, marges.top]);
  const disposition = useMemo(() => disposer(confort, places), [confort, places]);
  const repos = useMemo(() => vueDeRepos(confort, disposition, zone), [confort, disposition, zone]);
  const camera = useCamera(zone, reduit, repos);
  const literies = useLiteries();
  const objets = useObjets();
  const [vueAvant] = useState(vueLaissee);
  const { vue } = camera;
  /** Le noir qui cache le saut de la caméra quand le système demande moins d'animations. */
  const noir = useSharedValue(0);

  const [dit, setDit] = useState<string | null>(null);
  const { total } = prixDe({ ville, nuit, voyageurs, confort, options });
  const montant = useMontant(total);
  const pouls = useSharedValue(0);

  const monte = useMontage(vueAvant ? MONTAGE : MONTAGE_DIRECT);
  useDepart(vueAvant, repos, zoneAvant, zone, reduit);
  /** L'entrée du panneau : elle attend qu'il soit rempli. */
  const montee = useSharedValue(0);
  useEffect(() => {
    if (monte >= 2) montee.set(withTiming(1, { duration: 460, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.Never }));
  }, [monte, montee]);

  /** Emmène la caméra vers l'objet d'une option, le temps qu'il arrive ou reparte, puis la ramène. Rend l'attente avant qu'elle y soit. */
  const regarder = (option: Option, present: boolean): number => {
    const auRatelier = option === 'velo';
    const mouvement = DUREES[option][present ? 'arrive' : 'part'];
    const [but, base] = [enChamp(vueSur(option, confort, disposition, zone)), enChamp(repos)];
    if (reduit) {
      if (!auRatelier) return 0;
      const saut = { duration: 0, reduceMotion: ReduceMotion.Never } as const;
      const fondu = { duration: 200, reduceMotion: ReduceMotion.Never } as const;
      vue.set(withSequence(ReduceMotion.Never, withDelay(200, withTiming(but, saut)), withDelay(mouvement + 700, withTiming(base, saut))));
      noir.set(withSequence(ReduceMotion.Never, withTiming(1, fondu), withTiming(0, fondu), withDelay(mouvement + 300, withTiming(1, fondu)), withTiming(0, fondu)));
      return 260;
    }
    // Un objet proche qui repart n'a pas besoin qu'on s'approche : on recule pour le voir sortir.
    if (!auRatelier && !present) {
      vue.set(withTiming(base, { ...COURBE, duration: APPROCHE }));
      return 0;
    }
    const aller = auRatelier ? VOYAGE : APPROCHE;
    vue.set(withSequence(ReduceMotion.Never, withTiming(but, { ...COURBE, duration: aller }), withDelay(mouvement + (auRatelier ? (present ? -250 : -600) : 150), withTiming(base, { ...COURBE, duration: auRatelier ? VOYAGE : 620 }))));
    return auRatelier ? VOYAGE - 330 : 90;
  };

  // Une option touchée avant que la voiture soit peinte attend qu'elle le soit : son objet entre alors sous les yeux, dès le début.
  const [peinteA] = useState(() => Date.now() + (vueAvant ? PEINTE : PEINTE_DIRECT));
  const enAttente = useRef(new Map<Option, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const attentes = enAttente.current;
    return () => attentes.forEach(clearTimeout);
  }, []);
  const jouer = (option: Option) => {
    const present = useParcours.getState().options.includes(option);
    animer(objets, option, present, regarder(option, present));
  };

  const basculer = (option: Option) => {
    basculerOption(option);
    const present = useParcours.getState().options.includes(option);
    clearTimeout(enAttente.current.get(option));
    const reste = peinteA - Date.now();
    if (reste > 0) enAttente.current.set(option, setTimeout(() => jouer(option), reste));
    else jouer(option);
    pouls.set(withSequence(ReduceMotion.Never, withTiming(1, { duration: 140 }), withTiming(0, { duration: 700, easing: Easing.out(Easing.cubic) })));
    setDit(present ? DITS[option].oui || RANGEMENT[confort] : DITS[option].non);
    vibrer(present ? 'net' : 'leger');
  };

  /** Toucher un objet dans la cabine le fait réagir : le chien bat de la queue, la valise ressort un peu. */
  const toucherLaCabine = (x: number, y: number) => {
    const option = objetSous(x, y - hautDeVoiture(confort), useParcours.getState().options, disposition);
    if (!option) return;
    scheduleOnUI(sursauter, objets[option]);
    vibrer('leger');
  };
  const centre = (zone.haut + zone.bas) / 2;
  const toucher = useTapGesture({
    enabled: active,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || entree.get() < 1 || e.y < zone.haut || e.y > zone.bas) return;
      const { x, y, champ } = vue.get();
      scheduleOnRN(toucherLaCabine, x + (e.x - largeur / 2) * champ, y + (e.y - centre) * champ);
    },
  });

  const { rangees, partir } = useSortie(sortie, continuer, 0.3);
  const panneau = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - Math.min(montee.get(), sortieDouce(partie(entree.get(), 0.02, 0.62))) + rangees.get()) * (PANNEAU_CABINE + marges.bottom + 20) }] }));
  const entete = useAnimatedStyle(() => ({ opacity: partie(entree.get(), 0.05, 0.35) * (1 - rangees.get()), transform: [{ translateY: -40 * rangees.get() }] }));
  const prix = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.16 * pouls.get() }] }));
  const voileNoir = useAnimatedStyle(() => ({ opacity: noir.get() }));

  return (
    <View style={styles.plein} pointerEvents={active ? 'auto' : 'none'} collapsable={false}>
      <GestureDetector gesture={toucher}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          {monte < 3 ? null : (
            <Toile
              ville={ville}
              nuit={nuit}
              confort={confort}
              places={places}
              zone={zone}
              zoneAvant={zoneAvant}
              vueAvant={vueAvant}
              entree={entree}
              sortie={sortie}
              rangees={rangees}
              hauteur={hauteur}
              reduit={reduit}
              camera={camera}
              literies={literies}
              disposition={disposition}
              objets={objets}
            />
          )}
        </View>
      </GestureDetector>
      {reduit ? <Animated.View style={[styles.noir, voileNoir]} pointerEvents="none" /> : null}

      <Animated.View style={[styles.entete, { top: marges.top + 4 }, entete]} pointerEvents="box-none">
        <Pressable onPress={revenir} accessibilityRole="button" accessibilityLabel="Revenir au choix des places" style={styles.rond}>
          <View style={styles.chevron} />
        </Pressable>
        <View style={styles.resume}>
          <View style={styles.mots} accessible accessibilityLiveRegion="polite">
            <Text style={[corps('texteFort', largeur < 360 ? 13 : 15), styles.creme]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {nommer(confort, places)}
            </Text>
            <Text style={[textes.petit, styles.pale]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {dit ?? `Voiture ${planDeVoiture(confort).voiture}`}
            </Text>
          </View>
          <Animated.View style={prix}>
            <Compteur montant={montant} total={total} famille="titre" haut={40} couleur={couleurs.or} />
          </Animated.View>
        </View>
      </Animated.View>

      <Animated.View style={[styles.panneau, { height: PANNEAU_CABINE + marges.bottom, paddingBottom: marges.bottom + 12 }, panneau]}>
        {monte < 1 ? <View style={styles.attente} /> : <Options largeur={largeur - 24} voyageurs={voyageurs} choisies={options} basculer={basculer} />}
        <Pressable
          style={styles.bouton}
          onPress={() => {
            vibrer('net');
            partir();
          }}
          accessibilityRole="button"
          accessibilityLabel={`Composter mon billet, ${total} euros`}
        >
          <Text style={[textes.bouton, styles.sombre, { lineHeight: 24 }]} maxFontSizeMultiplier={1}>
            {'Composter mon billet · '}
          </Text>
          <Compteur montant={montant} total={total} famille="texteFort" haut={24} couleur={couleurs.nuit} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  plein: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  noir: { ...StyleSheet.absoluteFill, backgroundColor: couleurs.nuit },
  entete: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rond: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#141B40', borderWidth: 1, borderColor: voile(couleurs.acier, 0.5) },
  chevron: { width: 12, height: 12, marginLeft: 5, borderLeftWidth: 2.4, borderBottomWidth: 2.4, borderColor: couleurs.creme, transform: [{ rotate: '45deg' }] },
  resume: { flex: 1, minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4, backgroundColor: '#141B40', borderWidth: 1, borderColor: voile(couleurs.acier, 0.4) },
  mots: { flex: 1 },
  panneau: { position: 'absolute', left: 0, right: 0, bottom: 0, justifyContent: 'space-between', paddingTop: 12, backgroundColor: '#111736', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTopWidth: 1, borderColor: voile(couleurs.acier, 0.35) },
  attente: { minHeight: 114 },
  bouton: { minHeight: 56, marginHorizontal: 20, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.or },
  creme: { color: couleurs.creme },
  pale: { color: couleurs.acier },
  sombre: { color: couleurs.nuit },
});
