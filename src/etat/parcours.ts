import { create } from 'zustand';

import type { Ville } from '@/domaine/destinations';
import { ETAPES_JOUABLES, etapePrecedente, type Etape, type PointDeDepart } from '@/domaine/etapes';

interface Parcours extends PointDeDepart {
  /** L'ouverture ne se joue qu'une fois, au lancement sur la carte. */
  ouvertureVue: boolean;
  commencer: (depart: PointDeDepart) => void;
  finirOuverture: () => void;
  choisirVille: (ville: Ville) => void;
  aller: (etape: Etape) => void;
  /** Rend faux s'il n'y a rien avant : le système peut alors quitter l'application. */
  revenir: () => boolean;
}

export const useParcours = create<Parcours>()((set, get) => ({
  etape: 'carte',
  ville: 'vienne',
  ouvertureVue: false,
  commencer: (depart) => set((s) => ({ ...depart, ouvertureVue: s.ouvertureVue || depart.etape !== 'carte' })),
  finirOuverture: () => set({ ouvertureVue: true }),
  choisirVille: (ville) => set({ ville }),
  aller: (etape) => {
    if (ETAPES_JOUABLES.includes(etape)) set({ etape });
  },
  revenir: () => {
    const avant = etapePrecedente(get().etape);
    if (!avant) return false;
    set({ etape: avant });
    return true;
  },
}));
