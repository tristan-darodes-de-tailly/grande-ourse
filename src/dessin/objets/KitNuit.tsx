import { Circle, Group, Picture, type SkPicture } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

import { partie } from '../calculs';
import { enregistrer } from '../train/pinceau';
import { dessinerBouchon, dessinerMasque } from './dessins';
import { LOIN, chute, present, type Objet } from './temps';
import type { Point } from '../voiture/geometrie';

const MASQUE = enregistrer(-36, -28, 72, 46, dessinerMasque);
const BOUCHON = enregistrer(-7, -11, 14, 22, dessinerBouchon);
/** Hauteur de la chute : l'objet part de plus haut que l'écran. */
const HAUT = 185;

/** Par oreiller : un masque et deux bouchons qui tombent l'un après l'autre et rebondissent. */
export function KitNuit({ objet, oreiller, rang }: { objet: Objet; oreiller: Point; rang: number }) {
  const { x, y } = oreiller;
  const retard = rang * 0.07;
  return (
    <>
      <Tombe objet={objet} dessin={MASQUE} x={x + 2} y={y - 2} echelle={0.43} angle={-0.13} tours={0.9} retard={retard} rayon={11} />
      <Tombe objet={objet} dessin={BOUCHON} x={x + 16} y={y + 7} echelle={0.6} angle={0.9} tours={-1.6} retard={retard + 0.1} rayon={3.4} />
      <Tombe objet={objet} dessin={BOUCHON} x={x + 21.5} y={y + 3.5} echelle={0.6} angle={-0.5} tours={1.9} retard={retard + 0.17} rayon={3.4} />
    </>
  );
}

interface TombeProps {
  objet: Objet;
  dessin: SkPicture;
  x: number;
  y: number;
  echelle: number;
  /** Inclinaison une fois posé, et tours faits pendant la chute. */
  angle: number;
  tours: number;
  retard: number;
  rayon: number;
}

function Tombe({ objet: { arrive, part, sursaut }, dessin, x, y, echelle, angle, tours, retard, rayon }: TombeProps) {
  /** Hauteur au-dessus de l'oreiller ; négative tant qu'il n'est pas là. */
  const hauteur = useDerivedValue(() => {
    const [a, p] = [arrive.get(), part.get()];
    if (!present(a, p) || a <= retard) return -1;
    const envol = partie(p, retard * 0.8, 0.75 + retard * 0.8);
    if (envol >= 1) return -1;
    return chute(partie(a, retard, 0.62 + retard)) + envol * envol * envol * 1.15 + 0.1 * sursaut.get();
  });
  const lieu = useDerivedValue(() => {
    const h = hauteur.get();
    if (h < 0) return [{ translateX: LOIN }];
    return [{ translateX: x + 10 * h }, { translateY: y - HAUT * h }, { rotate: angle + tours * 2 * Math.PI * h }, { scale: echelle * (1 + 1.3 * h) }];
  });
  const ombre = useDerivedValue(() => {
    const h = hauteur.get();
    if (h < 0) return [{ translateX: LOIN }];
    return [{ translateX: x + 1 + 8 * h }, { translateY: y + 1.6 + 6 * h }, { scaleX: 1 + 0.9 * h }, { scaleY: 0.62 + 0.5 * h }];
  });
  const force = useDerivedValue(() => 0.42 * (1 - 0.75 * Math.min(1, Math.max(0, hauteur.get()))));
  return (
    <>
      <Group transform={ombre} opacity={force}>
        <Circle cx={0} cy={0} r={rayon} color="#2B2370" />
      </Group>
      <Group transform={lieu}>
        <Picture picture={dessin} />
      </Group>
    </>
  );
}
