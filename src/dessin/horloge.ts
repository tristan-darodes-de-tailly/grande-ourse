import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';

/**
 * Secondes écoulées depuis l'arrivée de la scène : toutes ses boucles d'ambiance s'y accrochent et s'arrêtent avec elle.
 * `arret`, s'il est donné, suspend le temps tant qu'il est vrai : pour une scène recouverte par une autre page.
 */
export function useHorloge(arret?: SharedValue<boolean>): SharedValue<number> {
  const secondes = useSharedValue(0);
  useFrameCallback((image) => {
    if (arret === undefined) secondes.set(image.timeSinceFirstFrame / 1000);
    else if (!arret.get()) secondes.set(secondes.get() + Math.min(100, image.timeSincePreviousFrame ?? 0) / 1000);
  });
  return secondes;
}
