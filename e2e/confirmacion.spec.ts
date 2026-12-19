import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** Debe coincidir con VITE_API_URL del webServer en playwright.config.ts. */
const API = 'https://api.prueba.invalid/**'
const CODIGO = 'K7M2QX9A'
const CORS = { 'Access-Control-Allow-Origin': '*' }

interface Invitacion {
  codigo: string
  nombre: string
  pases: number
  estado: 'pendiente' | 'confirmado' | 'no_asiste'
  respuesta: Record<string, unknown> | null
  abierta: boolean
}

const invitacion = (cambios: Partial<Invitacion> = {}): Invitacion => ({
  codigo: CODIGO,
  nombre: 'Familia Pérez López',
  pases: 4,
  estado: 'pendiente',
  respuesta: null,
  abierta: true,
  ...cambios,
})

/**
 * Simula la API de Apps Script. Solo responde peticiones "simples" (GET y POST text/plain):
 * si el sitio mandara un preflight de CORS (OPTIONS), fallaría como fallaría con Apps Script.
 */
async function simularApi(page: Page, datos: Invitacion | null) {
  const consultas: string[] = []
  const envios: { tipo: string; cuerpo: Record<string, unknown> }[] = []
  await page.route(API, async (route) => {
    const peticion = route.request()
    if (peticion.method() === 'GET') {
      consultas.push(new URL(peticion.url()).searchParams.get('codigo') ?? '')
      return route.fulfill({ headers: CORS, json: datos ? { ok: true, invitacion: datos } : { ok: false, error: 'codigo_invalido' } })
    }
    if (peticion.method() === 'POST') {
      const cuerpo = JSON.parse(peticion.postData() ?? '{}') as Record<string, unknown>
      envios.push({ tipo: peticion.headers()['content-type'] ?? '', cuerpo })
      return route.fulfill({
        headers: CORS,
        json: { ok: true, estado: cuerpo.asistira ? 'confirmado' : 'no_asiste', fecha: '2026-12-20T10:00:00-06:00' },
      })
    }
    return route.fulfill({ status: 405, body: '' })
  })
  return { consultas, envios }
}

const seccion = (page: Page) => page.getByRole('region', { name: 'Confirma tu asistencia' })

