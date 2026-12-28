import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { Skia } from '@shopify/react-native-skia';
import { it } from 'vitest';

import { Crayon, HAUT, LARGE, TONS } from '@/dessin/villes/crayon';
import { DESSINS } from '@/dessin/villes/dessins';
import { VILLES, estUneVille } from '@/domaine/destinations';

const FINESSE = 2;
const OR = '#F6C65B';

/**
 * `VILLE=rome npm run ville` écrit `.expo/rendu/rome.png` : les trois plans superposés, toutes fenêtres allumées.
 * `PLAN=milieu` n'en dessine qu'un ; `SORTIE=/chemin/image.png` choisit le fichier.
 */
it('dessine la ville demandée', () => {
  const ville = process.env.VILLE;
  if (!estUneVille(ville)) throw new Error(`VILLE doit valoir l'une de : ${VILLES.join(', ')}`);
  const dessin = DESSINS[ville];
  if (!dessin) throw new Error(`${ville} n'a pas encore de dessin`);
  const l = LARGE * 2 * FINESSE;
  const h = (HAUT + 40) * FINESSE;
  const surface = Skia.Surface.Make(l, h);
  if (!surface) throw new Error('surface indisponible');
  const toile = surface.getCanvas();
  toile.drawColor(Skia.Color('#1B2A5C'));
  toile.scale(FINESSE, FINESSE);
  toile.translate(LARGE, HAUT);
  const lumiere = Skia.Paint();
  lumiere.setAntiAlias(true);
  lumiere.setColor(Skia.Color(OR));
  const plans = ['lointain', 'milieu', 'premier'] as const;
  plans.forEach((plan, i) => {
    if (process.env.PLAN && process.env.PLAN !== plan) return;
    const crayon = new Crayon(toile, TONS[i] ?? TONS[0], 100 * (VILLES.indexOf(ville) + 1) + i);
    dessin[plan](crayon);
    for (const lot of crayon.finir()) toile.drawPath(lot, lumiere);
  });
  const sortie = process.env.SORTIE ?? `.expo/rendu/${ville}.png`;
  mkdirSync(dirname(sortie), { recursive: true });
  writeFileSync(sortie, surface.makeImageSnapshot().encodeToBytes());
  console.log(`image : ${sortie}`);
});
