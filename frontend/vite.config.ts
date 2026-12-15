import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function resolveFromHere(relPath: string): string {
  return decodeURIComponent(new URL(relPath, import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
}

export default defineConfig({
  base: '/GIS-/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolveFromHere('./src'),
      '@datasets': resolveFromHere('../datasets'),
    },
  },
  server: {
    fs: {
      allow: ['..'],
    },
  },
});
