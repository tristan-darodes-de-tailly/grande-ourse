import { Circle, Group, Line, Path, RadialGradient, Skia, Text, vec, type SkFont } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { borner, doux, partie, sortieDouce } from '@/dessin/calculs';
import { couleurs, voile } from '@/theme/couleurs';

/** Moments de l'allumage d'une étoile gagnée, en fraction de sa durée. */
export const ALLUMAGE = { approche: [0, 0.3], comete: [0.1, 0.42], impact: 0.42, nom: [0.5, 0.68], liens: [0.52, 0.74], recul: [0.8, 1] } as const;

const BRANCHES = Skia.PathBuilder.Make().moveTo(0, -1).quadTo(0.12, -0.12, 1, 0).quadTo(0.12, 0.12, 0, 1).quadTo(-0.12, 0.12, -1, 0).quadTo(-0.12, -0.12, 0, -1).close().build();
const RAYONS = (() => {
  const t = Skia.PathBuilder.Make();
  for (let i = 0; i < 16; i += 1) {
    const a = (i * Math.PI) / 8 + 0.2;
    const [r1, r2] = i % 2 ? [0.5, 0.78] : [0.42, 1];
    t.moveTo(Math.cos(a) * r1, Math.sin(a) * r1).lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
  }
  return t.build();
})();
const HALO = [voile(couleurs.lueur, 0.75), voile(couleurs.or, 0.32), voile(couleurs.or, 0)];

/** Où le nom se pose autour de son étoile, pour ne croiser ni un trait ni un voisin : au-dessus (-1) ou au-dessous (1). */
const COTES = [1, -1, 1, -1, 1, 1, -1] as const;

interface Commun {
  /** De 0 à 1 : la constellation de la carte s'éteint, il ne reste que les nuits voyagées. */
  ouverture: SharedValue<number>;
  /** De 0 à 1 : tout se rallume avant de rendre la carte. */
  depart: SharedValue<number>;
  /** De 0 à 1 : l'allumage de l'étoile gagnée. */
  gagne: SharedValue<number>;
}

interface AstreProps extends Commun {
  rang: number;
  x: number;
  y: number;
  /** Nom de la ville, absent si l'étoile est encore éteinte. */
  nom: string | null;
  nouvelle: boolean;
  police: SkFont | null;
  largeur: number;
  touchee: SharedValue<number>;
  pouls: SharedValue<number>;
  horloge: SharedValue<number>;
}

export function AstreDuCarnet({ rang, x, y, nom, nouvelle, police, largeur, ouverture, depart, gagne, touchee, pouls, horloge }: AstreProps) {
  const allumee = nom !== null;
  /** 1 : allumée ; 0 : éteinte, il n'en reste que le contour. */
  const feu = useDerivedValue(() => {
    const extinction = 1 - partie(ouverture.get(), 0.04 + rang * 0.035, 0.3 + rang * 0.035);
    const tenu = !allumee ? extinction : nouvelle ? Math.max(extinction, gagne.get() >= ALLUMAGE.impact ? 1 : 0) : 1;
    return Math.max(tenu, depart.get());
  });
  const battement = useDerivedValue(() => (touchee.get() === rang ? Math.sin(Math.PI * pouls.get()) : 0));
  const eclat = useDerivedValue(() => {
    if (!nouvelle || gagne.get() < ALLUMAGE.impact || depart.get() > 0) return 0;
    return 1 - sortieDouce(partie(gagne.get(), ALLUMAGE.impact, 0.72));
  });
  const etoile = useDerivedValue(() => {
    const gros = allumee ? 5 * partie(ouverture.get(), 0.3 + rang * 0.05, 0.5 + rang * 0.05) * (1 - depart.get()) : 0;
    const palpite = 1 + 0.13 * Math.sin(horloge.get() * 2.4 + rang * 1.7);
    return [{ rotate: 1.57 * battement.get() + 3.1 * eclat.get() }, { scale: Math.max(0.01, feu.get() * (13 + gros) * palpite + 15 * battement.get() + 34 * eclat.get()) }];
  });
  const halo = useDerivedValue(() => {
    const gros = allumee ? 16 * partie(ouverture.get(), 0.3 + rang * 0.05, 0.5 + rang * 0.05) * (1 - depart.get()) : 0;
    return [{ scale: Math.max(0.01, feu.get() * (22 + gros) + 34 * battement.get() + 120 * eclat.get()) }];
  });
  const contour = useDerivedValue(() => 0.75 * (1 - feu.get()));
  const creux = useDerivedValue(() => [{ scale: 9 + 7 * battement.get() }]);

  const l = police && nom ? police.getGlyphWidths(police.getGlyphIDs(nom)).reduce((s, v) => s + v, 0) : 0;
  const gauche = borner(x - l / 2, 12, largeur - 12 - l) - x;
  const base = (COTES[rang] ?? 1) > 0 ? 38 : -23;
  // Le nom s'écrit de gauche à droite.
  const ecrit = useDerivedValue(() => {
    const t = nouvelle ? partie(gagne.get(), ALLUMAGE.nom[0], ALLUMAGE.nom[1]) : partie(ouverture.get(), 0.42 + rang * 0.05, 0.62 + rang * 0.05);
    return Skia.XYWHRect(gauche - 4, base - 24, (l + 8) * t, 34);
  });
  const lisible = useDerivedValue(() => 1 - depart.get());

  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Group transform={halo}>
        <Circle cx={0} cy={0} r={1}>
          <RadialGradient c={vec(0, 0)} r={1} colors={HALO} positions={[0, 0.28, 1]} />
        </Circle>
      </Group>
      <Group transform={creux} opacity={contour}>
        <Path path={BRANCHES} style="stroke" strokeWidth={0.13} color={couleurs.acier} />
      </Group>
      <Group transform={etoile}>
        <Path path={BRANCHES} color={couleurs.lueur} />
      </Group>
      {police && nom ? (
        <Group clip={ecrit} opacity={lisible}>
          <Text text={nom} x={gauche} y={base} font={police} color={couleurs.creme} />
        </Group>
      ) : null}
      {nouvelle ? <Impact gagne={gagne} depart={depart} /> : null}
    </Group>
  );
}

