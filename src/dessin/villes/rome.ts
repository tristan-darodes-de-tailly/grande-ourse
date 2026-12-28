import type { Crayon } from './crayon';

const TRAVERTIN = '#5B4A80';
const TRAVERTIN_CLAIR = '#8C78B4';
const PLOMB = '#6B7BB8';

export function lointain(c: Crayon) {
  const { ombre, corps, clair, toit, cuivre } = c.tons;
  // Le Janicule et le Pincio, plantés de pins.
  c.svg('M-350 0V-70C-300 -92 -250 -98 -200 -84C-140 -66 -80 -52 0 -56C80 -60 150 -88 220 -94C280 -98 320 -84 350 -76V0Z', ombre);
  for (const [x, y, r] of [[-338, -76, 13], [-184, -78, 13], [148, -84, 12], [172, -86, 14], [318, -84, 14], [340, -78, 12]] as const) {
    c.rect(x - 0.8, y - r, 1.6, r + 4, corps);
    c.svg(`M${x - r} ${y - r}Q${x - r} ${y - r * 1.8} ${x} ${y - r * 1.8}T${x + r} ${y - r}Q${x} ${y - r * 0.7} ${x - r} ${y - r}Z`, corps);
  }
  c.toitsLointains(0, 28, 54);
  // Dômes et campaniles des églises.
  for (const [x, h, r] of [[-196, 74, 13], [-8, 92, 15], [30, 76, 11], [308, 76, 13]] as const) {
    c.bloc(x - r * 0.85, 0, r * 1.7, h);
    c.fenetres(x - r * 0.8, -h + 14, r * 1.6, 12, 3, 1, { cintree: true, l: 2.4, h: 8, chance: 0.8 });
    c.coupole(x, -h, r, r * 1.35, cuivre);
    c.lanternon(x, -h - r * 1.3, 4, 15);
  }
  // Monument à Victor-Emmanuel : longue colonnade entre deux quadriges.
  const x = -262;
  c.bloc(x - 58, 0, 116, 104, 0);
  c.rect(x - 52, -132, 104, 30, ombre);
  c.colonnes(x - 52, -104, 104, 26, 14, 3.4, clair);
  c.rect(x - 56, -138, 112, 8, toit);
  for (const f of [-1, 1]) {
    c.bloc(x + f * 50 - 9, -100, 18, 42, 0.3);
    c.forme([[x + f * 50 - 11, -142], [x + f * 50, -150], [x + f * 50 + 11, -142]], clair);
    c.statue(x + f * 50, -147, 17, clair, f < 0 ? -1 : 1);
  }
}

