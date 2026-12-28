import { describe, expect, it } from 'vitest';

import { detailler } from '@/composants/billet/contenu';
import { billetsDeDemonstration, type Billet } from '@/domaine/billets';
import { euros } from '@/domaine/tarifs';
import { billetTouche, disposer, hauteurDansLaPile, poser } from '@/scenes/billets/miseEnPage';
import { CONSTELLATION } from '@/scenes/carte/constellation';
import { etoileGagnee, hautDuSceau, liensAllumes, placerLesEtoiles, SCEAU } from '@/scenes/carnet/placement';

const aujourdhui = { annee: 2026, mois: 12, jour: 28 };
const demonstration = billetsDeDemonstration(aujourdhui);
const billet = (nuit: string, ville: Billet['ville'], emisLe = 2_000_000_000_000): Billet => ({ ...(demonstration[0] as Billet), numero: `${ville}-${nuit}-${emisLe}`, ville, nuit, emisLe });
const nomDe = (rang: number) => CONSTELLATION[rang]?.ville;

describe('étoiles du carnet', () => {
  it('allume l’étoile de chaque ville visitée', () => {
    const astres = placerLesEtoiles(demonstration, aujourdhui);
    expect(astres).toHaveLength(3);
    expect(astres.every((a) => nomDe(a.rang) === a.ville)).toBe(true);
    // Venise et Prague se touchent, Berlin est à l'écart : un seul trait doré.
    expect(liensAllumes(astres).filter(Boolean)).toHaveLength(1);
  });

  it('en allume une autre quand on retourne dans une ville', () => {
    const astres = placerLesEtoiles([billet('2027-01-08', 'venise'), ...demonstration], aujourdhui);
    expect(new Set(astres.map((a) => a.rang)).size).toBe(4);
    expect(astres.filter((a) => a.ville === 'venise')).toHaveLength(2);
  });

  it('remplit la constellation en sept nuits, même vers une seule ville', () => {
    const astres = placerLesEtoiles(Array.from({ length: 9 }, (_, i) => billet(`2027-01-0${i + 1}`, 'vienne')), aujourdhui);
    expect(astres.map((a) => a.rang)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('retrouve l’étoile de la dernière réservation vers une ville', () => {
    const billets = [billet('2027-01-09', 'vienne', 3), billet('2027-01-20', 'vienne', 2), ...demonstration];
    const astres = placerLesEtoiles(billets, aujourdhui);
    expect(etoileGagnee(astres, billets, 'vienne')?.nuit).toBe('2027-01-09');
    expect(etoileGagnee(astres, billets, 'rome')).toBeNull();
    expect(etoileGagnee(astres, billets, undefined)).toBeNull();
  });

  it('montre l’étoile gagnée quand la nuit est déjà prise, et quand la constellation est pleine', () => {
    const memeNuit = [billet('2027-01-08', 'rome', 2), billet('2027-01-08', 'vienne', 1), ...demonstration];
    expect(etoileGagnee(placerLesEtoiles(memeNuit, aujourdhui), memeNuit, 'rome')?.ville).toBe('rome');
    const pleine = [billet('2026-12-29', 'rome', 2_000_000_000_009), ...Array.from({ length: 7 }, (_, i) => billet(`2027-01-0${i + 1}`, 'vienne', 2_000_000_000_000 + i))];
    const astres = placerLesEtoiles(pleine, aujourdhui);
    expect(astres).toHaveLength(7);
    expect(etoileGagnee(astres, pleine, 'rome')?.nuit).toBe('2026-12-29');
  });
});

const ecrans = [[320, 640], [360, 740], [390, 844], [411, 914], [430, 932]] as const;

describe('sceau de la nuit offerte', () => {
  it.each(ecrans)('ne recouvre aucun nom de ville sur un écran de %i × %i', (l, h) => {
    const encoche = h > 800 ? 59 : 20;
    const haut = hautDuSceau(l, h, encoche);
    expect(haut).toBeGreaterThanOrEqual(encoche + 52);
    const [gauche, droite] = [22, 22 + SCEAU];
    CONSTELLATION.forEach((e, i) => {
      // Un nom fait au plus 90 points de large ; il monte à 41 points au-dessus de son étoile, sauf celui de la troisième, écrit dessous.
      const x = l * 0.12 + e.x * l * 0.76;
      const sommet = h * 0.36 + e.y * l * 0.76 - (i === 2 ? 18 : 41);
      if (x - 45 < droite && x + 45 > gauche) expect(haut + SCEAU, `étoile ${i}`).toBeLessThanOrEqual(sommet);
    });
  });
});

describe('pile de billets', () => {

  it.each(ecrans)('tient sur un écran de %i × %i', (l, h) => {
    const d = disposer(l, h, 47, 24, 3);
    expect(d.largeurBillet).toBeGreaterThan(170);
    expect(d.x).toBeGreaterThanOrEqual(28);
    expect(d.sortiY + d.hauteurBillet).toBeLessThan(d.boutonsY);
    expect(d.boutonsY + 54).toBeLessThan(d.pocheBasse);
    expect(d.pocheBasse).toBeLessThan(h - 80);
  });

  it('range les plus anciens derrière, et trouve celui qu’on touche', () => {
    const d = disposer(411, 914, 52, 24, 8);
    const y = Array.from({ length: 8 }, (_, i) => hauteurDansLaPile(i, 0, 1, d));
    expect([...y].sort((a, b) => b - a)).toEqual(y);
    expect(billetTouche(205, (y[1] ?? 0) + 10, 8, 0, d)).toBe(1);
    expect(billetTouche(205, (y[0] ?? 0) + 10, 8, 0, d)).toBe(0);
    expect(billetTouche(5, (y[0] ?? 0) + 10, 8, 0, d)).toBe(-1);
    // Au bout du défilement, le plus ancien est entièrement dégagé.
    expect(hauteurDansLaPile(7, d.course, 1, d)).toBeCloseTo(d.tete);
  });

  it('sort le billet choisi et enfonce les autres dans la poche', () => {
    const d = disposer(411, 914, 52, 24, 3);
    expect(poser(1, 1, 1, 0, 1, d).y).toBeCloseTo(d.sortiY);
    expect(poser(0, 1, 1, 0, 1, d).y).toBeGreaterThan(d.boutonsY + 54);
    expect(poser(2, 1, 1, 0, 1, d).y).toBeGreaterThan(d.boutonsY + 54);
    expect(poser(0, 1, 0, 0, 1, d).y).toBeCloseTo(d.devant);
  });
});

describe('verso du billet', () => {
  it('détaille un compte qui fait le total', () => {
    for (const b of demonstration) {
      const { compte, total, arrets } = detailler(b);
      const somme = compte.reduce((s, l) => s + Number.parseInt(l.montant, 10), 0);
      expect(euros(somme)).toBe(total);
      expect(compte).toHaveLength(1 + b.options.length);
      expect(arrets[0]?.nom).toBe('Paris');
    }
  });
});
