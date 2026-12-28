import { Canvas, Circle, Group, LinearGradient, Path, RadialGradient, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { borner, partie, rebond } from '@/dessin/calculs';
import type { Arret } from '@/domaine/destinations';
import { couleurs, voile } from '@/theme/couleurs';
import { textes } from '@/theme/textes';

import { teinteDuCiel } from './ciel';

/** Ordonnées dans la toile : la ligne en haut, la réglette en bas. */
const LIGNE = 44;
const RAIL = 100;
const EPAISSEUR = 34;
export const HAUTEUR = 150;
/** Marge de chaque côté : le train et le bouton débordent des bouts. */
export const BORD = 32;

interface Props {
  largeur: number;
  arrets: readonly Arret[];
  instants: readonly number[];
  depart: number;
  duree: number;
  part: SharedValue<number>;
  avancement: SharedValue<number>;
  minute: SharedValue<number>;
  tenu: SharedValue<number>;
}

const TRAIN = (() => {
  const caisse = Skia.PathBuilder.Make();
  const vitres = Skia.PathBuilder.Make();
  for (let v = 0; v < 2; v += 1) {
    const x = -33 + v * 21;
    caisse.addRRect(Skia.RRectXY(Skia.XYWHRect(x, -19, 19, 13), 3, 3));
    for (let i = 0; i < 3; i += 1) vitres.addRect(Skia.XYWHRect(x + 3 + i * 5, -15, 3.2, 4.4));
  }
  const tete = Skia.Path.MakeFromSVGString('M9 -19H18C25 -19 31 -12 32 -6H9Z');
  if (tete) caisse.addPath(tete);
  vitres.addRect(Skia.XYWHRect(18, -15, 5, 4.4));
  return { caisse: caisse.build(), vitres: vitres.build() };
})();

/** La ligne avec ses arrêts et le petit train, puis la réglette de l'heure, peinte aux couleurs du ciel de la nuit. */
export const Reglette = memo(function Reglette({ largeur, arrets, instants, depart, duree, part, avancement, minute, tenu }: Props) {
  const course = largeur - 2 * BORD;
  const teintes = useMemo(() => Array.from({ length: 25 }, (_, i) => teinteDuCiel(depart + (duree * i) / 24)), [depart, duree]);
  const { traits, heures } = useMemo(() => {
    const t = Skia.PathBuilder.Make();
    const h: { texte: string; x: number }[] = [];
    for (let m = Math.ceil(depart / 60) * 60; m <= depart + duree; m += 60) {
      const x = BORD + (course * (m - depart)) / duree;
      const ronde = (m / 60) % 3 === 0;
      t.addRect(Skia.XYWHRect(x - 0.75, RAIL - EPAISSEUR / 2 + 5, 1.5, ronde ? 13 : 7));
      if (ronde) h.push({ texte: `${(m / 60) % 24}\u00A0h`, x });
    }
    return { traits: t.build(), heures: h };
  }, [course, depart, duree]);

  const parcouru = useDerivedValue(() => Math.max(1, course * part.get()));
  const train = useDerivedValue(() => [{ translateX: BORD + course * part.get() }, { translateY: LIGNE }]);
  const curseur = useDerivedValue(() => [{ translateX: BORD + course * avancement.get() }, { translateY: RAIL }, { scale: 1 + 0.16 * tenu.get() }]);
  const lune = useDerivedValue(() => 1 - partie(minute.get(), 1440 + 400, 1440 + 470));
  const soleil = useDerivedValue(() => partie(minute.get(), 1440 + 400, 1440 + 470));

  return (
    <View style={{ width: largeur, height: HAUTEUR }} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        <RoundedRect x={BORD - 3} y={LIGNE - 2} width={course + 6} height={4} r={2} color={voile(couleurs.acier, 0.35)} />
        <RoundedRect x={BORD} y={LIGNE - 2.5} width={parcouru} height={5} r={2.5} color={couleurs.or} />
        {arrets.map((a, i) => (
          <Noeud key={a.nom} x={BORD + course * a.part} bout={i === 0 || i === arrets.length - 1} instant={instants[i] ?? 0} minute={minute} />
        ))}
        <Group transform={train}>
          <Circle cx={28} cy={-9} r={26}>
            <RadialGradient c={vec(28, -9)} r={26} colors={[voile(couleurs.lueur, 0.75), voile(couleurs.or, 0)]} />
          </Circle>
          <Path path={TRAIN.caisse} color={couleurs.creme} />
          <Path path={TRAIN.vitres} color={couleurs.signal} />
        </Group>

        <RoundedRect x={BORD - 17} y={RAIL - EPAISSEUR / 2} width={course + 34} height={EPAISSEUR} r={EPAISSEUR / 2}>
          <LinearGradient start={vec(BORD, 0)} end={vec(BORD + course, 0)} colors={teintes} />
        </RoundedRect>
        <RoundedRect x={BORD - 17} y={RAIL - EPAISSEUR / 2} width={course + 34} height={EPAISSEUR} r={EPAISSEUR / 2} style="stroke" strokeWidth={1.5} color={voile(couleurs.acier, 0.55)} />
        <Path path={traits} color={voile(couleurs.creme, 0.75)} />
        <Group transform={curseur}>
          <Circle cx={0} cy={0} r={38}>
            <RadialGradient c={vec(0, 0)} r={38} colors={[voile(couleurs.or, 0.7), voile(couleurs.or, 0)]} positions={[0.5, 1]} />
          </Circle>
          <Circle cx={0} cy={0} r={24} color={couleurs.or} />
          <Circle cx={0} cy={0} r={20} color={couleurs.nuit} />
          <Group opacity={lune}>
            <Path path="M4 -11A11.5 11.5 0 1 0 11 6A9.5 9.5 0 0 1 4 -11Z" color={couleurs.creme} />
          </Group>
          <Group opacity={soleil}>
            <Circle cx={0} cy={0} r={7} color={couleurs.or} />
            <Path path={RAYONS} style="stroke" strokeWidth={2.4} strokeCap="round" color={couleurs.or} />
          </Group>
        </Group>
      </Canvas>
      {arrets.slice(1, -1).map((a, i) => (
        <NomDeGare key={a.nom} nom={a.nom} x={BORD + course * a.part} largeur={largeur} instant={instants[i + 1] ?? 0} suivant={instants[i + 2] ?? 0} minute={minute} />
      ))}
      {heures.map(({ texte, x }) => (
        <Text key={texte} style={[textes.heurePetite, styles.heure, { left: x - 24 }]} maxFontSizeMultiplier={1}>
          {texte}
        </Text>
      ))}
    </View>
  );
});

const RAYONS = (() => {
  const t = Skia.PathBuilder.Make();
  for (let i = 0; i < 8; i += 1) {
    const [c, s] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
    t.moveTo(c * 10.5, s * 10.5).lineTo(c * 13, s * 13);
  }
  return t.build();
})();

function Noeud({ x, bout, instant, minute }: { x: number; bout: boolean; instant: number; minute: SharedValue<number> }) {
  const passe = useDerivedValue(() => partie(minute.get(), instant - 1, instant));
  // Le halo éclate au passage du train, dans les deux sens.
  const onde = useDerivedValue(() => {
    const t = borner(Math.abs(minute.get() - instant) / 34);
    return [{ translateX: x }, { translateY: LIGNE }, { scale: 0.4 + 1.2 * t }];
  });
  const eclat = useDerivedValue(() => 1 - borner(Math.abs(minute.get() - instant) / 34));
  return (
    <>
      <Group transform={onde} opacity={eclat}>
        <Circle cx={0} cy={0} r={24}>
          <RadialGradient c={vec(0, 0)} r={24} colors={[couleurs.lueur, voile(couleurs.or, 0.6), voile(couleurs.or, 0)]} />
        </Circle>
      </Group>
      <Circle cx={x} cy={LIGNE} r={bout ? 8 : 6} color={couleurs.nuit} />
      <Circle cx={x} cy={LIGNE} r={bout ? 8 : 6} style="stroke" strokeWidth={2} color={couleurs.acier} />
      <Circle cx={x} cy={LIGNE} r={bout ? 8.5 : 6.8} color={couleurs.or} opacity={passe} />
    </>
  );
}

const NOM = 110;
/** Le nom de la dernière gare passée, sous son point. */
function NomDeGare({ nom, x, largeur, instant, suivant, minute }: { nom: string; x: number; largeur: number; instant: number; suivant: number; minute: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const vient = partie(minute.get(), instant - 6, instant + 4);
    const part = partie(minute.get(), suivant - 12, suivant - 4);
    return { opacity: Math.min(vient * 2, 1) * (1 - part), transform: [{ translateY: -10 * (1 - vient) }, { scale: 0.6 + 0.4 * rebond(vient, 3) }] };
  });
  return (
    <Animated.View style={[styles.nom, { left: borner(x - NOM / 2, 0, largeur - NOM) }, style]}>
      <Text style={[textes.etiquette, styles.clair]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
        {nom}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  heure: { position: 'absolute', top: RAIL + EPAISSEUR / 2 + 8, width: 48, textAlign: 'center', color: couleurs.acier },
  nom: { position: 'absolute', top: LIGNE + 9, width: NOM, alignItems: 'center' },
  clair: { color: couleurs.or },
});
