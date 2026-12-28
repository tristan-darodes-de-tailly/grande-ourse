import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const ici = (chemin: string) => fileURLToPath(new URL(chemin, import.meta.url));

/** Rend un dessin en image sans téléphone : la bibliothèque de dessin est remplacée par sa version pour Node. */
export default defineConfig({
  resolve: {
    alias: [
      { find: /^@shopify\/react-native-skia$/, replacement: ici('./skia.ts') },
      { find: '@', replacement: ici('../../src') },
    ],
  },
  test: { include: ['scripts/rendu/*.rendu.ts'], environment: 'node', root: ici('../..') },
});
