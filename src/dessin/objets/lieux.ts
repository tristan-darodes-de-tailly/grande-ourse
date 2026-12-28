import type { Confort } from '@/domaine/destinations';
import type { Option } from '@/domaine/tarifs';

import { FOND, LARGE, PAROI, RATELIER, cadreDeCompartiment, cadrerSur, lieuDe, reunir, type Cadre, type Lieu, type Point, type Vue, type Zone } from '../voiture/geometrie';

/**
 * Où se posent les objets des options, dans le repère de la voiture, et comment la caméra les regarde.
 * Rien n'est dessiné ici.
 */
export interface Pose extends Point {
  /** D'où l'objet arrive, et par où il repart. */
  porte: Point;
}
export interface PoseDePlateau extends Pose {
  couverts: number;
  echelle: number;
}
export interface PoseDeValise extends Pose {
  /** Le point est au bord du lit ; l'angle amène « vers le lit » vers le haut du dessin. */
  angle: number;
}
export interface Disposition {
  plateaux: PoseDePlateau[];
  oreillers: Point[];
  panier: Pose;
  valise: PoseDeValise;
  velo: Pose;
  /** Ce que la caméra garde à l'écran au repos. */
  ensemble: Cadre;
}

/** Plateau : hauteur, marges et largeur d'un couvert, dans son propre repère. */
export const PLATEAU = { h: 60, marge: 40, couvert: 44 } as const;
export const largeurDePlateau = (couverts: number) => PLATEAU.marge + PLATEAU.couvert * couverts;
/** Demi-axes du panier et taille de la valise, en unités de la voiture. */
export const PANIER = { rx: 19, ry: 15 } as const;
export const VALISE = { l: 40, h: 30, depasse: 14 } as const;
export const VELO = { l: 92, h: 52 } as const;

const autour = (x: number, y: number, l: number, h: number): Cadre => ({ x: x - l / 2, y: y - h / 2, l, h });

export function disposer(confort: Confort, places: readonly number[]): Disposition {
  const choisis = places.flatMap((n) => lieuDe(confort, n) ?? []);
  const lieux = choisis.length ? choisis : [lieuDe(confort, confort === 'couchette' ? 11 : 1) as Lieu];
  const premier = lieux[0] as Lieu;
  const c = cadreDeCompartiment(confort, premier.compartiment);

  // Un plateau par tablette, avec autant de couverts que de voyageurs autour.
  const parTablette = new Map<string, Lieu[]>();
  for (const l of lieux) {
    const cle = `${l.tablette.x}/${l.tablette.y}`;
    parTablette.set(cle, [...(parTablette.get(cle) ?? []), l]);
  }
  const plateaux = [...parTablette.values()].map((voisins): PoseDePlateau => {
    const { tablette: t } = voisins[0] as Lieu;
    const couverts = voisins.length;
    const echelle = confort === 'cabine' ? 0.36 : 0.32;
    const l = largeurDePlateau(couverts) * echelle;
    // Trop long pour la tablette, il dépasse du côté du couloir, jamais dans la paroi.
    const x = confort === 'siege' ? t.x + t.l / 2 : t.x + Math.max(t.l, l + 1) / 2;
    const y = t.y + t.h / 2;
    return { x, y, couverts, echelle, porte: { x: x > LARGE / 2 ? x - 210 : x + 210, y } };
  });

  let panier: Pose;
  let valise: PoseDeValise;
  if (confort === 'siege') {
    const droite = premier.cadre.x > LARGE / 2;
    const bord = droite ? premier.cadre.x : 136;
    const y = c.y + 30;
    panier = { x: droite ? 204 : 172, y: c.y + 72, porte: { x: droite ? 200 : 176, y: c.y + 270 } };
    valise = { x: bord, y, angle: droite ? Math.PI / 2 : -Math.PI / 2, porte: { x: bord + (droite ? -24 : 24), y: y + 220 } };
  } else {
    const milieu = c.y + (c.h - 4) / 2;
    const seuil = { x: PAROI + FOND + 90, y: confort === 'cabine' ? c.y + 60 : milieu };
    panier = confort === 'cabine' ? { x: 101, y: c.y + 80, porte: seuil } : { x: 124, y: milieu, porte: seuil };
    // Un long plateau occupe l'allée du bas : la valise va alors sous un lit du haut.
    const deLaCabine = lieux.filter((l) => l.compartiment === premier.compartiment);
    const hote = (deLaCabine.length > 2 && deLaCabine.find((l) => l.position === 'haut')) || premier;
    const retourne = hote.dessous.y <= hote.cadre.y;
    valise = { ...hote.dessous, angle: retourne ? Math.PI : 0, porte: { x: hote.dessous.x + 200, y: hote.dessous.y + (retourne ? -10 : 10) } };
  }

  // Le tube du cadre se pose sur le deuxième crochet du râtelier.
  const velo: Pose = { x: RATELIER.x + 78, y: RATELIER.y + 38, porte: { x: LARGE + 70, y: RATELIER.y + 44 } };
  const ensemble = reunir([
    ...lieux.map((l) => l.cadre),
    ...plateaux.map(cadreDePlateau),
    autour(panier.x, panier.y, 2 * PANIER.rx, 2 * PANIER.ry),
  ]);
  return { plateaux, oreillers: lieux.map((l) => l.oreiller), panier, valise, velo, ensemble };
}

