import { PaintStyle, Skia, StrokeCap, TileMode, type SkCanvas, type SkPath, type SkPathBuilder } from '@shopify/react-native-skia';

import { hasard } from '../calculs';

/** Un plan se dessine sol à zéro, vers le haut en négatif, de -LARGE à +LARGE. */
export const LARGE = 350;
export const HAUT = 350;
/** Fenêtres d'un même lot : elles s'allument ensemble, dispersées sur tout le plan. */
export const LOTS = 7;

export interface Tons {
  corps: string;
  ombre: string;
  toit: string;
  clair: string;
  cuivre: string;
}

export const TONS: readonly [Tons, Tons, Tons] = [
  { corps: '#5A4A84', ombre: '#4E4077', toit: '#66548F', clair: '#7F6AA6', cuivre: '#5F7296' },
  { corps: '#343069', ombre: '#292656', toit: '#433D80', clair: '#6A62AE', cuivre: '#3E7F84' },
  { corps: '#171B42', ombre: '#101333', toit: '#222859', clair: '#434B8E', cuivre: '#2A6468' },
];

type Point = readonly [number, number];

/** Outils de dessin d'un plan : aplats en deux ou trois tons, et fenêtres rangées par lots. */
export class Crayon {
  readonly tirer: () => number;
  private readonly lots: SkPathBuilder[] = Array.from({ length: LOTS }, () => Skia.PathBuilder.Make());

  constructor(
    readonly toile: SkCanvas,
    readonly tons: Tons,
    graine: number,
  ) {
    this.tirer = hasard(graine);
  }

  private aplat(couleur: string) {
    const p = Skia.Paint();
    p.setAntiAlias(true);
    p.setColor(Skia.Color(couleur));
    return p;
  }

  forme(points: readonly Point[], couleur: string) {
    const t = Skia.PathBuilder.Make();
    points.forEach(([x, y], i) => (i ? t.lineTo(x, y) : t.moveTo(x, y)));
    this.toile.drawPath(t.close().build(), this.aplat(couleur));
  }

  svg(trace: string, couleur: string) {
    const t = Skia.Path.MakeFromSVGString(trace);
    if (t) this.toile.drawPath(t, this.aplat(couleur));
  }

  trait(trace: string, couleur: string, epaisseur: number) {
    const t = Skia.Path.MakeFromSVGString(trace);
    if (!t) return;
    const p = this.aplat(couleur);
    p.setStyle(PaintStyle.Stroke);
    p.setStrokeWidth(epaisseur);
    p.setStrokeCap(StrokeCap.Round);
    this.toile.drawPath(t, p);
  }

  rect(x: number, y: number, l: number, h: number, couleur: string) {
    this.toile.drawRect(Skia.XYWHRect(x, y, l, h), this.aplat(couleur));
  }

  rond(x: number, y: number, r: number, couleur: string) {
    this.toile.drawCircle(x, y, r, this.aplat(couleur));
  }

  /** Lampe : un point clair et son halo. */
  lampe(x: number, y: number, r: number, couleur = '#F6C65B') {
    this.halo(x, y, r, couleur);
    this.rond(x, y, r * 0.16, '#FFF3CF');
  }

  /** Lumière diffuse, sans point visible : un éclairage de façade. */
  halo(x: number, y: number, r: number, couleur = '#F6C65B') {
    const p = Skia.Paint();
    p.setShader(Skia.Shader.MakeRadialGradient({ x, y }, r, [Skia.Color(`${couleur}99`), Skia.Color(`${couleur}00`)], null, TileMode.Clamp));
    this.toile.drawCircle(x, y, r, p);
  }

  /** Bâtiment posé sur `base`, avec sa face à l'ombre à droite. */
  bloc(x: number, base: number, l: number, h: number, ombre = 0.28) {
    this.rect(x, base - h, l, h, this.tons.corps);
    if (ombre) this.rect(x + l * (1 - ombre), base - h, l * ombre, h, this.tons.ombre);
  }

  /** Corniche : un filet clair qui détache un étage. */
  filet(x: number, y: number, l: number, e = 1.4) {
    this.rect(x, y, l, e, this.tons.clair);
  }

