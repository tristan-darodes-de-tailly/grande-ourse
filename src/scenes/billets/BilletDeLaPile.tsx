import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

import { BilletImprime } from '@/composants/billet/BilletImprime';
import { imprimer } from '@/composants/billet/contenu';
import { auClavier } from '@/composants/clavier';
import { borner, melanger } from '@/dessin/calculs';
import type { Billet } from '@/domaine/billets';

import { poser, visible, type Disposition } from './miseEnPage';

/** Ce qui fait bouger toute la pile, partagé par chaque billet. */
export interface Mouvements {
  /** Rang du billet sorti, -1 si la pile est entière. */
  choisi: SharedValue<number>;
  sorti: SharedValue<number>;
  /** Tours sur lui-même : pair, on voit le recto ; impair, le verso. */
  tour: SharedValue<number>;
  penche: SharedValue<{ x: number; y: number }>;
  defil: SharedValue<number>;
  /** Écart entre les billets : 1 au repos, moins quand la pile se resserre, plus quand on l'étire. */
  ecart: SharedValue<number>;
  /** De 0 à 1 : tout retourne dans la poche. */
  rentree: SharedValue<number>;
  /** De 0 à 1 : la poche monte à sa place ; en repartant, elle emporte les billets. */
  poche: SharedValue<number>;
}

/** Transformation d'un billet, la même pour son recto, son verso et son reflet : ils ne font qu'un. */
export function transformer(rang: number, venu: number, m: Mouvements, d: Disposition) {
  'worklet';
  const p = poser(rang, m.choisi.get(), m.sorti.get(), m.defil.get(), m.ecart.get(), d);
  const dedans = d.poche + 26;
  const range = borner(m.rentree.get() * 1.5 - 0.12 * Math.min(4, rang));
  const emporte = m.rentree.get() > 0 ? 400 * (1 - m.poche.get()) : 0;
  const y = melanger(melanger(dedans, p.y, venu), dedans + 40, range * range) + emporte;
  const sien = m.choisi.get() === rang ? 1 : 0;
  const { x: px, y: py } = m.penche.get();
  const tour = sien * m.tour.get();
  const tranche = Math.abs(Math.sin(Math.PI * tour));
  return [
    { translateX: p.x + sien * px * 26 },
    { translateY: y + sien * py * 22 - 26 * tranche },
    { perspective: 900 },
    { rotateX: `${-sien * py * 24}deg` },
    { rotateY: `${180 * tour + sien * px * 30}deg` },
    { rotate: `${p.angle + (1 - venu) * 14 * (rang % 2 ? 1 : -1)}deg` },
    { scale: p.taille + 0.05 * tranche },
  ];
}

/** Vrai quand on voit le recto. */
export function deFace(tour: number, incline: number): boolean {
  'worklet';
  return Math.cos(Math.PI * tour + (incline * Math.PI) / 6) >= 0;
}

interface Props {
  billet: Billet;
  rang: number;
  mouvements: Mouvements;
  disposition: Disposition;
  entier: boolean;
  /** Sort ce billet de la pile, ou le retourne s'il est déjà sorti. */
  activer: (rang: number) => void;
}

/** Un billet de la pile. Il jaillit de la poche dès qu'il est monté. */
export const BilletDeLaPile = memo(function BilletDeLaPile({ billet, rang, mouvements: m, disposition: d, entier, activer }: Props) {
  const venu = useSharedValue(0);
  useEffect(() => {
    venu.set(withSpring(1, { mass: 1, stiffness: 110, damping: 16, reduceMotion: ReduceMotion.Never }));
  }, [venu]);
  const style = useAnimatedStyle(() => {
    const sien = m.choisi.get() === rang;
    return {
      opacity: (sien ? deFace(m.tour.get(), m.penche.get().x) : visible(rang, m.defil.get(), d)) ? 1 : 0,
      transform: transformer(rang, venu.get(), m, d),
    };
  });
  const lu = useMemo(() => {
    const t = imprimer(billet);
    return `Billet ${billet.numero}, de Paris à ${t.ville}, ${t.date}, départ ${t.depart}, arrivée ${t.arrivee}, voiture ${t.voiture}, ${t.places}, options : ${t.options}, total ${t.total}, composté`;
  }, [billet]);
  const agir = () => activer(rang);
  // Un lecteur d'écran ne voit qu'un bouton : l'action est sur l'élément qu'il lit, et le papier, dessous, se tait.
  return (
    <Animated.View
      renderToHardwareTextureAndroid
      style={[styles.billet, style]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={lu}
      accessibilityActions={ACTIONS}
      onAccessibilityAction={agir}
      onAccessibilityTap={agir}
      {...auClavier(agir)}
    >
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
        <BilletImprime billet={billet} largeur={d.largeurBillet} composte entier={entier} />
      </View>
    </Animated.View>
  );
});

const ACTIONS = [{ name: 'activate', label: 'Sortir ou retourner ce billet' }];
const styles = StyleSheet.create({ billet: { position: 'absolute', left: 0, top: 0 } });
