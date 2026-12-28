import { Circle, Group, Image, Path, RadialGradient, Skia, vec, type SkPath } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { hasard, partie, rebond, sortieDouce } from '@/dessin/calculs';
import type { Plan } from '@/dessin/villes';
import { HAUT, LARGE } from '@/dessin/villes/crayon';
import type { Ville } from '@/domaine/destinations';
import { couleurs, voile } from '@/theme/couleurs';

import { DUREES } from '../contrat';

/** Convertit des secondes de passage en fraction d'entrée. */
export const s = (secondes: number) => {
  'worklet';
  return secondes / DUREES.plongee;
};

/** Décalage au doigt : le premier plan bouge trois fois plus que le lointain. */
export const PARALLAXE = [0.19, 0.38, 0.57] as const;
const LEVER = [
  [0.6, 1.35],
  [0.74, 1.55],
  [0.9, 1.75],
] as const;

interface PlanProps {
  plan: Plan;
  profondeur: 0 | 1 | 2;
  entree: SharedValue<number>;
  doigt: SharedValue<number>;
  horloge: SharedValue<number>;
  largeur: number;
  horizon: number;
  echelle: number;
  socle: string;
  reduit: boolean;
  children?: ReactNode;
}

/** Un plan de la ville : il se lève derrière l'horizon, se décale au doigt, et ses fenêtres s'allument lot par lot. */
export function PlanDeVille({ plan, profondeur, entree, doigt, horloge, largeur, horizon, echelle, socle, reduit, children }: PlanProps) {
  const [debut, fin] = LEVER[profondeur];
  const part = PARALLAXE[profondeur];
  const place = useDerivedValue(() => {
    const leve = reduit ? 1 : rebond(partie(entree.get(), s(debut), s(fin)), 1.15);
    return [{ translateX: largeur / 2 + doigt.get() * part }, { translateY: horizon + (1 - leve) * HAUT * 1.12 * echelle }, { scale: echelle }];
  });
  return (
    <Group transform={place}>
      <Path path={SOCLE} color={socle} />
      <Image image={plan.image} x={-LARGE} y={-HAUT} width={LARGE * 2} height={HAUT} fit="fill" />
      {plan.lots.map((lot, i) => (
        <Fenetres key={i} lot={lot} rang={i * 3 + profondeur} pale={profondeur === 0} entree={entree} horloge={horloge} />
      ))}
      {children}
    </Group>
  );
}
// Sous le plan, de quoi rester plein quand le rebond le soulève.
const SOCLE = Skia.Path.Rect(Skia.XYWHRect(-LARGE, -1, LARGE * 2, 46));

function Fenetres({ lot, rang, pale, entree, horloge }: { lot: SkPath; rang: number; pale: boolean; entree: SharedValue<number>; horloge: SharedValue<number> }) {
  const veille = rang % 7 === 4;
  const opacite = useDerivedValue(() => {
    const t = partie(entree.get(), s(1.15 + rang * 0.045), s(1.27 + rang * 0.045));
    // Une ampoule hésite avant de tenir.
    const allume = t < 0.35 ? t * 2 : t < 0.55 ? 0.25 : t;
    const vie = veille && t >= 1 ? 0.72 + 0.28 * Math.sin(horloge.get() * 0.9 + rang) : 1;
    return allume * vie * (pale ? 0.75 : 1);
  });
  return <Path path={lot} color={rang % 4 === 1 ? '#FFE3A0' : couleurs.or} opacity={opacite} />;
}

const NOMBRE_D_ETOILES = 58;
function champ(largeur: number, hauteur: number) {
  const tirer = hasard(42);
  const points = Skia.PathBuilder.Make();
  const traits = Skia.PathBuilder.Make();
  for (let i = 0; i < NOMBRE_D_ETOILES * 2; i += 1) {
    const x = tirer() * (largeur + 60) - 30;
    const y = tirer() * hauteur * 2 - hauteur;
    points.addCircle(x, y, 0.6 + tirer() ** 3 * 1.7);
    traits.moveTo(x, y).lineTo(x, y - 40 - tirer() * 120);
  }
  return { points: points.build(), traits: traits.build() };
}

const champs = new Map<string, ReturnType<typeof champ>>();
function champDe(largeur: number, hauteur: number) {
  const cle = `${largeur}x${hauteur}`;
  const connu = champs.get(cle) ?? champ(largeur, hauteur);
  champs.set(cle, connu);
  return connu;
}

