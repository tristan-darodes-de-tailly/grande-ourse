import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { VERSION_DES_BILLETS, assainirBillets, billetsDeDemonstration, type Billet } from '@/domaine/billets';

import { aujourdhui } from './aujourdhui';

interface Billets {
  /** Du plus récent au plus ancien. */
  billets: Billet[];
  ajouter: (billet: Billet) => void;
}

/** Les billets du voyageur, seule chose que l'application enregistre sur l'appareil. */
export const useBillets = create<Billets>()(
  persist(
    (set) => ({
      billets: billetsDeDemonstration(aujourdhui()),
      ajouter: (billet) => set((s) => ({ billets: assainirBillets([billet, ...s.billets]) })),
    }),
    {
      name: 'grande-ourse/billets',
      version: VERSION_DES_BILLETS,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ billets: s.billets }),
      // Ce qu'on relit peut être abîmé ou venir d'une autre version : on ne garde que des billets valides.
      merge: (lu, courant) => {
        const billets = assainirBillets((lu as { billets?: unknown } | null)?.billets);
        return { ...courant, billets: billets.length > 0 ? billets : courant.billets };
      },
    },
  ),
);
