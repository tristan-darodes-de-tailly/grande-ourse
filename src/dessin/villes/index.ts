import { Skia, type SkImage, type SkPath } from '@shopify/react-native-skia';
import { PixelRatio } from 'react-native';
import { makeMutable, type SharedValue } from 'react-native-reanimated';

import { VILLES, type Ville } from '@/domaine/destinations';

import { mettreEnImage } from '../images';
import * as berlin from './berlin';
import { Crayon, HAUT, LARGE, TONS } from './crayon';
import * as generique from './generique';
import * as venise from './venise';
import * as vienne from './vienne';

export interface Plan {
  image: SharedValue<SkImage | null>;
  /** Fenêtres, par lots qui s'allument l'un après l'autre. */
  lots: SkPath[];
}

type Dessin = Record<'lointain' | 'milieu' | 'premier', (c: Crayon) => void>;
// À dessiner : rome, barcelone, copenhague, prague.
const DESSINS: Partial<Record<Ville, Dessin>> = { vienne, venise, berlin };

function dessinerPlan(dessin: (c: Crayon) => void, profondeur: number, graine: number, finesse: number, attente: number): Plan {
  const enregistreur = Skia.PictureRecorder();
  const l = LARGE * 2 * finesse;
  const h = HAUT * finesse;
  const toile = enregistreur.beginRecording(Skia.XYWHRect(0, 0, l, h));
  toile.scale(finesse, finesse);
  toile.translate(LARGE, HAUT);
  const crayon = new Crayon(toile, TONS[profondeur] ?? TONS[0], graine);
  dessin(crayon);
  const image = makeMutable<SkImage | null>(null);
  const dessinFini = enregistreur.finishRecordingAsPicture();
  if (attente) setTimeout(() => mettreEnImage(image, dessinFini, l, h), attente);
  else mettreEnImage(image, dessinFini, l, h);
  return { image, lots: crayon.finir() };
}

const pretes = new Map<string, readonly [Plan, Plan, Plan]>();
/** La ville affichée et la dernière quittée : au-delà, la mémoire d'images d'un téléphone se remplit pour rien. */
const GARDEES = 2;

/**
 * Dessine une ville une seule fois. Appelée dès que sa carte est au centre : au toucher, tout est prêt.
 * `ecart` espace la fabrication des trois plans, en millisecondes, pour que la carte continue de bouger pendant ce temps.
 */
export function preparerVille(ville: Ville, echelle: number, ecart = 0): readonly [Plan, Plan, Plan] {
  const cle = `${ville}/${echelle.toFixed(3)}`;
  const connue = pretes.get(cle);
  if (connue) {
    pretes.delete(cle);
    pretes.set(cle, connue);
    return connue;
  }
  const { lointain, milieu, premier } = DESSINS[ville] ?? generique;
  const graine = 100 * (VILLES.indexOf(ville) + 1);
  const finesse = echelle * Math.min(3, PixelRatio.get());
  const plans = [dessinerPlan(lointain, 0, graine, finesse, 0), dessinerPlan(milieu, 1, graine + 1, finesse, ecart), dessinerPlan(premier, 2, graine + 2, finesse, 2 * ecart)] as const;
  pretes.set(cle, plans);
  for (const ancienne of pretes.keys()) {
    if (pretes.size <= GARDEES) break;
    pretes.delete(ancienne);
  }
  return plans;
}
