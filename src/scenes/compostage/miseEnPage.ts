import { GABARIT, hauteurDuBillet } from '@/composants/billet/papier';
import { doux, partie } from '@/dessin/calculs';

/** Ce qui reste libre entre le billet au repos et la fente : de quoi voir qu'il faut le tirer. */
const VIDE = 58;

export interface MiseEnPage {
  largeurBillet: number;
  hauteurBillet: number;
  /** Bas de l'imprimante : le billet en sort. */
  imprimante: number;
  /** Haut du billet au repos. */
  repos: number;
  fente: number;
  /** Haut du comptoir où la machine est posée. */
  comptoir: number;
  /** Trajet du doigt jusqu'à ce que toute la souche soit dans la machine. */
  course: number;
  /** Distance avant que le bas du billet touche la fente. */
  vide: number;
  /** Décalage du billet une fois validé. */
  arrivee: number;
}

export function disposer(largeur: number, hauteur: number, haut: number, bas: number): MiseEnPage {
  const imprimante = haut + 64;
  const comptoir = hauteur - bas - 116;
  const fente = comptoir - Math.max(104, Math.min(146, hauteur * 0.16));
  const repos = imprimante + 16;
  const largeurBillet = Math.floor(Math.min(312, largeur - 92, ((fente - VIDE - repos) * GABARIT.largeur) / GABARIT.hauteur));
  const hauteurBillet = hauteurDuBillet(largeurBillet);
  const vide = fente - repos - hauteurBillet;
  const souche = (GABARIT.souche * largeurBillet) / GABARIT.largeur;
  return {
    largeurBillet,
    hauteurBillet,
    imprimante,
    repos,
    fente,
    comptoir,
    vide,
    course: vide + souche,
    arrivee: Math.max(0, Math.min(vide - 6, (comptoir - 52 - repos - hauteurBillet) / 2)),
  };
}

/**
 * Le quai descend et pousse la voiture hors champ : les deux scènes suivent la même courbe. Elle part un peu après le début du passage,
 * le temps que le quai soit monté.
 */
export function descenteDuQuai(passage: number): number {
  'worklet';
  return doux(partie(passage, 0.12, 0.39));
}
