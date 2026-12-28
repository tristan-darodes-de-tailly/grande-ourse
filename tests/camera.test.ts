import { describe, expect, it } from 'vitest';

import { VILLES } from '@/domaine/destinations';
import { cadrer, plonger, projeterX, projeterY, X_VILLES, Y_VILLES } from '@/scenes/carte/camera';

describe('caméra de la carte', () => {
  it.each([320, 390, 411, 430])('entre deux cartes voisines, elle se déplace d’au moins un tiers d’écran (%i points)', (largeur) => {
    for (let i = 0; i < VILLES.length - 1; i += 1) {
      const c = cadrer(i, largeur, largeur / 2, 400);
      const d = Math.hypot(projeterX(c, X_VILLES[i + 1] ?? 0) - largeur / 2, projeterY(c, Y_VILLES[i + 1] ?? 0) - 400);
      expect(d / largeur, `${VILLES[i]} → ${VILLES[i + 1]}`).toBeGreaterThan(1 / 3);
    }
  });

  it('vise la ville de la carte au centre', () => {
    VILLES.forEach((_, i) => {
      const c = cadrer(i, 411, 200, 400);
      expect(projeterX(c, X_VILLES[i] ?? 0)).toBeCloseTo(200);
      expect(projeterY(c, Y_VILLES[i] ?? 0)).toBeCloseTo(400);
    });
  });

  it('plonge d’au moins cinq fois, et bouge dès les premières images', () => {
    const c = cadrer(0, 411, 200, 400);
    expect(plonger(c, 1, 500).k / c.k).toBeGreaterThanOrEqual(5);
    // 100 ms sur une plongée de 950 ms.
    expect(plonger(c, 0.105, 500).k / c.k).toBeGreaterThan(1.05);
  });
});
