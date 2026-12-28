import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { lireAdresse, type Parametres } from '@/domaine/etapes';
import { useParcours } from '@/etat/parcours';
import { Scenographe } from '@/scenes/Scenographe';

/**
 * Le parcours de réservation. L'adresse peut ouvrir directement une étape, avec ce qui a été choisi avant elle :
 * `/?etape=voiture&ville=vienne&voyageurs=2&confort=couchette`.
 */
export default function Reservation() {
  const parametres = useLocalSearchParams<Parametres>();
  const cle = JSON.stringify(parametres);
  // Avant le premier affichage : la scène demandée doit se monter d'emblée, sans passer par la carte.
  const [traitee, setTraitee] = useState(() => {
    useParcours.getState().commencer(lireAdresse(parametres));
    return cle;
  });
  useEffect(() => {
    if (traitee === cle) return;
    useParcours.getState().commencer(lireAdresse(parametres));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- retient l'adresse déjà traitée
    setTraitee(cle);
  }, [cle, parametres, traitee]);
  return <Scenographe />;
}
