import { Canvas, Group } from '@shopify/react-native-skia';
import { memo, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';

import { doux, melanger, partie, sortieDouce } from '@/dessin/calculs';
import { usePolice } from '@/dessin/gare/police';
import { useHorloge } from '@/dessin/horloge';
import { Chien } from '@/dessin/objets/Chien';
import { KitNuit } from '@/dessin/objets/KitNuit';
import type { Disposition } from '@/dessin/objets/lieux';
import { Plateau } from '@/dessin/objets/Plateau';
import { Valise } from '@/dessin/objets/Valise';
import { Velo } from '@/dessin/objets/Velo';
import { enChamp, type Camera, type Champ, type Transformation } from '@/dessin/voiture/camera';
import { cadrer, hautDeVoiture, type Zone } from '@/dessin/voiture/geometrie';
import type { Literie } from '@/dessin/voiture/literies';
import { TrainDessus, trainDejaDessine } from '@/dessin/voiture/TrainDessus';
import type { Confort, Ville } from '@/domaine/destinations';

import { descenteDuQuai } from '../compostage/miseEnPage';
import type { Objets } from './useObjets';

interface Props {
  ville: Ville;
  nuit: string;
  confort: Confort;
  places: readonly number[];
  zone: Zone;
  /** La zone de la scène d'avant : le passage part du cadrage qu'elle avait. */
  zoneAvant: Zone;
  /** Le cadrage de la scène d'avant, tel qu'elle l'a laissé ; absent quand on arrive par une adresse. */
  vueAvant: SharedValue<Champ> | null;
  entree: SharedValue<number>;
  sortie: SharedValue<number>;
  /** De 0 à 1, dès le toucher sur « Composter mon billet » : les commandes s'en vont. */
  rangees: SharedValue<number>;
  hauteur: number;
  reduit: boolean;
  camera: Camera;
  literies: readonly Literie[];
  disposition: Disposition;
  objets: Objets;
}

/** La même voiture que la scène d'avant, reprise là où elle l'a laissée, avec les objets par-dessus. */
export const Toile = memo(function Toile({ ville, nuit, confort, places, zone, zoneAvant, vueAvant, entree, sortie, rangees, hauteur, reduit, camera, literies, disposition, objets }: Props) {
  const horloge = useHorloge();
  const police = usePolice(12);
  const { largeur } = zone;
  const [centreAvant, centre] = [(zoneAvant.haut + zoneAvant.bas) / 2, (zone.haut + zone.bas) / 2];
  // Au retour, la scène d'avant se remonte sur son cadrage d'origine : c'est lui qu'il faut rejoindre.
  const origine = enChamp(cadrer(confort, places, zoneAvant));

  // La toile se fond sur celle de la scène d'avant, qui montre la même image, puis la caméra part. Sans la police, les numéros manqueraient,
  // sauf si la scène d'avant a déjà dessiné ce train.
  const prete = useSharedValue(0);
  const installe = useSharedValue(0);
  const [dejaDessine] = useState(() => trainDejaDessine(ville, nuit));
  const dessinee = dejaDessine || police !== null;
  useEffect(() => {
    if (!dessinee) return;
    prete.set(withDelay(60, withTiming(1, { duration: 140, reduceMotion: ReduceMotion.Never })));
    installe.set(withDelay(160, withTiming(1, { duration: 640, reduceMotion: ReduceMotion.Never })));
  }, [dessinee, installe, prete]);
  const arrivee = useSharedValue(false);
  const visible = useAnimatedStyle(() => ({ opacity: prete.get() * partie(entree.get(), 0.05, 0.4) }));

  const { vue } = camera;
  const repere = useDerivedValue<Transformation>(() => {
    const e = entree.get();
    if (e === 1 && installe.get() === 1 && !arrivee.get()) arrivee.set(true);
    // Le quai du compostage descend sur la même courbe et pousse la voiture hors champ. Dans la toile, ce mouvement ne se fige pas
    // pendant que l'autre scène se monte.
    // Avant de partir, elle se soulève un peu avec les commandes : l'écran ne s'arrête pas entre le toucher et la descente.
    const bas = reduit ? 0 : descenteDuQuai(sortie.get()) * (hauteur + 60) - 34 * rangees.get() - 30 * sortieDouce(partie(sortie.get(), 0, 0.17));
    const t = reduit ? 1 : doux(installe.get()) * doux(partie(e, 0.35, 1));
    const avant = vueAvant && !arrivee.get() ? vueAvant.get() : origine;
    const ici = vue.get();
    return [
      { translateX: largeur / 2 },
      { translateY: melanger(centreAvant, centre, t) + bas },
      { scale: 1 / melanger(avant.champ, ici.champ, t) },
      { translateX: -melanger(avant.x, ici.x, t) },
      { translateY: -melanger(avant.y, ici.y, t) },
    ];
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, visible]}>
      <Canvas style={StyleSheet.absoluteFill}>
        <TrainDessus ville={ville} nuit={nuit} camera={camera} repere={repere} literies={literies} horloge={horloge}>
          <Group transform={[{ translateY: hautDeVoiture(confort) }]}>
            <Valise objet={objets['grand-bagage']} pose={disposition.valise} />
            <Velo objet={objets.velo} pose={disposition.velo} />
            {disposition.plateaux.map((pose, i) => (
              <Plateau key={i} objet={objets['petit-dejeuner']} pose={pose} horloge={horloge} />
            ))}
            <Chien objet={objets.animal} pose={disposition.panier} horloge={horloge} />
            {disposition.oreillers.map((oreiller, i) => (
              <KitNuit key={i} objet={objets['kit-nuit']} oreiller={oreiller} rang={i} />
            ))}
          </Group>
        </TrainDessus>
      </Canvas>
    </Animated.View>
  );
});
