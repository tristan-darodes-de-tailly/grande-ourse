import type { Crayon, Tons } from '../villes/crayon';

/**
 * Le paysage vu du train : quatre bandes qui se répètent bord à bord. Chacune est dessinée base à zéro, vers le haut en négatif,
 * de 0 à MOTIF en largeur ; rien ne dépasse des bords, et les reliefs y sont à la même hauteur.
 */
export const MOTIF = 900;

export type NomDeBande = 'montagnes' | 'lointain' | 'milieu' | 'proche';

export interface Bande {
  nom: NomDeBande;
  /** Hauteur dessinée au-dessus et au-dessous de la base. */
  dessus: number;
  dessous: number;
  /** Vitesse de défilement, par rapport à ce qui borde la voie. */
  vitesse: number;
  nuit: Tons;
  jour: Tons;
  dessiner: (c: Crayon) => void;
}

const TOUR = (Math.PI * 2) / MOTIF;

/** Une ligne de collines, fermée par le bas. Les ondes tiennent un nombre entier de fois dans le motif : les bords se rejoignent. */
function relief(ondes: readonly (readonly [number, number, number])[], hauteur: number, bas: number): string {
  let trace = `M0 ${bas}`;
  for (let x = 0; x <= MOTIF; x += 10) {
    const y = ondes.reduce((s, [n, amplitude, phase]) => s + amplitude * Math.sin(n * TOUR * x + phase), hauteur);
    trace += `L${x} ${(-y).toFixed(1)}`;
  }
  return `${trace}L${MOTIF} ${bas}Z`;
}

const COLLINES = [[1, 9, 0.4], [2, 12, 2], [5, 4, 1]] as const;
const PRES = [[1, 5, 1.2], [3, 5, 0.2]] as const;
const auSol = (ondes: readonly (readonly [number, number, number])[], hauteur: number, x: number) => -ondes.reduce((s, [n, a, p]) => s + a * Math.sin(n * TOUR * x + p), hauteur);

/** Pics : abscisse du sommet, hauteur, demi-largeur. */
const PICS = [[90, 96, 88], [210, 142, 118], [330, 104, 96], [450, 160, 128], [585, 118, 104], [700, 150, 116], [812, 92, 86]] as const;

function montagnes(c: Crayon) {
  c.svg(relief([[1, 6, 0], [3, 7, 1]], 44, 40), c.tons.ombre);
  for (const [x, h, l] of PICS) {
    c.forme([[x - l, 0], [x - l * 0.45, -h * 0.5], [x, -h], [x + l * 0.4, -h * 0.55], [x + l, 0]], c.tons.corps);
    c.forme([[x, -h], [x + l * 0.4, -h * 0.55], [x + l, 0], [x + l * 0.2, 0], [x + l * 0.1, -h * 0.5]], c.tons.ombre);
    // Neige sur le tiers du haut, en dents.
    c.forme([[x, -h], [x - l * 0.27, -h * 0.7], [x - l * 0.13, -h * 0.75], [x - l * 0.03, -h * 0.63], [x + l * 0.08, -h * 0.74], [x + l * 0.24, -h * 0.72]], c.tons.clair);
  }
}

/** Un arbre rond ; son côté clair prend la teinte des feuilles, pas celle des toits. */
function arbre(c: Crayon, x: number, base: number, r: number) {
  c.rect(x - r * 0.09, base - r * 1.2, r * 0.18, r * 1.2, c.tons.ombre);
  for (const [dx, dy, t] of [[0, 1.6, 0.8], [-0.45, 1.25, 0.6], [0.45, 1.3, 0.62]] as const) c.rond(x + r * dx, base - r * dy, r * t, c.tons.ombre);
  for (const [dx, dy, t] of [[-0.22, 1.78, 0.42], [-0.55, 1.35, 0.3], [0.32, 1.45, 0.24]] as const) c.rond(x + r * dx, base - r * dy, r * t, c.tons.cuivre);
}

/** Le bord d'une colline, éclairé par le ciel. */
const crete = (ondes: readonly (readonly [number, number, number])[], hauteur: number) => relief(ondes, hauteur, 0).replace(/^M0 0L/, 'M').replace(/L\d+ 0Z$/, '');

