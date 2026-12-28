import { BlendMode, PaintStyle, Skia, StrokeJoin, TileMode, type SkCanvas, type SkImage } from '@shopify/react-native-skia';
import { makeMutable } from 'react-native-reanimated';

import { CADRE, CONTOUR, FRONTIERES, LUEURS } from '@/donnees/europe';
import { couleurs, voile } from '@/theme/couleurs';

import { mettreEnImage } from './images';

/** Pixels par kilomètre : à la distance de voyage, un pixel de l'image vaut à peu près un pixel de l'écran. */
const FINESSE = 0.86;

export const imageDeCarte = makeMutable<SkImage | null>(null);

function trait(couleur: string, epaisseur: number) {
  const p = Skia.Paint();
  p.setAntiAlias(true);
  p.setStyle(PaintStyle.Stroke);
  p.setStrokeJoin(StrokeJoin.Round);
  p.setStrokeWidth(epaisseur);
  p.setColor(Skia.Color(couleur));
  return p;
}

/** Le cadre s'efface dans la nuit sur ses quatre bords : la carte n'a pas de bord visible, même vue de loin. */
function estomperLesBords(toile: SkCanvas) {
  const { largeur: l, hauteur: h } = CADRE;
  const m = 400;
  const bords = [
    [0, 0, m, 0, 0, 0, m, h],
    [l, 0, l - m, 0, l - m, 0, m, h],
    [0, 0, 0, m, 0, 0, l, m],
    [0, h, 0, h - m, 0, h - m, l, m],
  ] as const;
  for (const [x1, y1, x2, y2, x, y, w, hh] of bords) {
    const p = Skia.Paint();
    p.setBlendMode(BlendMode.DstOut);
    p.setShader(Skia.Shader.MakeLinearGradient({ x: x1, y: y1 }, { x: x2, y: y2 }, [Skia.Color('#000000FF'), Skia.Color('#00000000')], null, TileMode.Clamp));
    toile.drawRect(Skia.XYWHRect(x, y, w, hh), p);
  }
}

function dessiner() {
  const contour = Skia.Path.MakeFromSVGString(CONTOUR);
  const frontieres = Skia.Path.MakeFromSVGString(FRONTIERES);
  if (!contour || !frontieres) throw new Error('Carte : tracé illisible');
  const l = CADRE.largeur * FINESSE;
  const h = CADRE.hauteur * FINESSE;
  const enregistreur = Skia.PictureRecorder();
  const toile = enregistreur.beginRecording(Skia.XYWHRect(0, 0, l, h));
  toile.scale(FINESSE, FINESSE);
  // Hauts-fonds : la côte luit de plus en plus faiblement vers le large.
  for (const [epaisseur, opacite] of [[70, 0.07], [40, 0.09], [18, 0.14]] as const) toile.drawPath(contour, trait(voile('#3D5BB8', opacite), epaisseur));
  const terre = Skia.Paint();
  terre.setAntiAlias(true);
  terre.setShader(
    Skia.Shader.MakeLinearGradient({ x: 700, y: 500 }, { x: 2500, y: 2900 }, [Skia.Color('#25376F'), Skia.Color('#1F2D62'), Skia.Color('#2C2A5E')], [0, 0.55, 1], TileMode.Clamp),
  );
  toile.drawPath(contour, terre);
  toile.drawPath(frontieres, trait(voile(couleurs.acier, 0.2), 2.4));
  toile.drawPath(contour, trait(voile(couleurs.acier, 0.75), 2.6));
  for (const [x, y, force] of LUEURS) {
    const r = 10 + force * 11;
    const halo = Skia.Paint();
    halo.setBlendMode(BlendMode.Screen);
    halo.setShader(Skia.Shader.MakeRadialGradient({ x, y }, r, [Skia.Color(voile(couleurs.or, 0.2 + force * 0.09)), Skia.Color(voile(couleurs.or, 0))], null, TileMode.Clamp));
    toile.drawCircle(x, y, r, halo);
    const coeur = Skia.Paint();
    coeur.setAntiAlias(true);
    coeur.setColor(Skia.Color(voile(couleurs.lueur, 0.45 + force * 0.12)));
    toile.drawCircle(x, y, 1.6 + force * 0.9, coeur);
  }
  estomperLesBords(toile);
  return { dessin: enregistreur.finishRecordingAsPicture(), l, h };
}

let demandee = false;
/** À appeler une fois au lancement : l'image sert ensuite à toutes les venues sur la carte. */
export function preparerLaCarte() {
  if (demandee) return;
  demandee = true;
  const { dessin, l, h } = dessiner();
  mettreEnImage(imageDeCarte, dessin, l, h);
}
