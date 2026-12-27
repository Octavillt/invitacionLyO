import { expect, test, type Page } from '@playwright/test'

const SECCIONES = [
  'bienvenida',
  'cuenta-regresiva',
  'nuestra-historia',
  'detalles',
  'itinerario',
  'vestimenta',
  'apoyo-economico',
  'galeria',
  'confirmacion',
  'regalos',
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

/**
 * Cuánto se amplía cada foto respecto a sus píxeles reales en la pantalla actual.
 * Más de 1 significa que el navegador inventa píxeles y la foto se ve borrosa o pixeleada.
 */
async function medirAmpliacion(page: Page) {
  await page.goto('/')
  await recorrer(page)
  const cargadas = () =>
    page.evaluate(() => [...document.querySelectorAll('img')].every((img) => img.complete && img.naturalWidth > 0))
  await expect.poll(cargadas).toBe(true)
  return page.evaluate(() =>
    [...document.querySelectorAll('img')].map((img) => ({
      foto: new URL(img.currentSrc).pathname.split('/').pop() ?? '',
      ampliacion: Math.max(img.offsetWidth / img.naturalWidth, img.offsetHeight / img.naturalHeight) * window.devicePixelRatio,
    })),
  )
}

/** Pantallas de alta densidad donde las fotos se veían pixeleadas. `portada` es el máximo aceptado para esa foto. */
const PANTALLAS_NITIDAS = [
  { nombre: 'iPhone', ancho: 390, alto: 844, densidad: 3, foto: 'portada-movil.webp', portada: 1.05 },
  { nombre: 'iPhone Pro Max', ancho: 430, alto: 932, densidad: 3, foto: 'portada-movil.webp', portada: 1.15 },
  { nombre: 'Android', ancho: 412, alto: 915, densidad: 2.625, foto: 'portada-movil.webp', portada: 1.05 },
  { nombre: 'iPad vertical', ancho: 820, alto: 1180, densidad: 2, foto: 'portada-movil.webp', portada: 1.05 },
  // El original mide 2494 px de ancho: en pantallas retina grandes no hay más píxeles que mostrar.
  { nombre: 'Mac retina', ancho: 1440, alto: 900, densidad: 2, foto: 'portada-escritorio.webp', portada: 1.4 },
]

test.describe('nitidez de las fotos', () => {
  for (const { nombre, ancho, alto, densidad, foto, portada } of PANTALLAS_NITIDAS) {
    test(`${nombre}: ninguna foto se amplía más de lo aceptable`, async ({ browser, isMobile }) => {
      test.skip(isMobile, 'cada pantalla se define aquí; basta correrla en un proyecto')
      const contexto = await browser.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: densidad })
      const page = await contexto.newPage()
      const [principal, ...resto] = await medirAmpliacion(page)
      expect(principal.foto).toBe(foto)
      expect(principal.ampliacion, principal.foto).toBeLessThanOrEqual(portada)
      expect(resto).toHaveLength(7)
      for (const { foto: archivo, ampliacion } of resto) expect(ampliacion, archivo).toBeLessThanOrEqual(1)
      await contexto.close()
    })
  }
})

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
    await expect(page.getByText('¡Nos casamos!', { exact: true })).toBeVisible()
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
    await expect(page.locator('section#regalos')).toHaveCSS('opacity', '1')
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

  test('foto entre itinerario y vestimenta: tamaño moderado, proporción 3:2 y fondo que une las dos secciones', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const foto = page.getByAltText('Leslie y Octavio apoyados en un muro, frente a un edificio antiguo con cúpulas y campanario')
    await foto.scrollIntoViewIfNeeded()
    await expect.poll(() => foto.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
    const caja = await foto.boundingBox()
    const itinerario = await page.locator('section#itinerario').boundingBox()
    const vestimenta = await page.locator('section#vestimenta').boundingBox()
    if (!caja || !itinerario || !vestimenta) throw new Error('faltan cajas')
    expect(caja.y).toBeGreaterThanOrEqual(itinerario.y + itinerario.height - 1)
    expect(caja.y + caja.height).toBeLessThanOrEqual(vestimenta.y + 1)
    // La banda de la foto pasa del fondo de Itinerario (arriba) al de Código de vestimenta (abajo).
    const fondos = await page.evaluate(() => {
      const fondo = (selector: string) => getComputedStyle(document.querySelector(selector) as Element).backgroundColor
      const banda = document.querySelector('img[alt^="Leslie y Octavio apoyados en un muro"]')?.closest('figure')?.parentElement
      return {
        banda: banda ? getComputedStyle(banda).backgroundImage : '',
        itinerario: fondo('section#itinerario'),
        vestimenta: fondo('section#vestimenta'),
      }
    })
    expect(fondos.itinerario).not.toBe(fondos.vestimenta)
    const arriba = fondos.banda.indexOf(fondos.itinerario)
    const abajo = fondos.banda.indexOf(fondos.vestimenta)
    expect(arriba, fondos.banda).toBeGreaterThanOrEqual(0)
    expect(abajo, fondos.banda).toBeGreaterThan(arriba)
    // Tamaño moderado: 560 px de ancho como máximo y sin deformarse.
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

  test('regalos: discreto, al final y sin el apoyo económico', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    // Ya no hay mesa de regalos.
    await expect(page.locator('section#mesa-de-regalos')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Ver mesa' })).toHaveCount(0)
    const seccion = page.locator('section#regalos')
    await seccion.scrollIntoViewIfNeeded()
    // Va después de "Confirma tu asistencia" y antes del pie.
    const confirmacion = await page.locator('section#confirmacion').boundingBox()
    const caja = await seccion.boundingBox()
    const pie = await page.locator('footer').boundingBox()
    if (!confirmacion || !caja || !pie) throw new Error('faltan cajas')
    expect(caja.y).toBeGreaterThanOrEqual(confirmacion.y + confirmacion.height - 1)
    expect(caja.y + caja.height).toBeLessThanOrEqual(pie.y + 1)
    // Discreto: cabe en una pantalla y su título es más chico que el de las demás secciones.
    expect(caja.height).toBeLessThanOrEqual(page.viewportSize()?.height ?? 0)
    const titulo = seccion.getByRole('heading', { level: 2, name: 'Regalos' })
    await expect(titulo).toBeVisible()
    const tamañoTitulo = await titulo.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    const tamañoOtro = await page
      .locator('section#vestimenta h2')
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    expect(tamañoTitulo).toBeLessThan(tamañoOtro)
    await expect(seccion.getByText('El día de la boda habrá lluvia de sobres.')).toBeVisible()
    await expect(seccion.getByText('Apoyo económico')).toHaveCount(0)
    await expect(seccion.getByRole('button')).toHaveCount(0)
  })

  test('apoyo económico: tarjeta entre vestimenta y galería, con los datos bancarios desplegables', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const seccion = page.locator('section#apoyo-economico')
    await seccion.scrollIntoViewIfNeeded()
    // Justo después de "Código de vestimenta" y justo antes de la galería.
    const vestimenta = await page.locator('section#vestimenta').boundingBox()
    const caja = await seccion.boundingBox()
    const galeria = await page.locator('section#galeria').boundingBox()
    if (!vestimenta || !caja || !galeria) throw new Error('faltan cajas')
    expect(Math.abs(caja.y - (vestimenta.y + vestimenta.height))).toBeLessThanOrEqual(1)
    expect(Math.abs(galeria.y - (caja.y + caja.height))).toBeLessThanOrEqual(1)
    // El texto está a la vista; los datos bancarios empiezan ocultos detrás de un botón fácil de tocar.
    await expect(seccion.getByText(/Si no puedes acompañarnos.* a cualquiera de estas cuentas\./)).toBeVisible()
    const boton = seccion.getByRole('button', { name: 'Datos bancarios' })
    await expect(boton).toHaveAttribute('aria-expanded', 'false')
    await expect(seccion.getByText('Banco de Ejemplo', { exact: true })).toBeHidden()
    await expect(seccion.getByText('0021 8000 0000 0000 00')).toBeHidden()
    expect((await boton.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
    // Discreto: cabe en una pantalla y su título es más chico que el de las demás secciones.
    expect(caja.height).toBeLessThanOrEqual(page.viewportSize()?.height ?? 0)
    const tamaño = (el: Element) => parseFloat(getComputedStyle(el).fontSize)
    const titulo = seccion.getByRole('heading', { level: 2, name: 'Apoyo económico' })
    await expect(titulo).toBeVisible()
    expect(await titulo.evaluate(tamaño)).toBeLessThan(await page.locator('section#vestimenta h2').evaluate(tamaño))
    // Todo va dentro de una tarjeta con el mismo estilo que la de Recepción, sin salirse de la pantalla.
    const tarjeta = titulo.locator('..')
    await boton.click()
    await expect(boton).toHaveAttribute('aria-expanded', 'true')
    await expect(tarjeta.getByText('Banco de Ejemplo', { exact: true })).toBeVisible()
    await expect(tarjeta.getByText('Titular de Ejemplo', { exact: true })).toBeVisible()
    await expect(tarjeta.getByText(/Si no puedes acompañarnos/)).toBeVisible()
    await expect(tarjeta.getByText('0021 8000 0000 0000 00')).toBeVisible()
    const estilos = (el: Element) => {
      const leer = (nodo: Element | null, propiedades: string[]) =>
        propiedades.map((p) => (nodo ? getComputedStyle(nodo).getPropertyValue(p) : 'falta'))
      return {
        fondo: leer(el.closest('section'), ['background-color']),
        tarjeta: leer(el, ['background-color', 'border', 'border-radius', 'box-shadow', 'padding']),
        icono: leer(el.querySelector(':scope > svg'), ['color', 'width', 'height']),
        titulo: leer(el.querySelector('h2, h3'), ['font-family', 'font-size', 'font-weight', 'color']),
      }
    }
    const recepcion = page.locator('section#detalles article').last()
    expect(await tarjeta.evaluate(estilos)).toEqual(await recepcion.evaluate(estilos))
    // El botón que despliega los datos es como el de Waze.
    const estiloBoton = (el: Element) => {
      const { borderRadius, borderTopWidth, borderTopColor, fontSize, color } = getComputedStyle(el)
      return { borderRadius, borderTopWidth, borderTopColor, fontSize, color }
    }
    await page.mouse.move(0, 0)
    expect(await boton.evaluate(estiloBoton)).toEqual(await recepcion.getByRole('link', { name: 'Waze' }).evaluate(estiloBoton))
    const cajaTarjeta = await tarjeta.boundingBox()
    if (!cajaTarjeta) throw new Error('falta la tarjeta')
    expect(cajaTarjeta.x).toBeGreaterThanOrEqual(12)
    expect(cajaTarjeta.x + cajaTarjeta.width).toBeLessThanOrEqual((page.viewportSize()?.width ?? 0) - 12)
    expect(cajaTarjeta.width).toBeLessThanOrEqual(480)
    // Las dos cuentas van una debajo de la otra, separadas por una línea y sin salirse de la tarjeta.
    const primera = tarjeta.getByRole('group', { name: 'Banco de Ejemplo, Titular de Ejemplo', exact: true })
    const segunda = tarjeta.getByRole('group', { name: 'Otro Banco de Ejemplo, Otro Titular de Ejemplo', exact: true })
    const cajaPrimera = await primera.boundingBox()
    const cajaSegunda = await segunda.boundingBox()
    if (!cajaPrimera || !cajaSegunda) throw new Error('faltan cuentas')
    expect(cajaSegunda.y).toBeGreaterThanOrEqual(cajaPrimera.y + cajaPrimera.height)
    expect(cajaSegunda.x).toBe(cajaPrimera.x)
    expect(cajaSegunda.width).toBe(cajaPrimera.width)
    expect(cajaSegunda.x).toBeGreaterThan(cajaTarjeta.x)
    expect(cajaSegunda.x + cajaSegunda.width).toBeLessThan(cajaTarjeta.x + cajaTarjeta.width)
    const lineaSuperior = (el: Element) => parseFloat(getComputedStyle(el).borderTopWidth)
    expect(await primera.evaluate(lineaSuperior)).toBe(0)
    expect(await segunda.evaluate(lineaSuperior)).toBeGreaterThanOrEqual(1)
    // Cada botón copia el número de su cuenta y avisa junto a ella.
    for (const [cuenta, clabe] of [
      [primera, '002180000000000000'],
      [segunda, '638180000000000000'],
    ] as const) {
      await cuenta.getByRole('button', { name: 'Copiar CLABE' }).click()
      await expect(cuenta.getByRole('status')).toHaveText(/CLABE copiada/)
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(clabe)
    }
    // Al tocar otra vez se ocultan los datos, no el texto.
    await boton.click()
    await expect(boton).toHaveAttribute('aria-expanded', 'false')
    await expect(seccion.getByText('0021 8000 0000 0000 00')).toBeHidden()
    await expect(seccion.getByText(/Si no puedes acompañarnos/)).toBeVisible()
  })

  test('vestimenta: "colores que sí" con nombre, y los muñecos cambian de color', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const seccion = page.locator('section#vestimenta')
    await seccion.scrollIntoViewIfNeeded()
    const ella = seccion.getByRole('img', { name: 'Ella: vestido largo color Azul petróleo' })
    const el = seccion.getByRole('img', { name: 'Él: traje color Gris claro' })
    await expect(ella).toBeVisible()
    await expect(el).toBeVisible()
    // Los dos muñecos van lado a lado, dentro de la pantalla y con buen tamaño.
    const cajaElla = await ella.boundingBox()
    const cajaEl = await el.boundingBox()
    if (!cajaElla || !cajaEl) throw new Error('faltan cajas')
    expect(Math.abs(cajaElla.y + cajaElla.height - (cajaEl.y + cajaEl.height))).toBeLessThan(8)
    expect(cajaElla.x + cajaElla.width).toBeLessThanOrEqual(cajaEl.x + 1)
    expect(cajaElla.height).toBeGreaterThanOrEqual(180)
    expect(cajaEl.height).toBeGreaterThanOrEqual(180)
    const ancho = page.viewportSize()?.width ?? 0
    expect(cajaElla.x).toBeGreaterThanOrEqual(12)
    expect(cajaEl.x + cajaEl.width).toBeLessThanOrEqual(ancho - 12)
    // Paletas "Colores que sí" con el nombre visible de cada color; cada opción es fácil de tocar.
    const paletaElla = seccion.getByRole('group', { name: 'Colores que sí para ella' })
    const paletaEl = seccion.getByRole('group', { name: 'Colores que sí para él' })
    await expect(paletaElla.getByText(/colores que sí/i)).toBeVisible()
    // En celular las dos paletas van debajo de las figuras: cada una dice para quién es.
    await expect(paletaElla.getByText('para ella', { exact: true })).toBeVisible()
    await expect(paletaEl.getByText('para él', { exact: true })).toBeVisible()
    for (const nombre of ['Azul marino', 'Azul petróleo', 'Dorado', 'Plateado', 'Gris oscuro', 'Negro']) {
      await expect(paletaElla.getByText(nombre, { exact: true })).toBeVisible()
      const medida = await paletaElla.getByRole('radio', { name: nombre }).boundingBox()
      expect(medida?.width ?? 0, nombre).toBeGreaterThanOrEqual(40)
      expect(medida?.height ?? 0, nombre).toBeGreaterThanOrEqual(40)
    }
    for (const nombre of ['Azul marino', 'Gris claro', 'Gris oscuro', 'Beige', 'Negro']) {
      await expect(paletaEl.getByText(nombre, { exact: true })).toBeVisible()
    }
    // Los nombres de los colores no se encimen ni se salgan de la tarjeta.
    const probador = await paletaElla.evaluate((el) => {
      const tarjeta = el.closest('section')?.getBoundingClientRect()
      const etiquetas = [...el.querySelectorAll('label')].map((l) => l.getBoundingClientRect())
      return { tarjeta: tarjeta ? { x: tarjeta.x, w: tarjeta.width } : null, etiquetas: etiquetas.map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })) }
    })
    for (const [n, a] of probador.etiquetas.entries()) {
      for (const b of probador.etiquetas.slice(n + 1)) {
        const enciman = a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1
        expect(enciman).toBe(false)
      }
    }
    await expect(seccion.getByText('Evita el blanco y el marfil: son para la novia.')).toBeVisible()
    // Piel cálida que contrasta con la prenda: trigueña clara con ropa oscura, morena con ropa clara.
    const pielElla = seccion.getByRole('img', { name: /^Ella:/ }).locator('[data-piel]').first()
    const pielEl = seccion.getByRole('img', { name: /^Él:/ }).locator('[data-piel]').first()
    await expect(pielElla).toHaveAttribute('fill', '#DDA67E')
    await expect(pielEl).toHaveAttribute('fill', '#9C6440')
    // Con el dedo (o el mouse): ella en Dorado; él no cambia.
    await paletaElla.getByRole('radio', { name: 'Dorado' }).click()
    await expect(seccion.getByRole('img', { name: 'Ella: vestido largo color Dorado' })).toBeVisible()
    await expect(seccion.locator('[data-prenda="vestido"]').first()).toHaveAttribute('fill', '#C6A664')
    await expect(seccion.locator('[data-prenda="traje"]').first()).toHaveAttribute('fill', '#B9BDC2')
    await expect(pielElla).toHaveAttribute('fill', '#9C6440')
    await expect(pielEl).toHaveAttribute('fill', '#9C6440')
    // Con el teclado: flecha a la derecha pasa al siguiente color.
    await paletaElla.getByRole('radio', { name: 'Dorado' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(paletaElla.getByRole('radio', { name: 'Plateado' })).toBeChecked()
    await expect(seccion.locator('[data-prenda="vestido"]').first()).toHaveAttribute('fill', '#BFC3C8')
    // Él en Negro.
    await paletaEl.getByRole('radio', { name: 'Negro' }).click()
    await expect(seccion.getByRole('img', { name: 'Él: traje color Negro' })).toBeVisible()
    await expect(seccion.locator('[data-prenda="traje"]').first()).toHaveAttribute('fill', '#1C1C1E')
    await expect(pielEl).toHaveAttribute('fill', '#DDA67E')
  })

  test('el panel privado existe como página estática', async ({ page }) => {
    const respuesta = await page.goto('/panel/')
    expect(respuesta?.status()).toBe(200)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })
})
