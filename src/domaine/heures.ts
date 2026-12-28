const JOUR = 24 * 60;

/** Minutes depuis minuit, ramenées dans la journée. */
export function dansLaJournee(minutes: number): number {
  return ((minutes % JOUR) + JOUR) % JOUR;
}

/** « 19 h 52 ». */
export function heure(minutes: number): string {
  const m = dansLaJournee(Math.round(minutes));
  return `${Math.floor(m / 60)}\u00A0h\u00A0${String(m % 60).padStart(2, '0')}`;
}

/** « 13 h 40 ». */
export function duree(minutes: number): string {
  return `${Math.floor(minutes / 60)}\u00A0h\u00A0${String(minutes % 60).padStart(2, '0')}`;
}

/** Durée d'un trajet de nuit : l'arrivée a lieu le lendemain. */
export function dureeDeNuit(depart: number, arrivee: number): number {
  return dansLaJournee(arrivee - depart);
}
