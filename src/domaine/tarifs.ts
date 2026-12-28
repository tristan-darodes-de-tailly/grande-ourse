export type Option = 'petit-dejeuner' | 'kit-nuit' | 'velo' | 'animal' | 'grand-bagage';

export const OPTIONS: readonly { id: Option; nom: string; prix: number; parVoyageur: boolean }[] = [
  { id: 'petit-dejeuner', nom: 'Petit-déjeuner', prix: 9, parVoyageur: true },
  { id: 'kit-nuit', nom: 'Kit nuit', prix: 6, parVoyageur: true },
  { id: 'velo', nom: 'Vélo', prix: 15, parVoyageur: false },
  { id: 'animal', nom: 'Animal', prix: 20, parVoyageur: false },
  { id: 'grand-bagage', nom: 'Grand bagage', prix: 12, parVoyageur: false },
];

export interface Prix {
  /** La place d'un voyageur, majoration comprise, sans les options. */
  parVoyageur: number;
  /** Toutes les places. */
  places: number;
  lignes: { id: Option; nom: string; montant: number }[];
  total: number;
}

export function prixDuVoyage({
  base,
  voyageurs,
  majoration,
  options,
}: {
  base: number;
  voyageurs: number;
  majoration: number;
  options: readonly Option[];
}): Prix {
  const parVoyageur = Math.round(base * majoration);
  const places = parVoyageur * voyageurs;
  const lignes = OPTIONS.filter((o) => options.includes(o.id)).map((o) => ({
    id: o.id,
    nom: o.nom,
    montant: o.parVoyageur ? o.prix * voyageurs : o.prix,
  }));
  return { parVoyageur, places, lignes, total: lignes.reduce((somme, ligne) => somme + ligne.montant, places) };
}

/** « 127 € ». */
export function euros(montant: number): string {
  return `${Math.round(montant)}\u00A0€`;
}
