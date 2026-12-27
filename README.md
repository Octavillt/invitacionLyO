# Invitación L & O

Invitación digital de boda: una sola página en español de México, pensada para verse en el celular y compartirse por WhatsApp.

Esta es la **fase 1** del proyecto: base, sistema de diseño y todas las secciones visuales de la invitación, todavía **sin backend**. El sitio se compila a archivos estáticos (`dist/`) que se pueden servir desde cualquier hosting estático (p. ej. Hostinger); la vista previa se publica en GitHub Pages bajo `/invitacionLyO/`.

## Requisitos

- Node.js 22 o superior
- pnpm (la versión exacta está registrada en el campo `packageManager` de `package.json`)

## Comandos

| Comando | Qué hace |
| --- | --- |
| `pnpm install` | Instala las dependencias |
| `pnpm dev` | Servidor de desarrollo con Vite |
| `pnpm build` | Compila a estáticos en `dist/` (con revisión de tipos) |
| `pnpm preview` | Sirve `dist/` de forma local |
| `pnpm plantilla` | Regenera `docs/plantilla-invitados.xlsx` (hoja de cálculo de invitados) |
| `pnpm test` | Pruebas unitarias con Vitest |
| `pnpm lint` | Revisión con oxlint |
| `pnpm typecheck` | Revisión de tipos (`tsc -b`) |
| `pnpm test:e2e` | Pruebas de extremo a extremo con Playwright |

Para compilar con rutas bajo un subdirectorio (GitHub Pages), usa:

```sh
VITE_BASE=/invitacionLyO/ pnpm build
```

## Contenido editable

Todo el texto de la invitación (nombres, fecha, lugares, itinerario, vestimenta, regalos, etc.) vive en **`src/config/evento.ts`**: cambia los datos ahí y la página se actualiza, sin tocar componentes.

## Fotos

Las fotos de los novios están en **`public/fotos/`**. Para cambiarlas, sigue las instrucciones de **`docs/fotos.md`**.

## Apoyo económico

Entre "Código de vestimenta" y "Galería", la tarjeta **Apoyo económico** admite una o dos cuentas. El botón **Datos bancarios** permite desplegarlas u ocultarlas debajo del mensaje. Cada número tiene un botón **Copiar**.

La sección se omite solo si ninguna cuenta tiene banco, titular y al menos un número válido. **Regalos** sigue al final con el agradecimiento y el aviso de lluvia de sobres.

Los datos se configuran en el hosting al compilar (`VITE_APOYO_*` y, para la segunda cuenta, `VITE_APOYO_2_*`). **Nunca subas datos reales al repo público**. [Configuración en Hostinger y pruebas locales](docs/apoyo-economico.md).

## API de confirmaciones

**`VITE_API_URL`**: URL de la aplicación web de Apps Script, termina en `/exec`; sin ella el sitio funciona pero no se puede confirmar. Ver **`docs/api-confirmacion.md`**.

## Servidor de confirmaciones

**`apps-script/`** es el servidor de confirmaciones: código de Google Apps Script que se instala en la hoja de Google Sheets de los invitados, guarda cada respuesta, avisa a los novios por correo y WhatsApp (con reintentos) y agrega a la hoja el menú "Invitación" que genera los códigos y los links personales. Cómo subirlo y configurarlo: **`docs/configuracion-backend.md`**.

## Panel privado

**`/panel/`** es la página de administración de los novios, protegida con PIN: muestra los totales de las confirmaciones, la lista de invitaciones con filtros por estado, grupo y búsqueda, las restricciones alimentarias y los mensajes, con botones para **recordar por WhatsApp** a los pendientes y **exportar la lista a CSV**. El PIN se configura en Apps Script (`PIN_PANEL`) y el contrato de la API del panel está en **`docs/api-confirmacion.md`**.

## Hoja de cálculo de invitados

**`docs/plantilla-invitados.xlsx`** es la plantilla que los novios subirán a Google Sheets y llenarán con su lista de invitados (una fila por invitación; las columnas H a P y las hojas "Respuestas" y "Resumen" las llena el sistema). El uso y cada columna se explican en **`docs/hoja-invitados.md`**; para regenerar el archivo tras cambiar `scripts/generar-plantilla-invitados.mjs`, usa `pnpm plantilla`. El repo es público: la plantilla va sin datos de personas.

## Detalles técnicos

- Vite + React + TypeScript; estilos con CSS Modules y variables compartidas en `src/styles/tokens.css`.
- Fuentes autoalojadas con `@fontsource` (Great Vibes, Cormorant Garamond y Montserrat), sin llamadas a servicios externos.
- Pruebas con Vitest + Testing Library y Playwright (móvil Android, móvil iPhone y escritorio).
- El flujo `.github/workflows/vista-previa-pages.yml` publica la vista previa en cada push a `testinvitacionLyO`.
