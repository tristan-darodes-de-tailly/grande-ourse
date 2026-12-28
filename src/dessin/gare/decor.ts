import { ClipOp, Skia, type SkPath } from '@shopify/react-native-skia';

import { hasard } from '../calculs';
import type { Pinceau } from '../train/pinceau';

/** Les pièces fixes de la gare, chacune enregistrée à la taille de l'écran. */
const FER = '#1B2550';
const FER_CLAIR = '#3C4C8C';
const FER_SOMBRE = '#121A3D';

/** La marquise : une verrière sur deux colonnes, d'où pendent le tableau et l'horloge. */
export function dessinerMarquise(p: Pinceau, largeur: number, bas: number) {
  // La verrière laisse voir le ciel entre ses fers.
  p.svg(`M-20 -60H${largeur + 20}V${bas - 34}C${largeur * 0.78} ${bas - 78} ${largeur * 0.22} ${bas - 78} -20 ${bas - 34}Z`, '#20306ACC');
  for (let i = -1; i <= 9; i += 1) {
    const x = (largeur * i) / 8;
    p.ligne(x, -60, largeur / 2 + (x - largeur / 2) * 1.12, bas - 44, `${FER_CLAIR}AA`, 1.6);
  }
  for (const y of [0.16, 0.4, 0.64]) p.ligne(-20, bas * y, largeur + 20, bas * y, `${FER_CLAIR}66`, 1.2);
  p.trait(`M-20 ${bas - 34}C${largeur * 0.22} ${bas - 78} ${largeur * 0.78} ${bas - 78} ${largeur + 20} ${bas - 34}`, FER, 11);
  p.trait(`M-20 ${bas - 38}C${largeur * 0.22} ${bas - 82} ${largeur * 0.78} ${bas - 82} ${largeur + 20} ${bas - 38}`, FER_CLAIR, 1.6);
  p.trait(`M-20 ${bas - 14}C${largeur * 0.22} ${bas - 58} ${largeur * 0.78} ${bas - 58} ${largeur + 20} ${bas - 14}`, FER, 4);
  for (let i = 1; i < 14; i += 1) {
    const t = i / 14;
    const x = -20 + (largeur + 40) * t;
    p.anneau(x, bas - 24 - 132 * t * (1 - t), 6.4, FER_CLAIR, 1.6);
  }
}

/** Une colonne de fonte, ses consoles en volutes, du sol jusqu'à la marquise. */
export function dessinerColonne(p: Pinceau, haut: number, sol: number, sens: 1 | -1) {
  p.rect(-7, haut, 14, sol - haut, FER);
  p.rect(-7, haut, 4, sol - haut, FER_CLAIR);
  p.rect(3, haut, 4, sol - haut, FER_SOMBRE);
  for (const y of [haut + 46, sol - 74]) p.boite(-10, y, 20, 7, 3, FER_CLAIR);
  p.boite(-13, sol - 20, 26, 20, 3, FER);
  p.boite(-13, sol - 20, 26, 4, 2, FER_CLAIR);
  p.trait(`M${sens * 6} ${haut + 44}C${sens * 12} ${haut + 6} ${sens * 40} ${haut - 6} ${sens * 74} ${haut - 14}`, FER, 6);
  p.anneau(sens * 23, haut + 6, 10, FER_CLAIR, 2);
}

