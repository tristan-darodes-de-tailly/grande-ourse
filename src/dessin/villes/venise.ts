import type { Crayon } from './crayon';

const PIERRE = '#4B417A';

export function lointain(c: Crayon) {
  c.toitsLointains(0, 16, 36);
  // San Giorgio Maggiore, seule sur son île.
  const x = 232;
  c.bloc(x - 40, 0, 74, 40);
  c.forme([[x - 44, -38], [x - 22, -56], [x, -38]], c.tons.toit);
  c.colonnes(x - 38, -2, 30, 34, 4, 3);
  c.bloc(x - 12, -40, 26, 18);
  c.coupole(x + 1, -58, 15, 21);
  c.trait(`M${x + 1} -79V-90`, c.tons.clair, 1.2);
  c.bloc(x + 40, 0, 13, 112);
  c.rect(x + 38, -114, 17, 3, c.tons.clair);
  c.fenetre(x + 43, -108, 7, 11, true);
  c.forme([[x + 40, -114], [x + 46.5, -142], [x + 53, -114]], c.tons.toit);
  c.trait(`M${x + 46.5} -142V-150`, c.tons.clair, 1.2);
  for (const [cx, h] of [[-272, 88], [-118, 74], [96, 92]] as const) {
    c.bloc(cx - 5, 0, 10, h);
    c.forme([[cx - 6, -h], [cx, -h - 18], [cx + 6, -h]], c.tons.toit);
  }
}

/** Santa Maria della Salute : grande coupole blanche portée par des volutes. */
function salute(c: Crayon, x: number) {
  const { corps, clair, ombre } = c.tons;
  c.bloc(x - 58, 0, 116, 52, 0.25);
  c.forme([[x - 62, 0], [x - 50, -10], [x + 50, -10], [x + 62, 0]], clair);
  // Portail en arc de triomphe.
  c.bloc(x - 22, -8, 44, 56, 0);
  c.colonnes(x - 21, -10, 42, 44, 4, 4);
  c.fenetre(x - 8, -46, 16, 36, true, 1);
  c.forme([[x - 26, -62], [x, -78], [x + 26, -62]], corps);
  c.trait(`M${x - 26} -62L${x} -78L${x + 26} -62Z`, clair, 1.4);
  for (const f of [-42, 42]) c.fenetre(x + f - 5, -42, 10, 22, true, 1);
  // Volutes, tambour, coupole.
  for (const f of [-1, 1]) {
    for (const d of [30, 47]) {
      c.rond(x + f * d, -60, 8, corps);
      c.trait(`M${x + f * d - 4} -60a4 4 0 1 1 4 4`, clair, 1.4);
    }
  }
  c.bloc(x - 34, -52, 68, 40, 0.3);
  c.fenetres(x - 32, -58, 64, 28, 6, 1, { cintree: true, l: 6, h: 18, chance: 1 });
  c.filet(x - 37, -93, 74, 2.4);
  c.coupole(x, -92, 37, 48, '#6E67A8');
  for (const f of [-0.62, -0.25, 0.25, 0.62]) c.trait(`M${x + 37 * f} -94C${x + 37 * f} -120 ${x + 14 * f} -138 ${x} -140`, `${ombre}AA`, 1.2);
  c.lanternon(x, -138, 11, 38);
  // Petite coupole du chœur et ses deux clochers.
  c.coupole(x + 52, -56, 19, 25, '#6E67A8');
  for (const d of [34, 70]) {
    c.rect(x + d - 3, -92, 6, 40, corps);
    c.coupole(x + d, -92, 4, 8);
  }
}

/** Campanile de Saint-Marc, 98 mètres de brique et son ange doré. */
function campanile(c: Crayon, x: number) {
  const { ombre, clair, toit } = c.tons;
  c.rect(x - 15, -190, 30, 190, PIERRE);
  c.rect(x + 5, -190, 10, 190, ombre);
  for (const d of [-9, -3, 3, 9]) c.rect(x + d - 0.7, -184, 1.4, 178, `${ombre}CC`);
  for (let i = 0; i < 5; i += 1) c.fenetre(x - 1.6, -166 + i * 34, 3.2, 7, false, 1);
  c.rect(x - 18, -196, 36, 6, clair);
  c.rect(x - 15, -224, 30, 28, c.tons.corps);
  for (let i = 0; i < 4; i += 1) c.fenetre(x - 13 + i * 7, -219, 4.8, 21, true, 1);
  c.rect(x - 17, -229, 34, 5, clair);
  c.rect(x - 14, -244, 28, 15, PIERRE);
  c.forme([[x - 15, -244], [x, -300], [x + 15, -244]], '#3E7F84');
  c.forme([[x, -300], [x + 15, -244], [x + 3, -244]], toit);
  c.trait(`M${x} -300V-310`, '#F6C65B', 2);
  c.rond(x, -313, 2.6, '#F6C65B');
}

