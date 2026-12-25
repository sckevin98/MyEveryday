/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the app under /<repo>/, so the CI build sets BASE_PATH.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,webp,wasm,svg}'] },
      manifest: {
        name: 'MyEveryday',
        short_name: 'MyEveryday',
        description: 'Habits, Planer, Fitness, Kalorien und Spiele an einem Ort. Funktioniert offline.',
        lang: 'de',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#15181d',
        theme_color: '#15181d',
        // Long press on the app icon (Android).
        shortcuts: [{ name: 'Barcode scannen', short_name: 'Barcode', url: './#/today?add=scan', icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }] }],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
  },
});
