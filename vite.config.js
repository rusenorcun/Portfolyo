import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000,
    open: false,
    // Geliştirirken iletişim formu ve CV bağlantıları çalışan konteynere gider
    // (docker compose up -d).
    proxy: {
      '/api': 'http://127.0.0.1:8070',
      '/cv': 'http://127.0.0.1:8070'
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
