import { numeroDeBillet, type Billet } from '@/domaine/billets';
import { planDeVoiture, placesPrises, placesProposees } from '@/domaine/voitures';
import type { Reservation } from '@/etat/parcours';

/**
 * Le billet tel qu'il s'imprime, avant d'être composté. Il lui faut une place par voyageur : si la réservation n'en a pas
 * le compte (scène ouverte par son adresse), on complète avec des places libres.
 */
export function preparerLeBillet(r: Omit<Reservation, 'billet'>, total: number, maintenant: number): Billet {
  const plan = planDeVoiture(r.confort);
  const existantes = plan.compartiments.flatMap((c) => c.places.map((p) => p.numero));
  const choisies = [...new Set(r.places)].filter((n) => existantes.includes(n)).slice(0, r.voyageurs);
  const manquantes = r.voyageurs - choisies.length;
  const prises = [...placesPrises(r.ville, r.nuit, r.confort), ...choisies];
  const places = manquantes > 0 ? [...choisies, ...placesProposees(r.confort, prises, manquantes)] : choisies;
  return {
    numero: numeroDeBillet(`${r.ville}|${r.nuit}|${places.join(',')}|${maintenant}`),
    ville: r.ville,
    nuit: r.nuit,
    confort: r.confort,
    voiture: plan.voiture,
    places,
    voyageurs: r.voyageurs,
    options: [...r.options],
    total,
    emisLe: maintenant,
  };
}
