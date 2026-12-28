import { Canvas, Group, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { CONSTELLATION, LIENS } from '../carte/constellation';

import { couleurs, voile } from '@/theme/couleurs';

// La poche va d'un bord à l'autre : un billet qui s'écarte ne dépasse pas sur ses côtés.
const BORD = 0;

/** Le devant d'une poche de voyage : cuir prune, couture d'or, la constellation gravée. Rien n'y bouge : on déplace la vue. */
export const Poche = memo(function Poche({ largeur, hauteur }: { largeur: number; hauteur: number }) {
  const { forme, couture, trait, etoiles } = useMemo(() => {
    const l = largeur - 2 * BORD;
    // Le bord supérieur se creuse au milieu, comme une vraie poche : on y glisse le pouce.
    const contour = (m: number) => {
      const [g, d, h] = [BORD + m, BORD + l - m, 14 + m];
      const c = largeur / 2;
      return Skia.PathBuilder.Make()
        .moveTo(g, hauteur + 30)
        .lineTo(g, h + 22)
        .quadTo(g, h, g + 22, h)
        .lineTo(c - 74, h)
        .cubicTo(c - 44, h, c - 40, h + 20, c, h + 20)
        .cubicTo(c + 40, h + 20, c + 44, h, c + 74, h)
        .lineTo(d - 22, h)
        .quadTo(d, h, d, h + 22)
        .lineTo(d, hauteur + 30)
        .build();
    };
    const [x0, y0, e] = [largeur - 150, 118, 104];
    const points = CONSTELLATION.map(({ x, y }) => [x0 + x * e, y0 + y * e] as const);
    const t = Skia.PathBuilder.Make();
    for (const [a, b] of LIENS) t.moveTo(points[a]?.[0] ?? 0, points[a]?.[1] ?? 0).lineTo(points[b]?.[0] ?? 0, points[b]?.[1] ?? 0);
    const s = Skia.PathBuilder.Make();
    for (const [x, y] of points) s.addCircle(x, y, 2.6);
    const cousu = contour(9);
    return { forme: contour(0), couture: Skia.Path.Dash(cousu, 9, 6, 0) ?? cousu, trait: t.build(), etoiles: s.build() };
  }, [hauteur, largeur]);
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Group transform={[{ translateY: -7 }]}>
        <Path path={forme} color={voile('#05070F', 0.35)} />
      </Group>
      <Path path={forme}>
        <LinearGradient start={vec(0, 0)} end={vec(0, hauteur)} colors={['#6A4A86', '#4B3468', '#33234E']} />
      </Path>
      <Path path={forme} style="stroke" strokeWidth={1.6} color="#8E6DAE" />
      <Path path={couture} style="stroke" strokeWidth={2} strokeCap="round" color={couleurs.or} />
      <Path path={trait} style="stroke" strokeWidth={1.2} color={voile(couleurs.or, 0.35)} />
      <Path path={etoiles} color={voile(couleurs.or, 0.6)} />
    </Canvas>
  );
});
