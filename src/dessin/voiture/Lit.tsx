import { Circle, Group, Picture, RadialGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { useDerivedValue } from 'react-native-reanimated';

import { doux, partie, rebond } from '@/dessin/calculs';
import { couleurs, voile } from '@/theme/couleurs';

import { enregistrer } from '../train/pinceau';
import type { Literie } from './literies';

/** Couettes aux couleurs des quatre voyageurs du quai : claire, unie, liseré. */
const COUETTES = [
  ['#E4572E', '#C2442A', '#FFD9A8'],
  ['#3E7CC9', '#2F63A6', '#CFE2FF'],
  ['#3F9485', '#2F7468', '#D6F2DF'],
  ['#E9B145', '#C98F2A', '#FFF3CF'],
] as const;
/** Bord de la couette une fois déroulée, côté oreiller. */
const HAUT_DE_COUETTE = 27;

const ETOILE = 'M0 -4L1.2 -1.4L4 -1.1L1.9 0.8L2.5 3.6L0 2.2L-2.5 3.6L-1.9 0.8L-4 -1.1L-1.2 -1.4Z';

/** Le lit d'une place choisie, dessiné dans le repère du lit : 100 de la tête aux pieds, 40 de large. */
export function Lit({ literie, rang }: { literie: Literie; rang: number }) {
  const { lit, ouverture } = literie;
  const [claire, unie, lisere] = COUETTES[rang % COUETTES.length] ?? COUETTES[0];
  const couettes = useMemo(() => {
    const dessiner = (etoiles: readonly (readonly [number, number])[], sx: number, sy: number) =>
      enregistrer(20, 0, 80, 40, (p) => {
        p.boite(HAUT_DE_COUETTE, 1.5, 71, 37, 5, unie);
        p.boite(HAUT_DE_COUETTE, 1.5, 71, 34.5, 5, claire);
        for (const [x, y] of etoiles) p.dans(x, y, 0, sx, sy, () => p.svg(ETOILE, lisere));
        p.boite(HAUT_DE_COUETTE, 1.5, 11, 36, 4, '#FBF4E4');
        p.rect(HAUT_DE_COUETTE + 8, 1.5, 3, 36, lisere);
      });
    return {
      lit: dessiner([0, 1, 2].flatMap((j) => [0, 1, 2, 3].map((i) => [46 + i * 14 + (j % 2) * 6, 9.5 + j * 10.5] as const)), 1, 1),
      // Un siège est plus large que long : ses étoiles se dessinent étirées à l'inverse, pour paraître droites.
      siege: dessiner([[56, 7], [56, 20], [56, 33], [78, 13], [78, 27]], 1.9, 0.63),
    };
  }, [claire, lisere, unie]);
  const couette = useDerivedValue(() => (lit.get().sy > lit.get().sx * 1.6 ? couettes.siege : couettes.lit));

  const place = useDerivedValue(() => {
    const { x, y, angle, sx, sy } = lit.get();
    return [{ translateX: x }, { translateY: y }, { rotate: angle }, { scaleX: sx }, { scaleY: sy }];
  });
  const present = useDerivedValue(() => Math.min(1, ouverture.get() * 14));
  const deroule = useDerivedValue(() => doux(partie(ouverture.get(), 0.05, 0.68)));
  const decouvert = useDerivedValue(() => {
    const x = 100 - (100 - HAUT_DE_COUETTE) * deroule.get();
    return { x, y: 0, width: 100 - x, height: 40 };
  });
  // Le rouleau de couette court vers l'oreiller et s'amincit en se déroulant.
  const rouleau = useDerivedValue(() => [{ translateX: 100 - (100 - HAUT_DE_COUETTE) * deroule.get() }, { scaleX: 1 - 0.85 * deroule.get() }]);
  const rouleauVisible = useDerivedValue(() => (deroule.get() > 0.97 ? 0 : 1));
  const oreiller = useDerivedValue(() => {
    const t = partie(ouverture.get(), 0.35, 0.75);
    const g = 0.45 + 0.55 * rebond(t, 3);
    return [{ translateX: 13 }, { translateY: 20 }, { scaleX: g }, { scaleY: 0.7 + 0.3 * rebond(t, 3) }];
  });
  const lampe = useDerivedValue(() => {
    const t = partie(ouverture.get(), 0.7, 1);
    return t < 0.3 ? t * 2.4 : t < 0.5 ? 0.25 : t;
  });

  return (
    <Group transform={place} opacity={present}>
      <Group opacity={lampe}>
        <Circle cx={34} cy={20} r={74}>
          <RadialGradient c={vec(34, 20)} r={74} colors={[voile(couleurs.or, 0.62), voile(couleurs.or, 0.24), voile(couleurs.or, 0)]} positions={[0, 0.5, 1]} />
        </Circle>
      </Group>
      <RoundedRect x={-2} y={-2} width={104} height={44} r={7} color={couleurs.or} />
      <RoundedRect x={0} y={0} width={100} height={40} r={5} color="#DCCDB2" />
      <RoundedRect x={1} y={1} width={98} height={36.5} r={4.5} color="#FBF4E4" />
      <Group transform={oreiller}>
        <RoundedRect x={-9.5} y={-15.5} width={20} height={32} r={6} color="#D8CBB4" />
        <RoundedRect x={-10} y={-16} width={19} height={31} r={6} color="#FFFFFF" />
        <RoundedRect x={-5} y={-10} width={9} height={19} r={4.5} color="#E9DFCB" />
      </Group>
      <Group clip={decouvert}>
        <Picture picture={couette} />
      </Group>
      <Group transform={rouleau} opacity={rouleauVisible}>
        <RoundedRect x={-9} y={-0.5} width={18} height={41} r={7} color={unie} />
        <RoundedRect x={-7} y={-0.5} width={8} height={41} r={4} color={claire} />
        <RoundedRect x={-1} y={-0.5} width={2} height={41} r={1} color={lisere} />
      </Group>
      {/* Une teinte chaude posée sur le drap, et non une lumière ajoutée : du blanc éclairé brûlerait, l'oreiller s'effacerait. */}
      <Group opacity={lampe}>
        <Circle cx={4} cy={8} r={46}>
          <RadialGradient c={vec(4, 8)} r={46} colors={[voile(couleurs.or, 0.42), voile(couleurs.or, 0.14), voile(couleurs.or, 0)]} positions={[0, 0.5, 1]} />
        </Circle>
      </Group>
      <Circle cx={3} cy={5} r={3.4} color="#8A5930" />
      <Group opacity={lampe}>
        <Circle cx={3} cy={5} r={2.6} color="#FFFBEA" />
      </Group>
    </Group>
  );
}
