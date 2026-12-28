import { Circle, Group, Path, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { hasard, partie } from '@/dessin/calculs';
import { POSITIONS } from '@/donnees/europe';
import { couleurs, voile } from '@/theme/couleurs';

import { X_VILLES, Y_VILLES, projeterX, projeterY, type Camera } from './camera';

/** Une ville vue du ciel, la nuit : un cœur dense, des avenues qui rayonnent, une ceinture. Rayon : une trentaine de kilomètres. */
function vueDuCiel(taillePoint: number, nombre: number, graine: number) {
  const tirer = hasard(graine);
  const trace = Skia.PathBuilder.Make();
  for (let i = 0; i < nombre; i += 1) {
    const sorte = tirer();
    let angle = tirer() * Math.PI * 2;
    let r = 13 * tirer() ** 1.6;
    if (sorte > 0.4) {
      angle = (Math.floor(tirer() * 8) / 8) * Math.PI * 2 + 0.3 + (tirer() - 0.5) * 0.07;
      r = 4 + 38 * tirer() ** 1.3;
    }
    if (sorte > 0.8) {
      angle = tirer() * Math.PI * 2;
      r = 15 + (tirer() - 0.5) * 1.4;
    }
    trace.addCircle(Math.cos(angle) * r, Math.sin(angle) * r * 0.86, taillePoint * (0.5 + tirer()));
  }
  return trace.build();
}
const LAMPES = vueDuCiel(0.36, 330, 7);
const GRANDES_LAMPES = vueDuCiel(0.62, 70, 11);
const DOME = [voile(couleurs.or, 0.5), voile('#E88A4A', 0.2), voile(couleurs.or, 0)];

/** Pendant la plongée, l'étoile se révèle : ce sont les lumières d'une ville. */
export function Lumieres({ camera, position, plongee }: { camera: SharedValue<Camera>; position: SharedValue<number>; plongee: SharedValue<number> }) {
  const lieu = useDerivedValue(() => {
    const i = Math.min(X_VILLES.length - 1, Math.max(0, Math.round(position.get())));
    return [{ translateX: X_VILLES[i] ?? 0 }, { translateY: Y_VILLES[i] ?? 0 }, { scale: 2 }];
  });
  const opacite = useDerivedValue(() => partie(plongee.get(), 0.2, 0.42));
  return (
    <Group transform={lieu} opacity={opacite}>
      <Circle cx={0} cy={0} r={46}>
        <RadialGradient c={vec(0, 0)} r={46} colors={DOME} positions={[0, 0.4, 1]} />
      </Circle>
      <Path path={LAMPES} color={couleurs.or} />
      <Path path={GRANDES_LAMPES} color={couleurs.lueur} />
    </Group>
  );
}

const LANTERNE = Skia.Path.MakeFromSVGString('M-5 -7L5 -7L7 6L-7 6ZM-3.5 -10L3.5 -10L5 -8L-5 -8ZM-6 7L6 7L6 9L-6 9Z') ?? Skia.Path.Make();
const ANSE = Skia.Path.MakeFromSVGString('M-4 -10C-4 -17 4 -17 4 -10') ?? Skia.Path.Make();

export function Paris({ camera, entree, plongee, horloge }: { camera: SharedValue<Camera>; entree: SharedValue<number>; plongee: SharedValue<number>; horloge: SharedValue<number> }) {
  const lieu = useDerivedValue(() => {
    const c = camera.get();
    const balancement = 0.09 * Math.sin(horloge.get() * 1.6);
    return [{ translateX: projeterX(c, POSITIONS.paris[0]) }, { translateY: projeterY(c, POSITIONS.paris[1]) }, { rotate: balancement }];
  });
  const presence = useDerivedValue(() => partie(entree.get(), 0.5, 0.6) * (1 - partie(plongee.get(), 0, 0.5)));
  const halo = useDerivedValue(() => 40 + 5 * Math.sin(horloge.get() * 3.1));
  return (
    <Group transform={lieu} opacity={presence}>
      <Circle cx={0} cy={0} r={halo}>
        <RadialGradient c={vec(0, 0)} r={42} colors={[voile(couleurs.or, 0.7), voile(couleurs.or, 0.2), voile(couleurs.or, 0)]} />
      </Circle>
      <Path path={ANSE} style="stroke" strokeWidth={1.6} color={couleurs.creme} />
      <Path path={LANTERNE} color={couleurs.lueur} />
      <Path path="M0 -5C4 0 3 4 0 4C-3 4 -4 0 0 -5Z" color={couleurs.signal} />
    </Group>
  );
}
