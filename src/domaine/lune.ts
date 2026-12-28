export type NomDePhase =
  | 'nouvelle lune'
  | 'premier croissant'
  | 'premier quartier'
  | 'lune gibbeuse croissante'
  | 'pleine lune'
  | 'lune gibbeuse décroissante'
  | 'dernier quartier'
  | 'dernier croissant';

export interface PhaseDeLune {
  /** Jours depuis la nouvelle lune. */
  age: number;
  /** Fraction du disque éclairée. */
  eclairee: number;
  croissante: boolean;
  nom: NomDePhase;
}

const MOIS_SYNODIQUE = 29.530588853;
const NOUVELLE_LUNE_DE_REFERENCE = Date.UTC(2000, 0, 6, 18, 14);
const NOMS: readonly NomDePhase[] = [
  'nouvelle lune',
  'premier croissant',
  'premier quartier',
  'lune gibbeuse croissante',
  'pleine lune',
  'lune gibbeuse décroissante',
  'dernier quartier',
  'dernier croissant',
];

/** La lune à 21 h UTC ce jour-là, à un jour près. */
export function phaseDeLaLune(annee: number, mois: number, jour: number): PhaseDeLune {
  const jours = (Date.UTC(annee, mois - 1, jour, 21) - NOUVELLE_LUNE_DE_REFERENCE) / 86_400_000;
  const age = ((jours % MOIS_SYNODIQUE) + MOIS_SYNODIQUE) % MOIS_SYNODIQUE;
  const tour = age / MOIS_SYNODIQUE;
  return {
    age,
    eclairee: (1 - Math.cos(2 * Math.PI * tour)) / 2,
    croissante: tour < 0.5,
    nom: NOMS[Math.round(tour * 8) % 8] ?? 'nouvelle lune',
  };
}