/** Palais des Doges, et les coupoles de la basilique derrière lui. */
function palais(c: Crayon, x: number) {
  const { corps, clair, ombre } = c.tons;
  for (const [d, r, h] of [[-4, 13, 24], [24, 17, 31], [54, 14, 25]] as const) {
    c.rect(x + d - r * 0.8, -104, r * 1.6, 30, corps);
    c.coupole(x + d, -102, r, h, '#6E67A8', 1.22);
    c.lanternon(x + d, -101 - h, 5, 16);
  }
  const l = 158;
  c.rect(x, -86, l, 86, PIERRE);
  c.rect(x + l - 26, -86, 26, 86, corps);
  // Parement en losanges.
  for (let j = 0; j < 4; j += 1) for (let i = 0; i < 18; i += 1) c.forme([[x + 5 + i * 8.6, -80 + j * 8], [x + 8 + i * 8.6, -83 + j * 8], [x + 11 + i * 8.6, -80 + j * 8], [x + 8 + i * 8.6, -77 + j * 8]], `${clair}55`);
  for (let i = 0; i < 6; i += 1) c.fenetre(x + 12 + i * 25, -74, 9, 20, true, 1);
  // Créneaux.
  for (let i = 0; i < 20; i += 1) c.forme([[x + i * 8, -86], [x + 3 + i * 8, -94], [x + 6 + i * 8, -86]], clair);
  c.rect(x, -47, l, 2.6, clair);
  // Loggia puis arcades.
  for (let i = 0; i < 20; i += 1) c.fenetre(x + 2 + i * 7.8, -43, 5, 14, true, 0.75);
  c.rect(x, -27, l, 2.6, clair);
  for (let i = 0; i < 10; i += 1) {
    c.fenetre(x + 3 + i * 15.6, -21, 11, 21, true, 0.95);
    c.rect(x + 15 + i * 15.6, -22, 2.4, 22, clair);
  }
  c.rect(x + l - 1, -86, 2, 86, ombre);
}

export function milieu(c: Crayon) {
  c.rue(-350, -240, 0, 40, 60, ['pente', 'plat']);
  c.rue(-110, -40, 0, 34, 48, ['pente']);
  c.rue(186, 350, 0, 34, 56, ['pente', 'plat']);
  salute(c, -168);
  palais(c, 32);
  campanile(c, 4);
}

/** Palais du Grand Canal : fenêtres gothiques, balcon, cheminées évasées. */
function palazzo(c: Crayon, x: number, l: number, h: number) {
  const { clair, toit, ombre } = c.tons;
  c.bloc(x, 0, l, h, 0.18);
  c.rect(x - 3, -h - 4, l + 6, 5, toit);
  for (const f of [0.22, 0.75]) c.forme([[x + l * f - 3, -h - 4], [x + l * f - 6, -h - 20], [x + l * f + 6, -h - 20], [x + l * f + 3, -h - 4]], ombre);
  const etages = Math.floor(h / 36);
  const n = Math.floor(l / 14);
  for (let j = 0; j < etages; j += 1) {
    const y = -h + 10 + j * 34;
    for (let i = 0; i < n; i += 1) c.fenetre(x + 6 + i * ((l - 12) / n), y, 7.5, 18, true, 0.85);
    c.rect(x + 3, y + 20, l - 6, 1.6, clair);
  }
}

function pieu(c: Crayon, x: number, h: number) {
  c.rect(x - 2.4, -h, 4.8, h + 12, '#F7EFDD');
  for (let i = 0; i * 9 < h + 4; i += 1) c.forme([[x - 2.4, -h + 6 + i * 9], [x + 2.4, -h + 2 + i * 9], [x + 2.4, -h + 6.5 + i * 9], [x - 2.4, -h + 10.5 + i * 9]], '#B8432F');
  c.rond(x, -h - 1, 3.2, '#F6C65B');
}

export function premier(c: Crayon) {
  palazzo(c, -350, 74, 118);
  palazzo(c, -274, 52, 92);
  palazzo(c, 206, 66, 104);
  palazzo(c, 274, 76, 132);
  c.rect(-350, -5, 134, 7, c.tons.clair);
  c.rect(200, -5, 150, 7, c.tons.clair);
  for (const [x, h] of [[-206, 46], [-192, 36], [-180, 42], [172, 38], [186, 48]] as const) pieu(c, x, h);
  c.reverbere(-222, -4, 40);
  c.reverbere(200, -4, 40);
}
