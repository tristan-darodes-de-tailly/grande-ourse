import { Canvas, Group, Picture, RoundedRect } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { doux, melanger, partie } from '@/dessin/calculs';
import { trainAQuai, type Marges } from '@/dessin/gare/miseEnPage';
import { usePolice } from '@/dessin/gare/police';
import { moment } from '@/dessin/gare/temps';
import { useHorloge } from '@/dessin/horloge';
import { enregistrer } from '@/dessin/train/pinceau';
import { HAUTEUR, NEZ, QUEUE, dessinerProfil } from '@/dessin/train/profil';
import { type Camera, type Transformation } from '@/dessin/voiture/camera';
import type { Cadre, Zone } from '@/dessin/voiture/geometrie';
import type { Literie } from '@/dessin/voiture/literies';
import { TrainDessus } from '@/dessin/voiture/TrainDessus';
import type { Ville } from '@/domaine/destinations';
import { couleurs } from '@/theme/couleurs';

interface Props {
  ville: Ville;
  nuit: string;
  largeur: number;
  hauteur: number;
  marges: Marges;
  zone: Zone;
  /** Point du train arrêté au milieu de l'écran, dans le repère du train. */
  arret: number;
  reduit: boolean;
  entree: SharedValue<number>;
  camera: Camera;
  literies: readonly Literie[];
  /** Cadre rouge sur une place déjà prise qu'on vient de toucher, dans le repère du train. */
  refus: SharedValue<Cadre>;
  alerte: SharedValue<number>;
}

/**
 * Le train, du quai jusqu'au-dessus. La caisse vue de côté s'aplatit pendant que le toit se déploie, puis la caméra
 * fait un quart de tour et le toit s'ouvre. Mémorisé : choisir une place ne réenregistre pas la toile.
 */
export const Toile = memo(function Toile({ ville, nuit, largeur, hauteur, marges, zone, arret, reduit, entree, camera, literies, refus, alerte }: Props) {
  const horloge = useHorloge();
  const police = usePolice(20);
  const profil = useMemo(() => enregistrer(NEZ - 10, -10, QUEUE - NEZ + 20, HAUTEUR + 20, (p) => dessinerProfil(p, police)), [police]);
  const quai = trainAQuai(largeur, hauteur, marges);
  const centre = (zone.haut + zone.bas) / 2;

  const visible = useDerivedValue(() => (reduit ? entree.get() : moment(entree.get(), 'bascule') > 0 ? 1 : 0));
  const angle = useDerivedValue(() => (reduit ? Math.PI / 2 : doux(moment(entree.get(), 'bascule')) * (Math.PI / 2)));
  const deploye = useDerivedValue(() => Math.sin(angle.get()));
  const cote = useDerivedValue(() => [{ rotate: Math.PI / 2 }, { scaleY: Math.cos(angle.get()) }]);
  const coteVisible = useDerivedValue(() => (angle.get() < Math.PI / 2 - 0.01 ? 1 : 0));
  const sol = useDerivedValue(() => (reduit ? 1 : partie(moment(entree.get(), 'bascule'), 0.1, 0.9)));
  const ouvert = useDerivedValue(() => (reduit ? 1 : doux(moment(entree.get(), 'toit'))));

  const { vue, recul } = camera;
  const repere = useDerivedValue<Transformation>(() => {
    const { x, y, champ } = vue.get();
    const tour = reduit ? 1 : doux(moment(entree.get(), 'quart'));
    const zoom = 1 / (champ * (1 + 0.28 * recul.get()));
    return [
      { translateX: largeur / 2 },
      { translateY: melanger(quai.toit, centre, tour) },
      { rotate: (-Math.PI / 2) * (1 - tour) },
      { scale: melanger(quai.zoom, zoom, tour) },
      { translateX: -x * tour },
      { translateY: -melanger(arret, y, tour) },
    ];
  });

  const cadreRefuse = useDerivedValue(() => {
    const { x, y, l, h } = refus.get();
    return { rect: { x: x - 2, y: y - 2, width: l + 4, height: h + 4 }, rx: 7, ry: 7 };
  });

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Group opacity={visible}>
        <TrainDessus
          ville={ville}
          nuit={nuit}
          camera={camera}
          repere={repere}
          literies={literies}
          horloge={horloge}
          deploye={deploye}
          ouvert={ouvert}
          sol={sol}
          profil={
            <Group transform={cote} opacity={coteVisible}>
              <Picture picture={profil} />
            </Group>
          }
        >
          <RoundedRect rect={cadreRefuse} style="stroke" strokeWidth={4} color={couleurs.signal} opacity={alerte} />
        </TrainDessus>
      </Group>
    </Canvas>
  );
});
