import { Canvas, Circle, Group, Path, Picture, RadialGradient, Rect, Skia, vec, type SkPath } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { borner, doux, melanger, partie, rebond, sortieDouce } from '@/dessin/calculs';
import { HAUT_DU_LAMPADAIRE, dessinerCadran, dessinerColonne, dessinerLampadaire, dessinerMarquise, dessinerQuai, dessinerToits, dessinerVoie } from '@/dessin/gare/decor';
import { HAUT_DU_TABLEAU, mesuresDuTableau, niveauDeLArche, niveauDuQuai, trainAQuai, type Marges } from '@/dessin/gare/miseEnPage';
import { usePolice } from '@/dessin/gare/police';
import { Tableau } from '@/dessin/gare/Tableau';
import { moment } from '@/dessin/gare/temps';
import { useHorloge } from '@/dessin/horloge';
import { Montrer } from '@/dessin/train/Montrer';
import { enregistrer } from '@/dessin/train/pinceau';
import { HAUTEUR, NEZ, PORTE, QUEUE, dessinerProfil } from '@/dessin/train/profil';
import { hautDeVoiture } from '@/dessin/voiture/geometrie';
import type { Nuit } from '@/domaine/calendrier';
import type { Confort } from '@/domaine/destinations';
import { VOYAGEURS_MAX } from '@/domaine/etapes';
import { couleurs, voile } from '@/theme/couleurs';

import { Ciel, Lune } from './Ciel';
import { arrivee, decalageDuRideau } from './temps';
import { Voyageur } from './Voyageur';

const LAMPADAIRES = [0.16, 0.45, 0.74] as const;
/** Heure affichée par l'horloge tant que le voyageur choisit, en minutes. */
const APRES_MIDI = 17 * 60 + 10;

interface Props {
  largeur: number;
  hauteur: number;
  marges: Marges;
  reduit: boolean;
  nuits: readonly Nuit[];
  confort: Confort;
  /** Heure du départ, en minutes. */
  depart: number;
  dejaEcrit: boolean;
  entree: SharedValue<number>;
  sortie: SharedValue<number>;
  position: SharedValue<number>;
  /** 1 pendant qu'on parcourt les dates : le soir tombe pour laisser voir la lune. */
  veillee: SharedValue<number>;
  texte: SharedValue<number[] | null>;
  /** L'entrée de la scène, celle que suit le rideau ; `entree` peut partir un peu plus tard. */
  passage: SharedValue<number>;
  presences: readonly SharedValue<number>[];
  sens: readonly SharedValue<number>[];
}