/** Saint-Pierre : façade à colonnes géantes, tambour, et la grande coupole à côtes. */
function saintPierre(c: Crayon, x: number) {
  const { corps, clair, ombre, toit } = c.tons;
  // Petites coupoles de part et d'autre.
  for (const f of [-1, 1]) {
    c.bloc(x + f * 48 - 11, -56, 22, 24, 0.3);
    c.fenetres(x + f * 48 - 10, -61, 20, 16, 3, 1, { cintree: true, l: 3.6, h: 12, chance: 1 });
    c.filet(x + f * 48 - 13, -81, 26, 1.8);
    c.coupole(x + f * 48, -80, 12, 16, PLOMB);
    c.lanternon(x + f * 48, -95, 4.6, 15);
  }
  // Tambour à colonnes jumelées, puis la coupole.
  c.bloc(x - 42, -58, 84, 28, 0.3);
  c.bloc(x - 38, -84, 76, 48, 0.3);
  c.halo(x, -102, 48);
  c.fenetres(x - 37, -90, 74, 34, 6, 1, { cintree: true, l: 6.6, h: 24, chance: 1 });
  for (let i = 0; i < 7; i += 1) {
    const px = x - 37 + i * 12.33;
    c.rect(px - 2.5, -126, 1.9, 38, clair);
    c.rect(px + 0.6, -126, 1.9, 38, clair);
  }
  c.rect(x - 43, -131, 86, 5, clair);
  c.rect(x - 40, -139, 80, 8, corps);
  c.coupole(x, -138, 41, 74, PLOMB);
  for (const f of [-0.78, -0.46, -0.12, 0.24, 0.55, 0.82]) c.trait(`M${x + 41 * f} -139C${x + 42 * f} -180 ${x + 20 * f} -206 ${x} -211`, `${clair}CC`, 1.5);
  for (const f of [-0.6, -0.27, 0.07, 0.4]) c.fenetre(x + 40 * f - 1.8, -162, 3.6, 6, true, 1);
  // Lanterne éclairée, boule et croix d'or.
  c.rect(x - 10, -215, 20, 4, clair);
  c.rect(x - 7.5, -234, 15, 19, corps);
  for (const d of [-5.4, -1.4, 2.6]) c.fenetre(x + d, -231, 2.8, 15, true, 1);
  c.rect(x - 9, -236, 18, 2.4, clair);
  c.forme([[x - 6.5, -236], [x, -256], [x + 6.5, -236]], PLOMB);
  c.rond(x, -258, 3, '#F6C65B');
  c.trait(`M${x} -260V-274M${x - 3.6} -269H${x + 3.6}`, '#F6C65B', 1.6);
  // Façade.
  c.bloc(x - 66, 0, 132, 62, 0.14);
  c.rect(x - 68, -50, 136, 3.4, clair);
  c.rect(x - 68, -64, 136, 2.6, clair);
  for (const f of [-1, 1]) c.fenetres(x + f * 41.3 - 20.7, -51, 41.4, 11, 3, 1, { l: 5, h: 6, chance: 0.9 });
  c.halo(x, -20, 46);
  c.fenetres(x - 62, -26, 124, 20, 9, 1, { cintree: true, l: 6, h: 13, chance: 0.9 });
  c.fenetres(x - 62, -1, 124, 24, 9, 1, { l: 7, h: 20, chance: 1 });
  for (let i = 0; i < 10; i += 1) c.rect(x - 64 + i * 13.8, -47, 3.8, 47, i > 7 ? toit : clair);
  c.forme([[x - 27, -47], [x, -62], [x + 27, -47]], corps);
  c.trait(`M${x - 27} -47L${x} -62L${x + 27} -47Z`, clair, 1.4);
  for (let i = 0; i < 11; i += 1) c.statue(x - 60 + i * 12, -64, 10, clair, i % 2 ? 1 : -1);
  c.rect(x - 72, -4, 144, 4, ombre);
}

