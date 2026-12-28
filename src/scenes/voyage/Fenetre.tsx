import { Canvas, Circle, ColorMatrix, Group, Image, LinearGradient, Path, RadialGradient, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { doux, hasard, melanger, partie } from '@/dessin/calculs';
import { MOTIF, preparerLePaysage, type BandePrete } from '@/dessin/paysage';
import type { Plan } from '@/dessin/villes';
import { HAUT, LARGE } from '@/dessin/villes/crayon';
import type { Ville } from '@/domaine/destinations';
import type { PhaseDeLune } from '@/domaine/lune';
import { couleurs, voile } from '@/theme/couleurs';

import { CIELS } from './ciel';
import { croissantDeLune } from './lune';
import { RELIEF } from './relief';

/** Points parcourus au bord de la voie, de Paris à l'arrivée : ce qui passe devant la vitre en suit une fraction. */
export const COURSE = 10400;

export interface Valeurs {
  /** Position du train sur la ligne, de 0 à 1. */
  part: SharedValue<number>;
  ciel: SharedValue<{ nuit: number; aube: number; crepuscule: number; clarte: number }>;
  avancement: SharedValue<number>;
  horloge: SharedValue<number>;
  /** Points par seconde au bord de la voie ; négative quand on remonte le temps. */
  vitesse: SharedValue<number>;
}

interface Props extends Valeurs {
  ville: Ville;
  largeur: number;
  hauteur: number;
  lune: PhaseDeLune;
  /** Les trois plans de la ville d'arrivée, dessinés un peu après l'ouverture de la scène. */
  plans: readonly [Plan, Plan, Plan] | null;
  echelle: number;
  /** Position des gares sur la ligne : un quai y passe devant la vitre. */
  gares: readonly number[];
}

function etoiles(largeur: number, hauteur: number) {
  const tirer = hasard(271);
  const [fines, vives] = [Skia.PathBuilder.Make(), Skia.PathBuilder.Make()];
  for (let i = 0; i < 90; i += 1) {
    const r = 0.5 + tirer() ** 3 * 1.6;
    (i % 5 ? fines : vives).addCircle(tirer() * (largeur + 80) - 40, tirer() ** 1.3 * hauteur, i % 5 ? r : r + 0.5);
  }
  return { fines: fines.build(), vives: vives.build() };
}

/** Traits de vitesse, au bord de la voie. */
function filets(largeur: number, hauteur: number) {
  const tirer = hasard(88);
  const t = Skia.PathBuilder.Make();
  for (let i = 0; i < 26; i += 1) {
    const y = hauteur * (0.5 + 0.5 * tirer());
    const x = tirer() * largeur;
    t.moveTo(x, y).lineTo(x + 60 + tirer() * 150, y);
  }
  return t.build();
}

/** Tout ce qu'on voit par la vitre. */
export const Fenetre = memo(function Fenetre({ ville, largeur: l, hauteur: h, lune, plans, echelle, gares, part, ciel, avancement, horloge, vitesse }: Props) {
  const bandes = preparerLePaysage();
  const champ = useMemo(() => etoiles(l, h * 0.8), [h, l]);
  const traits = useMemo(() => filets(l, h), [h, l]);
  const eclairee = useMemo(() => croissantDeLune(lune.age, 21), [lune.age]);

  const nuit = useDerivedValue(() => ciel.get().nuit);
  const aube = useDerivedValue(() => ciel.get().aube);
  const crepuscule = useDerivedValue(() => ciel.get().crepuscule);
  const rose = useDerivedValue(() => (1 - ciel.get().nuit) * (0.34 * ciel.get().aube + 0.5 * ciel.get().crepuscule));
  const scintille = useDerivedValue(() => 0.65 + 0.35 * Math.sin(horloge.get() * 2.1));
  const champMobile = useDerivedValue(() => [{ translateX: -44 * avancement.get() + 20 }, { translateY: 26 * avancement.get() - 20 }]);
  const luneEn = useDerivedValue(() => {
    const a = avancement.get();
    return [{ translateX: melanger(l * 0.98, l * 0.06, a) }, { translateY: h * 0.2 + h * 0.34 * (2 * a - 0.96) ** 2 }];
  });
  const soleil = useDerivedValue(() => [{ translateX: l * 0.68 }, { translateY: h * (0.86 - 0.5 * doux(partie(part.get(), 0.9, 1))) }]);
  const file = useDerivedValue(() => 0.75 * partie(Math.abs(vitesse.get()), 900, 3600));
  const filetsEn = useDerivedValue(() => [{ translateX: -(((part.get() * COURSE) % (l * 1.4)) + l * 1.4) % (l * 1.4) + l * 0.4 }]);
  // Les rails : la vitre tremble un peu, davantage quand le train va vite.
  const tremble = useDerivedValue(() => {
    const v = Math.min(1, Math.abs(vitesse.get()) / 500);
    return [{ translateY: v * (0.9 * Math.sin(horloge.get() * 17) + 0.7 * Math.sin(horloge.get() * 29)) }];
  });

  const commun = { part, ciel };
  const { hauteur: pics, de, a } = RELIEF[ville];
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Ciel h={h} l={l} teintes={CIELS.jour} />
      <Ciel h={h} l={l} teintes={CIELS.aube} opacite={aube} />
      <Ciel h={h} l={l} teintes={CIELS.crepuscule} opacite={crepuscule} />
      <Group transform={soleil}>
        <Circle cx={0} cy={0} r={150}>
          <RadialGradient c={vec(0, 0)} r={150} colors={['#FFF3CFE6', '#FFD9A077', '#FFD9A000']} positions={[0, 0.35, 1]} />
        </Circle>
        <Circle cx={0} cy={0} r={25} color="#FFF8E4" />
      </Group>
      <Group opacity={nuit}>
        <Ciel h={h} l={l} teintes={CIELS.nuit} />
        <Group transform={champMobile}>
          <Path path={champ.fines} color={couleurs.creme} opacity={0.8} />
          <Path path={champ.vives} color={couleurs.lueur} opacity={scintille} />
        </Group>
        <Group transform={luneEn}>
          <Circle cx={0} cy={0} r={86} opacity={0.35 + 0.65 * lune.eclairee}>
            <RadialGradient c={vec(0, 0)} r={86} colors={[voile(couleurs.creme, 0.4), voile(couleurs.acier, 0.12), voile(couleurs.acier, 0)]} positions={[0, 0.45, 1]} />
          </Circle>
          <Circle cx={0} cy={0} r={21} color="#1E2858" />
          <Path path={eclairee} color="#FBF3DF" />
        </Group>
      </Group>

      <Group transform={tremble}>
        {pics > 0 ? <Defilante bande={bandes.montagnes} base={h * 0.74} {...commun} de={de} a={a} echelle={pics} /> : null}
        <Defilante bande={bandes.lointain} base={h * 0.76} {...commun} />
        {plans ? <VilleAuMatin plans={plans} quai={ville === 'venise' ? '#5B83A6' : SOLS[2]} base={h * 0.9} l={l} echelle={echelle} part={part} /> : null}
        <Defilante bande={bandes.milieu} base={h * 0.89} {...commun} />
        <Rect x={0} y={h * 0.4} width={l} height={h * 0.6} opacity={rose}>
          <LinearGradient start={vec(0, h * 0.4)} end={vec(0, h)} colors={[voile(couleurs.aube, 0), couleurs.aube]} />
        </Rect>
        {gares.map((g) => (
          <QuaiDeGare key={g} gare={g} l={l} h={h} part={part} />
        ))}
        <Defilante bande={bandes.proche} base={h * 0.985} {...commun} vitesse={vitesse} />
        <Group opacity={file} transform={filetsEn}>
          <Path path={traits} style="stroke" strokeWidth={2} strokeCap="round" color={voile(couleurs.lueur, 0.6)} />
        </Group>
      </Group>
      <Group opacity={0.06}>
        <Path path={`M${l * 0.52} 0H${l * 0.7}L${l * 0.34} ${h}H${l * 0.16}Z`} color="#FFFFFF" />
        <Path path={`M${l * 0.76} 0H${l * 0.8}L${l * 0.44} ${h}H${l * 0.4}Z`} color="#FFFFFF" />
      </Group>
    </Canvas>
  );
});

