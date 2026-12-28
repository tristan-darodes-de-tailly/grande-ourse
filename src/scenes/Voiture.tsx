import { EnAttente } from './commun/EnAttente';
import type { Passage, ProprietesDeScene } from './contrat';

export const PASSAGE: Passage = { aller: 0.6, retour: 0.45 };

export function Voiture(proprietes: ProprietesDeScene) {
  return <EnAttente {...proprietes} titre="La voiture" suite="Préparer ma nuit" />;
}
