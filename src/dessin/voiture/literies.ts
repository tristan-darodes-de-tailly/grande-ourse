import { useEffect, useState } from 'react';
import { Easing, ReduceMotion, makeMutable, withTiming, type SharedValue } from 'react-native-reanimated';

import type { Confort } from '@/domaine/destinations';
import { VOYAGEURS_MAX } from '@/domaine/etapes';
import { useParcours } from '@/etat/parcours';

import { hautDeVoiture, lieuDe, lieuxDe, type Lieu } from './geometrie';

export interface Literie {
  /** Où elle se trouve dans le train ; elle change de place sans que la toile soit réenregistrée. */
  lit: SharedValue<Lieu['lit']>;
  /** 0 pliée, 1 le lit est fait et la liseuse allumée. */
  ouverture: SharedValue<number>;
}

/** Le lit d'une place, dans le repère du train entier. */
const dansLeTrain = (confort: Confort, { lit }: Lieu): Lieu['lit'] => ({ ...lit, y: lit.y + hautDeVoiture(confort) });

const FAIRE = 950;
const DEFAIRE = 480;
/** Quatre lits au plus sont faits ; deux de rechange pour ceux qui finissent de se replier. */
const NOMBRE = VOYAGEURS_MAX + 2;

/**
 * Les lits des places choisies. Ils suivent les places du magasin : une place choisie se fait, une place libérée se replie.
 * Au montage, les places déjà choisies sont faites d'avance.
 */
export function useLiteries(): readonly Literie[] {
  const [literies] = useState(() => {
    const { confort, places } = useParcours.getState();
    const repos = lieuxDe(confort)[0] as Lieu;
    return Array.from({ length: NOMBRE }, (_, i): Literie => {
      const lieu = lieuDe(confort, places[i] ?? -1);
      return { lit: makeMutable(dansLeTrain(confort, lieu ?? repos)), ouverture: makeMutable(lieu ? 1 : 0) };
    });
  });

  useEffect(() => {
    /** Place tenue par chaque lit, et moment où il sera replié s'il est en train de l'être. */
    const tenues: { confort: Confort; numero: number }[] = [];
    const repliees = literies.map(() => 0);
    const { confort, places } = useParcours.getState();
    places.forEach((numero, i) => (tenues[i] = { confort, numero }));

    return useParcours.subscribe((s, avant) => {
      if (s.places === avant.places && s.confort === avant.confort) return;
      literies.forEach((literie, i) => {
        const tenue = tenues[i];
        if (!tenue || (tenue.confort === s.confort && s.places.includes(tenue.numero))) return;
        delete tenues[i];
        repliees[i] = Date.now() + DEFAIRE;
        literie.ouverture.set(withTiming(0, { duration: DEFAIRE, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
      });
      for (const numero of s.places) {
        if (tenues.some((t) => t?.confort === s.confort && t.numero === numero)) continue;
        const lieu = lieuDe(s.confort, numero);
        // Le lit replié depuis le plus longtemps : les autres finissent leur mouvement.
        const libre = literies.map((_, i) => i).filter((i) => !tenues[i]).sort((a, b) => (repliees[a] ?? 0) - (repliees[b] ?? 0))[0];
        const literie = literies[libre ?? -1];
        if (!lieu || libre === undefined || !literie) continue;
        tenues[libre] = { confort: s.confort, numero };
        literie.lit.set(dansLeTrain(s.confort, lieu));
        literie.ouverture.set(0);
        literie.ouverture.set(withTiming(1, { duration: FAIRE, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
      }
    });
  }, [literies]);

  return literies;
}
