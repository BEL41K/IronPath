import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Dev: the SPA talks to the gateway through the same origin, exactly like behind nginx in production.
const gatewayUrl = process.env.GATEWAY_URL ?? 'http://localhost:4000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // Explicit IPv4: on Windows "localhost" makes Vite listen on [::1] only, unreachable via 127.0.0.1.
    host: process.env.WEB_HOST ?? '127.0.0.1',
    port: Number(process.env.WEB_PORT ?? 5173),
    strictPort: true,
    proxy: { '/graphql': { target: gatewayUrl, changeOrigin: true } },
  },
  preview: {
    port: Number(process.env.WEB_PORT ?? 5173),
    proxy: { '/graphql': { target: gatewayUrl, changeOrigin: true } },
  },
  build: {
    chunkSizeWarningLimit: 900,
  },
});
