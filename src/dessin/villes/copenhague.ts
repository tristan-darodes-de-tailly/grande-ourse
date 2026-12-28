import type { Crayon } from './crayon';

const BRIQUE = '#5E3A66';
const BRIQUE_OMBRE = '#472C56';
const OR = '#F6C65B';
const CREME = '#F7EFDD';

function eolienne(c: Crayon, x: number, h: number, r: number, angle: number) {
  const { clair, toit } = c.tons;
  c.forme([[x - 1.8, 0], [x - 0.8, -h], [x + 0.8, -h], [x + 1.8, 0]], toit);
  for (let i = 0; i < 3; i += 1) {
    const a = ((angle + i * 120) * Math.PI) / 180;
    const [dx, dy] = [Math.sin(a), -Math.cos(a)];
    c.forme([[x - dy * 0.8, -h + dx * 0.8], [x + dx * r * 0.25 - dy * 2.2, -h + dy * r * 0.25 + dx * 2.2], [x + dx * r, -h + dy * r], [x + dy * 0.6, -h - dx * 0.6]], clair);
  }
  c.rond(x, -h, 1.8, clair);
  c.lampe(x, -h - 3, 6, '#E4572E');
}

export function lointain(c: Crayon) {
  const { ombre, corps, clair, cuivre } = c.tons;
  // Le détroit et ses éoliennes.
  c.rect(-350, -34, 700, 34, ombre);
  for (const [x, h, r, a] of [[-322, 150, 44, 12], [-262, 134, 40, 70], [-206, 146, 42, 38], [-20, 142, 40, 95], [40, 158, 44, 20], [186, 148, 42, 52], [248, 160, 45, 5], [312, 140, 40, 84]] as const) eolienne(c, x, h, r, a);
  c.toitsLointains(0, 30, 58);
  // L'église de marbre et sa large coupole.
  const x = -150;
  c.bloc(x - 36, 0, 72, 104, 0.25);
  c.bloc(x - 29, -100, 58, 34, 0.3);
  c.fenetres(x - 27, -104, 54, 26, 6, 1, { cintree: true, l: 5, h: 18, chance: 1 });
  c.filet(x - 32, -136, 64, 2.4);
  c.coupole(x, -135, 31, 42, cuivre, 1.05);
  for (const f of [-0.6, -0.2, 0.25, 0.62]) c.trait(`M${x + 31 * f} -136C${x + 31 * f} -160 ${x + 14 * f} -174 ${x} -177`, `${corps}CC`, 1.1);
  c.lanternon(x, -175, 10, 34);
  c.rect(x - 36, -106, 72, 2, clair);
}

/** Vor Frelsers Kirke : un escalier s'enroule autour de la flèche, jusqu'au globe d'or. */
function sauveur(c: Crayon, x: number) {
  const { ombre, clair, cuivre } = c.tons;
  // Tour carrée en brique, en trois étages.
  c.rect(x - 24, -134, 48, 134, BRIQUE);
  c.rect(x + 8, -134, 16, 134, BRIQUE_OMBRE);
  c.rect(x - 21, -176, 42, 42, BRIQUE);
  c.rect(x + 7, -176, 14, 42, BRIQUE_OMBRE);
  c.rect(x - 27, -136, 54, 3.4, clair);
  c.rect(x - 25, -178, 50, 3.4, clair);
  c.fenetre(x - 12, -128, 9, 24, true, 1);
  c.fenetre(x + 3, -128, 9, 24, true, 1);
  c.rond(x, -156, 11, ombre);
  c.rond(x, -156, 9, '#FFE3A0');
  c.trait(`M${x} -156V-163M${x} -156L${x + 4.6} -153`, ombre, 1.4);
  for (const f of [-1, 1]) {
    c.rect(x + f * 21 - 1.6, -188, 3.2, 11, clair);
    c.rond(x + f * 21, -190, 2.6, OR);
  }
  // Lanterne octogonale.
  c.forme([[x - 19, -177], [x - 17, -206], [x + 17, -206], [x + 19, -177]], cuivre);
  c.forme([[x + 6, -177], [x + 5, -206], [x + 17, -206], [x + 19, -177]], `${ombre}99`);
  for (const [d, l] of [[-13, 6], [-3.6, 7.2], [7, 6]] as const) c.fenetre(x + d, -200, l, 19, true, 1);
  // La flèche : à chaque tour, l'escalier déborde et sa rampe dorée brille.
  const [bas, haut] = [-206, -312];
  const demi = (y: number) => 1.6 + 16.4 * ((y - haut) / (bas - haut));
  c.forme([[x - 18, bas], [x - 1.6, haut], [x + 1.6, haut], [x + 18, bas]], cuivre);
  c.forme([[x + 5, bas], [x, haut], [x + 1.6, haut], [x + 18, bas]], `${ombre}99`);
  let y = bas;
  for (let i = 0; i < 5; i += 1) {
    const pas = 24 - i * 2.6;
    const [g, d] = [demi(y) + 4.4 - i * 0.5, demi(y - pas * 0.55) + 4.4 - i * 0.5];
    const yd = y - pas * 0.55;
    c.svg(`M${x - g} ${y}Q${x} ${y + 5} ${x + d} ${yd}V${yd + 4.6}Q${x} ${y + 10} ${x - g} ${y + 4}Z`, ombre);
    c.trait(`M${x - g} ${y - 1}Q${x} ${y + 4} ${x + d} ${yd - 1}`, OR, 1.9);
    y -= pas;
  }
  c.trait(`M${x} ${haut + 2}V-318`, OR, 2);
  c.rond(x, -321, 4.6, OR);
  c.statue(x, -324, 14, OR);
}

