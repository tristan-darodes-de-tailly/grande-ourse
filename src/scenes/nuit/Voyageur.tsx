import { Circle, Group, Path, Picture } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { borner, doux, melanger, partie, rebond } from '@/dessin/calculs';
import { moment } from '@/dessin/gare/temps';
import { ALLURES, bras, dessinerBallon, jambe } from '@/dessin/gare/voyageurs';
import { enregistrer } from '@/dessin/train/pinceau';

/** Part de la présence passée à marcher ; le reste sert à poser la valise. */
const MARCHE = 0.86;
/** Distance parcourue par un cycle de deux pas, rapportée à la longueur des jambes. */
const FOULEE = 1.75;

interface Props {
  rang: number;
  /** 0 hors champ, 1 à sa place, valise posée. */
  presence: SharedValue<number>;
  /** 1 tourné vers la droite, -1 vers la gauche. */
  sens: SharedValue<number>;
  /** Passage vers la voiture : on monte dans le train. */
  sortie: SharedValue<number>;
  horloge: SharedValue<number>;
  x: number;
  sol: number;
  porte: number;
  bordDuQuai: number;
  taille: number;
}

/** Un voyageur entre par la gauche, marche jusqu'à sa place et pose sa valise. Tout se déduit de sa présence. */
export function Voyageur({ rang, presence, sens, sortie, horloge, x, sol, porte, bordDuQuai, taille }: Props) {
  const allure = ALLURES[rang] ?? ALLURES[0];
  const dessins = useMemo(
    () => ({
      corps: enregistrer(-40, -140, 80, 140, allure.corps),
      valise: enregistrer(-30, -50, 60, 60, allure.valise),
      ballon: rang === 3 ? enregistrer(-24, -90, 48, 96, dessinerBallon) : null,
      jambe: jambe(allure.hanche),
      bras: bras(allure.bras),
    }),
    [allure, rang],
  );

  const pas = useDerivedValue(() => {
    const v = partie(presence.get(), 0, MARCHE);
    // Seuls montent ceux qui sont sur le quai.
    const monte = v > 0 ? doux(moment(sortie.get(), 'montee')) : 0;
    const depart = -60 * taille;
    const place = depart + (x - depart) * (1 - (1 - v) ** 1.5);
    // Un absent est loin de la toile : juste au bord, le rideau qui repart le ramènerait à l'écran.
    const ici = v > 0 ? melanger(place, porte, monte) : -100000;
    // Les pieds suivent le sol : l'angle des jambes vient de la distance, pas du temps.
    const enMarche = Math.max(v < 1 ? borner((1 - v) * 7) : 0, borner(4 * monte * (1 - monte) * 1.6));
    return { x: ici, monte, enMarche, phase: (ici / (allure.hanche * taille * FOULEE)) * Math.PI * 2 };
  });
  const corps = useDerivedValue(() => {
    const { x: ici, monte, enMarche, phase } = pas.get();
    const regard = monte > 0 && monte < 1 ? (porte < x ? -1 : 1) : sens.get();
    return [
      { translateX: ici },
      { translateY: melanger(sol, bordDuQuai, monte) - Math.abs(Math.cos(phase)) * 3.4 * enMarche * taille },
      // Sur le marchepied, il se tourne vers la porte et disparaît dans l'embrasure.
      { scaleX: taille * regard * (1 - 0.1 * monte) * (1 - partie(monte, 0.86, 1)) },
      { scaleY: taille * (1 - 0.1 * monte) },
    ];
  });
  const jambeProche = useDerivedValue(() => [{ translateY: -allure.hanche }, { rotate: 0.52 * Math.sin(pas.get().phase) * pas.get().enMarche + 0.05 }]);
  const jambeLoin = useDerivedValue(() => [{ translateY: -allure.hanche }, { rotate: -0.52 * Math.sin(pas.get().phase) * pas.get().enMarche - 0.05 }]);
  const pose = useDerivedValue(() => rebond(partie(presence.get(), MARCHE, 1), 2.4) * (1 - partie(sortie.get(), 0.5, 0.55)));
  const brasPorteur = useDerivedValue(() => {
    const { phase, enMarche } = pas.get();
    return [{ translateX: allure.epaule.x }, { translateY: allure.epaule.y }, { rotate: -0.34 * (1 - pose.get()) - 0.12 * Math.sin(phase) * enMarche }];
  });
  // Portée au bout du bras, la valise se balance ; posée, elle passe devant et s'écrase un peu en touchant le sol.
  const main = { x: allure.epaule.x + allure.bras * 0.34, y: allure.epaule.y + allure.bras };
  const valise = useDerivedValue(() => {
    const { phase, enMarche } = pas.get();
    const p = pose.get();
    const ecrase = p > 1 ? (p - 1) * 1.6 : 0;
    return [
      { translateX: melanger(main.x + 5 * Math.sin(phase) * enMarche, 15 + allure.largeurDeValise, p) },
      { translateY: melanger(Math.min(-5, main.y + 34), 0, borner(p)) },
      { rotate: 0.12 * Math.sin(phase) * enMarche },
      { scaleX: 1 + ecrase },
      { scaleY: 1 - ecrase },
    ];
  });
  const ballon = useDerivedValue(() => [{ translateX: -9 }, { translateY: -34 }, { rotate: 0.07 * Math.sin(horloge.get() * 1.3) - 0.34 * pas.get().enMarche }]);

  return (
    <Group transform={corps}>
      <Group transform={OMBRE}>
        <Circle cx={0} cy={0} r={26} color="#1A143055" />
      </Group>
      {dessins.ballon ? (
        <Group transform={ballon}>
          <Picture picture={dessins.ballon} />
        </Group>
      ) : null}
      <Group transform={jambeLoin}>
        <Path path={dessins.jambe.jambe} color={allure.pantalonLoin} />
        <Path path={dessins.jambe.pied} color="#10132C" />
      </Group>
      <Group transform={jambeProche}>
        <Path path={dessins.jambe.jambe} color={allure.pantalon} />
        <Path path={dessins.jambe.pied} color="#171A38" />
      </Group>
      <Picture picture={dessins.corps} />
      <Group transform={valise}>
        <Picture picture={dessins.valise} />
      </Group>
      <Group transform={brasPorteur}>
        <Path path={dessins.bras} color={allure.manche} />
      </Group>
    </Group>
  );
}
const OMBRE = [{ scaleY: 0.16 }];
