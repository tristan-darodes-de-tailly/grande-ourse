import { Circle, Group, LinearGradient, Path, RadialGradient, Rect, Skia, vec, type SkPath } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { interpolateColor, useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { borner, hasard, partie } from '@/dessin/calculs';
import type { Nuit } from '@/domaine/calendrier';
import { phaseDeLaLune } from '@/domaine/lune';
import { couleurs, voile } from '@/theme/couleurs';

/** Quatre teintes du zénith à l'horizon : fin d'après-midi, crépuscule, nuit. */
const TEINTES = [
  ['#4A74C9', '#1F2D66', couleurs.nuit],
  ['#86A6E6', '#4F3E80', '#141D4A'],
  ['#F6CFA8', '#C4687C', '#22306A'],
  ['#F9B489', '#F4A26C', '#4A3568'],
] as const;

export const CIEL_DU_SOIR = TEINTES.map((t) => t[0]) as [string, string, string, string];

const NOMBRE = 90;
function etoiles(largeur: number, horizon: number, graine: number): SkPath {
  const tirer = hasard(graine);
  const t = Skia.PathBuilder.Make();
  for (let i = 0; i < NOMBRE; i += 1) t.addCircle(tirer() * largeur, tirer() * horizon, 0.6 + tirer() ** 3 * 1.8);
  return t.build();
}

/** `obscurite` : 0 en fin d'après-midi, 1 au crépuscule, 2 en pleine nuit. */
export function Ciel({ largeur, horizon, obscurite, horloge }: { largeur: number; horizon: number; obscurite: SharedValue<number>; horloge: SharedValue<number> }) {
  const teintes = useDerivedValue(() => TEINTES.map((t) => interpolateColor(obscurite.get(), [0, 1, 2], [...t])));
  const [calmes, vives] = useMemo(() => [etoiles(largeur, horizon, 11), etoiles(largeur, horizon, 12)], [horizon, largeur]);
  const calme = useDerivedValue(() => 0.8 * partie(obscurite.get(), 0.7, 1.5));
  const vive = useDerivedValue(() => {
    const o = partie(obscurite.get(), 1, 1.9);
    return o === 0 ? 0 : o * (0.75 + 0.25 * Math.sin(horloge.get() * 2.1));
  });
  return (
    <>
      <Rect x={0} y={0} width={largeur} height={horizon + 2}>
        <LinearGradient start={vec(0, horizon * 0.25)} end={vec(0, horizon)} colors={teintes} positions={[0, 0.35, 0.8, 1]} />
      </Rect>
      <Path path={calmes} color={couleurs.creme} opacity={calme} />
      <Path path={vives} color={couleurs.lueur} opacity={vive} />
    </>
  );
}

const R = 33;
/** La part éclairée du disque, d'après la phase de cette nuit-là. */
function partEclairee(nuit: Nuit): SkPath {
  const { eclairee, croissante } = phaseDeLaLune(nuit.annee, nuit.mois, nuit.jour);
  // Le bord de l'ombre est une demi-ellipse : creuse pour un croissant, bombée pour une lune gibbeuse.
  const k = 1 - 2 * eclairee;
  const cote = croissante ? 1 : 0;
  const ombre = k > 0 ? 1 - cote : cote;
  return Skia.Path.MakeFromSVGString(`M0 ${-R}A${R} ${R} 0 0 ${cote} 0 ${R}A${Math.max(0.01, Math.abs(k) * R)} ${R} 0 0 ${ombre} 0 ${-R}Z`) ?? Skia.Path.Make();
}

interface LuneProps {
  nuits: readonly Nuit[];
  /** Position sur la réglette, en nuits ; fractionnaire pendant le geste. */
  position: SharedValue<number>;
  obscurite: SharedValue<number>;
  largeur: number;
  haut: number;
  horizon: number;
}

/** Chaque nuit a sa lune : elle se couche à gauche quand on change de date, et la suivante se lève à droite avec sa phase. */
export function Lune({ nuits, position, obscurite, largeur, haut, horizon }: LuneProps) {
  const phases = useMemo(() => nuits.map(partEclairee), [nuits]);
  const halos = useMemo(() => nuits.map((n) => 0.35 + 0.65 * phaseDeLaLune(n.annee, n.mois, n.jour).eclairee), [nuits]);
  const derniere = nuits.length - 1;
  const lieu = useDerivedValue(() => {
    const p = borner(position.get(), 0, derniere);
    const nuit = Math.round(p);
    const ecart = (p - nuit) * 2;
    const x = largeur * (0.5 + 0.3 * (nuit / Math.max(1, derniere)));
    const dehors = ecart > 0 ? x + R + 10 : largeur - x + R + 10;
    return [{ translateX: x - ecart * dehors }, { translateY: haut + ecart * ecart * (horizon - haut) * 0.62 }, { rotate: 0.35 - ecart * 0.5 }];
  });
  const phase = useDerivedValue(() => phases[Math.round(borner(position.get(), 0, derniere))] ?? Skia.Path.Make());
  const halo = useDerivedValue(() => (halos[Math.round(borner(position.get(), 0, derniere))] ?? 0.5) * (0.35 + 0.65 * borner(obscurite.get())));
  const disque = useDerivedValue(() => 0.16 + 0.5 * borner(obscurite.get()));
  return (
    <Group transform={lieu}>
      <Circle cx={0} cy={0} r={R * 3.3} opacity={halo}>
        <RadialGradient c={vec(0, 0)} r={R * 3.3} colors={[voile(couleurs.lueur, 0.6), voile(couleurs.lueur, 0.16), voile(couleurs.lueur, 0)]} positions={[0, 0.45, 1]} />
      </Circle>
      <Circle cx={0} cy={0} r={R} color="#39406F" opacity={disque} />
      <Path path={phase} color="#FFF8E6" />
      <Group clip={phase}>
        <Path path={MERS} color="#E8DAC0" />
      </Group>
    </Group>
  );
}
const MERS = Skia.PathBuilder.Make().addCircle(-12, -9, 7).addCircle(6, -15, 4).addCircle(10, 6, 8).addCircle(-9, 14, 5).addCircle(21, -5, 3).addCircle(-22, 4, 3).build();
