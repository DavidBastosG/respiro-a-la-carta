import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify('1.0.0'),
  },
  build: {
    outDir: '../public/juegos',
    emptyOutDir: true,
    target: 'es2022',
  },
  test: {
    environment: 'node',
  },
});
