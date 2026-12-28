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
import { rang, type Etape } from '@/domaine/etapes';
import { useParcours } from '@/etat/parcours';
import { couleurs } from '@/theme/couleurs';

import { Carte } from './Carte';
import { DUREES, type ProprietesDeScene } from './contrat';
import { Destination } from './Destination';
import { echelleDeLaVille } from './destination/miseEnPage';

/**
 * Le chef de scène. Une seule valeur, `avance`, dit où l'on est dans le parcours : 0 sur la carte, 1 à la destination,
 * et toutes les valeurs intermédiaires pendant les passages. Avant 0, l'ouverture. Revenir, c'est la faire reculer.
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
  const { etape, ville, ouvertureVue, finirOuverture, choisirVille, aller, revenir } = useParcours();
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
   * Joue le passage dans le fil d'affichage. Un geste l'appelle sans attendre React : la caméra part au toucher,
   * pendant que la scène d'arrivée se monte. L'effet ci-dessous le rappelle ensuite, sans rien relancer.
   */
  const jouer = (vers: number) => {
    'worklet';
    const ici = avance.get();
    if ((cible.get() === vers && ici >= 0) || ici === vers) return;
    cible.set(vers);
    const secondes = ici < 0 ? DUREES.ouverture : ici < vers ? DUREES.plongee : DUREES.retour;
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
    const vers = rang(useParcours.getState().etape) - 1;
    if (vers < 0) return false;
    scheduleOnUI(jouer, vers);
    return revenir();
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

  const versDestination = () => {
    'worklet';
    jouer(rang('destination'));
    scheduleOnRN(aller, 'destination');
  };
  const passerOuverture = () => {
    'worklet';
    avance.set(
      withTiming(0, { duration: 420, reduceMotion: ReduceMotion.Never }, (fini) => {
        if (fini) scheduleOnRN(arriver, 0);
      }),
    );
  };

  const montee = (e: Etape) => rang(e) === but || rang(e) === quittee;
  const commun = {
    largeur,
    hauteur,
    ville,
    reduit,
    choisirVille,
    revenir: () => void reculer(),
  };

  return (
    <>
      {montee('carte') ? (
        <Place rang={rang('carte')} avance={avance}>
          {(valeurs) => (
            <Carte
              {...commun}
              {...valeurs}
              active={etape === 'carte'}
              continuer={versDestination}
              passerOuverture={passerOuverture}
            />
          )}
        </Place>
      ) : null}
      {montee('destination') ? (
        <Place rang={rang('destination')} avance={avance}>
          {(valeurs) => <Destination {...commun} {...valeurs} key={ville} active={etape === 'destination'} continuer={rester} />}
        </Place>
      ) : null}
    </>
  );
}

/** L'étape suivante n'a pas encore de scène. */
function rester() {
  'worklet';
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
