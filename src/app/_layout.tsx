import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function Racine() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#0B1026' }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0B1026' } }} />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
