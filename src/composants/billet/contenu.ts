import type { Billet } from '@/domaine/billets';
import { majoration, nuitDepuisCle } from '@/domaine/calendrier';
import { arretsDe, DESTINATIONS } from '@/domaine/destinations';
import { heure } from '@/domaine/heures';
import { OPTIONS, euros, prixDuVoyage } from '@/domaine/tarifs';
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

/** Le verso : le compte détaillé et les arrêts de la nuit. */
export interface Detail {
  emis: string;
  /** Places d'abord, puis chaque option ; la somme fait toujours le total imprimé au recto. */
  compte: { nom: string; montant: string }[];
  total: string;
  arrets: { nom: string; heure: string }[];
}

const deuxChiffres = (n: number) => String(n).padStart(2, '0');

export function detailler(billet: Billet): Detail {
  const nuit = nuitDepuisCle(billet.nuit);
  const { lignes } = prixDuVoyage({
    base: DESTINATIONS[billet.ville].prix[billet.confort],
    voyageurs: billet.voyageurs,
    majoration: nuit ? majoration(nuit) : 1,
    options: billet.options,
  });
  const options = lignes.reduce((somme, l) => somme + l.montant, 0);
  const n = billet.voyageurs;
  const place = { siege: 'Siège', couchette: 'Couchette', cabine: 'Place en cabine' }[billet.confort];
  const emis = new Date(billet.emisLe);
  return {
    emis: `${deuxChiffres(emis.getDate())}/${deuxChiffres(emis.getMonth() + 1)}/${emis.getFullYear()}`,
    compte: [{ nom: n > 1 ? `${place} × ${n}` : place, montant: euros(billet.total - options) }, ...lignes.map((l) => ({ nom: l.nom, montant: euros(l.montant) }))],
    total: euros(billet.total),
    arrets: arretsDe(billet.ville).map((a) => ({ nom: a.nom, heure: heure(a.minutes) })),
  };
}
