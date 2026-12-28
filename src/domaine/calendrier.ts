export interface DateCivile {
  annee: number;
  /** 1 à 12. */
  mois: number;
  jour: number;
}

export type Nuit = {
  /** 'AAAA-MM-JJ'. */
  cle: string;
  annee: number;
  mois: number;
  jour: number;
  jourCourt: string;
  jourLong: string;
  nomDuMois: string;
  /** Vendredi ou samedi. */
  finDeSemaine: boolean;
};

const JOURS_COURTS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const JOURS_LONGS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** La nuit d'une date ; un jour hors du mois est reporté sur le mois voisin (le 0 mars est le dernier jour de février). */
export function nuitDu({ annee, mois, jour }: DateCivile): Nuit {
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  const a = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const j = date.getUTCDate();
  const semaine = date.getUTCDay();
  return {
    cle: `${String(a).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`,
    annee: a,
    mois: m,
    jour: j,
    jourCourt: JOURS_COURTS[semaine] ?? '',
    jourLong: JOURS_LONGS[semaine] ?? '',
    nomDuMois: MOIS[m - 1] ?? '',
    finDeSemaine: semaine === 5 || semaine === 6,
  };
}

/** Les nuits à partir du lendemain. */
export function nuitsAVenir(aujourdhui: DateCivile, combien = 14): Nuit[] {
  return Array.from({ length: combien }, (_, i) => nuitDu({ ...aujourdhui, jour: aujourdhui.jour + i + 1 }));
}

export function nuitDepuisCle(cle: string): Nuit | null {
  const morceaux = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cle);
  if (!morceaux) return null;
  const nuit = nuitDu({ annee: Number(morceaux[1]), mois: Number(morceaux[2]), jour: Number(morceaux[3]) });
  return nuit.cle === cle ? nuit : null;
}

export function majoration(nuit: Nuit): number {
  return nuit.finDeSemaine ? 1.2 : 1;
}

/** « vendredi 1er janvier ». */
export function libelleLong(nuit: Nuit): string {
  return `${nuit.jourLong} ${nuit.jour === 1 ? '1er' : nuit.jour} ${nuit.nomDuMois}`;
}