function village(c: Crayon, x: number, sol: number, maisons: number) {
  for (let i = 0; i < maisons; i += 1) {
    const l = 11 + c.tirer() * 6;
    const px = x + i * 13;
    c.bloc(px, sol + 5, l, 13 + c.tirer() * 3);
    c.pignon(px - 1, sol - 8, l + 2, 7);
    c.fenetre(px + 2.5, sol - 6, 3.2, 4.4);
    c.fenetre(px + 7.2, sol - 6, 3.2, 4.4);
  }
  // Clocher.
  const cx = x + maisons * 6;
  c.bloc(cx, sol + 5, 7, 32);
  c.forme([[cx - 1, sol - 27], [cx + 3.5, sol - 46], [cx + 8, sol - 27]], c.tons.toit);
  c.fenetre(cx + 2.2, sol - 22, 2.6, 5, true);
}

function lointain(c: Crayon) {
  c.svg(relief([[2, 10, 4], [3, 8, 2]], 58, 60), c.tons.toit);
  c.svg(relief(COLLINES, 34, 60), c.tons.corps);
  c.trait(crete(COLLINES, 34), c.tons.cuivre, 1.6);
  for (const [x, n] of [[90, 5], [360, 3], [590, 7]] as const) village(c, x, auSol(COLLINES, 34, x + n * 6) + 6, n);
  for (let i = 0; i < 46; i += 1) {
    const x = 14 + c.tirer() * (MOTIF - 28);
    c.rond(x, auSol(COLLINES, 34, x) + 2, 3 + c.tirer() * 4, c.tons.ombre);
  }
  // Éoliennes sur la crête.
  for (const [x, a] of [[270, 0.3], [298, 1.1], [772, 0.7]] as const) {
    const y = auSol(COLLINES, 34, x) + 4;
    c.trait(`M${x} ${y}V${y - 46}`, c.tons.clair, 1.8);
    for (let p = 0; p < 3; p += 1) {
      const angle = a + (p * Math.PI * 2) / 3;
      c.trait(`M${x} ${y - 46}l${(20 * Math.cos(angle)).toFixed(1)} ${(20 * Math.sin(angle)).toFixed(1)}`, c.tons.clair, 1.6);
    }
  }
}

function peuplier(c: Crayon, x: number, base: number, h: number) {
  c.svg(`M${x} ${base}C${x - h * 0.2} ${base - h * 0.2} ${x - h * 0.15} ${base - h * 0.75} ${x} ${base - h}C${x + h * 0.15} ${base - h * 0.75} ${x + h * 0.2} ${base - h * 0.2} ${x} ${base}Z`, c.tons.ombre);
  c.svg(`M${x - 1} ${base - 4}C${x - h * 0.17} ${base - h * 0.25} ${x - h * 0.12} ${base - h * 0.72} ${x - 1} ${base - h * 0.94}Z`, c.tons.cuivre);
}

function ferme(c: Crayon, x: number, base: number) {
  c.bloc(x, base, 58, 26);
  c.forme([[x - 4, base - 26], [x + 8, base - 45], [x + 50, base - 45], [x + 62, base - 26]], c.tons.toit);
  c.rect(x + 40, base - 54, 6, 12, c.tons.ombre);
  for (const dx of [8, 22, 42]) c.fenetre(x + dx, base - 19, 7, 9);
  c.bloc(x + 66, base, 26, 19);
  c.pignon(x + 63, base - 19, 32, 12);
}

function milieu(c: Crayon) {
  c.svg(relief(PRES, 26, 70), c.tons.corps);
  c.trait(crete(PRES, 26), c.tons.cuivre, 1.8);
  // Sillons et haies.
  for (let i = 0; i < 9; i += 1) c.svg(`M${30 + i * 96} ${auSol(PRES, 26, 30 + i * 96) + 14}q34 -5 62 0l4 3q-36 -4 -70 1Z`, c.tons.ombre);
  const sol = (x: number) => auSol(PRES, 26, x) + 4;
  ferme(c, 176, sol(210) + 3);
  ferme(c, 640, sol(680) + 3);
  for (const x of [30, 118, 146, 330, 356, 470, 590, 790, 858]) arbre(c, x, sol(x), 17 + c.tirer() * 9);
  for (const [x, h] of [[400, 66], [418, 78], [436, 70], [454, 62], [540, 58], [752, 72], [768, 64]] as const) peuplier(c, x, sol(x), h);
}