/** L'hôtel de ville : une tour de brique élancée et son toit de cuivre à étages. */
function hotelDeVille(c: Crayon, x: number) {
  const { ombre, clair, cuivre, toit } = c.tons;
  c.rect(x - 60, -96, 120, 96, BRIQUE);
  c.rect(x - 64, -100, 128, 4, clair);
  c.forme([[x - 60, -100], [x - 50, -122], [x + 50, -122], [x + 60, -100]], toit);
  c.rect(x - 17, -204, 34, 204, BRIQUE);
  c.rect(x + 6, -204, 11, 204, BRIQUE_OMBRE);
  c.rond(x, -150, 12.4, ombre);
  c.rond(x, -150, 10.4, '#FFE3A0');
  c.trait(`M${x} -150V-158M${x} -150L${x - 5} -147`, ombre, 1.5);
  c.fenetres(x - 14, -104, 28, 24, 3, 1, { cintree: true, l: 5, h: 16, chance: 1 });
  c.fenetres(x - 15, -172, 30, 26, 4, 1, { cintree: true, l: 4.4, h: 18, chance: 1 });
  c.rect(x - 20, -207, 40, 4, clair);
  for (const f of [-1, 1]) c.fleche(x + f * 16, -207, 7, 20, cuivre);
  c.forme([[x - 14, -207], [x - 7, -232], [x + 7, -232], [x + 14, -207]], cuivre);
  c.forme([[x + 4, -207], [x + 2, -232], [x + 7, -232], [x + 14, -207]], ombre);
  c.rect(x - 6, -244, 12, 12, BRIQUE);
  c.fenetre(x - 4, -242, 3, 9, true, 1);
  c.fenetre(x + 1, -242, 3, 9, true, 1);
  c.fleche(x, -244, 16, 32, cuivre);
  c.trait(`M${x} -275V-288`, OR, 1.6);
  c.rond(x, -277, 2, OR);
}

export function milieu(c: Crayon) {
  for (const [x, l, h, toit] of [[-350, 46, 76, 'brise'], [-304, 40, 92, 'pente'], [-264, 50, 80, 'brise'], [-214, 44, 96, 'pente'], [-170, 46, 84, 'brise'], [-124, 38, 98, 'pente'], [-24, 52, 88, 'brise'], [186, 44, 88, 'pente'], [230, 42, 98, 'brise'], [272, 40, 82, 'pente'], [312, 40, 94, 'brise']] as const) c.immeuble(x, 0, l, h, toit);
  sauveur(c, -58);
  hotelDeVille(c, 112);
}

type Pignon = 'pointe' | 'redents' | 'cloche' | 'brise';
interface Maison {
  l: number;
  h: number;
  mur: string;
  pignon: Pignon;
}
const MAISONS: readonly Maison[] = [
  { l: 44, h: 74, mur: '#2D4579', pignon: 'brise' },
  { l: 34, h: 82, mur: '#82513C', pignon: 'pointe' },
  { l: 40, h: 70, mur: '#6F6D99', pignon: 'brise' },
  { l: 32, h: 86, mur: '#6C2E44', pignon: 'redents' },
  { l: 38, h: 76, mur: '#8C6A3E', pignon: 'pointe' },
  { l: 32, h: 88, mur: '#295566', pignon: 'cloche' },
  { l: 40, h: 72, mur: '#88473E', pignon: 'brise' },
  { l: 34, h: 84, mur: '#35508C', pignon: 'pointe' },
  { l: 36, h: 76, mur: '#94794C', pignon: 'cloche' },
  { l: 32, h: 90, mur: '#743048', pignon: 'pointe' },
  { l: 42, h: 72, mur: '#7875A1', pignon: 'brise' },
  { l: 34, h: 82, mur: '#31616A', pignon: 'redents' },
  { l: 38, h: 76, mur: '#8A563E', pignon: 'pointe' },
  { l: 40, h: 70, mur: '#324A82', pignon: 'brise' },
  { l: 34, h: 86, mur: '#8C6A3E', pignon: 'cloche' },
  { l: 38, h: 74, mur: '#6C2E44', pignon: 'brise' },
  { l: 36, h: 82, mur: '#646A99', pignon: 'pointe' },
  { l: 46, h: 74, mur: '#295566', pignon: 'brise' },
  { l: 34, h: 80, mur: '#8A5638', pignon: 'pointe' },
];
const QUAI = -16;
const PONT = -13;

