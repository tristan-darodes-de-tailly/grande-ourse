import { create } from 'zustand';

import { majoration, nuitDepuisCle, nuitsAVenir } from '@/domaine/calendrier';
import { DESTINATIONS, type Confort, type Ville } from '@/domaine/destinations';
import { VOYAGEURS_MAX, etapePrecedente, type Etape, type PointDeDepart } from '@/domaine/etapes';
import { prixDuVoyage, type Option, type Prix } from '@/domaine/tarifs';
import { basculerPlace, placesPrises } from '@/domaine/voitures';

import { aujourdhui } from './aujourdhui';

/** Ce que le voyageur a choisi jusqu'ici. */
export interface Reservation {
  ville: Ville;
  /** Clé de la nuit du départ, `AAAA-MM-JJ`. */
  nuit: string;
  voyageurs: number;
  confort: Confort;
  /** Numéros des places choisies, de la plus ancienne à la plus récente. */
  places: number[];
  options: Option[];
  /** Numéro du billet, une fois composté. */
  billet: string | null;
}

interface Parcours extends Reservation {
  etape: Etape;
  /** L'ouverture ne se joue qu'une fois, au lancement sur la carte. */
  ouvertureVue: boolean;
  commencer: (depart: PointDeDepart) => void;
  finirOuverture: () => void;
  aller: (etape: Etape) => void;
  /** Rend faux s'il n'y a rien avant : le système peut alors quitter l'application. */
  revenir: () => boolean;
  choisirVille: (ville: Ville) => void;
  choisirNuit: (nuit: string) => void;
  changerVoyageurs: (voyageurs: number) => void;
  choisirConfort: (confort: Confort) => void;
  basculerPlace: (numero: number) => void;
  basculerOption: (option: Option) => void;
  emettre: (numero: string) => void;
  /** Après un billet : on repart de la carte, avec une réservation vierge. */
  recommencer: () => void;
}

const premiereNuit = () => nuitsAVenir(aujourdhui(), 1)[0]?.cle ?? '2027-01-01';
const vierge = (): Omit<Reservation, 'ville'> => ({ nuit: premiereNuit(), voyageurs: 1, confort: 'couchette', places: [], options: [], billet: null });

export const useParcours = create<Parcours>()((set, get) => ({
  etape: 'carte',
  ville: 'vienne',
  ...vierge(),
  ouvertureVue: false,
  commencer: ({ etape, ville, ...reste }) => set((s) => ({ ...reste, etape, ville, ouvertureVue: s.ouvertureVue || etape !== 'carte' })),
  finirOuverture: () => set({ ouvertureVue: true }),
  aller: (etape) => set({ etape }),
  revenir: () => {
    const { etape, billet } = get();
    // Un billet composté ne se défait pas : on repart de la carte.
    if (billet && (etape === 'voyage' || etape === 'compostage')) {
      set({ ...vierge(), etape: 'carte' });
      return true;
    }
    const avant = etapePrecedente(etape);
    if (!avant) return false;
    set({ etape: avant });
    return true;
  },
  choisirVille: (ville) => set({ ville, places: [] }),
  choisirNuit: (nuit) => {
    if (nuitDepuisCle(nuit)) set({ nuit, places: [] });
  },
  changerVoyageurs: (voyageurs) => {
    const n = Math.min(VOYAGEURS_MAX, Math.max(1, Math.round(voyageurs)));
    set((s) => ({ voyageurs: n, places: s.places.slice(-n) }));
  },
  choisirConfort: (confort) => set((s) => (s.confort === confort ? s : { confort, places: [] })),
  basculerPlace: (numero) =>
    set((s) => ({ places: basculerPlace(s.confort, placesPrises(s.ville, s.nuit, s.confort), s.places, numero, s.voyageurs) })),
  basculerOption: (option) => set((s) => ({ options: s.options.includes(option) ? s.options.filter((o) => o !== option) : [...s.options, option] })),
  emettre: (numero) => set({ billet: numero }),
  recommencer: () => set({ ...vierge(), etape: 'carte' }),
}));

/** Le prix de la réservation en cours, options et majoration de fin de semaine comprises. */
export function prixDe(r: Pick<Reservation, 'ville' | 'nuit' | 'voyageurs' | 'confort' | 'options'>): Prix {
  const nuit = nuitDepuisCle(r.nuit);
  return prixDuVoyage({ base: DESTINATIONS[r.ville].prix[r.confort], voyageurs: r.voyageurs, majoration: nuit ? majoration(nuit) : 1, options: r.options });
}