test.describe('confirmación con link personal', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  test('sin código no consulta la API y explica cómo confirmar', async ({ page }) => {
    const { consultas } = await simularApi(page, invitacion())
    await page.goto('/')
    await expect(seccion(page).getByText('Para confirmar, abre el link personal que te enviamos por WhatsApp.')).toBeVisible()
    expect(consultas).toEqual([])
  })

  test('flujo completo: saludo personal, formulario y agradecimiento', async ({ page }) => {
    const { consultas, envios } = await simularApi(page, invitacion())
    await page.goto(`/?i=${CODIGO.toLowerCase()}`)
    await expect(page.getByRole('heading', { level: 2, name: 'Familia Pérez López' })).toBeVisible()
    expect(consultas).toContain(CODIGO)

    const s = seccion(page)
    await s.getByRole('radio', { name: 'Sí, con gusto' }).check()
    await s.getByRole('combobox', { name: '¿Cuántas personas asistirán?' }).selectOption('2')
    await s.getByRole('textbox', { name: 'Nombre de la persona 1' }).fill('Ana Pérez')
    await s.getByRole('textbox', { name: 'Nombre de la persona 2' }).fill('Luis Pérez')
    await s.getByRole('textbox', { name: 'Mensaje para los novios (opcional)' }).fill('¡Felicidades!')
    await s.getByRole('button', { name: 'Enviar confirmación' }).click()

    await expect(s.getByRole('status')).toContainText('¡Gracias, Familia Pérez López!')
    await expect(s.getByRole('status')).toContainText('Asistirán 2 de 4: Ana Pérez, Luis Pérez.')
    await expect(s.getByRole('link', { name: 'Agregar a Google Calendar' })).toBeVisible()
    expect(envios).toHaveLength(1)
    expect(envios[0]?.tipo).toMatch(/^text\/plain/)
    expect(envios[0]?.cuerpo).toEqual({
      accion: 'rsvp',
      codigo: CODIGO,
      asistira: true,
      asistentes: 2,
      nombres: ['Ana Pérez', 'Luis Pérez'],
      restricciones: '',
      mensaje: '¡Felicidades!',
    })
  })

  test('link que no existe: avisa y no muestra formulario', async ({ page }) => {
    await simularApi(page, null)
    await page.goto('/?i=ZZZZZZZZ')
    await expect(seccion(page).getByRole('alert')).toContainText('No encontramos tu invitación.')
    await expect(seccion(page).getByRole('button', { name: 'Enviar confirmación' })).toHaveCount(0)
  })

  test('ya respondió: puede cambiar su respuesta', async ({ page }) => {
    const { envios } = await simularApi(
      page,
      invitacion({
        estado: 'confirmado',
        respuesta: { asistira: true, asistentes: 1, nombres: ['Ana Pérez'], restricciones: '', mensaje: '', fecha: '2026-12-20T10:00:00-06:00' },
      }),
    )
    await page.goto(`/?i=${CODIGO}`)
    const s = seccion(page)
    await expect(s.getByRole('heading', { name: 'Ya recibimos tu respuesta' })).toBeVisible()
    await s.getByRole('button', { name: 'Cambiar mi respuesta' }).click()
    await s.getByRole('radio', { name: 'No, lamentablemente' }).check()
    await s.getByRole('button', { name: 'Enviar confirmación' }).click()
    await expect(s.getByRole('status')).toContainText('Lamentamos que no puedan acompañarnos.')
    expect(envios.map((envio) => envio.cuerpo.asistira)).toEqual([false])
  })

  test('fuera de plazo: solo el aviso', async ({ page }) => {
    await simularApi(page, invitacion({ abierta: false }))
    await page.goto(`/?i=${CODIGO}`)
    await expect(seccion(page).getByText('El plazo para confirmar terminó el 19 de enero de 2027.')).toBeVisible()
    await expect(seccion(page).getByRole('group', { name: '¿Podrán acompañarnos?' })).toHaveCount(0)
  })

  test('el formulario con 4 nombres no provoca scroll horizontal', async ({ page }) => {
    await simularApi(page, invitacion())
    await page.goto(`/?i=${CODIGO}`)
    const s = seccion(page)
    await s.getByRole('radio', { name: 'Sí, con gusto' }).check()
    await s.getByRole('combobox', { name: '¿Cuántas personas asistirán?' }).selectOption('4')
    await expect(s.getByRole('textbox', { name: 'Nombre de la persona 4' })).toBeVisible()
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(desborde).toBeLessThanOrEqual(0)
  })

  test('accesibilidad (WCAG 2.1 AA) del formulario, también con errores', async ({ page }) => {
    await simularApi(page, invitacion())
    await page.goto(`/?i=${CODIGO}`)
    await page.evaluate(() => document.fonts.ready)
    const s = seccion(page)
    await s.getByRole('radio', { name: 'Sí, con gusto' }).check()
    await s.getByRole('combobox', { name: '¿Cuántas personas asistirán?' }).selectOption('2')
    const revisar = async () => {
      const resultado = await new AxeBuilder({ page })
        .include('#confirmacion')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      return resultado.violations.map((v) => ({ regla: v.id, nodos: v.nodes.map((n) => n.target.join(' ')).slice(0, 5) }))
    }
    expect(await revisar()).toEqual([])
    await s.getByRole('button', { name: 'Enviar confirmación' }).click()
    await expect(s.getByText('Escribe el nombre de la persona 1.')).toBeVisible()
    expect(await revisar()).toEqual([])
  })
})
