import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { clienteApi, ErrorDeApi, type ClienteApi, type DatosRespuesta } from '../lib/api'
import { leerCodigo } from '../lib/codigo'
import { ContextoInvitacion, type EstadoCarga } from './contextoInvitacion'

interface PropsProveedor {
  /** Query string con el código (?i=…); por defecto, el de la página. */
  search?: string
  /** Cliente de la API; null si no hay VITE_API_URL. */
  cliente?: ClienteApi | null
  children: ReactNode
}

function estadoInicial(search: string, cliente: ClienteApi | null): EstadoCarga {
  const lectura = leerCodigo(search)
  if (lectura.tipo === 'sin-codigo') return { tipo: 'sin-codigo' }
  if (!cliente) return { tipo: 'sin-api' }
  if (lectura.tipo === 'invalido') return { tipo: 'invalido' }
  return { tipo: 'cargando' }
}

/** Lee el código del link, carga la invitación y comparte su estado con las secciones. */
export function ProveedorInvitacion({ search = window.location.search, cliente = clienteApi, children }: PropsProveedor) {
  const lectura = useMemo(() => leerCodigo(search), [search])
  const codigo = lectura.tipo === 'valido' && cliente ? lectura.codigo : null
  const [estado, setEstado] = useState<EstadoCarga>(() => estadoInicial(search, cliente))
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    if (!codigo || !cliente) return
    let vigente = true
    cliente.obtenerInvitacion(codigo).then(
      (invitacion) => {
        if (vigente) setEstado({ tipo: 'lista', invitacion })
      },
      (error: unknown) => {
        if (!vigente) return
        setEstado(error instanceof ErrorDeApi && error.codigo === 'codigo_invalido' ? { tipo: 'invalido' } : { tipo: 'error' })
      },
    )
    return () => {
      vigente = false
    }
  }, [codigo, cliente, intento])

  const reintentar = useCallback(() => {
    setEstado({ tipo: 'cargando' })
    setIntento((anterior) => anterior + 1)
  }, [])

  const enviar = useCallback(
    async (datos: DatosRespuesta) => {
      if (!codigo || !cliente) throw new ErrorDeApi('error_servidor')
      try {
        const { estado: nuevoEstado, fecha } = await cliente.enviarRespuesta(codigo, datos)
        setEstado((previo) =>
          previo.tipo === 'lista'
            ? { tipo: 'lista', invitacion: { ...previo.invitacion, estado: nuevoEstado, respuesta: { ...datos, fecha } } }
            : previo,
        )
      } catch (error) {
        if (error instanceof ErrorDeApi && error.codigo === 'fuera_de_plazo') {
          setEstado((previo) =>
            previo.tipo === 'lista' ? { tipo: 'lista', invitacion: { ...previo.invitacion, abierta: false } } : previo,
          )
        }
        if (error instanceof ErrorDeApi && error.codigo === 'codigo_invalido') setEstado({ tipo: 'invalido' })
        throw error
      }
    },
    [codigo, cliente],
  )

  const valor = useMemo(() => ({ estado, reintentar, enviar }), [estado, reintentar, enviar])
  return <ContextoInvitacion.Provider value={valor}>{children}</ContextoInvitacion.Provider>
}
