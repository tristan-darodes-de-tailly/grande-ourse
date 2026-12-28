#!/usr/bin/env node
// Fabrique src/donnees/europe.ts : contour de l'Europe, frontières, positions des gares et tracés des lignes.
// À relancer après toute modification des lignes : node scripts/carte.mjs
//
// Repère : projection azimutale équivalente de Lambert centrée sur l'Europe, une unité = un kilomètre,
// origine en haut à gauche du cadre, ordonnée vers le bas.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { feature, mesh } from 'topojson-client';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lire = (nom) => JSON.parse(readFileSync(join(racine, 'node_modules', 'world-atlas', nom), 'utf8'));

const CENTRE = [10, 48];
const CADRE = { gauche: -1950, haut: -1600, largeur: 3250, hauteur: 3350 };
const TOLERANCE = 2.2;
const ILE_MINIMALE = 90;

const VILLES = {
  paris: [2.35, 48.86],
  vienne: [16.37, 48.21],
  berlin: [13.4, 52.52],
  venise: [12.33, 45.44],
  rome: [12.5, 41.9],
  barcelone: [2.17, 41.39],
  copenhague: [12.57, 55.68],
  prague: [14.42, 50.08],
};

const HALTES = {
  Strasbourg: [7.75, 48.58],
  Munich: [11.58, 48.14],
  Salzbourg: [13.05, 47.81],
  Metz: [6.18, 49.12],
  Francfort: [8.68, 50.11],
  Leipzig: [12.37, 51.34],
  Dijon: [5.04, 47.32],
  Lausanne: [6.63, 46.52],
  Milan: [9.19, 45.46],
  Vérone: [10.99, 45.44],
  Lyon: [4.84, 45.76],
  Turin: [7.69, 45.07],
  Gênes: [8.93, 44.41],
  Florence: [11.26, 43.77],
  Limoges: [1.26, 45.83],
  Toulouse: [1.44, 43.6],
  Perpignan: [2.9, 42.69],
  Bruxelles: [4.35, 50.85],
  Cologne: [6.96, 50.94],
  Hambourg: [9.99, 53.55],
  Nancy: [6.18, 48.69],
  Nuremberg: [11.08, 49.45],
  Pilsen: [13.38, 49.74],
};

const LIGNES = {
  vienne: ['Strasbourg', 'Munich', 'Salzbourg'],
  berlin: ['Metz', 'Francfort', 'Leipzig'],
  venise: ['Dijon', 'Lausanne', 'Milan', 'Vérone'],
  rome: ['Lyon', 'Turin', 'Gênes', 'Florence'],
  barcelone: ['Limoges', 'Toulouse', 'Perpignan'],
  copenhague: ['Bruxelles', 'Cologne', 'Hambourg'],
  prague: ['Nancy', 'Nuremberg', 'Pilsen'],
};

// Points de passage qui ne sont pas des arrêts : ils donnent aux lignes un tracé crédible (détroit, vallées).
const DETOURS = { copenhague: { Hambourg: [[11.0, 54.5]] } };

