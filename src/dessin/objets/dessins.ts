import type { Pinceau } from '../train/pinceau';
import { PLATEAU, largeurDePlateau } from './lieux';

const ETOILE = 'M0 -4L1.2 -1.4L4 -1.1L1.9 0.8L2.5 3.6L0 2.2L-2.5 3.6L-1.9 0.8L-4 -1.1L-1.2 -1.4Z';

function croissant(p: Pinceau) {
  p.svg('M-15 6C-16 -6 -7 -12 0 -12C7 -12 16 -6 15 6C13 9 9 8 8 4C5 -1 -5 -1 -8 4C-9 8 -13 9 -15 6Z', '#A5601F');
  p.svg('M-14.4 4C-15 -6 -7 -11.4 0 -11.4C7 -11.4 15 -6 14.4 4C12.6 6.6 9.6 6 8.4 2.6C5 -3 -5 -3 -8.4 2.6C-9.6 6 -12.6 6.6 -14.4 4Z', '#E5A049');
  for (const d of ['M-9.6 -7.6L-7 0', 'M-3.6 -11L-2.6 -2.2', 'M3.6 -11L2.6 -2.2', 'M9.6 -7.6L7 0']) p.trait(d, '#B87228', 1.5);
  p.trait('M-11 -4C-8 -8 -5 -9 -3 -9.4', '#FFD998', 1.6);
}

/** Où sont les tasses, pour que leur vapeur en sorte. Le plateau est centré sur zéro. */
export const tasse = (couverts: number, i: number) => ({ x: -largeurDePlateau(couverts) / 2 + 8 + PLATEAU.couvert * (i + 0.5), y: -11 });

/** Le plateau du petit-déjeuner, vu de dessus et centré sur zéro : un café et un croissant par couvert, un jus et une fleur. */
export function dessinerPlateau(p: Pinceau, couverts: number) {
  const l = largeurDePlateau(couverts);
  const { h } = PLATEAU;
  const [x, y] = [-l / 2, -h / 2];
  for (const cote of [x - 3, x + l - 6]) p.boite(cote, -11, 9, 22, 4.5, '#8A3A2A');
  p.boite(x, y, l, h, 9, '#8A3A2A');
  p.boite(x, y, l, h - 2.5, 9, '#E4572E');
  p.boite(x + 4, y + 4, l - 8, h - 10, 6, '#F9E7C4');
  p.boite(x + 6, y + 6, l - 12, h - 14, 5, '#E9B145', 1);
  for (let i = 0; i < couverts; i += 1) {
    const t = tasse(couverts, i);
    // La soucoupe, la tasse, son anse et le café.
    p.rond(t.x + 1, t.y + 1.5, 13.6, '#C9AE82');
    p.rond(t.x, t.y, 13.4, '#FFFFFF');
    p.anneau(t.x, t.y, 11.4, '#3E7CC9', 1.3);
    p.boite(t.x + 6, t.y - 2.6, 10, 5.2, 2.6, '#CFE2FF');
    p.rond(t.x, t.y, 8.8, '#CFE2FF');
    p.rond(t.x, t.y, 7.2, '#4A2A1A');
    p.svg(`M${t.x - 4.6} ${t.y - 1}a5 5 0 0 1 6 -3.4a7 7 0 0 0 -6 3.4Z`, '#B07A4C');
    p.ovale(t.x + 1, 17.6, 18, 9.4, '#C9AE82');
    p.ovale(t.x, 16, 18, 9.4, '#FFFFFF');
    p.dans(t.x, 17.4, i % 2 ? 0.2 : -0.16, 0.92, 0.82, () => croissant(p));
  }
  const cx = l / 2 - 20;
  // Le jus d'orange, et une fleur dans son petit vase.
  p.rond(cx, 12, 8.4, '#FFFFFF');
  p.rond(cx, 12, 6.8, '#F59A2C');
  p.ovale(cx - 2, 10, 2.6, 1.8, '#FFD27A');
  p.rond(cx, -13, 5, '#7FA6E8');
  for (let i = 0; i < 6; i += 1) p.rond(cx + 5.4 * Math.cos((i * Math.PI) / 3), -13 + 5.4 * Math.sin((i * Math.PI) / 3), 3.7, i % 2 ? '#F2A7A0' : '#F7C4BD');
  p.rond(cx, -13, 3.2, '#F6C65B');
}

