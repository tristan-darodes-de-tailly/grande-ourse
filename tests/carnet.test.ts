import { describe, expect, it } from 'vitest';

import { billetsDeDemonstration, type Billet } from '@/domaine/billets';
import { etoilesAllumees, nuitOfferte, nuitsAvantLaNuitOfferte } from '@/domaine/carnet';

const aujourdhui = { annee: 2026, mois: 12, jour: 28 };
const demonstration = billetsDeDemonstration(aujourdhui);
const reservation = (nuit: string, ville: Billet['ville'] = 'vienne', emisLe = 2_000_000_000_000): Billet => ({
  ...(demonstration[0] as Billet),
  ville,
  nuit,
  emisLe,
});

describe('carnet', () => {
  it('commence avec trois étoiles', () => {
    expect(etoilesAllumees(demonstration, aujourdhui).map((e) => e.ville)).toEqual(['venise', 'berlin', 'prague']);
    expect(nuitsAvantLaNuitOfferte(demonstration, aujourdhui)).toBe(4);
    expect(nuitOfferte(demonstration, aujourdhui)).toBe(false);
  });

  it('allume une étoile dès la réservation, dans l’ordre des nuits', () => {
    const etoiles = etoilesAllumees([reservation('2027-01-08'), ...demonstration], aujourdhui);
    expect(etoiles).toHaveLength(4);
    expect(etoiles.at(-1)).toEqual({ ville: 'vienne', nuit: '2027-01-08' });
  });

  it('ne compte qu’une étoile par nuit', () => {
    const billets = [reservation('2027-01-08', 'rome', 2), reservation('2027-01-08', 'berlin', 1)];
    expect(etoilesAllumees(billets, aujourdhui)).toEqual([{ ville: 'rome', nuit: '2027-01-08' }]);
  });

  it('s’arrête à sept, et offre alors une nuit', () => {
    const billets = Array.from({ length: 9 }, (_, i) => reservation(`2027-01-0${i + 1}`));
    expect(etoilesAllumees(billets, aujourdhui)).toHaveLength(7);
    expect(nuitsAvantLaNuitOfferte(billets, aujourdhui)).toBe(0);
    expect(nuitOfferte(billets, aujourdhui)).toBe(true);
  });
});
