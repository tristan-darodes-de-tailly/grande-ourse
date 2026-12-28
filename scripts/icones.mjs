// Dessine les icônes de l'application à partir de sa constellation : `npm run icones`.
// Les sept étoiles et leurs traits sont ceux de `src/scenes/carte/constellation.ts`, recopiés ici pour rester un script autonome.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const initialiser = require('canvaskit-wasm/bin/full/canvaskit.js');
const CK = await initialiser({ locateFile: (fichier) => require.resolve(`canvaskit-wasm/bin/full/${fichier}`) });

const ASSETS = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const COTE = 1024;

const NUIT = '#0B1026';
const INDIGO = '#1B2A5C';
const PRUNE = '#3A2A55';
const ACIER = '#8FA3D9';
const OR = '#F6C65B';
const LUEUR = '#FFF3CF';
const BLANC = '#FFFFFF';

/** Du bout de la queue au bord de la casserole, en fraction de la largeur de la constellation. */
const ETOILES = [
  { x: 0, y: 0.3, rayon: 0.92 },
  { x: 0.15, y: 0.07, rayon: 0.8 },
  { x: 0.33, y: 0.02, rayon: 0.86 },
  { x: 0.55, y: 0, rayon: 1 },
  { x: 0.68, y: 0.18, rayon: 0.84 },
  { x: 1, y: 0.07, rayon: 0.96 },
  { x: 0.97, y: -0.2, rayon: 0.78 },
];
const LIENS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 3],
];

/** Petites étoiles du fond, en fraction du côté : fixes, pour que l'icône soit la même à chaque rendu. */
const SEMIS = [
  [0.12, 0.14, 5], [0.31, 0.22, 3], [0.74, 0.12, 4], [0.9, 0.3, 3], [0.2, 0.72, 4], [0.47, 0.83, 3],
  [0.82, 0.76, 5], [0.63, 0.9, 3], [0.08, 0.46, 3], [0.55, 0.16, 3], [0.92, 0.6, 3], [0.36, 0.64, 2.5],
];

function couleur(hex, opacite = 1) {
  const n = parseInt(hex.slice(1), 16);
  return CK.Color4f(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, opacite);
}

/** Étoile à quatre branches, de rayon 1 : la même que sur la carte et dans le carnet. */
const BRANCHES = new CK.PathBuilder()
  .moveTo(0, -1)
  .quadTo(0.12, -0.12, 1, 0)
  .quadTo(0.12, 0.12, 0, 1)
  .quadTo(-0.12, 0.12, -1, 0)
  .quadTo(-0.12, -0.12, 0, -1)
  .close()
  .detach();

function fond(toile) {
  const pinceau = new CK.Paint();
  pinceau.setShader(
    CK.Shader.MakeLinearGradient([0, 0], [0, COTE], [couleur(NUIT), couleur(INDIGO), couleur(PRUNE)], [0, 0.62, 1], CK.TileMode.Clamp),
  );
  toile.drawRect(CK.LTRBRect(0, 0, COTE, COTE), pinceau);
  // Une clarté derrière la constellation, pour la détacher du ciel.
  pinceau.setShader(
    CK.Shader.MakeRadialGradient([COTE * 0.56, COTE * 0.46], COTE * 0.56, [couleur(ACIER, 0.3), couleur(ACIER, 0)], [0, 1], CK.TileMode.Clamp),
  );
  toile.drawRect(CK.LTRBRect(0, 0, COTE, COTE), pinceau);
  pinceau.setShader(null);
  pinceau.setAntiAlias(true);
  for (const [x, y, rayon] of SEMIS) {
    pinceau.setColor(couleur(LUEUR, 0.5));
    toile.drawCircle(x * COTE, y * COTE, rayon, pinceau);
  }
  pinceau.delete();
}

/**
 * La constellation, centrée dans le carré. `largeur` : distance entre ses deux étoiles extrêmes ; `rayon` : taille de
 * sa plus grande étoile. En une seule teinte quand `teinte` est donnée (icône monochrome d'Android).
 */
function constellation(toile, { largeur, rayon, trait, teinte }) {
  const gauche = (COTE - largeur) / 2;
  // Les ordonnées vont de -0,2 à 0,3 : leur milieu, 0,05, se pose au centre.
  const haut = COTE / 2 - 0.05 * largeur;
  const place = ETOILES.map((e) => ({ x: gauche + e.x * largeur, y: haut + e.y * largeur, r: e.rayon * rayon }));

  const pinceau = new CK.Paint();
  pinceau.setAntiAlias(true);
  pinceau.setStyle(CK.PaintStyle.Stroke);
  pinceau.setStrokeWidth(trait);
  pinceau.setStrokeCap(CK.StrokeCap.Round);
  pinceau.setColor(couleur(teinte ?? OR, teinte ? 1 : 0.8));
  for (const [a, b] of LIENS) toile.drawLine(place[a].x, place[a].y, place[b].x, place[b].y, pinceau);

  pinceau.setStyle(CK.PaintStyle.Fill);
  for (const { x, y, r } of place) {
    if (!teinte) {
      pinceau.setShader(
        CK.Shader.MakeRadialGradient([x, y], r * 1.7, [couleur(OR, 0.6), couleur(OR, 0.16), couleur(OR, 0)], [0, 0.5, 1], CK.TileMode.Clamp),
      );
      toile.drawCircle(x, y, r * 1.7, pinceau);
      pinceau.setShader(null);
    }
    pinceau.setColor(couleur(teinte ?? LUEUR));
    toile.save();
    toile.translate(x, y);
    toile.scale(r, r);
    toile.drawPath(BRANCHES, pinceau);
    toile.restore();
  }
  pinceau.delete();
}

function image(nom, dessiner) {
  const surface = CK.MakeSurface(COTE, COTE);
  const toile = surface.getCanvas();
  toile.clear(CK.TRANSPARENT);
  dessiner(toile);
  const instantane = surface.makeImageSnapshot();
  writeFileSync(join(ASSETS, nom), instantane.encodeToBytes());
  instantane.delete();
  surface.delete();
  console.log(`icône : assets/${nom}`);
}

// iPhone et dépôt : le ciel et la constellation, sans transparence.
image('icon.png', (toile) => {
  fond(toile);
  constellation(toile, { largeur: 640, rayon: 62, trait: 10 });
});
// Android : le ciel d'un côté, la constellation de l'autre, tenue dans le disque central que le système ne rogne jamais.
image('android-icon-background.png', fond);
image('android-icon-foreground.png', (toile) => constellation(toile, { largeur: 430, rayon: 54, trait: 8 }));
image('android-icon-monochrome.png', (toile) => constellation(toile, { largeur: 430, rayon: 54, trait: 8, teinte: BLANC }));
// Écran de lancement : la constellation seule, posée sur le bleu nuit de l'application.
image('splash-icon.png', (toile) => constellation(toile, { largeur: 760, rayon: 86, trait: 11 }));
