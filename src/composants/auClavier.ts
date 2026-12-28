import { Platform, type ViewProps } from 'react-native';

/**
 * Rend une vue atteignable et activable au clavier dans un navigateur (Entrée ou Espace), sans en faire un bouton React :
 * le geste qui l'entoure garde la main sur les touchers. Sur téléphone, n'ajoute rien.
 */
export function auClavier(activer: () => void): ViewProps {
  if (Platform.OS !== 'web') return {};
  return {
    tabIndex: 0,
    onKeyDown: (e) => {
      const { key } = e.nativeEvent;
      if (key !== 'Enter' && key !== ' ') return;
      e.preventDefault();
      activer();
    },
  };
}
