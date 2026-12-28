import { Canvas, Circle, Group, Path, RadialGradient, Skia, vec, type SkPath } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { etoile } from '@/composants/billet/papier';
import { hasard, partie, sortieDouce } from '@/dessin/calculs';
import { couleurs, voile } from '@/theme/couleurs';

const NOMBRE = 40;
const ETOILE = etoile(0, 0, 8);
const ROND = Skia.Path.Circle(0, 0, 3.6);
const BANDE = Skia.Path.Rect(Skia.XYWHRect(-2.6, -6, 5.2, 12));
const TEINTES = [couleurs.creme, couleurs.or, couleurs.signal, couleurs.aube, couleurs.creme, couleurs.or];

interface Morceau {
  forme: SkPath;
  teinte: string;
  x: number;
  vx: number;
  vy: number;
  tour: number;
  retard: number;
}

/** Des éventails de confettis : la plupart partent haut, puis retombent en se balançant. */
const MORCEAUX: Morceau[] = (() => {
  const tirer = hasard(1931);
  return Array.from({ length: NOMBRE }, (_, i) => {
    const cote = tirer() * 2 - 1;
    return {
      forme: [ETOILE, ROND, BANDE][i % 3] ?? ROND,
      teinte: TEINTES[i % TEINTES.length] ?? couleurs.creme,
      x: cote * 0.44,
      vx: cote * 170 + (tirer() - 0.5) * 130,
      vy: 420 + tirer() * 520,
      tour: (tirer() - 0.5) * 16,
      retard: tirer() * 0.06,
    };
  });
})();

/** Durée de vol, en secondes. */
export const VOL = 2;
const PESANTEUR = 820;

const RAYONS = (() => {
  const t = Skia.PathBuilder.Make();
  for (let i = 0; i < 9; i += 1) {
    const a = Math.PI * (1.08 + (i / 8) * 0.84);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    t.moveTo(c * 46, s * 30).lineTo(c * (i % 2 ? 74 : 92), s * (i % 2 ? 54 : 70));
  }
  return t.build();
})();

interface Props {
  x: number;
  y: number;
  envergure: number;
  /** De 0 à 1 pendant le vol. */
  envol: SharedValue<number>;
}

/** Ce qui jaillit de la fente au claquement : un éclair, des traits, des confettis de papier. */
export const Eclats = memo(function Eclats({ x, y, envergure, envol }: Props) {
  const eclair = useDerivedValue(() => {
    const t = envol.get();
    return t <= 0 || t >= 0.16 ? 0 : 1 - t / 0.16;
  });
  const rayons = useDerivedValue(() => [{ scale: 1 + 1.5 * sortieDouce(partie(envol.get(), 0, 0.16)) }]);
  const lieu = useMemo(() => [{ translateX: x }, { translateY: y }], [x, y]);
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Group transform={lieu}>
        <Group opacity={eclair}>
          <Circle cx={0} cy={0} r={230}>
            <RadialGradient c={vec(0, 0)} r={230} colors={[voile(couleurs.lueur, 0.95), voile(couleurs.or, 0.45), voile(couleurs.or, 0)]} positions={[0, 0.35, 1]} />
          </Circle>
          <Group transform={rayons}>
            <Path path={RAYONS} style="stroke" strokeWidth={5} strokeCap="round" color={couleurs.lueur} />
          </Group>
        </Group>
        {MORCEAUX.map((m, i) => (
          <Confetti key={i} morceau={m} envergure={envergure} envol={envol} />
        ))}
      </Group>
    </Canvas>
  );
});

function Confetti({ morceau, envergure, envol }: { morceau: Morceau; envergure: number; envol: SharedValue<number> }) {
  const { x, vx, vy, tour, retard, forme, teinte } = morceau;
  const lieu = useDerivedValue(() => {
    const t = Math.max(0, envol.get() - retard) * VOL;
    // L'air freine la montée ; ensuite le papier plane.
    const frein = (1 - Math.exp(-1.5 * t)) / 1.5;
    return [
      { translateX: x * envergure + vx * frein + 14 * Math.sin(t * 5 + tour) * Math.min(1, t) },
      { translateY: -vy * frein * 1.25 + (PESANTEUR * t * t) / (2 + 1.6 * t) },
      { rotate: tour * t },
      { scaleX: Math.cos(t * tour * 0.9) },
    ];
  });
  const opacite = useDerivedValue(() => {
    const t = envol.get();
    return t <= retard || t >= 1 ? 0 : Math.min(1, (1 - t) * 5);
  });
  return (
    <Group transform={lieu} opacity={opacite}>
      <Path path={forme} color={teinte} />
    </Group>
  );
}
