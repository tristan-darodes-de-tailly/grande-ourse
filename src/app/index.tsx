import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { lireAdresse } from '@/domaine/etapes';
import { useParcours } from '@/etat/parcours';
import { Scenographe } from '@/scenes/Scenographe';

/** Le parcours de réservation. L'adresse peut ouvrir directement une étape : `/?etape=destination&ville=vienne`. */
export default function Reservation() {
  const { etape, ville } = useLocalSearchParams<{ etape?: string; ville?: string }>();
  const commencer = () => useParcours.getState().commencer(lireAdresse({ etape, ville }));
  // Avant le premier affichage : la scène demandée doit se monter d'emblée, sans passer par la carte.
  const [adresse, setAdresse] = useState(() => {
    commencer();
    return `${etape}/${ville}`;
  });
  useEffect(() => {
    if (adresse === `${etape}/${ville}`) return;
    useParcours.getState().commencer(lireAdresse({ etape, ville }));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- retient l'adresse déjà traitée
    setAdresse(`${etape}/${ville}`);
  }, [adresse, etape, ville]);
  return <Scenographe />;
}