const IMMEUBLES = 15;
/** Les toits de Paris au loin, sol à zéro ; rend les fenêtres à allumer. */
export function dessinerToits(p: Pinceau, largeur: number): SkPath {
  const tirer = hasard(75);
  const vitres = Skia.PathBuilder.Make();
  const [corps, toit] = ['#5B5C9E', '#474884'];
  const tour = largeur * 0.61;
  p.svg(`M${tour - 30} 0C${tour - 14} -44 ${tour - 6} -92 ${tour - 2.4} -166H${tour + 2.4}C${tour + 6} -92 ${tour + 14} -44 ${tour + 30} 0H${tour + 17}C${tour + 12} -20 ${tour - 12} -20 ${tour - 17} 0Z`, '#6E6CAE');
  p.rect(tour - 13, -62, 26, 4, '#6E6CAE');
  p.rect(tour - 7, -108, 14, 3.4, '#6E6CAE');
  p.rect(tour - 0.8, -178, 1.6, 14, '#6E6CAE');
  let x = -30;
  for (let i = 0; i < IMMEUBLES && x < largeur + 30; i += 1) {
    const l = 34 + tirer() * 24;
    const h = 34 + tirer() * 34;
    p.rect(x, -h, l + 1, h, corps);
    p.svg(`M${x - 1} ${-h}l5 -13h${l - 8}l5 13Z`, toit);
    p.rect(x + l * 0.24, -h - 20, 5, 9, toit);
    p.rect(x + l * 0.66, -h - 18, 7, 7, toit);
    for (let c = 0; c < 3; c += 1) {
      for (let e = 0; e < Math.floor(h / 15); e += 1) {
        const rect = Skia.XYWHRect(x + 7 + (c * (l - 14)) / 2.6, -h + 6 + e * 15, 4.6, 7.4);
        p.toile.drawRect(rect, encre(toit));
        if (tirer() > 0.45) vitres.addRect(rect);
      }
    }
    x += l;
  }
  return vitres.build();
}
function encre(couleur: string) {
  const e = Skia.Paint();
  e.setColor(Skia.Color(couleur));
  return e;
}

/** La voie, derrière le quai : le train passe devant elle, et le quai devant lui. */
export function dessinerVoie(p: Pinceau, largeur: number) {
  p.rect(-20, -26, largeur + 40, 30, '#1A1F47');
  p.rect(-20, -21, largeur + 40, 3, '#6F7FBC');
}

/** Le quai, son bord à zéro : dalles en fuite et bande jaune. */
export function dessinerQuai(p: Pinceau, largeur: number, profondeur: number) {
  p.toile.save();
  p.toile.clipRect(Skia.XYWHRect(-20, 0, largeur + 40, profondeur), ClipOp.Intersect, true);
  p.rect(-20, 0, largeur + 40, profondeur, '#6B6AA6');
  p.rect(-20, 0, largeur + 40, 5, '#A5A2D4');
  p.rect(-20, 5, largeur + 40, 3, '#4B4A86');
  for (let x = -20; x < largeur + 20; x += 22) p.rect(x, 12, 15, 5, '#F6C65B');
  for (const y of [28, 50, 82, 126, 180]) if (y < profondeur) p.rect(-20, y, largeur + 40, 1.4, '#7B79B6');
  for (let i = -9; i <= 9; i += 1) p.ligne(largeur / 2 + i * 34, 20, largeur / 2 + i * 82, profondeur, '#7B79B6', 1.2);
  p.toile.restore();
}

export const HAUT_DU_LAMPADAIRE = 176;
/** Un lampadaire, pied à zéro. */
export function dessinerLampadaire(p: Pinceau) {
  const h = HAUT_DU_LAMPADAIRE;
  p.boite(-8, -9, 16, 9, 2, FER_SOMBRE);
  p.rect(-4.5, -34, 9, 26, FER);
  p.rect(-2.2, -h + 20, 4.4, h - 50, FER);
  p.rect(-2.2, -h + 20, 1.4, h - 50, FER_CLAIR);
  p.boite(-6, -h + 58, 12, 4, 2, FER_CLAIR);
  p.svg(`M-10 ${-h + 21}H10L7 ${-h + 25}H-7Z`, FER);
  p.svg(`M-8 ${-h + 21}L-11 ${-h}H11L8 ${-h + 21}Z`, '#C9D2F0');
  p.svg(`M-14 ${-h}C-10 ${-h - 9} 10 ${-h - 9} 14 ${-h}Z`, FER);
  p.rond(0, -h - 9, 2.4, FER_CLAIR);
}

/** Le cadran de l'horloge, centre à zéro, rayon donné ; les aiguilles sont à part. */
export function dessinerCadran(p: Pinceau, r: number) {
  p.rect(-2.5, -r - 46, 5, 46, FER);
  p.rond(0, 0, r + 6, FER_SOMBRE);
  p.anneau(0, 0, r + 3.5, '#F6C65B', 2);
  p.rond(0, 0, r, '#FBF3DF');
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0 ? 0.2 : 0.08;
    p.ligne(Math.sin(a) * r * 0.92, -Math.cos(a) * r * 0.92, Math.sin(a) * r * (0.92 - long), -Math.cos(a) * r * (0.92 - long), i % 5 === 0 ? '#1A2148' : '#8A8FB0', i % 5 === 0 ? 2.4 : 0.9);
  }
}
