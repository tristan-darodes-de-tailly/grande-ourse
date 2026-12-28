import '@expo/metro-runtime';

import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { App } from 'expo-router/build/qualified-entry';
import { renderRootComponent } from 'expo-router/build/renderRootComponent';

// Sur le web, le moteur de dessin est un module WebAssembly : l'application ne démarre qu'une fois qu'il est chargé.
LoadSkiaWeb({ locateFile: (fichier) => `/${fichier}` }).then(() => renderRootComponent(App));
