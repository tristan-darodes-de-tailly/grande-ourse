import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Une vibration brève, sur téléphone seulement. S'appelle depuis React ; depuis un geste : `scheduleOnRN(vibrer, 'leger')`.
 * Un appareil sans moteur de vibration ne doit jamais faire échouer un geste.
 */
export function vibrer(force: 'leger' | 'net' | 'succes' = 'leger'): void {
  if (Platform.OS === 'web') return;
  const vibration =
    force === 'succes'
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.impactAsync(force === 'net' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  vibration.catch(() => {});
}