/** Le masque de nuit, à plat : 64 de large. */
export function dessinerMasque(p: Pinceau) {
  p.trait('M-28 -4C-40 -20 -20 -25 0 -23C20 -25 40 -20 28 -4', '#2B2370', 3.4);
  p.svg('M-31 -2C-32 -14 -18 -17 0 -14C18 -17 32 -14 31 -2C31 11 20 16 10 14C4 12 3 6 0 6C-3 6 -4 12 -10 14C-20 16 -31 11 -31 -2Z', '#2B2370');
  p.svg('M-29 -3C-30 -13 -17 -15 0 -12C17 -15 30 -13 29 -3C29 8 19 13 10.6 11.4C5 10 4 3.6 0 3.6C-4 3.6 -5 10 -10.6 11.4C-19 13 -29 8 -29 -3Z', '#5B4BC4');
  p.svg('M-27 -5C-27 -12 -16 -13.6 0 -10.6C16 -13.6 27 -12 27 -5C22 -10 12 -10 0 -7.6C-12 -10 -22 -10 -27 -5Z', '#7C6CE0');
  for (const s of [-1, 1]) {
    p.trait(`M${s * 8} -1C${s * 11} 5 ${s * 20} 5 ${s * 23} -1`, '#F6C65B', 2.4);
    for (const [x1, y1, x2, y2] of [[10.4, 1.8, 8.8, 5.4], [15.5, 3.4, 15.5, 7.8], [20.6, 1.8, 22.4, 5.4]] as const) p.ligne(s * x1, y1, s * x2, y2, '#F6C65B', 1.9);
  }
}

/** Un bouchon d'oreille en mousse, debout, 14 de haut. */
export function dessinerBouchon(p: Pinceau) {
  p.svg('M-5 8V-3C-5 -11 5 -11 5 -3V8C5 10.4 -5 10.4 -5 8Z', '#C4512A');
  p.svg('M-5 7V-3C-5 -11 4 -11 4 -3V7C4 9.4 -5 9.4 -5 7Z', '#FF8A4C');
  p.trait('M-2.4 5V-3.4C-2.4 -5.6 -1.4 -6.8 -0.6 -7.2', '#FFC79E', 1.7);
}

/** La valise à plat, 160 × 120, centrée sur zéro, la poignée vers le bas. */
export function dessinerValise(p: Pinceau) {
  p.boite(-22, 50, 44, 22, 9, '#5E3A1C');
  p.boite(-15, 50, 30, 15, 6, '#123F44');
  p.boite(-22, 50, 44, 20, 9, '#A9713F', 5);
  p.boite(-80, -60, 160, 120, 15, '#1C5F61');
  p.boite(-80, -60, 160, 114, 15, '#2F9A93');
  p.boite(-72, -52, 144, 98, 10, '#48B3A8', 2.4);
  for (const x of [-52, 36]) {
    p.rect(x, -60, 16, 116, '#8A5930');
    p.rect(x, -60, 12.5, 114, '#C98A4E');
    p.boite(x - 3, 26, 21, 14, 3, '#F6C65B');
    p.boite(x + 1.5, 29.5, 12, 7, 1.5, '#8A5930');
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) p.dans(sx * 80, sy * (sy > 0 ? 54 : 60), 0, sx, sy, () => p.svg('M0 -15V-25H-10C-14 -14 -14 -14 -25 -10V0H-15C-7 0 0 -7 0 -15Z', '#F6C65B'));
  // Les autocollants des voyages d'avant.
  p.dans(-8, -22, -0.2, 1, 1, () => {
    p.rond(0, 0, 19, '#F7EFDD');
    p.rond(0, 0, 16, '#1B2A5C');
    p.dans(0, 0, 0, 2.8, 2.8, () => p.svg(ETOILE, '#F6C65B'));
  });
  p.dans(8, 19, 0.16, 1, 1, () => {
    p.boite(-20, -10, 40, 20, 3, '#F7EFDD');
    p.boite(-17, -7, 34, 14, 2, '#E4572E');
    p.svg('M-13 5L-5 -4L0 1L5 -5L13 5Z', '#F7EFDD');
  });
}

