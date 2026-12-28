import type { Crayon } from './crayon';

const OR = '#F6C65B';
const VERT = '#6E93A0';
const TUILE = '#6B3F62';

/** Hauteur de la colline du château sous la cathédrale. */
const COLLINE = -96;

/** Saint-Guy : deux flèches à l'ouest, la grande tour au bulbe vert, le chœur et ses arcs-boutants. */
function saintGuy(c: Crayon, x: number) {
  const { corps, ombre, clair, toit } = c.tons;
  const y = COLLINE - 20;
  // Nef et chœur.
  c.bloc(x - 60, y, 140, 56, 0);
  c.forme([[x - 62, y - 55], [x - 54, y - 84], [x + 70, y - 84], [x + 82, y - 55]], '#51618A');
  c.trait(`M${x - 54} ${y - 84}H${x + 70}`, clair, 1.6);
  for (let i = 0; i < 6; i += 1) {
    const px = x + 21 + i * 11.4;
    c.rect(px - 1.5, y - 64, 3, 64, ombre);
    c.fleche(px, y - 62, 5, 17, clair);
    if (i < 5) c.fenetre(px + 3, y - 50, 5.4, 34, true, 1);
  }
  c.trait(`M${x + 78} ${y - 42}Q${x + 90} ${y - 36} ${x + 92} ${y}`, corps, 4);
  c.fleche(x + 44, y - 83, 7, 34, toit);
  // Flèches de la façade ouest.
  for (const d of [-68, -46]) {
    c.bloc(x + d - 8.5, y, 17, 88, 0.36);
    c.fenetre(x + d - 5, y - 80, 4, 24, true, 1);
    c.fenetre(x + d + 1, y - 80, 4, 24, true, 1);
    c.fenetre(x + d - 3.4, y - 46, 6.8, 24, true, 1);
    for (const f of [-1, 1]) c.fleche(x + d + f * 8, y - 86, 5, 17, clair);
    c.fleche(x + d, y - 87, 15, 62, clair);
    for (let i = 0; i < 4; i += 1) c.trait(`M${x + d - 6.6 + i * 1.5} ${y - 97 - i * 12}l-2 -3M${x + d + 6.6 - i * 1.5} ${y - 97 - i * 12}l2 -3`, clair, 1.1);
  }
  // Grande tour sud.
  c.bloc(x - 17, y, 34, 112, 0.34);
  c.halo(x, y - 84, 34);
  c.fenetre(x - 11, y - 104, 9, 36, true, 1);
  c.fenetre(x + 2, y - 104, 9, 36, true, 1);
  c.rond(x, y - 52, 8, ombre);
  c.rond(x, y - 52, 6.6, '#FFE3A0');
  c.fenetre(x - 5, y - 36, 10, 26, true, 1);
  c.rect(x - 20, y - 115, 40, 4, clair);
  for (const f of [-1, 1]) {
    c.rect(x + f * 17 - 2.4, y - 124, 4.8, 10, corps);
    c.coupole(x + f * 17, y - 124, 3.4, 8, VERT);
  }
  c.coupole(x, y - 115, 15.5, 25, VERT, 1.2);
  c.rect(x - 7, y - 151, 14, 13, corps);
  c.fenetre(x - 4.6, y - 149, 3.6, 10, true, 1);
  c.fenetre(x + 1, y - 149, 3.6, 10, true, 1);
  c.coupole(x, y - 150, 9, 15, VERT, 1.25);
  c.rect(x - 2.6, y - 171, 5.2, 8, corps);
  c.fleche(x, y - 170, 7, 22, VERT);
  c.trait(`M${x} ${y - 191}v-11M${x - 2.8} ${y - 198}h5.6`, OR, 1.5);
}

