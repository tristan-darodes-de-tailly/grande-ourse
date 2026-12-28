import { Skia, type SkFont, type SkPath } from '@shopify/react-native-skia';

import type { Confort } from '@/domaine/destinations';
import { planDeVoiture } from '@/domaine/voitures';

import type { Pinceau } from '../train/pinceau';
import { DEBUT, FIN, FOND, LARGE, LONG, PAROI, PAS, RATELIER, SOUFFLET, cadreDeCompartiment, lieuxDe, type Lieu } from './geometrie';

const T = {
  coque: '#1D3A7A',
  coqueClaire: '#3E63B4',
  paroi: '#E6D8BA',
  paroiOmbre: '#A7977F',
  sol: '#4B3A66',
  solClair: '#57457A',
  tapis: '#8C3F4E',
  tapisClair: '#A95562',
  lame: '#403159',
  bois: '#A9713F',
  boisClair: '#CC9458',
  boisOmbre: '#734824',
  drap: '#FBF4E4',
  drapOmbre: '#DCCDB2',
  plaid: '#4F74C4',
  plaidOmbre: '#3B5AA3',
  siege: '#4467B8',
  siegeClair: '#6286D6',
  siegeOmbre: '#2F4A8F',
  gris: '#62678C',
  grisClair: '#7F84A8',
  grisOmbre: '#4C5074',
  ombre: '#1A143066',
} as const;
const CHEVEUX = ['#3A2A2A', '#5A3B28', '#8A6A44', '#2B2B3A', '#6E6A78'];
const PEAUX = ['#B99A8C', '#A58474', '#C4A898', '#8B6B60'];

/** Un lit, dans le repère normalisé : 100 de la tête aux pieds, 40 de large. */
function lit(p: Pinceau, prise: boolean, haut: boolean, rang: number) {
  p.boite(0, 0, 100, 40, 5, haut ? T.boisClair : T.bois);
  p.boite(2, 2, 96, 36, 4, prise ? T.grisOmbre : T.drapOmbre);
  p.boite(2, 2, 96, 34, 4, prise ? T.gris : T.drap);
  if (prise) {
    dormeur(p, rang);
    return;
  }
  // L'oreiller est encore plat, la couette attend, pliée au pied.
  p.boite(6, 8, 15, 24, 4, T.drapOmbre);
  p.boite(6, 8, 14, 23, 4, '#FFFFFF');
  p.boite(80, 3, 16, 34, 3, T.plaidOmbre);
  p.boite(80, 3, 13, 34, 3, T.plaid);
  p.rect(85, 3, 2, 34, '#C9D8FF');
}

function dormeur(p: Pinceau, rang: number) {
  p.boite(5, 6, 19, 28, 5, T.grisClair);
  const y = 20 + (rang % 3) * 2 - 2;
  p.rond(16, y, 7.4, CHEVEUX[rang % CHEVEUX.length] ?? '#333333');
  p.ovale(18.5, y + 0.6, 5, 5.4, PEAUX[rang % PEAUX.length] ?? '#A58474');
  p.boite(25, 3, 71, 33, 6, T.grisClair);
  // Le corps se devine sous la couette, sur le côté ou sur le dos.
  p.svg(rang % 2 ? 'M27 13C40 5 50 9 60 12C74 15 84 13 93 17V24C80 27 70 25 58 28C46 31 36 32 27 27Z' : 'M27 11C36 8 44 9 52 14C62 8 72 9 78 15L93 18V23L74 27C60 32 40 33 27 29Z', '#9297B8');
  p.boite(25, 3, 6, 33, 3, '#A9AECB');
}

