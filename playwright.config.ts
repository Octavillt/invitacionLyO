import { defineConfig, devices } from '@playwright/test'

const URL_LOCAL = 'http://localhost:4173'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: URL_LOCAL,
  },
  webServer: {
    command: 'pnpm build && pnpm preview --port 4173 --strictPort',
    url: URL_LOCAL,
    reuseExistingServer: !process.env.CI,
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
