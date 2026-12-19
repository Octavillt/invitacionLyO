import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { crearClienteApi, type ClienteApi } from '../../lib/api'
import { CODIGO, crearApiFalsa, FECHA_RESPUESTA, invitacionDePrueba, URL_API } from '../../test/apiFalsa'
import { ProveedorInvitacion } from '../ProveedorInvitacion'
import { Bienvenida } from './Bienvenida'
import { Confirmacion } from './Confirmacion'

const api = crearApiFalsa()
beforeAll(() => api.servidor.listen({ onUnhandledRequest: 'error' }))
beforeEach(() => api.reiniciar())
afterEach(() => {
  cleanup()
  api.servidor.resetHandlers()
})
afterAll(() => api.servidor.close())

function renderizar(search = `?i=${CODIGO}`, cliente: ClienteApi | null = crearClienteApi(URL_API)) {
  render(
    <ProveedorInvitacion search={search} cliente={cliente}>
      <Bienvenida />
      <Confirmacion />
    </ProveedorInvitacion>,
  )
  return within(screen.getByRole('region', { name: 'Confirma tu asistencia' }))
}

const RESPUESTA_SI = {
  asistira: true,
  asistentes: 2,
  nombres: ['Ana Pérez', 'Luis Pérez'],
  restricciones: '',
  mensaje: '',
  fecha: FECHA_RESPUESTA,
}

describe('Confirmación: sin invitación lista', () => {
  it('sin código en el link: explica cómo confirmar y no consulta al servidor', () => {
    const s = renderizar('')
    expect(s.getByText('Para confirmar, abre el link personal que te enviamos por WhatsApp.')).toBeInTheDocument()
    expect(s.queryByRole('button', { name: 'Enviar confirmación' })).not.toBeInTheDocument()
    expect(api.consultas).toEqual([])
  })

  it('sin API configurada: avisa que pronto se podrá confirmar', () => {
    const s = renderizar(`?i=${CODIGO}`, null)
    expect(s.getByText('Muy pronto podrás confirmar desde tu invitación personal.')).toBeInTheDocument()
    expect(api.consultas).toEqual([])
  })

  it('código mal formado: avisa sin consultar al servidor', () => {
    const s = renderizar('?i=XYZ')
    expect(s.getByRole('alert')).toHaveTextContent('No encontramos tu invitación. Revisa que el link esté completo, tal como te lo enviamos.')
    expect(api.consultas).toEqual([])
  })

  it('código que no existe: primero "cargando" y luego el aviso', async () => {
    const s = renderizar('?i=ZZZZZZZZ')
    expect(s.getByRole('status')).toHaveTextContent('Cargando tu invitación…')
    expect(await s.findByRole('alert')).toHaveTextContent('No encontramos tu invitación.')
    expect(api.consultas).toEqual(['ZZZZZZZZ'])
  })

  it('error al cargar: permite reintentar', async () => {
    api.servidor.use(http.get(URL_API, () => HttpResponse.error(), { once: true }))
    const s = renderizar()
    expect(await s.findByRole('alert')).toHaveTextContent('No pudimos cargar tu invitación. Revisa tu conexión e inténtalo de nuevo.')
    fireEvent.click(s.getByRole('button', { name: 'Reintentar' }))
    expect(await s.findByRole('group', { name: '¿Podrán acompañarnos?' })).toBeInTheDocument()
  })
})