export function lointain(c: Crayon) {
  const { corps, ombre, clair, toit } = c.tons;
  // La colline de Petřín et sa tour de guet, puis celle du château.
  c.svg('M-350 0V-118C-316 -132 -290 -130 -262 -112C-236 -94 -214 -92 -186 -98H70C110 -92 140 -62 190 -50C250 -38 300 -40 350 -46V0Z', ombre);
  c.trait('M-315 -124L-306 -204M-293 -124L-302 -204M-312 -146H-296M-310 -166H-298M-314 -128L-298 -146M-294 -128L-310 -146M-311 -146L-299 -166M-297 -146L-309 -166', corps, 2);
  c.rect(-310, -208, 12, 7, toit);
  c.fleche(-304, -208, 9, 12, toit);
  c.lampe(-304, -222, 8, '#E4572E');
  saintGuy(c, -42);
  // Le palais : une très longue façade, éclairée d'en bas.
  for (const x of [-150, -86, 10, 58]) c.halo(x, COLLINE - 12, 38);
  c.rect(-186, COLLINE - 30, 256, 34, corps);
  c.forme([[-190, COLLINE - 29], [-182, COLLINE - 40], [66, COLLINE - 40], [74, COLLINE - 29]], toit);
  for (const x of [-164, -110, -24, 34]) c.pignon(x, COLLINE - 30, 20, 14, toit);
  c.filet(-188, COLLINE - 30, 260, 1.6);
  c.fenetres(-184, COLLINE - 2, 252, 25, 30, 2, { l: 3.4, h: 6, chance: 0.72 });
  // Tours de Saint-Georges et tour Noire.
  for (const x of [54, 66]) {
    c.rect(x - 3.6, COLLINE - 66, 7.2, 38, clair);
    c.fleche(x, COLLINE - 66, 9, 17, toit);
  }
  // Vignes et jardins sous les murs.
  for (let i = 0; i < 15; i += 1) c.rond(-178 + i * 17, COLLINE + 12 + (i % 3) * 5, 9 + (i % 4), '#463B70');
  c.toitsLointains(0, 24, 46);
}

/** Notre-Dame de Týn : deux tours noires, chacune hérissée de huit clochetons. */
function tyn(c: Crayon, x: number) {
  const { corps, clair, ombre } = c.tons;
  const ardoise = '#4B4690';
  // Pignon entre les tours, et sa Vierge dorée.
  c.bloc(x - 24, 0, 48, 128, 0);
  c.forme([[x - 24, -127], [x, -178], [x + 24, -127]], corps);
  c.trait(`M${x - 22} -130L${x} -178L${x + 22} -130`, clair, 1.8);
  c.fenetre(x - 9, -122, 18, 50, true, 1);
  c.trait(`M${x} -122V-72M${x - 9} -96H${x + 9}`, corps, 1.4);
  c.rond(x, -146, 7.4, ombre);
  c.statue(x, -139, 14, OR);
  for (const f of [-1, 1]) {
    const t = x + f * 36;
    const l = 15.5;
    c.bloc(t - l, 0, l * 2, 176, 0.34);
    for (const y of [-172, -134]) {
      c.fenetre(t - 9.4, y, 7.4, 26, true, 1);
      c.fenetre(t + 2, y, 7.4, 26, true, 1);
      c.filet(t - l, y + 31, l * 2, 1.6);
    }
    c.rect(t - l - 2, -179, l * 2 + 4, 4, clair);
    // Clochetons d'angle, flèche, puis la couronne de clochetons à mi-hauteur.
    for (const d of [-1, 1]) {
      c.rect(t + d * 14 - 3.4, -192, 6.8, 14, corps);
      c.fleche(t + d * 14, -191, 9.4, 30, ardoise);
      c.rond(t + d * 14, -222, 1.6, OR);
    }
    c.forme([[t - 14, -178], [t - 4.6, -252], [t + 4.6, -252], [t + 14, -178]], ardoise);
    c.forme([[t + 2, -178], [t + 1, -252], [t + 4.6, -252], [t + 14, -178]], ombre);
    c.fleche(t, -178, 9, 26, clair);
    for (const d of [-1, 1]) {
      c.forme([[t + d * 4, -226], [t + d * 9.6, -236], [t + d * 9.6, -246], [t + d * 4, -246]], corps);
      c.fleche(t + d * 9.4, -244, 7, 26, ardoise);
      c.rond(t + d * 9.4, -271, 1.5, OR);
    }
    c.fleche(t, -250, 10.4, 52, ardoise);
    c.trait(`M${t} -300V-312`, OR, 1.6);
    c.rond(t, -303, 2.6, OR);
  }
}

