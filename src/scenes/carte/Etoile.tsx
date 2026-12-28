import { Circle, Group, Line, Path, RadialGradient, Skia, Text, vec, type SkFont } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { doux, melanger, partie, rebond } from '@/dessin/calculs';
import { POSITIONS } from '@/donnees/europe';
import { couleurs, voile } from '@/theme/couleurs';

import { projeterX, projeterY, type Camera } from './camera';
import { CONSTELLATION, LIENS, MOMENTS } from './constellation';

/** Étoile à quatre branches, de rayon 1. */
const BRANCHES = Skia.PathBuilder.Make()
  .moveTo(0, -1)
  .quadTo(0.12, -0.12, 1, 0)
  .quadTo(0.12, 0.12, 0, 1)
  .quadTo(-0.12, 0.12, -1, 0)
  .quadTo(-0.12, -0.12, 0, -1)
  .close()
  .build();

const HALO = [voile(couleurs.lueur, 0.75), voile(couleurs.or, 0.32), voile(couleurs.or, 0)];
/** Bas de l'en-tête, sous l'encoche. */
const HAUT_LISIBLE = 105;
const X_CIEL = CONSTELLATION.map((e) => e.x);
const Y_CIEL = CONSTELLATION.map((e) => e.y);
const X_SOL = CONSTELLATION.map((e) => POSITIONS[e.ville][0]);
const Y_SOL = CONSTELLATION.map((e) => POSITIONS[e.ville][1]);

/** Où se trouve l'étoile de ce rang : dans la constellation au début de l'ouverture, sur sa ville ensuite. */
function placer(rang: number, camera: Camera, entree: number, largeur: number, hauteur: number) {
  'worklet';
  const x = projeterX(camera, X_SOL[rang] ?? 0);
  const y = projeterY(camera, Y_SOL[rang] ?? 0);
  if (entree >= 1) return { x, y };
  const retard = rang * 0.012;
  const t = doux(partie(entree, MOMENTS.glisse[0] + retard, MOMENTS.glisse[1] + retard));
  const l = largeur * 0.76;
  return {
    x: melanger(largeur * 0.12 + (X_CIEL[rang] ?? 0) * l, x, t),
    y: melanger(hauteur * 0.36 + (Y_CIEL[rang] ?? 0) * l, y, t),
  };
}

interface Commun {
  camera: SharedValue<Camera>;
  entree: SharedValue<number>;
  largeur: number;
  hauteur: number;
}

interface EtoileProps extends Commun {
  /** Rang dans la constellation. */
  rang: number;
  /** Rang dans la liste des cartes. */
  carte: number;
  nom: string;
  police: SkFont | null;
  /** Hauteur de l'encoche. */
  haut: number;
  position: SharedValue<number>;
  plongee: SharedValue<number>;
  horloge: SharedValue<number>;
}

export function Etoile({ rang, carte, nom, police, camera, entree, largeur, hauteur, haut, position, plongee, horloge }: EtoileProps) {
  const point = useDerivedValue(() => placer(rang, camera.get(), entree.get(), largeur, hauteur));
  const lieu = useDerivedValue(() => [{ translateX: point.get().x }, { translateY: point.get().y }]);
  const proche = useDerivedValue(() => Math.max(0, 1 - Math.abs(position.get() - carte)));
  const allumage = useDerivedValue(() => {
    const debut = MOMENTS.allumage + rang * MOMENTS.ecart;
    return rebond(partie(entree.get(), debut, debut + 0.12), 3);
  });
  const taille = useDerivedValue(() => {
    const palpitation = 1 + 0.16 * Math.sin(horloge.get() * 2.4 + rang * 1.7);
    const arrivee = partie(entree.get(), 0.75, 1);
    const p = proche.get() * arrivee;
    return [{ scale: Math.max(0, allumage.get() * (13 + 15 * p) * palpitation * (1 + 3.2 * plongee.get() * p)) }];
  });
  const rayonDuHalo = useDerivedValue(() => {
    const p = proche.get() * partie(entree.get(), 0.75, 1);
    return [{ scale: Math.max(0, allumage.get() * (22 + 34 * p + 5 * p * Math.sin(horloge.get() * 2.4 + rang)) * (1 + 6 * plongee.get() * p)) }];
  });
  // Pendant la plongée, l'étoile s'efface devant les lumières de la ville qu'elle cachait.
  const presence = useDerivedValue(() => 1 - partie(plongee.get(), 0.4 * proche.get(), 0.42 + 0.16 * proche.get()));
  // Une étoile qui passe sous l'en-tête garde sa lumière mais tait son nom.
  const lisible = useDerivedValue(() => partie(point.get().y, haut + HAUT_LISIBLE, haut + HAUT_LISIBLE + 40) * partie(entree.get(), 0.72, 0.9) * (0.62 + 0.38 * proche.get()) * (1 - partie(plongee.get(), 0, 0.35)));
  const etiquette = useDerivedValue(() => {
    const p = proche.get();
    return [{ translateX: 16 + 12 * p }, { translateY: 5 + 2 * p }, { scale: 1 + 0.55 * p }];
  });

  return (
    <Group transform={lieu} opacity={presence}>
      <Group transform={rayonDuHalo}>
        <Circle cx={0} cy={0} r={1} blendMode="screen">
          <RadialGradient c={vec(0, 0)} r={1} colors={HALO} positions={[0, 0.28, 1]} />
        </Circle>
      </Group>
      <Group transform={taille}>
        <Path path={BRANCHES} color={couleurs.lueur} />
      </Group>
      {police ? (
        <Group transform={etiquette} opacity={lisible}>
          <Text text={nom} x={0} y={0} font={police} color={couleurs.creme} />
        </Group>
      ) : null}
    </Group>
  );
}

/** Trait d'or entre deux étoiles : il se tire, accompagne le voyage des étoiles, puis s'efface devant le réseau. */
export function Lien({ rang, camera, entree, largeur, hauteur }: Commun & { rang: number }) {
  const [a, b] = LIENS[rang] ?? [0, 0];
  const p1 = useDerivedValue(() => placer(a, camera.get(), entree.get(), largeur, hauteur));
  const p2 = useDerivedValue(() => {
    const debut = placer(a, camera.get(), entree.get(), largeur, hauteur);
    const fin = placer(b, camera.get(), entree.get(), largeur, hauteur);
    const t = doux(partie(entree.get(), 0.08 + rang * 0.034, 0.17 + rang * 0.034));
    return { x: melanger(debut.x, fin.x, t), y: melanger(debut.y, fin.y, t) };
  });
  const opacite = useDerivedValue(() => 0.85 * partie(entree.get(), 0.08 + rang * 0.034, 0.1 + rang * 0.034) * (1 - partie(entree.get(), 0.5, 0.66)));
  return <Line p1={p1} p2={p2} color={couleurs.or} strokeWidth={1.8} style="stroke" strokeCap="round" opacity={opacite} />;
}
