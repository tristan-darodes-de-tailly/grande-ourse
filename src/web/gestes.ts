import { router } from 'expo-router';

import { lireAdresse, type Parametres } from '@/domaine/etapes';
import { useParcours } from '@/etat/parcours';

export interface Geste {
  nom: string;
  reponse: string;
  parametres: Parametres;
}

export const GESTES: readonly Geste[] = [
  { nom: 'Faites défiler les villes', reponse: 'La caméra survole l’Europe, de ligne en ligne.', parametres: { etape: 'carte', ville: 'vienne' } },
  { nom: 'Tirez le billet dans la fente', reponse: 'Le composteur claque, poinçonne et tamponne.', parametres: { etape: 'compostage', ville: 'vienne', confort: 'couchette', places: '23' } },
  { nom: 'Faites glisser l’heure', reponse: 'La nuit défile à la fenêtre, le jour se lève.', parametres: { etape: 'voyage', ville: 'venise' } },
];

/** Mène le téléphone droit à la scène où ce geste se joue, avec une réservation neuve. */
export function essayer({ parametres }: Geste) {
  if (router.canDismiss()) router.dismissAll();
  const parcours = useParcours.getState();
  const depart = lireAdresse(parametres);
  const dejaLa = parcours.etape === depart.etape && depart.etape !== 'carte';
  parcours.recommencer();
  // Déjà sur cette scène : on repasse par la carte, sinon elle garderait le billet qu'on vient de composter.
  if (dejaLa) setTimeout(() => useParcours.getState().commencer(depart), 80);
  else parcours.commencer(depart);
}
