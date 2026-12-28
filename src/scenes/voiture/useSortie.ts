import { Easing, ReduceMotion, useAnimatedReaction, useDerivedValue, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { doux, partie } from '@/dessin/calculs';

/**
 * La sortie des commandes d'une scène. Monter la scène suivante fige un moment les vues qui bougent : les commandes sortent
 * donc d'abord, dès le toucher, et le passage commence une fois qu'elles sont parties. `rangees` va de 0 (en place) à 1 (sorties) ;
 * au retour, elle suit `sortie`, sur sa partie [0, fin].
 */
export function useSortie(sortie: SharedValue<number>, continuer: () => void, fin: number) {
  const depart = useSharedValue(0);
  // Revenu avant la fin du passage : la scène n'a pas été remontée, ses commandes reviennent.
  useAnimatedReaction(
    () => sortie.get(),
    (ici, avant) => {
      if (ici === 0 && avant !== null && avant > 0) depart.set(withTiming(0, { duration: 260, reduceMotion: ReduceMotion.Never }));
    },
  );
  const rangees = useDerivedValue(() => Math.max(depart.get(), doux(partie(sortie.get(), 0, fin))));
  const lancer = () => {
    'worklet';
    if (depart.get() > 0 || sortie.get() > 0) return;
    depart.set(
      withTiming(1, { duration: 250, easing: Easing.in(Easing.quad), reduceMotion: ReduceMotion.Never }, (fini) => {
        if (fini) continuer();
      }),
    );
  };
  return { rangees, partir: () => scheduleOnUI(lancer) };
}