/** Le Colisée : quatre étages côté intact, l'anneau rompu de l'autre. */
function colisee(c: Crayon, cx: number) {
  const { ombre, corps } = c.tons;
  const R = 100;
  const rad = (d: number) => (d * Math.PI) / 180;
  const px = (d: number) => cx + R * Math.sin(rad(d));
  // Vu d'en bas, un étage s'abaisse en fuyant vers les bords.
  const py = (d: number, h: number) => -h * (1 - 0.13 * (1 - Math.cos(rad(d))));
  const bande = (de: number, a: number, bas: number, haut: number, couleur: string) => {
    const points: [number, number][] = [];
    for (let d = de; d <= a; d += 5) points.push([px(d), py(d, haut)]);
    for (let d = a; d >= de; d -= 5) points.push([px(d), py(d, bas)]);
    c.forme(points, couleur);
  };
  // Le mur du fond, au-delà de la brèche.
  bande(0, 80, 0, 96, ombre);
  for (let d = 49; d < 72; d += 7) c.fenetre(px(d) - 2.2, py(d, 90), 4.4 * Math.cos(rad(d)) + 1, 10, true, 1);
  c.halo(cx + 46, -58, 40);
  // L'anneau intérieur, deux étages, puis le grand mur et sa cassure en escalier.
  bande(-90, 90, 0, 67, TRAVERTIN);
  bande(-90, 20, 65, 128, TRAVERTIN);
  c.forme([[px(20) - 1, py(20, 128)], [px(23), py(23, 126)], [px(24), py(24, 113)], [px(29), py(29, 111)], [px(30), py(30, 97)], [px(36), py(36, 94)], [px(37), py(37, 81)], [px(44), py(44, 78)], [px(46), py(46, 64)], [px(20) - 1, -62]], TRAVERTIN);
  // Faces fuyantes.
  bande(-90, -65, 0, 128, corps);
  bande(55, 90, 0, 67, corps);
  // Trois étages d'arcades entre leurs demi-colonnes, puis l'attique.
  const etages = [[5, 30], [36, 61], [68, 92]] as const;
  etages.forEach(([bas, haut], etage) => {
    for (let d = -80; d <= 80; d += 10) {
      if (etage === 2 && d > 25) break;
      const l = 11.6 * Math.cos(rad(d));
      if (l < 2.2) continue;
      const y = py(d, haut - 1.5);
      c.fenetre(px(d) - l / 2, y, l, py(d, bas) - y, true, 0.96);
    }
    for (let d = -85; d <= 85; d += 10) {
      if (etage === 2 && d > 25) break;
      c.rect(px(d) - 0.9, py(d, haut + 2), 1.8, py(d, bas - 3) - py(d, haut + 2), TRAVERTIN_CLAIR);
    }
  });
  for (let d = -70; d <= 20; d += 10) c.fenetre(px(d) - 2.2 * Math.cos(rad(d)), py(d, 115), 4.4 * Math.cos(rad(d)), 7, false, 0.9);
  // Corniches.
  const corniche = (a: number, h: number, e: number) => {
    let trace = '';
    for (let d = -88; d <= a; d += 4) trace += `${trace ? 'L' : 'M'}${px(d)} ${py(d, h)}`;
    c.trait(trace, TRAVERTIN_CLAIR, e);
  };
  corniche(88, 33.5, 2);
  corniche(88, 65.5, 2.2);
  corniche(28, 97, 2);
  corniche(22, 128, 2.6);
}

/** Château Saint-Ange : un tambour crénelé, sa terrasse et l'ange de bronze. */
function saintAnge(c: Crayon, x: number) {
  const { corps, clair, toit } = c.tons;
  c.bloc(x - 62, 0, 124, 34, 0.2);
  for (let i = 0; i < 13; i += 1) c.rect(x - 62 + i * 9.8, -39, 6, 6, corps);
  c.fenetres(x - 56, -8, 112, 18, 8, 1, { l: 3, h: 7, chance: 0.6 });
  c.bloc(x - 46, -30, 92, 62, 0.3);
  c.halo(x - 8, -50, 40);
  c.fenetres(x - 40, -70, 80, 14, 7, 1, { cintree: true, l: 4.6, h: 10, chance: 1 });
  c.rect(x - 49, -96, 98, 5, clair);
  for (let i = 0; i < 11; i += 1) c.rect(x - 49 + i * 9.3, -102, 5.4, 7, toit);
  c.bloc(x - 22, -94, 44, 32, 0.3);
  c.fenetres(x - 20, -100, 40, 20, 4, 1, { cintree: true, l: 5, h: 13, chance: 1 });
  c.filet(x - 24, -128, 48, 2.4);
  c.bloc(x - 10, -128, 20, 12, 0.3);
  // L'ange, ailes ouvertes, rengaine son épée.
  c.svg(`M${x - 1} -154C${x - 8} -164 ${x - 14} -164 ${x - 15} -160C${x - 14} -152 ${x - 8} -147 ${x - 1} -146ZM${x + 1} -154C${x + 8} -164 ${x + 14} -164 ${x + 15} -160C${x + 14} -152 ${x + 8} -147 ${x + 1} -146Z`, '#C99B4E');
  c.statue(x, -139, 22, '#F6C65B');
}

export function milieu(c: Crayon) {
  for (const [x, l, h, toit] of [[-350, 46, 60, 'plat'], [-304, 38, 72, 'pente'], [-266, 34, 54, 'plat'], [-232, 30, 64, 'plat'], [-202, 34, 57, 'pente'], [310, 40, 58, 'plat']] as const) c.immeuble(x, 0, l, h, toit);
  saintAnge(c, 244);
  saintPierre(c, -100);
  colisee(c, 74);
}

