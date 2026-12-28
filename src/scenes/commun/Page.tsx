import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';

/** Donne sa taille réelle à une page : sur Android, celle de la fenêtre oublie la zone des boutons du système. */
export function Page({ children }: { children: (largeur: number, hauteur: number) => React.ReactNode }) {
  const [taille, setTaille] = useState({ largeur: 0, hauteur: 0 });
  const mesurer = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setTaille((avant) => (avant.largeur === width && avant.hauteur === height ? avant : { largeur: width, hauteur: height }));
  };
  return (
    <View style={{ flex: 1 }} onLayout={mesurer}>
      {taille.largeur > 0 ? children(taille.largeur, taille.hauteur) : null}
    </View>
  );
}