function Ciel({ l, h, teintes, opacite }: { l: number; h: number; teintes: readonly string[]; opacite?: SharedValue<number> }) {
  return (
    <Rect x={0} y={0} width={l} height={h} opacity={opacite ?? 1}>
      <LinearGradient start={vec(0, 0)} end={vec(0, h * 0.8)} colors={[...teintes]} positions={[0, 0.38, 0.76, 1]} />
    </Rect>
  );
}

interface DefilanteProps {
  bande: BandePrete;
  base: number;
  part: Valeurs['part'];
  ciel: Valeurs['ciel'];
  /** Une bande qui ne se voit que sur une partie du trajet y monte, puis s'y couche. */
  de?: number;
  a?: number;
  echelle?: number;
  vitesse?: Valeurs['vitesse'];
}

/** Une bande du paysage : son motif posé deux fois bout à bout, la version de nuit fondue sur celle du matin. */
function Defilante({ bande, base, part, ciel, de = -1, a = 2, echelle = 1, vitesse }: DefilanteProps) {
  const { nuit, jour, dessus, dessous, vitesse: allure } = bande;
  const motif = MOTIF * echelle;
  const lieu = useDerivedValue(() => {
    const p = part.get();
    const x = (((p * COURSE * allure) % motif) + motif) % motif;
    const vue = doux(partie(p, de, de + 0.09)) * (1 - doux(partie(p, a - 0.09, a)));
    // La ville arrive : la campagne s'enfonce et lui laisse la place.
    const fin = allure > 0.1 ? doux(partie(p, 0.945, 0.992)) : 0;
    return [{ translateX: -x }, { translateY: base + (1 - vue) * dessus * echelle + fin * (allure === 1 ? 330 : 190) }, { scale: echelle }];
  });
  const deNuit = useDerivedValue(() => {
    const c = ciel.get();
    return Math.min(1, c.nuit + 0.62 * c.crepuscule + 0.3 * c.aube);
  });
  // À grande vitesse, poteaux et buissons se fondent : sans cela, ils papillotent.
  const presence = useDerivedValue(() => (vitesse ? 1 - 0.45 * partie(Math.abs(vitesse.get()), 1500, 6000) : 1));
  const cotes = { y: -dessus, width: MOTIF + 0.5, height: dessus + dessous, fit: 'fill' as const };
  return (
    <Group transform={lieu} opacity={presence}>
      <Image image={jour} x={0} {...cotes} />
      <Image image={jour} x={MOTIF} {...cotes} />
      <Group opacity={deNuit}>
        <Image image={nuit} x={0} {...cotes} />
        <Image image={nuit} x={MOTIF} {...cotes} />
      </Group>
    </Group>
  );
}

