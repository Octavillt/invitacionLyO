import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ErrorDeApi } from '../lib/api'
import type { ClientePanel, DatosPanel } from '../lib/apiPanel'
import { INVITADOS_PANEL, panelDePrueba, PIN } from '../test/panelFalso'
import { Panel } from './Panel'
import { enlaceRecordatorio, generarCsv } from './resumen'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const CLAVE = 'panel-lyo-pin'

function almacenFalso(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial))
  return {
    datos,
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => void datos.set(clave, valor),
    removeItem: (clave: string) => void datos.delete(clave),
  }
}

function clienteFalso(...resultados: (DatosPanel | ErrorDeApi)[]) {
  const pendientes = resultados.length > 0 ? [...resultados] : [panelDePrueba()]
  const obtenerPanel = vi.fn(async (_pin: string) => {
    const siguiente = pendientes.length > 1 ? pendientes.shift()! : pendientes[0]
    if (siguiente instanceof ErrorDeApi) throw siguiente
    return siguiente
  })
  return { obtenerPanel } satisfies ClientePanel
}

function renderizar(cliente: ClientePanel | null = clienteFalso(), almacen = almacenFalso()) {
  render(<Panel cliente={cliente} almacen={almacen} />)
  return { cliente, almacen }
}

function entrar(pin = PIN) {
  fireEvent.change(screen.getByLabelText('PIN'), { target: { value: pin } })
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
}

const lista = () => screen.findByRole('list', { name: 'Invitados' })
const tarjeta = async (nombre: string) => {
  const titulo = within(await lista()).getByRole('heading', { name: nombre })
  return titulo.closest('li') as HTMLElement
}

