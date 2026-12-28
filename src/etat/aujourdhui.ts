import type { DateCivile } from '@/domaine/calendrier';

/** La date du jour sur l'appareil. Le métier ne la lit jamais lui-même : on la lui passe. */
export function aujourdhui(): DateCivile {
  const d = new Date();
  return { annee: d.getFullYear(), mois: d.getMonth() + 1, jour: d.getDate() };
}
