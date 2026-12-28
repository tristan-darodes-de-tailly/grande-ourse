import { nuitDepuisCle } from './calendrier';
import { estUneVille, type Confort, type Ville } from './destinations';
import { OPTIONS, type Option } from './tarifs';

/** Le parcours, dans l'ordre. */
export const ETAPES = ['carte', 'destination', 'nuit', 'voiture', 'cabine', 'compostage', 'voyage'] as const;
export type Etape = (typeof ETAPES)[number];

export const VOYAGEURS_MAX = 4;

export function rang(etape: Etape): number {
  'worklet';
  return ETAPES.indexOf(etape);
}

export function etapePrecedente(etape: Etape): Etape | null {
  return ETAPES[rang(etape) - 1] ?? null;
}

export function etapeSuivante(etape: Etape): Etape | null {
  return ETAPES[rang(etape) + 1] ?? null;
}

/** Ce qu'une adresse peut fixer d'avance. Un champ absent garde la valeur en cours. */
export interface PointDeDepart {
  etape: Etape;
  ville: Ville;
  nuit?: string;
  voyageurs?: number;
  confort?: Confort;
  places?: number[];
  options?: Option[];
}

type Parametre = string | string[] | undefined;
export type Parametres = Partial<Record<'etape' | 'ville' | 'nuit' | 'voyageurs' | 'confort' | 'places' | 'options', Parametre>>;

const CONFORTS: readonly Confort[] = ['siege', 'couchette', 'cabine'];
const seul = (p: Parametre) => (typeof p === 'string' ? p : undefined);
const liste = (p: Parametre) => (seul(p) ?? '').split(',').filter(Boolean);

/**
 * Lit l'adresse d'ouverture : `/?etape=voiture&ville=vienne&nuit=2027-01-08&voyageurs=2&confort=couchette&places=23,24&options=velo`.
 * Une valeur inconnue est ignorée ; une étape inconnue ramène à la carte.
 */
export function lireAdresse(parametres: Parametres): PointDeDepart {
  const depart: PointDeDepart = {
    etape: ETAPES.find((e) => e === parametres.etape) ?? 'carte',
    ville: estUneVille(parametres.ville) ? parametres.ville : 'vienne',
  };
  const nuit = seul(parametres.nuit);
  if (nuit && nuitDepuisCle(nuit)) depart.nuit = nuit;
  const voyageurs = Number(seul(parametres.voyageurs));
  if (Number.isInteger(voyageurs) && voyageurs >= 1 && voyageurs <= VOYAGEURS_MAX) depart.voyageurs = voyageurs;
  const confort = CONFORTS.find((c) => c === parametres.confort);
  if (confort) depart.confort = confort;
  const places = liste(parametres.places).map(Number).filter((n) => Number.isInteger(n) && n > 0);
  if (places.length) depart.places = places;
  const options = OPTIONS.map((o) => o.id).filter((id) => liste(parametres.options).includes(id));
  if (options.length) depart.options = options;
  return depart;
}
