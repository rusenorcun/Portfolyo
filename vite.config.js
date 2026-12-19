import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000,
    open: false,
    // Geliştirirken iletişim formu ve CV bağlantıları çalışan konteynere gider
    // (docker compose up -d).
    proxy: {
      '/api': 'http://127.0.0.1:8070',
      '/cv': 'http://127.0.0.1:8070',
      '/embed/agent': { target: 'http://127.0.0.1:9000', changeOrigin: true, rewrite: p => p.replace(/^\/embed\/agent/, '') },
      '/embed/kitap': { target: 'http://127.0.0.1:8080', changeOrigin: true, rewrite: p => p.replace(/^\/embed\/kitap/, '') },
      '/embed/solovix': { target: 'http://127.0.0.1:11110', changeOrigin: true, rewrite: p => p.replace(/^\/embed\/solovix/, '') },
      '/embed/polling': { target: 'http://127.0.0.1:11120', changeOrigin: true, rewrite: p => p.replace(/^\/embed\/polling/, '') }
    },
    watch: {
      ignored: ['**/docs/**', '**/server/**', '**/bakim/**', '**/*.tmp', '**/*.swp', '**/*.crswap']
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
