import { describe, expect, it } from 'vitest';

import { nuitsAVenir } from '@/domaine/calendrier';
import { VILLES, type Confort } from '@/domaine/destinations';
import { basculerPlace, libelleDePlace, peutChoisir, placesPrises, placesProposees, planDeVoiture } from '@/domaine/voitures';

const numeros = (confort: Confort) => planDeVoiture(confort).compartiments.flatMap((c) => c.places.map((p) => p.numero));
const suite = (de: number, a: number) => Array.from({ length: a - de + 1 }, (_, i) => de + i);
const nuits = nuitsAVenir({ annee: 2026, mois: 12, jour: 28 }, 90);
const cas = VILLES.flatMap((ville) => nuits.map((nuit) => ({ ville, nuit })));

describe('plans', () => {
  it.each([
    ['siege', 12, 8, 3, 1, 24],
    ['couchette', 14, 6, 4, 11, 34],
    ['cabine', 16, 5, 2, 1, 10],
  ] as const)('%s : voiture %i', (confort, voiture, compartiments, places, premiere, derniere) => {
    const plan = planDeVoiture(confort);
    expect(plan.voiture).toBe(voiture);
    expect(plan.compartiments).toHaveLength(compartiments);
    for (const c of plan.compartiments) expect(c.places).toHaveLength(places);
    expect(numeros(confort)).toEqual(suite(premiere, derniere));
  });

  it('écrit le libellé d’une place', () => {
    expect(libelleDePlace('couchette', 23)).toBe('Voiture 14 · Couchette 23 · en bas');
    expect(libelleDePlace('siege', 7)).toBe('Voiture 12 · Siège 7 · fenêtre');
    expect(libelleDePlace('siege', 8)).toBe('Voiture 12 · Siège 8 · couloir');
    expect(libelleDePlace('cabine', 6)).toBe('Voiture 16 · Cabine 3 · lit du haut');
  });
});

describe('places prises', () => {
  it('ne change pas d’un appel à l’autre, mais change d’une nuit à l’autre', () => {
    expect(placesPrises('vienne', '2027-01-04', 'couchette')).toEqual(placesPrises('vienne', '2027-01-04', 'couchette'));
    expect(placesPrises('vienne', '2027-01-04', 'couchette')).not.toEqual(placesPrises('vienne', '2027-01-05', 'couchette'));
  });

  it.each(['siege', 'couchette', 'cabine'] as const)('%s : entre 35 %% et 55 %%, et toujours de la place à quatre', (confort) => {
    const plan = planDeVoiture(confort);
    for (const { ville, nuit } of cas) {
      const prises = placesPrises(ville, nuit.cle, confort);
      expect(new Set(prises).size).toBe(prises.length);
      for (const n of prises) expect(numeros(confort)).toContain(n);
      const taux = prises.length / numeros(confort).length;
      expect(taux).toBeGreaterThanOrEqual(0.35);
      expect(taux).toBeLessThanOrEqual(0.55);

      const libres = plan.compartiments.filter((c) => c.places.every((p) => !prises.includes(p.numero)));
      if (confort === 'siege') {
        const carre = suite(0, 6).some((r) => [1, 2, 4, 5].every((n) => !prises.includes(n + 3 * r)));
        expect(carre).toBe(true);
      } else {
        expect(libres.length).toBeGreaterThanOrEqual(1);
      }
      if (confort === 'cabine') {
        for (const c of plan.compartiments) expect([0, 2]).toContain(c.places.filter((p) => prises.includes(p.numero)).length);
      }
      expect(placesProposees(confort, prises, 4)).toHaveLength(4);
    }
  });

  it.each(['siege', 'couchette'] as const)('%s : plus chargé en fin de semaine', (confort) => {
    const tailles = (fin: boolean) => cas.filter((c) => c.nuit.finDeSemaine === fin).map((c) => placesPrises(c.ville, c.nuit.cle, confort).length);
    expect(Math.min(...tailles(true))).toBeGreaterThan(Math.max(...tailles(false)));
  });
});

describe('choix des places', () => {
  it('refuse une place prise ou inexistante', () => {
    expect(peutChoisir('couchette', [11], [], 11, 2)).toBe(false);
    expect(peutChoisir('couchette', [], [], 99, 2)).toBe(false);
    expect(basculerPlace('couchette', [11], [12], 11, 2)).toEqual([12]);
  });

  it('choisit, libère, puis remplace la plus ancienne', () => {
    expect(basculerPlace('couchette', [], [], 11, 2)).toEqual([11]);
    expect(basculerPlace('couchette', [], [11, 12], 11, 2)).toEqual([12]);
    expect(basculerPlace('couchette', [], [11, 12], 13, 2)).toEqual([12, 13]);
    expect(basculerPlace('couchette', [], [11, 12, 13], 14, 1)).toEqual([14]);
  });

  it('propose des voisines', () => {
    expect(placesProposees('siege', [], 2)).toEqual([1, 2]);
    expect(placesProposees('siege', [1], 4)).toEqual([4, 5, 7, 8]);
    expect(placesProposees('couchette', [11], 4)).toEqual([15, 16, 17, 18]);
    expect(placesProposees('cabine', [1, 2], 3)).toEqual([3, 4, 5]);
  });

  it('ne propose rien quand il n’y a pas assez de places', () => {
    expect(placesProposees('cabine', suite(1, 9), 2)).toEqual([]);
    expect(placesProposees('siege', [], 0)).toEqual([]);
  });
});