/** Tout le dessin du quai. Mémorisé : rien de ce que choisit le voyageur ne le réenregistre. */
export const Gare = memo(function Gare({ largeur, hauteur, marges, reduit, nuits, confort, depart, dejaEcrit, passage, entree, sortie, position, veillee, texte, presences, sens }: Props) {
  const horloge = useHorloge();
  const police = usePolice(20);
  const quai = niveauDuQuai(hauteur, marges);
  const profondeur = hauteur - quai;
  const horizon = quai - 14;
  const hautDuTableau = marges.top + HAUT_DU_TABLEAU;
  const tableau = mesuresDuTableau(largeur);
  const sousLeTableau = hautDuTableau + tableau.h;
  const arche = niveauDeLArche(largeur, marges);
  const cielLibre = quai - sousLeTableau;
  const rayon = Math.min(36, cielLibre * 0.125);
  // Sur un écran court, tout ce qui se dresse sur le quai rapetisse pour rester sous le tableau.
  const taille = Math.min(1, cielLibre / 280);

  const dessins = useMemo(() => {
    return {
      ...preparerToits(largeur),
      voie: enregistrer(-30, -30, largeur + 60, 40, (p) => dessinerVoie(p, largeur)),
      quai: enregistrer(-30, -30, largeur + 60, profondeur + 40, (p) => dessinerQuai(p, largeur, profondeur)),
      marquise: enregistrer(-40, -80, largeur + 80, arche + 90, (p) => dessinerMarquise(p, largeur, arche)),
      gauche: enregistrer(-20, 0, 120, hauteur, (p) => dessinerColonne(p, arche - 24, quai + 20, 1)),
      droite: enregistrer(-100, 0, 120, hauteur, (p) => dessinerColonne(p, arche - 24, quai + 20, -1)),
      lampadaire: enregistrer(-20, -200, 40, 204, dessinerLampadaire),
      cadran: enregistrer(-50, -100, 100, 150, (p) => dessinerCadran(p, rayon)),
    };
  }, [arche, hauteur, largeur, profondeur, quai, rayon]);
  const profil = useMemo(() => enregistrer(NEZ - 10, -10, QUEUE - NEZ + 20, HAUTEUR + 20, (p) => dessinerProfil(p, police)), [police]);

  const obscurite = useDerivedValue(() => Math.max(2 * moment(sortie.get(), 'jour'), 1.25 * veillee.get()));

  // Le décor entre par la droite, comme poussé sur une scène ; la marquise et ce qui y pend descendent des cintres.
  const fondu = useAnimatedStyle(() => ({ opacity: reduit ? entree.get() : 1 }));
  // `entree` se lit dans chaque valeur dérivée : cachée dans une fonction, elle ne la ferait pas recalculer.
  const e = (avancee: number, debut: number, fin: number) => {
    'worklet';
    return reduit ? 1 : arrivee(avancee, debut, fin);
  };
  // Quand la vue bascule au-dessus du train, la gare s'écarte : le haut monte, le quai descend.
  const ecart = useDerivedValue(() => (reduit ? 0 : doux(moment(sortie.get(), 'bascule'))));
  const fond = useDerivedValue(() => [{ translateX: (1 - doux(e(entree.get(), 0, 0.75))) * (largeur + 30) }]);
  const rideau = useDerivedValue(() => [{ translateX: reduit ? 0 : decalageDuRideau(passage.get(), largeur) }]);
  const lieuDesToits = useDerivedValue(() => [{ translateX: (1 - sortieDouce(e(entree.get(), 0.2, 1.1))) * largeur * 0.5 }, { translateY: horizon - 10 + 120 * ecart.get() }, { scaleY: taille }]);
  const lieuDuQuai = useDerivedValue(() => [{ translateX: (1 - sortieDouce(e(entree.get(), 0.1, 0.95))) * largeur * 1.5 }, { translateY: quai + ecart.get() * (profondeur + 60) }]);
  const haut = useDerivedValue(() => [{ translateY: (rebond(e(entree.get(), 0.4, 1.05), 0.9) - 1) * (arche + 70) - ecart.get() * (arche + 200) }]);
  const lieuDuTableau = useDerivedValue(() => [
    { translateX: tableau.x },
    { translateY: hautDuTableau + (rebond(e(entree.get(), 0.6, 1.2), 1.3) - 1) * (hautDuTableau + tableau.h + 80) - ecart.get() * (arche + 200) },
  ]);
  const xHorloge = Math.max(64, largeur * 0.2);
  const lieuDeLHorloge = useDerivedValue(() => {
    const t = e(entree.get(), 0.7, 1.35);
    // Elle finit d'arriver en se balançant au bout de sa tige.
    const balance = reduit ? 0 : 0.2 * Math.sin(t * 9) * (1 - t);
    return [
      { translateX: xHorloge },
      { translateY: arche - 58 + (sortieDouce(t) - 1) * (arche + 80) - ecart.get() * (arche + 260) },
      { rotate: balance },
      { translateY: rayon + 62 },
    ];
  });

  const nuitSurLeQuai = useDerivedValue(() => 0.5 * partie(obscurite.get(), 0.3, 2));
  const fenetres = useDerivedValue(() => partie(obscurite.get(), 0.6, 1.4));

  const { zoom, toit, arret } = trainAQuai(largeur, hauteur, marges);
  const arretDuTrain = largeur / 2 - (hautDeVoiture(confort) + arret) * zoom;
  const train = useDerivedValue(() => {
    const t = moment(sortie.get(), 'train');
    // Il freine jusqu'à l'arrêt, puis la caisse tangue un peu sur ses ressorts.
    const reste = (1 - t) ** 2.6;
    const course = largeur - NEZ * zoom - arretDuTrain + 40;
    const apres = partie(sortie.get(), 0.555, 0.66);
    const tangage = t >= 1 && apres < 1 ? Math.sin(apres * 15) * (1 - apres) * 5 : 0;
    return [{ translateX: arretDuTrain + course * reste - tangage }, { translateY: toit }, { scale: zoom }];
  });
  // Une fois la bascule commencée, c'est la scène de la voiture qui dessine le train.
  const trainVisible = useDerivedValue(() => moment(sortie.get(), 'train') > 0 && moment(sortie.get(), 'bascule') < 0.06 && !reduit);

  const aiguilles = { depart, apresMidi: APRES_MIDI };
  const porte = largeur / 2 + (PORTE - arret) * zoom;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, fondu]}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group transform={rideau}>
          <Ciel largeur={largeur} horizon={horizon} obscurite={obscurite} horloge={horloge} />
          <Lune nuits={nuits} position={position} obscurite={obscurite} largeur={largeur} haut={sousLeTableau + cielLibre * 0.3} horizon={horizon} />
          <Group transform={lieuDesToits}>
            <Picture picture={dessins.toits} />
            <Path path={dessins.vitres} color={couleurs.or} opacity={fenetres} />
          </Group>
        </Group>
        <Group transform={lieuDuQuai}>
          <Picture picture={dessins.voie} />
        </Group>
        <Montrer si={trainVisible}>
          <Group transform={train}>
            <Picture picture={profil} />
          </Group>
        </Montrer>
        <Group transform={lieuDuQuai}>
          <Picture picture={dessins.quai} />
          <Rect x={-20} y={0} width={largeur + 40} height={profondeur} color={couleurs.nuit} opacity={nuitSurLeQuai} />
          {LAMPADAIRES.map((part, i) => (
            <Lampadaire key={part} x={largeur * part} taille={taille} rang={i} obscurite={obscurite} entree={entree} largeur={largeur} reduit={reduit}>
              <Picture picture={dessins.lampadaire} />
            </Lampadaire>
          ))}
        </Group>
        <Group transform={rideau}>
          {Array.from({ length: VOYAGEURS_MAX }, (_, i) => {
            const [presence, regard] = [presences[i], sens[i]];
            if (!presence || !regard) return null;
            return (
              <Voyageur
                key={i}
                rang={i}
                presence={presence}
                sens={regard}
                sortie={sortie}
                horloge={horloge}
                x={largeur * (0.76 - 0.2 * i)}
                sol={quai + (i % 2 ? 50 : 66)}
                porte={porte}
                bordDuQuai={quai + 8}
                taille={taille}
              />
            );
          })}
        </Group>
        <Group transform={haut}>
          <Picture picture={dessins.marquise} />
        </Group>
        <Group transform={lieuDeLHorloge}>
          <Picture picture={dessins.cadran} />
          <Aiguilles rayon={rayon} {...aiguilles} position={position} sortie={sortie} />
        </Group>
        <Colonnes gauche={dessins.gauche} droite={dessins.droite} largeur={largeur} fond={fond} ecart={ecart} />
        <Group transform={lieuDuTableau}>
          <Tableau largeur={largeur} texte={texte} dejaEcrit={dejaEcrit} />
        </Group>
      </Canvas>
    </Animated.View>
  );
});