/** La vue de repos : tout ce qui peut recevoir un objet, sauf le râtelier. */
export const vueDeRepos = (confort: Confort, d: Disposition, zone: Zone): Vue => cadrerSur(confort, d.ensemble, zone);

export const cadreDePlateau = (p: PoseDePlateau): Cadre => autour(p.x, p.y, largeurDePlateau(p.couverts) * p.echelle, PLATEAU.h * p.echelle);

/** Le cadre de l'objet d'une option, sans ce qui l'entoure. */
export function cadreDe(option: Option, d: Disposition): Cadre {
  switch (option) {
    case 'petit-dejeuner':
      return reunir(d.plateaux.map(cadreDePlateau));
    case 'kit-nuit':
      return reunir(d.oreillers.map((o) => autour(o.x + 5, o.y, 36, 26)));
    case 'velo':
      return autour(d.velo.x, d.velo.y, VELO.l, VELO.h);
    case 'animal':
      return autour(d.panier.x, d.panier.y, 2 * PANIER.rx, 2 * PANIER.ry);
    case 'grand-bagage': {
      // Ce qui dépasse du lit, poignée comprise.
      const [vx, vy] = [-Math.sin(d.valise.angle), Math.cos(d.valise.angle)];
      const dehors = VALISE.depasse + 4;
      const couchee = Math.abs(vy) > 0.5;
      return autour(d.valise.x + (vx * dehors) / 2, d.valise.y + (vy * dehors) / 2, couchee ? VALISE.l : dehors, couchee ? dehors : VALISE.l);
    }
  }
}

/** La caméra se penche sur l'objet qui arrive : plus près que la vue de repos, jamais plus loin. */
export function vueSur(option: Option, confort: Confort, d: Disposition, zone: Zone): Vue {
  const { x, y, l, h } = cadreDe(option, d);
  if (option === 'velo') return cadrerSur(confort, { x: x - 22, y: y - 20, l: l + 44, h: h + 30 }, zone, 3);
  const pres = cadrerSur(confort, { x: x - 34, y: y - 34, l: l + 68, h: h + 68 }, zone, 3.6);
  const repos = vueDeRepos(confort, d, zone);
  return pres.zoom > repos.zoom ? pres : repos;
}

/** L'objet présent sous le doigt, s'il y en a un. */
export function objetSous(x: number, y: number, presents: readonly Option[], d: Disposition): Option | null {
  let trouve: Option | null = null;
  let proche = 16;
  for (const option of presents) {
    const c = cadreDe(option, d);
    const ecart = Math.hypot(Math.max(c.x - x, 0, x - c.x - c.l), Math.max(c.y - y, 0, y - c.y - c.h));
    if (ecart < proche) {
      proche = ecart;
      trouve = option;
    }
  }
  return trouve;
}

