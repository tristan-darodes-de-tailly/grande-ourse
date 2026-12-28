import { EnAttente } from './commun/EnAttente';
import type { Passage, ProprietesDeScene } from './contrat';

export const PASSAGE: Passage = { aller: 0.6, retour: 0.45 };

export function Compostage(proprietes: ProprietesDeScene) {
  return <EnAttente {...proprietes} titre="Le compostage" suite="Suivre mon train" />;
}
