import { describe, expect, it } from 'vitest';

import { euros, OPTIONS, prixDuVoyage } from '@/domaine/tarifs';

describe('prix du voyage', () => {
  it('compte les places seules', () => {
    expect(prixDuVoyage({ base: 89, voyageurs: 1, majoration: 1, options: [] })).toEqual({ parVoyageur: 89, places: 89, lignes: [], total: 89 });
  });

  it('arrondit la place majorée avant de compter les voyageurs', () => {
    expect(prixDuVoyage({ base: 89, voyageurs: 3, majoration: 1.2, options: [] })).toMatchObject({ parVoyageur: 107, places: 321, total: 321 });
  });

  it('ajoute les options par voyageur ou au forfait, sans les majorer ni les doubler', () => {
    const prix = prixDuVoyage({ base: 59, voyageurs: 2, majoration: 1.2, options: ['velo', 'petit-dejeuner', 'velo'] });
    expect(prix.lignes).toEqual([
      { id: 'petit-dejeuner', nom: 'Petit-déjeuner', montant: 18 },
      { id: 'velo', nom: 'Vélo', montant: 15 },
    ]);
    expect(prix.total).toBe(142 + 18 + 15);
  });

  it('suit le tarif des options', () => {
    expect(OPTIONS.map((o) => [o.id, o.prix, o.parVoyageur])).toEqual([
      ['petit-dejeuner', 9, true],
      ['kit-nuit', 6, true],
      ['velo', 15, false],
      ['animal', 20, false],
      ['grand-bagage', 12, false],
    ]);
  });

  it('écrit les euros avec une espace insécable', () => {
    expect(euros(127)).toBe('127\u00A0€');
  });
});
