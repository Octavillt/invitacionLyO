# Fotos de la invitación

Las fotos de `public/fotos/` son las de los novios (Leslie y Octavio), ya optimizadas para web y **sin metadatos**: no contienen ubicación ni datos de la cámara. Los originales no están en el repo. El sitio usa 8 fotos en pantalla (la portada, las 2 de "Nuestra historia", 1 entre "Itinerario" y "Código de vestimenta" y las 4 de la galería), más la vista previa para compartir.

## Archivos

| Archivo | Medida | Dónde se ve | Qué foto es |
| --- | --- | --- | --- |
| `portada-movil.webp` | 1662×2493 (2:3) | Portada en celular y en tableta vertical | El beso entre los árboles |
| `portada-escritorio.webp` | 2320×1305 (16:9) | Portada en pantallas horizontales de 768 px o más | Los dos recostados en el pasto |
| `vista-previa.jpg` | 1200×630 | Tarjeta al compartir el enlace por WhatsApp | Los dos recostados en el pasto |
| `historia-1.webp` | 1200×1600 (3:4) | "Nuestra historia", izquierda | Junto al muro de piedra |
| `historia-2.webp` | 1200×1600 (3:4) | "Nuestra historia", derecha | En el jardín entre pinos |
| `interludio.webp` | 1200×800 (3:2) | Entre "Itinerario" y "Código de vestimenta" | Apoyados en un muro frente al edificio con cúpulas |
| `galeria-1.webp` | 1500×1000 (3:2) | Galería, primera (en escritorio: centro arriba) | Abrazados frente al bosque |
| `galeria-2.webp` | 1000×1500 (2:3) | Galería, segunda (en escritorio: izquierda) | El beso mostrando el anillo |
| `galeria-3.webp` | 1000×1500 (2:3) | Galería, tercera (en escritorio: derecha) | Frente a frente entre muros de piedra |
| `galeria-4.webp` | 1500×1000 (3:2) | Galería, cuarta (en escritorio: centro abajo) | Apoyados en el muro de piedra |

La configuración en `src/config/evento.ts` apunta a cada archivo por nombre. Si conservas el nombre y las medidas, **no hay que tocar código para cambiar la foto**.

## Por qué estas medidas

Los celulares y las pantallas retina usan 2 o 3 píxeles reales por cada píxel de diseño. Si la foto es más chica, el navegador la amplía y se ve pixeleada. `pnpm test:e2e` revisa que las fotos tengan suficiente resolución.

## Nota para la portada

En celular y en escritorio el texto (nombres y fecha) queda sobre la mitad inferior de la foto, así que las caras deben quedar en la mitad superior del recorte.

## Nota para la galería

Las fotos 1 y 4 deben ser horizontales (3:2) y las fotos 2 y 3 verticales (2:3): el acomodo de la galería depende de esa orientación. En escritorio, las verticales se recortan un poco por los lados para igualar la altura de las dos horizontales apiladas.

## Nota para la foto entre "Itinerario" y "Código de vestimenta"

Por diseño, la foto se muestra enmarcada a 560 px de ancho como máximo. Con un archivo de 1200 px de ancho, se ve nítida en pantallas de alta densidad.

## Cómo cambiar una foto

1. Exporta la nueva foto en **WebP** (la vista previa va en **JPG**), con el **mismo nombre** y las **mismas medidas** de la tabla. Si cambias las medidas, actualízalas en el componente y en las pruebas.
2. Usa **calidad 85** y respeta el peso máximo de **400 KB para cada portada** y **300 KB para las demás fotos**. Verifica que la foto **no tenga metadatos** (sin ubicación ni datos de cámara). `pnpm test` revisa el peso y los metadatos.
3. Guárdala en `public/fotos/`, compila con `pnpm build` y despliega `dist/`; si la vista previa va a GitHub Pages, usa `VITE_BASE=/invitacionLyO/ pnpm build`.
