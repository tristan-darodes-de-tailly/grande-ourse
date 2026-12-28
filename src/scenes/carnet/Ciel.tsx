import { Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, Skia, useFont, vec } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { doux, hasard, melanger, partie } from '@/dessin/calculs';
import { useHorloge } from '@/dessin/horloge';
import { DESTINATIONS } from '@/domaine/destinations';
import { couleurs, voile } from '@/theme/couleurs';

import { LIENS } from '../carte/constellation';
import { ALLUMAGE, AstreDuCarnet, Trait } from './Astres';
import type { Astre } from './placement';

const POLICE = require('@expo-google-fonts/fraunces/600SemiBold/Fraunces_600SemiBold.ttf') as number;

/** Même endroit et même taille que sur la carte à la fin du passage : la couture ne se voit pas. */
export function pointsDuCiel(largeur: number, hauteur: number, xs: readonly number[], ys: readonly number[]) {
  return xs.map((x, i) => ({ x: largeur * 0.12 + x * largeur * 0.76, y: hauteur * 0.36 + (ys[i] ?? 0) * largeur * 0.76 }));
}

function semer(largeur: number, hauteur: number, graine: number, nombre: number) {
  const tirer = hasard(graine);
  const t = Skia.PathBuilder.Make();
  for (let i = 0; i < nombre; i += 1) t.addCircle(tirer() * largeur * 1.2 - largeur * 0.1, tirer() * hauteur * 0.8, 0.5 + tirer() * 1.1);
  return t.build();
}

/** Des collines, quelques sapins, et la voie au ras de l'horizon. */
function relief(largeur: number, hauteur: number) {
  const sol = hauteur * 0.8;
  const tirer = hasard(21);
  const loin = Skia.PathBuilder.Make().moveTo(-60, hauteur + 200).lineTo(-60, sol - 20);
  loin.cubicTo(largeur * 0.15, sol - 95, largeur * 0.3, sol - 60, largeur * 0.45, sol - 34).cubicTo(largeur * 0.65, sol - 5, largeur * 0.75, sol - 110, largeur + 60, sol - 62);
  const pres = Skia.PathBuilder.Make().moveTo(-60, hauteur + 200).lineTo(-60, sol + 6).lineTo(largeur + 60, sol + 6).lineTo(largeur + 60, hauteur + 200).close();
  for (let i = 0; i < 26; i += 1) {
    const x = tirer() * (largeur + 80) - 40;
    const h = 16 + tirer() * 30;
    pres.moveTo(x - h * 0.24, sol + 8).lineTo(x, sol + 8 - h).lineTo(x + h * 0.24, sol + 8).close();
  }
  return { loin: loin.lineTo(largeur + 60, hauteur + 200).close().build(), pres: pres.build(), sol };
}

const TRAIN = Skia.PathBuilder.Make();
const FENETRES = Skia.PathBuilder.Make();
for (let i = 0; i < 5; i += 1) {
  TRAIN.addRRect(Skia.RRectXY(Skia.XYWHRect(i * 33, -13, 31, 12), i === 4 ? 6 : 2, i === 4 ? 6 : 2));
  for (let j = 0; j < 4; j += 1) FENETRES.addRect(Skia.XYWHRect(i * 33 + 4 + j * 6.4, -10, 4, 4.5));
}
const CAISSE = TRAIN.build();
const VITRES = FENETRES.build();

interface Props {
  largeur: number;
  hauteur: number;
  points: readonly { x: number; y: number }[];
  astres: readonly Astre[];
  nouvelle: number;
  ouverture: SharedValue<number>;
  depart: SharedValue<number>;
  gagne: SharedValue<number>;
  propos: SharedValue<number>;
  touchee: SharedValue<number>;
  pouls: SharedValue<number>;
  reduit: boolean;
}

