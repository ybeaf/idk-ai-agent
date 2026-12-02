import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';

export default defineConfig({
  plugins: [svelte()],
  root: '.',
  build: {
    outDir: 'dist',
    sourcemap: true,
    minify: 'esbuild',
  },
  resolve: {
    alias: {
      $core: resolve('./src/core'),
      $ui: resolve('./src/ui'),
      $providers: resolve('./src/providers'),
      $firewalls: resolve('./src/firewalls'),
      $compaction: resolve('./src/compaction'),
      $tools: resolve('./src/tools'),
      $workspace: resolve('./src/workspace'),
      $memory: resolve('./src/memory'),
      $themes: resolve('./src/themes'),
      $models: resolve('./src/models'),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});
