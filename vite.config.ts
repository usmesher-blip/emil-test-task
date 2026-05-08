import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
  },
  server: {
    proxy: {
      // Browser calls /api/anthropic/... → Vite forwards to api.anthropic.com
      // This avoids CORS entirely — the request leaves from the Node.js server, not the browser.
      '/api/anthropic': {
        target: 'https://api.anthropic.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/anthropic/, ''),
        secure: true,
      },
    },
  },
});
