import { Group, Picture, Skia, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { PixelRatio } from 'react-native';
import { ReduceMotion, useAnimatedReaction, useDerivedValue, useSharedValue, withTiming, Easing, type SharedValue } from 'react-native-reanimated';

import { mettreEnImage } from '../images';
import { enregistrer } from '../train/pinceau';
import { COLONNES_DE_LETTRES, MOTS, PALETTES, PAR_RANGEE, TAMBOUR, chute, composer, type Partition } from './palettes';
import { usePolice } from './police';

const MARGE = 12;
const TITRE = 15;
const TITRES = [
  ['DESTINATION', 'DÉPART', 'VOIE'],
  ['NUIT DU', 'DÈS', 'VOY.'],
] as const;

/** Dimensions du tableau pour une largeur d'écran. */
export function mesuresDuTableau(largeur: number) {
  const l = largeur - 28;
  const pas = (l - 2 * MARGE) / (PAR_RANGEE + 1.3);
  const haut = pas * 1.44;
  const rangee = TITRE + haut + 7;
  return { x: 14, l, pas, haut, rangee, h: 2 * rangee + 12 };
}

interface Props {
  largeur: number;
  /** Rangs des lettres à afficher ; nul tant que le tableau doit rester vide. */
  texte: SharedValue<number[] | null>;
  /** Vrai s'il faut afficher le premier texte sans le faire claquer (retour depuis la voiture). */
  dejaEcrit: boolean;
}

/** Le tableau des départs : les palettes tombent une à une jusqu'à la bonne lettre. Son coin haut gauche est à zéro. */
export function Tableau({ largeur, texte, dejaEcrit }: Props) {
  const m = useMemo(() => mesuresDuTableau(largeur), [largeur]);
  const finesse = Math.min(3, PixelRatio.get());
  const police = usePolice(m.haut * 0.78);
  const petite = usePolice(10);
  const lettres = useSharedValue<SkImage | null>(null);
  const partition = useSharedValue<Partition>({ suites: Array.from({ length: PALETTES }, () => [0]), duree: 0 });
  const temps = useSharedValue(0);
  const commence = useSharedValue(false);

  // Toutes les palettes du tambour, dessinées une seule fois côte à côte.
  const [lp, hp] = [Math.round((m.pas - 2) * finesse), Math.round(m.haut * finesse)];
  useEffect(() => {
    if (!police) return;
    const rangees = Math.ceil(TAMBOUR.length / COLONNES_DE_LETTRES);
    const dessin = enregistrer(0, 0, lp * COLONNES_DE_LETTRES, hp * rangees, (p) => {
      [...TAMBOUR].forEach((lettre, i) => {
        p.dans((i % COLONNES_DE_LETTRES) * lp, Math.floor(i / COLONNES_DE_LETTRES) * hp, 0, finesse, finesse, () => {
          const [l, h] = [lp / finesse, hp / finesse];
          p.boite(0, 0, l, h, 3, '#232B52');
          p.rect(0, h * 0.5, l, h * 0.44, '#1B2246');
          p.mot(lettre, l / 2, h * 0.755, police, '#FFE9B8');
          p.rect(0, h / 2 - 0.6, l, 1.2, '#0A0F24');
        });
      });
    });
    mettreEnImage(lettres, dessin, lp * COLONNES_DE_LETTRES, hp * rangees);
  }, [finesse, hp, lettres, lp, police]);

  useAnimatedReaction(
    () => (lettres.get() ? texte.get() : null),
    (cible) => {
      if (!cible) return;
      if (dejaEcrit && !commence.get()) {
        partition.set({ suites: cible.map((l) => [l]), duree: 0 });
      } else {
        const suite = composer(partition.get(), temps.get(), cible);
        partition.set(suite);
        temps.set(0);
        if (suite.duree > 0) temps.set(withTiming(suite.duree, { duration: suite.duree, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
      }
      commence.set(true);
    },
  );

  const cadre = useMemo(
    () =>
      enregistrer(-4, -70, m.l + 8, m.h + 80, (p) => {
        for (const x of [m.l * 0.06, m.l * 0.94]) p.rect(x - 2, -66, 4, 70, '#0E1533');
        p.boite(0, 3, m.l, m.h, 12, '#070B1C');
        p.boite(0, 0, m.l, m.h, 12, '#0E1533');
        p.boite(0.8, 0.8, m.l - 1.6, m.h - 1.6, 11.4, '#4B5C9C', 1.4);
        if (!petite) return;
        TITRES.forEach((titres, r) => {
          let x = MARGE;
          titres.forEach((titre, i) => {
            const l = (MOTS[i] ?? 1) * m.pas;
            const lt = petite.getTextWidth(titre);
            // Le dernier mot n'a qu'une palette : son titre se cale à droite pour ne pas déborder.
            p.mot(titre, i === 2 ? x + l - 1 - lt / 2 : x + 1 + lt / 2, 6 + r * m.rangee + 10, petite, '#A9B8E8');
            x += l + m.pas * 0.65;
          });
        });
      }),
    [m, petite],
  );

  const cases = useMemo(() => {
    const lieux: { x: number; y: number }[] = [];
    for (let r = 0; r < 2; r += 1) {
      let x = MARGE;
      for (const mot of MOTS) {
        for (let i = 0; i < mot; i += 1) lieux.push({ x: x + i * m.pas, y: 6 + r * m.rangee + TITRE });
        x += (mot + 0.65) * m.pas;
      }
    }
    return lieux;
  }, [m]);

  const [l, h] = [m.pas - 2, m.haut];
  // Un seul élément animé pour les trente-deux palettes : chacune se découpe dans l'image du tambour.
  const palettes = useDerivedValue(() => {
    const enregistreur = Skia.PictureRecorder();
    const toile = enregistreur.beginRecording(Skia.XYWHRect(0, 0, m.l, m.h));
    const image = lettres.get();
    if (image) {
      const encre = Skia.Paint();
      const { suites } = partition.get();
      const t = temps.get();
      const moitie = (lettre: number, bas: boolean, x: number, y: number, hauteur: number) => {
        toile.drawImageRect(
          image,
          Skia.XYWHRect((lettre % COLONNES_DE_LETTRES) * lp, Math.floor(lettre / COLONNES_DE_LETTRES) * hp + (bas ? hp / 2 : 0), lp, hp / 2),
          Skia.XYWHRect(x, y, l, hauteur),
          encre,
        );
      };
      for (let i = 0; i < cases.length; i += 1) {
        const lieu = cases[i];
        if (!lieu) continue;
        const { de, vers, t: f } = chute(suites[i] ?? [0], i, t);
        const { x, y } = lieu;
        moitie(vers, false, x, y, h / 2);
        moitie(de, true, x, y + h / 2, h / 2);
        // La palette qui tombe : le haut de l'ancienne lettre se replie, puis le bas de la nouvelle se déplie.
        if (f > 0 && f < 0.5) moitie(de, false, x, y + h * f, h * (0.5 - f));
        else if (f >= 0.5) moitie(vers, true, x, y + h / 2, h * (f - 0.5));
      }
    }
    return enregistreur.finishRecordingAsPicture();
  });

  return (
    <Group>
      <Picture picture={cadre} />
      <Picture picture={palettes} />
    </Group>
  );
}
