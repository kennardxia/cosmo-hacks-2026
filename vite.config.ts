import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'StudyFort 3D — Cambridge 3D Study Game Hub',
        short_name: 'StudyFort 3D',
        description:
          'Offline-first 3D WebGL study game hub aligned with the Cambridge Pathway (Years 7–13).',
        theme_color: '#0C1418',
        background_color: '#0C1418',
        display: 'standalone',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
    }),
  ],
  build: {
    chunkSizeWarningLimit: 850,
  },
});