function preparerToits(largeur: number): { toits: Dessin; vitres: SkPath } {
  let vitres = Skia.Path.Make();
  const toits = enregistrer(-40, -190, largeur + 80, 200, (p) => {
    vitres = dessinerToits(p, largeur);
  });
  return { toits, vitres };
}

type Dessin = ReturnType<typeof enregistrer>;

/** Les deux colonnes : celle de gauche mène le décor quand il entre, l'autre le ferme. */
function Colonnes({ gauche, droite, largeur, fond, ecart }: { gauche: Dessin; droite: Dessin; largeur: number; fond: SharedValue<{ translateX: number }[]>; ecart: SharedValue<number> }) {
  const g = useDerivedValue(() => [{ translateX: 5 + (fond.get()[0]?.translateX ?? 0) - 90 * ecart.get() }]);
  const d = useDerivedValue(() => [{ translateX: largeur - 5 + (fond.get()[0]?.translateX ?? 0) + 90 * ecart.get() }]);
  return (
    <>
      <Group transform={g}>
        <Picture picture={gauche} />
      </Group>
      <Group transform={d}>
        <Picture picture={droite} />
      </Group>
    </>
  );
}

const FAISCEAU = Skia.Path.MakeFromSVGString(`M-9 ${-HAUT_DU_LAMPADAIRE + 22}H9L52 2C30 12 -30 12 -52 2Z`) ?? Skia.Path.Make();

