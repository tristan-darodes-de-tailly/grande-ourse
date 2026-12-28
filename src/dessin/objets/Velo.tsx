import { Circle, Group, Oval, Picture, RadialGradient, vec } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

import { couleurs, voile } from '@/theme/couleurs';

import { doux, partie, rebond, sortieDouce } from '../calculs';
import { enregistrer } from '../train/pinceau';
import { ENTRAXE, PEDALIER, ROUE, dessinerCadreDeVelo, dessinerCrochet, dessinerManivelle, dessinerRoue } from './dessins';
import type { Pose } from './lieux';
import { LOIN, balancer, present, type Objet } from './temps';

const JANTE = enregistrer(-ROUE, -ROUE, 2 * ROUE, 2 * ROUE, dessinerRoue);
const CADRE = enregistrer(-44, -36, 92, 44, dessinerCadreDeVelo);
const MANIVELLE = enregistrer(-13, -3, 26, 6, dessinerManivelle);
const CROCHET = enregistrer(-3, -14, 14, 22, dessinerCrochet);
/** Hauteur du tube, par où le vélo est suspendu. */
const TUBE = -22;

/** Le vélo entre par la porte de quai, roule jusqu'au râtelier, saute sur un crochet et s'y balance. */
export function Velo({ objet: { arrive, part, sursaut }, pose }: { objet: Objet; pose: Pose }) {
  const { x, y, porte } = pose;
  /** Distance qui reste à rouler. */
  const reste = useDerivedValue(() => {
    const fuite = partie(part.get(), 0.25, 1);
    return (porte.x - x) * (1 - sortieDouce(partie(arrive.get(), 0, 0.55)) + fuite * fuite);
  });
  const accroche = useDerivedValue(() => rebond(partie(arrive.get(), 0.54, 0.72), 2.2) * (1 - doux(partie(part.get(), 0, 0.25))));
  const lieu = useDerivedValue(() => {
    if (!present(arrive.get(), part.get())) return [{ translateX: LOIN }];
    const saut = Math.sin(Math.PI * partie(arrive.get(), 0.5, 0.7));
    const angle = 0.17 * balancer(partie(arrive.get(), 0.66, 1), 2) + 0.12 * Math.sin(sursaut.get() * 14) * sursaut.get();
    return [{ translateX: x + reste.get() }, { translateY: porte.y - (porte.y - y) * accroche.get() - 15 * saut + TUBE }, { rotate: angle }, { scale: 1 + 0.2 * saut }, { translateY: -TUBE }];
  });
  const tourne = useDerivedValue(() => reste.get() / ROUE);
  const roue = useDerivedValue(() => [{ rotate: tourne.get() + 4 * sursaut.get() }]);
  const pedale = useDerivedValue(() => [{ rotate: 0.5 + tourne.get() / 2.2 }]);
  const crochet = useDerivedValue(() => {
    const t = partie(arrive.get(), 0.68, 0.8) * (1 - partie(part.get(), 0, 0.12));
    return t > 0 ? [{ translateX: x - 12 }, { translateY: y + TUBE - 14 * (1 - t) }] : [{ translateX: LOIN }];
  });
  const lumiere = useDerivedValue(() => partie(arrive.get(), 0, 0.4) * (1 - partie(part.get(), 0.5, 1)));
  return (
    <>
      <Group opacity={lumiere}>
        <Circle cx={x} cy={y - 10} r={92}>
          <RadialGradient c={vec(x, y - 10)} r={92} colors={[voile(couleurs.or, 0.5), voile(couleurs.or, 0.2), voile(couleurs.or, 0)]} positions={[0, 0.5, 1]} />
        </Circle>
      </Group>
      <Group transform={lieu}>
        <Oval x={-44} y={12} width={92} height={10} color="#0B102680" />
        {[-ENTRAXE, ENTRAXE].map((cx) => (
          <Group key={cx} transform={[{ translateX: cx }]}>
            <Group transform={roue}>
              <Picture picture={JANTE} />
            </Group>
          </Group>
        ))}
        <Picture picture={CADRE} />
        <Group transform={[{ translateX: PEDALIER.x }, { translateY: PEDALIER.y }]}>
          <Group transform={pedale}>
            <Picture picture={MANIVELLE} />
          </Group>
        </Group>
      </Group>
      <Group transform={crochet}>
        <Picture picture={CROCHET} />
      </Group>
    </>
  );
}