interface Voilier {
  x: number;
  l: number;
  mat: number;
  coque: string;
  deux?: boolean;
}
const VOILIERS: readonly Voilier[] = [
  { x: -262, l: 74, mat: 118, coque: '#2A3F78' },
  { x: -140, l: 86, mat: 142, coque: '#7A3536', deux: true },
  { x: -34, l: 62, mat: 116, coque: '#235A60' },
  { x: 62, l: 90, mat: 148, coque: '#31406F', deux: true },
  { x: 170, l: 66, mat: 124, coque: '#80492F' },
  { x: 276, l: 84, mat: 138, coque: '#235A60', deux: true },
];
/** Pied et hauteur de chaque mât. */
const mature = ({ x, l, mat, deux }: Voilier): [number, number][] => (deux ? [[x - l * 0.17, mat], [x + l * 0.2, mat * 0.86]] : [[x, mat]]);
/** Ce que les bateaux cachent des façades : une fenêtre s'allume par-dessus tout son plan, celles-là restent éteintes. */
const DEVANT = VOILIERS.flatMap((v) => {
  const poupe = v.x - v.l * 0.46;
  return [
    ...mature(v).flatMap(([mx, h]) => [[mx - 1.6, -h, mx + 1.6, 0], [mx - v.l * 0.24 - 2, -h * 0.36 - 2, mx, -h * 0.32 + 2], [mx - v.l * 0.13, -h * 0.74 - 1, mx + v.l * 0.13, -h * 0.74 + 1]] as const),
    [poupe - 11, PONT - 19, poupe + 3, PONT - 10] as const,
  ];
});

/** Fenêtre de façade, laissée éteinte derrière une voile ou un mât. */
function carreau(c: Crayon, x: number, y: number, l: number, h: number, chance: number) {
  if (DEVANT.some(([g, haut, d, bas]) => x < d && x + l > g && y < bas && y + h > haut)) c.rect(x, y, l, h, c.tons.ombre);
  else c.fenetre(x, y, l, h, false, chance);
}

/** Une maison de Nyhavn : façade peinte, petits carreaux, café au rez-de-chaussée. */
function maison(c: Crayon, x: number, { l, h, mur, pignon }: Maison) {
  const y = QUAI - h;
  const m = x + l / 2;
  const tuile = '#4A2A44';
  const nuit = '#0B102688';
  if (pignon === 'brise') {
    c.forme([[x, y], [x + 3, y - 20], [x + l - 3, y - 20], [x + l, y]], tuile);
    c.rect(x + l * 0.72, y - 29, 6, 12, '#2B1B38');
    for (const f of [0.27, 0.62]) {
      c.rect(x + l * f - 4, y - 14, 9, 14, mur);
      c.forme([[x + l * f - 5.4, y - 14], [x + l * f + 0.5, y - 19], [x + l * f + 6.4, y - 14]], CREME);
      carreau(c, x + l * f - 2, y - 12, 5, 9, 0.85);
    }
  } else {
    const trace =
      pignon === 'pointe'
        ? `M${x} ${y}L${m} ${y - 28}L${x + l} ${y}Z`
        : pignon === 'redents'
          ? `M${x} ${y}V${y - 6}H${x + l * 0.14}V${y - 13}H${x + l * 0.27}V${y - 20}H${x + l * 0.39}V${y - 28}H${x + l * 0.61}V${y - 20}H${x + l * 0.73}V${y - 13}H${x + l * 0.86}V${y - 6}H${x + l}V${y}Z`
          : `M${x} ${y}C${x + l * 0.02} ${y - 9} ${x + l * 0.24} ${y - 7} ${x + l * 0.27} ${y - 18}C${x + l * 0.29} ${y - 27} ${m - 3} ${y - 29} ${m} ${y - 29}C${m + 3} ${y - 29} ${x + l * 0.71} ${y - 27} ${x + l * 0.73} ${y - 18}C${x + l * 0.76} ${y - 7} ${x + l * 0.98} ${y - 9} ${x + l} ${y}Z`;
    c.svg(trace, mur);
    c.trait(trace.replace('Z', ''), `${CREME}AA`, 1.6);
    carreau(c, m - 3, y - 15, 6, 10, 0.9);
  }
  c.rect(x, y, l, h, mur);
  c.rect(x + l * 0.84, y, l * 0.16, h, nuit);
  c.rect(x, y - 0.8, l, 1.8, `${CREME}AA`);
  const colonnes = Math.round(l / 11);
  const pas = (l - 4) / colonnes;
  const etages = 3;
  for (let j = 0; j < etages; j += 1) {
    const fy = y + 6 + (j * (h - 24)) / etages;
    for (let i = 0; i < colonnes; i += 1) {
      const fx = x + 2 + pas * (i + 0.5) - 3;
      c.rect(fx - 1.1, fy - 1.1, 8.2, 13.2, `${CREME}BB`);
      carreau(c, fx, fy, 6, 11, 0.68);
    }
  }
  // Le café : store, porte et devanture.
  c.rect(x + 1, QUAI - 17, l - 2, 17, '#1B1738');
  for (const f of [0.1, 0.25, 0.4]) carreau(c, x + l * f, QUAI - 11, l * 0.13, 8, 1);
  carreau(c, x + l * 0.68, QUAI - 11, l * 0.17, 11, 1);
  c.forme([[x + 2, QUAI - 17], [x + l - 2, QUAI - 17], [x + l - 0.5, QUAI - 12], [x + 0.5, QUAI - 12]], l % 4 ? '#C4513B' : CREME);
}

