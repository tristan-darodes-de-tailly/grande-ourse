import { Platform } from 'react-native';

/**
 * Sur le web, une vue qui reçoit ses touchers d'un geste n'entend pas le clavier : ces propriétés la rendent atteignable
 * avec Tab, et la touche Entrée ou Espace y vaut un toucher. Sur un téléphone, elles n'existent pas.
 */
export function auClavier(faire: () => void): object {
  if (Platform.OS !== 'web') return {};
  return {
    tabIndex: 0,
    onKeyDown: (e: { key: string; preventDefault: () => void }) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      faire();
    },
    // Un lecteur d'écran envoie un clic sans pointeur ; celui d'une souris est déjà passé par le geste.
    onClick: (e: { detail?: number; nativeEvent?: { detail?: number } }) => {
      if ((e.nativeEvent?.detail ?? e.detail) === 0) faire();
    },
  };
}
