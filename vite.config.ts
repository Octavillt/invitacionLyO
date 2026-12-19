import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// URL pública por omisión; en CI se define con la variable de entorno real.
process.env.VITE_SITE_URL ??= 'http://localhost:4173/'

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  build: { rollupOptions: { input: {
    main: resolve(import.meta.dirname, 'index.html'),
    panel: resolve(import.meta.dirname, 'panel/index.html'),
  } } },
})
