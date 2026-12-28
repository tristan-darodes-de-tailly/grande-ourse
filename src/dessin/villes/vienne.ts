import type { Crayon } from './crayon';

/** Grande roue du Prater : le châssis est fixe, la roue tourne dans la scène. */
export const ROUE = { x: 178, y: -90, r: 69 };

export function lointain(c: Crayon) {
  // Collines du Kahlenberg et leur petite église.
  c.svg('M-350 0V-62C-290 -96 -240 -104 -190 -92C-130 -78 -90 -52 -30 -58C40 -66 90 -92 160 -84C230 -76 290 -60 350 -74V0Z', c.tons.ombre);
  c.bloc(-216, -96, 13, 12);
  c.pignon(-217, -108, 15, 7);
  c.rect(-206, -122, 5, 24, c.tons.corps);
  c.coupole(-203.5, -122, 3.6, 8);
  c.toitsLointains(0, 30, 58);
  // Tour du Danube.
  c.forme([[80, 0], [84, -176], [87, -176], [91, 0]], c.tons.corps);
  c.svg('M72 -178H99L94 -190H77Z', c.tons.toit);
  c.rect(75, -184, 21, 2, c.tons.clair);
  c.trait('M85.5 -190V-222', c.tons.clair, 1.4);
  c.lampe(85.5, -224, 9, '#E4572E');
  for (const [x, h] of [[-120, 96], [-300, 88], [262, 98]] as const) {
    c.rect(x - 5, -h, 10, h, c.tons.corps);
    c.coupole(x, -h, 7, 12, c.tons.cuivre, 1.25);
    c.trait(`M${x} ${-h - 12}V${-h - 22}`, c.tons.clair, 1);
  }
}

/** Cathédrale Saint-Étienne : flèche dentelée au sud, toit immense à chevrons. */
function saintEtienne(c: Crayon, x: number) {
  const { corps, ombre, clair } = c.tons;
  // Nef et toit.
  c.bloc(x + 14, 0, 128, 62, 0);
  c.forme([[x + 8, -60], [x + 24, -150], [x + 134, -150], [x + 148, -60]], '#4A4488');
  const toile = c.toile;
  toile.save();
  // Les tuiles vernissées dessinent des chevrons.
  for (let rangee = 0; rangee < 4; rangee += 1) {
    const y = -72 - rangee * 21;
    let trace = `M${x + 12 + rangee * 3.6} ${y}`;
    for (let i = 0; i < 8; i += 1) trace += `l${7.6 - rangee * 0.45} -11l${7.6 - rangee * 0.45} 11`;
    c.trait(trace, rangee % 2 ? '#8A7FC8' : '#E0B45C', 2.4);
  }
  toile.restore();
  c.filet(x + 8, -61, 140, 2);
  for (let i = 0; i < 6; i += 1) {
    const fx = x + 24 + i * 20;
    c.pignon(fx - 5, -60, 18, 18, corps);
    c.fenetre(fx, -50, 8, 38, true, 0.95);
    c.rect(fx + 12.5, -62, 3, 62, ombre);
    c.forme([[fx + 11.5, -62], [fx + 14, -74], [fx + 16.5, -62]], clair);
  }
  // Tour sud : trois étages qui s'effilent, hérissés de pinacles.
  const etages = [[-24, -96, 19], [-96, -162, 15], [-162, -206, 10.5]] as const;
  c.bloc(x - 22, 0, 44, 30, 0.4);
  for (const [bas, haut, l] of etages) {
    c.bloc(x - l, bas, l * 2, bas - haut, 0.4);
    for (const cote of [-1, 1]) {
      c.forme([[x + cote * l - 3, haut + 6], [x + cote * l, haut - 20], [x + cote * l + 3, haut + 6]], cote < 0 ? clair : corps);
    }
    c.forme([[x - l * 0.62, haut + 4], [x, haut - 22], [x + l * 0.62, haut + 4]], corps);
    c.fenetre(x - l * 0.55, haut + 14, l * 0.42, (bas - haut) * 0.6, true, 1);
    c.fenetre(x + l * 0.12, haut + 14, l * 0.42, (bas - haut) * 0.6, true, 1);
    c.filet(x - l, haut, l * 2);
  }
  c.forme([[x - 8.5, -204], [x, -300], [x + 8.5, -204]], c.tons.clair);
  c.forme([[x, -300], [x + 8.5, -204], [x + 1, -204]], ombre);
  for (let i = 0; i < 6; i += 1) {
    const l = 8 - i * 1.25;
    c.trait(`M${x - l - 1.6} ${-212 - i * 13}l1.6 -4M${x + l + 1.6} ${-212 - i * 13}l-1.6 -4`, clair, 1.3);
  }
  c.trait(`M${x} -298V-316M${x - 3} -309H${x + 3}`, '#F6C65B', 1.6);
}