// Autres villes, pour les lumières de la nuit : longitude, latitude, importance de 1 à 3.
const LUEURS = [
  [-9.14, 38.72, 3], [-8.61, 41.15, 2], [-3.7, 40.42, 3], [-5.98, 37.39, 2], [-0.38, 39.47, 2], [-2.93, 43.26, 2], [-0.88, 41.65, 1], [-4.42, 36.72, 1],
  [-0.58, 44.84, 2], [-1.55, 47.22, 2], [5.37, 43.3, 2], [7.27, 43.7, 1], [3.06, 50.63, 2], [-1.68, 48.11, 1], [3.88, 43.61, 1], [1.1, 49.44, 1], [0.69, 47.39, 1], [3.08, 45.78, 1],
  [-0.12, 51.51, 3], [-1.9, 52.48, 2], [-2.24, 53.48, 2], [-3.19, 55.95, 2], [-4.25, 55.86, 2], [-6.26, 53.35, 2], [-2.59, 51.45, 1], [-1.61, 54.97, 1], [-5.93, 54.6, 1], [-1.55, 53.8, 1],
  [4.9, 52.37, 3], [4.48, 51.92, 2], [6.13, 49.61, 1], [7.47, 51.51, 2], [8.8, 53.08, 1], [9.73, 52.37, 1], [9.18, 48.78, 2], [13.74, 51.05, 1], [12.1, 54.09, 1], [8.47, 49.49, 1],
  [8.54, 47.38, 2], [6.14, 46.2, 1], [7.59, 47.56, 1], [11.4, 47.27, 1], [15.44, 47.07, 1], [14.29, 48.31, 1],
  [11.34, 44.49, 2], [14.27, 40.85, 3], [16.87, 41.12, 1], [13.36, 38.12, 2], [15.09, 37.5, 1], [9.11, 39.22, 1], [13.77, 45.65, 1], [14.51, 46.06, 1], [15.98, 45.81, 2], [16.44, 43.51, 1],
  [19.04, 47.5, 3], [17.11, 48.15, 1], [16.61, 49.2, 1], [18.29, 49.83, 1], [19.94, 50.06, 2], [21.01, 52.23, 3], [17.04, 51.11, 2], [16.93, 52.41, 1], [18.65, 54.35, 2], [14.55, 53.43, 1], [19.46, 51.76, 1],
  [20.46, 44.79, 2], [18.41, 43.86, 1], [23.32, 42.7, 2], [23.73, 37.98, 3], [22.94, 40.64, 1], [26.1, 44.43, 2], [23.6, 46.77, 1],
  [10.75, 59.91, 2], [18.07, 59.33, 2], [11.97, 57.71, 2], [13.0, 55.6, 1], [10.2, 56.16, 1], [9.92, 57.05, 1], [10.4, 55.4, 1], [5.32, 60.39, 1], [24.11, 56.95, 2], [25.28, 54.69, 1], [23.9, 54.9, 1],
  [3.06, 36.75, 3], [10.17, 36.81, 2], [-7.6, 33.57, 2], [2.65, 39.57, 1], [8.74, 41.92, 1], [-4.49, 48.39, 1],
];

const rad = Math.PI / 180;
function projeter([lon, lat]) {
  const l = (lon - CENTRE[0]) * rad;
  const p = lat * rad;
  const p0 = CENTRE[1] * rad;
  const k = Math.sqrt(2 / Math.max(1e-6, 1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)));
  const x = 6371 * k * Math.cos(p) * Math.sin(l);
  const y = -6371 * k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l));
  return [x - CADRE.gauche, y - CADRE.haut];
}

