import { Group, Path, Picture, Rect, Skia, type SkFont } from '@shopify/react-native-skia';
import { useMemo, type ReactNode } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { borner } from '@/dessin/calculs';
import { usePolice } from '@/dessin/gare/police';
import type { Ville } from '@/domaine/destinations';
import { placesPrises, planDeVoiture } from '@/domaine/voitures';
import { couleurs } from '@/theme/couleurs';

import { Montrer } from '../train/Montrer';
import { enregistrer } from '../train/pinceau';
import type { Camera, Transformation } from './camera';
import { CONFORTS, LARGE, LONG, PAS, SOUFFLET } from './geometrie';
import { Lit } from './Lit';
import type { Literie } from './literies';
import { BORD, HAUT_DU_SOL, LOCO, LONG_DU_SOL, contoursLibres, dessinerLocomotive, dessinerSol, dessinerSoufflet, dessinerToit, dessinerVoiture } from './plan';

interface Props {
  ville: Ville;
  nuit: string;
  camera: Camera;
  /** Du repère du train à l'écran : `useRepere`, ou une version composée avec un passage. */
  repere: SharedValue<Transformation>;
  literies: readonly Literie[];
  horloge: SharedValue<number>;
  /** 0 vu du quai, 1 vu de dessus : la largeur du train et du sol se déploie. Absent : vu de dessus. */
  deploye?: SharedValue<number>;
  /** 0 toits fermés, 1 le toit de la voiture sous la caméra s'ouvre. Absent : ouvert. */
  ouvert?: SharedValue<number>;
  /** Ce qui bouge avec le train sans être vu de dessus : son profil, pendant la bascule. */
  profil?: ReactNode;
  /**
   * Dessiné par-dessus les lits, dans le repère du train. Pour poser un objet dans une voiture :
   * `<Group transform={[{ translateY: hautDeVoiture(confort) }]}>`, puis les coordonnées de `lieuDe`.
   */
  children?: ReactNode;
}

const enregistrerFixes = () => ({
  sol: enregistrer(-BORD, HAUT_DU_SOL, LARGE + 2 * BORD, LONG_DU_SOL, dessinerSol),
  loco: enregistrer(0, 0, LARGE, LOCO, dessinerLocomotive),
  soufflet: enregistrer(0, 0, LARGE, SOUFFLET, dessinerSoufflet),
});
let fixesFaits: ReturnType<typeof enregistrerFixes> | null = null;
const dessinsFixes = () => (fixesFaits ??= enregistrerFixes());

const enregistrerVoitures = (ville: Ville, nuit: string, chiffres: SkFont | null, grands: SkFont | null) =>
  CONFORTS.map((c) => {
    const prises = placesPrises(ville, nuit, c);
    return {
      confort: c,
      interieur: enregistrer(0, 0, LARGE, LONG, (p) => dessinerVoiture(p, c, prises, chiffres)),
      toit: enregistrer(0, 0, LARGE, LONG, (p) => dessinerToit(p, planDeVoiture(c).voiture, grands)),
      libres: contoursLibres(c, prises),
    };
  });
let voituresFaites: { cle: string; dessins: ReturnType<typeof enregistrerVoitures> } | null = null;

/**
 * Les dessins des voitures. Les derniers faits sont gardés : la scène suivante montre le même train et le reprend
 * à l'instant, chiffres compris, sans attendre sa police ni figer le passage.
 */
function dessinsDesVoitures(ville: Ville, nuit: string, chiffres: SkFont | null, grands: SkFont | null) {
  const cle = `${ville}|${nuit}`;
  if (voituresFaites?.cle === cle) return voituresFaites.dessins;
  const dessins = enregistrerVoitures(ville, nuit, chiffres, grands);
  if (chiffres && grands) voituresFaites = { cle, dessins };
  return dessins;
}

/** Vrai si ce train est déjà dessiné, chiffres compris. */
export const trainDejaDessine = (ville: Ville, nuit: string) => voituresFaites?.cle === `${ville}|${nuit}`;

