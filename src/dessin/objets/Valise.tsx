import { Group, Picture, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

import { doux, partie, rebond, sortieDouce } from '../calculs';
import { enregistrer } from '../train/pinceau';
import { dessinerValise } from './dessins';
import { VALISE, type PoseDeValise } from './lieux';
import { LOIN, balancer, present, type Objet } from './temps';

const DESSIN = enregistrer(-82, -62, 164, 138, dessinerValise);
const ECHELLE = VALISE.l / 160;
const DEMI = VALISE.h / 2;

/** La valise arrive portée, se pose devant le lit, puis glisse dessous : le bord du lit la recouvre. */
export function Valise({ objet: { arrive, part, sursaut }, pose }: { objet: Objet; pose: PoseDeValise }) {
  const { x, y, angle, porte } = pose;
  const porte1 = useDerivedValue(() => Math.max(1 - sortieDouce(partie(arrive.get(), 0.36, 0.52)), doux(partie(part.get(), 0.3, 0.6))));
  const lieu = useDerivedValue(() => {
    const [a, p] = [arrive.get(), part.get()];
    if (!present(a, p)) return [{ translateX: LOIN }];
    const fuite = partie(p, 0.35, 1);
    const loin = 1 - sortieDouce(partie(a, 0, 0.42)) + fuite * fuite;
    return [{ translateX: x + (porte.x - x) * loin }, { translateY: y + (porte.y - y) * loin }, { rotate: angle }];
  });
  const glisse = useDerivedValue(() => {
    const [a, p] = [arrive.get(), part.get()];
    const dessous = rebond(partie(a, 0.56, 0.82), 1.6) * (1 - doux(partie(p, 0, 0.32)));
    const h = porte1.get();
    const v = DEMI + 1 - (DEMI * 2 - VALISE.depasse + 1) * dessous - 9 * h + 5 * sursaut.get();
    return [{ translateX: 1.4 * balancer(partie(a, 0.8, 1), 3) }, { translateY: v }, { rotate: 0.14 * h + 0.12 * balancer(partie(a, 0.42, 0.62), 1.5) }, { scale: ECHELLE * (1 + 0.5 * h) }];
  });
  const ombre = useDerivedValue(() => {
    const h = porte1.get();
    return [{ translateX: 8 + 34 * h }, { translateY: 10 + 56 * h }];
  });
  // Le lit ne la cache qu'une fois posée au sol ; en l'air, elle passe au-dessus de lui.
  const cache = useDerivedValue(() => {
    const bas = porte1.get() < 0.02 && arrive.get() > 0.5 ? 0 : -400;
    return { x: -400, y: bas, width: 800, height: 400 - bas };
  });
  return (
    <Group transform={lieu}>
      <Group clip={cache}>
        <Group transform={glisse}>
          <Group transform={ombre}>
            <RoundedRect x={-80} y={-60} width={160} height={120} r={15} color="#0B102680" />
          </Group>
          <Picture picture={DESSIN} />
        </Group>
      </Group>
    </Group>
  );
}
