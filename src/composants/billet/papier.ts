import { FillType, PathOp, Skia, type SkPath } from '@shopify/react-native-skia';
import { encode } from 'uqr';

/** Le billet se dessine sur un gabarit fixe, agrandi ou réduit d'un bloc à la largeur demandée. */
export const GABARIT = { largeur: 300, hauteur: 440, souche: 136, bandeau: 60 } as const;
/** Ordonnée de la perforation : au-dessous, la souche, qui entre dans le composteur. */
export const PERFORATION = GABARIT.hauteur - GABARIT.souche;

/** Le code à scanner et le poinçon, dans la souche. */
export const CODE = { x: 16, y: PERFORATION + 15, cote: 106 } as const;
export const TROU = { x: 145, y: GABARIT.hauteur - 21, r: 10 } as const;
/** Centre et diamètre du tampon dateur. */
export const TAMPON = { x: 222, y: PERFORATION + 62, diametre: 102 } as const;

export const hauteurDuBillet = (largeur: number) => (largeur * GABARIT.hauteur) / GABARIT.largeur;

/** Une étoile à cinq branches : la forme du poinçon, et celle des confettis qu'il découpe. */
export function etoile(x: number, y: number, r: number): SkPath {
  const t = Skia.PathBuilder.Make();
  for (let i = 0; i < 10; i += 1) {
    const rayon = i % 2 ? r * 0.46 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const [px, py] = [x + rayon * Math.cos(a), y + rayon * Math.sin(a)];
    if (i) t.lineTo(px, py);
    else t.moveTo(px, py);
  }
  return t.close().build();
}

function decouper(papier: SkPath, morceau: SkPath): SkPath {
  return Skia.Path.MakeFromOp(papier, morceau, PathOp.Difference) ?? papier;
}

/** Le contour : coins ronds, deux encoches au bout de la perforation. */
const VIERGE = (() => {
  const { largeur, hauteur } = GABARIT;
  const encoches = Skia.PathBuilder.Make().addCircle(0, PERFORATION, 8).addCircle(largeur, PERFORATION, 8).build();
  return decouper(Skia.Path.RRect(Skia.RRectXY(Skia.XYWHRect(0, 0, largeur, hauteur), 10, 10)), encoches);
})();
const POINCONNE = decouper(VIERGE, etoile(TROU.x, TROU.y, TROU.r));

export const papier = (poinconne: boolean) => (poinconne ? POINCONNE : VIERGE);

/** Filets de sûreté, comme sur les titres imprimés : de fines ondes, à peine plus foncées que le papier. */
export const GUILLOCHE = (() => {
  const t = Skia.PathBuilder.Make();
  for (let y = GABARIT.bandeau + 10; y < GABARIT.hauteur; y += 9) {
    t.moveTo(0, y);
    for (let x = 0; x < GABARIT.largeur; x += 50) t.quadTo(x + 12.5, y - 7, x + 25, y).quadTo(x + 37.5, y + 7, x + 50, y);
  }
  return t.build();
})();

export const POINTILLES = (() => {
  const t = Skia.PathBuilder.Make();
  for (let x = 14; x < GABARIT.largeur - 12; x += 9) t.addRect(Skia.XYWHRect(x, PERFORATION - 0.8, 5, 1.6));
  return t.build();
})();

/** Les sept étoiles du bandeau, et le trait qui les relie. */
const OURSE = [[14, 23], [28, 18], [39, 24], [51, 29], [54, 42], [73, 42], [76, 26]] as const;
export const ETOILES = OURSE.reduce((t, [x, y], i) => t.addCircle(x, y, i % 3 ? 2 : 2.5), Skia.PathBuilder.Make()).build();
export const CHARIOT = OURSE.reduce((t, [x, y], i) => (i ? t.lineTo(x, y) : t.moveTo(x, y)), Skia.PathBuilder.Make()).lineTo(51, 29).build();

/** Les cases noires du code, dans un seul tracé. Les cases voisines d'une ligne se fondent en un trait : pas de liseré entre elles. */
export function casesDuCode(texte: string): SkPath {
  const { data, size } = encode(texte, { ecc: 'M', border: 0 });
  const pas = CODE.cote / size;
  const t = Skia.PathBuilder.Make().setFillType(FillType.Winding);
  data.forEach((ligne, j) => {
    let debut = -1;
    for (let i = 0; i <= size; i += 1) {
      const noire = i < size && ligne[i] === true;
      if (noire && debut < 0) debut = i;
      if (!noire && debut >= 0) {
        t.addRect(Skia.XYWHRect(CODE.x + debut * pas, CODE.y + j * pas, (i - debut) * pas, pas + 0.06));
        debut = -1;
      }
    }
  });
  return t.build();
}

export const BANDEAU = Skia.Path.Rect(Skia.XYWHRect(0, 0, GABARIT.largeur, GABARIT.bandeau));
/** Le code a besoin d'une marge claire tout autour pour être lu. */
export const FOND_DU_CODE = Skia.Path.Rect(Skia.XYWHRect(CODE.x - 7, CODE.y - 7, CODE.cote + 14, CODE.cote + 14));
/** Avant le compostage : un cadre en pointillés, à la place du code. */
const CADRE = Skia.Path.RRect(Skia.RRectXY(Skia.XYWHRect(CODE.x, CODE.y, CODE.cote, CODE.cote), 6, 6));
export const ATTENTE = Skia.Path.Dash(CADRE, 6, 5, 0) ?? CADRE;
