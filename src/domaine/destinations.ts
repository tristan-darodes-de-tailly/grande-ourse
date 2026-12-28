import { LIGNES } from '@/donnees/europe';

import { dansLaJournee, dureeDeNuit } from './heures';

export const VILLES = ['vienne', 'berlin', 'venise', 'rome', 'barcelone', 'copenhague', 'prague'] as const;
export type Ville = (typeof VILLES)[number];

export type Confort = 'siege' | 'couchette' | 'cabine';

export type Icone = 'tasse' | 'roue' | 'etal' | 'gondole' | 'pont' | 'poisson' | 'musee' | 'porte' | 'velo' | 'colonnes' | 'glace' | 'arbre' | 'vague' | 'soleil' | 'tour' | 'livre' | 'cloche';

export interface Vignette {
  icone: Icone;
  titre: string;
  texte: string;
}

export interface Destination {
  ville: Ville;
  nom: string;
  pays: string;
  /** Minutes depuis minuit. */
  depart: number;
  arrivee: number;
  /** Prix « dès », en euros. */
  prix: Record<Confort, number>;
  vignettes: readonly [Vignette, Vignette, Vignette];
}

const h = (heures: number, minutes: number) => heures * 60 + minutes;

export const DESTINATIONS: Record<Ville, Destination> = {
  vienne: {
    ville: 'vienne',
    nom: 'Vienne',
    pays: 'Autriche',
    depart: h(19, 52),
    arrivee: h(9, 32),
    prix: { siege: 59, couchette: 89, cabine: 169 },
    vignettes: [
      { icone: 'tasse', titre: 'Un café viennois', texte: 'Banquettes de velours, journaux et crème fouettée.' },
      { icone: 'roue', titre: 'La grande roue', texte: 'Dix minutes au-dessus du Prater, en cabine de bois.' },
      { icone: 'etal', titre: 'Le Naschmarkt', texte: 'Un kilomètre d’étals, à vingt minutes de la gare.' },
    ],
  },
  berlin: {
    ville: 'berlin',
    nom: 'Berlin',
    pays: 'Allemagne',
    depart: h(20, 18),
    arrivee: h(8, 26),
    prix: { siege: 55, couchette: 85, cabine: 159 },
    vignettes: [
      { icone: 'porte', titre: 'La porte de Brandebourg', texte: 'À pied depuis la gare, avant la foule du matin.' },
      { icone: 'musee', titre: 'L’île aux Musées', texte: 'Cinq musées serrés entre deux bras de la Spree.' },
      { icone: 'velo', titre: 'Le Tiergarten à vélo', texte: 'Des allées droites, des lacs, presque pas de voitures.' },
    ],
  },
  venise: {
    ville: 'venise',
    nom: 'Venise',
    pays: 'Italie',
    depart: h(19, 24),
    arrivee: h(9, 5),
    prix: { siege: 65, couchette: 95, cabine: 179 },
    vignettes: [
      { icone: 'gondole', titre: 'Le Grand Canal', texte: 'Il commence au pied des marches de la gare.' },
      { icone: 'poisson', titre: 'Le marché du Rialto', texte: 'La pêche de la lagune, jusqu’à midi.' },
      { icone: 'pont', titre: 'Se perdre à Cannaregio', texte: 'Des quais calmes, du linge aux fenêtres, des ponts.' },
    ],
  },
  rome: {
    ville: 'rome',
    nom: 'Rome',
    pays: 'Italie',
    depart: h(18, 46),
    arrivee: h(10, 12),
    prix: { siege: 75, couchette: 109, cabine: 199 },
    vignettes: [
      { icone: 'colonnes', titre: 'Le Forum au matin', texte: 'Vingt minutes à pied depuis la gare Termini.' },
      { icone: 'glace', titre: 'Une glace à Monti', texte: 'Pistache et citron, sur les marches de la fontaine.' },
      { icone: 'arbre', titre: 'Les pins du Pincio', texte: 'La ville entière depuis la terrasse.' },
    ],
  },
  barcelone: {
    ville: 'barcelone',
    nom: 'Barcelone',
    pays: 'Espagne',
    depart: h(21, 8),
    arrivee: h(8, 40),
    prix: { siege: 49, couchette: 79, cabine: 149 },
    vignettes: [
      { icone: 'vague', titre: 'La plage au réveil', texte: 'Un premier bain avant le petit-déjeuner.' },
      { icone: 'etal', titre: 'Les halles', texte: 'Jus de fruits, jambon et tortilla au comptoir.' },
      { icone: 'soleil', titre: 'Le parc Güell', texte: 'Des mosaïques, et la mer au bout.' },
    ],
  },
  copenhague: {
    ville: 'copenhague',
    nom: 'Copenhague',
    pays: 'Danemark',
    depart: h(18, 30),
    arrivee: h(9, 48),
    prix: { siege: 69, couchette: 99, cabine: 189 },
    vignettes: [
      { icone: 'vague', titre: 'Un bain dans le port', texte: 'L’eau est propre, les bassins sont gratuits.' },
      { icone: 'velo', titre: 'La ville à vélo', texte: 'Louez-en un à la gare : tout le monde roule.' },
      { icone: 'tasse', titre: 'Une brioche à Nørrebro', texte: 'Cardamome et beurre, encore tièdes.' },
    ],
  },
  prague: {
    ville: 'prague',
    nom: 'Prague',
    pays: 'Tchéquie',
    depart: h(19, 5),
    arrivee: h(8, 55),
    prix: { siege: 59, couchette: 89, cabine: 169 },
    vignettes: [
      { icone: 'pont', titre: 'Le pont Charles', texte: 'Trente statues, et la brume sur la Vltava.' },
      { icone: 'cloche', titre: 'L’horloge astronomique', texte: 'Les apôtres défilent à chaque heure.' },
      { icone: 'livre', titre: 'Les ruelles de Kafka', texte: 'De la vieille ville jusqu’au château.' },
    ],
  },
};

export const LISTE: readonly Destination[] = VILLES.map((ville) => DESTINATIONS[ville]);

export function estUneVille(valeur: unknown): valeur is Ville {
  return typeof valeur === 'string' && (VILLES as readonly string[]).includes(valeur);
}

export function dureeDuTrajet(destination: Destination): number {
  return dureeDeNuit(destination.depart, destination.arrivee);
}

export interface Arret {
  nom: string;
  /** Position sur la ligne : 0 à Paris, 1 à l'arrivée. */
  part: number;
  minutes: number;
}

/** Tous les arrêts, départ et arrivée compris. L'heure suit la position de l'arrêt sur la ligne. */
export function arretsDe(ville: Ville): Arret[] {
  const destination = DESTINATIONS[ville];
  const total = dureeDuTrajet(destination);
  return [
    { nom: 'Paris', part: 0, minutes: destination.depart },
    ...LIGNES[ville].arrets.map(({ nom, part }) => ({ nom, part, minutes: dansLaJournee(destination.depart + Math.round(total * part)) })),
    { nom: destination.nom, part: 1, minutes: destination.arrivee },
  ];
}
