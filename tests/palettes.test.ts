import { describe, expect, it } from 'vitest';

import { PALETTES, affiche, caseEn, chute, composer, enLettres } from '@/dessin/gare/palettes';

const vide = affiche('');
const vienne = enLettres(caseEn('Vienne', 10) + caseEn('19:52', 5) + '7');

describe('tableau à palettes', () => {
  it('finit toujours sur le texte demandé', () => {
    const p = composer(vide, 0, vienne);
    expect(p.suites).toHaveLength(PALETTES);
    p.suites.forEach((suite, i) => expect(chute(suite, i, p.duree)).toEqual({ de: vienne[i], vers: vienne[i], t: 0 }));
  });

  it('ne fait bouger que les palettes qui changent', () => {
    const p = composer(affiche('VIENNE    19:527'), 0, enLettres('VENISE    19:527'));
    expect(p.suites.map((s, i) => (s.length > 1 ? i : -1)).filter((i) => i >= 0)).toEqual([1, 2, 3, 4]);
  });

  it('repart de la lettre visible quand on l’interrompt', () => {
    const p = composer(vide, 0, vienne);
    const milieu = p.duree / 2;
    const suivante = composer(p, milieu, vienne);
    suivante.suites.forEach((suite, i) => expect(suite[0]).toBe(chute(p.suites[i] ?? [], i, milieu).vers));
  });

  it('écrit les accents sans accent et cale les nombres à droite', () => {
    expect(caseEn('déc', 4)).toBe('DEC ');
    expect(caseEn('71 €', 5, true)).toBe(' 71 €');
  });
});
