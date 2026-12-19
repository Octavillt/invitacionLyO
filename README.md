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
| `pnpm test` | Pruebas unitarias con Vitest |
| `pnpm lint` | Revisión con oxlint |
| `pnpm typecheck` | Revisión de tipos (`tsc -b`) |
| `pnpm test:e2e` | Pruebas de extremo a extremo con Playwright |

Para compilar con rutas bajo un subdirectorio (GitHub Pages), usa:

```sh
VITE_BASE=/invitacionLyO/ pnpm build
```

## Contenido editable

Todo el texto de la invitación (nombres, fecha, lugares, itinerario, vestimenta, mesas de regalos, etc.) vive en **`src/config/evento.ts`**: cambia los datos ahí y la página se actualiza, sin tocar componentes.

## Fotos

Las fotos de muestra son temporales (Unsplash). Para sustituirlas por las reales, conserva el nombre de archivo y el formato indicado en **`docs/fotos.md`**.

## Detalles técnicos

- Vite + React + TypeScript; estilos con CSS Modules y variables compartidas en `src/styles/tokens.css`.
- Fuentes autoalojadas con `@fontsource` (Great Vibes, Cormorant Garamond y Montserrat), sin llamadas a servicios externos.
- Pruebas con Vitest + Testing Library y Playwright (móvil Android, móvil iPhone y escritorio).
- El flujo `.github/workflows/vista-previa-pages.yml` publica la vista previa en cada push a `testinvitacionLyO`.