/** Le panier : l'osier, puis son coussin. Demi-axes 63 et 50. */
export function dessinerPanier(p: Pinceau) {
  p.ovale(0, 3, 63, 48, '#5E3A1C');
  p.ovale(0, 0, 63, 48, '#B97C42');
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * 2 * Math.PI;
    p.ligne(61 * Math.cos(a), 46 * Math.sin(a), 52 * Math.cos(a + 0.13), 37.5 * Math.sin(a + 0.13), i % 2 ? '#8A5930' : '#E0A968', 3);
  }
  p.ovale(0, 1, 52, 37.5, '#7A2F45');
  p.ovale(0, 2.5, 49, 34.5, '#CFE2FF');
  for (const [x, y] of [[-30, -12], [28, -16], [-4, -24], [34, 12], [-34, 14], [2, 27]] as const) p.dans(x, y, 0, 1.4, 1.4, () => p.svg(ETOILE, '#8FB2E8'));
}

const POIL = { clair: '#F0B469', corps: '#DE9447', ombre: '#B26E2C', oreille: '#7A4220', blanc: '#FFF4DF', nez: '#2B1D2A' } as const;

function tete(p: Pinceau, endormi: boolean) {
  // Tournée vers la gauche, centrée sur le crâne.
  p.ovale(-14, 0, 11, 8.6, POIL.blanc);
  p.rond(0, 0, 15, POIL.corps);
  p.svg('M-14 -4C-6 -5 4 -4 13 -2V2C4 4 -6 5 -14 4Z', POIL.blanc);
  p.ovale(-23.4, 0, 3.6, 4.2, POIL.nez);
  for (const s of [-1, 1]) {
    p.dans(3, s * 12, s * 0.35, 1, 1, () => p.ovale(2, 0, 11, 6.6, POIL.oreille));
    if (endormi) p.trait(`M-9 ${s * 5.4}C-7.6 ${s * 8} -5.4 ${s * 8} -4 ${s * 5.8}`, POIL.nez, 1.8);
    else {
      p.rond(-7, s * 6.4, 2.6, POIL.nez);
      p.rond(-7.8, s * 6.4 - 0.8, 0.9, '#FFFFFF');
    }
  }
}

/** Le chien qui marche, vu de dessus, tourné vers la gauche ; pattes et queue bougent à part. */
export function dessinerChienDebout(p: Pinceau) {
  p.ovale(6, 1.6, 33, 17.6, POIL.ombre);
  p.ovale(6, 0, 33, 16.6, POIL.corps);
  p.ovale(8, -2, 24, 9, POIL.clair);
  p.ovale(16, 3, 9, 7, POIL.oreille);
  p.boite(-26, -12.5, 7, 25, 3.5, '#E4572E');
  p.dans(-37, 0, 0, 1, 1, () => tete(p, false));
}
export function dessinerPatte(p: Pinceau) {
  p.ovale(0, 0, 8, 5, POIL.ombre);
  p.ovale(-3, 0, 5, 4.4, POIL.blanc);
}
/** Le chien couché en rond, sans sa tête ni sa queue. */
export function dessinerChienCouche(p: Pinceau) {
  p.ovale(2, 3, 41, 29, POIL.ombre);
  p.ovale(2, 0, 41, 28, POIL.corps);
  p.ovale(6, -7, 29, 15, POIL.clair);
  p.ovale(20, 6, 19, 17, POIL.ombre);
  p.ovale(21, 4.6, 18, 16, POIL.corps);
  p.ovale(2, 22, 15, 5.4, POIL.blanc);
  p.ovale(-4, -14, 10, 6.4, POIL.oreille);
}
export function dessinerTeteCouchee(p: Pinceau) {
  p.dans(13, -3, -0.35, 1, 1, () => p.boite(-4, -13, 7.4, 26, 3.7, '#E4572E'));
  p.dans(0, 0, 0, 1.12, 1.12, () => tete(p, true));
  p.dans(15, 12, 0, 1.2, 1.2, () => p.svg(ETOILE, '#F6C65B'));
}
/** La queue, sa base à zéro, vers la droite. */
export function dessinerQueue(p: Pinceau) {
  p.svg('M-4 -5.6C10 -9 24 -9 37 -3C41 0 38 5 33 4.6C22 4 10 7 -4 5.6Z', POIL.ombre);
  p.svg('M-4 -5.6C10 -9 24 -9 37 -3C39 -1 38 2 34 2C22 1.6 10 4 -4 3Z', POIL.corps);
  p.svg('M26 -7.4C30 -6.6 34 -5 37 -3C41 0 38 5 33 4.6C31 4.4 29 4.4 27 4.6C29 0 29 -4 26 -7.4Z', POIL.blanc);
}