describe('Confirmación: formulario', () => {
  it('con el link personal: saluda por nombre y muestra el formulario con la fecha límite', async () => {
    const s = renderizar()
    expect(await screen.findByRole('heading', { level: 2, name: 'Familia Pérez López' })).toBeInTheDocument()
    expect(await s.findByRole('group', { name: '¿Podrán acompañarnos?' })).toBeInTheDocument()
    expect(s.getByText('19 de enero de 2027')).toBeInTheDocument()
    expect(s.getByRole('radio', { name: 'Sí, con gusto' })).not.toBeChecked()
    expect(s.getByRole('radio', { name: 'No, lamentablemente' })).not.toBeChecked()
  })

  it('confirma asistencia: envía y muestra el agradecimiento con el calendario', async () => {
    const s = renderizar()
    fireEvent.click(await s.findByRole('radio', { name: 'Sí, con gusto' }))
    const cuantos = s.getByRole('combobox', { name: '¿Cuántas personas asistirán?' })
    expect([...cuantos.querySelectorAll('option')].map((opcion) => opcion.value)).toEqual(['1', '2', '3', '4'])
    fireEvent.change(cuantos, { target: { value: '2' } })
    fireEvent.change(s.getByRole('textbox', { name: 'Nombre de la persona 1' }), { target: { value: ' Ana Pérez ' } })
    fireEvent.change(s.getByRole('textbox', { name: 'Nombre de la persona 2' }), { target: { value: 'Luis Pérez' } })
    fireEvent.change(s.getByRole('textbox', { name: 'Restricciones alimentarias (opcional)' }), { target: { value: 'Sin gluten' } })
    fireEvent.change(s.getByRole('textbox', { name: 'Mensaje para los novios (opcional)' }), { target: { value: '¡Felicidades!' } })
    fireEvent.click(s.getByRole('button', { name: 'Enviar confirmación' }))

    const gracias = await s.findByRole('status')
    expect(gracias).toHaveTextContent('¡Gracias, Familia Pérez López!')
    expect(gracias).toHaveTextContent('Asistirán 2 de 4: Ana Pérez, Luis Pérez.')
    expect(gracias).toHaveTextContent('Restricciones alimentarias: Sin gluten')
    expect(gracias).toHaveTextContent('Tu mensaje: “¡Felicidades!”')
    expect(s.getByRole('link', { name: 'Agregar a Google Calendar' })).toBeInTheDocument()
    expect(s.getByRole('button', { name: 'Descargar .ics' })).toBeInTheDocument()
    expect(s.getByRole('button', { name: 'Cambiar mi respuesta' })).toBeInTheDocument()
    expect(s.queryByRole('button', { name: 'Enviar confirmación' })).not.toBeInTheDocument()
    expect(api.envios).toEqual([
      {
        contentType: expect.stringMatching(/^text\/plain/),
        cuerpo: {
          accion: 'rsvp',
          codigo: CODIGO,
          asistira: true,
          asistentes: 2,
          nombres: ['Ana Pérez', 'Luis Pérez'],
          restricciones: 'Sin gluten',
          mensaje: '¡Felicidades!',
        },
      },
    ])
  })

  it('valida antes de enviar: marca el campo, lo describe y le pasa el foco', async () => {
    const s = renderizar()
    fireEvent.click(await s.findByRole('button', { name: 'Enviar confirmación' }))
    expect(s.getByText('Elige si podrán acompañarnos.')).toBeInTheDocument()

    fireEvent.click(s.getByRole('radio', { name: 'Sí, con gusto' }))
    fireEvent.click(s.getByRole('button', { name: 'Enviar confirmación' }))
    const nombre = s.getByRole('textbox', { name: 'Nombre de la persona 1' })
    expect(nombre).toHaveAttribute('aria-invalid', 'true')
    expect(nombre).toHaveAccessibleDescription('Escribe el nombre de la persona 1.')
    expect(nombre).toHaveFocus()
    expect(api.envios).toEqual([])
  })

  it('mientras envía, el botón se desactiva y dice "Enviando…"', async () => {
    api.servidor.use(
      http.post(URL_API, async () => {
        await delay(80)
        return HttpResponse.json({ ok: true, estado: 'no_asiste', fecha: FECHA_RESPUESTA })
      }),
    )
    const s = renderizar()
    fireEvent.click(await s.findByRole('radio', { name: 'No, lamentablemente' }))
    fireEvent.click(s.getByRole('button', { name: 'Enviar confirmación' }))
    expect(await s.findByRole('button', { name: 'Enviando…' })).toBeDisabled()
    expect(await s.findByRole('status')).toHaveTextContent('Lamentamos que no puedan acompañarnos. Gracias por avisarnos.')
  })

  it('no asiste: oculta nombres y restricciones, y manda solo el mensaje', async () => {
    const s = renderizar()
    fireEvent.click(await s.findByRole('radio', { name: 'No, lamentablemente' }))
    expect(s.queryByRole('textbox', { name: 'Nombre de la persona 1' })).not.toBeInTheDocument()
    expect(s.queryByRole('combobox', { name: '¿Cuántas personas asistirán?' })).not.toBeInTheDocument()
    expect(s.queryByRole('textbox', { name: 'Restricciones alimentarias (opcional)' })).not.toBeInTheDocument()
    fireEvent.change(s.getByRole('textbox', { name: 'Mensaje para los novios (opcional)' }), { target: { value: 'Los queremos' } })
    fireEvent.click(s.getByRole('button', { name: 'Enviar confirmación' }))

    expect(await s.findByRole('status')).toHaveTextContent('Lamentamos que no puedan acompañarnos. Gracias por avisarnos.')
    expect(s.queryByRole('link', { name: 'Agregar a Google Calendar' })).not.toBeInTheDocument()
    expect(api.envios.map((envio) => envio.cuerpo)).toEqual([
      { accion: 'rsvp', codigo: CODIGO, asistira: false, asistentes: 0, nombres: [], restricciones: '', mensaje: 'Los queremos' },
    ])
  })

  it('con un solo pase no pregunta cuántos asistirán', async () => {
    api.reiniciar(invitacionDePrueba({ nombre: 'Tía Lupe', pases: 1 }))
    const s = renderizar()
    fireEvent.click(await s.findByRole('radio', { name: 'Sí, con gusto' }))
    expect(s.queryByRole('combobox', { name: '¿Cuántas personas asistirán?' })).not.toBeInTheDocument()
    fireEvent.change(s.getByRole('textbox', { name: 'Nombre de la persona 1' }), { target: { value: 'Guadalupe Ruiz' } })
    fireEvent.click(s.getByRole('button', { name: 'Enviar confirmación' }))
    expect(await s.findByRole('status')).toHaveTextContent('Asistirá 1 de 1: Guadalupe Ruiz.')
  })
})

