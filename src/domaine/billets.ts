import { majoration, nuitDepuisCle, nuitDu, type DateCivile } from './calendrier';
import { DESTINATIONS, estUneVille, type Confort, type Ville } from './destinations';
import { OPTIONS, prixDuVoyage, type Option } from './tarifs';
import { generateur, hacher, planDeVoiture } from './voitures';

export type Billet = {
  numero: string;
  ville: Ville;
  /** Clé de la nuit, 'AAAA-MM-JJ'. */
  nuit: string;
  confort: Confort;
  voiture: number;
  places: number[];
  voyageurs: number;
  options: Option[];
  total: number;
  /** Millisecondes. */
  emisLe: number;
};

export const VERSION_DES_BILLETS = 1;

/** Sans 0, O, 1 ni I, qui se confondent. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FORME_DU_NUMERO = new RegExp(`^GO-[${ALPHABET}]{5}$`);

/** « GO-7K2M9 ». */
export function numeroDeBillet(graine: string): string {
  const hasard = generateur(hacher(graine));
  return `GO-${Array.from({ length: 5 }, () => ALPHABET[Math.floor(hasard() * ALPHABET.length)]).join('')}`;
}

const estUnConfort = (valeur: unknown): valeur is Confort => valeur === 'siege' || valeur === 'couchette' || valeur === 'cabine';
const estUneOption = (valeur: unknown): valeur is Option => OPTIONS.some((o) => o.id === valeur);
const estUnEntier = (valeur: unknown, minimum: number): valeur is number => Number.isInteger(valeur) && (valeur as number) >= minimum;

function lireBillet(inconnu: unknown): Billet | null {
  if (typeof inconnu !== 'object' || inconnu === null) return null;
  const { numero, ville, nuit, confort, voiture, places, voyageurs, options, total, emisLe } = inconnu as Record<string, unknown>;

  if (typeof numero !== 'string' || !FORME_DU_NUMERO.test(numero)) return null;
  if (!estUneVille(ville) || typeof nuit !== 'string' || !nuitDepuisCle(nuit)) return null;
  if (!estUnConfort(confort)) return null;
  const plan = planDeVoiture(confort);
  if (voiture !== plan.voiture) return null;
  if (!estUnEntier(voyageurs, 1) || voyageurs > 4) return null;
  const existantes = plan.compartiments.flatMap((c) => c.places.map((p) => p.numero));
  if (!Array.isArray(places) || places.length !== voyageurs || new Set(places).size !== places.length) return null;
  if (!places.every((p): p is number => existantes.includes(p as number))) return null;
  if (!Array.isArray(options) || !options.every(estUneOption)) return null;
  if (!estUnEntier(total, 0)) return null;
  if (typeof emisLe !== 'number' || !Number.isFinite(emisLe) || emisLe < 0) return null;

  return { numero, ville, nuit, confort, voiture: plan.voiture, places: [...places], voyageurs, options: [...new Set(options)], total, emisLe };
}

/**
 * Remet d'aplomb ce qui sort du stockage : une liste, un objet `{ version, billets }`, ou l'un des deux encore en JSON.
 * Une autre version donne une liste vide.
 */
export function assainirBillets(inconnu: unknown): Billet[] {
  let liste: unknown[];
  try {
    let contenu: unknown = typeof inconnu === 'string' ? JSON.parse(inconnu) : inconnu;
    if (typeof contenu === 'object' && contenu !== null && !Array.isArray(contenu)) {
      const { version, billets } = contenu as { version?: unknown; billets?: unknown };
      contenu = version === undefined || version === VERSION_DES_BILLETS ? billets : null;
    }
    liste = Array.isArray(contenu) ? Array.from(contenu) : [];
  } catch {
    return [];
  }

  const billets = new Map<string, Billet>();
  for (const element of liste) {
    try {
      const billet = lireBillet(element);
      if (billet && !billets.has(billet.numero)) billets.set(billet.numero, billet);
    } catch {
      // Un élément illisible n'emporte pas les autres.
    }
  }
  return [...billets.values()];
}

export function texteDuCode(billet: Billet): string {
  return `GRANDE OURSE · DEMONSTRATION · ${billet.numero}`;
}

/** La nuit du jour même compte : le train n'est pas encore parti. */
export function estAVenir(billet: Billet, aujourdhui: DateCivile): boolean {
  return billet.nuit >= nuitDu(aujourdhui).cle;
}

export const BILLETS_DE_DEMONSTRATION: readonly (Pick<Billet, 'ville' | 'confort' | 'places' | 'options'> & { joursAvant: number })[] = [
  { joursAvant: 131, ville: 'venise', confort: 'couchette', places: [15, 16], options: ['petit-dejeuner'] },
  { joursAvant: 74, ville: 'berlin', confort: 'siege', places: [7], options: [] },
  { joursAvant: 23, ville: 'prague', confort: 'cabine', places: [3, 4], options: ['kit-nuit', 'animal'] },
];

export function billetsDeDemonstration(aujourdhui: DateCivile): Billet[] {
  return BILLETS_DE_DEMONSTRATION.map(({ joursAvant, ville, confort, places, options }) => {
    const nuit = nuitDu({ ...aujourdhui, jour: aujourdhui.jour - joursAvant });
    const voyageurs = places.length;
    const { total } = prixDuVoyage({ base: DESTINATIONS[ville].prix[confort], voyageurs, majoration: majoration(nuit), options });
    return {
      numero: numeroDeBillet(`demonstration|${ville}`),
      ville,
      nuit: nuit.cle,
      confort,
      voiture: planDeVoiture(confort).voiture,
      places: [...places],
      voyageurs,
      options: [...options],
      total,
      // Réservé une semaine avant le départ.
      emisLe: Date.UTC(nuit.annee, nuit.mois - 1, nuit.jour - 7, 12),
    };
  });
}
