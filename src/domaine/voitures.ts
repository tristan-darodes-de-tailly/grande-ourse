import { nuitDepuisCle } from './calendrier';
import type { Confort, Ville } from './destinations';

export type Position = 'fenetre' | 'couloir' | 'bas' | 'haut';

export interface Place {
  numero: number;
  position: Position;
  cote: 'gauche' | 'droite';
}

export interface Compartiment {
  /** Numéro de compartiment, de cabine ou, pour les sièges, de rangée. */
  numero: number;
  places: Place[];
}

export interface PlanDeVoiture {
  voiture: number;
  confort: Confort;
  compartiments: Compartiment[];
}

type Modele = readonly Omit<Place, 'numero'>[];

const MODELES: Record<Confort, { voiture: number; compartiments: number; premiere: number; places: Modele }> = {
  siege: {
    voiture: 12,
    compartiments: 8,
    premiere: 1,
    places: [
      { position: 'fenetre', cote: 'gauche' },
      { position: 'couloir', cote: 'gauche' },
      { position: 'fenetre', cote: 'droite' },
    ],
  },
  couchette: {
    voiture: 14,
    compartiments: 6,
    premiere: 11,
    places: [
      { position: 'bas', cote: 'gauche' },
      { position: 'bas', cote: 'droite' },
      { position: 'haut', cote: 'gauche' },
      { position: 'haut', cote: 'droite' },
    ],
  },
  cabine: {
    voiture: 16,
    compartiments: 5,
    premiere: 1,
    places: [
      { position: 'bas', cote: 'gauche' },
      { position: 'haut', cote: 'gauche' },
    ],
  },
};

export function planDeVoiture(confort: Confort): PlanDeVoiture {
  const modele = MODELES[confort];
  return {
    voiture: modele.voiture,
    confort,
    compartiments: Array.from({ length: modele.compartiments }, (_, c) => ({
      numero: c + 1,
      places: modele.places.map((place, i) => ({ numero: modele.premiere + c * modele.places.length + i, ...place })),
    })),
  };
}

function trouver(confort: Confort, numero: number): { compartiment: number; place: Place } | null {
  for (const compartiment of planDeVoiture(confort).compartiments) {
    const place = compartiment.places.find((p) => p.numero === numero);
    if (place) return { compartiment: compartiment.numero, place };
  }
  return null;
}

/** « Voiture 14 · Couchette 23 · en bas ». Pour une cabine, c'est son numéro qui est écrit, pas celui du lit. */
export function libelleDePlace(confort: Confort, numero: number): string {
  const voiture = `Voiture ${MODELES[confort].voiture}`;
  const trouvee = trouver(confort, numero);
  if (!trouvee) return voiture;
  const { position } = trouvee.place;
  if (confort === 'siege') return `${voiture} · Siège ${numero} · ${position === 'fenetre' ? 'fenêtre' : 'couloir'}`;
  if (confort === 'couchette') return `${voiture} · Couchette ${numero} · en ${position}`;
  return `${voiture} · Cabine ${trouvee.compartiment} · lit du ${position}`;
}

/** Empreinte FNV-1a sur 32 bits. */
export function hacher(texte: string): number {
  let empreinte = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    empreinte = Math.imul(empreinte ^ texte.charCodeAt(i), 0x01000193);
  }
  return empreinte >>> 0;
}

/** Générateur mulberry32 : des nombres de 0 (compris) à 1 (exclu), toujours les mêmes pour une même graine. */
export function generateur(graine: number): () => number {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = Math.imul(etat ^ (etat >>> 15), etat | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function melanger<T>(liste: readonly T[], hasard: () => number): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [copie[i], copie[j]] = [copie[j] as T, copie[i] as T];
  }
  return copie;
}

