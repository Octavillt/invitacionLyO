import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  webServer: {
    command: 'pnpm build && pnpm preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
  },
  projects: [
    {
      name: 'movil-android',
      use: { ...devices['Pixel 7'] },
    },
    {
      // WebKit no está instalado; el iPhone se prueba con Chromium.
      name: 'movil-iphone',
      use: { ...devices['iPhone 14'], browserName: 'chromium' },
    },
    {
      name: 'escritorio',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
