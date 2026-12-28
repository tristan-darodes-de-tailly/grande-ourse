import type { Crayon } from './crayon';

/** Feu rouge au sommet de la tour de télévision : il clignote dans la scène. */
export const BALISE = { x: 66, y: -334 };
/** Viaduc du train urbain, à l'arrière-plan des monuments. */
export const VIADUC = -34;

function tourDeTelevision(c: Crayon, x: number) {
  const { corps, clair, ombre, toit } = c.tons;
  c.forme([[x - 9, 0], [x - 3.6, -212], [x + 3.6, -212], [x + 9, 0]], corps);
  c.forme([[x + 1, 0], [x + 0.6, -212], [x + 3.6, -212], [x + 9, 0]], ombre);
  c.rond(x, -226, 21, toit);
  c.svg(`M${x + 4} -246.6a21 21 0 0 1 0 41.2C${x + 14} -214 ${x + 14} -238 ${x + 4} -246.6Z`, ombre);
  c.rect(x - 20.6, -229, 41.2, 6, '#2B2550');
  for (let i = 0; i < 9; i += 1) c.fenetre(x - 18.5 + i * 4.2, -228, 3, 4, false, 1);
  // Facettes d'acier qui accrochent la lumière.
  c.trait(`M${x - 13} -238a18 18 0 0 1 9 -5M${x - 17} -219a18 18 0 0 0 8 9`, clair, 2.4);
  c.rect(x - 4, -258, 8, 13, corps);
  c.forme([[x - 3, -256], [x - 1.4, -300], [x + 1.4, -300], [x + 3, -256]], '#E9DCE4');
  c.rect(x - 2.6, -276, 5.2, 7, '#C4513B');
  c.rect(x - 2, -292, 4, 6, '#C4513B');
  c.trait(`M${x} -300V-332`, '#E9DCE4', 1.6);
}

export function lointain(c: Crayon) {
  c.toitsLointains(0, 34, 66);
  for (const [x, l, h] of [[-300, 24, 112], [-268, 20, 92], [-96, 22, 104], [-66, 26, 82], [168, 26, 118], [206, 22, 94], [290, 28, 108]] as const) {
    c.bloc(x, 0, l, h);
    c.fenetres(x + 2, -8, l - 4, h - 14, 4, Math.round(h / 11), { chance: 0.42, l: 2.6, h: 3.4 });
  }
  // Tour inclinée au sommet, place de Potsdam.
  c.forme([[-212, 0], [-212, -124], [-184, -142], [-184, 0]], c.tons.corps);
  c.fenetres(-209, -8, 22, 110, 4, 10, { chance: 0.45, l: 2.6, h: 3.4 });
  tourDeTelevision(c, BALISE.x);
}

/** Reichstag : façade à colonnes, tours d'angle et coupole de verre éclairée. */
function reichstag(c: Crayon, x: number) {
  const { corps, clair, toit } = c.tons;
  c.bloc(x - 88, 0, 176, 58, 0.16);
  for (const f of [-1, 1]) {
    c.bloc(x + f * 78 - 16, 0, 32, 84, 0.3);
    c.filet(x + f * 78 - 18, -86, 36, 3);
    c.fenetres(x + f * 78 - 12, -46, 24, 34, 2, 1, { cintree: true, l: 7, h: 24, chance: 1 });
    c.trait(`M${x + f * 78} -86V-112`, clair, 1.3);
    c.svg(`M${x + f * 78} -112q6 -3 12 0t10 0v8q-5 3 -10 0t-12 0Z`, f < 0 ? '#C4513B' : '#F6C65B');
  }
  c.fenetres(x - 60, -6, 38, 46, 4, 2, { cintree: true, l: 5.6, h: 15 });
  c.fenetres(x + 22, -6, 38, 46, 4, 2, { cintree: true, l: 5.6, h: 15 });
  c.filet(x - 88, -60, 176, 2.2);
  // Coupole de verre : nervures, rampe en spirale, lumière au cœur.
  c.halo(x, -84, 50);
  c.svg(`M${x - 31} -62C${x - 31} -104 ${x - 14} -116 ${x} -116C${x + 14} -116 ${x + 31} -104 ${x + 31} -62Z`, '#8B86C6AA');
  c.svg(`M${x - 8} -62C${x - 3} -88 ${x - 12} -104 ${x} -112C${x + 12} -104 ${x + 3} -88 ${x + 8} -62Z`, '#FFE6A8');
  for (const f of [-0.75, -0.42, 0.42, 0.75]) c.trait(`M${x + 31 * f} -62C${x + 33 * f} -98 ${x + 16 * f} -112 ${x} -116`, corps, 1.2);
  for (const [y, l] of [[-74, 31], [-88, 28.5], [-101, 21]] as const) c.trait(`M${x - l} ${y}Q${x} ${y + 7} ${x + l} ${y - 3}`, corps, 1.4);
  c.rect(x - 34, -64, 68, 4, clair);
  // Portique.
  c.rect(x - 24, -58, 48, 58, toit);
  c.halo(x, -20, 30);
  c.colonnes(x - 23, 0, 46, 46, 6, 4);
  c.forme([[x - 29, -48], [x, -68], [x + 29, -48]], corps);
  c.trait(`M${x - 29} -48L${x} -68L${x + 29} -48Z`, clair, 1.5);
}