/** Découpe d'un anneau par le cadre (Sutherland-Hodgman). */
function decouper(anneau) {
  const cotes = [
    [(p) => p[0] >= 0, (a, b) => [0, a[1] + ((b[1] - a[1]) * -a[0]) / (b[0] - a[0])]],
    [(p) => p[0] <= CADRE.largeur, (a, b) => [CADRE.largeur, a[1] + ((b[1] - a[1]) * (CADRE.largeur - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= 0, (a, b) => [a[0] + ((b[0] - a[0]) * -a[1]) / (b[1] - a[1]), 0]],
    [(p) => p[1] <= CADRE.hauteur, (a, b) => [a[0] + ((b[0] - a[0]) * (CADRE.hauteur - a[1])) / (b[1] - a[1]), CADRE.hauteur]],
  ];
  let points = anneau;
  for (const [dedans, couper] of cotes) {
    const suite = [];
    points.forEach((p, i) => {
      const avant = points[(i + points.length - 1) % points.length];
      if (dedans(p)) {
        if (!dedans(avant)) suite.push(couper(avant, p));
        suite.push(p);
      } else if (dedans(avant)) suite.push(couper(avant, p));
    });
    points = suite;
    if (!points.length) break;
  }
  return points;
}

/** Simplification de Douglas-Peucker. */
function simplifier(points, tolerance) {
  if (points.length < 3) return points;
  const garder = new Uint8Array(points.length);
  garder[0] = garder[points.length - 1] = 1;
  const pile = [[0, points.length - 1]];
  while (pile.length) {
    const [a, b] = pile.pop();
    const [ax, ay] = points[a];
    const dx = points[b][0] - ax;
    const dy = points[b][1] - ay;
    const n = Math.hypot(dx, dy);
    let pire = 0;
    let ou = -1;
    for (let i = a + 1; i < b; i += 1) {
      const ex = points[i][0] - ax;
      const ey = points[i][1] - ay;
      const d = n < 1e-6 ? Math.hypot(ex, ey) : Math.abs(ex * dy - ey * dx) / n;
      if (d > pire) [pire, ou] = [d, i];
    }
    if (pire > tolerance) {
      garder[ou] = 1;
      pile.push([a, ou], [ou, b]);
    }
  }
  return points.filter((_, i) => garder[i]);
}

const aire = (p) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
const n1 = (v) => String(Math.round(v * 10) / 10);
const n0 = (v) => String(Math.round(v));
const trace = (points, ferme) => `M${points.map((p) => `${n0(p[0])} ${n0(p[1])}`).join('L')}${ferme ? 'Z' : ''}`;

const monde = lire('countries-50m.json');
const terres = feature(lire('land-50m.json'), 'land');
const polygones = (terres.type === 'FeatureCollection' ? terres.features : [terres]).flatMap((f) =>
  f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates,
);
let points = 0;
const contour = [];
for (const polygone of polygones) {
  for (const anneau of polygone) {
    // Le reste du monde est écarté avant la projection, qui dégénère aux antipodes.
    const proche = anneau.filter(([lon, lat]) => lon > -60 && lon < 90 && lat > 5);
    if (proche.length < 4) continue;
    const coupe = decouper(proche.map(projeter));
    if (coupe.length < 4 || aire(coupe) < ILE_MINIMALE) continue;
    const milieu = Math.floor(coupe.length / 2);
    const allege = [...simplifier(coupe.slice(0, milieu + 1), TOLERANCE), ...simplifier([...coupe.slice(milieu), coupe[0]], TOLERANCE).slice(1, -1)];
    points += allege.length;
    contour.push(trace(allege, true));
  }
}

const dansCadre = ([x, y]) => x > -50 && y > -50 && x < CADRE.largeur + 50 && y < CADRE.hauteur + 50;
const frontieres = mesh(monde, monde.objects.countries, (a, b) => a !== b)
  .coordinates.flatMap((ligne) => {
    const morceaux = [[]];
    for (const p of ligne.filter(([lon]) => lon > -60 && lon < 90).map(projeter)) {
      if (dansCadre(p)) morceaux.at(-1).push(p);
      else if (morceaux.at(-1).length) morceaux.push([]);
    }
    return morceaux.filter((m) => m.length > 1);
  })
  .map((m) => trace(simplifier(m, TOLERANCE * 1.6), false));

const positions = (table) => Object.fromEntries(Object.entries(table).map(([nom, lonlat]) => [nom, projeter(lonlat).map((v) => Math.round(v * 10) / 10)]));
const villes = positions(VILLES);
const haltes = positions(HALTES);

const REPERES = 60;
/** Une ligne passe par tous ses arrêts : courbe de Catmull-Rom centripète, convertie en cubiques. */
function ligne(ville, arrets) {
  const etapes = [{ p: villes.paris }];
  for (const nom of arrets) {
    etapes.push({ nom, p: haltes[nom] });
    for (const detour of DETOURS[ville]?.[nom] ?? []) etapes.push({ p: projeter(detour) });
  }
  etapes.push({ p: villes[ville] });
  const P = etapes.map((e) => e.p);
  const segments = P.slice(0, -1).map((p1, i) => {
    const p2 = P[i + 1];
    const p0 = P[i - 1] ?? p1.map((v, k) => 2 * v - p2[k]);
    const p3 = P[i + 2] ?? p2.map((v, k) => 2 * v - p1[k]);
    const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) ** 0.5;
    const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) ** 0.5;
    const d3 = Math.hypot(p3[0] - p2[0], p3[1] - p2[1]) ** 0.5;
    const b1 = [0, 1].map((k) => (d1 * d1 * p2[k] - d2 * d2 * p0[k] + (2 * d1 * d1 + 3 * d1 * d2 + d2 * d2) * p1[k]) / (3 * d1 * (d1 + d2)));
    const b2 = [0, 1].map((k) => (d3 * d3 * p1[k] - d2 * d2 * p3[k] + (2 * d3 * d3 + 3 * d3 * d2 + d2 * d2) * p2[k]) / (3 * d3 * (d3 + d2)));
    return [p1, b1, b2, p2];
  });
  const fins = [];
  const nuage = [P[0]];
  for (const [a, b, c, d] of segments) {
    for (let i = 1; i <= 40; i += 1) {
      const t = i / 40;
      const u = 1 - t;
      nuage.push([0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]));
    }
    fins.push(nuage.length - 1);
  }
  const cumul = [0];
  for (let i = 1; i < nuage.length; i += 1) cumul.push(cumul[i - 1] + Math.hypot(nuage[i][0] - nuage[i - 1][0], nuage[i][1] - nuage[i - 1][1]));
  const longueur = cumul.at(-1);
  const reperes = [];
  for (let i = 0, j = 0; i <= REPERES; i += 1) {
    const but = (longueur * i) / REPERES;
    while (j < cumul.length - 2 && cumul[j + 1] < but) j += 1;
    const t = (but - cumul[j]) / (cumul[j + 1] - cumul[j]);
    reperes.push(...[0, 1].map((k) => Math.round((nuage[j][k] + (nuage[j + 1][k] - nuage[j][k]) * t) * 10) / 10));
  }
  const arretsPlaces = etapes.slice(1, -1).flatMap((e, i) => (e.nom ? [{ nom: e.nom, part: Math.round((cumul[fins[i]] / longueur) * 1000) / 1000 }] : []));
  const svg = `M${P[0].map(n1).join(' ')}${segments.map(([, b, c, d]) => `C${[...b, ...c, ...d].map(n1).join(' ')}`).join('')}`;
  return { trace: svg, longueur: Math.round(longueur), arrets: arretsPlaces, reperes };
}