describe('panel privado: acceso', () => {
  it('siempre muestra el título y la marca de página privada', () => {
    renderizar()
    expect(screen.getByRole('heading', { level: 1, name: 'Panel de invitados' })).toBeInTheDocument()
  })

  it('sin servidor configurado lo avisa y no pide el PIN', () => {
    renderizar(null)
    expect(screen.getByText('El panel no está conectado al servidor de confirmaciones.')).toBeInTheDocument()
    expect(screen.queryByLabelText('PIN')).not.toBeInTheDocument()
  })

  it('el campo del PIN es de contraseña y pide teclado numérico', () => {
    renderizar()
    const campo = screen.getByLabelText('PIN')
    expect(campo).toHaveAttribute('type', 'password')
    expect(campo).toHaveAttribute('inputmode', 'numeric')
    expect(campo).toHaveAttribute('autocomplete', 'current-password')
  })

  it('con el PIN vacío avisa y no consulta al servidor', () => {
    const { cliente } = renderizar()
    entrar('   ')
    expect(screen.getByRole('alert')).toHaveTextContent('Escribe el PIN.')
    expect(cliente!.obtenerPanel).not.toHaveBeenCalled()
  })

  it('con el PIN correcto muestra el tablero y guarda el PIN solo en esta sesión', async () => {
    const { cliente, almacen } = renderizar()
    entrar(` ${PIN} `)
    await lista()
    expect(cliente!.obtenerPanel).toHaveBeenCalledWith(PIN)
    expect(almacen.datos.get(CLAVE)).toBe(PIN)
    expect(screen.queryByLabelText('PIN')).not.toBeInTheDocument()
  })

  it.each([
    [new ErrorDeApi('pin_incorrecto', 3), 'PIN incorrecto. Te quedan 3 intentos.'],
    [new ErrorDeApi('pin_incorrecto', 1), 'PIN incorrecto. Te queda 1 intento.'],
    [new ErrorDeApi('pin_incorrecto'), 'PIN incorrecto.'],
    [new ErrorDeApi('bloqueado'), 'Demasiados intentos fallidos. Espera 15 minutos y vuelve a intentarlo.'],
    [
      new ErrorDeApi('panel_no_configurado'),
      'El panel aún no tiene PIN. Agrega la propiedad PIN_PANEL en Apps Script (mínimo 6 caracteres).',
    ],
    [new ErrorDeApi('sin_conexion'), 'No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo.'],
    [new ErrorDeApi('error_servidor'), 'Algo salió mal en el servidor. Intenta de nuevo en un momento.'],
  ])('error %s: muestra el aviso, limpia el campo y no guarda el PIN', async (error, texto) => {
    const { almacen } = renderizar(clienteFalso(error))
    entrar('000000')
    expect(await screen.findByRole('alert')).toHaveTextContent(texto)
    expect(screen.getByLabelText('PIN')).toHaveValue('')
    expect(almacen.datos.has(CLAVE)).toBe(false)
  })

  it('mientras consulta, el botón queda desactivado y anuncia que está entrando', async () => {
    let responder: (datos: DatosPanel) => void = () => {}
    const cliente = { obtenerPanel: vi.fn(() => new Promise<DatosPanel>((resolver) => (responder = resolver))) }
    renderizar(cliente)
    entrar()
    expect(await screen.findByRole('button', { name: 'Entrando…' })).toBeDisabled()
    responder(panelDePrueba())
    await lista()
  })

  it('con un PIN guardado en la sesión entra sin pedirlo', async () => {
    const cliente = clienteFalso()
    renderizar(cliente, almacenFalso({ [CLAVE]: PIN }))
    expect(screen.getByRole('status')).toHaveTextContent('Cargando el panel…')
    await lista()
    expect(cliente.obtenerPanel).toHaveBeenCalledWith(PIN)
    expect(screen.queryByLabelText('PIN')).not.toBeInTheDocument()
  })

  it('si el PIN guardado ya no sirve, lo borra y pide el PIN con el aviso', async () => {
    const almacen = almacenFalso({ [CLAVE]: '111111' })
    renderizar(clienteFalso(new ErrorDeApi('pin_incorrecto', 4)), almacen)
    expect(await screen.findByRole('alert')).toHaveTextContent('PIN incorrecto. Te quedan 4 intentos.')
    expect(screen.getByLabelText('PIN')).toBeInTheDocument()
    expect(almacen.datos.has(CLAVE)).toBe(false)
  })

  it('Salir borra el PIN de la sesión y vuelve a pedirlo', async () => {
    const { almacen } = renderizar()
    entrar()
    await lista()
    fireEvent.click(screen.getByRole('button', { name: 'Salir' }))
    expect(screen.getByLabelText('PIN')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Invitados' })).not.toBeInTheDocument()
    expect(almacen.datos.has(CLAVE)).toBe(false)
  })
})

describe('panel privado: tablero', () => {
  async function abrir(datos: DatosPanel = panelDePrueba()) {
    const cliente = clienteFalso(datos)
    renderizar(cliente)
    entrar()
    await lista()
    return cliente
  }

  it('muestra los totales', async () => {
    await abrir()
    const total = (nombre: string) => screen.getByRole('group', { name: nombre })
    expect(total('Invitaciones')).toHaveTextContent('6')
    expect(total('Invitaciones')).toHaveTextContent('5 enviadas')
    expect(total('Confirmadas')).toHaveTextContent('2')
    expect(total('Personas confirmadas')).toHaveTextContent('5')
    expect(total('Personas confirmadas')).toHaveTextContent('de 17 lugares')
    expect(total('No asisten')).toHaveTextContent('1')
    expect(total('Pendientes')).toHaveTextContent('3')
    expect(total('Pendientes')).toHaveTextContent('7 lugares')
  })

  it('muestra la hora en que se generaron los datos', async () => {
    await abrir()
    expect(screen.getByText('Actualizado: 20 dic 2026, 10:00')).toBeInTheDocument()
  })

  it('lista todas las invitaciones en el orden de la hoja', async () => {
    await abrir()
    const titulos = within(await lista()).getAllByRole('heading').map((titulo) => titulo.textContent)
    expect(titulos).toEqual(INVITADOS_PANEL.map((invitado) => invitado.nombre))
    expect(screen.getByText('Mostrando 6 de 6')).toBeInTheDocument()
  })

  it('cada tarjeta muestra estado, lugares, quiénes van, restricciones, mensaje y notas', async () => {
    await abrir()
    const juan = await tarjeta('Juan y Ana')
    expect(juan).toHaveTextContent('Confirmado')
    expect(juan).toHaveTextContent('3 de 3 lugares')
    expect(juan).toHaveTextContent('Juan Ruiz, Ana Gómez, Sofía Ruiz')
    expect(juan).toHaveTextContent('Restricciones: Vegetariana')
    expect(juan).toHaveTextContent('¡Felicidades!')
    expect(juan).toHaveTextContent('Respondió el 18 dic 2026, 09:30')
    expect(juan).toHaveTextContent('Amigos')

    const lupe = await tarjeta('Tía Lupe')
    expect(lupe).toHaveTextContent('Pendiente')
    expect(lupe).toHaveTextContent('1 lugar')
    expect(lupe).toHaveTextContent('Invitación sin enviar')

    const perez = await tarjeta('Familia Pérez López')
    expect(perez).toHaveTextContent('4 lugares')
    expect(perez).toHaveTextContent('Notas: Llevan carriola')
    expect(perez).not.toHaveTextContent('Invitación sin enviar')

    const soto = await tarjeta('Familia Soto')
    expect(soto).toHaveTextContent('No asiste')
    expect(soto).toHaveTextContent('2 lugares')
    expect(soto).toHaveTextContent('Los queremos mucho')
  })

  it('"Recordar por WhatsApp" aparece solo en pendientes con teléfono y link, y abre wa.me en otra pestaña', async () => {
    await abrir()
    const enlaces = screen.getAllByRole('link', { name: /^Recordar por WhatsApp/ })
    expect(enlaces).toHaveLength(2)
    const perez = screen.getByRole('link', { name: 'Recordar por WhatsApp a Familia Pérez López' })
    expect(perez).toHaveAttribute('href', enlaceRecordatorio(INVITADOS_PANEL[0]))
    expect(perez).toHaveAttribute('target', '_blank')
    expect(perez.getAttribute('rel')).toContain('noopener')
    expect(screen.getByRole('link', { name: 'Recordar por WhatsApp a Tía Lupe' })).toBeInTheDocument()
    expect(within(await tarjeta('Sin teléfono')).queryByRole('link')).not.toBeInTheDocument()
  })

  it('filtra por estado con los totales en cada opción', async () => {
    await abrir()
    expect(screen.getByRole('radio', { name: 'Todos (6)' })).toBeChecked()
    fireEvent.click(screen.getByRole('radio', { name: 'Pendientes (3)' }))
    const titulos = within(await lista()).getAllByRole('heading').map((titulo) => titulo.textContent)
    expect(titulos).toEqual(['Familia Pérez López', 'Tía Lupe', 'Sin teléfono'])
    expect(screen.getByText('Mostrando 3 de 6')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Confirmados (2)' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'No asisten (1)' })).toBeInTheDocument()
  })

  it('filtra por grupo y por texto', async () => {
    await abrir()
    const grupo = screen.getByLabelText('Grupo')
    expect(within(grupo).getAllByRole('option').map((opcion) => opcion.textContent)).toEqual([
      'Todos los grupos',
      'Amigos',
      'Familia de Leslie',
      'Familia de Octavio',
      'Trabajo',
    ])
    fireEvent.change(grupo, { target: { value: 'Familia de Leslie' } })
    expect(within(await lista()).getAllByRole('heading').map((titulo) => titulo.textContent)).toEqual([
      'Familia Pérez López',
      'Familia Soto',
    ])
    fireEvent.change(grupo, { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'raul' } })
    expect(within(await lista()).getAllByRole('heading').map((titulo) => titulo.textContent)).toEqual([
      'Familia Gómez Ñúñez',
    ])
  })

  it('sin resultados lo dice', async () => {
    await abrir()
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'nadie se llama así' } })
    expect(screen.getByText('No hay invitaciones con estos filtros.')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 0 de 6')).toBeInTheDocument()
  })

  it('resume las restricciones alimentarias y los mensajes para los novios', async () => {
    await abrir()
    const restricciones = screen.getByRole('region', { name: 'Restricciones alimentarias' })
    expect(within(restricciones).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Juan y Ana: Vegetariana',
      'Familia Gómez Ñúñez: Sin gluten, "nada" de nueces',
    ])
    const mensajes = screen.getByRole('region', { name: 'Mensajes para los novios' })
    const items = within(mensajes).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Familia Soto')
    expect(items[0]).toHaveTextContent('Los queremos mucho')
    expect(items[2]).toHaveTextContent('Juan y Ana')
  })

  it('sin restricciones ni mensajes lo dice en cada sección', async () => {
    await abrir(panelDePrueba({ invitados: [INVITADOS_PANEL[0]] }))
    expect(screen.getByRole('region', { name: 'Restricciones alimentarias' })).toHaveTextContent(
      'Nadie ha indicado restricciones.',
    )
    expect(screen.getByRole('region', { name: 'Mensajes para los novios' })).toHaveTextContent(
      'Todavía no hay mensajes.',
    )
  })

  it('avisa de filas de la hoja con pases no válidos y de plazo cerrado', async () => {
    await abrir(panelDePrueba({ omitidas: [6, 8], abierta: false }))
    expect(screen.getByText('Revisa los pases de las filas 6 y 8 de la hoja.')).toBeInTheDocument()
    expect(screen.getByText('El plazo para confirmar terminó el 19 de enero de 2027.')).toBeInTheDocument()
  })

  it('sin filas omitidas y con plazo abierto no muestra esos avisos', async () => {
    await abrir()
    expect(screen.queryByText(/Revisa los pases/)).not.toBeInTheDocument()
    expect(screen.queryByText(/El plazo para confirmar terminó/)).not.toBeInTheDocument()
  })

  it('Actualizar vuelve a pedir el panel con el mismo PIN', async () => {
    const cliente = clienteFalso(panelDePrueba(), panelDePrueba({ generado: '2026-12-20T11:45:00-06:00' }))
    renderizar(cliente)
    entrar()
    await lista()
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }))
    expect(await screen.findByText('Actualizado: 20 dic 2026, 11:45')).toBeInTheDocument()
    expect(cliente.obtenerPanel).toHaveBeenCalledTimes(2)
    expect(cliente.obtenerPanel).toHaveBeenLastCalledWith(PIN)
  })

  it('si Actualizar falla, conserva los datos y muestra el aviso', async () => {
    const cliente = clienteFalso(panelDePrueba(), new ErrorDeApi('sin_conexion'))
    renderizar(cliente)
    entrar()
    await lista()
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectar con el servidor.')
    expect(screen.getByRole('list', { name: 'Invitados' })).toBeInTheDocument()
  })

  it('Exportar CSV descarga todas las invitaciones con el nombre del día', async () => {
    await abrir()
    const blobs: Blob[] = []
    const crear = vi.fn((blob: Blob) => {
      blobs.push(blob)
      return 'blob:panel-de-prueba'
    })
    const revocar = vi.fn()
    Object.assign(URL, { createObjectURL: crear, revokeObjectURL: revocar })
    const descargas: { href: string; download: string }[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      descargas.push({ href: this.href, download: this.download })
    })
    fireEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }))
    expect(descargas).toEqual([{ href: 'blob:panel-de-prueba', download: 'invitados-lyo-2026-12-20.csv' }])
    expect(blobs[0].type).toBe('text/csv;charset=utf-8')
    // Se comparan bytes: Blob.text() quitaría el BOM que Excel necesita para leer los acentos.
    // Arreglos de números: el Uint8Array de jsdom y el de Node son de "realms" distintos y toEqual los distingue.
    expect(Array.from(new Uint8Array(await blobs[0].arrayBuffer()))).toEqual(
      Array.from(new TextEncoder().encode(generarCsv(INVITADOS_PANEL))),
    )
    // Como el .ics: la URL se libera un momento después del clic (Safari y Firefox cancelan la descarga si no).
    expect(revocar).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(revocar).toHaveBeenCalledWith('blob:panel-de-prueba'), { timeout: 2500 })
  })
})