function Lampadaire({ x, taille, rang, obscurite, entree, largeur, reduit, children }: { x: number; taille: number; rang: number; obscurite: SharedValue<number>; entree: SharedValue<number>; largeur: number; reduit: boolean; children: React.ReactNode }) {
  const lieu = useDerivedValue(() => {
    const t = reduit ? 1 : sortieDouce(arrivee(entree.get(), 0.25 + rang * 0.1, 1.05 + rang * 0.1));
    return [{ translateX: x + (1 - t) * largeur * 0.7 }, { translateY: 26 }, { scale: taille }];
  });
  const lumiere = useDerivedValue(() => {
    const t = partie(obscurite.get(), 0.65 + rang * 0.4, 0.85 + rang * 0.4);
    // Le tube hésite avant de tenir.
    return t < 0.3 ? t * 2.6 : t < 0.55 ? 0.2 : t;
  });
  return (
    <Group transform={lieu}>
      <Group opacity={lumiere}>
        <Path path={FAISCEAU}>
          <RadialGradient c={vec(0, -HAUT_DU_LAMPADAIRE + 10)} r={HAUT_DU_LAMPADAIRE + 14} colors={[voile(couleurs.or, 0.5), voile(couleurs.or, 0.1)]} />
        </Path>
        <Group transform={FLAQUE}>
          <Circle cx={0} cy={0} r={74}>
            <RadialGradient c={vec(0, 0)} r={74} colors={[voile(couleurs.or, 0.55), voile(couleurs.or, 0)]} />
          </Circle>
        </Group>
      </Group>
      {children}
      <Group opacity={lumiere}>
        <Circle cx={0} cy={-HAUT_DU_LAMPADAIRE + 10} r={56}>
          <RadialGradient c={vec(0, -HAUT_DU_LAMPADAIRE + 10)} r={56} colors={['#FFE9B0', voile(couleurs.or, 0.42), voile(couleurs.or, 0)]} positions={[0, 0.3, 1]} />
        </Circle>
        <Circle cx={0} cy={-HAUT_DU_LAMPADAIRE + 10} r={9} color="#FFFBEA" />
      </Group>
    </Group>
  );
}
const FLAQUE = [{ translateY: 4 }, { scaleY: 0.2 }];

/** Les aiguilles tournent avec la réglette, et filent jusqu'à l'heure du départ quand le soir tombe. */
function Aiguilles({ rayon, depart, apresMidi, position, sortie }: { rayon: number; depart: number; apresMidi: number; position: SharedValue<number>; sortie: SharedValue<number> }) {
  const tours = Math.PI * 2;
  const minutes = useDerivedValue(() => melanger(apresMidi, depart, doux(moment(sortie.get(), 'jour'))));
  // D'une nuit à l'autre, un tour de cadran pour la petite aiguille, deux pour la grande : posées, elles redisent la même heure.
  const petite = useDerivedValue(() => [{ rotate: (minutes.get() / 720) * tours + (position.get() % 1) * tours }]);
  const grande = useDerivedValue(() => [{ rotate: (minutes.get() / 60) * tours + (position.get() % 1) * 2 * tours }]);
  const traces = useMemo(
    () => ({
      petite: Skia.PathBuilder.Make().addRRect(Skia.RRectXY(Skia.XYWHRect(-2.2, -rayon * 0.52, 4.4, rayon * 0.62), 2, 2)).build(),
      grande: Skia.PathBuilder.Make().addRRect(Skia.RRectXY(Skia.XYWHRect(-1.6, -rayon * 0.82, 3.2, rayon * 0.96), 1.6, 1.6)).build(),
    }),
    [rayon],
  );
  const lueur = useDerivedValue(() => 0.5 * borner(moment(sortie.get(), 'jour') * 2 - 0.6));
  return (
    <>
      <Circle cx={0} cy={0} r={rayon * 2.1} opacity={lueur}>
        <RadialGradient c={vec(0, 0)} r={rayon * 2.1} colors={[voile(couleurs.lueur, 0.9), voile(couleurs.or, 0)]} />
      </Circle>
      <Group transform={petite}>
        <Path path={traces.petite} color={couleurs.encre} />
      </Group>
      <Group transform={grande}>
        <Path path={traces.grande} color={couleurs.encre} />
      </Group>
      <Circle cx={0} cy={0} r={3.6} color={couleurs.signal} />
    </>
  );
}