  pignon(x: number, base: number, l: number, h: number, couleur = this.tons.toit) {
    this.forme([[x, base], [x + l / 2, base - h], [x + l, base]], couleur);
    this.forme([[x + l / 2, base - h], [x + l, base], [x + l * 0.6, base]], this.tons.ombre);
  }

  /** Coupole : `galbe` au-dessus de 1 la fait bulber. */
  coupole(cx: number, base: number, r: number, h: number, couleur = this.tons.cuivre, galbe = 1) {
    const g = r * galbe;
    this.svg(`M${cx - r} ${base}C${cx - g} ${base - h * 0.62} ${cx - r * 0.45} ${base - h * 0.96} ${cx} ${base - h}C${cx + r * 0.45} ${base - h * 0.96} ${cx + g} ${base - h * 0.62} ${cx + r} ${base}Z`, couleur);
    this.svg(`M${cx + r * 0.3} ${base}C${cx + g * 0.42} ${base - h * 0.6} ${cx + r * 0.25} ${base - h * 0.9} ${cx} ${base - h}C${cx + r * 0.45} ${base - h * 0.96} ${cx + g} ${base - h * 0.62} ${cx + r} ${base}Z`, `${this.tons.ombre}88`);
    this.trait(`M${cx - r * 0.45} ${base}C${cx - g * 0.5} ${base - h * 0.6} ${cx - r * 0.2} ${base - h * 0.9} ${cx} ${base - h}`, `${this.tons.clair}AA`, 1);
  }

  /** Lanternon et sa croix, au sommet d'une coupole. */
  lanternon(cx: number, base: number, l: number, h: number) {
    this.rect(cx - l / 2, base - h * 0.5, l, h * 0.5, this.tons.corps);
    this.coupole(cx, base - h * 0.5, l * 0.6, h * 0.26);
    this.trait(`M${cx} ${base - h * 0.74}V${base - h}M${cx - 2} ${base - h * 0.92}H${cx + 2}`, this.tons.clair, 1);
  }

  /** Flèche pointue de largeur `l`, sa moitié droite à l'ombre. */
  fleche(cx: number, base: number, l: number, h: number, couleur = this.tons.toit) {
    this.forme([[cx - l / 2, base], [cx, base - h], [cx + l / 2, base]], couleur);
    this.forme([[cx + l * 0.06, base], [cx, base - h], [cx + l / 2, base]], this.tons.ombre);
  }

  /** Statue debout sur son socle, `h` tout compris ; `sens` tourne son bras levé. */
  statue(cx: number, base: number, h: number, couleur = this.tons.clair, sens: 1 | -1 = 1) {
    const u = h / 10;
    this.rect(cx - 1.7 * u, base - 2.4 * u, 3.4 * u, 2.4 * u, couleur);
    this.forme([[cx - 1.5 * u, base - 2.4 * u], [cx - 1.1 * u, base - 7.8 * u], [cx + 1.1 * u, base - 7.8 * u], [cx + 1.5 * u, base - 2.4 * u]], couleur);
    this.rond(cx, base - 8.8 * u, 1.1 * u, couleur);
    this.trait(`M${cx + sens * 0.6 * u} ${base - 7 * u}L${cx + sens * 2.5 * u} ${base - 8.6 * u}`, couleur, 0.9 * u);
  }

  colonnes(x: number, base: number, l: number, h: number, nombre: number, epaisseur: number, couleur = this.tons.clair) {
    const pas = (l - epaisseur) / Math.max(1, nombre - 1);
    for (let i = 0; i < nombre; i += 1) this.rect(x + i * pas, base - h, epaisseur, h, couleur);
  }

  arbre(x: number, base: number, r: number) {
    this.rect(x - r * 0.09, base - r * 1.2, r * 0.18, r * 1.2, this.tons.ombre);
    this.rond(x, base - r * 1.6, r * 0.8, this.tons.ombre);
    this.rond(x - r * 0.45, base - r * 1.25, r * 0.6, this.tons.ombre);
    this.rond(x + r * 0.45, base - r * 1.3, r * 0.62, this.tons.ombre);
    this.rond(x - r * 0.2, base - r * 1.75, r * 0.42, this.tons.toit);
  }

