import { Group, Path, Picture, RoundedRect, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { doux, melanger, partie, rebond } from '../calculs';
import { enregistrer } from '../train/pinceau';
import { dessinerPlateau, tasse } from './dessins';
import { PLATEAU, largeurDePlateau, type PoseDePlateau } from './lieux';
import { LOIN, balancer, present, type Objet } from './temps';

const VOLUTE = Skia.Path.MakeFromSVGString('M0 0C-9 -8 9 -15 1 -25C-6 -33 7 -38 2 -46') ?? Skia.Path.Make();
const PAR_TASSE = 2;

/** Le plateau arrive par l'allée, tenu en l'air, puis se pose sur la tablette. */
export function Plateau({ objet, pose, horloge }: { objet: Objet; pose: PoseDePlateau; horloge: SharedValue<number> }) {
  const { arrive, part, sursaut } = objet;
  const { x, y, porte, couverts, echelle } = pose;
  const l = largeurDePlateau(couverts);
  const cote = Math.sign(porte.x - x);
  const dessin = useMemo(() => enregistrer(-l / 2 - 4, -PLATEAU.h / 2, l + 8, PLATEAU.h, (p) => dessinerPlateau(p, couverts)), [couverts, l]);

  /** 1 quand on le porte, 0 une fois posé. */
  const porte1 = useDerivedValue(() => Math.max(1 - doux(partie(arrive.get(), 0.5, 0.72)), doux(partie(part.get(), 0, 0.45)), 0.35 * sursaut.get()));
  const lieu = useDerivedValue(() => {
    const [a, p] = [arrive.get(), part.get()];
    if (!present(a, p)) return [{ translateX: LOIN }];
    const loin = 1 - rebond(partie(a, 0, 0.6), 0.9);
    // Pour repartir, il prend son élan vers la fenêtre.
    const fuite = partie(p, 0.1, 1);
    const recul = fuite * fuite * (2.2 * fuite - 1.2);
    return [{ translateX: x + (porte.x - x) * (loin + recul) }, { translateY: melanger(y, porte.y, loin) }, { scale: echelle }];
  });
  const penche = useDerivedValue(() => {
    const h = porte1.get();
    return [{ translateY: -16 * h }, { rotate: cote * (0.16 * h + 0.1 * balancer(partie(arrive.get(), 0.6, 1), 2)) + 0.1 * Math.sin(sursaut.get() * 12) * sursaut.get() }, { scale: 1 + 0.42 * h }];
  });
  const ombre = useDerivedValue(() => [{ translateX: 3 + 10 * porte1.get() }, { translateY: 5 + 26 * porte1.get() }, { scale: 1 + 0.15 * porte1.get() }]);

  return (
    <Group transform={lieu}>
      <Group transform={ombre}>
        <RoundedRect x={-l / 2} y={-PLATEAU.h / 2} width={l} height={PLATEAU.h} r={9} color="#0B102680" />
      </Group>
      <Group transform={penche}>
        <Picture picture={dessin} />
        {Array.from({ length: couverts * PAR_TASSE }, (_, i) => (
          <Volute key={i} rang={i} {...tasse(couverts, Math.floor(i / PAR_TASSE))} objet={objet} horloge={horloge} />
        ))}
      </Group>
    </Group>
  );
}

/** Une volute de vapeur : elle monte de la tasse, s'élargit et se dissipe. */
function Volute({ rang, x, y, objet: { arrive, part }, horloge }: { rang: number; x: number; y: number; objet: Objet; horloge: SharedValue<number> }) {
  const temps = useDerivedValue(() => (present(arrive.get(), part.get()) ? (horloge.get() * 0.38 + rang / PAR_TASSE) % 1 : 0));
  const lieu = useDerivedValue(() => {
    const t = temps.get();
    return [{ translateX: x + 4 * Math.sin(t * 5 + rang * 2.1) }, { translateY: y - 2 - 38 * t }, { scaleX: (rang % 2 ? -1 : 1) * (0.55 + 0.75 * t) }, { scaleY: 0.45 + 0.65 * t }];
  });
  const opacite = useDerivedValue(() => 0.95 * Math.sin(Math.PI * temps.get()) * partie(arrive.get(), 0.6, 0.9) * (1 - partie(part.get(), 0, 0.2)));
  return (
    <Group transform={lieu} opacity={opacite}>
      {/* Un cerne bleu la détache aussi bien de l'oreiller blanc que du sol sombre. */}
      <Path path={VOLUTE} style="stroke" strokeWidth={10.5} strokeCap="round" color="#6F83C4" />
      <Path path={VOLUTE} style="stroke" strokeWidth={6} strokeCap="round" color="#FFFFFF" />
    </Group>
  );
}
