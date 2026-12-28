/**
 * Position d'un rouleau, de 0 à 10 (10 montre à nouveau le zéro). Les unités tournent sans arrêt ; les autres
 * n'avancent que pendant que le chiffre à leur droite passe de 9 à 0, comme sur un vrai compteur.
 */
export function roulement(montant: number, rang: number): number {
  'worklet';
  const v = Math.max(0, montant);
  if (rang === 0) return v % 10;
  const poids = 10 ** rang;
  const retenue = Math.max(0, (v % poids) - (poids - 1));
  return (Math.floor(v / poids) % 10) + retenue;
}

/** Opacité d'un rouleau : un zéro en tête ne se montre pas, il n'apparaît qu'en devenant un « 1 ». */
export function paru(montant: number, rang: number): number {
  'worklet';
  return rang === 0 || montant >= 10 ** rang ? 1 : roulement(montant, rang);
}