/** L'étoile s'allume : un éclair, des rayons, deux ondes qui s'élargissent. */
function Impact({ gagne, depart }: Pick<Commun, 'gagne' | 'depart'>) {
  const t = useDerivedValue(() => partie(gagne.get(), ALLUMAGE.impact, 0.72));
  const present = useDerivedValue(() => (gagne.get() < ALLUMAGE.impact || depart.get() > 0 ? 0 : 1 - t.get()));
  const rayons = useDerivedValue(() => [{ scale: 20 + 105 * sortieDouce(t.get()) }]);
  const onde1 = useDerivedValue(() => 8 + 130 * sortieDouce(t.get()));
  const onde2 = useDerivedValue(() => 4 + 74 * sortieDouce(partie(t.get(), 0.15, 1)));
  return (
    <Group opacity={present}>
      <Group transform={rayons}>
        <Path path={RAYONS} style="stroke" strokeWidth={0.035} strokeCap="round" color={couleurs.or} />
      </Group>
      <Circle cx={0} cy={0} r={onde1} style="stroke" strokeWidth={3} color={couleurs.lueur} />
      <Circle cx={0} cy={0} r={onde2} style="stroke" strokeWidth={2} color={couleurs.or} />
    </Group>
  );
}

interface TraitProps extends Commun {
  rang: number;
  /** Départ et arrivée ; le trait doré se tire du premier vers le second. */
  de: { x: number; y: number };
  a: { x: number; y: number };
  allume: boolean;
  /** Un des bouts est l'étoile gagnée : le trait attend qu'elle s'allume. */
  nouveau: boolean;
}

export function Trait({ rang, de, a, allume, nouveau, ouverture, depart, gagne }: TraitProps) {
  const pale = useDerivedValue(() => 0.3 * partie(ouverture.get(), 0.1, 0.35) * (1 - depart.get()));
  const or = useDerivedValue(() => {
    const extinction = 1 - partie(ouverture.get(), 0.02 + rang * 0.03, 0.26 + rang * 0.03);
    const tenu = !allume ? extinction : nouveau && gagne.get() < ALLUMAGE.liens[0] ? extinction : 1;
    return 0.85 * Math.max(tenu, depart.get());
  });
  const bout = useDerivedValue(() => {
    const t = allume && nouveau && ouverture.get() > 0.5 && depart.get() === 0 ? doux(partie(gagne.get(), ALLUMAGE.liens[0], ALLUMAGE.liens[1])) : 1;
    return vec(de.x + (a.x - de.x) * t, de.y + (a.y - de.y) * t);
  });
  return (
    <>
      <Line p1={de} p2={a} color={couleurs.acier} strokeWidth={1.2} style="stroke" opacity={pale} />
      <Line p1={de} p2={bout} color={couleurs.or} strokeWidth={1.8} style="stroke" strokeCap="round" opacity={or} />
    </>
  );
}
