import { describe, expect, it } from 'vitest';

import { cadreDe, cadreDePlateau, disposer, objetSous, vueDeRepos, vueSur } from '@/dessin/objets/lieux';
import { chute } from '@/dessin/objets/temps';
import { LARGE, hautDeVoiture, lieuxDe, type Zone } from '@/dessin/voiture/geometrie';
import { OPTIONS } from '@/domaine/tarifs';
import { paru, roulement } from '@/scenes/cabine/roulement';

const zone: Zone = { largeur: 411, haut: 108, bas: 680 };
const CONFORTS = ['siege', 'couchette', 'cabine'] as const;

describe('objets de la cabine', () => {
  it.each(CONFORTS)('%s : au repos, tout sauf le vélo est à l’écran, quelle que soit la place', (confort) => {
    for (const { numero } of lieuxDe(confort)) {
      const d = disposer(confort, [numero]);
      const vue = vueDeRepos(confort, d, zone);
      const [demiL, demiH] = [zone.largeur / 2 / vue.zoom, (zone.bas - zone.haut) / 2 / vue.zoom];
      for (const { id } of OPTIONS.filter((o) => o.id !== 'velo')) {
        const c = cadreDe(id, d);
        const [cx, cy] = [c.x + c.l / 2, hautDeVoiture(confort) + c.y + c.h / 2];
        expect(Math.abs(cx - vue.x), `${id} ${numero}`).toBeLessThan(demiL);
        expect(Math.abs(cy - vue.y), `${id} ${numero}`).toBeLessThan(demiH);
        expect(vueSur(id, confort, d, zone).zoom).toBeGreaterThanOrEqual(vue.zoom);
      }
    }
  });

  it.each(CONFORTS)('%s : le panier, la valise et le plateau ne se recouvrent pas', (confort) => {
    const noms = lieuxDe(confort).map((l) => l.numero);
    for (let n = 1; n <= 4; n += 1) {
      const d = disposer(confort, noms.slice(0, n));
      const cadres = [cadreDe('animal', d), cadreDe('grand-bagage', d), ...d.plateaux.map(cadreDePlateau)];
      cadres.forEach((a, i) =>
        cadres.slice(i + 1).forEach((b) => {
          const dx = Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x);
          const dy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          // Les cadres sont plus larges que les objets : un coin partagé ne se voit pas.
          if (dx > 0 && dy > 0) expect(Math.min(dx, dy), `${n} voyageurs`).toBeLessThan(6);
        }),
      );
    }
  });

  it('un plateau par tablette, un couvert par voyageur', () => {
    expect(disposer('couchette', [23, 24]).plateaux.map((p) => p.couverts)).toEqual([2]);
    expect(disposer('siege', [7, 8]).plateaux.map((p) => p.couverts)).toEqual([1, 1]);
    for (const p of disposer('couchette', [11, 12, 13, 14]).plateaux) expect(p.x * 2).toBeLessThan(LARGE);
  });

  it('retrouve l’objet sous le doigt, parmi ceux qui sont là', () => {
    const d = disposer('couchette', [23]);
    expect(objetSous(d.panier.x, d.panier.y, ['animal'], d)).toBe('animal');
    expect(objetSous(d.panier.x, d.panier.y, ['velo'], d)).toBeNull();
  });

  it('la chute commence en haut, touche l’oreiller et finit posée', () => {
    expect(chute(0)).toBe(1);
    expect(chute(0.36)).toBeCloseTo(0);
    expect(chute(0.5)).toBeGreaterThan(0.1);
    expect(chute(1)).toBe(0);
  });
});

describe('compteur à rouleaux', () => {
  it('montre le montant exact une fois arrêté', () => {
    for (const montant of [0, 9, 99, 127, 214, 1063]) {
      const lu = [3, 2, 1, 0].map((rang) => roulement(montant, rang)).join('');
      expect(Number(lu)).toBe(montant);
    }
  });

  it('ne montre pas de zéro en tête', () => {
    expect([paru(83, 2), paru(99.5, 2), paru(103, 2), paru(0, 0)]).toEqual([0, 0.5, 1, 1]);
  });

  it('n’avance les dizaines que pendant que les unités passent de 9 à 0', () => {
    expect(roulement(127.6, 1)).toBe(2);
    expect(roulement(129.5, 1)).toBeCloseTo(2.5);
    expect(roulement(199.5, 2)).toBeCloseTo(1.5);
  });
});
