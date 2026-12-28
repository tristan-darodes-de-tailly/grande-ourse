import { Skia, type SkPath } from '@shopify/react-native-skia';

import type { Pinceau } from '../train/pinceau';

/** Quatre voyageurs vus de profil, tournés vers la droite, les pieds à zéro. Jambes, bras et valise bougent à part. */
export interface Allure {
  /** Hauteur de la hanche, d'où partent les jambes. */
  hanche: number;
  /** Épaule du bras qui porte la valise. */
  epaule: { x: number; y: number };
  bras: number;
  pantalon: string;
  pantalonLoin: string;
  manche: string;
  corps: (p: Pinceau) => void;
  valise: (p: Pinceau) => void;
  /** Demi-largeur de la valise : la distance où elle se pose. */
  largeurDeValise: number;
}

const trace = (svg: string): SkPath => Skia.Path.MakeFromSVGString(svg) ?? Skia.Path.Make();

/** Jambe d'une longueur donnée, hanche à zéro, chaussure comprise. */
export function jambe(longueur: number): { jambe: SkPath; pied: SkPath } {
  const l = longueur;
  return { jambe: trace(`M-6 -4H6L4.6 ${l - 3}H-4.4Z`), pied: trace(`M-5 ${l - 5}H4C7 ${l - 4} 11 ${l - 3} 12 ${l}H-5Z`) };
}
/** Bras légèrement plié, épaule à zéro. */
export const bras = (longueur: number): SkPath => trace(`M-4.4 0C-4.4 -5 4.4 -5 4.4 0L4 ${longueur - 4}C4 ${longueur + 1} -3 ${longueur + 1} -3.2 ${longueur - 4}Z`);

function valiseDroite(l: number, h: number, corps: string, sombre: string, ferrure: string) {
  return (p: Pinceau) => {
    p.svg(`M-7 ${-h}V${-h - 6}C-7 ${-h - 9} 7 ${-h - 9} 7 ${-h - 6}V${-h}H4V${-h - 5}H-4V${-h}Z`, sombre);
    p.boite(-l / 2, -h, l, h, 4, corps);
    p.boite(-l / 2, -h * 0.34, l, h * 0.34, 4, sombre);
    p.rect(-l / 2 + 5, -h, 3.4, h, ferrure);
    p.rect(l / 2 - 8.4, -h, 3.4, h, ferrure);
  };
}

