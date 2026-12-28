import { describe, expect, it } from 'vitest';

import { arretsDe, DESTINATIONS, dureeDuTrajet, VILLES } from '@/domaine/destinations';
import { cielALaMinute, etatDuVoyage, minuteDuVoyage, partALaMinute, positionSurLaLigne, preparerLaLigne } from '@/domaine/voyage';

const lisible = (texte: string) => texte.replace(/\u00A0/g, ' ');
const h = (heures: number, minutes = 0) => heures * 60 + minutes;

describe('minute du voyage', () => {
  it('avance du départ à l’arrivée, sans déborder', () => {
    expect(minuteDuVoyage(1192, 820, 0)).toBe(1192);
    expect(minuteDuVoyage(1192, 820, 1)).toBe(2012);
    expect(minuteDuVoyage(1192, 820, -1)).toBe(1192);
    expect(minuteDuVoyage(1192, 820, 2)).toBe(2012);
    expect(minuteDuVoyage(1192, 820, Number.NaN)).toBe(1192);
  });
});

describe('ciel', () => {
  it.each([
    [h(12), 0, 0, 0],
    [h(18, 30), 0, 0, 1],
    [h(20, 30), 1, 0, 0],
    [h(3), 1, 0, 0],
    [h(24 + 6, 30), 1, 0, 0],
    [h(24 + 7, 30), 0, 1, 0],
    [h(24 + 8, 30), 0, 0, 0],
  ])('à la minute %i', (minute, nuit, aube, crepuscule) => {
    expect(cielALaMinute(minute)).toEqual({ nuit, aube, crepuscule });
  });

  it('change sans à-coup, avec des poids bornés', () => {
    let avant = cielALaMinute(0);
    for (let minute = 1; minute <= 2 * 1440; minute++) {
      const ciel = cielALaMinute(minute);
      for (const cle of ['nuit', 'aube', 'crepuscule'] as const) {
        expect(ciel[cle]).toBeGreaterThanOrEqual(0);
        expect(ciel[cle]).toBeLessThanOrEqual(1);
        expect(Math.abs(ciel[cle] - avant[cle])).toBeLessThan(0.05);
      }
      expect(ciel.nuit + ciel.aube + ciel.crepuscule).toBeLessThanOrEqual(1 + 1e-9);
      avant = ciel;
    }
  });
});

describe('position sur la ligne', () => {
  const arrets = [
    { part: 0, minutes: h(20) },
    { part: 0.5, minutes: h(1) },
    { part: 1, minutes: h(6) },
  ];
  const a = (minute: number) => positionSurLaLigne(arrets, h(20), h(10), (minute - h(20)) / h(10));

  it('marque quatre minutes d’arrêt en gare, pas au départ', () => {
    expect(a(h(20, 1)).part).toBeGreaterThan(0);
    expect(a(h(25))).toEqual({ part: 0.5, index: 1 });
    expect(a(h(25, 4)).part).toBeCloseTo(0.5);
    expect(a(h(25, 5)).part).toBeGreaterThan(0.5);
    expect(a(h(30))).toEqual({ part: 1, index: 2 });
  });

  it.each(VILLES)('%s : ne recule jamais et arrive au bout', (ville) => {
    const { depart } = DESTINATIONS[ville];
    const duree = dureeDuTrajet(DESTINATIONS[ville]);
    const { parts, instants } = preparerLaLigne(arretsDe(ville), depart, duree);
    let avant = 0;
    for (let minute = depart; minute <= depart + duree; minute++) {
      const part = partALaMinute(minute, parts, instants);
      expect(part).toBeGreaterThanOrEqual(avant);
      avant = part;
    }
    expect(avant).toBe(1);
    expect(partALaMinute(depart, parts, instants)).toBe(0);
  });
});

describe('état du voyage', () => {
  it('raconte le départ, la route et l’arrivée', () => {
    const arrets = arretsDe('vienne');
    const depart = etatDuVoyage('vienne', 0);
    expect({ ...depart, heure: lisible(depart.heure) }).toEqual({ heure: '19 h 52', dernierArret: 'Paris', prochainArret: arrets[1]?.nom, arrive: false });
    expect(etatDuVoyage('vienne', 0.99)).toMatchObject({ dernierArret: arrets.at(-2)?.nom, prochainArret: 'Vienne', arrive: false });
    const fin = etatDuVoyage('vienne', 1);
    expect({ ...fin, heure: lisible(fin.heure) }).toEqual({ heure: '9 h 32', dernierArret: 'Vienne', prochainArret: null, arrive: true });
  });
});
