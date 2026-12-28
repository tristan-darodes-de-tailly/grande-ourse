import { useLocalSearchParams } from 'expo-router';

import { Carnet } from '@/scenes/carnet/Carnet';
import { Page } from '@/scenes/commun/Page';

/** « Le carnet ». `/carnet?nouvelle=vienne` allume sous les yeux du voyageur l'étoile de sa dernière réservation vers Vienne. */
export default function LeCarnet() {
  const { nouvelle } = useLocalSearchParams<{ nouvelle?: string }>();
  return <Page>{(largeur, hauteur) => <Carnet key={nouvelle ?? ''} largeur={largeur} hauteur={hauteur} ville={nouvelle} />}</Page>;
}
