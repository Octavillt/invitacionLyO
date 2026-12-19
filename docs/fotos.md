# Fotos de la invitación

Las fotos de `public/fotos/` son las de los novios (Leslie y Octavio), ya optimizadas para web y **sin metadatos**: no contienen ubicación ni datos de la cámara. Los originales no están en el repo. El sitio usa 8 fotos en pantalla (la portada, las 2 de "Nuestra historia", 1 entre "Código de vestimenta" y "Mesa de regalos" y las 4 de la galería), más la vista previa para compartir.

## Archivos

| Archivo | Medida | Dónde se ve | Qué foto es |
| --- | --- | --- | --- |
| `portada-movil.webp` | 1080×1350 (4:5) | Portada en celular | El beso entre los árboles |
| `portada-escritorio.webp` | 1920×1080 (16:9) | Portada en pantallas de 768 px o más | Los dos recostados en el pasto |
| `vista-previa.jpg` | 1200×630 | Tarjeta al compartir el enlace por WhatsApp | Los dos recostados en el pasto |
| `historia-1.webp` | 900×1200 (3:4) | "Nuestra historia", izquierda | Junto al muro de piedra |
| `historia-2.webp` | 900×1200 (3:4) | "Nuestra historia", derecha | En el jardín entre pinos |
| `interludio.webp` | 639×426 (3:2) | Entre "Código de vestimenta" y "Mesa de regalos" | Apoyados en un muro frente al edificio con cúpulas |
| `galeria-1.webp` | 1200×800 (3:2) | Galería, primera (en escritorio: centro arriba) | Abrazados frente al bosque |
| `galeria-2.webp` | 800×1200 (2:3) | Galería, segunda (en escritorio: izquierda) | El beso mostrando el anillo |
| `galeria-3.webp` | 800×1200 (2:3) | Galería, tercera (en escritorio: derecha) | Frente a frente entre muros de piedra |
| `galeria-4.webp` | 1200×800 (3:2) | Galería, cuarta (en escritorio: centro abajo) | Apoyados en el muro de piedra |

La configuración en `src/config/evento.ts` apunta a cada archivo por nombre, así que **no hay que tocar código para cambiarlas**.

## Nota para la portada

En celular y en escritorio el texto (nombres y fecha) queda sobre la mitad inferior de la foto, así que las caras deben quedar en la mitad superior del recorte.

## Nota para la galería

Las fotos 1 y 4 deben ser horizontales (3:2) y las fotos 2 y 3 verticales (2:3): el acomodo de la galería depende de esa orientación. En escritorio, las verticales se recortan un poco por los lados para igualar la altura de las dos horizontales apiladas.

## Nota para la foto entre Vestimenta y Mesa de regalos

La foto original mide 640×427 px, por eso se muestra enmarcada a 560 px de ancho como máximo para que no se vea borrosa. Si después hay una versión más grande, se puede reemplazar, pero hay que actualizar sus medidas en `FotoInterludio.tsx` y en las pruebas.

## Cómo cambiar una foto

1. Exporta la nueva foto en **WebP** (la vista previa va en **JPG**), con el **mismo nombre** y las **mismas medidas** de la tabla.
2. Procura que pese **menos de 300 KB** (calidad ~75–80 es suficiente para pantalla) y que **no tenga metadatos** (sin ubicación ni datos de cámara): `pnpm test` lo revisa.
3. Guárdala en `public/fotos/`, compila con `pnpm build` y despliega `dist/`; si la vista previa va a GitHub Pages, usa `VITE_BASE=/invitacionLyO/ pnpm build`.
