import type { ComponentType } from 'react';

import { ETAPES, type Etape } from '@/domaine/etapes';

import { Cabine, PASSAGE as cabine } from './Cabine';
import { Carte } from './Carte';
import { Compostage, PASSAGE as compostage } from './Compostage';
import { DUREES, type Passage, type ProprietesDeScene } from './contrat';
import { Destination } from './Destination';
import { Nuit, PASSAGE as nuit } from './Nuit';
import { Voiture, PASSAGE as voiture } from './Voiture';
import { Voyage, PASSAGE as voyage } from './Voyage';

/** La scène de chaque étape. */
export const SCENES: Record<Etape, ComponentType<ProprietesDeScene>> = {
  carte: Carte,
  destination: Destination,
  nuit: Nuit,
  voiture: Voiture,
  cabine: Cabine,
  compostage: Compostage,
  voyage: Voyage,
};

const PASSAGES: Record<Etape, Passage> = {
  carte: { aller: DUREES.ouverture, retour: DUREES.retour },
  destination: { aller: DUREES.plongee, retour: DUREES.retour },
  nuit,
  voiture,
  cabine,
  compostage,
  voyage,
};

/** Durées rangées par rang d'étape : le fil d'affichage ne lit que des tableaux de nombres. */
export const ALLERS: readonly number[] = ETAPES.map((e) => PASSAGES[e].aller);
export const RETOURS: readonly number[] = ETAPES.map((e) => PASSAGES[e].retour);
