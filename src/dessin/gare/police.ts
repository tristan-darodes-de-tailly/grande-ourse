import { DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import { useFont, type SkFont } from '@shopify/react-native-skia';

/** La chasse fixe de l'application, pour ce qui s'écrit dans une toile. Nulle tant qu'elle n'est pas lue. */
export const usePolice = (corps: number): SkFont | null => useFont(DMMono_500Medium, corps);
