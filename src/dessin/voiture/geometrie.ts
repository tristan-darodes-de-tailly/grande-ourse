import { borner } from '@/dessin/calculs';
import type { Confort } from '@/domaine/destinations';
import { planDeVoiture, type Position } from '@/domaine/voitures';

/**
 * Géométrie de la voiture vue de dessus, sans rien dessiner : où sont les places, les tablettes, le râtelier à vélos,
 * et comment la caméra les cadre. La voiture est debout, l'avant du train en haut, son coin haut gauche en (0, 0).
 */
export const LARGE = 300;
export const LONG = 640;
/** Soufflet entre deux voitures. */
export const SOUFFLET = 34;
export const PAS = LONG + SOUFFLET;
export const PAROI = 8;
/** Les compartiments vont de DEBUT à FIN ; après, le bout de la voiture et son râtelier. */
export const DEBUT = 34;
export const FIN = 562;
/** Largeur d'un compartiment, de la fenêtre au couloir. */
export const FOND = 232;

export interface Cadre {
  x: number;
  y: number;
  l: number;
  h: number;
}
export interface Point {
  x: number;
  y: number;
}

/** Rang des voitures dans le train, de l'avant vers l'arrière. */
export const RANGS: Record<Confort, number> = { siege: 0, couchette: 1, cabine: 2 };
export const CONFORTS: readonly Confort[] = ['siege', 'couchette', 'cabine'];
/** Haut de la voiture de ce confort dans le repère du train. */
export const hautDeVoiture = (confort: Confort) => RANGS[confort] * PAS;

export interface Lieu {
  numero: number;
  compartiment: number;
  position: Position;
  /** Le lit ou le siège. */
  cadre: Cadre;
  /**
   * Passe du repère du lit (100 de la tête aux pieds, 40 de large, tête à gauche) à celui de la voiture :
   * translation, rotation en radians, puis échelles.
   */
  lit: { x: number; y: number; angle: number; sx: number; sy: number };
  /** Centre de l'oreiller. */
  oreiller: Point;
  /** Sol libre au pied de la place : un panier de chien y tient. */
  pied: Point;
  /** Bord de la place d'où une valise glisse dessous. */
  dessous: Point;
  /** La tablette la plus proche. */
  tablette: Cadre;
}

/** Hauteur d'un compartiment, cloison comprise. */
export const pasDeCompartiment = (confort: Confort) => (FIN - DEBUT) / planDeVoiture(confort).compartiments.length;

export function cadreDeCompartiment(confort: Confort, numero: number): Cadre {
  const pas = pasDeCompartiment(confort);
  return { x: PAROI, y: DEBUT + (numero - 1) * pas, l: confort === 'siege' ? LARGE - 2 * PAROI : FOND, h: pas };
}

const LIT = { couchette: { l: 104, h: 32 }, cabine: { l: 104, h: 42 } } as const;
const SIEGE = { l: 60, h: 50 };

function lieuDuSiege(c: Cadre, numero: number, compartiment: number, position: Position, cote: 'gauche' | 'droite'): Lieu {
  const x = c.x + (cote === 'droite' ? c.l - SIEGE.l - 4 : position === 'fenetre' ? 4 : 68);
  const cadre = { x, y: c.y + 14, ...SIEGE };
  return {
    numero,
    compartiment,
    position,
    cadre,
    lit: { x, y: cadre.y + cadre.h, angle: -Math.PI / 2, sx: SIEGE.h / 100, sy: SIEGE.l / 40 },
    oreiller: { x: x + SIEGE.l / 2, y: cadre.y + SIEGE.h * 0.84 },
    pied: { x: cote === 'droite' ? c.x + 190 : c.x + 160, y: c.y + 40 },
    dessous: { x: x + SIEGE.l / 2, y: cadre.y },
    tablette: { x: x + 10, y: c.y + 1, l: SIEGE.l - 20, h: 15 },
  };
}

function lieuDuLit(confort: 'couchette' | 'cabine', c: Cadre, numero: number, compartiment: number, position: Position, cote: 'gauche' | 'droite'): Lieu {
  const { l, h } = LIT[confort];
  const interieur = c.h - 4;
  const x = c.x + (position === 'bas' ? 5 : 123);
  const y = cote === 'gauche' ? c.y + 2 : c.y + interieur - h - 2;
  const milieu = confort === 'cabine' ? c.y + 74 : c.y + interieur / 2;
  return {
    numero,
    compartiment,
    position,
    cadre: { x, y, l, h },
    lit: { x, y, angle: 0, sx: l / 100, sy: h / 40 },
    oreiller: { x: x + 13 * (l / 100), y: y + h / 2 },
    pied: { x: x + l - 16, y: milieu },
    dessous: { x: x + l * 0.55, y: cote === 'gauche' ? y + h : y },
    tablette: confort === 'cabine' ? { x: c.x, y: c.y + 50, l: 42, h: 24 } : { x: c.x, y: milieu - 9, l: 26, h: 18 },
  };
}

