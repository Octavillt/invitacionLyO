import { cleanup, render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { evento } from '../../config/evento'
import { crearClienteApi } from '../../lib/api'
import { CODIGO, crearApiFalsa, invitacionDePrueba, URL_API } from '../../test/apiFalsa'
import { ProveedorInvitacion } from '../ProveedorInvitacion'
import { Bienvenida } from './Bienvenida'

const api = crearApiFalsa()
beforeAll(() => api.servidor.listen({ onUnhandledRequest: 'error' }))
beforeEach(() => api.reiniciar())
afterEach(() => {
  cleanup()
  api.servidor.resetHandlers()
})
afterAll(() => api.servidor.close())

function conLink(search: string) {
  return render(
    <ProveedorInvitacion search={search} cliente={crearClienteApi(URL_API)}>
      <Bienvenida />
    </ProveedorInvitacion>,
  )
}

describe('Bienvenida', () => {
  it('sin link personal muestra el saludo general y la sección queda etiquetada', () => {
    render(<Bienvenida />)
    expect(screen.getByText(evento.saludoGeneral)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: evento.saludoGeneral })).toBeInTheDocument()
  })

  it('con link personal: mientras carga deja el saludo general y luego saluda por nombre con sus lugares', async () => {
    conLink(`?i=${CODIGO}`)
    expect(screen.getByText(evento.saludoGeneral)).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 2, name: 'Familia Pérez López' })).toBeInTheDocument()
    expect(screen.getByText('Esta invitación es para')).toBeInTheDocument()
    expect(screen.getByText('4 lugares')).toBeInTheDocument()
    expect(screen.getByText(/para ustedes/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Familia Pérez López' })).toBeInTheDocument()
    expect(screen.queryByText(/Querida familia/)).not.toBeInTheDocument()
  })

  it('con un solo lugar usa singular', async () => {
    api.reiniciar(invitacionDePrueba({ nombre: 'Tía Lupe', pases: 1 }))
    conLink(`?i=${CODIGO}`)
    expect(await screen.findByRole('heading', { level: 2, name: 'Tía Lupe' })).toBeInTheDocument()
    expect(screen.getByText('1 lugar')).toBeInTheDocument()
    expect(screen.getByText(/para ti/)).toBeInTheDocument()
  })

  it('con un link que no existe se queda el saludo general', async () => {
    conLink('?i=ZZZZZZZZ')
    await screen.findByText(evento.saludoGeneral)
    await new Promise((resolver) => setTimeout(resolver, 50))
    expect(api.consultas).toEqual(['ZZZZZZZZ'])
    expect(screen.getByText(evento.saludoGeneral)).toBeInTheDocument()
    expect(screen.queryByText('Esta invitación es para')).not.toBeInTheDocument()
  })
})
