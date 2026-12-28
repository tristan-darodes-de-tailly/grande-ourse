import type { SharedValue } from 'react-native-reanimated';

import type { Ville } from '@/domaine/destinations';

/**
 * Ce que toute scène reçoit du chef de scène. Elle ignore d'où l'on vient et où l'on va.
 * `entree` et `sortie` avancent de 0 à 1, à vitesse constante, pendant les passages ; au retour, elles reculent.
 */
export interface ProprietesDeScene {
  entree: SharedValue<number>;
  sortie: SharedValue<number>;
  /** Vrai quand la scène est celle où l'on est, ou celle où l'on arrive : elle seule reçoit les gestes. */
  active: boolean;
  largeur: number;
  hauteur: number;
  ville: Ville;
  /** Le système demande moins d'animations : les grands déplacements deviennent des fondus. */
  reduit: boolean;
  choisirVille: (ville: Ville) => void;
  /**
   * Passe à l'étape suivante. Fonction du fil d'affichage : un geste l'appelle directement et le passage commence
   * à l'instant du toucher ; depuis un bouton React, on écrit `scheduleOnUI(continuer)`.
   */
  continuer: () => void;
  revenir: () => void;
  /** Saute l'ouverture ; seule la carte s'en sert. */
  passerOuverture: () => void;
}

/** Durée d'un passage, en secondes : pour arriver sur une scène depuis la précédente, et pour en repartir en arrière. */
export interface Passage {
  aller: number;
  retour: number;
}

/** Durée des passages en secondes, au départ de l'étape indiquée ; `ouverture` précède la carte. */
export const DUREES = { ouverture: 2.5, plongee: 2.3, retour: 1.15 } as const;
