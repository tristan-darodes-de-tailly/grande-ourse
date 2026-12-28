import { EnAttente } from './commun/EnAttente';
import type { Passage, ProprietesDeScene } from './contrat';

export const PASSAGE: Passage = { aller: 0.6, retour: 0.45 };

export function Voyage(proprietes: ProprietesDeScene) {
  return <EnAttente {...proprietes} titre="Le voyage" />;
}
