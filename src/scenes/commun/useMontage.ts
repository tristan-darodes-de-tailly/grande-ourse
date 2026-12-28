import { useEffect, useState } from 'react';

/**
 * Monte une scène par morceaux : rend 0, puis 1, 2, 3… aux instants donnés, en millisecondes. Tout créer d'un coup retient l'affichage
 * et fige le passage en cours ; en plusieurs fois, chaque création tient entre deux images ou presque.
 * `instants` doit être une constante de module.
 */
export function useMontage(instants: readonly number[]): number {
  const [morceaux, setMorceaux] = useState(0);
  useEffect(() => {
    const attentes = instants.map((ms, i) => setTimeout(() => setMorceaux(i + 1), ms));
    return () => attentes.forEach(clearTimeout);
  }, [instants]);
  return morceaux;
}
