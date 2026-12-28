import { describe, expect, it } from 'vitest';

import { billetsDeDemonstration, type Billet } from '@/domaine/billets';
import { etoilesAllumees, nuitOfferte, nuitsAvantLaNuitOfferte } from '@/domaine/carnet';

const aujourdhui = { annee: 2026, mois: 12, jour: 28 };
const demonstration = billetsDeDemonstration(aujourdhui);
const reservation = (nuit: string, ville: Billet['ville'] = 'vienne', emisLe = 2_000_000_000_000): Billet => ({
  ...(demonstration[0] as Billet),
  numero: `${ville}-${nuit}-${emisLe}`,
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

  it('allume une étoile dès la réservation, à la suite des autres', () => {
    const etoiles = etoilesAllumees([reservation('2027-01-08'), ...demonstration], aujourdhui);
    expect(etoiles).toHaveLength(4);
    expect(etoiles.at(-1)).toMatchObject({ ville: 'vienne', nuit: '2027-01-08' });
  });

  it('en allume une par billet, même pour une nuit déjà prise', () => {
    const billets = [reservation('2027-01-08', 'rome', 2), reservation('2027-01-08', 'berlin', 1)];
    expect(etoilesAllumees(billets, aujourdhui).map((e) => e.ville)).toEqual(['berlin', 'rome']);
  });

  it('suit l’ordre des réservations, pas celui des nuits', () => {
    const billets = [reservation('2027-01-02', 'rome', 2), reservation('2027-01-20', 'berlin', 1)];
    expect(etoilesAllumees(billets, aujourdhui).map((e) => e.ville)).toEqual(['berlin', 'rome']);
  });

  it('s’arrête à sept, offre alors une nuit, et garde toujours la dernière gagnée', () => {
    // La dernière réservée part avant toutes les autres.
    const billets = Array.from({ length: 9 }, (_, i) => reservation(`2027-01-${20 - i}`, 'vienne', i + 1));
    const etoiles = etoilesAllumees(billets, aujourdhui);
    expect(etoiles).toHaveLength(7);
    expect(etoiles.at(-1)?.nuit).toBe('2027-01-12');
    expect(nuitsAvantLaNuitOfferte(billets, aujourdhui)).toBe(0);
    expect(nuitOfferte(billets, aujourdhui)).toBe(true);
  });
});