export const ALLURES: readonly [Allure, Allure, Allure, Allure] = [
  {
    // Manteau rouge, béret moutarde.
    hanche: 48,
    epaule: { x: 1, y: -88 },
    bras: 38,
    pantalon: '#2B2F5E',
    pantalonLoin: '#1F234B',
    manche: '#B8402A',
    largeurDeValise: 17,
    corps: (p) => {
      p.svg('M-10 -92C-6 -99 7 -99 11 -92L19 -36C8 -31 -11 -31 -19 -36Z', '#E4572E');
      p.svg('M-10 -92C-13 -72 -17 -52 -19 -36C-15 -34 -11 -33 -7 -32.4L-3 -95Z', '#C2442A');
      p.rond(9, -66, 1.8, '#F6C65B');
      p.rond(11, -54, 1.8, '#F6C65B');
      p.svg('M-9 -97C-2 -91 6 -91 11 -96L12 -90C5 -85 -4 -85 -10 -90Z', '#F7EFDD');
      p.svg('M-9 -92L-17 -72L-11 -70L-4 -89Z', '#E2D3B4');
      p.rect(-3, -103, 8, 10, '#E9B08E');
      p.ovale(2, -111, 10.5, 11.5, '#F2BE9C');
      p.svg('M-12 -98C-16 -114 -8 -124 3 -123C10 -122 12 -118 11 -115C4 -116 0 -113 -1 -106C-2 -100 -6 -96 -12 -98Z', '#5A2F28');
      p.svg('M-13 -117C-13 -127 6 -132 14 -121C10 -117 -4 -115 -13 -117Z', '#F6C65B');
      p.rond(1, -128, 1.8, '#F6C65B');
    },
    valise: valiseDroite(34, 25, '#2F8F8B', '#236E6D', '#F6C65B'),
  },
  {
    // Grand, barbu, sac au dos.
    hanche: 57,
    epaule: { x: 1, y: -101 },
    bras: 43,
    pantalon: '#8A6A44',
    pantalonLoin: '#6B5132',
    manche: '#2C5E9E',
    largeurDeValise: 15,
    corps: (p) => {
      p.boite(-29, -108, 20, 42, 8, '#2F6B52');
      p.boite(-29, -84, 16, 18, 6, '#3F8A6A');
      p.boite(-27, -115, 17, 9, 4.5, '#F2A7A0');
      p.svg('M-11 -106C-6 -113 7 -113 12 -106L13 -54H-12Z', '#3E7CC9');
      p.svg('M-11 -106L-12 -54H-4L-3 -110Z', '#2F63A6');
      p.svg('M4 -108L-7 -82L-3 -80L9 -106Z', '#235040');
      p.rect(-3, -118, 9, 11, '#C98E68');
      p.ovale(2, -127, 10.5, 12, '#DDA27A');
      p.svg('M-8 -126C-8 -114 -2 -110 4 -110C11 -111 13 -118 12 -124C8 -121 2 -121 0 -128Z', '#4A2E22');
      p.svg('M-10 -127C-11 -142 13 -143 13 -128C6 -131 -3 -131 -10 -127Z', '#E4572E');
      p.boite(-11, -131, 25, 5, 2.5, '#C2442A');
    },
    valise: valiseDroite(28, 34, '#A9713F', '#8A5930', '#F7EFDD'),
  },
  {
    // Long manteau vert, chapeau, moustache blanche.
    hanche: 46,
    epaule: { x: 0, y: -92 },
    bras: 39,
    pantalon: '#4A4470',
    pantalonLoin: '#38335A',
    manche: '#2F6E64',
    largeurDeValise: 19,
    corps: (p) => {
      p.svg('M-12 -97C-6 -104 8 -103 12 -95L17 -30C6 -26 -12 -26 -17 -30Z', '#3F9485');
      p.svg('M-12 -97L-17 -30C-13 -28 -9 -27.4 -5 -27L-3 -100Z', '#2F7468');
      p.rect(-15, -66, 30, 4.6, '#235449');
      p.svg('M-4 -101L6 -84L10 -99Z', '#F7EFDD');
      p.rect(-3, -108, 8, 10, '#E3AE92');
      p.ovale(2, -115, 10, 11, '#F0C3A6');
      p.svg('M3 -110C8 -113 13 -111 14 -107C10 -106 6 -106 3 -107Z', '#F4F1EA');
      p.svg('M-9 -120C-11 -112 -8 -107 -5 -107C-5 -112 -3 -116 -2 -120Z', '#E9E4DA');
      p.svg('M-17 -119C-8 -115 12 -115 20 -120C14 -122 11 -122 10 -124C10 -134 -6 -135 -8 -124C-10 -122 -13 -121 -17 -119Z', '#6B4A8A');
      p.svg('M-8.4 -122C-3 -119 6 -119 10.4 -122L10.2 -126C5 -123.4 -3 -123.4 -8 -126Z', '#F6C65B');
    },
    valise: valiseDroite(38, 27, '#9C3F57', '#7A2F45', '#E8B53C'),
  },
  {
    // Une enfant en ciré jaune ; son ballon étoile est dessiné à part.
    hanche: 27,
    epaule: { x: 0, y: -52 },
    bras: 22,
    pantalon: '#3E63B4',
    pantalonLoin: '#2F4A8F',
    manche: '#D9A233',
    largeurDeValise: 12,
    corps: (p) => {
      p.svg('M-9 -56C-5 -61 6 -61 9 -56L15 -20C5 -16 -8 -16 -14 -20Z', '#F6C65B');
      p.svg('M-9 -56L-14 -20C-11 -18.6 -8 -18 -5 -17.6L-2 -59Z', '#DBA63A');
      p.rond(6, -42, 1.6, '#FFF3CF');
      p.rond(8, -33, 1.6, '#FFF3CF');
      p.ovale(1, -69, 10.5, 11, '#D99A72');
      p.svg('M-10 -60C-15 -74 -8 -82 2 -82C9 -82 12 -77 12 -73C5 -75 0 -73 -1 -67C-3 -61 -6 -59 -10 -60Z', '#2B1D2A');
      p.rond(-11, -80, 5.6, '#2B1D2A');
      p.rond(-8, -78, 2, '#E4572E');
    },
    valise: valiseDroite(23, 19, '#E4572E', '#B8402A', '#FFF3CF'),
  },
];

/** Le ballon de l'enfant : une étoile, le bout de sa ficelle à zéro. */
export function dessinerBallon(p: Pinceau) {
  p.trait('M0 0C5 -16 -4 -30 0 -48', '#F7EFDD', 1.1);
  const points: [number, number][] = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 8.5 : 18;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    return [Math.cos(a) * r, -64 + Math.sin(a) * r];
  });
  p.forme(points, '#F6C65B');
  p.rond(-4, -68, 3, '#FFF3CF');
}
