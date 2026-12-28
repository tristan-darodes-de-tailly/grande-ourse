interface Props {
  /** Vrai quand les polices sont là : avant, aucun texte ne s'affiche. */
  pret: boolean;
  children: React.ReactNode;
}

/** Sur un téléphone, l'application n'a pas de cadre : elle est chez elle. Voir `Cadre.web.tsx`. */
export function Cadre({ children }: Props) {
  return children;
}