/** Hauteur du fil et écart des poteaux le long de la voie. */
const FIL = 262;
const ECART = 450;

function proche(c: Crayon) {
  c.rect(0, -16, MOTIF, 60, c.tons.corps);
  for (let i = 0; i < 34; i += 1) {
    const x = 22 + c.tirer() * (MOTIF - 44);
    const r = 9 + c.tirer() * 13;
    c.rond(x, -12, r, c.tirer() > 0.5 ? c.tons.corps : c.tons.ombre);
  }
  for (let i = 0; i < 60; i += 1) {
    const x = 8 + c.tirer() * (MOTIF - 16);
    c.trait(`M${x} -14l${(c.tirer() - 0.5) * 8} ${-10 - c.tirer() * 12}`, c.tons.toit, 1.4);
  }
  c.rect(0, 10, MOTIF, 3, c.tons.clair);
  for (const x of [ECART / 2, ECART * 1.5]) {
    c.rect(x - 4, -FIL - 26, 8, FIL + 26, c.tons.corps);
    c.rect(x + 1, -FIL - 26, 3, FIL + 26, c.tons.ombre);
    c.trait(`M${x} ${-FIL - 18}L${x - 46} ${-FIL}M${x} ${-FIL + 14}L${x - 46} ${-FIL}`, c.tons.corps, 3);
  }
  // Le fil passe d'un poteau à l'autre ; il est à la même hauteur aux deux bords du motif.
  const creux = (x: number) => `Q${x} ${-FIL + 26} ${x + ECART / 2} ${-FIL}`;
  c.trait(`M${-ECART / 2 - 46} ${-FIL}${creux(-46)}${creux(ECART - 46)}${creux(ECART * 2 - 46)}`, c.tons.corps, 2);
}

export const BANDES: readonly Bande[] = [
  {
    nom: 'montagnes',
    dessus: 170,
    dessous: 40,
    vitesse: 0.05,
    nuit: { corps: '#29315F', ombre: '#212852', toit: '#29315F', clair: '#7480B8', cuivre: '#29315F' },
    jour: { corps: '#A9A6CE', ombre: '#918FBE', toit: '#A9A6CE', clair: '#FFF6EF', cuivre: '#A9A6CE' },
    dessiner: montagnes,
  },
  {
    nom: 'lointain',
    dessus: 110,
    dessous: 60,
    vitesse: 0.13,
    nuit: { corps: '#232B5C', ombre: '#1A2149', toit: '#2C356C', clair: '#5A66A4', cuivre: '#3B4684' },
    jour: { corps: '#93B39F', ombre: '#7C9F8E', toit: '#AFC4B8', clair: '#F4F0EA', cuivre: '#C3D8C2' },
    dessiner: lointain,
  },
  {
    nom: 'milieu',
    dessus: 120,
    dessous: 70,
    vitesse: 0.42,
    nuit: { corps: '#171D47', ombre: '#0E1332', toit: '#262E62', clair: '#333D78', cuivre: '#28316A' },
    jour: { corps: '#6E9A6B', ombre: '#4F7A57', toit: '#B5694F', clair: '#E9E0C6', cuivre: '#93BC82' },
    dessiner: milieu,
  },
  {
    nom: 'proche',
    dessus: 296,
    dessous: 44,
    vitesse: 1,
    nuit: { corps: '#0A0E26', ombre: '#070A1C', toit: '#161C3E', clair: '#4A5688', cuivre: '#0A0E26' },
    jour: { corps: '#33503F', ombre: '#274033', toit: '#4C7053', clair: '#B9B3A2', cuivre: '#33503F' },
    dessiner: proche,
  },
];
