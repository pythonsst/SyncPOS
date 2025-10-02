// import { defineConfig } from 'vite'
// import preact from '@preact/preset-vite'

// // https://vite.dev/config/
// export default defineConfig({
//   plugins: [preact()],
// })

// vite.config.ts
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import path from 'node:path';

export default defineConfig({
  plugins: [preact()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@application': path.resolve(__dirname, 'src/application'),
      '@domain': path.resolve(__dirname, 'src/domain'),
      '@infra': path.resolve(__dirname, 'src/infra'),
    },
  },
});
