import { describe, expect, it } from 'vitest';

import { assainirBillets, billetsDeDemonstration, estAVenir, numeroDeBillet, texteDuCode, VERSION_DES_BILLETS, type Billet } from '@/domaine/billets';

const aujourdhui = { annee: 2026, mois: 12, jour: 28 };
const billet: Billet = {
  numero: 'GO-7K2M9',
  ville: 'vienne',
  nuit: '2027-01-01',
  confort: 'couchette',
  voiture: 14,
  places: [23, 24],
  voyageurs: 2,
  options: ['velo'],
  total: 229,
  emisLe: 1_798_000_000_000,
};

describe('numéro', () => {
  it('est court, sans caractère ambigu, et tiré de la graine', () => {
    for (let i = 0; i < 500; i++) expect(numeroDeBillet(`graine ${i}`)).toMatch(/^GO-[A-HJ-NP-Z2-9]{5}$/);
    expect(numeroDeBillet('a')).toBe(numeroDeBillet('a'));
    expect(numeroDeBillet('a')).not.toBe(numeroDeBillet('b'));
  });
});

describe('lecture du stockage', () => {
  it.each([undefined, null, 3, 'n’importe quoi', {}, { billets: 'x' }, [null, 1, 'a', {}]])('ne lève pas sur %j', (inconnu) => {
    expect(assainirBillets(inconnu)).toEqual([]);
  });

  it('accepte une liste, un objet versionné ou du JSON', () => {
    expect(assainirBillets([billet])).toEqual([billet]);
    expect(assainirBillets({ version: VERSION_DES_BILLETS, billets: [billet] })).toEqual([billet]);
    expect(assainirBillets(JSON.stringify([billet]))).toEqual([billet]);
    expect(assainirBillets({ version: 2, billets: [billet] })).toEqual([]);
  });

  it.each<Record<string, unknown>>([
    { numero: 'GO-0O1I9' },
    { ville: 'paris' },
    { nuit: '2027-02-30' },
    { confort: 'hamac' },
    { voiture: 12 },
    { places: [23] },
    { places: [23, 23] },
    { places: [23, 99] },
    { voyageurs: 5 },
    { options: ['piano'] },
    { total: -1 },
    { emisLe: Number.NaN },
  ])('écarte un billet abîmé : %j', (defaut) => {
    expect(assainirBillets([{ ...billet, ...defaut }])).toEqual([]);
  });

  it('dédoublonne par numéro, ignore les champs en trop et survit à un élément piégé', () => {
    const piege = Object.defineProperty({}, 'numero', {
      get: () => {
        throw new Error('illisible');
      },
      enumerable: true,
    });
    expect(assainirBillets([piege, { ...billet, surprise: true }, { ...billet, total: 1 }])).toEqual([billet]);
  });
});

describe('billet', () => {
  it('porte un code marqué démonstration', () => {
    expect(texteDuCode(billet)).toBe('GRANDE OURSE · DEMONSTRATION · GO-7K2M9');
  });

  it('reste à venir jusqu’au soir du départ', () => {
    expect(estAVenir(billet, { annee: 2027, mois: 1, jour: 1 })).toBe(true);
    expect(estAVenir(billet, { annee: 2027, mois: 1, jour: 2 })).toBe(false);
  });
});

describe('billets de démonstration', () => {
  const billets = billetsDeDemonstration(aujourdhui);

  it('sont trois voyages passés vers trois villes', () => {
    expect(billets).toHaveLength(3);
    expect(new Set(billets.map((b) => b.ville)).size).toBe(3);
    expect(new Set(billets.map((b) => b.numero)).size).toBe(3);
    for (const b of billets) expect(estAVenir(b, aujourdhui)).toBe(false);
    expect(billets.at(-1)?.nuit).toBe('2026-12-05');
  });

  it('passent la lecture du stockage', () => {
    expect(assainirBillets(billets)).toEqual(billets);
  });
});
