import type { SharedValue } from 'react-native-reanimated';

import type { Option } from '@/domaine/tarifs';

/** Les trois valeurs qui animent un objet. Toutes avancent à vitesse constante : le dessin y met ses courbes. */
export interface Objet {
  /** 0 absent, 1 posé. */
  arrive: SharedValue<number>;
  /** De 0 à 1 pendant qu'il repart ; `arrive` garde alors la valeur où il a été surpris. */
  part: SharedValue<number>;
  /** 1 quand on le touche, puis retombe à 0. */
  sursaut: SharedValue<number>;
}

/** Durée de l'arrivée et du départ, en millisecondes. */
export const DUREES: Record<Option, { arrive: number; part: number }> = {
  'petit-dejeuner': { arrive: 1150, part: 620 },
  'kit-nuit': { arrive: 1350, part: 560 },
  velo: { arrive: 1900, part: 1150 },
  animal: { arrive: 2700, part: 1350 },
  'grand-bagage': { arrive: 1500, part: 850 },
};

/** Hors de la toile : un dessin enregistré ne connaît pas l'opacité, on l'éloigne. */
export const LOIN = -100000;

export function present(arrive: number, part: number): boolean {
  'worklet';
  return arrive > 0 && part < 1;
}

/** Hauteur d'un objet lâché de 1, qui rebondit trois fois de moins en moins haut avant de se poser. */
export function chute(t: number): number {
  'worklet';
  if (t <= 0) return 1;
  if (t < 0.36) return 1 - (t / 0.36) ** 2;
  const arc = (debut: number, fin: number, haut: number) => {
    'worklet';
    const u = (t - debut) / (fin - debut);
    return 4 * haut * u * (1 - u);
  };
  if (t < 0.66) return arc(0.36, 0.66, 0.17);
  if (t < 0.87) return arc(0.66, 0.87, 0.06);
  return t < 1 ? arc(0.87, 1, 0.016) : 0;
}

/** Balancement qui s'amortit, à partir de zéro. */
export function balancer(t: number, tours: number): number {
  'worklet';
  return t <= 0 || t >= 1 ? 0 : Math.sin(t * tours * 2 * Math.PI) * (1 - t) ** 2;
}
