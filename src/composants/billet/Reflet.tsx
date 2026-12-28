import { Canvas, Group, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { memo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { etoile, GABARIT, hauteurDuBillet, papier } from './papier';

/** Étoiles de sûreté : invisibles à plat, elles prennent la couleur du reflet quand il passe sur elles. */
const SEMIS = (() => {
  const t = Skia.PathBuilder.Make();
  for (let j = 0; j < 12; j += 1) {
    for (let i = 0; i < 8; i += 1) t.addPath(etoile(18 + i * 40 + (j % 2) * 20 - 8, 20 + j * 37, j % 3 ? 7 : 10));
  }
  return t.build();
})();

const BANDE = ['#FFFFFF00', '#FFB3C400', '#FFB3C466', '#FFE9A880', '#FFFFFFD0', '#A8E6FF80', '#C9B0FF66', '#C9B0FF00', '#FFFFFF00'];
const ENCRE = ['#E4572E00', '#E4572E00', '#E0457BD0', '#F0A020F0', '#FFFFFFFF', '#1E9FD6F0', '#7A4FE0D0', '#7A4FE000', '#7A4FE000'];

/**
 * Un reflet irisé en travers du billet. `lumiere` dit où il se trouve : 0 hors du billet à gauche, 1 hors du billet à droite.
 */
export const Reflet = memo(function Reflet({ largeur, lumiere }: { largeur: number; lumiere: SharedValue<number> }) {
  const k = largeur / GABARIT.largeur;
  const milieu = useDerivedValue(() => -320 + 950 * lumiere.get());
  const debut = useDerivedValue(() => vec(milieu.get() - 120, 130));
  const fin = useDerivedValue(() => vec(milieu.get() + 120, 290));
  return (
    <Canvas style={{ width: largeur, height: hauteurDuBillet(largeur) }} pointerEvents="none">
      <Group transform={[{ scale: k }]} clip={papier(false)}>
        <Rect x={0} y={0} width={GABARIT.largeur} height={GABARIT.hauteur}>
          <LinearGradient start={debut} end={fin} colors={BANDE} />
        </Rect>
        <Path path={SEMIS} opacity={0.75}>
          <LinearGradient start={debut} end={fin} colors={ENCRE} />
        </Path>
      </Group>
    </Canvas>
  );
});
