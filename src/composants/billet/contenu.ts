import type { Billet } from '@/domaine/billets';
import { nuitDepuisCle } from '@/domaine/calendrier';
import { DESTINATIONS } from '@/domaine/destinations';
import { heure } from '@/domaine/heures';
import { OPTIONS, euros } from '@/domaine/tarifs';
import { planDeVoiture } from '@/domaine/voitures';

/** Ce qui est imprimé sur un billet, prêt à être posé. */
export interface Imprime {
  depart: string;
  arrivee: string;
  ville: string;
  date: string;
  /** « 08 JANV. 2027 », pour le tampon dateur. */
  dateCourte: string;
  voyageurs: string;
  voiture: string;
  places: string;
  options: string;
  total: string;
}

const MOIS_COURTS = ['JANV.', 'FÉVR.', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'];

function libelleDesPlaces({ confort, places }: Billet): string {
  const numeros = [...places].sort((a, b) => a - b);
  if (confort === 'cabine') {
    // Une cabine se reconnaît à son numéro, pas à celui de ses lits.
    const cabines = planDeVoiture('cabine').compartiments.filter((c) => c.places.some((p) => numeros.includes(p.numero))).map((c) => c.numero);
    return `${cabines.length > 1 ? 'Cabines' : 'Cabine'} ${cabines.join(', ')}`;
  }
  const nom = confort === 'siege' ? 'Siège' : 'Couchette';
  return `${nom}${numeros.length > 1 ? 's' : ''} ${numeros.join(', ')}`;
}

export function imprimer(billet: Billet): Imprime {
  const destination = DESTINATIONS[billet.ville];
  const nuit = nuitDepuisCle(billet.nuit);
  const options = OPTIONS.filter((o) => billet.options.includes(o.id)).map((o) => o.nom);
  return {
    depart: heure(destination.depart),
    arrivee: heure(destination.arrivee),
    ville: destination.nom,
    date: nuit ? `${nuit.jourCourt} ${nuit.jour === 1 ? '1er' : nuit.jour} ${nuit.nomDuMois} ${nuit.annee}` : billet.nuit,
    dateCourte: nuit ? `${String(nuit.jour).padStart(2, '0')} ${MOIS_COURTS[nuit.mois - 1] ?? ''} ${nuit.annee}` : billet.nuit,
    voyageurs: String(billet.voyageurs),
    voiture: `n° ${billet.voiture}`,
    places: libelleDesPlaces(billet),
    options: options.length ? options.join(', ') : 'Aucune',
    total: euros(billet.total),
  };
}
