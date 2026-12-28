import { Skia, type SkImage } from '@shopify/react-native-skia';
import { PixelRatio } from 'react-native';
import { makeMutable, type SharedValue } from 'react-native-reanimated';

import { mettreEnImage } from '../images';
import { Crayon, type Tons } from '../villes/crayon';
import { BANDES, MOTIF, type Bande, type NomDeBande } from './motifs';

export { MOTIF, type NomDeBande } from './motifs';

export interface BandePrete extends Omit<Bande, 'dessiner' | 'nuit' | 'jour'> {
  /** Le même dessin aux couleurs de la nuit, fenêtres allumées, et à celles du matin : on fond l'un dans l'autre. */
  nuit: SharedValue<SkImage | null>;
  jour: SharedValue<SkImage | null>;
}

function dessiner({ dessus, dessous, dessiner: tracer }: Bande, tons: Tons, graine: number, allumees: boolean, attente: number): SharedValue<SkImage | null> {
  const finesse = Math.min(2, PixelRatio.get());
  const [l, h] = [MOTIF * finesse, (dessus + dessous) * finesse];
  const enregistreur = Skia.PictureRecorder();
  const toile = enregistreur.beginRecording(Skia.XYWHRect(0, 0, l, h));
  toile.scale(finesse, finesse);
  toile.translate(0, dessus);
  const crayon = new Crayon(toile, tons, graine);
  tracer(crayon);
  if (allumees) {
    const lumiere = Skia.Paint();
    lumiere.setAntiAlias(true);
    lumiere.setColor(Skia.Color('#F6C65B'));
    for (const lot of crayon.finir()) toile.drawPath(lot, lumiere);
  }
  const dessin = enregistreur.finishRecordingAsPicture();
  const image = makeMutable<SkImage | null>(null);
  if (attente) setTimeout(() => mettreEnImage(image, dessin, l, h), attente);
  else mettreEnImage(image, dessin, l, h);
  return image;
}

let pretes: Record<NomDeBande, BandePrete> | null = null;

/** Dessine le paysage une seule fois. `ecart` espace les images, en millisecondes, pour ne pas retenir l'affichage. */
export function preparerLePaysage(ecart = 0): Record<NomDeBande, BandePrete> {
  if (!pretes) {
    const paires = BANDES.map((bande, i) => {
      const { nom, dessus, dessous, vitesse } = bande;
      return [nom, { nom, dessus, dessous, vitesse, nuit: dessiner(bande, bande.nuit, 60 + i, true, 2 * i * ecart), jour: dessiner(bande, bande.jour, 60 + i, false, (2 * i + 1) * ecart) }] as const;
    });
    pretes = Object.fromEntries(paires) as Record<NomDeBande, BandePrete>;
  }
  return pretes;
}
