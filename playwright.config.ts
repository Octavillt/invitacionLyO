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
    // Datos bancarios FICTICIOS solo para probar la tarjeta de apoyo económico, con dos cuentas.
    env: {
      VITE_APOYO_BANCO: 'Banco de Ejemplo',
      VITE_APOYO_TITULAR: 'Titular de Ejemplo',
      VITE_APOYO_CLABE: '002180000000000000',
      VITE_APOYO_2_BANCO: 'Otro Banco de Ejemplo',
      VITE_APOYO_2_TITULAR: 'Otro Titular de Ejemplo',
      VITE_APOYO_2_CLABE: '638180000000000000',
      // API de confirmaciones FICTICIA: las pruebas la simulan con page.route (e2e/confirmacion.spec.ts).
      VITE_API_URL: 'https://api.prueba.invalid/exec',
    },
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