/** Vieux voilier de bois à quai, voiles ferlées. */
function amarrer(c: Crayon, voilier: Voilier) {
  const { x, l, coque } = voilier;
  const bois = '#D9A56A';
  const cordage = '#C9BFD8AA';
  const mats = mature(voilier);
  const proue = x + l * 0.5;
  const poupe = x - l * 0.46;
  c.trait(`M${proue - 4} ${PONT - 3}L${proue + l * 0.2} ${PONT - 11}`, bois, 2);
  for (const [mx, h] of mats) {
    c.trait(`M${mx} ${PONT}V${-h}`, bois, 2.5);
    c.trait(`M${mx - l * 0.13} ${-h * 0.74}H${mx + l * 0.13}`, bois, 1.6);
    c.trait(`M${mx} ${-h * 0.32}L${mx - l * 0.24} ${-h * 0.36}`, CREME, 3.8);
    c.trait(`M${mx} ${-h + 2}L${mx - l * 0.24} ${PONT}M${mx} ${-h + 2}L${mx + l * 0.2} ${PONT}M${mx - l * 0.13} ${-h * 0.74}L${mx} ${-h + 2}L${mx + l * 0.13} ${-h * 0.74}`, cordage, 0.8);
  }
  for (const [mx, h] of mats.slice(-1)) c.trait(`M${mx} ${-h + 2}L${proue + l * 0.2} ${PONT - 11}`, cordage, 0.9);
  for (const [mx, h] of mats.slice(0, 1)) c.trait(`M${mx} ${-h + 2}L${poupe} ${PONT - 2}`, cordage, 0.9);
  // Drapeau danois à la poupe.
  c.trait(`M${poupe + 2} ${PONT}V${PONT - 19}`, bois, 1.3);
  c.rect(poupe - 11, PONT - 19, 13, 9, '#C9363C');
  c.rect(poupe - 11, PONT - 15.5, 13, 1.9, CREME);
  c.rect(poupe - 4, PONT - 19, 1.9, 9, CREME);
  c.rect(x - l * 0.34, PONT - 6, l * 0.26, 8, '#6E4634');
  c.fenetre(x - l * 0.3, PONT - 4.6, l * 0.07, 3.6, false, 1);
  c.fenetre(x - l * 0.19, PONT - 4.6, l * 0.07, 3.6, false, 1);
  c.svg(`M${poupe - 2} ${PONT - 3}Q${x} ${PONT + 4} ${proue + 3} ${PONT - 6}C${proue} ${PONT + 4} ${proue - 7} 0 ${proue - 13} 0H${poupe + 7}C${poupe + 1} 0 ${poupe - 2} -6 ${poupe - 2} ${PONT - 3}Z`, coque);
  c.trait(`M${poupe - 1} ${PONT - 1}Q${x} ${PONT + 6} ${proue + 1.5} ${PONT - 3.6}`, CREME, 1.5);
}

export function premier(c: Crayon) {
  let x = -350;
  for (const m of MAISONS) {
    maison(c, x, m);
    x += m.l;
  }
  // Le quai de pierre et l'eau du canal.
  c.rect(-350, QUAI, 700, 9, '#3A3768');
  c.filet(-350, QUAI, 700, 1.6);
  c.rect(-350, -7, 700, 7, '#1A2452');
  for (const lx of [-300, -210, -92, -6, 78, 168, 236, 326]) c.reverbere(lx, QUAI, 26);
  for (const v of VOILIERS) amarrer(c, v);
}
