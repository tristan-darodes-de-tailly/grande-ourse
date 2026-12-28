import { createRequire } from 'node:module';

import type { Skia as SkiaApi } from '@shopify/react-native-skia/lib/typescript/src/skia/types';

const require = createRequire(import.meta.url);
const initialiser = require('canvaskit-wasm/bin/full/canvaskit.js') as (options: { locateFile: (fichier: string) => string }) => Promise<unknown>;
const moteur = await initialiser({ locateFile: (fichier) => require.resolve(`canvaskit-wasm/bin/full/${fichier}`) });
(globalThis as { CanvasKit?: unknown }).CanvasKit = moteur;
const { JsiSkApi } = require('@shopify/react-native-skia/lib/commonjs/skia/web') as { JsiSkApi: (moteur: unknown) => SkiaApi };

export const Skia = JsiSkApi(moteur);

// Les énumérations (StrokeCap, PaintStyle…) viennent telles quelles de la bibliothèque.
export * from '@shopify/react-native-skia/lib/commonjs/skia/types';
