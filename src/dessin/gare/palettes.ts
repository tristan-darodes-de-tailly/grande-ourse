import { borner } from '../calculs';

/** Le tambour des palettes : l'ordre dans lequel elles tombent, comme sur un vrai tableau de gare. */
export const TAMBOUR = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:€';
export const COLONNES_DE_LETTRES = 8;

/** Le tableau tient sur deux rangées de seize palettes, toutes deux rangées en trois mots : 10, 5 et 1. */
export const MOTS = [10, 5, 1] as const;
export const PAR_RANGEE = 16;
export const PALETTES = 32;

/** Une palette tombe en 62 ms ; huit au plus défilent avant la bonne lettre ; chaque colonne part un peu après la précédente. */
const CHUTE = 62;
const TOURS = 8;
const DECALAGE = 24;

/** Ce que joue le tableau : pour chaque palette, les lettres (rangs dans le tambour) par où elle passe. */
export interface Partition {
  suites: number[][];
  duree: number;
}

/** Rangs des lettres d'un texte de 32 caractères ; ce que le tambour ne connaît pas devient une palette vide. */
export function enLettres(texte: string): number[] {
  const lettres: number[] = [];
  for (let i = 0; i < PALETTES; i += 1) lettres.push(Math.max(0, TAMBOUR.indexOf(texte[i] ?? ' ')));
  return lettres;
}

export function caseEn(mot: string, largeur: number, aDroite = false): string {
  const net = mot
    .toUpperCase()
    .replace(/[ÉÈÊ]/g, 'E')
    .replace(/Û/g, 'U')
    .slice(0, largeur);
  return aDroite ? net.padStart(largeur) : net.padEnd(largeur);
}

const retard = (i: number) => {
  'worklet';
  return (i % PAR_RANGEE) * DECALAGE;
};

/** Où en est une palette : la lettre qui part, celle qui arrive, et l'avancement de la chute. */
export function chute(suite: readonly number[], i: number, temps: number): { de: number; vers: number; t: number } {
  'worklet';
  const n = borner((temps - retard(i)) / CHUTE, 0, suite.length - 1);
  const rang = Math.floor(n);
  const de = suite[rang] ?? 0;
  return { de, vers: suite[rang + 1] ?? de, t: rang + 1 < suite.length ? n - rang : 0 };
}

/** Les palettes au repos sous forme d'un nombre par état, un chiffre binaire par palette : `parties` a commencé à tomber, `posees` a fini. */
export function etats(suites: readonly number[][], temps: number, posees: boolean): number {
  'worklet';
  let somme = 0;
  for (let i = 0; i < suites.length; i += 1) {
    const chutes = (suites[i]?.length ?? 1) - 1;
    const depuis = temps - retard(i);
    if (posees ? depuis >= chutes * CHUTE || chutes === 0 : depuis > 0 || chutes === 0) somme += 2 ** i;
  }
  return somme;
}

/** La partition qui mène de ce qu'on voit à un autre texte. Une palette déjà bonne ne bouge pas. */
export function composer(avant: Partition, temps: number, cible: readonly number[]): Partition {
  'worklet';
  const total = TAMBOUR.length;
  let duree = 0;
  const suites = cible.map((but, i) => {
    const { vers } = chute(avant.suites[i] ?? [0], i, temps);
    if (vers === but) return [but];
    const pas = (but - vers + total) % total;
    const suite = [vers];
    // Un long chemin se raccourcit : on garde les dernières lettres, celles qui annoncent la bonne.
    for (let k = Math.max(1, pas - TOURS + 1); k <= pas; k += 1) suite.push((vers + k) % total);
    duree = Math.max(duree, retard(i) + (suite.length - 1) * CHUTE);
    return suite;
  });
  return { suites, duree };
}

export const affiche = (texte: string): Partition => ({ suites: enLettres(texte).map((l) => [l]), duree: 0 });
