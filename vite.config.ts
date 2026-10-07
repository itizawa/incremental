import { defineConfig } from 'vitest/config';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// 公開のたびに Service Worker のキャッシュ名を変え、古い版のキャッシュを残さない
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle() {
      const source = readFileSync(resolve('sw/sw.js'), 'utf8').replace(
        '__BUILD_ID__',
        Date.now().toString(36),
      );
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: { main: resolve('index.html'), play: resolve('play/index.html') },
    },
  },
  plugins: [react(), serviceWorker()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
