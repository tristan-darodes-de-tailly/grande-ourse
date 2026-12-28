import { Group, Picture, Skia, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { PixelRatio } from 'react-native';
import { ReduceMotion, useAnimatedReaction, useDerivedValue, useSharedValue, withTiming, Easing, type SharedValue } from 'react-native-reanimated';

import { mettreEnImage } from '../images';
import { enregistrer } from '../train/pinceau';
import { MARGE_DU_TABLEAU as MARGE, TITRE_DU_TABLEAU as TITRE, mesuresDuTableau } from './miseEnPage';
import { COLONNES_DE_LETTRES, MOTS, PALETTES, TAMBOUR, chute, composer, etats, type Partition } from './palettes';
import { usePolice } from './police';

const TITRES = [
  ['DESTINATION', 'DÉPART', 'VOIE'],
  ['NUIT DU', 'DÈS', 'VOY.'],
] as const;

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
  const encre = useMemo(() => Skia.Paint(), []);
  // Deux dessins : les palettes posées, refait seulement quand l'une d'elles part ou arrive, et celles qui tombent, refait à chaque image.
  const parties = useDerivedValue(() => etats(partition.get().suites, temps.get(), false));
  const posees = useDerivedValue(() => etats(partition.get().suites, temps.get(), true));
  // L'image se lit dans chaque valeur dérivée : cachée ici, elle ne les ferait pas recalculer.
  const dessiner = (image: SkImage | null, tracer: (moitie: (lettre: number, bas: boolean, lieu: { x: number; y: number }, y: number, hauteur: number) => void) => void) => {
    'worklet';
    const enregistreur = Skia.PictureRecorder();
    const toile = enregistreur.beginRecording(Skia.XYWHRect(0, 0, m.l, m.h));
    if (image) {
      tracer((lettre, bas, lieu, y, hauteur) => {
        toile.drawImageRect(
          image,
          Skia.XYWHRect((lettre % COLONNES_DE_LETTRES) * lp, Math.floor(lettre / COLONNES_DE_LETTRES) * hp + (bas ? hp / 2 : 0), lp, hp / 2),
          Skia.XYWHRect(lieu.x, lieu.y + y, l, hauteur),
          encre,
        );
      });
    }
    return enregistreur.finishRecordingAsPicture();
  };
  const auRepos = useDerivedValue(() => {
    const { suites } = partition.get();
    const [enRoute, finies] = [parties.get(), posees.get()];
    return dessiner(lettres.get(), (moitie) => {
      'worklet';
      for (let i = 0; i < cases.length; i += 1) {
        const [lieu, suite] = [cases[i], suites[i]];
        const finie = Math.floor(finies / 2 ** i) % 2 === 1;
        if (!lieu || !suite || (!finie && Math.floor(enRoute / 2 ** i) % 2 === 1)) continue;
        const lettre = (finie ? suite[suite.length - 1] : suite[0]) ?? 0;
        moitie(lettre, false, lieu, 0, h / 2);
        moitie(lettre, true, lieu, h / 2, h / 2);
      }
    });
  });
  const enChute = useDerivedValue(() => {
    const { suites } = partition.get();
    const t = temps.get();
    const [enRoute, finies] = [parties.get(), posees.get()];
    return dessiner(lettres.get(), (moitie) => {
      'worklet';
      for (let i = 0; i < cases.length; i += 1) {
        const lieu = cases[i];
        if (!lieu || Math.floor(finies / 2 ** i) % 2 === 1 || Math.floor(enRoute / 2 ** i) % 2 === 0) continue;
        const { de, vers, t: f } = chute(suites[i] ?? [0], i, t);
        moitie(vers, false, lieu, 0, h / 2);
        moitie(de, true, lieu, h / 2, h / 2);
        // La palette qui tombe : le haut de l'ancienne lettre se replie, puis le bas de la nouvelle se déplie.
        if (f < 0.5) moitie(de, false, lieu, h * f, h * (0.5 - f));
        else moitie(vers, true, lieu, h / 2, h * (f - 0.5));
      }
    });
  });

  return (
    <Group>
      <Picture picture={cadre} />
      <Picture picture={auRepos} />
      <Picture picture={enChute} />
    </Group>
  );
}
