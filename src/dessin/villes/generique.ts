import type { Crayon } from './crayon';

// À dessiner : Rome, Barcelone, Copenhague et Prague n'ont pas encore leurs monuments.
// Cette silhouette tient la place : une ville européenne plausible, différente à chaque graine.

export function lointain(c: Crayon) {
  c.svg('M-350 0V-54C-270 -84 -180 -70 -100 -58C0 -44 90 -86 180 -78C250 -72 300 -56 350 -62V0Z', c.tons.ombre);
  c.toitsLointains(0, 28, 56);
  for (let i = 0; i < 4; i += 1) {
    const x = -270 + i * 170 + c.tirer() * 60;
    const h = 90 + c.tirer() * 40;
    c.bloc(x - 6, 0, 12, h);
    c.forme([[x - 7, -h], [x, -h - 26], [x + 7, -h]], c.tons.toit);
  }
}

export function milieu(c: Crayon) {
  c.rue(-350, 350, 0, 52, 92);
  const x = -90 + c.tirer() * 40;
  c.bloc(x - 40, 0, 80, 92);
  c.fenetres(x - 34, -10, 68, 70, 5, 2, { cintree: true, l: 7, h: 22, chance: 1 });
  c.bloc(x - 28, -90, 56, 30);
  c.fenetres(x - 26, -94, 52, 22, 5, 1, { cintree: true, l: 5, h: 15, chance: 1 });
  c.coupole(x, -119, 31, 42);
  c.lanternon(x, -160, 11, 34);
  const t = 120 + c.tirer() * 50;
  c.bloc(t - 14, 0, 28, 178);
  for (let i = 0; i < 4; i += 1) c.fenetre(t - 4, -160 + i * 36, 8, 18, true, 1);
  c.filet(t - 17, -180, 34, 3);
  c.forme([[t - 16, -179], [t, -240], [t + 16, -179]], c.tons.cuivre);
  c.trait(`M${t} -240V-254`, '#F6C65B', 1.6);
}

export function premier(c: Crayon) {
  c.rue(-350, -120, 0, 54, 92);
  c.rue(150, 350, 0, 54, 96);
  for (const x of [-100, -78, 118, 138]) c.arbre(x, 0, 16);
  c.rect(-350, -7, 700, 9, c.tons.corps);
  c.filet(-350, -7, 700, 1.4);
  for (const x of [-200, -110, -40, 30, 100, 210, 300]) c.reverbere(x, -4, 32);
}
