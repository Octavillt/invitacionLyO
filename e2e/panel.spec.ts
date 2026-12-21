import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

/** PIN y datos de prueba: los mismos de src/test/panelFalso.ts (aquí sin importar src, que usa tipos de Vite). */
const PIN = '482916'
const LINK = 'https://invitacionlyo.online/?i='
const base = {
  telefono: '',
  correo: '',
  grupo: '',
  enviada: true,
  notas: '',
  link: '',
  estado: 'pendiente',
  asistentes: 0,
  nombres: [] as string[],
  restricciones: '',
  mensaje: '',
  fecha: '',
}
const panelDePrueba = () => ({
  generado: '2026-12-20T10:00:00-06:00',
  abierta: true,
  omitidas: [] as number[],
  invitados: [
    { ...base, codigo: 'K7M2QX9A', nombre: 'Familia Pérez López', pases: 4, telefono: '5512345678', grupo: 'Familia de Leslie', notas: 'Llevan carriola', link: LINK + 'K7M2QX9A' },
    { ...base, codigo: 'TLUPE234', nombre: 'Tía Lupe', pases: 1, telefono: '5587654321', grupo: 'Familia de Octavio', enviada: false, link: LINK + 'TLUPE234' },
    { ...base, codigo: 'JUANYANA', nombre: 'Juan y Ana', pases: 3, grupo: 'Amigos', link: LINK + 'JUANYANA', estado: 'confirmado', asistentes: 3, nombres: ['Juan Ruiz', 'Ana Gómez', 'Sofía Ruiz'], restricciones: 'Vegetariana', mensaje: '¡Felicidades!', fecha: '2026-12-18T09:30:00-06:00' },
    { ...base, codigo: 'HSKD7W3E', nombre: 'Familia Soto', pases: 2, grupo: 'Familia de Leslie', estado: 'no_asiste', mensaje: 'Los queremos mucho', fecha: '2026-12-19T20:15:00-06:00' },
    { ...base, codigo: 'GOMEZ234', nombre: 'Familia Gómez Ñúñez', pases: 5, telefono: '+52 55 4444 3333', grupo: 'Trabajo', link: LINK + 'GOMEZ234', estado: 'confirmado', asistentes: 2, nombres: ['Raúl Gómez', 'Inés Núñez'], restricciones: 'Sin gluten, "nada" de nueces', mensaje: 'Ahí estaremos,\ncon gusto', fecha: '2026-12-19T08:05:00-06:00' },
    { ...base, codigo: 'SINTEL23', nombre: 'Sin teléfono', pases: 2, grupo: 'Amigos', link: LINK + 'SINTEL23' },
  ],
})

/** Debe coincidir con VITE_API_URL del webServer en playwright.config.ts. */
const API = 'https://api.prueba.invalid/**'
const CORS = { 'Access-Control-Allow-Origin': '*' }

/**
 * Simula el panel de Apps Script: con el PIN correcto entrega los datos; con otro, pin_incorrecto
 * con los intentos restantes y, al quinto, bloqueado. Solo responde POST (sin preflight de CORS).
 */
async function simularPanel(page: Page) {
  const peticiones: { metodo: string; tipo: string; cuerpo: Record<string, unknown> }[] = []
  let fallidos = 0
  await page.route(API, async (route) => {
    const peticion = route.request()
    if (peticion.method() !== 'POST') return route.fulfill({ status: 405, body: '' })
    const cuerpo = JSON.parse(peticion.postData() ?? '{}') as Record<string, unknown>
    peticiones.push({ metodo: peticion.method(), tipo: peticion.headers()['content-type'] ?? '', cuerpo })
    if (cuerpo.accion !== 'panel') return route.fulfill({ headers: CORS, json: { ok: false, error: 'datos_invalidos' } })
    if (fallidos >= 5) return route.fulfill({ headers: CORS, json: { ok: false, error: 'bloqueado' } })
    if (cuerpo.pin !== PIN) {
      fallidos++
      return route.fulfill({
        headers: CORS,
        json: fallidos >= 5 ? { ok: false, error: 'bloqueado' } : { ok: false, error: 'pin_incorrecto', intentosRestantes: 5 - fallidos },
      })
    }
    fallidos = 0
    return route.fulfill({ headers: CORS, json: { ok: true, panel: panelDePrueba() } })
  })
  return { peticiones }
}

async function entrar(page: Page, pin = PIN) {
  await page.getByLabel('PIN').fill(pin)
  await page.getByRole('button', { name: 'Entrar' }).click()
}

const lista = (page: Page) => page.getByRole('list', { name: 'Invitados' })

