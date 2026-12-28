import { Canvas, Group, Picture, type SkPicture } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { ENTRAXE, dessinerBouchon, dessinerCadreDeVelo, dessinerChienCouche, dessinerMasque, dessinerPanier, dessinerPlateau, dessinerQueue, dessinerRoue, dessinerTeteCouchee, dessinerValise } from '@/dessin/objets/dessins';
import { enregistrer, type Pinceau } from '@/dessin/train/pinceau';
import { OPTIONS, euros, type Option } from '@/domaine/tarifs';
import { couleurs, voile } from '@/theme/couleurs';
import { textes } from '@/theme/textes';

/** Les mêmes dessins que dans la cabine, en vignette de 60 × 48 centrée sur zéro. */
const vignette = (dessin: (p: Pinceau) => void): SkPicture => enregistrer(-32, -26, 64, 52, dessin);
const VIGNETTES: Record<Option, SkPicture> = {
  'petit-dejeuner': vignette((p) => p.dans(0, 0, 0, 0.68, 0.68, () => dessinerPlateau(p, 1))),
  'kit-nuit': vignette((p) => {
    p.dans(0, 0, -0.1, 0.8, 0.8, () => dessinerMasque(p));
    p.dans(18, 15, 0.7, 0.8, 0.8, () => dessinerBouchon(p));
    p.dans(6, 18, -0.6, 0.8, 0.8, () => dessinerBouchon(p));
  }),
  velo: vignette((p) =>
    p.dans(0, 6, 0, 0.66, 0.66, () => {
      for (const x of [-ENTRAXE, ENTRAXE]) p.dans(x, 0, 0, 1, 1, () => dessinerRoue(p));
      dessinerCadreDeVelo(p);
    }),
  ),
  animal: vignette((p) =>
    p.dans(0, 1, 0, 0.46, 0.46, () => {
      dessinerPanier(p);
      p.dans(31, -13, -0.6, 1.15, 1.15, () => dessinerQueue(p));
      dessinerChienCouche(p);
      p.dans(-24, 10, 0.3, 1, 1, () => dessinerTeteCouchee(p));
    }),
  ),
  'grand-bagage': vignette((p) => p.dans(0, -3, 0, 0.34, 0.34, () => dessinerValise(p))),
};
const NOMS: Record<Option, string> = { 'petit-dejeuner': 'Petit-\ndéjeuner', 'kit-nuit': 'Kit\nnuit', velo: 'Vélo', animal: 'Animal', 'grand-bagage': 'Grand\nbagage' };
const ECART = 6;
const HAUT_DU_DESSIN = 32;

interface Props {
  largeur: number;
  voyageurs: number;
  choisies: readonly Option[];
  basculer: (option: Option) => void;
}

/** Les cinq options. Une seule toile porte leurs cinq dessins. */
export function Options({ largeur, voyageurs, choisies, basculer }: Props) {
  const case_ = (largeur - ECART * (OPTIONS.length - 1)) / OPTIONS.length;
  return (
    <View style={{ width: largeur, alignSelf: 'center' }}>
      <View style={styles.rang}>
        {OPTIONS.map((o) => (
          <Case key={o.id} option={o.id} nom={o.nom} montant={o.parVoyageur ? o.prix * voyageurs : o.prix} choisie={choisies.includes(o.id)} basculer={basculer} />
        ))}
      </View>
      {/* Dans un navigateur, une toile arrête les clics même réglée pour les laisser passer : c'est la vue autour d'elle qui les laisse aux cases. */}
      <View style={styles.toile} pointerEvents="none">
        <Canvas style={StyleSheet.absoluteFill}>
          {OPTIONS.map((o, i) => (
            <Dessin key={o.id} rang={i} dessin={VIGNETTES[o.id]} x={case_ / 2 + i * (case_ + ECART)} choisie={choisies.includes(o.id)} />
          ))}
        </Canvas>
      </View>
    </View>
  );
}

/** 0 au repos, 1 choisie ; la valeur suit le choix, l'élan ne joue qu'au changement. */
function useChoix(choisie: boolean) {
  const etat = useSharedValue(choisie ? 1 : 0);
  const elan = useSharedValue(0);
  useEffect(() => {
    if (etat.get() === (choisie ? 1 : 0)) return;
    etat.set(withTiming(choisie ? 1 : 0, { duration: 200, reduceMotion: ReduceMotion.Never }));
    elan.set(withSequence(ReduceMotion.Never, withTiming(1, { duration: 90 }), withTiming(0, { duration: 420, easing: Easing.out(Easing.back(3)) })));
  }, [choisie, elan, etat]);
  return { etat, elan };
}

function Case({ option, nom, montant, choisie, basculer }: { option: Option; nom: string; montant: number; choisie: boolean; basculer: (option: Option) => void }) {
  const { etat, elan } = useChoix(choisie);
  const cadre = useAnimatedStyle(() => ({ opacity: etat.get() }));
  const bouge = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.07 * elan.get() }] }));
  return (
    <Animated.View style={[styles.case, bouge]}>
      <Pressable style={styles.touche} onPress={() => basculer(option)} accessibilityRole="checkbox" accessibilityState={{ checked: choisie }} accessibilityLabel={`${nom}, ${euros(montant)}`}>
        <Animated.View style={[styles.choisie, cadre]} />
        <View style={styles.nom}>
          <Text style={[textes.etiquette, styles.centre, choisie ? styles.vif : styles.pale]} maxFontSizeMultiplier={1}>
            {NOMS[option]}
          </Text>
        </View>
        <Text style={[textes.etiquette, choisie ? styles.or : styles.pale]} maxFontSizeMultiplier={1.1}>
          {euros(montant)}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function Dessin({ rang, dessin, x, choisie }: { rang: number; dessin: SkPicture; x: number; choisie: boolean }) {
  const { etat, elan } = useChoix(choisie);
  // Les dessins éclosent l'un après l'autre pendant que le panneau entre.
  const eclos = useSharedValue(0);
  useEffect(() => {
    eclos.set(withDelay(260 + 70 * rang, withTiming(1, { duration: 380, easing: Easing.out(Easing.back(2.2)), reduceMotion: ReduceMotion.Never })));
  }, [eclos, rang]);
  const lieu = useDerivedValue(() => [{ translateX: x }, { translateY: HAUT_DU_DESSIN - 9 * elan.get() }, { rotate: 0.16 * elan.get() }, { scale: eclos.get() * (0.82 + 0.1 * etat.get() + 0.16 * elan.get()) }]);
  return (
    <Group transform={lieu}>
      <Picture picture={dessin} />
    </Group>
  );
}

const styles = StyleSheet.create({
  rang: { flexDirection: 'row', gap: ECART },
  toile: { position: 'absolute', left: 0, right: 0, top: 0, height: 62 },
  case: { flex: 1 },
  touche: { minHeight: 114, paddingTop: 58, paddingBottom: 6, alignItems: 'center', justifyContent: 'space-between', borderRadius: 16, backgroundColor: voile(couleurs.indigo, 0.6) },
  choisie: { ...StyleSheet.absoluteFill, borderRadius: 16, borderWidth: 2, borderColor: couleurs.or, backgroundColor: voile(couleurs.or, 0.16) },
  nom: { minHeight: 34, justifyContent: 'center' },
  centre: { textAlign: 'center' },
  vif: { color: couleurs.creme },
  or: { color: couleurs.or },
  pale: { color: couleurs.acier },
});
