import { ApoyoEconomico } from './components/secciones/ApoyoEconomico'
import { Bienvenida } from './components/secciones/Bienvenida'
import { Confirmacion } from './components/secciones/Confirmacion'
import { CuentaRegresiva } from './components/secciones/CuentaRegresiva'
import { Detalles } from './components/secciones/Detalles'
import { FotoInterludio } from './components/secciones/FotoInterludio'
import { Galeria } from './components/secciones/Galeria'
import { Itinerario } from './components/secciones/Itinerario'
import { NuestraHistoria } from './components/secciones/NuestraHistoria'
import { Pie } from './components/secciones/Pie'
import { Portada } from './components/secciones/Portada'
import { Regalos } from './components/secciones/Regalos'
import { ProveedorInvitacion } from './components/ProveedorInvitacion'
import { Vestimenta } from './components/secciones/Vestimenta'

/** Página única de la invitación; el proveedor comparte la invitación del link personal (?i=…). */
export default function App() {
  return (
    <ProveedorInvitacion>
      <Portada />
      <main>
        <Bienvenida />
        <CuentaRegresiva />
        <NuestraHistoria />
        <Detalles />
        <Itinerario />
        <FotoInterludio />
        <Vestimenta />
        <ApoyoEconomico />
        <Galeria />
        <Confirmacion />
        <Regalos />
      </main>
      <Pie />
    </ProveedorInvitacion>
  )
}
