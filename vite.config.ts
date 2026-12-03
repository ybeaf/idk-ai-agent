import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [svelte()],
  base: './', // Required for Electron file:// protocol
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    minify: true,
    target: 'esnext',
  },
  resolve: {
    alias: {
      $core: '/src/core',
      $ui: '/src/ui',
      $providers: '/src/providers',
      $firewalls: '/src/firewalls',
      $compaction: '/src/compaction',
      $tools: '/src/tools',
      $workspace: '/src/workspace',
      $memory: '/src/memory',
      $themes: '/src/themes',
      $models: '/src/models',
    },
  },
});