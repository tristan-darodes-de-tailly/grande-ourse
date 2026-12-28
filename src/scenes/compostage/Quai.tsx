import { Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { hasard } from '@/dessin/calculs';
import { couleurs, voile } from '@/theme/couleurs';

import { avancer, fenetreDuTrain, vitre } from '../voyage/miseEnPage';

interface Props {
  largeur: number;
  hauteur: number;
  haut: number;
  bas: number;
  /** Descente du quai dans le champ, de 0 à 1. */
  descente: SharedValue<number>;
  sortie: SharedValue<number>;
  /** De 0 à 1 : les fenêtres du train s'allument quand le billet est validé. */
  apres: SharedValue<number>;
  reduit: boolean;
}

function dessinerTrain(largeur: number, hauteur: number) {
  const f = fenetreDuTrain(largeur, hauteur);
  const pas = f.l + 26;
  const vitres = Skia.PathBuilder.Make();
  const cadres = Skia.PathBuilder.Make();
  const rideaux = Skia.PathBuilder.Make();
  const joints = Skia.PathBuilder.Make();
  const voyageurs = Skia.PathBuilder.Make();
  const tirer = hasard(77);
  for (let i = -5; i <= 5; i += 1) {
    const x = f.x + i * pas;
    vitres.addRRect(Skia.RRectXY(Skia.XYWHRect(x, f.y, f.l, f.h), 10, 10));
    cadres.addRRect(Skia.RRectXY(Skia.XYWHRect(x - 5, f.y - 5, f.l + 10, f.h + 10), 14, 14));
    rideaux.moveTo(x + 3, f.y + 3).lineTo(x + 17, f.y + 3).quadTo(x + 13, f.y + f.h * 0.5, x + 4, f.y + f.h - 6).close();
    rideaux.moveTo(x + f.l - 3, f.y + 3).lineTo(x + f.l - 17, f.y + 3).quadTo(x + f.l - 13, f.y + f.h * 0.5, x + f.l - 4, f.y + f.h - 6).close();
    if (i !== 0 && tirer() > 0.45) {
      const cx = x + f.l * (0.4 + tirer() * 0.2);
      voyageurs.addCircle(cx, f.y + f.h - 31, 9).addRRect(Skia.RRectXY(Skia.XYWHRect(cx - 14, f.y + f.h - 20, 28, 20), 9, 9));
    }
    if (i % 3 === 0) joints.addRect(Skia.XYWHRect(x - 14, f.y - 52, 2, f.h + 150));
  }
  return { f, vitres: vitres.build(), cadres: cadres.build(), rideaux: rideaux.build(), joints: joints.build(), voyageurs: voyageurs.build() };
}

/** Les dalles du quai, de plus en plus grandes vers nous : quand la vue descend, on voit défiler le sol. */
function dessinerDalles(gauche: number, large: number, quai: number, bas: number) {
  const joints = Skia.PathBuilder.Make();
  let [y, pas, rang] = [quai + 22, 20, 0];
  while (y < bas) {
    joints.addRect(Skia.XYWHRect(gauche, y, large, 2));
    for (let x = gauche + (rang % 2) * 48; x < gauche + large; x += 96) joints.addRect(Skia.XYWHRect(x, y, 2, pas));
    y += pas;
    pas *= 1.28;
    rang += 1;
  }
  return joints.build();
}

/** Le quai de nuit et le train qui attend, derrière le billet. */
export const Quai = memo(function Quai({ largeur, hauteur, haut, bas, descente, sortie, apres, reduit }: Props) {
  const { f, vitres, cadres, rideaux, joints, voyageurs } = useMemo(() => dessinerTrain(largeur, hauteur), [hauteur, largeur]);
  const v = vitre(largeur, hauteur, haut, bas);
  const [tx, ty, vx, vy, rapport] = [f.x + f.l / 2, f.y + f.h / 2, v.x + v.l / 2, v.y + v.h / 2, v.l / f.l];
  // Rien n'est peint sous ce bord : remonté, le quai laisse voir la voiture, puis la pousse en descendant.
  const bord = hauteur + 60;
  const camera = useDerivedValue(() => {
    const { grossir, x, y } = avancer(reduit ? 0 : sortie.get(), rapport, tx, ty, vx, vy);
    return [{ translateX: x }, { translateY: y - (1 - descente.get()) * bord }, { scale: grossir }, { translateX: -tx }, { translateY: -ty }];
  });
  const allumees = useDerivedValue(() => 0.22 + 0.78 * apres.get());
  const halo = useDerivedValue(() => 0.35 + 0.65 * apres.get());
  const [gauche, large] = [-largeur, largeur * 3];
  const [toit, chassis, quai] = [f.y - 60, f.y + f.h + 92, f.y + f.h + 128];
  const dalles = useMemo(() => dessinerDalles(gauche, large, quai, bord), [bord, gauche, large, quai]);
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Group transform={camera}>
        <Rect x={gauche} y={-hauteur} width={large} height={hauteur + bord}>
          <LinearGradient start={vec(0, 0)} end={vec(0, quai)} colors={[couleurs.nuit, '#18234F', '#33295A']} />
        </Rect>
        <RoundedRect x={gauche} y={toit} width={large} height={chassis - toit} r={20}>
          <LinearGradient start={vec(0, toit)} end={vec(0, chassis)} colors={['#3A4C90', '#26356F', '#1A2450']} positions={[0, 0.25, 1]} />
        </RoundedRect>
        <Rect x={gauche} y={toit + 34} width={large} height={3} color={couleurs.or} />
        <Rect x={gauche} y={f.y + f.h + 24} width={large} height={20} color="#141C44" />
        <Rect x={gauche} y={f.y + f.h + 48} width={large} height={3} color={couleurs.or} />
        <Path path={joints} color="#16204A" />
        <Path path={cadres} color="#10183C" />
        <Path path={vitres} color="#1D1B3E" />
        <Group opacity={allumees}>
          <Path path={vitres}>
            <LinearGradient start={vec(0, f.y)} end={vec(0, f.y + f.h)} colors={['#FFE6A6', couleurs.or, '#D98F45']} />
          </Path>
          <Path path={voyageurs} color="#5B2F3E" />
          <Path path={rideaux} color="#A8432F" />
        </Group>
        <Rect x={gauche} y={chassis} width={large} height={quai - chassis} color="#090C1E" />
        <Rect x={gauche} y={quai} width={large} height={bord - quai} color="#1C1F45">
          <LinearGradient start={vec(0, quai)} end={vec(0, quai + 260)} colors={['#3B3566', '#171B40', '#0D122B']} />
        </Rect>
        <Path path={dalles} color={voile(couleurs.acier, 0.3)} />
        <Rect x={gauche} y={bord - 6} width={large} height={6} color="#C9A24E" />
        <Rect x={gauche} y={quai} width={large} height={5} color="#C9A24E" />
        <Group opacity={halo}>
          {[-1, 0, 1].map((i) => (
            <Group key={i} transform={[{ translateX: tx + i * (f.l + 26) * 1.5 }, { translateY: quai + 34 }, { scaleY: 0.34 }]}>
              <Circle cx={0} cy={0} r={110}>
                <RadialGradient c={vec(0, 0)} r={110} colors={[voile(couleurs.or, 0.42), voile(couleurs.or, 0)]} />
              </Circle>
            </Group>
          ))}
        </Group>
      </Group>
    </Canvas>
  );
});
