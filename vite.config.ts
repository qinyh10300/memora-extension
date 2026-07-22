import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** Keeps manifest.json at the project root while including it in every build. */
function manifestPlugin(): Plugin {
  return {
    name: 'memora-manifest',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.json',
        source: readFileSync(fromRoot('./manifest.json'), 'utf8'),
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), manifestPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: fromRoot('./popup.html'),
        serviceWorker: fromRoot('./src/background/serviceWorker.ts'),
        extractor: fromRoot('./src/content/extractor.ts'),
      },
      output: {
        entryFileNames: (chunk) => {
          if (chunk.name === 'serviceWorker') return 'background/serviceWorker.js';
          if (chunk.name === 'extractor') return 'content/extractor.js';
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    alias: {
      '@': fromRoot('./src'),
    },
  },
});
