import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';

/** Secondes écoulées depuis l'arrivée de la scène : toutes ses boucles d'ambiance s'y accrochent et s'arrêtent avec elle. */
export function useHorloge(): SharedValue<number> {
  const secondes = useSharedValue(0);
  useFrameCallback((image) => {
    secondes.set(image.timeSinceFirstFrame / 1000);
  });
  return secondes;
}
