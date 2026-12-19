import { expect, test, type Page } from '@playwright/test'

const SECCIONES = [
  'bienvenida',
  'cuenta-regresiva',
  'nuestra-historia',
  'detalles',
  'itinerario',
  'vestimenta',
  'mesa-de-regalos',
  'galeria',
  'confirmacion',
]

/** Recorre la página hasta el final para disparar apariciones y fotos diferidas. */
async function recorrer(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 60))
    }
    window.scrollTo(0, document.body.scrollHeight)
  })
}

test.describe('invitación', () => {
  test('carga sin errores de consola ni recursos rotos', async ({ page }) => {
    const errores: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error') errores.push(m.text())
    })
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errores.push(`${r.status()} ${r.url()}`)
    })
    await page.goto('/')
    await recorrer(page)
    await page.waitForLoadState('networkidle')
    expect(errores).toEqual([])
  })

  test('la portada muestra el monograma, el titular y la fecha', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Leslie & Octavio' })).toBeVisible()
    await expect(page.getByText('¡Nos casamos!')).toBeVisible()
    await expect(page.getByText('Viernes 19 de febrero de 2027').first()).toBeVisible()
  })

  test('todas las secciones aparecen al hacer scroll', async ({ page }) => {
    await page.goto('/')
    await recorrer(page)
    for (const id of SECCIONES) {
      const seccion = page.locator(`section#${id}`)
      await expect(seccion, id).toHaveClass(/visible/)
      await expect(seccion, id).toHaveCSS('opacity', '1')
    }
  })

  test('con movimiento reducido las secciones se ven sin esperar animación', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    // Sin hacer scroll: una sección lejana ya debe tener opacidad completa.
    await expect(page.locator('section#galeria')).toHaveCSS('opacity', '1')
  })

  test('no hay scroll horizontal', async ({ page }) => {
    await page.goto('/')
    await recorrer(page)
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(desborde).toBeLessThanOrEqual(0)
  })

  test('todas las fotos cargan', async ({ page }) => {
    await page.goto('/')
    await recorrer(page)
    const imagenes = page.locator('img')
    const total = await imagenes.count()
    expect(total).toBeGreaterThanOrEqual(9)
    for (let i = 0; i < total; i++) {
      const img = imagenes.nth(i)
      await img.scrollIntoViewIfNeeded()
      await expect
        .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), {
          message: (await img.getAttribute('src')) ?? '',
        })
        .toBe(true)
    }
  })

  test('la portada usa la foto vertical en celular y la horizontal en escritorio', async ({ page, isMobile }) => {
    await page.goto('/')
    const portada = page.locator('header img')
    await expect.poll(() => portada.evaluate((el: HTMLImageElement) => el.currentSrc)).toContain(
      isMobile ? 'portada-movil.webp' : 'portada-escritorio.webp',
    )
  })

  test('las fuentes de la invitación se cargan', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const cargadas = await page.evaluate(() => ({
      script: document.fonts.check('48px "Great Vibes"'),
      titulo: document.fonts.check('32px "Cormorant Garamond"'),
      texto: document.fonts.check('16px "Montserrat"'),
    }))
    expect(cargadas).toEqual({ script: true, titulo: true, texto: true })
  })

  test('"Desliza" lleva a la bienvenida', async ({ page }) => {
    // El indicador rebota sin fin; con movimiento reducido queda quieto y Playwright puede tocarlo.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByRole('link', { name: 'Desliza' }).click()
    await expect(page).toHaveURL(/#bienvenida$/)
    await expect(page.locator('section#bienvenida')).toBeInViewport()
  })

  test('la cuenta regresiva avanza', async ({ page }) => {
    await page.goto('/')
    const segundos = page.locator('section#cuenta-regresiva').getByText('Segundos').locator('xpath=preceding-sibling::*[1]')
    const antes = await segundos.textContent()
    await expect.poll(() => segundos.textContent(), { timeout: 3_000 }).not.toBe(antes)
  })

  test('el botón .ics descarga el archivo del evento', async ({ page }) => {
    await page.goto('/')
    const [descarga] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Descargar .ics' }).click(),
    ])
    expect(descarga.suggestedFilename()).toBe('boda-lyo.ics')
  })

  test('la cabecera evita buscadores y trae la tarjeta para compartir', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    const imagen = await page.locator('meta[property="og:image"]').getAttribute('content')
    expect(imagen).toMatch(/^https?:\/\/.+\/fotos\/vista-previa\.jpg$/)
    const respuesta = await page.request.get(new URL(imagen ?? '').pathname)
    expect(respuesta.status()).toBe(200)
    expect(respuesta.headers()['content-type']).toContain('image/jpeg')
  })

  test('apoyo económico: muestra la CLABE y la copia al portapapeles', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/')
    const seccion = page.locator('section#mesa-de-regalos')
    await expect(seccion.getByRole('heading', { level: 3, name: 'Apoyo económico' })).toBeVisible()
    await expect(seccion.getByText('0021 8000 0000 0000 00')).toBeVisible()
    await seccion.getByRole('button', { name: 'Copiar CLABE' }).click()
    await expect(seccion.getByRole('status')).toHaveText(/CLABE copiada/)
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('002180000000000000')
  })

  test('el panel privado existe como página estática', async ({ page }) => {
    const respuesta = await page.goto('/panel/')
    expect(respuesta?.status()).toBe(200)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })
})
