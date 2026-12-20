import { describe, expect, it } from 'vitest'
import { borradorDesde, borradorVacio, LIMITES, validarRespuesta, type BorradorRespuesta } from './validacion'

const borrador = (cambios: Partial<BorradorRespuesta> = {}): BorradorRespuesta => ({ ...borradorVacio(), ...cambios })

describe('borradores del formulario', () => {
  it('el borrador vacío no ha elegido respuesta y tiene un nombre en blanco', () => {
    expect(borradorVacio()).toEqual({ asistira: null, asistentes: 1, nombres: [''], restricciones: '', mensaje: '' })
  })

  it('una respuesta guardada de "sí" se puede editar tal cual', () => {
    expect(
      borradorDesde({
        asistira: true,
        asistentes: 2,
        nombres: ['Ana Pérez', 'Luis Pérez'],
        restricciones: 'Sin gluten',
        mensaje: '¡Felicidades!',
        fecha: '2026-12-20T10:00:00-06:00',
      }),
    ).toEqual({ asistira: true, asistentes: 2, nombres: ['Ana Pérez', 'Luis Pérez'], restricciones: 'Sin gluten', mensaje: '¡Felicidades!' })
  })

  it('una respuesta guardada de "no" se edita con un nombre en blanco y conserva el mensaje', () => {
    expect(
      borradorDesde({ asistira: false, asistentes: 0, nombres: [], restricciones: '', mensaje: 'Los queremos', fecha: '2026-12-20T10:00:00-06:00' }),
    ).toEqual({ asistira: false, asistentes: 1, nombres: [''], restricciones: '', mensaje: 'Los queremos' })
  })
})

describe('validarRespuesta', () => {
  it('sin elegir si asistirán', () => {
    const resultado = validarRespuesta(borrador(), 4)
    expect(resultado.valido).toBe(false)
    if (!resultado.valido) expect(resultado.errores.asistira).toBe('Elige si podrán acompañarnos.')
  })

  it('sí asiste: limpia espacios y se queda solo con los nombres de los asistentes', () => {
    expect(
      validarRespuesta(
        borrador({ asistira: true, asistentes: 2, nombres: ['  Ana Pérez ', 'Luis  ', 'Sobrante'], restricciones: ' Sin gluten ', mensaje: ' ¡Felicidades! ' }),
        4,
      ),
    ).toEqual({
      valido: true,
      datos: { asistira: true, asistentes: 2, nombres: ['Ana Pérez', 'Luis'], restricciones: 'Sin gluten', mensaje: '¡Felicidades!' },
    })
  })

  it('sí asiste: pide cada nombre que falte, en su posición', () => {
    const resultado = validarRespuesta(borrador({ asistira: true, asistentes: 3, nombres: ['Ana', '  '] }), 4)
    expect(resultado.valido).toBe(false)
    if (!resultado.valido) {
      expect(resultado.errores.nombres).toEqual([undefined, 'Escribe el nombre de la persona 2.', 'Escribe el nombre de la persona 3.'])
      expect(resultado.errores.asistira).toBeUndefined()
    }
  })

  it('los asistentes van de 1 al número de pases, en enteros', () => {
    for (const asistentes of [0, 5, 1.5, Number.NaN]) {
      const resultado = validarRespuesta(borrador({ asistira: true, asistentes, nombres: ['A', 'B', 'C', 'D', 'E'] }), 4)
      expect(resultado.valido, String(asistentes)).toBe(false)
      if (!resultado.valido) expect(resultado.errores.asistentes).toBe('Elige cuántas personas asistirán (de 1 a 4).')
    }
  })

  it('limita el largo de nombres, restricciones y mensaje', () => {
    expect(LIMITES).toEqual({ nombre: 80, restricciones: 300, mensaje: 500 })
    const resultado = validarRespuesta(
      borrador({ asistira: true, asistentes: 1, nombres: ['x'.repeat(81)], restricciones: 'x'.repeat(301), mensaje: 'x'.repeat(501) }),
      4,
    )
    expect(resultado.valido).toBe(false)
    if (!resultado.valido) {
      expect(resultado.errores.nombres).toEqual(['El nombre puede tener hasta 80 caracteres.'])
      expect(resultado.errores.restricciones).toBe('Escribe hasta 300 caracteres.')
      expect(resultado.errores.mensaje).toBe('Escribe hasta 500 caracteres.')
    }
    // Justo en el límite sí pasa.
    expect(
      validarRespuesta(borrador({ asistira: true, asistentes: 1, nombres: ['x'.repeat(80)], restricciones: 'x'.repeat(300), mensaje: 'x'.repeat(500) }), 4)
        .valido,
    ).toBe(true)
  })

  it('no asiste: se manda sin asistentes, nombres ni restricciones, pero con su mensaje', () => {
    expect(
      validarRespuesta(borrador({ asistira: false, asistentes: 3, nombres: ['Ana', '', ''], restricciones: 'Vegano', mensaje: ' Los queremos ' }), 4),
    ).toEqual({ valido: true, datos: { asistira: false, asistentes: 0, nombres: [], restricciones: '', mensaje: 'Los queremos' } })
  })

  it('no asiste: el mensaje también tiene límite', () => {
    const resultado = validarRespuesta(borrador({ asistira: false, mensaje: 'x'.repeat(501) }), 4)
    expect(resultado.valido).toBe(false)
    if (!resultado.valido) expect(resultado.errores).toEqual({ mensaje: 'Escribe hasta 500 caracteres.' })
  })
})