/** Un fauteuil, dossier à gauche, dans son repère à lui : 50 du dossier aux genoux, 60 de large. */
function fauteuil(p: Pinceau, prise: boolean, rang: number) {
  const [corps, clair, ombre] = prise ? [T.gris, T.grisClair, T.grisOmbre] : [T.siege, T.siegeClair, T.siegeOmbre];
  p.boite(6, 0, 38, 8, 4, ombre);
  p.boite(6, 52, 38, 8, 4, ombre);
  p.boite(10, 6, 40, 48, 8, ombre);
  p.boite(10, 6, 38, 48, 8, corps);
  p.boite(22, 11, 22, 38, 6, clair);
  p.boite(0, 3, 15, 54, 7, ombre);
  p.boite(2, 4, 12, 52, 6, clair);
  if (!prise) {
    p.boite(3, 17, 9, 26, 4, T.drap);
    // Le plaid attend, plié sur l'accoudoir.
    p.boite(28, 1, 15, 7, 2, T.plaid);
    p.rect(33, 1, 2, 7, '#C9D8FF');
    return;
  }
  // Un voyageur assoupi, la tête penchée, sous son plaid.
  p.ovale(17, 30, 9, 20, '#9297B8');
  p.boite(21, 9, 27, 42, 8, '#8A8FB2');
  p.boite(21, 9, 5, 42, 2.5, '#A9AECB');
  const y = 30 + ((rang % 3) - 1) * 4;
  p.rond(12, y, 9, CHEVEUX[rang % CHEVEUX.length] ?? '#333333');
  p.ovale(15, y + 0.6, 6, 6.8, PEAUX[rang % PEAUX.length] ?? '#A58474');
}

function place(p: Pinceau, lieu: Lieu, confort: Confort, prise: boolean) {
  const { cadre, lit: l } = lieu;
  const haut = lieu.position === 'haut';
  // L'ombre portée dit la hauteur : le lit du haut flotte, celui du bas est posé.
  const d = haut ? 5 : 2;
  p.boite(cadre.x + d, cadre.y + d, cadre.l, cadre.h, 5, T.ombre);
  if (confort === 'siege') p.dans(l.x, l.y, l.angle, 1, 1, () => fauteuil(p, prise, lieu.numero));
  else p.dans(l.x, l.y, l.angle, l.sx, l.sy, () => lit(p, prise, haut, lieu.numero));
  if (haut) {
    p.boite(cadre.x, cadre.y, cadre.l, cadre.h, 4, T.boisOmbre, 1.2);
    // L'échelle, au pied du lit du haut.
    const [x, y] = [cadre.x - 9, cadre.y + 5];
    p.ligne(x, y, x, y + cadre.h - 10, T.boisClair, 1.8);
    p.ligne(x + 6, y, x + 6, y + cadre.h - 10, T.boisClair, 1.8);
    for (let i = 0; i <= 3; i += 1) p.ligne(x, y + 2 + (i * (cadre.h - 14)) / 3, x + 6, y + 2 + (i * (cadre.h - 14)) / 3, T.boisClair, 1.6);
  }
}

function fenetre(p: Pinceau, x: number, y: number, h: number) {
  p.rect(x, y, PAROI, h, '#7FA6E8');
  p.rect(x + 2.4, y, 3.2, h, '#CFE2FF');
}

function porte(p: Pinceau, y: number, h: number) {
  const x = PAROI + FOND;
  p.rect(x - 1, y, 6, h, T.sol);
  p.boite(x + 1, y - h * 0.55, 2.6, h, 1, '#9FC0F2');
}

function interieurDeCabine(p: Pinceau, x: number, y: number, h: number) {
  p.boite(x + 60, y + h - 44, 62, 34, 4, T.tapis);
  p.boite(x + 63, y + h - 41, 56, 28, 3, T.tapisClair, 1.2);
  // Le lavabo et son miroir, près du couloir.
  p.boite(x + 184, y + h - 40, 40, 32, 5, T.paroiOmbre);
  p.boite(x + 184, y + h - 42, 40, 32, 5, T.paroi);
  p.ovale(x + 204, y + h - 26, 13, 10, '#BFD4F5');
  p.ovale(x + 204, y + h - 26, 9, 6.5, '#8FB2E8');
  p.ligne(x + 204, y + h - 39, x + 204, y + h - 31, T.coqueClaire, 2.4);
  // Le fauteuil, contre la fenêtre.
  p.boite(x + 4, y + h - 28, 36, 22, 6, T.siegeOmbre);
  p.boite(x + 8, y + h - 28, 28, 16, 5, T.siegeClair);
}

