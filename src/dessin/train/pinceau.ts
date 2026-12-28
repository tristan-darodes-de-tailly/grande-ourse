import { PaintStyle, Skia, StrokeCap, type SkCanvas, type SkFont, type SkPicture } from '@shopify/react-native-skia';

import { Crayon, TONS } from '../villes/crayon';

/** Le crayon des villes, avec ce qu'il faut en plus pour des objets : coins ronds, ovales, contours et chiffres. */
export class Pinceau extends Crayon {
  constructor(toile: SkCanvas, graine = 7) {
    super(toile, TONS[2], graine);
  }

  private encre(couleur: string, contour = 0) {
    const p = Skia.Paint();
    p.setAntiAlias(true);
    p.setColor(Skia.Color(couleur));
    if (contour) {
      p.setStyle(PaintStyle.Stroke);
      p.setStrokeWidth(contour);
      p.setStrokeCap(StrokeCap.Round);
    }
    return p;
  }

  /** Rectangle à coins ronds ; `contour` en donne l'épaisseur du trait au lieu de le remplir. */
  boite(x: number, y: number, l: number, h: number, r: number, couleur: string, contour = 0) {
    this.toile.drawRRect(Skia.RRectXY(Skia.XYWHRect(x, y, l, h), r, r), this.encre(couleur, contour));
  }

  ovale(cx: number, cy: number, rx: number, ry: number, couleur: string) {
    this.toile.drawOval(Skia.XYWHRect(cx - rx, cy - ry, 2 * rx, 2 * ry), this.encre(couleur));
  }

  anneau(cx: number, cy: number, r: number, couleur: string, epaisseur: number) {
    this.toile.drawCircle(cx, cy, r, this.encre(couleur, epaisseur));
  }

  ligne(x1: number, y1: number, x2: number, y2: number, couleur: string, epaisseur: number) {
    this.toile.drawLine(x1, y1, x2, y2, this.encre(couleur, epaisseur));
  }

  /** Texte centré sur (cx, base). */
  mot(texte: string, cx: number, base: number, police: SkFont, couleur: string) {
    this.toile.drawText(texte, cx - police.getTextWidth(texte) / 2, base, this.encre(couleur), police);
  }

  /** Dessine dans un repère déplacé, tourné (radians) et agrandi. */
  dans(x: number, y: number, angle: number, sx: number, sy: number, dessin: () => void) {
    this.toile.save();
    this.toile.translate(x, y);
    this.toile.rotate((angle * 180) / Math.PI, 0, 0);
    this.toile.scale(sx, sy);
    dessin();
    this.toile.restore();
  }
}

/** Enregistre un dessin fixe, qu'on rejoue ensuite d'un bloc. */
export function enregistrer(x: number, y: number, l: number, h: number, dessin: (p: Pinceau) => void, graine = 7): SkPicture {
  const enregistreur = Skia.PictureRecorder();
  dessin(new Pinceau(enregistreur.beginRecording(Skia.XYWHRect(x, y, l, h)), graine));
  return enregistreur.finishRecordingAsPicture();
}
