import { describe, expect, it } from 'vitest';

import { phaseDeLaLune } from '@/domaine/lune';

const SYNODIQUE = 29.530588853;
const ecart = (age: number, cible: number) => Math.min(Math.abs(age - cible), SYNODIQUE - Math.abs(age - cible));

describe('phase de la lune', () => {
  it.each([
    [2024, 12, 15],
    [2025, 1, 13],
  ])('est pleine le %i-%i-%i', (annee, mois, jour) => {
    const lune = phaseDeLaLune(annee, mois, jour);
    expect(ecart(lune.age, SYNODIQUE / 2)).toBeLessThanOrEqual(1);
    expect(lune.nom).toBe('pleine lune');
    expect(lune.eclairee).toBeGreaterThan(0.97);
  });

  it.each([
    [2024, 12, 30],
    [2025, 1, 29],
  ])('est nouvelle le %i-%i-%i', (annee, mois, jour) => {
    const lune = phaseDeLaLune(annee, mois, jour);
    expect(ecart(lune.age, 0)).toBeLessThanOrEqual(1);
    expect(lune.nom).toBe('nouvelle lune');
    expect(lune.eclairee).toBeLessThan(0.03);
  });

  it('croît puis décroît', () => {
    expect(phaseDeLaLune(2025, 1, 6)).toMatchObject({ croissante: true, nom: 'premier quartier' });
    expect(phaseDeLaLune(2025, 1, 21)).toMatchObject({ croissante: false, nom: 'dernier quartier' });
  });

  it('reste dans ses bornes, même avant la référence', () => {
    for (let jour = 1; jour <= 400; jour++) {
      const lune = phaseDeLaLune(1999, 1, jour);
      expect(lune.age).toBeGreaterThanOrEqual(0);
      expect(lune.age).toBeLessThan(SYNODIQUE);
      expect(lune.eclairee).toBeGreaterThanOrEqual(0);
      expect(lune.eclairee).toBeLessThanOrEqual(1);
    }
  });
});
