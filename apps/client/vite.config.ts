import { defineConfig, type Plugin } from 'vite';
// @ts-expect-error: strumento senza tipi
import { leggeri } from '../../tools/leggeri.mjs';

export default defineConfig({
  plugins: [leggeri() as Plugin],
  server: { port: 5173, host: true },
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rollupOptions: { output: { manualChunks: (id: string) => (id.includes('node_modules/three') ? 'motore' : undefined) } },
  },
});