/** Les étoiles : elles filent en traits quand la fiche monte. */
export function CielEtoile({ largeur, hauteur, entree, doigt, fiche }: { largeur: number; hauteur: number; entree: SharedValue<number>; doigt: SharedValue<number>; fiche: SharedValue<number> }) {
  const { points, traits } = champDe(largeur, hauteur);
  const lieu = useDerivedValue(() => [{ translateX: doigt.get() * 0.04 }, { translateY: fiche.get() * hauteur * 0.8 + (1 - sortieDouce(partie(entree.get(), s(0.5), s(1.6)))) * -160 }]);
  const filent = useDerivedValue(() => Math.sin(Math.PI * Math.min(1, Math.max(0, fiche.get()))) * 0.85);
  return (
    <Group transform={lieu}>
      <Path path={points} color={couleurs.creme} opacity={0.85} />
      <Path path={traits} style="stroke" strokeWidth={1.5} strokeCap="round" color={couleurs.lueur} opacity={filent} />
    </Group>
  );
}

export function Lune({ x, y, horizon, entree, doigt, fiche }: { x: number; y: number; horizon: number; entree: SharedValue<number>; doigt: SharedValue<number>; fiche: SharedValue<number> }) {
  const lieu = useDerivedValue(() => {
    const t = sortieDouce(partie(entree.get(), s(0.75), s(2)));
    return [{ translateX: x + doigt.get() * 0.06 - 46 * (1 - t) }, { translateY: horizon + (y - horizon) * t - fiche.get() * 40 }, { scale: 1 - 0.3 * fiche.get() }];
  });
  return (
    <Group transform={lieu}>
      <Circle cx={0} cy={0} r={120}>
        <RadialGradient c={vec(0, 0)} r={120} colors={[voile(couleurs.creme, 0.42), voile(couleurs.aube, 0.13), voile(couleurs.aube, 0)]} positions={[0, 0.45, 1]} />
      </Circle>
      <Circle cx={0} cy={0} r={34} color="#FBF3DF" />
      <Path path={MERS} color="#E4D3BC" />
    </Group>
  );
}
const MERS = Skia.PathBuilder.Make().addCircle(-12, -9, 7).addCircle(6, -15, 4).addCircle(9, 6, 9).addCircle(-9, 14, 5).addCircle(20, -6, 3).build();

/** Reflets sur l'eau : trois nappes de traits qui glissent l'une contre l'autre. */
const REFLETS = [0, 1, 2].map((nappe) => {
  const tirer = hasard(500 + nappe);
  const trace = Skia.PathBuilder.Make();
  for (let i = 0; i < 26; i += 1) {
    const y = 5 + tirer() ** 1.4 * 80;
    const x = (tirer() - 0.5) * 2 * LARGE;
    const l = 6 + tirer() * (10 + y * 0.45);
    trace.moveTo(x - l / 2, y).lineTo(x + l / 2, y);
  }
  return trace.build();
});

export function Reflets({ horloge, entree }: { horloge: SharedValue<number>; entree: SharedValue<number> }) {
  return (
    <>
      {REFLETS.map((trace, i) => (
        <Nappe key={i} trace={trace} rang={i} horloge={horloge} entree={entree} />
      ))}
    </>
  );
}
function Nappe({ trace, rang, horloge, entree }: { trace: SkPath; rang: number; horloge: SharedValue<number>; entree: SharedValue<number> }) {
  const lieu = useDerivedValue(() => [{ translateX: 9 * Math.sin(horloge.get() * (0.7 + rang * 0.23) + rang * 2) }]);
  const opacite = useDerivedValue(() => partie(entree.get(), s(1.3), s(1.9)) * (0.42 + 0.26 * Math.sin(horloge.get() * (1.1 + rang * 0.4) + rang)));
  return (
    <Group transform={lieu} opacity={opacite}>
      <Path path={trace} style="stroke" strokeWidth={1.7} strokeCap="round" color={rang === 1 ? couleurs.aube : couleurs.or} />
    </Group>
  );
}

/** Teintes du ciel, du zénith à l'horizon. */
export const CIELS: Record<Ville, readonly [string, string, string, string]> = {
  vienne: [couleurs.nuit, couleurs.indigo, '#5A3566', '#D98684'],
  berlin: [couleurs.nuit, '#1B2F66', '#43407F', '#A888B8'],
  venise: [couleurs.nuit, '#1F2A5E', '#6B3C66', '#F0A07C'],
  rome: [couleurs.nuit, couleurs.indigo, '#653556', '#EE9A72'],
  barcelone: [couleurs.nuit, '#1C3068', '#5C3A6E', '#F2A7A0'],
  copenhague: [couleurs.nuit, '#19346A', '#3E4A86', '#9FA0CE'],
  prague: [couleurs.nuit, couleurs.indigo, '#523161', '#CE7F8E'],
};
