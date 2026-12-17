import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Konfigurasi Vite:
// - build ke dist/ (disajikan oleh API Gateway NestJS)
// - dev server mem-proxy /api dan /uploads ke gateway :3000
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:3000', changeOrigin: true },
      '/uploads': { target: 'http://127.0.0.1:3000', changeOrigin: true },
    },
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 900,
  },
});
