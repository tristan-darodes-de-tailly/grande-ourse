import type { Ville } from '@/domaine/destinations';

/** La Grande Ourse, du bout de la queue au bord de la casserole : à chaque étoile, sa ville. Repère de 0 à 1 en largeur. */
export const CONSTELLATION: readonly { ville: Ville; x: number; y: number }[] = [
  { ville: 'barcelone', x: 0, y: 0.3 },
  { ville: 'rome', x: 0.15, y: 0.07 },
  { ville: 'venise', x: 0.33, y: 0.02 },
  { ville: 'prague', x: 0.55, y: 0 },
  { ville: 'vienne', x: 0.68, y: 0.18 },
  { ville: 'berlin', x: 1, y: 0.07 },
  { ville: 'copenhague', x: 0.97, y: -0.2 },
];

/** Traits entre étoiles, par rang dans la constellation. */
export const LIENS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 3],
];

/** Moments de l'ouverture, en fraction de sa durée (2,5 s). */
export const MOMENTS = {
  allumage: 0.03,
  ecart: 0.032,
  glisse: [0.42, 0.7],
  europe: [0.4, 0.66],
  reseau: [0.56, 0.8],
  descente: [0.74, 1],
  titre: [0.05, 0.22],
  finDuTitre: [0.7, 0.82],
  interface: [0.82, 1],
} as const;
