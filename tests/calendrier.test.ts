import { describe, expect, it } from 'vitest';

import { libelleLong, majoration, nuitDepuisCle, nuitsAVenir } from '@/domaine/calendrier';

const cles = (annee: number, mois: number, jour: number, combien: number) => nuitsAVenir({ annee, mois, jour }, combien).map((n) => n.cle);

describe('nuits à venir', () => {
  it('propose quatorze nuits à partir du lendemain', () => {
    const nuits = nuitsAVenir({ annee: 2026, mois: 12, jour: 28 });
    expect(nuits).toHaveLength(14);
    expect(nuits[0]).toEqual({
      cle: '2026-12-29',
      annee: 2026,
      mois: 12,
      jour: 29,
      jourCourt: 'mar.',
      jourLong: 'mardi',
      nomDuMois: 'décembre',
      finDeSemaine: false,
    });
    expect(nuits.at(-1)?.cle).toBe('2027-01-11');
  });

  it('passe les mois, les années et les années bissextiles', () => {
    expect(cles(2026, 12, 30, 3)).toEqual(['2026-12-31', '2027-01-01', '2027-01-02']);
    expect(cles(2028, 2, 27, 3)).toEqual(['2028-02-28', '2028-02-29', '2028-03-01']);
    expect(cles(2027, 2, 27, 2)).toEqual(['2027-02-28', '2027-03-01']);
  });
});

describe('une nuit', () => {
  it('se retrouve par sa clé', () => {
    expect(nuitDepuisCle('2027-01-01')?.jourLong).toBe('vendredi');
  });

  it.each(['2027-02-29', '2027-13-01', '2027-1-1', 'demain', ''])('refuse « %s »', (cle) => {
    expect(nuitDepuisCle(cle)).toBeNull();
  });

  it('coûte plus cher le vendredi et le samedi seulement', () => {
    const semaine = nuitsAVenir({ annee: 2026, mois: 12, jour: 27 }, 7);
    expect(semaine.map(majoration)).toEqual([1, 1, 1, 1, 1.2, 1.2, 1]);
  });

  it('se lit en toutes lettres', () => {
    expect(nuitsAVenir({ annee: 2026, mois: 12, jour: 31 }, 2).map(libelleLong)).toEqual(['vendredi 1er janvier', 'samedi 2 janvier']);
  });
});
