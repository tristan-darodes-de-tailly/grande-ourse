import { describe, expect, it } from 'vitest';

import { COQUE, presenter } from '@/web/presentation';

describe('présentation dans un navigateur', () => {
  it.each([[320, 640], [390, 844], [430, 932]])('occupe tout sur un téléphone de %i × %i', (l, h) => {
    expect(presenter(l, h).mode).toBe('plein');
  });

  it.each([[1366, 650], [1440, 900], [1920, 1080], [2560, 1400], [1024, 768]])('se tient dans un téléphone sur %i × %i', (l, h) => {
    const p = presenter(l, h);
    if (p.mode !== 'cadre') throw new Error(p.mode);
    expect(p.largeur).toBeGreaterThanOrEqual(320);
    expect(p.largeur).toBeLessThanOrEqual(430);
    expect(p.hauteur + 2 * COQUE).toBeLessThan(h);
    expect(p.texte).toBe(true);
  });

  it('demande de redresser un téléphone couché', () => {
    expect(presenter(844, 390).mode).toBe('couche');
  });
});
