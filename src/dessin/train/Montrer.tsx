import { Group } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

/**
 * Montre ou cache un dessin enregistré. L'opacité d'un groupe ne s'applique pas à un `Picture` : pour le cacher,
 * on le sort de la toile, où il ne coûte plus rien.
 */
export function Montrer({ si, children }: { si: SharedValue<boolean>; children: ReactNode }) {
  const lieu = useDerivedValue(() => [{ translateX: si.get() ? 0 : -100000 }]);
  return <Group transform={lieu}>{children}</Group>;
}
