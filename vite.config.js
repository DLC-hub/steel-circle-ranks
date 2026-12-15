import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  base: './',
  build: {
    rollupOptions: {
      input: {
        index: 'rank_structure.html',
      },
      output: {
        entryFileNames: 'index.html',
      },
    },
  },
});