/** Les carrés de quatre sièges : les deux sièges de gauche de deux rangées qui se suivent. */
function carresDeSieges(): number[][] {
  const rangees = planDeVoiture('siege').compartiments.map((c) => c.places.filter((p) => p.cote === 'gauche').map((p) => p.numero));
  return rangees.slice(1).map((rangee, i) => [...(rangees[i] ?? []), ...rangee]);
}

export function placesPrises(ville: Ville, cleDeNuit: string, confort: Confort): number[] {
  const hasard = generateur(hacher(`${ville}|${cleDeNuit}|${confort}`));
  const chargee = nuitDepuisCle(cleDeNuit)?.finDeSemaine ?? false;
  const { compartiments } = planDeVoiture(confort);
  const numeros = compartiments.flatMap((c) => c.places.map((p) => p.numero));

  if (confort === 'cabine') {
    // Deux cabines sur cinq : le seul nombre entier de cabines entre 35 % et 55 %.
    return melanger(compartiments, hasard)
      .slice(0, 2)
      .flatMap((c) => c.places.map((p) => p.numero))
      .sort((a, b) => a - b);
  }

  const groupes = confort === 'siege' ? carresDeSieges() : compartiments.map((c) => c.places.map((p) => p.numero));
  const reserve = new Set(groupes[Math.floor(hasard() * groupes.length)]);
  // Sur 24 places : 9 ou 10 en semaine, 12 ou 13 en fin de semaine.
  const combien = (chargee ? 12 : 9) + Math.floor(hasard() * 2);
  return melanger(
    numeros.filter((n) => !reserve.has(n)),
    hasard,
  )
    .slice(0, combien)
    .sort((a, b) => a - b);
}

/** Vrai si toucher cette place a un effet : la libérer, la choisir ou la prendre à la place de la plus ancienne. */
export function peutChoisir(confort: Confort, prises: readonly number[], choisies: readonly number[], numero: number, voyageurs: number): boolean {
  if (choisies.includes(numero)) return true;
  return voyageurs >= 1 && !prises.includes(numero) && trouver(confort, numero) !== null;
}

/** La nouvelle liste des places choisies, de la plus ancienne à la plus récente. */
export function basculerPlace(confort: Confort, prises: readonly number[], choisies: readonly number[], numero: number, voyageurs: number): number[] {
  if (!peutChoisir(confort, prises, choisies, numero, voyageurs)) return [...choisies];
  if (choisies.includes(numero)) return choisies.filter((n) => n !== numero);
  return [...choisies, numero].slice(-voyageurs);
}

/** Des places libres voisines, ou une liste vide s'il n'en reste pas assez. */
export function placesProposees(confort: Confort, prises: readonly number[], voyageurs: number): number[] {
  if (voyageurs < 1) return [];
  const libre = (n: number) => !prises.includes(n);
  const { compartiments } = planDeVoiture(confort);

  const groupes: number[][] = [];
  if (confort === 'siege') {
    // À deux, on préfère être du même côté de l'allée.
    if (voyageurs === 2) groupes.push(...compartiments.map((c) => c.places.filter((p) => p.cote === 'gauche').map((p) => p.numero)));
    if (voyageurs === 4) groupes.push(...carresDeSieges());
  }
  groupes.push(...compartiments.map((c) => c.places.map((p) => p.numero)));

  for (const groupe of groupes) {
    const libres = groupe.filter(libre);
    if (libres.length >= voyageurs) return libres.slice(0, voyageurs);
  }

  // Aucun compartiment ne suffit : la suite de places libres la plus resserrée.
  const libres = compartiments.flatMap((c) => c.places.map((p) => p.numero)).filter(libre);
  let meilleure: number[] = [];
  let etendue = Infinity;
  for (let i = 0; i + voyageurs <= libres.length; i++) {
    const suite = libres.slice(i, i + voyageurs);
    const ecart = (suite.at(-1) ?? 0) - (suite[0] ?? 0);
    if (ecart < etendue) {
      meilleure = suite;
      etendue = ecart;
    }
  }
  return meilleure;
}
