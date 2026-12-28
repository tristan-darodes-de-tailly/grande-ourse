import { useEffect, useState } from 'react';
import { Easing, ReduceMotion, cancelAnimation, makeMutable, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { DUREES, type Objet } from '@/dessin/objets/temps';
import { OPTIONS, type Option } from '@/domaine/tarifs';
import { useParcours } from '@/etat/parcours';

export type Objets = Record<Option, Objet>;

const REGULIER = { easing: Easing.linear, reduceMotion: ReduceMotion.Never } as const;

function poser({ arrive, part }: Objet, duree: number, retard: number) {
  'worklet';
  if (part.get() > 0 && part.get() < 1) {
    // Rappelé pendant qu'il repartait : il revient sur ses pas, puis finit de s'installer.
    part.set(withTiming(0, { ...REGULIER, duration: 320 * part.get() }));
    arrive.set(withDelay(320 * part.get(), withTiming(1, { ...REGULIER, duration: duree * (1 - arrive.get()) })));
    return;
  }
  part.set(0);
  arrive.set(0);
  arrive.set(withDelay(retard, withTiming(1, { ...REGULIER, duration: duree })));
}

function retirer({ arrive, part }: Objet, duree: number, retard: number) {
  'worklet';
  cancelAnimation(arrive);
  // Encore en chemin et pas visible : il n'y a rien à faire repartir.
  if (arrive.get() === 0) {
    part.set(1);
    return;
  }
  part.set(withDelay(retard, withTiming(1, { ...REGULIER, duration: duree })));
}

export function sursauter({ sursaut }: Objet) {
  'worklet';
  sursaut.set(withSequence(ReduceMotion.Never, withTiming(1, { duration: 110 }), withTiming(0, { duration: 620, easing: Easing.out(Easing.quad) })));
}

/** Les objets des options. Ceux qui étaient déjà choisis sont en place d'avance. */
export function useObjets(): Objets {
  const [objets] = useState(() => {
    const { options } = useParcours.getState();
    return Object.fromEntries(
      OPTIONS.map(({ id }) => [id, { arrive: makeMutable(options.includes(id) ? 1 : 0), part: makeMutable(options.includes(id) ? 0 : 1), sursaut: makeMutable(0) }]),
    ) as unknown as Objets;
  });
  useEffect(() => () => Object.values(objets).forEach((o) => [o.arrive, o.part, o.sursaut].forEach(cancelAnimation)), [objets]);
  return objets;
}

/** Fait venir ou repartir l'objet d'une option ; `retard` laisse à la caméra le temps d'arriver. */
export function animer(objets: Objets, option: Option, present: boolean, retard: number) {
  const { arrive, part } = DUREES[option];
  if (present) scheduleOnUI(poser, objets[option], arrive, retard);
  else scheduleOnUI(retirer, objets[option], part, retard);
}
