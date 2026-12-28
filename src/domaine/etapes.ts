import { estUneVille, type Ville } from './destinations';

/** Le parcours, dans l'ordre. */
export const ETAPES = ['carte', 'destination', 'nuit', 'voiture', 'cabine', 'compostage', 'voyage'] as const;
export type Etape = (typeof ETAPES)[number];

/** Étapes qui ont une scène ; les autres arrivent plus tard. */
export const ETAPES_JOUABLES: readonly Etape[] = ['carte', 'destination'];

export function rang(etape: Etape): number {
  'worklet';
  return ETAPES.indexOf(etape);
}

export function etapePrecedente(etape: Etape): Etape | null {
  return ETAPES[rang(etape) - 1] ?? null;
}

export interface PointDeDepart {
  etape: Etape;
  ville: Ville;
}

type Parametre = string | string[] | undefined;

/** Lit l'adresse d'ouverture (`/?etape=destination&ville=vienne`). Une valeur inconnue ramène à la carte. */
export function lireAdresse(parametres: { etape?: Parametre; ville?: Parametre }): PointDeDepart {
  const ville = estUneVille(parametres.ville) ? parametres.ville : 'vienne';
  const etape = ETAPES_JOUABLES.find((e) => e === parametres.etape) ?? 'carte';
  return { etape, ville };
}
