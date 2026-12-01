import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    visualizer({
      filename: 'dist/bundle-stats.json',
      template: 'raw-data',
      gzipSize: true,
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)/,
              priority: 30,
            },
            {
              name: 'vendor-mui-icons',
              test: /node_modules[\\/]@mui[\\/]icons-material/,
              priority: 25,
            },
            {
              name: 'vendor-mui',
              test: /node_modules[\\/](@mui|@emotion|@popperjs)/,
              priority: 20,
            },
            {
              name: 'vendor-forms',
              test: /node_modules[\\/](react-hook-form|@hookform|zod|axios)/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
});
