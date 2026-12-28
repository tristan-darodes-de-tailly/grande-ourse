import { Skia, type SkImage, type SkPath } from '@shopify/react-native-skia';
import { PixelRatio } from 'react-native';
import { makeMutable, type SharedValue } from 'react-native-reanimated';

import { VILLES, type Ville } from '@/domaine/destinations';

import { libererImage, mettreEnImage } from '../images';
import { Crayon, HAUT, LARGE, TONS } from './crayon';
import { DESSINS } from './dessins';
import * as generique from './generique';

export interface Plan {
  image: SharedValue<SkImage | null>;
  /** Fenêtres, par lots qui s'allument l'un après l'autre. */
  lots: SkPath[];
  liberer: () => void;
}
export type Plans = readonly [Plan, Plan, Plan];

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
  let aFaire: ReturnType<typeof setTimeout> | undefined;
  if (attente) aFaire = setTimeout(() => mettreEnImage(image, dessinFini, l, h), attente);
  else mettreEnImage(image, dessinFini, l, h);
  const liberer = () => {
    clearTimeout(aFaire);
    libererImage(image);
  };
  return { image, lots: crayon.finir(), liberer };
}

const pretes = new Map<string, Plans>();
/** La ville affichée et la dernière quittée : au-delà, la mémoire d'images d'un téléphone se remplit pour rien. */
const GARDEES = 2;

/** Combien de scènes montrent chaque ville, et celles qui n'attendent que leur départ pour rendre leur mémoire. */
const montrees = new Map<Plans, number>();
const evincees = new Set<Plans>();

function libererSiPossible(plans: Plans) {
  if (!evincees.has(plans) || montrees.has(plans)) return;
  evincees.delete(plans);
  plans.forEach((p) => p.liberer());
}

/** Garde les images d'une ville tant qu'une scène les montre. Rend de quoi les lâcher. */
export function retenir(plans: Plans): () => void {
  montrees.set(plans, (montrees.get(plans) ?? 0) + 1);
  return () => {
    const reste = (montrees.get(plans) ?? 1) - 1;
    if (reste > 0) montrees.set(plans, reste);
    else montrees.delete(plans);
    // La toile qui les montrait finit de se démonter avant qu'on y touche.
    setTimeout(() => libererSiPossible(plans), 500);
  };
}

/**
 * Dessine une ville une seule fois. Appelée dès que sa carte est au centre : au toucher, tout est prêt.
 * `ecart` espace la fabrication des trois plans, en millisecondes, pour que la carte continue de bouger pendant ce temps.
 */
export function preparerVille(ville: Ville, echelle: number, ecart = 0): Plans {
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
  for (const [ancienne, sesPlans] of pretes) {
    if (pretes.size <= GARDEES) break;
    pretes.delete(ancienne);
    evincees.add(sesPlans);
    // Une scène qui vient de les demander a le temps de les retenir.
    setTimeout(() => libererSiPossible(sesPlans), 500);
  }
  return plans;
}
