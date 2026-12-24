import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 5173, host: true },
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rollupOptions: { output: { manualChunks: (id: string) => (id.includes('node_modules/three') ? 'motore' : undefined) } },
  },
});