export const Ciel = memo(function Ciel({ largeur, hauteur, points, astres, nouvelle, ouverture, depart, gagne, propos, touchee, pouls, reduit }: Props) {
  const brute = useFont(POLICE, 18);
  // Sans arrondi au pixel : à cette taille, il écarterait certaines lettres.
  const police = useMemo(() => {
    brute?.setSubpixel(true);
    brute?.setLinearMetrics(true);
    return brute;
  }, [brute]);
  const horloge = useHorloge();
  const { semis, semis2, terrain, trajectoire } = useMemo(() => {
    const terre = relief(largeur, hauteur);
    const but = points[nouvelle] ?? { x: 0, y: 0 };
    const depuis = but.x > largeur / 2 ? 30 : largeur - 30;
    return {
      semis: semer(largeur, hauteur, 5, 70),
      semis2: semer(largeur, hauteur, 9, 45),
      terrain: terre,
      trajectoire: Skia.PathBuilder.Make().moveTo(depuis, terre.sol - 8).quadTo(depuis + (but.x - depuis) * 0.1, but.y + 40, but.x, but.y).build(),
    };
  }, [hauteur, largeur, nouvelle, points]);

  const but = points[nouvelle];
  const [bx, by] = [but?.x ?? largeur / 2, but?.y ?? hauteur * 0.36];
  /** La caméra s'approche de l'étoile gagnée, puis recule pour montrer la constellation. */
  const approche = useDerivedValue(() => {
    if (nouvelle < 0 || reduit) return 0;
    const g = gagne.get();
    return doux(partie(g, ALLUMAGE.approche[0], ALLUMAGE.approche[1])) * (1 - doux(partie(g, ALLUMAGE.recul[0], ALLUMAGE.recul[1])));
  });
  const ciel = useDerivedValue(() => {
    const z = approche.get();
    const k = 1 + 1.1 * z;
    // « À propos » soulève le ciel.
    const haut = reduit ? 0 : -hauteur * 0.16 * propos.get();
    return [{ translateX: melanger(bx, largeur * 0.5, z) }, { translateY: melanger(by, hauteur * 0.38, z) + haut }, { scale: k }, { translateX: -bx }, { translateY: -by }];
  });
  const fond = useDerivedValue(() => [{ translateX: largeur / 2 }, { translateY: hauteur * 0.36 - (reduit ? 0 : hauteur * 0.07 * propos.get()) }, { scale: 1 + 0.22 * approche.get() }, { translateX: -largeur / 2 }, { translateY: -hauteur * 0.36 }]);
  const semisVu = useDerivedValue(() => partie(ouverture.get(), 0, 0.35) * (1 - depart.get()) * (0.65 + 0.3 * Math.sin(horloge.get() * 1.3)));
  const semisVu2 = useDerivedValue(() => partie(ouverture.get(), 0, 0.35) * (1 - depart.get()) * (0.65 - 0.3 * Math.sin(horloge.get() * 1.3)));
  // Les collines montent quand la page s'installe, redescendent quand on la quitte ou qu'on s'approche d'une étoile.
  const sol = useDerivedValue(() => {
    const la = (1 - (1 - partie(ouverture.get(), 0, 0.4)) ** 3) * (1 - doux(depart.get()));
    return [{ translateY: hauteur * 0.36 * (1 - la) + (reduit ? 0 : hauteur * 0.1 * approche.get() - hauteur * 0.3 * propos.get()) }];
  });
  const train = useDerivedValue(() => {
    const t = ((horloge.get() + 1.2) % 13) / 9;
    return [{ translateX: -190 + (largeur + 400) * t }, { translateY: terrain.sol + 5 }];
  });
  const tete = useDerivedValue(() => doux(partie(gagne.get(), ALLUMAGE.comete[0], ALLUMAGE.comete[1])));
  const queue = useDerivedValue(() => Math.max(0, tete.get() - 0.34 * (1 - tete.get() * 0.6)));
  const comete = useDerivedValue(() => (depart.get() === 0 && gagne.get() > ALLUMAGE.comete[0] && gagne.get() < ALLUMAGE.impact + 0.02 ? 1 : 0));

  const commun = { ouverture, depart, gagne };
  const allumes = new Map(astres.map((a) => [a.rang, a]));
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Rect x={0} y={0} width={largeur} height={hauteur}>
        <LinearGradient start={vec(0, 0)} end={vec(0, hauteur)} colors={[couleurs.nuit, '#0D1433', '#121A40']} />
      </Rect>
      <Group transform={fond}>
        <Path path={semis} color={couleurs.creme} opacity={semisVu} />
        <Path path={semis2} color={couleurs.acier} opacity={semisVu2} />
      </Group>
      <Group transform={sol}>
        <Rect x={0} y={terrain.sol - 210} width={largeur} height={240}>
          <LinearGradient start={vec(0, terrain.sol - 210)} end={vec(0, terrain.sol + 30)} colors={[voile(couleurs.prune, 0), voile('#6B4A72', 0.75)]} />
        </Rect>
        <Path path={terrain.loin} color="#1C1F4A" />
        <Group transform={train}>
          <Circle cx={80} cy={-6} r={110}>
            <RadialGradient c={vec(80, -6)} r={110} colors={[voile(couleurs.or, 0.3), voile(couleurs.or, 0)]} />
          </Circle>
          <Path path={CAISSE} color="#3A4C90" />
          <Path path={VITRES} color={couleurs.or} />
        </Group>
        <Path path={terrain.pres} color="#0A0E22" />
      </Group>
      <Group transform={ciel}>
        {LIENS.map(([a, b], i) => {
          const nouveau = nouvelle >= 0 && (a === nouvelle || b === nouvelle);
          const [de, vers] = b === nouvelle ? [b, a] : [a, b];
          return <Trait key={i} rang={i} de={points[de] ?? { x: 0, y: 0 }} a={points[vers] ?? { x: 0, y: 0 }} allume={allumes.has(a) && allumes.has(b)} nouveau={nouveau} {...commun} />;
        })}
        {nouvelle >= 0 ? (
          <Group opacity={comete}>
            <Path path={trajectoire} style="stroke" strokeWidth={5} strokeCap="round" color={voile(couleurs.or, 0.45)} start={queue} end={tete} />
            <Path path={trajectoire} style="stroke" strokeWidth={2.2} strokeCap="round" color={couleurs.lueur} start={queue} end={tete} />
          </Group>
        ) : null}
        {points.map((p, i) => {
          const astre = allumes.get(i);
          return <AstreDuCarnet key={i} rang={i} x={p.x} y={p.y} nom={astre ? DESTINATIONS[astre.ville].nom : null} nouvelle={i === nouvelle} police={police} largeur={largeur} touchee={touchee} pouls={pouls} horloge={horloge} {...commun} />;
        })}
      </Group>
    </Canvas>
  );
});