const LIEUX = Object.fromEntries(
  CONFORTS.map((confort) => [
    confort,
    planDeVoiture(confort).compartiments.flatMap(({ numero, places }) => {
      const c = cadreDeCompartiment(confort, numero);
      return places.map((p) =>
        confort === 'siege' ? lieuDuSiege(c, p.numero, numero, p.position, p.cote) : lieuDuLit(confort, c, p.numero, numero, p.position, p.cote),
      );
    }),
  ]),
) as unknown as Record<Confort, readonly Lieu[]>;

/** Toutes les places d'une voiture, dans l'ordre des numéros. */
export const lieuxDe = (confort: Confort): readonly Lieu[] => LIEUX[confort];
export const lieuDe = (confort: Confort, numero: number): Lieu | undefined => LIEUX[confort].find((l) => l.numero === numero);

/** Le râtelier à vélos, au bout de chaque voiture. */
export const RATELIER: Cadre = { x: 24, y: 574, l: 176, h: 50 };

/** La place que désigne un point de la voiture : la plus proche dans son compartiment, sinon rien. */
export function placeSous(confort: Confort, x: number, y: number): number | null {
  let trouvee: number | null = null;
  let proche = 30;
  for (const { numero, cadre } of LIEUX[confort]) {
    const dx = Math.max(cadre.x - x, 0, x - cadre.x - cadre.l);
    const dy = Math.max(cadre.y - y, 0, y - cadre.y - cadre.h);
    const d = Math.hypot(dx, dy);
    if (d < proche) {
      proche = d;
      trouvee = numero;
    }
  }
  return trouvee;
}

/** La partie de l'écran que ni l'en-tête ni le panneau du bas ne couvrent. */
export interface Zone {
  largeur: number;
  haut: number;
  bas: number;
}
/** Point du train placé au centre de la zone, et grossissement. */
export interface Vue {
  x: number;
  y: number;
  zoom: number;
}

/** Grossissement d'une place seule, par rapport à la voiture entière. */
export const GROS_PLAN = 2.7;
/** En dessous, les places seraient trop petites pour le doigt : la voiture dépasse alors de l'écran et se fait glisser. */
const ZOOM_MINIMAL = 0.8;

export function zoomEntier({ largeur, haut, bas }: Zone): number {
  return Math.max(ZOOM_MINIMAL, Math.min((bas - haut - 12) / LONG, (largeur - 36) / LARGE));
}

/** Le cadre qui réunit plusieurs places. */
export function reunir(cadres: readonly Cadre[]): Cadre {
  const x = Math.min(...cadres.map((c) => c.x));
  const y = Math.min(...cadres.map((c) => c.y));
  return { x, y, l: Math.max(...cadres.map((c) => c.x + c.l)) - x, h: Math.max(...cadres.map((c) => c.y + c.h)) - y };
}

/** Garde la voiture à l'écran : le centre de la vue ne s'approche pas trop de ses bords. */
export function retenir(vue: Vue, confort: Confort, zone: Zone): Vue {
  const haut = hautDeVoiture(confort);
  const demiL = zone.largeur / 2 / vue.zoom;
  const demiH = (zone.bas - zone.haut) / 2 / vue.zoom;
  const marge = 14;
  const entre = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : borner(v, a, b));
  return { x: entre(vue.x, demiL - marge, LARGE - demiL + marge), y: haut + entre(vue.y - haut, demiH - marge, LONG - demiH + marge), zoom: vue.zoom };
}

/** Cadre un endroit de la voiture (une place, le râtelier) sans dépasser le gros plan. */
export function cadrerSur(confort: Confort, cadre: Cadre, zone: Zone, grosPlan = GROS_PLAN): Vue {
  const zoom = Math.min(zoomEntier(zone) * grosPlan, (zone.largeur - 28) / cadre.l, (zone.bas - zone.haut - 28) / cadre.h);
  return retenir({ x: cadre.x + cadre.l / 2, y: hautDeVoiture(confort) + cadre.y + cadre.h / 2, zoom: Math.max(zoomEntier(zone), zoom) }, confort, zone);
}

/** Le cadrage qui se déduit de la réservation : la voiture entière, ou les places choisies toutes ensemble. */
export function cadrer(confort: Confort, places: readonly number[], zone: Zone): Vue {
  const cadres = places.flatMap((n) => lieuDe(confort, n)?.cadre ?? []);
  if (cadres.length === 0) return retenir({ x: LARGE / 2, y: hautDeVoiture(confort) + LONG / 2, zoom: zoomEntier(zone) }, confort, zone);
  return cadrerSur(confort, reunir(cadres), zone);
}
