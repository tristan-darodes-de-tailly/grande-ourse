import { arretsDe, DESTINATIONS, dureeDuTrajet, type Ville } from './destinations';
import { dansLaJournee, heure } from './heures';

/** Arrêt en gare, en minutes. */
const HALTE = 4;

/* Les fonctions marquées 'worklet' tournent à chaque image dans le fil d'affichage.
   Chacune est déclarée avant celles qui l'appellent. */

function borner(valeur: number): number {
  'worklet';
  return valeur > 0 ? Math.min(valeur, 1) : 0;
}

/** 0 avant `debut`, 1 après `fin`, en douceur entre les deux. */
function rampe(minute: number, debut: number, fin: number): number {
  'worklet';
  const t = borner((minute - debut) / (fin - debut));
  return t * t * (3 - 2 * t);
}

/** Minutes depuis le minuit du jour du départ : dépasse 1440 le lendemain. */
export function minuteDuVoyage(depart: number, duree: number, avancement: number): number {
  'worklet';
  return depart + duree * borner(avancement);
}

/** Les poids du ciel d'hiver ; ce qui manque pour faire 1 est le plein jour. */
export function cielALaMinute(minute: number): { nuit: number; aube: number; crepuscule: number } {
  'worklet';
  const m = ((minute % 1440) + 1440) % 1440;
  if (m < 720) {
    // Matin : la nuit cède à l'aube à partir de 6 h 30, le jour est là à 8 h 30.
    const leve = rampe(m, 390, 435);
    const jour = rampe(m, 465, 510);
    return { nuit: 1 - leve, aube: leve * (1 - jour), crepuscule: 0 };
  }
  // Soir : le crépuscule monte à 17 h, la nuit est noire à 20 h 30.
  const tombe = rampe(m, 1020, 1080);
  const noir = rampe(m, 1155, 1230);
  return { nuit: noir, aube: 0, crepuscule: tombe * (1 - noir) };
}

/** Position sur la ligne à une minute donnée, à partir des tableaux de `preparerLaLigne`. */
export function partALaMinute(minute: number, parts: readonly number[], instants: readonly number[]): number {
  'worklet';
  const dernier = parts.length - 1;
  let i = 0;
  while (i < dernier && minute >= (instants[i + 1] as number)) i++;
  if (i === dernier) return parts[dernier] as number;
  const arrivee = instants[i + 1] as number;
  const repart = Math.min((instants[i] as number) + (i > 0 ? HALTE : 0), arrivee);
  const de = parts[i] as number;
  if (minute <= repart) return de;
  return de + ((parts[i + 1] as number) - de) * ((minute - repart) / (arrivee - repart));
}

type ArretDeLigne = { part: number; minutes: number };

/** Les tableaux plats de `partALaMinute` : la position de chaque arrêt et sa minute d'arrivée, comptée comme `minuteDuVoyage`. */
export function preparerLaLigne(arrets: readonly ArretDeLigne[], depart: number, duree: number): { parts: number[]; instants: number[] } {
  return {
    parts: arrets.map((a) => a.part),
    instants: arrets.map((a, i) => depart + (i === 0 ? 0 : i === arrets.length - 1 ? duree : dansLaJournee(a.minutes - depart))),
  };
}

export function positionSurLaLigne(arrets: readonly ArretDeLigne[], depart: number, duree: number, avancement: number): { part: number; index: number } {
  const { parts, instants } = preparerLaLigne(arrets, depart, duree);
  const minute = minuteDuVoyage(depart, duree, avancement);
  let index = 0;
  while (index < instants.length - 1 && minute >= (instants[index + 1] as number)) index++;
  return { part: partALaMinute(minute, parts, instants), index };
}

export function etatDuVoyage(ville: Ville, avancement: number): { heure: string; dernierArret: string; prochainArret: string | null; arrive: boolean } {
  const destination = DESTINATIONS[ville];
  const duree = dureeDuTrajet(destination);
  const arrets = arretsDe(ville);
  const { index } = positionSurLaLigne(arrets, destination.depart, duree, avancement);
  return {
    heure: heure(minuteDuVoyage(destination.depart, duree, avancement)),
    dernierArret: arrets[index]?.nom ?? '',
    prochainArret: arrets[index + 1]?.nom ?? null,
    arrive: index === arrets.length - 1,
  };
}