/** L'intérieur d'une voiture, places prises et places libres comprises : tout ce qui ne bouge pas. */
export function dessinerVoiture(p: Pinceau, confort: Confort, prises: readonly number[], police: SkFont | null) {
  p.boite(0, 0, LARGE, LONG, 20, T.coque);
  p.boite(3, 3, LARGE - 6, LONG - 6, 17, T.paroi);
  p.boite(PAROI, PAROI, LARGE - 2 * PAROI, LONG - 2 * PAROI, 12, T.sol);
  for (let y = 22; y < LONG - 12; y += 11) p.rect(PAROI, y, LARGE - 2 * PAROI, 1, T.lame);

  if (confort === 'siege') {
    p.rect(150, DEBUT - 8, 72, FIN - DEBUT + 14, T.tapis);
    p.rect(153, DEBUT - 8, 1.4, FIN - DEBUT + 14, T.tapisClair);
    p.rect(217.6, DEBUT - 8, 1.4, FIN - DEBUT + 14, T.tapisClair);
  } else {
    const x = PAROI + FOND + 8;
    p.rect(x, DEBUT - 14, LARGE - PAROI - x - 4, FIN - DEBUT + 22, T.tapis);
    p.rect(x + 3, DEBUT - 14, 1.4, FIN - DEBUT + 22, T.tapisClair);
    p.rect(LARGE - PAROI - 8.4, DEBUT - 14, 1.4, FIN - DEBUT + 22, T.tapisClair);
  }

  for (const { numero } of planDeVoiture(confort).compartiments) {
    const c = cadreDeCompartiment(confort, numero);
    fenetre(p, 0, c.y + c.h * 0.28, c.h * 0.44);
    fenetre(p, LARGE - PAROI, c.y + c.h * 0.24, c.h * 0.52);
    if (confort === 'siege') continue;
    if (confort === 'cabine') interieurDeCabine(p, c.x, c.y, c.h);
    if (numero === 1) p.rect(PAROI, c.y - 4, FOND + 4, 4, T.paroi);
    p.rect(PAROI, c.y + c.h - 4, FOND + 4, 4, T.paroi);
    p.rect(PAROI, c.y + c.h, FOND + 4, 2, T.ombre);
    p.rect(PAROI + FOND, c.y - 4, 4, c.h, T.paroi);
    porte(p, c.y + (confort === 'cabine' ? c.h * 0.47 : c.h / 2 - 11), confort === 'cabine' ? 24 : 18);
    if (police) p.mot(String(numero), PAROI + FOND + 28, c.y + c.h / 2 + 3, police, '#F6DDBE');
  }

  const vues = new Set<string>();
  for (const lieu of lieuxDe(confort)) {
    const { tablette: t } = lieu;
    const cle = `${t.x}/${t.y}`;
    if (!vues.has(cle)) {
      vues.add(cle);
      p.boite(t.x + 1.5, t.y + 1.5, t.l, t.h, 3, T.ombre);
      p.boite(t.x, t.y, t.l, t.h, 3, T.bois);
      p.boite(t.x + 1, t.y + 1, t.l - 2, t.h - 2.4, 2, T.boisClair);
    }
    place(p, lieu, confort, prises.includes(lieu.numero));
  }

  // Le bout de la voiture : les portes de quai et le râtelier à vélos.
  for (const [y, h] of [[12, 18], [LONG - 70, 26]] as const) {
    for (const x of [0, LARGE - PAROI]) p.rect(x, y, PAROI, h, '#F6C65B');
  }
  const r = RATELIER;
  p.boite(r.x, r.y, r.l, r.h, 5, '#352A52');
  p.boite(r.x, r.y, r.l, r.h, 5, T.solClair, 1.6);
  p.ligne(r.x + 8, r.y + 6, r.x + r.l - 8, r.y + 6, T.coqueClaire, 3);
  for (let i = 0; i < 4; i += 1) p.svg(`M${r.x + 26 + i * 40} ${r.y + 6}v10a4 4 0 0 0 8 0v-4h-2.4v4a1.6 1.6 0 0 1 -3.2 0v-10Z`, T.paroi);
}

/** Les cadres d'or des places libres, d'un seul tracé. */
export function contoursLibres(confort: Confort, prises: readonly number[]): SkPath {
  const t = Skia.PathBuilder.Make();
  for (const { numero, cadre: c } of lieuxDe(confort)) if (!prises.includes(numero)) t.addRRect(Skia.RRectXY(Skia.XYWHRect(c.x - 1.5, c.y - 1.5, c.l + 3, c.h + 3), 7, 7));
  return t.build();
}