const matrice = (gain: number, r: number, v: number, b: number) => [gain, 0, 0, 0, r, 0, gain, 0, 0, v, 0, 0, gain, 0, b, 0, 0, 0, 1, 0];
/** Les villes sont dessinées pour la nuit : au matin, chaque plan s'éclaircit vers le rose, d'autant plus qu'il est loin. */
const MATIN = [matrice(0.8, 0.46, 0.36, 0.34), matrice(1.05, 0.34, 0.24, 0.24), matrice(1.25, 0.17, 0.12, 0.17)] as const;
const SOLS = ['#C9A8C6', '#8A6C97', '#4A4371'] as const;
const VITESSES = [0.2, 0.3, 0.42] as const;

function VilleAuMatin({ plans, quai, base, l, echelle, part }: { plans: readonly [Plan, Plan, Plan]; quai: string; base: number; l: number; echelle: number; part: SharedValue<number> }) {
  return (
    <>
      {plans.map((plan, i) => (
        <PlanAuMatin key={i} plan={plan} rang={i as 0 | 1 | 2} sol={i === 2 ? quai : (SOLS[i] ?? quai)} base={base} l={l} echelle={echelle} part={part} />
      ))}
    </>
  );
}

function PlanAuMatin({ plan, rang, sol, base, l, echelle, part }: { plan: Plan; rang: 0 | 1 | 2; sol: string; base: number; l: number; echelle: number; part: SharedValue<number> }) {
  const allure = VITESSES[rang];
  const lieu = useDerivedValue(() => {
    const reste = 1 - part.get();
    // Loin de l'arrivée, le plan attend hors de la vitre.
    return [{ translateX: l / 2 + Math.min(4000, reste * COURSE * allure) }, { translateY: base + (reste > 0.3 ? 4000 : 0) }, { scale: echelle }];
  });
  return (
    <Group transform={lieu}>
      <Rect x={-LARGE} y={-2} width={LARGE * 2} height={160} color={sol} />
      <Image image={plan.image} x={-LARGE} y={-HAUT} width={LARGE * 2} height={HAUT} fit="fill">
        <ColorMatrix matrix={[...MATIN[rang]]} />
      </Image>
      {/* Brume du matin au pied des maisons. */}
      <Rect x={-LARGE} y={-90} width={LARGE * 2} height={92} opacity={rang === 2 ? 0.25 : 0.6}>
        <LinearGradient start={vec(0, -90)} end={vec(0, 0)} colors={['#FFE6D200', '#FFE6D2']} />
      </Rect>
    </Group>
  );
}

/** Largeur d'un quai, et sa place devant la vitre quand le train est en gare. */
export const QUAI = 620;

function QuaiDeGare({ gare, l, h, part }: { gare: number; l: number; h: number; part: SharedValue<number> }) {
  const lieu = useDerivedValue(() => {
    const x = l / 2 + (gare - part.get()) * COURSE;
    return [{ translateX: x }, { translateY: h * 0.985 + (Math.abs(x) > 1400 ? 4000 : 0) }];
  });
  return (
    <Group transform={lieu}>
      <Rect x={-QUAI / 2} y={-46} width={QUAI} height={80} color="#5A5478" />
      <Rect x={-QUAI / 2} y={-46} width={QUAI} height={6} color={couleurs.or} />
      <Rect x={-QUAI / 2} y={-40} width={QUAI} height={14} color="#78709A" />
      {[-210, 210].map((x) => (
        <Group key={x} transform={[{ translateX: x }]}>
          <Rect x={-3} y={-218} width={6} height={174} color="#2B2F5C" />
          <RoundedRect x={-26} y={-226} width={52} height={10} r={5} color="#2B2F5C" />
          <Circle cx={0} cy={-208} r={92}>
            <RadialGradient c={vec(0, -208)} r={92} colors={[voile(couleurs.or, 0.6), voile(couleurs.or, 0.14), voile(couleurs.or, 0)]} positions={[0, 0.45, 1]} />
          </Circle>
          <Circle cx={0} cy={-210} r={9} color={couleurs.lueur} />
        </Group>
      ))}
    </Group>
  );
}
