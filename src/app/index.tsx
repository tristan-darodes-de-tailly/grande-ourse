import { Canvas, Circle, Group, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Easing, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Scène d'essai : une ligne qui se trace, un point lumineux qui la suit, et le doigt qui prend la main. */
export default function Essai() {
  const { width, height } = useWindowDimensions();
  const marges = useSafeAreaInsets();
  const t = useSharedValue(0);

  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.cubic) }), -1, true));
  }, [t]);

  const a = { x: width * 0.12, y: height * 0.7 };
  const c = { x: width * 0.5, y: height * 0.15 };
  const b = { x: width * 0.88, y: height * 0.55 };
  const ligne = useMemo(() => Skia.PathBuilder.Make().moveTo(a.x, a.y).quadTo(c.x, c.y, b.x, b.y).build(), [a.x, a.y, b.x, b.y, c.x, c.y]);

  const x = useDerivedValue(() => {
    const u = t.get();
    return (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x;
  });
  const y = useDerivedValue(() => {
    const u = t.get();
    return (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.y + u * u * b.y;
  });
  const halo = useDerivedValue(() => 14 + 6 * Math.sin(t.get() * Math.PI * 6));

  const glisser = Gesture.Pan().onChange((e) => {
    'worklet';
    t.set(Math.min(1, Math.max(0, (e.x - a.x) / (b.x - a.x))));
  });

  return (
    <GestureDetector gesture={glisser}>
      <View style={styles.plein}>
        <Canvas style={StyleSheet.absoluteFill}>
          <Rect x={0} y={0} width={width} height={height}>
            <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={['#0B1026', '#1B2A5C', '#3A2A55']} />
          </Rect>
          <Path path={ligne} style="stroke" strokeWidth={2} color="#FFFFFF22" />
          <Path path={ligne} style="stroke" strokeWidth={4} strokeCap="round" color="#F6C65B" start={0} end={t} />
          <Group>
            <Circle cx={x} cy={y} r={halo} color="#F6C65B33" />
            <Circle cx={x} cy={y} r={7} color="#FFE9A8" />
          </Group>
        </Canvas>
        <Text style={[styles.titre, { top: marges.top + 24 }]}>Grande Ourse</Text>
        <Text style={[styles.note, { bottom: marges.bottom + 24 }]}>Glissez le doigt pour déplacer le point</Text>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  plein: { flex: 1 },
  titre: { position: 'absolute', left: 24, color: '#FFF4D6', fontSize: 34, lineHeight: 42, fontWeight: '700' },
  note: { position: 'absolute', left: 24, right: 24, color: '#C9D2F0', fontSize: 15, lineHeight: 22 },
});
