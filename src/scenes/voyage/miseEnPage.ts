import { doux, melanger, partie } from '@/dessin/calculs';

export interface Cadre {
  x: number;
  y: number;
  l: number;
  h: number;
}

/** Ce qu'il faut sous la vitre : l'heure, la ligne, la réglette et le bouton. */
const DESSOUS = 316;

/** La vitre du compartiment, telle qu'elle est à l'écran pendant le voyage. */
export function vitre(largeur: number, hauteur: number, haut: number, bas: number): Cadre {
  const y = haut + 66;
  return { x: 20, y, l: largeur - 40, h: Math.round(Math.max(170, Math.min(470, hauteur - bas - y - DESSOUS))) };
}

/** Le train à quai, derrière le composteur : c'est par sa fenêtre du milieu qu'on monte à bord. */
export function fenetreDuTrain(largeur: number, hauteur: number): Cadre {
  return { x: largeur / 2 - 33, y: hauteur * 0.36, l: 66, h: 78 };
}

/**
 * La caméra avance vers cette fenêtre jusqu'à passer à l'intérieur. Les deux scènes suivent le même mouvement :
 * `grossir` est l'échelle du quai (1 au départ), `x` et `y` l'endroit où se trouve alors le centre de la fenêtre.
 */
export function avancer(passage: number, rapport: number, trainX: number, trainY: number, vitreX: number, vitreY: number): { grossir: number; x: number; y: number } {
  'worklet';
  const grossir = Math.exp(Math.log(rapport) * doux(partie(passage, 0.12, 0.94)));
  // Le centre se déplace au rythme du grossissement : sinon la fenêtre semble glisser de côté.
  const part = (grossir - 1) / (rapport - 1);
  return { grossir, x: melanger(trainX, vitreX, part), y: melanger(trainY, vitreY, part) };
}
