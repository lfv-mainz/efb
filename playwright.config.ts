import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4173', locale: 'de-DE' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Pixel 7'], locale: 'de-DE' } },
    { name: 'webkit', use: { ...devices['iPhone 14'], locale: 'de-DE' } },
  ],
});
