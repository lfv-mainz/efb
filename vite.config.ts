/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const icon = (size: number, purpose = 'any') => ({
  src: `icon-${size}.png`,
  sizes: `${size}x${size}`,
  type: 'image/png',
  purpose,
});

// Only the hosts the app talks to. Built pages only: the dev server needs inline scripts.
const metarOrigin = process.env.VITE_METAR_URL ? ` ${new URL(process.env.VITE_METAR_URL).origin}` : '';
const POLICY = [
  "default-src 'self'",
  `connect-src 'self' https://api.brightsky.dev https://nominatim.openstreetmap.org${metarOrigin}`,
  "img-src 'self' data: https://www.yr.no https://edfz.de",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY },
      injectTo: 'head-prepend',
    },
  ],
};

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    contentSecurityPolicy,
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Electronic Flight Bag LFV Mainz',
        short_name: 'EFB',
        lang: 'de',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        icons: [icon(192), icon(512), icon(512, 'maskable')],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,woff2}'],
        clientsClaim: true,
        // Local first: keep the last meteogram for offline use. It shows its own dates.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('/meteogram.svg'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'meteogram',
              matchOptions: { ignoreSearch: true },
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 1, maxAgeSeconds: 2 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
  },
});