const lignes = Object.fromEntries(Object.entries(LIGNES).map(([ville, arrets]) => [ville, ligne(ville, arrets)]));
const lueurs = [...LUEURS, ...Object.values(HALTES).map((p) => [...p, 1])].map(([lon, lat, force]) => [...projeter([lon, lat]).map(Math.round), force]).filter(dansCadre);

const sortie = `// Fichier fabriqué par scripts/carte.mjs : ne pas le modifier à la main.
// Contours : Natural Earth (domaine public), par world-atlas. Une unité = un kilomètre.

export const CADRE = { largeur: ${CADRE.largeur}, hauteur: ${CADRE.hauteur} } as const;

/** Gares de départ et d'arrivée. */
export const POSITIONS = ${JSON.stringify(villes)} as const satisfies Record<string, readonly [number, number]>;

/** Tracé de chaque ligne depuis Paris ; \`part\` situe un arrêt entre 0 (Paris) et 1 (arrivée) ; \`reperes\` donne ${REPERES + 1} points à égale distance (x, y à la suite). */
export const LIGNES = ${JSON.stringify(lignes)} as const;

/** Autres villes d'Europe, vues comme des lueurs : x, y, importance. */
export const LUEURS: readonly (readonly [number, number, number])[] = ${JSON.stringify(lueurs)};

export const CONTOUR =
  '${contour.join('')}';

export const FRONTIERES =
  '${frontieres.join('')}';
`;
writeFileSync(join(racine, 'src', 'donnees', 'europe.ts'), sortie);
console.log(`europe.ts : ${contour.length} terres, ${points} points, ${frontieres.length} frontières, ${Math.round(sortie.length / 1024)} Ko`);
for (const [nom, p] of Object.entries(villes)) console.log(nom.padEnd(12), p.join(' '));
