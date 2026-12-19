# Fotos de la invitación

Las fotos actuales son **temporales** y vienen de Unsplash (licencia Unsplash). Este documento describe cada archivo, dónde se ve y cómo reemplazarlo por las fotos reales de los novios.

## Archivos

| Archivo | Proporción y tamaño | Dónde se ve |
| --- | --- | --- |
| `portada-movil.webp` | 4:5 · 1080×1350 | Portada en pantallas angostas (móvil) |
| `portada-escritorio.webp` | 16:9 · 1920×1080 | Portada en pantallas de 768 px o más |
| `historia-1.webp` | 3:4 · 900×1200 | Sección "Nuestra historia" (foto izquierda) |
| `historia-2.webp` | 3:4 · 900×1200 | Sección "Nuestra historia" (foto derecha) |
| `galeria-1.webp` … `galeria-6.webp` | 1:1 · 1000×1000 | Galería (6 fotos) |
| `vista-previa.jpg` | 1200×630 · JPG | Tarjeta al compartir el enlace por WhatsApp y otras redes (Open Graph) |

Todas viven en `public/fotos/`; la configuración en `src/config/evento.ts` las apunta por nombre, así que **no hay que tocar código para cambiarlas**.

## Cómo reemplazarlas por las fotos reales

1. Exporta cada foto real en **WebP**, con la misma proporción y resolución indicadas (la vista previa va en **JPG**).
2. Procura que cada archivo pese **menos de 300 KB** (calidad ~75–80 es suficiente para pantalla).
3. Guárdala en `public/fotos/` con el **mismo nombre de archivo** que la que sustituye (por ejemplo `portada-movil.webp`).
4. Compila con `pnpm build` y despliega `dist/`; si la vista previa va a GitHub Pages, usa `VITE_BASE=/invitacionLyO/ pnpm build`.

## Créditos

Fotos temporales de Unsplash (licencia Unsplash). Fuente de cada una (URL de la imagen original, sin parámetros):

| Archivo | Fuente |
| --- | --- |
| `portada-movil.webp` | https://images.unsplash.com/photo-1537633552985-df8429e8048b |
| `portada-escritorio.webp` | https://images.unsplash.com/photo-1532712938310-34cb3982ef74 |
| `historia-1.webp` | https://images.unsplash.com/photo-1606216794074-735e91aa2c92 |
| `historia-2.webp` | https://images.unsplash.com/photo-1583939003579-730e3918a45a |
| `galeria-1.webp` | https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6 |
| `galeria-2.webp` | https://images.unsplash.com/photo-1460978812857-470ed1c77af0 |
| `galeria-3.webp` | https://images.unsplash.com/photo-1520854221256-17451cc331bf |
| `galeria-4.webp` | https://images.unsplash.com/photo-1591604466107-ec97de577aff |
| `galeria-5.webp` | https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8 |
| `galeria-6.webp` | https://images.unsplash.com/photo-1469371670807-013ccf25f16a |
| `vista-previa.jpg` | https://images.unsplash.com/photo-1532712938310-34cb3982ef74 |

> La licencia de Unsplash permite usar las fotos sin atribución; los enlaces quedan como referencia para conservar la trazabilidad de las imágenes de muestra.
