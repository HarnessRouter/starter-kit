import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { KIT_BASE } from './src/lib/kit.js';

// Served by the HarnessRouter console at /kits/memory-demo (and framed at /embed/memory-demo,
// which serves the same index.html), so every asset is requested from the kit's own path.
export default defineConfig({
  base: KIT_BASE,
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:3000' } },
  build: { outDir: 'dist', emptyOutDir: true },
});
