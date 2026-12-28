import { describe, expect, it } from 'vitest';

import { imprimer } from '@/composants/billet/contenu';
import { assainirBillets } from '@/domaine/billets';
import { placesPrises } from '@/domaine/voitures';
import { preparerLeBillet } from '@/scenes/compostage/brouillon';

const demande = { ville: 'venise', nuit: '2027-01-08', voyageurs: 2, confort: 'couchette', places: [24, 23], options: ['velo'] } as const;
const reservation = (change = {}) => ({ ...demande, places: [...demande.places], options: [...demande.options], ...change });

describe('billet du compostage', () => {
  it('reprend la réservation et passe le contrôle du stockage', () => {
    const billet = preparerLeBillet(reservation(), 243, 1_800_000_000_000);
    expect(billet).toMatchObject({ ville: 'venise', voiture: 14, places: [24, 23], total: 243 });
    expect(assainirBillets([billet])).toEqual([billet]);
  });

  it('complète les places manquantes avec des places libres', () => {
    const billet = preparerLeBillet(reservation({ places: [], voyageurs: 4 }), 400, 1);
    expect(billet.places).toHaveLength(4);
    expect(billet.places.some((p) => placesPrises('venise', demande.nuit, 'couchette').includes(p))).toBe(false);
    expect(assainirBillets([billet])).toHaveLength(1);
  });

  it('ne donne pas deux fois le même numéro à deux achats identiques', () => {
    expect(preparerLeBillet(reservation(), 243, 1).numero).not.toBe(preparerLeBillet(reservation(), 243, 2).numero);
  });
});

describe('ce qui est imprimé', () => {
  it('écrit les places dans l’ordre et la date en clair', () => {
    const texte = imprimer(preparerLeBillet(reservation(), 243, 1));
    expect(texte).toMatchObject({ ville: 'Venise', places: 'Couchettes 23, 24', date: 'ven. 8 janvier 2027', dateCourte: '08 JANV. 2027', options: 'Vélo' });
  });

  it('désigne une cabine par son numéro', () => {
    const billet = preparerLeBillet(reservation({ confort: 'cabine', places: [3, 4] }), 400, 1);
    expect(imprimer(billet).places).toBe('Cabine 2');
  });
});
