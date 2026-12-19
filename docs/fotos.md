# Fotos de la invitación

Las fotos de `public/fotos/` son las de los novios (Leslie y Octavio), ya optimizadas para web y **sin metadatos**: no contienen ubicación ni datos de la cámara. Los originales no están en el repo.

## Archivos

| Archivo | Medida | Dónde se ve | Qué foto es |
| --- | --- | --- | --- |
| `portada-movil.webp` | 1080×1350 (4:5) | Portada en celular | El beso entre los árboles |
| `portada-escritorio.webp` | 1920×1080 (16:9) | Portada en pantallas de 768 px o más | Los dos recostados en el pasto |
| `vista-previa.jpg` | 1200×630 | Tarjeta al compartir el enlace por WhatsApp | Los dos recostados en el pasto |
| `historia-1.webp` | 900×1200 (3:4) | "Nuestra historia", izquierda | Junto al muro de piedra |
| `historia-2.webp` | 900×1200 (3:4) | "Nuestra historia", derecha | En el jardín entre pinos |

La configuración en `src/config/evento.ts` apunta a cada archivo por nombre, así que **no hay que tocar código para cambiarlas**.

## Nota para la portada

En celular y en escritorio el texto (nombres y fecha) queda sobre la mitad inferior de la foto, así que las caras deben quedar en la mitad superior del recorte.

## Cómo cambiar una foto

1. Exporta la nueva foto en **WebP** (la vista previa va en **JPG**), con el **mismo nombre** y las **mismas medidas** de la tabla.
2. Procura que pese **menos de 300 KB** (calidad ~75–80 es suficiente para pantalla) y que **no tenga metadatos** (sin ubicación ni datos de cámara): `pnpm test` lo revisa.
3. Guárdala en `public/fotos/`, compila con `pnpm build` y despliega `dist/`; si la vista previa va a GitHub Pages, usa `VITE_BASE=/invitacionLyO/ pnpm build`.