/** Pin parasol : un tronc nu qui fourche sous une ombrelle plate. */
function pin(c: Crayon, x: number, h: number, r: number) {
  const { ombre, toit } = c.tons;
  const y = -h;
  c.trait(`M${x} -3C${x + 2} ${y * 0.4} ${x - 3} ${y * 0.55} ${x} ${y * 0.72}`, ombre, 4.6);
  c.trait(`M${x} ${y * 0.68}L${x - r * 0.5} ${y + r * 0.2}M${x} ${y * 0.7}L${x + r * 0.48} ${y + r * 0.2}M${x} ${y * 0.7}L${x + r * 0.06} ${y}`, ombre, 2.6);
  c.svg(`M${x - r} ${y + r * 0.2}C${x - r * 1.12} ${y - r * 0.12} ${x - r * 0.8} ${y - r * 0.3} ${x - r * 0.62} ${y - r * 0.26}C${x - r * 0.45} ${y - r * 0.56} ${x - r * 0.1} ${y - r * 0.58} ${x + r * 0.08} ${y - r * 0.46}C${x + r * 0.4} ${y - r * 0.6} ${x + r * 0.64} ${y - r * 0.4} ${x + r * 0.7} ${y - r * 0.22}C${x + r} ${y - r * 0.24} ${x + r * 1.1} ${y + r * 0.04} ${x + r * 0.96} ${y + r * 0.2}C${x + r * 0.5} ${y + r * 0.34} ${x - r * 0.5} ${y + r * 0.34} ${x - r} ${y + r * 0.2}Z`, '#14283F');
  c.svg(`M${x - r * 0.84} ${y}C${x - r * 0.7} ${y - r * 0.24} ${x - r * 0.5} ${y - r * 0.2} ${x - r * 0.42} ${y - r * 0.18}C${x - r * 0.3} ${y - r * 0.44} ${x + r * 0.1} ${y - r * 0.44} ${x + r * 0.3} ${y - r * 0.24}C${x} ${y - r * 0.1} ${x - r * 0.4} ${y + r * 0.02} ${x - r * 0.84} ${y}Z`, toit);
}

/** Trois colonnes du forum et leur morceau d'entablement. */
function ruines(c: Crayon, x: number) {
  const { corps, clair, toit } = c.tons;
  c.rect(x - 8, -12, 58, 12, corps);
  c.filet(x - 8, -12, 58, 1.6);
  for (const d of [0, 16, 32]) {
    c.rect(x + d, -78, 7, 66, toit);
    c.rect(x + d + 1, -78, 1.8, 66, clair);
    c.rect(x + d - 1.6, -82, 10.2, 4, clair);
  }
  c.forme([[x - 4, -82], [x - 4, -93], [x + 30, -93], [x + 34, -89], [x + 43, -89], [x + 43, -82]], corps);
  c.filet(x - 4, -94, 34, 1.8);
}

export function premier(c: Crayon) {
  const { corps, ombre } = c.tons;
  c.rue(-350, -306, 0, 52, 78, ['pente', 'plat']);
  c.rue(318, 350, 0, 52, 78, ['pente', 'plat']);
  ruines(c, -292);
  pin(c, -214, 112, 36);
  pin(c, -176, 84, 30);
  pin(c, 186, 104, 33);
  pin(c, 304, 88, 30);
  // Cyprès.
  for (const [x, h] of [[-152, 40], [-143, 30], [-24, 34], [-16, 26]] as const) c.svg(`M${x - 4} -4C${x - 7} ${-h * 0.5} ${x - 2} ${-h * 0.85} ${x} ${-h}C${x + 2} ${-h * 0.85} ${x + 7} ${-h * 0.5} ${x + 4} -4Z`, ombre);
  c.rect(-350, -7, 700, 9, corps);
  c.filet(-350, -7, 700, 1.4);
  for (const x of [-238, -132, -68, -4, 74, 152, 244, 330]) c.reverbere(x, -4, 26);
}