  reverbere(x: number, base: number, h: number) {
    this.trait(`M${x} ${base}V${base - h}`, this.tons.clair, 1.6);
    this.lampe(x, base - h - 2, 15);
  }

  /** Une fenêtre : éteinte dans le dessin fixe, allumée par son lot. */
  fenetre(x: number, y: number, l: number, h: number, cintree = false, chance = 1) {
    this.rect(x, y, l, h, this.tons.ombre);
    if (this.tirer() > chance) return;
    const lot = this.lots[Math.floor(this.tirer() * LOTS)];
    if (!lot) return;
    if (cintree) lot.moveTo(x, y + h).lineTo(x, y + l / 2).quadTo(x + l / 2, y - l / 2, x + l, y + l / 2).lineTo(x + l, y + h).close();
    else lot.addRect(Skia.XYWHRect(x, y, l, h));
  }

  /** Façade percée de fenêtres régulières. */
  fenetres(x: number, base: number, l: number, h: number, colonnes: number, etages: number, options: { l?: number; h?: number; cintree?: boolean; chance?: number } = {}) {
    const pas = l / colonnes;
    const etage = h / etages;
    const lf = options.l ?? pas * 0.42;
    const hf = options.h ?? etage * 0.52;
    for (let j = 0; j < etages; j += 1) {
      for (let i = 0; i < colonnes; i += 1) {
        this.fenetre(x + pas * (i + 0.5) - lf / 2, base - h + etage * (j + 0.5) - hf / 2, lf, hf, options.cintree, options.chance ?? 0.72);
      }
    }
  }

  /** Immeuble ordinaire, avec ou sans toit brisé. */
  immeuble(x: number, base: number, l: number, h: number, toit: 'plat' | 'brise' | 'pente' = 'brise') {
    this.bloc(x, base, l, h, 0.2);
    if (toit === 'brise') {
      const t = Math.min(16, h * 0.24);
      this.forme([[x - 1, base - h], [x + 4, base - h - t], [x + l - 4, base - h - t], [x + l + 1, base - h]], this.tons.toit);
      this.rect(x + l * 0.2, base - h - t - 6, 4, 7, this.tons.ombre);
      this.rect(x + l * 0.7, base - h - t - 5, 5, 6, this.tons.ombre);
    } else if (toit === 'pente') this.pignon(x - 1, base - h, l + 2, Math.min(24, l * 0.4));
    this.filet(x, base - h, l);
    this.fenetres(x + 2, base - 5, l - 4, h - 9, Math.max(2, Math.round(l / 11)), Math.max(1, Math.round(h / 15)), { chance: 0.6 });
  }

  /** Rangée d'immeubles irréguliers entre deux abscisses. */
  rue(de: number, a: number, base: number, hMin: number, hMax: number, toits: readonly ('plat' | 'brise' | 'pente')[] = ['brise', 'pente']) {
    let x = de;
    while (x < a) {
      const l = 30 + this.tirer() * 26;
      this.immeuble(x, base, l, hMin + this.tirer() * (hMax - hMin), toits[Math.floor(this.tirer() * toits.length)]);
      x += l;
    }
  }

  /** Toits lointains : une ligne brisée, presque sans fenêtres ; `fin` l'arrête avant le bord, devant la mer. */
  toitsLointains(base: number, hMin: number, hMax: number, fin = LARGE) {
    let x = -LARGE;
    while (x < fin) {
      const l = 12 + this.tirer() * 24;
      const h = hMin + this.tirer() * (hMax - hMin);
      this.rect(x, base - h, l + 1, h, this.tons.corps);
      if (this.tirer() > 0.45) this.forme([[x, base - h], [x + l / 2, base - h - 7], [x + l, base - h]], this.tons.toit);
      if (this.tirer() > 0.35) this.fenetre(x + l * 0.4, base - h * 0.6, 2.2, 3);
      x += l;
    }
  }

  finir(): SkPath[] {
    return this.lots.map((l) => l.build());
  }
}
