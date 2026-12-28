import { router } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler } from 'react-native';
import { Easing, ReduceMotion, makeMutable, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

/**
 * Les deux pages annexes se posent sur la carte, qui reste montée dessous et joue elle-même le début du passage :
 * de 0 (on est sur la carte) à 1 (la page a pris toute la place).
 */
export const versBillets = makeMutable(0);
export const versCarnet = makeMutable(0);

/** Durées des passages, en millisecondes. */
export const DUREE = { billets: 480, carnet: 1200, retourDesBillets: 620, retourDuCarnet: 1350 } as const;

export function mener(passage: SharedValue<number>, but: 0 | 1, duree: number) {
  'worklet';
  passage.set(withTiming(but, { duration: duree, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
}

/** Entre dans la page si l'adresse l'a ouverte directement, et rend toujours la carte en état quand la page s'en va. */
export function useAnnexe(passage: SharedValue<number>, duree: number, revenir: () => void) {
  useEffect(() => {
    scheduleOnUI(() => {
      'worklet';
      if (passage.get() === 0) mener(passage, 1, duree);
    });
    return () =>
      scheduleOnUI(() => {
        'worklet';
        if (passage.get() === 1) mener(passage, 0, duree);
      });
  }, [duree, passage]);
  useEffect(() => {
    const abonnement = BackHandler.addEventListener('hardwareBackPress', () => {
      revenir();
      return true;
    });
    return () => abonnement.remove();
  }, [revenir]);
}

export const ouvrirLesBillets = () => router.push('/billets');
export const ouvrirLeCarnet = () => router.push('/carnet');

/** Referme la page : la carte est dessous, sauf si le navigateur a été ouvert ici sans elle. */
export function fermer() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
