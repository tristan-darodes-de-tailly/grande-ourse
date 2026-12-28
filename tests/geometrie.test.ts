import { describe, expect, it } from 'vitest';

import { placesPrises, placesProposees } from '@/domaine/voitures';
import { CONFORTS, DEBUT, FIN, GROS_PLAN, LARGE, PAROI, PAS, RATELIER, cadrer, hautDeVoiture, lieuDe, lieuxDe, placeSous, zoomEntier, type Cadre } from '@/dessin/voiture/geometrie';

const zone = { largeur: 411, haut: 110, bas: 700 };
const seTouchent = (a: Cadre, b: Cadre) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;

describe.each(CONFORTS)('voiture %s', (confort) => {
  const lieux = lieuxDe(confort);

  it('range les places dans la voiture, sans chevauchement', () => {
    for (const { cadre } of lieux) {
      expect(cadre.x).toBeGreaterThanOrEqual(PAROI);
      expect(cadre.x + cadre.l).toBeLessThanOrEqual(LARGE - PAROI);
      expect(cadre.y).toBeGreaterThanOrEqual(DEBUT);
      expect(cadre.y + cadre.h).toBeLessThanOrEqual(FIN);
      expect(seTouchent(cadre, RATELIER)).toBe(false);
    }
    lieux.forEach((a, i) => lieux.slice(i + 1).forEach((b) => expect(seTouchent(a.cadre, b.cadre)).toBe(false)));
  });

  it('retrouve la place touchée', () => {
    for (const { numero, cadre } of lieux) expect(placeSous(confort, cadre.x + cadre.l / 2, cadre.y + cadre.h / 2)).toBe(numero);
    expect(placeSous(confort, LARGE / 2, 620)).toBeNull();
  });

  it('pose l’oreiller sur la place', () => {
    for (const { oreiller, cadre } of lieux) expect(seTouchent({ ...oreiller, l: 1, h: 1 }, cadre)).toBe(true);
  });

  it('zoome d’au moins 2,5 fois sur une place, et la montre entière', () => {
    for (const { numero, cadre } of lieux) {
      const vue = cadrer(confort, [numero], zone);
      expect(vue.zoom / cadrer(confort, [], zone).zoom).toBeGreaterThanOrEqual(2.5);
      const gauche = zone.largeur / 2 + (cadre.x - vue.x) * vue.zoom;
      const haut = (zone.haut + zone.bas) / 2 + (cadre.y + hautDeVoiture(confort) - vue.y) * vue.zoom;
      expect(gauche).toBeGreaterThanOrEqual(0);
      expect(gauche + cadre.l * vue.zoom).toBeLessThanOrEqual(zone.largeur);
      expect(haut).toBeGreaterThanOrEqual(zone.haut);
      expect(haut + cadre.h * vue.zoom).toBeLessThanOrEqual(zone.bas);
    }
  });

  it('montre toutes les places d’un groupe', () => {
    const places = placesProposees(confort, placesPrises('vienne', '2027-01-08', confort), 4);
    const vue = cadrer(confort, places, zone);
    for (const n of places) {
      const cadre = lieuDe(confort, n)?.cadre as Cadre;
      expect(Math.abs(cadre.x + cadre.l / 2 - vue.x) * vue.zoom + (cadre.l / 2) * vue.zoom).toBeLessThanOrEqual(zone.largeur / 2 + 1);
    }
  });
});

it('change de voiture d’une longueur entière', () => {
  expect(cadrer('cabine', [], zone).y - cadrer('couchette', [], zone).y).toBeCloseTo(PAS);
  expect(PAS * zoomEntier(zone)).toBeGreaterThan(zone.bas - zone.haut);
  expect(GROS_PLAN).toBeGreaterThanOrEqual(2.5);
});
