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

interface Caja {
  x: number
  y: number
  w: number
  h: number
}

/**
 * Luminancia relativa promedio (fórmula WCAG) de una captura de la pantalla: en la parte de arriba
 * (45 % del alto, donde van las caras) y en la caja del texto de la portada.
 */
async function medirPortada(page: Page, captura: Buffer, caja: Caja) {
  return page.evaluate(
    async ({ b64, caja }) => {
      const img = new Image()
      img.src = `data:image/png;base64,${b64}`
      await img.decode()
      const lienzo = document.createElement('canvas')
      lienzo.width = img.width
      lienzo.height = img.height
      const ctx = lienzo.getContext('2d')
      if (!ctx) throw new Error('sin canvas 2d')
      ctx.drawImage(img, 0, 0)
      const escala = img.width / window.innerWidth
      const lineal = (v: number) => {
        const c = v / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      const promedio = (x: number, y: number, w: number, h: number) => {
        const d = ctx.getImageData(Math.round(x * escala), Math.round(y * escala), Math.round(w * escala), Math.round(h * escala)).data
        let suma = 0
        let n = 0
        for (let i = 0; i + 2 < d.length; i += 16) {
          suma += 0.2126 * lineal(d[i] ?? 0) + 0.7152 * lineal(d[i + 1] ?? 0) + 0.0722 * lineal(d[i + 2] ?? 0)
          n++
        }
        return suma / n
      }
      return {
        arriba: promedio(0, 0, window.innerWidth, window.innerHeight * 0.45),
        texto: promedio(caja.x, caja.y, caja.w, caja.h),
      }
    },
    { b64: captura.toString('base64'), caja },
  )
}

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
    await expect(page.locator('section#mesa-de-regalos')).toHaveCSS('opacity', '1')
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
    expect(total).toBe(8)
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

  test('foto entre vestimenta y mesa de regalos: tamaño moderado y proporción 3:2', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const foto = page.getByAltText('Leslie y Octavio apoyados en un muro, frente a un edificio antiguo con cúpulas y campanario')
    await foto.scrollIntoViewIfNeeded()
    await expect.poll(() => foto.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
    const caja = await foto.boundingBox()
    const vestimenta = await page.locator('section#vestimenta').boundingBox()
    const regalos = await page.locator('section#mesa-de-regalos').boundingBox()
    if (!caja || !vestimenta || !regalos) throw new Error('faltan cajas')
    expect(caja.y).toBeGreaterThanOrEqual(vestimenta.y + vestimenta.height - 1)
    expect(caja.y + caja.height).toBeLessThanOrEqual(regalos.y + 1)
    // La foto original es chica (640 px): se muestra a 560 px de ancho como máximo y sin deformarse.
    const medida = await foto.evaluate((el: HTMLImageElement) => ({ w: el.offsetWidth, h: el.offsetHeight }))
    expect(medida.w).toBeLessThanOrEqual(560)
    expect(Math.abs(medida.w / medida.h - 1.5)).toBeLessThan(0.02)
    const ancho = page.viewportSize()?.width ?? 0
    expect(caja.x).toBeGreaterThanOrEqual(12)
    expect(caja.x + caja.width).toBeLessThanOrEqual(ancho - 12)
  })

  test('galería: acomodo en celular y en escritorio', async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const fotos = page.locator('section#galeria figure')
    await expect(fotos).toHaveCount(4)
    await fotos.first().scrollIntoViewIfNeeded()
    const [h1, v1, v2, h2] = await fotos.evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect()
        return { x: r.x, y: r.y, w: r.width, h: r.height }
      }),
    )
    const cerca = (a: number, b: number, tolerancia = 2) => Math.abs(a - b) <= tolerancia
    if (isMobile) {
      // Horizontal a lo ancho, las dos verticales lado a lado y otra horizontal a lo ancho.
      expect(cerca(h1.w, h2.w)).toBe(true)
      expect(h1.y + h1.h).toBeLessThanOrEqual(v1.y + 1)
      expect(cerca(v1.y, v2.y)).toBe(true)
      expect(v1.x + v1.w).toBeLessThanOrEqual(v2.x + 1)
      expect(v1.y + v1.h).toBeLessThanOrEqual(h2.y + 1)
      expect(cerca(h1.w / h1.h, 1.5, 0.02)).toBe(true)
      expect(cerca(v1.h / v1.w, 1.5, 0.02)).toBe(true)
    } else {
      // Escritorio: vertical | dos horizontales apiladas | vertical, todas con la misma altura total.
      expect(v1.x + v1.w).toBeLessThanOrEqual(h1.x + 1)
      expect(h1.x + h1.w).toBeLessThanOrEqual(v2.x + 1)
      expect(cerca(h1.x, h2.x)).toBe(true)
      expect(h1.y + h1.h).toBeLessThanOrEqual(h2.y + 1)
      expect(cerca(v1.y, h1.y)).toBe(true)
      expect(cerca(v1.y + v1.h, h2.y + h2.h)).toBe(true)
      expect(cerca(v2.y, v1.y) && cerca(v2.h, v1.h)).toBe(true)
      // En pantallas anchas la galería usa más espacio que el texto (hasta 960 px).
      expect(v2.x + v2.w - v1.x).toBeGreaterThan(900)
    }
  })

  test('la portada usa la foto vertical en celular y la horizontal en escritorio', async ({ page, isMobile }) => {
    await page.goto('/')
    const portada = page.locator('header img')
    await expect.poll(() => portada.evaluate((el: HTMLImageElement) => el.currentSrc)).toContain(
      isMobile ? 'portada-movil.webp' : 'portada-escritorio.webp',
    )
  })

  test('portada: el velo no opaca la foto y el texto sigue legible', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.waitForFunction(() => {
      const img = document.querySelector<HTMLImageElement>('header img')
      return !!img && img.complete && img.naturalWidth > 0
    })
    // El texto lleva una sombra suave para leerse sobre cualquier parte de la foto.
    await expect.poll(() => page.locator('header h1').evaluate((el) => getComputedStyle(el).textShadow)).not.toBe('none')
    const caja = await page.locator('header h1').evaluate((h1) => {
      const r = (h1.parentElement ?? h1).getBoundingClientRect()
      return { x: r.x, y: r.y, w: r.width, h: r.height }
    })
    // Solo se mide el fondo: se oculta el texto.
    await page.addStyleTag({ content: 'header [class*="contenido"], header [class*="desliza"] { visibility: hidden !important }' })
    const sinVelo = await page.addStyleTag({ content: 'header [class*="velo"] { display: none !important }' })
    const fotoSola = await medirPortada(page, await page.screenshot(), caja)
    await sinVelo.evaluate((nodo) => (nodo as Element).remove())
    const conVelo = await medirPortada(page, await page.screenshot(), caja)
    // Arriba (caras y paisaje) el velo casi no oscurece la foto.
    expect(conVelo.arriba / fotoSola.arriba).toBeGreaterThanOrEqual(0.95)
    // Detrás del texto blanco el contraste promedio es de al menos 3.4:1.
    expect(1.05 / (conVelo.texto + 0.05)).toBeGreaterThanOrEqual(3.4)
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