/** Saint-Nicolas de Malá Strana : une coupole verte et son clocher jumeau. */
function saintNicolas(c: Crayon, x: number) {
  const { clair } = c.tons;
  c.bloc(x - 40, 0, 80, 84, 0.25);
  c.filet(x - 42, -86, 84, 2.4);
  c.bloc(x - 25, -84, 50, 32, 0.3);
  c.fenetres(x - 24, -88, 48, 26, 5, 1, { cintree: true, l: 5.4, h: 18, chance: 1 });
  c.filet(x - 28, -118, 56, 2.4);
  c.coupole(x, -117, 27, 40);
  c.lanternon(x, -155, 9, 32);
  const t = x + 44;
  c.bloc(t - 9, 0, 18, 140, 0.34);
  c.fenetre(t - 4, -132, 8, 24, true, 1);
  c.rect(t - 11, -143, 22, 3, clair);
  c.coupole(t, -142, 10, 15, c.tons.cuivre, 1.2);
  c.lanternon(t, -156, 5, 22);
}

export function milieu(c: Crayon) {
  for (const [x, l, h, toit] of [[-350, 48, 62, 'pente'], [-208, 34, 58, 'brise'], [-174, 34, 66, 'pente'], [-140, 34, 56, 'brise'], [-106, 40, 68, 'pente'], [-66, 36, 58, 'pente'], [-30, 40, 72, 'pente'], [10, 38, 60, 'brise'], [152, 36, 74, 'pente'], [188, 42, 62, 'brise'], [230, 38, 80, 'pente'], [268, 42, 66, 'pente'], [310, 40, 76, 'brise']] as const) c.immeuble(x, 0, l, h, toit);
  saintNicolas(c, -262);
  tyn(c, 100);
}

const TABLIER = -40;
/** Pile de la tour ; les autres suivent tous les 70. */
const PILE = -158;

/** Tour du pont : un toit de hache, quatre échauguettes et la porte gothique. */
function tourDuPont(c: Crayon, x: number, l: number, h: number) {
  const { corps, clair, ombre, toit } = c.tons;
  const r = l / 2;
  c.bloc(x - r, 0, l, h, 0.28);
  c.filet(x - r, -h * 0.61, l, 2);
  c.filet(x - r, -h * 0.86, l, 2);
  for (const d of [-0.52, 0.12]) c.fenetre(x + l * d * 0.7, -h * 0.82, l * 0.2, h * 0.1, true, 1);
  // Statues dans leurs niches, au-dessus du passage.
  for (const d of [-0.3, 0, 0.3]) c.statue(x + l * d, -h * 0.61, 12, clair);
  c.halo(x, TABLIER - 14, 28);
  c.svg(`M${x - r * 0.52} ${TABLIER}V${TABLIER - 18}Q${x - r * 0.5} ${TABLIER - 32} ${x} ${TABLIER - 40}Q${x + r * 0.5} ${TABLIER - 32} ${x + r * 0.52} ${TABLIER - 18}V${TABLIER}Z`, '#C98A4A');
  c.trait(`M${x - r * 0.52} ${TABLIER}V${TABLIER - 18}Q${x - r * 0.5} ${TABLIER - 32} ${x} ${TABLIER - 40}Q${x + r * 0.5} ${TABLIER - 32} ${x + r * 0.52} ${TABLIER - 18}V${TABLIER}`, clair, 2);
  // Chemin de ronde crénelé.
  c.rect(x - r - 3, -h - 5, l + 6, 7, corps);
  for (let i = 0; i < 6; i += 1) c.rect(x - r - 3 + i * ((l + 1) / 5), -h - 11, 5, 7, corps);
  c.filet(x - r - 3, -h - 5, l + 6, 1.6);
  c.forme([[x - r + 1, -h - 5], [x - r * 0.34, -h - 58], [x + r * 0.34, -h - 58], [x + r - 1, -h - 5]], TUILE);
  c.forme([[x + r * 0.3, -h - 5], [x + r * 0.14, -h - 58], [x + r * 0.34, -h - 58], [x + r - 1, -h - 5]], ombre);
  c.trait(`M${x - r * 0.34} -${h + 58}H${x + r * 0.34}`, clair, 1.8);
  for (const f of [-1, 1]) {
    c.trait(`M${x + f * r * 0.34} -${h + 58}v-11`, OR, 1.4);
    c.rond(x + f * r * 0.34, -h - 64, 2.2, OR);
    c.rect(x + f * r - 4.4, -h - 22, 8.8, 22, toit);
    c.fenetre(x + f * r - 1.4, -h - 18, 2.8, 7, true, 1);
    c.fleche(x + f * r, -h - 21, 13, 30, TUILE);
    c.rond(x + f * r, -h - 52, 1.7, OR);
  }
}