/** Le train vu de dessus : la locomotive, les trois voitures, leurs places et leurs toits. */
export function TrainDessus({ ville, nuit, camera, repere, literies, horloge, deploye, ouvert, profil, children }: Props) {
  const chiffres = usePolice(12);
  const grands = usePolice(60);
  const fixes = useMemo(() => dessinsFixes(), []);
  const voitures = useMemo(() => dessinsDesVoitures(ville, nuit, chiffres, grands), [chiffres, grands, nuit, ville]);
  const largeur = useDerivedValue(() => [{ scaleX: deploye ? deploye.get() : 1 }]);

  return (
    <Group transform={repere}>
      <Group transform={largeur}>
        <Picture picture={fixes.sol} />
        <Group transform={AVANT}>
          <Picture picture={fixes.loco} />
        </Group>
        {CONFORTS.map((c, i) => (
          <Group key={c} transform={[{ translateY: i * PAS - SOUFFLET }]}>
            <Picture picture={fixes.soufflet} />
          </Group>
        ))}
        {voitures.map((v, i) => (
          <Voiture key={v.confort} rang={i} camera={camera} ouvert={ouvert} interieur={v.interieur} toit={v.toit}>
            <Penombre literies={literies} />
            <Libres contours={v.libres} horloge={horloge} />
          </Voiture>
        ))}
        {literies.map((l, i) => (
          <Lit key={i} literie={l} rang={i} />
        ))}
        {children}
      </Group>
      {profil}
    </Group>
  );
}
const AVANT = [{ translateY: -LOCO - SOUFFLET }];

type Dessin = ReturnType<typeof enregistrer>;

const MOITIES = [Skia.XYWHRect(0, 0, LARGE / 2, LONG), Skia.XYWHRect(LARGE / 2, 0, LARGE / 2, LONG)] as const;

/** Une voiture ; son toit se replie des deux côtés quand la caméra arrive au-dessus d'elle. */
function Voiture({ rang, camera, ouvert, interieur, toit, children }: { rang: number; camera: Camera; ouvert?: SharedValue<number>; interieur: Dessin; toit: Dessin; children: ReactNode }) {
  const { voiture } = camera;
  const ouverture = useDerivedValue(() => borner(1.9 - 2.6 * Math.abs(voiture.get() - rang)) * (ouvert ? ouvert.get() : 1));
  const dedans = useDerivedValue(() => ouverture.get() > 0);
  const gauche = useDerivedValue(() => [{ scaleX: 1 - ouverture.get() }]);
  const droite = useDerivedValue(() => [{ translateX: LARGE }, { scaleX: 1 - ouverture.get() }, { translateX: -LARGE }]);
  return (
    <Group transform={[{ translateY: rang * PAS }]}>
      <Montrer si={dedans}>
        <Picture picture={interieur} />
        {children}
      </Montrer>
      <Group transform={gauche}>
        <Group clip={MOITIES[0]}>
          <Picture picture={toit} />
        </Group>
      </Group>
      <Group transform={droite}>
        <Group clip={MOITIES[1]}>
          <Picture picture={toit} />
        </Group>
      </Group>
    </Group>
  );
}

/** Dès qu'une liseuse s'allume, le reste de la voiture passe en veilleuse. */
function Penombre({ literies }: { literies: readonly Literie[] }) {
  const ouvertures = useMemo(() => literies.map((l) => l.ouverture), [literies]);
  const opacite = useDerivedValue(() => {
    let plus = 0;
    for (const o of ouvertures) plus = Math.max(plus, o.get());
    return 0.46 * plus;
  });
  return <Rect x={0} y={0} width={LARGE} height={LONG} color={couleurs.nuit} opacity={opacite} />;
}

function Libres({ contours, horloge }: { contours: ReturnType<typeof contoursLibres>; horloge: SharedValue<number> }) {
  const eclat = useDerivedValue(() => 0.72 + 0.28 * Math.sin(horloge.get() * 2.4));
  return <Path path={contours} style="stroke" strokeWidth={2.4} color={couleurs.or} opacity={eclat} />;
}
