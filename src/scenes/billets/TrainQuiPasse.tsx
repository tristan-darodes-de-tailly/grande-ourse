import { Canvas, Group, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { melanger } from '@/dessin/calculs';
import { couleurs } from '@/theme/couleurs';

/** Longueur du train, en largeurs d'écran. */
const LONGUEUR = 4;
/** Entre ces deux instants du passage, le train couvre tout l'écran. */
export const COUVERT = { debut: 1.4 / (LONGUEUR + 1.4), fin: LONGUEUR / (LONGUEUR + 1.4) } as const;

/** Un train de nuit traverse l'écran de droite à gauche, si près qu'il le remplit : derrière lui, on change de scène. */
export const TrainQuiPasse = memo(function TrainQuiPasse({ largeur, hauteur, passage }: { largeur: number; hauteur: number; passage: SharedValue<number> }) {
  const long = largeur * LONGUEUR;
  const nez = largeur * 0.4;
  const { caisse, filets, cadres, vitres, voyageurs, joints } = useMemo(() => {
    const c = Skia.PathBuilder.Make()
      .moveTo(long, -20)
      .lineTo(nez, -20)
      .cubicTo(nez * 0.45, hauteur * 0.1, 0, hauteur * 0.42, 0, hauteur * 0.7)
      .lineTo(0, hauteur + 20)
      .lineTo(long, hauteur + 20)
      .close()
      .build();
    const [f, ca, v, p, j] = [Skia.PathBuilder.Make(), Skia.PathBuilder.Make(), Skia.PathBuilder.Make(), Skia.PathBuilder.Make(), Skia.PathBuilder.Make()];
    const [y, h, l] = [hauteur * 0.3, hauteur * 0.3, largeur * 0.36];
    f.addRect(Skia.XYWHRect(0, hauteur * 0.16, long, 7)).addRect(Skia.XYWHRect(0, hauteur * 0.71, long, 7)).addRect(Skia.XYWHRect(0, hauteur * 0.73, long, 2.5));
    for (let i = 0, x = nez + 40; x + l < long - 20; i += 1, x += l + 34) {
      ca.addRRect(Skia.RRectXY(Skia.XYWHRect(x - 9, y - 9, l + 18, h + 18), 30, 30));
      v.addRRect(Skia.RRectXY(Skia.XYWHRect(x, y, l, h), 22, 22));
      if (i % 3 !== 1) p.addCircle(x + l * (i % 2 ? 0.36 : 0.62), y + h - 78, 23).addRRect(Skia.RRectXY(Skia.XYWHRect(x + l * (i % 2 ? 0.36 : 0.62) - 36, y + h - 52, 72, 52), 24, 24));
      if (i % 3 === 2) j.addRect(Skia.XYWHRect(x + l + 15, -20, 4, hauteur + 40));
    }
    return { caisse: c, filets: f.build(), cadres: ca.build(), vitres: v.build(), voyageurs: p.build(), joints: j.build() };
  }, [hauteur, largeur, long, nez]);
  const lieu = useDerivedValue(() => [{ translateX: melanger(largeur + 10, -long - 10, passage.get()) }]);
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Group transform={lieu}>
        <Group clip={caisse}>
          <Rect x={0} y={-20} width={long} height={hauteur + 40}>
            <LinearGradient start={vec(0, 0)} end={vec(0, hauteur)} colors={['#141D45', '#33448A', '#26356F', '#141C44']} positions={[0, 0.18, 0.62, 1]} />
          </Rect>
          <Path path={filets} color={couleurs.or} />
          <Path path={joints} color="#141C44" />
          <Path path={cadres} color="#10183C" />
          <Path path={vitres}>
            <LinearGradient start={vec(0, hauteur * 0.3)} end={vec(0, hauteur * 0.6)} colors={['#FFE6A6', couleurs.or, '#D98F45']} />
          </Path>
          <Group clip={vitres}>
            <Path path={voyageurs} color="#5B2F3E" />
          </Group>
        </Group>
      </Group>
    </Canvas>
  );
});