/** Le pont Charles : des arches basses, des avant-becs, et ses statues de saints. */
function pont(c: Crayon) {
  const { corps, clair, ombre, toit } = c.tons;
  const pas = 70;
  const droite = PILE + 8 * pas - 7;
  // L'eau de la Vltava et les lumières de l'autre rive.
  c.rect(-350, -13, 700, 13, '#1A2452');
  for (let x = -344; x < 350; x += 9 + c.tirer() * 16) c.trait(`M${x} ${-10 + c.tirer() * 8}h${3 + c.tirer() * 7}`, c.tirer() > 0.4 ? '#F6C65BAA' : '#8FA3D988', 1.2);
  let trace = `M-375 ${TABLIER}H${droite}V0`;
  for (let x = droite; x > -350; x -= pas) trace += `V-6C${x - 2} -30 ${x - pas + 16} -30 ${x - pas + 14} -6V0H${x - pas}`;
  c.svg(`${trace}H-375Z`, corps);
  for (let x = droite; x > -350; x -= pas) {
    c.trait(`M${x} -6C${x - 2} -30 ${x - pas + 16} -30 ${x - pas + 14} -6`, clair, 1.8);
    // Avant-bec de la pile.
    c.forme([[x - 1, 0], [x - 1, -20], [x + 7, -27], [x + 15, -20], [x + 15, 0]], toit);
    c.forme([[x + 7, 0], [x + 7, -27], [x + 15, -20], [x + 15, 0]], ombre);
  }
  // La pile qui porte la tour.
  c.bloc(PILE - 25, 0, 50, -TABLIER, 0.28);
  c.rect(-350, TABLIER - 4, 700, 5, toit);
  c.filet(-350, TABLIER - 5, 700, 1.8);
}

export function premier(c: Crayon) {
  const { clair } = c.tons;
  tourDuPont(c, PILE, 46, 140);
  pont(c);
  // Un groupe de statues au-dessus de chaque pile, un réverbère entre deux.
  for (const [x, h, sens] of [[-298, 28, 1], [-228, 32, -1], [-88, 31, 1], [-18, 27, -1], [52, 32, -1], [122, 28, 1], [192, 31, 1], [262, 27, -1], [332, 31, -1]] as const) {
    c.rect(x - 8, TABLIER - 13, 16, 9, clair);
    c.statue(x, TABLIER - 11, h, clair, sens);
    if (h > 30) c.trait(`M${x + sens * 8} ${TABLIER - 13}V${TABLIER - 13 - h}M${x + sens * 8 - 4} ${TABLIER - 5 - h}h8`, OR, 1.5);
    else for (const d of [-6, 6]) c.statue(x + d, TABLIER - 12, h * 0.62, clair, d > 0 ? 1 : -1);
  }
  for (const x of [-333, -263, -193, -123, -53, 17, 87, 157, 227, 297]) c.reverbere(x, TABLIER - 4, 24);
}
