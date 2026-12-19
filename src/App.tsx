import { Bienvenida } from './components/secciones/Bienvenida'
import { Confirmacion } from './components/secciones/Confirmacion'
import { CuentaRegresiva } from './components/secciones/CuentaRegresiva'
import { Detalles } from './components/secciones/Detalles'
import { FotoInterludio } from './components/secciones/FotoInterludio'
import { Galeria } from './components/secciones/Galeria'
import { Itinerario } from './components/secciones/Itinerario'
import { MesaRegalos } from './components/secciones/MesaRegalos'
import { NuestraHistoria } from './components/secciones/NuestraHistoria'
import { Pie } from './components/secciones/Pie'
import { Portada } from './components/secciones/Portada'
import { Vestimenta } from './components/secciones/Vestimenta'

/** Página única de la invitación (fase 1: diseño base, sin backend). */
export default function App() {
  return (
    <>
      <Portada />
      <main>
        <Bienvenida />
        <CuentaRegresiva />
        <NuestraHistoria />
        <Detalles />
        <Itinerario />
        <Vestimenta />
        <FotoInterludio />
        <MesaRegalos />
        <Galeria />
        <Confirmacion />
      </main>
      <Pie />
    </>
  )
}
