import { Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { melanger } from '@/dessin/calculs';
import { couleurs, voile } from '@/theme/couleurs';
import { corps, textes } from '@/theme/textes';

const ROUGE = { vif: '#E4572E', corps: '#C8431F', ombre: '#9A3014', fond: '#6E1F0D' } as const;

/** Autour de la fente : ce qui dépasse au-dessus et de chaque côté. */
const DESSUS = 66;
export const DEBORD = 24;

interface Props {
  largeur: number;
  largeurBillet: number;
  fente: number;
  comptoir: number;
  date: string;
  /** Position de toute la machine : arrivée, départ, secousse. */
  place: SharedValue<{ x: number; y: number; angle: number }>;
  /** Mâchoire : 0 ouverte, 1 refermée. */
  morsure: SharedValue<number>;
  /** De 0 à 1 quand le billet approche : la fente s'éclaire. */
  approche: SharedValue<number>;
  valide: SharedValue<number>;
}

function useCadre({ largeur, largeurBillet, fente, comptoir, place }: Pick<Props, 'largeur' | 'largeurBillet' | 'fente' | 'comptoir' | 'place'>) {
  const l = Math.min(largeur - 20, largeurBillet + 68);
  const h = comptoir - fente + 30;
  const style = useAnimatedStyle(() => {
    const p = place.get();
    return { transform: [{ translateX: p.x }, { translateY: p.y }, { rotate: `${p.angle}deg` }] };
  });
  return { l, h, style, vue: { position: 'absolute', left: (largeur - l) / 2 - DEBORD, top: fente - DESSUS, width: l + 2 * DEBORD, height: h + DESSUS } as const };
}

/** Ce qui passe derrière le billet : le capot et le noir de la fente. */
export const Capot = memo(function Capot(props: Pick<Props, 'largeur' | 'largeurBillet' | 'fente' | 'comptoir' | 'place' | 'morsure' | 'approche'>) {
  const { l, style, vue } = useCadre(props);
  const { morsure, approche, largeurBillet } = props;
  const chute = useDerivedValue(() => [{ translateY: 9 * morsure.get() }]);
  const lueur = useDerivedValue(() => 0.25 + 0.75 * approche.get());
  const gueule = largeurBillet + 22;
  return (
    <Animated.View style={[vue, style]} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        <Group transform={[{ translateX: DEBORD }, { translateY: DESSUS }]}>
          <Group transform={chute}>
            <RoundedRect x={10} y={-54} width={l - 20} height={90} r={26} color={ROUGE.ombre} />
            <RoundedRect x={10} y={-54} width={l - 20} height={14} r={8} color={ROUGE.corps} />
          </Group>
          <RoundedRect x={(l - gueule) / 2} y={-24} width={gueule} height={44} r={9} color="#12060A" />
          <Group opacity={lueur}>
            <RoundedRect x={(l - gueule) / 2} y={-24} width={gueule} height={44} r={9}>
              <LinearGradient start={vec(0, -24)} end={vec(0, 6)} colors={[voile(couleurs.or, 0), couleurs.or]} />
            </RoundedRect>
          </Group>
        </Group>
      </Canvas>
    </Animated.View>
  );
});

const BRAS = Skia.PathBuilder.Make().addRRect(Skia.RRectXY(Skia.XYWHRect(-5, -92, 10, 96), 5, 5)).build();

/** Ce qui passe devant : la mâchoire chromée, la caisse rouge, le levier. */
export const Machine = memo(function Machine(props: Props) {
  const { l, h, style, vue } = useCadre(props);
  const { morsure, valide, date } = props;
  const machoire = useDerivedValue(() => [{ translateY: -31 * morsure.get() }]);
  const levier = useDerivedValue(() => [{ translateX: l - 6 }, { translateY: 62 }, { rotate: melanger(0.12, 1.5, morsure.get()) }]);
  const vert = useDerivedValue(() => valide.get());
  const orange = useDerivedValue(() => 1 - valide.get());
  return (
    <Animated.View style={[vue, style]} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        <Group transform={[{ translateX: DEBORD }, { translateY: DESSUS }]}>
          <Group transform={levier}>
            <Path path={BRAS} color="#AEB8DA" />
            <Circle cx={0} cy={-94} r={13} color={ROUGE.vif} />
            <Circle cx={-4} cy={-98} r={4} color="#FFB59E" />
          </Group>
          <RoundedRect x={0} y={4} width={l} height={h + 40} r={22}>
            <LinearGradient start={vec(0, 0)} end={vec(l, 0)} colors={[ROUGE.vif, ROUGE.corps, ROUGE.corps, ROUGE.ombre]} positions={[0, 0.12, 0.78, 1]} />
          </RoundedRect>
          <RoundedRect x={18} y={34} width={l - 36} height={Math.max(60, h - 50)} r={12} color={ROUGE.ombre} />
          <RoundedRect x={18} y={34} width={l - 36} height={Math.max(60, h - 50)} r={12} style="stroke" strokeWidth={1.4} color="#E97B55" />
          <Circle cx={(l * 5) / 6} cy={34 + Math.max(60, h - 50) / 2} r={9} color={ROUGE.fond} />
          <Group transform={[{ translateX: (l * 5) / 6 }, { translateY: 34 + Math.max(60, h - 50) / 2 }]}>
            <Group opacity={orange}>
              <Lampe couleur={couleurs.or} />
            </Group>
            <Group opacity={vert}>
              <Lampe couleur="#7BE0A3" />
            </Group>
          </Group>
          <Circle cx={l - 6} cy={62} r={9} color="#7D88B0" />
          <Group transform={machoire}>
            <RoundedRect x={8} y={-3} width={l - 16} height={33} r={9}>
              <LinearGradient start={vec(0, -3)} end={vec(0, 30)} colors={['#F2F5FF', '#AEB8DA', '#6F7AA6']} positions={[0, 0.5, 1]} />
            </RoundedRect>
            <Rect x={24} y={12} width={l - 48} height={2} color="#5E6892" />
          </Group>
        </Group>
      </Canvas>
      <View style={[styles.plaque, { left: DEBORD + 30, top: DESSUS + 34, height: Math.max(60, h - 50), width: l * 0.68 }]}>
        <Text style={[textes.bouton, styles.creme]} maxFontSizeMultiplier={1.1}>
          Composteur
        </Text>
        <View style={styles.dateur}>
          <Text style={[corps('chiffre', 14), styles.encre]} maxFontSizeMultiplier={1.1}>
            {date}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
});

function Lampe({ couleur }: { couleur: string }) {
  return (
    <>
      <Circle cx={0} cy={0} r={30}>
        <RadialGradient c={vec(0, 0)} r={30} colors={[voile(couleur, 0.75), voile(couleur, 0)]} />
      </Circle>
      <Circle cx={0} cy={0} r={7} color={couleur} />
    </>
  );
}

const styles = StyleSheet.create({
  plaque: { position: 'absolute', justifyContent: 'center', alignItems: 'flex-start', gap: 4 },
  dateur: { paddingHorizontal: 9, paddingVertical: 2, borderRadius: 5, backgroundColor: couleurs.creme },
  creme: { color: couleurs.creme },
  encre: { color: couleurs.encre },
});