describe('Confirmación: respuesta previa y plazo', () => {
  it('ya respondió: muestra su respuesta y permite cambiarla con los datos ya cargados', async () => {
    api.reiniciar(invitacionDePrueba({ estado: 'confirmado', respuesta: RESPUESTA_SI }))
    const s = renderizar()
    expect(await s.findByRole('heading', { name: 'Ya recibimos tu respuesta' })).toBeInTheDocument()
    expect(s.getByText('Asistirán 2 de 4: Ana Pérez, Luis Pérez.')).toBeInTheDocument()
    expect(s.queryByRole('button', { name: 'Enviar confirmación' })).not.toBeInTheDocument()

    fireEvent.click(s.getByRole('button', { name: 'Cambiar mi respuesta' }))
    expect(s.getByRole('radio', { name: 'Sí, con gusto' })).toBeChecked()
    expect(s.getByRole('combobox', { name: '¿Cuántas personas asistirán?' })).toHaveValue('2')
    expect(s.getByRole('textbox', { name: 'Nombre de la persona 2' })).toHaveValue('Luis Pérez')
    fireEvent.change(s.getByRole('combobox', { name: '¿Cuántas personas asistirán?' }), { target: { value: '3' } })
    expect(s.getByRole('textbox', { name: 'Nombre de la persona 3' })).toHaveValue('')
    fireEvent.change(s.getByRole('textbox', { name: 'Nombre de la persona 3' }), { target: { value: 'Sofía Pérez' } })
    fireEvent.click(s.getByRole('button', { name: 'Enviar confirmación' }))

    expect(await s.findByRole('status')).toHaveTextContent('Asistirán 3 de 4: Ana Pérez, Luis Pérez, Sofía Pérez.')
    expect(api.envios).toHaveLength(1)
  })

  it('al editar, "Cancelar" vuelve a su respuesta sin enviar nada', async () => {
    api.reiniciar(invitacionDePrueba({ estado: 'confirmado', respuesta: RESPUESTA_SI }))
    const s = renderizar()
    fireEvent.click(await s.findByRole('button', { name: 'Cambiar mi respuesta' }))
    fireEvent.click(s.getByRole('radio', { name: 'No, lamentablemente' }))
    fireEvent.click(s.getByRole('button', { name: 'Cancelar' }))
    expect(s.getByText('Asistirán 2 de 4: Ana Pérez, Luis Pérez.')).toBeInTheDocument()
    expect(api.envios).toEqual([])
  })

  it('fuera de plazo: muestra el aviso y su respuesta, sin formulario ni botón para cambiarla', async () => {
    api.reiniciar(
      invitacionDePrueba({
        abierta: false,
        estado: 'no_asiste',
        respuesta: { asistira: false, asistentes: 0, nombres: [], restricciones: '', mensaje: '', fecha: FECHA_RESPUESTA },
      }),
    )
    const s = renderizar()
    expect(await s.findByText('El plazo para confirmar terminó el 19 de enero de 2027.')).toBeInTheDocument()
    expect(s.getByText('Lamentamos que no puedan acompañarnos. Gracias por avisarnos.')).toBeInTheDocument()
    expect(s.queryByRole('button', { name: 'Enviar confirmación' })).not.toBeInTheDocument()
    expect(s.queryByRole('button', { name: 'Cambiar mi respuesta' })).not.toBeInTheDocument()
  })

  it('fuera de plazo sin respuesta: solo el aviso', async () => {
    api.reiniciar(invitacionDePrueba({ abierta: false }))
    const s = renderizar()
    expect(await s.findByText('El plazo para confirmar terminó el 19 de enero de 2027.')).toBeInTheDocument()
    expect(s.queryByRole('group', { name: '¿Podrán acompañarnos?' })).not.toBeInTheDocument()
  })

  it('si al enviar el servidor dice que el plazo terminó, cambia al aviso de plazo terminado', async () => {
    api.servidor.use(http.post(URL_API, () => HttpResponse.json({ ok: false, error: 'fuera_de_plazo' })))
    const s = renderizar()
    fireEvent.click(await s.findByRole('radio', { name: 'No, lamentablemente' }))
    fireEvent.click(s.getByRole('button', { name: 'Enviar confirmación' }))
    expect(await s.findByText('El plazo para confirmar terminó el 19 de enero de 2027.')).toBeInTheDocument()
    expect(s.queryByRole('button', { name: 'Enviar confirmación' })).not.toBeInTheDocument()
  })

  it('sin conexión al enviar: avisa y conserva lo escrito', async () => {
    api.servidor.use(http.post(URL_API, () => HttpResponse.error()))
    const s = renderizar()
    fireEvent.click(await s.findByRole('radio', { name: 'No, lamentablemente' }))
    fireEvent.change(s.getByRole('textbox', { name: 'Mensaje para los novios (opcional)' }), { target: { value: 'Hola' } })
    fireEvent.click(s.getByRole('button', { name: 'Enviar confirmación' }))
    expect(await s.findByRole('alert')).toHaveTextContent('No pudimos enviar tu respuesta. Revisa tu conexión e inténtalo de nuevo.')
    expect(s.getByRole('textbox', { name: 'Mensaje para los novios (opcional)' })).toHaveValue('Hola')
    expect(s.getByRole('button', { name: 'Enviar confirmación' })).toBeEnabled()
  })

  it('si el servidor rechaza por exceder los pases, lo explica', async () => {
    api.servidor.use(http.post(URL_API, () => HttpResponse.json({ ok: false, error: 'excede_pases' })))
    const s = renderizar()
    fireEvent.click(await s.findByRole('radio', { name: 'Sí, con gusto' }))
    fireEvent.change(s.getByRole('textbox', { name: 'Nombre de la persona 1' }), { target: { value: 'Ana' } })
    fireEvent.click(s.getByRole('button', { name: 'Enviar confirmación' }))
    expect(await s.findByRole('alert')).toHaveTextContent('Solo tenemos 4 lugares reservados para ustedes.')
  })

  it('cualquier otro error del servidor: pide intentarlo más tarde', async () => {
    api.servidor.use(http.post(URL_API, () => HttpResponse.json({ ok: false, error: 'error_servidor' })))
    const s = renderizar()
    fireEvent.click(await s.findByRole('radio', { name: 'No, lamentablemente' }))
    fireEvent.click(s.getByRole('button', { name: 'Enviar confirmación' }))
    expect(await s.findByRole('alert')).toHaveTextContent('Algo salió mal al enviar tu respuesta. Inténtalo de nuevo en unos minutos.')
  })
})
