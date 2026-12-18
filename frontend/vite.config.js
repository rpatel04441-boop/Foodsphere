import http from 'node:http';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxyAgent = new http.Agent({
  keepAlive: true,
  maxSockets: 32,
  keepAliveMsecs: 15000,
});

function attachProxyErrorHandler(proxy) {
  proxy.on('error', (_err, _req, res) => {
    if (res && !res.headersSent && typeof res.writeHead === 'function') {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          status: 503,
          error: 'Service Unavailable',
          message: 'FoodSphere backend (port 8080) is unreachable. Start MySQL (3306) and Spring Boot (8080).',
        })
      );
    }
  });
}

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        agent: proxyAgent,
        configure: attachProxyErrorHandler,
      },
      '/uploads': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        agent: proxyAgent,
        configure: attachProxyErrorHandler,
      },
    },
  },
});
