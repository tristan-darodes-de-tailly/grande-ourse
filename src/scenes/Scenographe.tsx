import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import {
  Easing,
  ReduceMotion,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { borner } from '@/dessin/calculs';
import { preparerVille } from '@/dessin/villes';
import { ETAPES, rang } from '@/domaine/etapes';
import { useParcours } from '@/etat/parcours';
import { couleurs } from '@/theme/couleurs';

import { DUREES, type ProprietesDeScene } from './contrat';
import { echelleDeLaVille } from './destination/miseEnPage';
import { ALLERS, RETOURS, SCENES } from './registre';

/**
 * Le chef de scène. Une seule valeur, `avance`, dit où l'on est dans le parcours : 0 sur la carte, 1 à la destination,
 * 2 à la nuit… et toutes les valeurs intermédiaires pendant les passages. Avant 0, l'ouverture. Revenir, c'est la faire reculer.
 */
export function Scenographe() {
  const [taille, setTaille] = useState({ largeur: 0, hauteur: 0 });
  const mesurer = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setTaille((avant) => (avant.largeur === width && avant.hauteur === height ? avant : { largeur: width, hauteur: height }));
  };
  return (
    <View style={styles.plein} onLayout={mesurer}>
      {taille.largeur > 0 ? <Plateau {...taille} /> : null}
    </View>
  );
}

function Plateau({ largeur, hauteur }: { largeur: number; hauteur: number }) {
  const etape = useParcours((p) => p.etape);
  const ville = useParcours((p) => p.ville);
  const ouvertureVue = useParcours((p) => p.ouvertureVue);
  const { finirOuverture, choisirVille, aller, revenir } = useParcours.getState();
  const reduit = useReducedMotion();
  const but = rang(etape);
  const avance = useSharedValue(ouvertureVue ? but : -1);
  const cible = useSharedValue(but);
  // Les scènes montées vont de celle qu'on quitte à celle où l'on arrive ; une fois arrivé, il n'en reste qu'une.
  const [quittee, setQuittee] = useState<number | null>(null);
  const [but0, setBut0] = useState(but);
  if (but !== but0) {
    setBut0(but);
    setQuittee(but0);
  }

  const arriver = (rangAtteint: number) => {
    if (rangAtteint !== rang(useParcours.getState().etape)) return;
    setQuittee(null);
    finirOuverture();
  };
  /**
   * Joue le passage dans le fil d'affichage. Un geste l'appelle sans attendre React : le mouvement part au toucher,
   * pendant que la scène d'arrivée se monte. L'effet ci-dessous le rappelle ensuite, sans rien relancer.
   */
  const jouer = (vers: number) => {
    'worklet';
    const ici = avance.get();
    if ((cible.get() === vers && ici >= 0) || ici === vers) return;
    cible.set(vers);
    // Plus d'une étape d'écart (retour à la carte après un billet) : on ne rejoue pas tout le parcours, on y est.
    if (ici >= 0 && Math.abs(vers - ici) > 1.5) {
      avance.set(vers);
      scheduleOnRN(arriver, vers);
      return;
    }
    // À l'aller, la durée est celle de la scène où l'on arrive ; au retour, celle de la scène qu'on quitte.
    const secondes = ici < 0 ? DUREES.ouverture : ici < vers ? (ALLERS[Math.ceil(vers)] ?? 1) : (RETOURS[Math.ceil(ici)] ?? 1);
    avance.set(
      withTiming(vers, { duration: 1000 * secondes * Math.min(1, Math.abs(vers - ici)), easing: Easing.linear, reduceMotion: ReduceMotion.Never }, (fini) => {
        if (fini) scheduleOnRN(arriver, vers);
      }),
    );
  };
  useEffect(() => {
    scheduleOnUI(jouer, but);
    // `jouer` ne lit que des valeurs partagées : seul un changement d'étape la concerne.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [but]);

  const reculer = () => {
    if (!revenir()) return false;
    scheduleOnUI(jouer, rang(useParcours.getState().etape));
    return true;
  };
  useEffect(() => {
    const abonnement = BackHandler.addEventListener('hardwareBackPress', reculer);
    return () => abonnement.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // La ville au centre de la carte se dessine d'avance, une fois la caméra posée : la plongée part sans attendre.
  const echelle = echelleDeLaVille(largeur, hauteur);
  useEffect(() => {
    const attente = setTimeout(() => preparerVille(ville, echelle, 130), 450);
    return () => clearTimeout(attente);
  }, [echelle, ville]);

  /** Le passage vers l'étape suivante, pour la scène de ce rang. */
  const versLaSuite = (r: number) => {
    const suivante = ETAPES[r + 1];
    return () => {
      'worklet';
      if (suivante === undefined) return;
      jouer(r + 1);
      scheduleOnRN(aller, suivante);
    };
  };
  const passerOuverture = () => {
    'worklet';
    avance.set(
      withTiming(0, { duration: 420, reduceMotion: ReduceMotion.Never }, (fini) => {
        if (fini) scheduleOnRN(arriver, 0);
      }),
    );
  };

  const commun = {
    largeur,
    hauteur,
    ville,
    reduit,
    choisirVille,
    passerOuverture,
    revenir: () => void reculer(),
  };

  return (
    <>
      {ETAPES.map((e, r) => {
        if (r !== but && r !== quittee) return null;
        const Scene = SCENES[e];
        return (
          <Place key={e} rang={r} avance={avance}>
            {(valeurs) => <Scene {...commun} {...valeurs} key={e === 'destination' ? ville : e} active={etape === e} continuer={versLaSuite(r)} />}
          </Place>
        );
      })}
    </>
  );
}

/** Traduit l'avance du parcours en entrée et sortie pour la scène de ce rang. */
function Place({ rang: r, avance, children }: { rang: number; avance: SharedValue<number>; children: (valeurs: Pick<ProprietesDeScene, 'entree' | 'sortie'>) => React.ReactNode }) {
  const entree = useDerivedValue(() => borner(avance.get() - r + 1));
  const sortie = useDerivedValue(() => borner(avance.get() - r));
  return children({ entree, sortie });
}

const styles = StyleSheet.create({
  plein: { flex: 1, backgroundColor: couleurs.nuit, overflow: 'hidden' },
});
