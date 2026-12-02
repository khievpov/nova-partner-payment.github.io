import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  // GitHub Pages serves this repo under /<repo-name>/. Set VITE_BASE in CI; locally it stays '/'.
  base: process.env.VITE_BASE || '/',
  plugins: [vue()],
  server: {
    port: 5173,
    // Forward /api calls to the Express backend during development.
    proxy: { '/api': 'http://localhost:4000' },
  },
});
