import { DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import { Fraunces_600SemiBold, Fraunces_800ExtraBold } from '@expo-google-fonts/fraunces';
import { Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { preparerLaCarte } from '@/dessin/fondDeCarte';
import { couleurs } from '@/theme/couleurs';
import { Cadre } from '@/web/Cadre';

void SplashScreen.preventAutoHideAsync();

/** La carte est toujours dessous : une page annexe ouverte par son adresse sait où revenir. */
export const unstable_settings = { anchor: 'index' };

/** Une page annexe se pose sur la carte sans glissement : son passage est dessiné par la carte et par la page. */
const ANNEXE = { presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } } as const;

export default function Racine() {
  const [chargees, erreur] = useFonts({ Fraunces_600SemiBold, Fraunces_800ExtraBold, Manrope_500Medium, Manrope_700Bold, DMMono_500Medium });
  // Une police manquante ne doit pas laisser l'écran d'attente pour toujours : le système en prête une autre.
  const pret = chargees || erreur !== null;

  useEffect(() => {
    preparerLaCarte();
  }, []);
  useEffect(() => {
    if (pret) SplashScreen.hide();
  }, [pret]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: couleurs.nuit }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Cadre pret={pret}>
          {pret ? (
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: couleurs.nuit } }}>
              <Stack.Screen name="billets" options={ANNEXE} />
              <Stack.Screen name="carnet" options={ANNEXE} />
            </Stack>
          ) : null}
        </Cadre>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
