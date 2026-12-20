import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Fuentes autoalojadas con @fontsource (sin servicios externos).
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/montserrat/400.css'
import '@fontsource/montserrat/500.css'
import '@fontsource/montserrat/600.css'

import '../styles/tokens.css'
import '../styles/global.css'
import { clientePanel } from '../lib/apiPanel'
import { Panel } from './Panel'

createRoot(document.getElementById('raiz') as HTMLElement).render(
  <StrictMode>
    <Panel cliente={clientePanel} />
  </StrictMode>,
)