async function sinInfracciones(page: Page) {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

test.describe('panel privado', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  test('pide el PIN, rechaza uno incorrecto y entra con el correcto', async ({ page }) => {
    const { peticiones } = await simularPanel(page)
    await page.goto('/panel/')
    await expect(page.getByRole('heading', { level: 1, name: 'Panel de invitados' })).toBeVisible()
    await entrar(page, '000000')
    await expect(page.getByRole('alert')).toHaveText('PIN incorrecto. Te quedan 4 intentos.')
    await entrar(page)
    await expect(lista(page)).toBeVisible()
    await expect(page.getByRole('group', { name: 'Personas confirmadas' })).toContainText('de 17 lugares')
    await expect(page.getByText('Actualizado: 20 dic 2026, 10:00')).toBeVisible()
    expect(peticiones.map((p) => [p.metodo, p.tipo, p.cuerpo])).toEqual([
      ['POST', 'text/plain;charset=utf-8', { accion: 'panel', pin: '000000' }],
      ['POST', 'text/plain;charset=utf-8', { accion: 'panel', pin: PIN }],
    ])
  })

  test('al quinto PIN incorrecto avisa del bloqueo', async ({ page }) => {
    await simularPanel(page)
    await page.goto('/panel/')
    for (const restantes of [4, 3, 2, 1]) {
      await entrar(page, '000000')
      await expect(page.getByRole('alert')).toHaveText(new RegExp(`quedan? ${restantes} intentos?\\.$`))
    }
    await entrar(page, '000000')
    await expect(page.getByRole('alert')).toHaveText(
      'Demasiados intentos fallidos. Espera 15 minutos y vuelve a intentarlo.',
    )
  })

  test('filtra pendientes y "Recordar por WhatsApp" abre wa.me en otra pestaña', async ({ page }) => {
    await simularPanel(page)
    await page.goto('/panel/')
    await entrar(page)
    await page.getByRole('radio', { name: 'Pendientes (3)' }).check()
    await expect(lista(page).getByRole('heading')).toHaveText(['Familia Pérez López', 'Tía Lupe', 'Sin teléfono'])
    const recordar = page.getByRole('link', { name: 'Recordar por WhatsApp a Familia Pérez López' })
    await expect(recordar).toHaveAttribute('href', /^https:\/\/wa\.me\/525512345678\?text=/)
    await expect(recordar).toHaveAttribute('target', '_blank')
    const texto = new URL((await recordar.getAttribute('href')) ?? '').searchParams.get('text')
    expect(texto).toContain('https://invitacionlyo.online/?i=K7M2QX9A')
  })

  test('Exportar CSV descarga la lista completa', async ({ page }) => {
    await simularPanel(page)
    await page.goto('/panel/')
    await entrar(page)
    await page.getByRole('radio', { name: 'Confirmados (2)' }).check()
    const [descarga] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Exportar CSV' }).click(),
    ])
    expect(descarga.suggestedFilename()).toBe('invitados-lyo-2026-12-20.csv')
    const contenido = readFileSync((await descarga.path()) ?? '', 'utf8')
    expect(contenido.startsWith('\uFEFFNombre,Grupo,Pases,')).toBe(true)
    expect(contenido.trimEnd().split('\r\n')).toHaveLength(7)
    expect(contenido).toContain('Familia Pérez López')
    expect(contenido).toContain('"Sin gluten, ""nada"" de nueces"')
  })

  test('recargar la página conserva la sesión y Salir la cierra', async ({ page }) => {
    const { peticiones } = await simularPanel(page)
    await page.goto('/panel/')
    await entrar(page)
    await expect(lista(page)).toBeVisible()
    await page.reload()
    await expect(lista(page)).toBeVisible()
    await expect(page.getByLabel('PIN')).toHaveCount(0)
    expect(peticiones).toHaveLength(2)
    await page.getByRole('button', { name: 'Salir' }).click()
    await expect(page.getByLabel('PIN')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('PIN')).toBeVisible()
    expect(peticiones).toHaveLength(2)
  })

  test('el tablero cabe en la pantalla sin desplazamiento horizontal', async ({ page }) => {
    await simularPanel(page)
    await page.goto('/panel/')
    await entrar(page)
    await expect(lista(page)).toBeVisible()
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(desborde).toBeLessThanOrEqual(0)
  })

  test('acceso, aviso de error y tablero sin infracciones de axe', async ({ page }) => {
    await simularPanel(page)
    await page.goto('/panel/')
    await sinInfracciones(page)
    await entrar(page, '000000')
    await expect(page.getByRole('alert')).toBeVisible()
    await sinInfracciones(page)
    await entrar(page)
    await expect(lista(page)).toBeVisible()
    await sinInfracciones(page)
  })
})
