import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const isElectronBuild = process.env.ELECTRON === '1';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    ...(!isElectronBuild
      ? [
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['icon.svg', 'assets/models/*.glb'],
            manifest: {
              name: 'StudyFort 3D — Cambridge 3D Study Game World',
              short_name: 'StudyFort 3D',
              description:
                '100% Offline 3D Desktop & WebGL study game world aligned with the Cambridge Pathway (Years 7–13).',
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
              maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
              globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,glb}'],
            },
          }),
        ]
      : []),
  ],
  build: {
    chunkSizeWarningLimit: 1200,
  },
});