/** Vélo de profil, tourné vers la gauche, en unités de la voiture : moyeux sur la ligne zéro, à ±27, roues de 18. */
export const ROUE = 18;
export const ENTRAXE = 27;
export const PEDALIER = { x: 4, y: 2 } as const;
export function dessinerRoue(p: Pinceau) {
  p.rond(0, 0, ROUE - 2, '#0B102655');
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * 2 * Math.PI;
    p.ligne(0, 0, 15.6 * Math.cos(a), 15.6 * Math.sin(a), '#A9B6DE', 0.5);
  }
  p.anneau(0, 0, 15.2, '#8FA3D9', 1);
  p.anneau(0, 0, ROUE - 1.3, '#F7EFDD', 2.6);
  // Le réflecteur : c'est lui qu'on voit tourner.
  p.boite(-2.6, -12.4, 5.2, 2.6, 1.2, '#F6C65B');
  p.rond(0, 0, 2.2, '#F7EFDD');
}
export function dessinerCadreDeVelo(p: Pinceau) {
  const [rouge, sombre] = ['#E4572E', '#B8402A'];
  p.trait('M27 0L4 2M27 0L10 -21', sombre, 2.1);
  p.trait('M-27 0C-24.6 -4 -21 -11 -19 -17', '#CFE2FF', 2.4);
  p.trait('M4 2L11.6 -26', rouge, 2.9);
  p.trait('M10.2 -21.4L-17.6 -22.6M4 2L-18.6 -16.4', rouge, 3.1);
  p.trait('M-19 -16L-16.6 -26', rouge, 3.4);
  p.trait('M9.4 -22.4L-16 -23.6', '#FF9A72', 0.8);
  // Guidon, selle et garde-boue.
  p.trait('M-16.6 -26L-15.6 -30.4C-18 -32.4 -23 -32 -24.4 -28.4', '#CFE2FF', 2);
  p.trait('M-23.4 -30.2C-24.4 -29 -24.6 -28 -24.4 -26.6', '#8A5930', 3);
  p.svg('M4 -29.4C8 -31.6 15 -32.6 20.4 -31.6C21.6 -29.4 20 -26.6 17 -26.8C12.4 -27 8 -27.8 4.4 -27.8C3.4 -28 3.2 -28.8 4 -29.4Z', '#8A5930');
  p.trait('M8.6 -8.4C10.6 -17.6 21 -23.6 32 -19.8C38 -17.6 43 -12.6 45.8 -7', rouge, 1.8);
  // Le panier d'osier, avec ses fleurs.
  p.rond(-31, -29.6, 3.1, '#F2A7A0');
  p.rond(-35.4, -30.6, 3.1, '#F6C65B');
  p.rond(-27, -30.6, 2.8, '#F7EFDD');
  p.svg('M-41 -29H-23.6L-26 -17.6H-38.6Z', '#C98A4E');
  p.trait('M-40 -25.4H-24.6M-39.4 -21.6H-25.4M-36.4 -28.4L-35.4 -18M-32.3 -28.4V-18M-28.2 -28.4L-29.2 -18', '#8A5930', 0.9);
  p.rond(4, 2, 4.6, '#F6C65B');
  p.rond(4, 2, 2.2, sombre);
}
export function dessinerManivelle(p: Pinceau) {
  p.ligne(0, 0, 8.4, 0, '#CFE2FF', 1.8);
  p.ligne(0, 0, -8.4, 0, '#CFE2FF', 1.8);
  p.boite(6, -1.5, 6, 3, 1.4, '#F7EFDD');
  p.boite(-12, -1.5, 6, 3, 1.4, '#F7EFDD');
}
/** Le crochet du râtelier qui tient le vélo : il s'allume et passe devant le tube. */
export function dessinerCrochet(p: Pinceau) {
  p.trait('M0 -10V-0.4C0 5 8 5 8 -0.4V-4', '#5E3A1C', 4.4);
  p.trait('M0 -10V-0.4C0 5 8 5 8 -0.4V-4', '#F6C65B', 2.8);
}
