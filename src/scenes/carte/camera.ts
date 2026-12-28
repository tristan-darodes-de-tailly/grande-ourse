import { borner, doux, melanger, partie } from '@/dessin/calculs';
import { VILLES } from '@/domaine/destinations';
import { POSITIONS } from '@/donnees/europe';

/** Centre visé (en kilomètres), échelle (points par kilomètre) et endroit de l'écran où se trouve ce centre. */
export interface Camera {
  x: number;
  y: number;
  k: number;
  ex: number;
  ey: number;
}

export const X_VILLES = VILLES.map((v) => POSITIONS[v][0]);
export const Y_VILLES = VILLES.map((v) => POSITIONS[v][1]);
const DERNIERE = VILLES.length - 1;

/** Largeur de pays visible à la distance de voyage. */
const KILOMETRES_A_L_ECRAN = 960;
export const GROSSISSEMENT = 9;

/** Entre deux villes voisines du rang : la caméra suit le doigt et prend de la hauteur à mi-chemin. */
export function cadrer(position: number, largeur: number, ex: number, ey: number): Camera {
  'worklet';
  const i = borner(Math.floor(position), 0, DERNIERE - 1);
  const f = position - i;
  const xa = X_VILLES[i] ?? 0;
  const ya = Y_VILLES[i] ?? 0;
  const xb = X_VILLES[i + 1] ?? 0;
  const yb = Y_VILLES[i + 1] ?? 0;
  const hauteur = 0.38 * Math.min(1, Math.hypot(xb - xa, yb - ya) / 900);
  const k = (largeur / KILOMETRES_A_L_ECRAN) * (1 - hauteur * Math.sin(Math.PI * borner(f)));
  return { x: melanger(xa, xb, f), y: melanger(ya, yb, f), k, ex, ey };
}

/** Vol direct vers une ville éloignée, sans survoler toutes celles du rang. */
export function voler(depart: Camera, arrivee: Camera, t: number): Camera {
  'worklet';
  const f = doux(t);
  const recul = 0.42 * Math.min(1, Math.hypot(arrivee.x - depart.x, arrivee.y - depart.y) / 900);
  return {
    x: melanger(depart.x, arrivee.x, f),
    y: melanger(depart.y, arrivee.y, f),
    k: melanger(depart.k, arrivee.k, f) * (1 - recul * Math.sin(Math.PI * f)),
    ex: melanger(depart.ex, arrivee.ex, f),
    ey: melanger(depart.ey, arrivee.ey, f),
  };
}

/** Vue d'ensemble de l'ouverture : le réseau entier tient à l'écran. */
export function vueEnsemble(largeur: number, hauteur: number): Camera {
  'worklet';
  return { x: 1700, y: 1500, k: Math.min(largeur / 1450, hauteur / 2300), ex: largeur / 2, ey: hauteur * 0.47 };
}

/** La plongée part tout de suite (le toucher se voit) puis accélère. */
export function plonger(camera: Camera, avancement: number, horizon: number): Camera {
  'worklet';
  if (avancement <= 0) return camera;
  const f = 0.3 * avancement + 0.7 * doux(avancement);
  return { ...camera, k: camera.k * GROSSISSEMENT ** f, ey: melanger(camera.ey, horizon, partie(f, 0, 1)) };
}

export const projeterX = (c: Camera, x: number) => {
  'worklet';
  return (x - c.x) * c.k + c.ex;
};
export const projeterY = (c: Camera, y: number) => {
  'worklet';
  return (y - c.y) * c.k + c.ey;
};
