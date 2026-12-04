// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Dev only: forward function calls to `netlify functions:serve` (port 9999)
    proxy: { '/.netlify/functions': 'http://localhost:9999' },
  },
});