export function milieu(c: Crayon) {
  c.rue(-350, -70, 0, 56, 92);
  c.rue(118, 350, 0, 36, 58);
  saintEtienne(c, -30);
  // Pieds de la grande roue.
  const { x, y, r } = ROUE;
  c.trait(`M${x} ${y}L${x - 44} 0M${x} ${y}L${x + 44} 0M${x} ${y}L${x - 30} 0M${x} ${y}L${x + 30} 0`, c.tons.clair, 3);
  c.bloc(x - 54, 0, 108, 16, 0);
  c.fenetres(x - 50, -2, 100, 12, 12, 1, { chance: 1 });
  c.rond(x, y, r * 0.09, c.tons.clair);
}

/** Église Saint-Charles : coupole verte, fronton, et deux colonnes sculptées. */
function saintCharles(c: Crayon, x: number) {
  const { corps, clair, toit } = c.tons;
  c.bloc(x - 82, 0, 164, 46, 0.2);
  for (const cote of [-1, 1]) {
    const px = x + cote * 68;
    c.bloc(px - 15, 0, 30, 62, 0.3);
    c.coupole(px, -62, 16, 18);
    c.fenetre(px - 5, -44, 10, 24, true, 1);
  }
  // Tambour et coupole.
  c.bloc(x - 33, -44, 66, 46, 0.3);
  c.fenetres(x - 30, -52, 60, 30, 5, 1, { cintree: true, l: 7, h: 21, chance: 1 });
  c.filet(x - 36, -91, 72, 2.4);
  c.coupole(x, -90, 35, 52);
  c.lanternon(x, -140, 10, 34);
  // Portique.
  c.rect(x - 28, -46, 56, 46, toit);
  c.colonnes(x - 27, 0, 54, 42, 6, 4.4);
  c.forme([[x - 33, -44], [x, -62], [x + 33, -44]], corps);
  c.trait(`M${x - 33} -44L${x} -62L${x + 33} -44Z`, clair, 1.6);
  c.halo(x, -18, 30);
  // Colonnes à reliefs en spirale.
  for (const cote of [-1, 1]) {
    const px = x + cote * 43;
    c.rect(px - 6.5, -104, 13, 104, corps);
    c.rect(px + 2, -104, 4.5, 104, c.tons.ombre);
    for (let i = 0; i < 8; i += 1) c.trait(`M${px - 6} ${-10 - i * 12}L${px + 6} ${-16 - i * 12}`, clair, 1.5);
    c.rect(px - 9, -109, 18, 5, clair);
    c.bloc(px - 4.5, -109, 9, 9);
    c.coupole(px, -118, 5.5, 8);
  }
}

export function premier(c: Crayon) {
  c.rue(-350, -222, 0, 62, 88, ['brise']);
  saintCharles(c, -132);
  for (const x of [-30, -12, 118, 140, 246]) c.arbre(x, 0, 15);
  c.rue(156, 236, 0, 40, 54, ['brise']);
  c.rue(258, 350, 0, 62, 90, ['brise']);
  // Parapet du canal.
  c.rect(-350, -7, 700, 9, c.tons.corps);
  c.filet(-350, -7, 700, 1.4);
  for (const x of [-226, -46, 4, 56, 108, 246, 322]) c.reverbere(x, -4, 30);
}