/** Cathédrale de Berlin : une grande coupole de cuivre et ses quatre tours. */
function cathedrale(c: Crayon, x: number) {
  const { corps, clair, toit } = c.tons;
  c.bloc(x - 62, 0, 124, 62, 0.22);
  c.filet(x - 62, -63, 124, 2);
  c.fenetres(x - 40, -6, 80, 48, 5, 1, { cintree: true, l: 9, h: 34, chance: 1 });
  for (const f of [-1, 1]) {
    c.bloc(x + f * 52 - 13, 0, 26, 92, 0.3);
    c.fenetre(x + f * 52 - 5, -82, 10, 24, true, 1);
    c.filet(x + f * 52 - 15, -94, 30, 2.4);
    c.coupole(x + f * 52, -93, 14, 21);
    c.lanternon(x + f * 52, -113, 5, 18);
  }
  c.bloc(x - 33, -60, 66, 42, 0.3);
  c.fenetres(x - 31, -66, 62, 30, 6, 1, { cintree: true, l: 6, h: 20, chance: 1 });
  c.filet(x - 36, -103, 72, 2.6);
  c.coupole(x, -102, 36, 48);
  for (const f of [-0.6, 0.6]) c.trait(`M${x + 36 * f} -104C${x + 36 * f} -130 ${x + 14 * f} -146 ${x} -149`, toit, 1.2);
  c.lanternon(x, -148, 13, 44);
  c.svg(`M${x - 17} 0V-44A17 17 0 0 1 ${x + 17} -44V0Z`, corps);
  c.trait(`M${x - 17} 0V-44A17 17 0 0 1 ${x + 17} -44V0`, clair, 1.8);
  c.fenetre(x - 10, -44, 20, 40, true, 1);
}

export function milieu(c: Crayon) {
  c.rue(-350, -272, 0, 62, 92, ['plat', 'brise']);
  c.rue(238, 350, 0, 58, 86, ['plat', 'brise']);
  // Viaduc : des arches de brique d'un bout à l'autre.
  c.rect(-350, VIADUC, 700, 7, c.tons.clair);
  for (let x = -350; x < 350; x += 24) {
    c.rect(x, VIADUC + 6, 6, -VIADUC - 6, c.tons.corps);
    c.rect(x, VIADUC + 6, 24, 6, c.tons.corps);
  }
  reichstag(c, -138);
  cathedrale(c, 152);
}

/** Porte de Brandebourg : six colonnes de front et le quadrige. */
function porte(c: Crayon, x: number) {
  const { corps, clair, ombre, toit } = c.tons;
  c.halo(x, -36, 82);
  for (let i = 0; i < 6; i += 1) {
    const px = x - 62 + i * 23.2;
    c.rect(px, -70, 9, 70, corps);
    c.rect(px + 1, -70, 1.8, 70, clair);
    c.rect(px + 5.8, -70, 3.2, 70, ombre);
    c.rect(px - 1.6, -5, 12.2, 5, corps);
    c.rect(px - 1.6, -73, 12.2, 4, clair);
  }
  c.rect(x - 68, -88, 137, 16, corps);
  for (let i = 0; i < 14; i += 1) c.rect(x - 63 + i * 9.4, -85, 4.6, 10, toit);
  c.rect(x - 71, -92, 143, 4, clair);
  c.rect(x - 46, -106, 93, 14, corps);
  c.rect(x - 50, -109, 101, 3.4, clair);
  c.rect(x - 24, -114, 49, 5, corps);
  // Pavillons latéraux.
  for (const f of [-1, 1]) {
    const px = x + f * 92 - 19;
    c.bloc(px, 0, 38, 44, 0.2);
    c.forme([[px - 4, -43], [px + 19, -56], [px + 42, -43]], toit);
    c.colonnes(px + 2, 0, 34, 38, 4, 4, clair);
  }
  // Quadrige : quatre chevaux, le char, la Victoire et son aigle.
  const y = -114;
  for (let i = 0; i < 4; i += 1) {
    const hx = x - 22 + i * 7.4;
    c.svg(`M${hx} ${y}l1.4 -9l-2.4 -5l1.8 -6l3.6 1.6l-1 3.4l5.4 1l2.4 6l-0.6 8h-1.8l-0.8 -6l-4.6 -0.4l-1 6.4Z`, i % 2 ? toit : '#6A73C0');
  }
  c.svg(`M${x + 12} ${y}v-9h10l3 9Z`, corps);
  c.svg(`M${x + 14} ${y - 8}l2 -13l-5 -2l1 -2l6 1.6a2.6 2.6 0 1 1 3 0l6 6l-4 1l1.4 8.4Z`, '#6A73C0');
  c.trait(`M${x + 11} ${y - 4}V${y - 32}`, clair, 1.4);
  c.rond(x + 11, y - 34, 3, '#F6C65B');
}

export function premier(c: Crayon) {
  porte(c, 0);
  // Tilleuls de l'avenue.
  for (const x of [-336, -306, -276, -246, -216, -186, -156, 158, 188, 218, 248, 278, 308, 338]) c.arbre(x, 0, 19 + (Math.abs(x) % 5));
  c.rect(-350, -6, 700, 8, c.tons.corps);
  c.filet(-350, -6, 700, 1.4);
  for (const x of [-322, -260, -200, -138, 138, 202, 262, 324]) c.reverbere(x, -3, 34);
}
