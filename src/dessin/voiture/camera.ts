import { useEffect, useMemo, useState } from 'react';
import { Easing, ReduceMotion, useDerivedValue, useSharedValue, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';

import type { Confort } from '@/domaine/destinations';
import { useParcours } from '@/etat/parcours';

import { RANGS, cadrer, type Vue, type Zone } from './geometrie';

/** Champ de la caméra : l'inverse du grossissement. Interpolé avec le centre, il donne un zoom droit vers un point fixe. */
export interface Champ {
  [cle: string]: number;
  x: number;
  y: number;
  champ: number;
}
export const enChamp = ({ x, y, zoom }: Vue): Champ => ({ x, y, champ: 1 / zoom });

export interface Camera {
  vue: SharedValue<Champ>;
  /** Rang de la voiture sous la caméra, fractionnaire pendant qu'elle passe de l'une à l'autre. */
  voiture: SharedValue<number>;
  /** 1 au milieu d'un changement de voiture : la caméra prend un peu de recul. */
  recul: SharedValue<number>;
  /** Va vers un cadrage, en une durée donnée (millisecondes). */
  viser: (vue: Vue, duree?: number) => void;
}

/** Durées des mouvements de caméra, en millisecondes. */
export const ZOOM = 620;
const PAR_VOITURE = 1000;
const courbe = { easing: Easing.inOut(Easing.cubic), reduceMotion: ReduceMotion.Never } as const;

/** Le cadrage de la scène qu'on quitte. On a pu y faire glisser la voiture : la suivante part de là, sans saut. */
let laissee: SharedValue<Champ> | null = null;
export const laisserLaVue = (camera: Camera) => {
  laissee = camera.vue;
};
/** Rend ce cadrage une seule fois : au montage suivant, il ne vaudrait plus rien. */
export function vueLaissee(): SharedValue<Champ> | null {
  const vue = laissee;
  laissee = null;
  return vue;
}

/**
 * La caméra au-dessus du train. Son cadrage se déduit du confort et des places de la réservation : une scène qui
 * se monte retrouve le même, et tout changement dans le magasin l'emmène au bon endroit. `premiereVue` remplace ce cadrage au montage.
 */
export function useCamera(zone: Zone, reduit: boolean, premiereVue?: Vue): Camera {
  const [depart] = useState(() => {
    const { confort, places } = useParcours.getState();
    return { vue: enChamp(premiereVue ?? cadrer(confort, places, zone)), voiture: RANGS[confort] };
  });
  const vue = useSharedValue<Champ>(depart.vue);
  const voiture = useSharedValue(depart.voiture);
  const recul = useSharedValue(0);
  const { largeur, haut, bas } = zone;


  useEffect(() => {
    const suivre = (confort: Confort, places: readonly number[], avant: Confort) => {
      const but = enChamp(cadrer(confort, places, { largeur, haut, bas }));
      const ecart = Math.abs(RANGS[confort] - RANGS[avant]);
      const duree = reduit ? 0 : ecart ? PAR_VOITURE + (ecart - 1) * 450 : ZOOM;
      vue.set(withTiming(but, { ...courbe, duration: duree }));
      if (!ecart) return;
      voiture.set(withTiming(RANGS[confort], { ...courbe, duration: duree }));
      if (!reduit) recul.set(withSequence(ReduceMotion.Never, withTiming(1, { ...courbe, duration: duree / 2 }), withTiming(0, { ...courbe, duration: duree / 2 })));
    };
    return useParcours.subscribe((s, avant) => {
      if (s.confort !== avant.confort || s.places !== avant.places) suivre(s.confort, s.places, avant.confort);
    });
  }, [bas, haut, largeur, recul, reduit, voiture, vue]);

  // Toujours le même objet : la toile qui le reçoit ne se redessine pas à chaque rendu de la scène.
  return useMemo(() => {
    const viser = (but: Vue, duree = ZOOM) => {
      vue.set(withTiming(enChamp(but), { ...courbe, duration: reduit ? 0 : duree }));
    };
    return { vue, voiture, recul, viser };
  }, [recul, reduit, voiture, vue]);
}

export type Transformation = ({ translateX: number } | { translateY: number } | { rotate: number } | { scale: number })[];

/** Passe du repère du train à l'écran, train debout. */
export function useRepere({ vue, recul }: Camera, zone: Zone): SharedValue<Transformation> {
  const { largeur, haut, bas } = zone;
  return useDerivedValue<Transformation>(() => {
    const { x, y, champ } = vue.get();
    return [{ translateX: largeur / 2 }, { translateY: (haut + bas) / 2 }, { scale: 1 / (champ * (1 + 0.28 * recul.get())) }, { translateX: -x }, { translateY: -y }];
  });
}
