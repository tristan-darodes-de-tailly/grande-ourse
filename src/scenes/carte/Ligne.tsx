import { Circle, Group, Path, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { borner, doux, melanger, partie } from '@/dessin/calculs';
import type { Ville } from '@/domaine/destinations';
import { LIGNES } from '@/donnees/europe';
import { couleurs, voile } from '@/theme/couleurs';

import type { Camera } from './camera';
import { MOMENTS } from './constellation';

const LUEUR_DU_TRAIN = [voile(couleurs.lueur, 0.95), voile(couleurs.or, 0.4), voile(couleurs.or, 0)];

function surLaLigne(reperes: readonly number[], t: number) {
  'worklet';
  const n = reperes.length / 2 - 1;
  const i = Math.min(n - 1, Math.floor(borner(t) * n));
  const f = borner(t) * n - i;
  return {
    x: melanger(reperes[2 * i] ?? 0, reperes[2 * i + 2] ?? 0, f),
    y: melanger(reperes[2 * i + 1] ?? 0, reperes[2 * i + 3] ?? 0, f),
  };
}

export interface Epaisseurs {
  fine: SharedValue<number>;
  vive: SharedValue<number>;
  large: SharedValue<number>;
}

/** Les mêmes pour toutes les lignes : une épaisseur d'écran, divisée par l'échelle de la carte. */
export function useEpaisseurs(camera: SharedValue<Camera>): Epaisseurs {
  const fine = useDerivedValue(() => 1.5 / camera.get().k);
  const vive = useDerivedValue(() => 3.6 / camera.get().k);
  const large = useDerivedValue(() => 12 / camera.get().k);
  return { fine, vive, large };
}

interface LigneProps {
  ville: Ville;
  carte: number;
  camera: SharedValue<Camera>;
  epaisseurs: Epaisseurs;
  position: SharedValue<number>;
  entree: SharedValue<number>;
  horloge: SharedValue<number>;
}

/** Une ligne du réseau, dessinée dans le repère de la carte. */
export function Ligne({ ville, carte, camera, epaisseurs, position, entree, horloge }: LigneProps) {
  const { fine, vive, large } = epaisseurs;
  const { longueur, reperes } = LIGNES[ville];
  const trace = TRACES[ville];
  const proche = useDerivedValue(() => Math.max(0, 1 - Math.abs(position.get() - carte)));
  const ouverte = useDerivedValue(() => doux(partie(entree.get(), MOMENTS.reseau[0] + carte * 0.008, MOMENTS.reseau[1] + carte * 0.008)));
  // La ligne de la ville qu'on approche se tire depuis Paris à mesure que la carte arrive au centre.
  const allumee = useDerivedValue(() => proche.get() * ouverte.get());
  const intensite = useDerivedValue(() => Math.min(1, proche.get() * 3));

  // Le train file plus loin que les deux bouts : il sort de Paris et entre en gare sans apparaître d'un coup.
  const tete = useDerivedValue(() => {
    const tour = 1.25;
    return ((((horloge.get() * 150) / longueur + carte * 0.37) % tour) + tour) % tour;
  });
  const express = useDerivedValue(() => 0.2 + ((horloge.get() / 2.1) % 1) * 1.1);
  const queueDuTrain = useDerivedValue(() => borner(tete.get() - 46 / longueur));
  const teteDuTrain = useDerivedValue(() => borner(tete.get()));
  const queueExpress = useDerivedValue(() => borner(express.get() - 120 / longueur));
  const teteExpress = useDerivedValue(() => borner(express.get()));
  const phare = useDerivedValue(() => {
    const p = surLaLigne(reperes, express.get());
    return [{ translateX: p.x }, { translateY: p.y }, { scale: 17 / camera.get().k }];
  });
  const phareVisible = useDerivedValue(() => intensite.get() * partie(entree.get(), 0.95, 1) * (1 - partie(express.get(), 1, 1.1)));
  const trainVisible = useDerivedValue(() => (ouverte.get() >= 1 ? 1 : 0));

  return (
    <Group>
      <Path path={trace} style="stroke" strokeWidth={fine} color={voile(couleurs.or, 0.42)} end={ouverte} />
      <Group opacity={intensite}>
        <Path path={trace} style="stroke" strokeWidth={large} strokeCap="round" color={voile(couleurs.or, 0.2)} end={allumee} />
        <Path path={trace} style="stroke" strokeWidth={vive} strokeCap="round" color={couleurs.or} end={allumee} />
      </Group>
      <Path path={trace} style="stroke" strokeWidth={vive} strokeCap="round" color={couleurs.lueur} start={queueDuTrain} end={teteDuTrain} opacity={trainVisible} />
      <Group opacity={phareVisible}>
        <Path path={trace} style="stroke" strokeWidth={vive} strokeCap="round" color="#FFFFFF" start={queueExpress} end={teteExpress} />
        <Group transform={phare}>
          <Circle cx={0} cy={0} r={1} blendMode="screen">
            <RadialGradient c={vec(0, 0)} r={1} colors={LUEUR_DU_TRAIN} positions={[0, 0.3, 1]} />
          </Circle>
        </Group>
      </Group>
    </Group>
  );
}

const tracer = (ville: Ville) => Skia.Path.MakeFromSVGString(LIGNES[ville].trace) ?? Skia.Path.Make();
const TRACES: Record<Ville, ReturnType<typeof tracer>> = {
  vienne: tracer('vienne'),
  berlin: tracer('berlin'),
  venise: tracer('venise'),
  rome: tracer('rome'),
  barcelone: tracer('barcelone'),
  copenhague: tracer('copenhague'),
  prague: tracer('prague'),
};
