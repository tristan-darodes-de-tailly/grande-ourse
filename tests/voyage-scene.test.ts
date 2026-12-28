import { describe, expect, it } from 'vitest';

import { calques, teinteDuCiel } from '@/scenes/voyage/ciel';
import { avancer, fenetreDuTrain, vitre } from '@/scenes/voyage/miseEnPage';

describe('calques du ciel', () => {
  it('pose un seul calque plein à chaque moment franc de la nuit', () => {
    expect(calques(18 * 60 + 30)).toMatchObject({ nuit: 0, crepuscule: 1 });
    expect(calques(26 * 60)).toMatchObject({ nuit: 1, aube: 0, crepuscule: 0 });
    expect(calques(24 * 60 + 450)).toMatchObject({ nuit: 0, aube: 1 });
    expect(calques(24 * 60 + 9 * 60)).toMatchObject({ nuit: 0, aube: 0, crepuscule: 0, clarte: 1 });
  });

  it('peint la réglette de couleurs valides', () => {
    for (let m = 1080; m < 2100; m += 7) expect(teinteDuCiel(m)).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('montée à bord', () => {
  it('part de la fenêtre du train et finit exactement sur la vitre', () => {
    const t = fenetreDuTrain(411, 914);
    const v = vitre(411, 914, 50, 24);
    const centres = [t.x + t.l / 2, t.y + t.h / 2, v.x + v.l / 2, v.y + v.h / 2] as const;
    const debut = avancer(0, v.l / t.l, ...centres);
    const fin = avancer(1, v.l / t.l, ...centres);
    expect(debut).toMatchObject({ grossir: 1, x: centres[0], y: centres[1] });
    expect(fin.grossir).toBeCloseTo(v.l / t.l);
    expect(fin.x).toBeCloseTo(centres[2]);
    expect(fin.y).toBeCloseTo(centres[3]);
  });

  it('laisse la place des commandes sous la vitre, même sur un écran court', () => {
    for (const [l, h] of [[320, 640], [390, 844], [411, 914], [430, 932]] as const) {
      const v = vitre(l, h, 40, 24);
      expect(h - 24 - v.y - v.h).toBeGreaterThanOrEqual(300);
      expect(v.h).toBeGreaterThanOrEqual(170);
    }
  });
});
