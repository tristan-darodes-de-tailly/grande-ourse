import { describe, expect, it } from 'vitest';

import { arretsDe, DESTINATIONS, dureeDuTrajet, LISTE, VILLES } from '@/domaine/destinations';
import { etapePrecedente, lireAdresse } from '@/domaine/etapes';
import { duree, heure } from '@/domaine/heures';
import { CADRE, LIGNES, POSITIONS } from '@/donnees/europe';

const lisible = (texte: string) => texte.replace(/\u00A0/g, ' ');

describe('destinations', () => {
  it.each([
    ['vienne', '19 h 52', '9 h 32', '13 h 40', 59, 89, 169],
    ['berlin', '20 h 18', '8 h 26', '12 h 08', 55, 85, 159],
    ['venise', '19 h 24', '9 h 05', '13 h 41', 65, 95, 179],
    ['rome', '18 h 46', '10 h 12', '15 h 26', 75, 109, 199],
    ['barcelone', '21 h 08', '8 h 40', '11 h 32', 49, 79, 149],
    ['copenhague', '18 h 30', '9 h 48', '15 h 18', 69, 99, 189],
    ['prague', '19 h 05', '8 h 55', '13 h 50', 59, 89, 169],
  ] as const)('%s suit le tableau de la commande', (ville, depart, arrivee, trajet, siege, couchette, cabine) => {
    const d = DESTINATIONS[ville];
    expect([heure(d.depart), heure(d.arrivee), duree(dureeDuTrajet(d))].map(lisible)).toEqual([depart, arrivee, trajet]);
    expect(d.prix).toEqual({ siege, couchette, cabine });
  });

  it('compte sept villes, comme les étoiles de la Grande Ourse', () => {
    expect(LISTE.map((d) => d.ville)).toEqual([...VILLES]);
    expect(VILLES).toHaveLength(7);
  });
});

describe('arrêts', () => {
  it.each(VILLES)('%s : trois ou quatre arrêts, dans l’ordre du trajet', (ville) => {
    const arrets = arretsDe(ville);
    expect(arrets.length - 2).toBeGreaterThanOrEqual(3);
    expect(arrets.length - 2).toBeLessThanOrEqual(4);
    expect(arrets[0]?.nom).toBe('Paris');
    const parts = arrets.map((a) => a.part);
    expect(parts).toEqual([...parts].sort((a, b) => a - b));
    for (const a of arrets) expect(a.minutes).toBeGreaterThanOrEqual(0);
    for (const a of arrets) expect(a.minutes).toBeLessThan(24 * 60);
  });
});

describe('carte', () => {
  it.each(VILLES)('la ligne de %s part de Paris et finit à la ville', (ville) => {
    const reperes = LIGNES[ville].reperes;
    const ecart = (x: number, y: number, but: readonly [number, number]) => Math.hypot(x - but[0], y - but[1]);
    expect(ecart(reperes[0], reperes[1], POSITIONS.paris)).toBeLessThan(1);
    expect(ecart(reperes.at(-2) ?? 0, reperes.at(-1) ?? 0, POSITIONS[ville])).toBeLessThan(1);
  });

  it('place toutes les gares dans le cadre', () => {
    for (const [x, y] of Object.values(POSITIONS)) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(CADRE.largeur);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(CADRE.hauteur);
    }
  });
});

describe('étapes', () => {
  it('lit une adresse directe', () => {
    expect(lireAdresse({ etape: 'destination', ville: 'venise' })).toEqual({ etape: 'destination', ville: 'venise' });
  });
  it('ramène à la carte ce qu’elle ne connaît pas', () => {
    expect(lireAdresse({ etape: 'ailleurs', ville: ['x'] })).toEqual({ etape: 'carte', ville: 'vienne' });
    expect(lireAdresse({ etape: 'nuit', voyageurs: '9', confort: 'yacht', nuit: 'demain', places: 'a,b', options: 'piscine' })).toEqual({ etape: 'nuit', ville: 'vienne' });
  });
  it('lit ce qui a été choisi avant l’étape demandée', () => {
    expect(lireAdresse({ etape: 'voiture', ville: 'berlin', nuit: '2027-01-08', voyageurs: '2', confort: 'couchette', places: '23,24', options: 'velo,animal' })).toEqual({
      etape: 'voiture',
      ville: 'berlin',
      nuit: '2027-01-08',
      voyageurs: 2,
      confort: 'couchette',
      places: [23, 24],
      options: ['velo', 'animal'],
    });
  });
  it('sait ce qui précède', () => {
    expect(etapePrecedente('destination')).toBe('carte');
    expect(etapePrecedente('carte')).toBeNull();
  });
});
