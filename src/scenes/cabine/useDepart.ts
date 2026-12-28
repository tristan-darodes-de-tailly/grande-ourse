import { useEffect } from 'react';
import { Easing, ReduceMotion, withTiming, type SharedValue } from 'react-native-reanimated';

import { enChamp, type Champ } from '@/dessin/voiture/camera';
import type { Vue, Zone } from '@/dessin/voiture/geometrie';

const GLISSE = 900;

/**
 * Dès le montage, emmène la caméra de la scène d'avant jusqu'au cadrage de celle-ci : le mouvement se joue dans une toile déjà
 * à l'écran. Le centre de la zone libre a changé de hauteur ; la visée en tient compte, pour que les deux images se superposent.
 */
export function useDepart(vueAvant: SharedValue<Champ> | null, repos: Vue, zoneAvant: Zone, zone: Zone, reduit: boolean) {
  const { champ, x, y } = enChamp(repos);
  const plusBas = y + ((zoneAvant.haut + zoneAvant.bas - zone.haut - zone.bas) / 2) * champ;
  useEffect(() => {
    if (!vueAvant || reduit) return;
    vueAvant.set(withTiming({ champ, x, y: plusBas }, { duration: GLISSE, easing: Easing.inOut(Easing.cubic), reduceMotion: ReduceMotion.Never }));
  }, [champ, plusBas, reduit, vueAvant, x]);
}
