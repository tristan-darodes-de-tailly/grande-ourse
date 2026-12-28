import type { Ville } from '@/domaine/destinations';

/** Ce qu'on traverse vers chaque ville : la part du trajet où montent les montagnes, et leur hauteur. */
export const RELIEF: Record<Ville, { de: number; a: number; hauteur: number }> = {
  vienne: { de: 0.52, a: 0.9, hauteur: 0.9 },
  berlin: { de: 0, a: 0, hauteur: 0 },
  venise: { de: 0.36, a: 0.8, hauteur: 1.12 },
  rome: { de: 0.36, a: 0.68, hauteur: 1.12 },
  barcelone: { de: 0.6, a: 0.92, hauteur: 0.8 },
  copenhague: { de: 0, a: 0, hauteur: 0 },
  prague: { de: 0.6, a: 0.88, hauteur: 0.45 },
};
