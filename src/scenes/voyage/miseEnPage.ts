import { melanger } from '@/dessin/calculs';

export interface Cadre {
  x: number;
  y: number;
  l: number;
  h: number;
}

/** La vitre du compartiment, telle qu'elle est à l'écran pendant le voyage. */
export function vitre(largeur: number, hauteur: number, haut: number): Cadre {
  const y = haut + 66;
  return { x: 20, y, l: largeur - 40, h: Math.round(Math.max(210, hauteur * 0.5 - 20)) };
}

/** Le train à quai, derrière le composteur : c'est par sa fenêtre du milieu qu'on monte à bord. */
export function fenetreDuTrain(largeur: number, hauteur: number): Cadre {
  return { x: largeur / 2 - 33, y: hauteur * 0.36, l: 66, h: 78 };
}

/**
 * La caméra avance vers cette fenêtre jusqu'à passer à l'intérieur. Les deux scènes suivent le même mouvement :
 * `grossir` est l'échelle du quai (1 au départ), `x` et `y` l'endroit où se trouve alors le centre de la fenêtre.
 */
export function avancer(e: number, rapport: number, train: readonly [number, number], bord: readonly [number, number]): { grossir: number; x: number; y: number } {
  'worklet';
  const grossir = Math.exp(Math.log(rapport) * e);
  // Le centre se déplace au rythme du grossissement : sinon la fenêtre semble glisser de côté.
  const part = (grossir - 1) / (rapport - 1);
  return { grossir, x: melanger(train[0], bord[0], part), y: melanger(train[1], bord[1], part) };
}