/** Le toit fermé d'une voiture. */
export function dessinerToit(p: Pinceau, numero: number, police: SkFont | null) {
  p.boite(0, 0, LARGE, LONG, 20, '#16264F');
  p.boite(6, 3, LARGE - 12, LONG - 6, 17, '#233A78');
  p.boite(26, 3, LARGE - 52, LONG - 6, 12, '#2C478F');
  p.rect(LARGE / 2 - 32, 14, 64, LONG - 28, '#34529F');
  for (let y = 40; y < LONG - 20; y += 40) p.rect(8, y, LARGE - 16, 1.6, '#1B2F66');
  p.rect(12, 14, 3, LONG - 28, '#F6C65B');
  p.rect(LARGE - 15, 14, 3, LONG - 28, '#F6C65B');
  for (const y of [70, 230, 390, 540]) {
    p.boite(LARGE / 2 - 24, y, 48, 34, 5, '#1B2F66');
    for (let i = 0; i < 4; i += 1) p.rect(LARGE / 2 - 18, y + 6 + i * 6.4, 36, 2.4, '#4A6BBE');
  }
  if (police) p.mot(String(numero), LARGE / 2, 180, police, '#F6C65B');
}

export function dessinerSoufflet(p: Pinceau) {
  p.rect(62, 0, LARGE - 124, SOUFFLET, '#0E1430');
  for (let y = 3; y < SOUFFLET; y += 6) p.rect(56, y, LARGE - 112, 3, '#2B3566');
  p.rect(110, 0, 80, SOUFFLET, '#4A4470');
}

/** La locomotive vue de dessus, son nez vers le haut. */
export const LOCO = 470;
export function dessinerLocomotive(p: Pinceau) {
  const x = LARGE / 2;
  p.svg(`M0 ${LOCO}V150C0 62 60 0 ${x} 0C${LARGE - 60} 0 ${LARGE} 62 ${LARGE} 150V${LOCO}Z`, '#16264F');
  p.svg(`M8 ${LOCO}V152C8 72 66 10 ${x} 10C${LARGE - 66} 10 ${LARGE - 8} 72 ${LARGE - 8} 152V${LOCO}Z`, '#E4572E');
  p.svg(`M30 ${LOCO}V160C30 92 84 34 ${x} 34C${LARGE - 84} 34 ${LARGE - 30} 92 ${LARGE - 30} 160V${LOCO}Z`, '#233A78');
  p.svg('M60 128C72 78 108 58 150 58C192 58 228 78 240 128L222 142C214 104 186 90 150 90C114 90 86 104 78 142Z', '#0B1026');
  p.svg('M70 122C82 84 112 68 150 68C160 68 170 69 179 72C130 72 98 92 86 128Z', '#7FA6E8');
  for (const y of [190, 270, 350]) {
    p.boite(90, y, 120, 54, 8, '#1B2F66');
    for (let i = 0; i < 6; i += 1) p.rect(100, y + 8 + i * 7, 100, 3, '#4A6BBE');
  }
}

/** Le sol sous le train : la voie, et le quai de part et d'autre. */
export const HAUT_DU_SOL = -LOCO - 700;
export const LONG_DU_SOL = LOCO + 700 + 3 * PAS + 700;
export const BORD = 520;
export function dessinerSol(p: Pinceau) {
  p.rect(-BORD, HAUT_DU_SOL, LARGE + 2 * BORD, LONG_DU_SOL, '#141A3C');
  for (let y = HAUT_DU_SOL; y < HAUT_DU_SOL + LONG_DU_SOL; y += 46) p.boite(-14, y, LARGE + 28, 18, 3, '#2A2340');
  for (const x of [52, LARGE - 60]) p.rect(x, HAUT_DU_SOL, 8, LONG_DU_SOL, '#5E6FA8');
  for (const [x, bord] of [[-BORD, -26], [LARGE + 26, LARGE + BORD]] as const) {
    p.rect(x, HAUT_DU_SOL, bord - x, LONG_DU_SOL, '#2B2B5A');
    for (let y = HAUT_DU_SOL; y < HAUT_DU_SOL + LONG_DU_SOL; y += 92) p.rect(x, y, bord - x, 1.6, '#383870');
  }
  for (const x of [-26, LARGE + 18]) p.rect(x, HAUT_DU_SOL, 8, LONG_DU_SOL, '#8F87B8');
  for (const x of [-46, LARGE + 38]) for (let y = HAUT_DU_SOL; y < HAUT_DU_SOL + LONG_DU_SOL; y += 26) p.rect(x, y, 8, 17, '#F6C65B');
  // Des flaques de lumière sous les lampadaires du quai : elles défilent quand on change de voiture.
  for (let y = HAUT_DU_SOL + 90; y < HAUT_DU_SOL + LONG_DU_SOL; y += 230) for (const x of [-74, LARGE + 74]) p.lampe(x, y, 84);
}
