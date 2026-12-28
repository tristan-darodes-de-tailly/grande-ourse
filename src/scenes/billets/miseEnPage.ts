import { borner, doux, melanger, partie } from '@/dessin/calculs';

/** Où se posent la poche, la pile et le billet sorti, sur un écran donné. */
export interface Disposition {
  largeurBillet: number;
  hauteurBillet: number;
  x: number;
  /** Haut de la zone de la pile ; au-dessus, l'en-tête. */
  tete: number;
  /** Ce qu'on voit d'un billet derrière celui qui le recouvre : le bandeau et le trajet. */
  bande: number;
  /** Bord de la poche : au repos, puis quand un billet est sorti. */
  poche: number;
  pocheBasse: number;
  /** Haut du billet du dessus. */
  devant: number;
  sortiY: number;
  boutonsY: number;
  /** De combien la pile peut défiler pour montrer les plus anciens. */
  course: number;
}

const BOUTONS = 54;

export function disposer(largeur: number, hauteur: number, haut: number, bas: number, nombre: number): Disposition {
  const tete = haut + 66;
  const libre = hauteur - bas - tete - BOUTONS - 26 - 128;
  const largeurBillet = Math.floor(Math.min(320, largeur - 56, (libre * 300) / 440));
  const hauteurBillet = (largeurBillet * 440) / 300;
  const k = largeurBillet / 300;
  const poche = hauteur - bas - 178;
  const boutonsY = tete + hauteurBillet + 14;
  const bande = 116 * k;
  const devant = poche - 196 * k;
  return {
    largeurBillet,
    hauteurBillet,
    x: (largeur - largeurBillet) / 2,
    tete,
    bande,
    poche,
    pocheBasse: Math.max(poche + 30, boutonsY + BOUTONS + 44),
    devant,
    sortiY: tete,
    boutonsY,
    course: Math.max(0, (nombre - 1) * bande - (devant - tete)),
  };
}

/** Ordonnée d'un billet de la pile. Les plus anciens se serrent en haut : il n'en dépasse que la tranche. */
export function hauteurDansLaPile(rang: number, defil: number, ecart: number, d: Disposition): number {
  'worklet';
  const y = d.devant - rang * d.bande * ecart + defil;
  return y >= d.tete ? y : d.tete - 7 * Math.min(3, (d.tete - y) / d.bande);
}

/** Vrai tant que le billet, ou sa tranche, se voit. */
export function visible(rang: number, defil: number, d: Disposition): boolean {
  'worklet';
  return (d.tete - (d.devant - rang * d.bande + defil)) / d.bande < 3.6;
}

/** Le billet sous ce point, le plus récent d'abord puisqu'il est devant ; -1 s'il n'y en a pas. */
export function billetTouche(x: number, y: number, nombre: number, defil: number, d: Disposition): number {
  'worklet';
  if (x < d.x || x > d.x + d.largeurBillet || y > d.poche) return -1;
  for (let i = 0; i < nombre; i += 1) {
    const h = hauteurDansLaPile(i, defil, 1, d);
    if (y >= h && y <= h + d.hauteurBillet) return i;
  }
  return -1;
}

export interface Pose {
  x: number;
  y: number;
  angle: number;
  taille: number;
}

const travers = (rang: number) => {
  'worklet';
  return ((rang * 7 + 3) % 5) - 2;
};

/** Pose d'un billet : dans la pile, hors de la pile (`sorti`), ou s'écartant pour en laisser sortir un autre. */
export function poser(rang: number, choisi: number, sorti: number, defil: number, ecart: number, d: Disposition): Pose {
  'worklet';
  const base = hauteurDansLaPile(rang, defil, ecart, d);
  const biais = travers(rang);
  if (choisi < 0 || sorti === 0) return { x: d.x + biais * 2.4, y: base, angle: biais * 0.7, taille: 1 };
  if (rang === choisi) {
    const arc = Math.sin(Math.PI * borner(sorti));
    return { x: d.x + biais * 2.4 * (1 - sorti), y: melanger(base, d.sortiY, sorti) - 46 * arc, angle: biais * 0.7 * (1 - sorti) + 5 * arc * (biais < 0 ? -1 : 1), taille: 1 + 0.05 * arc };
  }
  // Ceux de devant partent d'un côté, ceux de derrière de l'autre, puis tous s'enfoncent dans la poche.
  const cote = rang < choisi ? 1 : -1;
  const loin = Math.min(4, Math.abs(rang - choisi)) - 1;
  const t = partie(sorti, 0.05 * loin, 0.8 + 0.05 * loin);
  const ventre = Math.sin(Math.PI * t);
  return {
    x: d.x + biais * 2.4 + cote * 38 * ventre,
    y: melanger(base, d.pocheBasse - 16 - (rang % 3) * 7, doux(t)),
    angle: biais * 0.7 + cote * 9 * ventre + biais * 0.9 * t,
    taille: 1 - 0.05 * t,
  };
}
