# Configuración del servidor de confirmaciones (guía para los novios)

## Qué es

El servidor de confirmaciones **vive en la hoja de Google de ustedes**: es un pequeño programa de Google Apps Script que se pega dentro de la propia hoja, es gratis y no necesita ningún servidor propio. Cuando un invitado confirma desde la invitación, el programa guarda su respuesta en la hoja **"Invitados"** (columnas K a P) y en la hoja **"Respuestas"**, les avisa a los dos por correo y por WhatsApp, y anota cada aviso en la hoja **"Avisos"**. Si un aviso falla, se reintenta solo cada 15 minutos (hasta 5 veces).

## 1. Dos hojas

Suban `docs/plantilla-invitados.xlsx` a Google Drive **dos veces** y conviértanlas en hojas de Google Sheets:

- **"Invitados LyO — Prueba"**: se conecta con la vista previa de GitHub Pages. Aquí pueden probar todo con invitados inventados.
- **"Invitados LyO"**: la lista real, que se conecta con `invitacionlyo.online`.

Las pruebas nunca tocan la lista real: si algo se rompe mientras están aprendiendo, solo se afecta la hoja de prueba.

## 2. Activar CallMeBot (cada novio, una vez)

Para que les lleguen los WhatsApp:

1. Entren a <https://www.callmebot.com/blog/free-api-whatsapp-messages/> y busquen el número de teléfono de CallMeBot que indica la página.
2. Guárdenlo en sus contactos y envíenle por WhatsApp el mensaje `I allow callmebot to send me messages` (tal cual, en inglés).
3. CallMeBot les responde con su **apikey**, un número personal. No la compartan ni la pongan en el repo: cada uno guarda la suya en el paso 4.

CallMeBot es un servicio gratuito y no oficial; si un día falla, el correo llega de todos modos y el WhatsApp queda pendiente para reintentarse.

## 3. Subir el código a cada hoja

En la hoja de invitados: **Extensiones → Apps Script**. Se abre el editor con el código del proyecto. Hay dos formas de subirlo:

### Opción A, con clasp (Claude lo sube desde el repo)

Una sola vez:

1. Activen la "API de Google Apps Script" en <https://script.google.com/home/usersettings>.
2. Corran `! pnpm dlx @google/clasp login` en el chat con Claude.
3. Pásenle el ID del script: en el editor, **Configuración del proyecto ⚙️ → ID de la secuencia de comandos**.

Con eso Claude puede subir y actualizar el código de `apps-script/codigo/` por ustedes.

### Opción B, manual

En el editor creen un archivo por cada `.js` de `apps-script/codigo/`, con el mismo nombre, y peguen su contenido. Luego activen **"Mostrar el archivo de manifiesto appsscript.json"** en **Configuración del proyecto ⚙️**, abran el archivo `appsscript.json` que aparece y peguen el contenido de `apps-script/codigo/appsscript.json`.

## 4. Propiedades del script

En el editor: **Configuración del proyecto ⚙️ → Propiedades del script**. Agreguen estas tres propiedades (una fila por cada una):

| Propiedad | Ejemplo | Para qué |
| --- | --- | --- |
| `CORREOS_NOVIOS` | `leslie@ejemplo.com, octavio@ejemplo.com` | Los correos de los dos, separados por comas |
| `WHATSAPP_NOVIOS` | `+5215512345678:1234567, +5215587654321:7654321` | Teléfono con `+52`, luego `:` y la apikey de CallMeBot de esa persona |
| `URL_SITIO` | Real: `https://invitacionlyo.online/` · Prueba: `https://octavillt.github.io/invitacionLyO/` | La dirección de los links personales |

Si CallMeBot no entrega con `+521…`, prueben `+52…` sin el 1.

## 5. Autorizar y probar

1. Recarguen la hoja y aparece el menú **"Invitación"**.
2. Usen **Invitación → Probar avisos**. La primera vez Google pide permisos: **"Revisar permisos"** → su cuenta → **"Configuración avanzada"** → **"Ir a … (no seguro)"** → **"Permitir"**. Es su propio script; el aviso de "no seguro" sale solo porque Google no lo ha revisado.
3. Revisen que les llegó el correo y el WhatsApp.
4. Usen **Invitación → Activar reintento de avisos**.

## 6. Publicarlo como aplicación web

1. En el editor: **Implementar → Nueva implementación**.
2. Seleccionen ⚙️ **"Aplicación web"**.
3. Elijan **Ejecutar como: "Yo"** y **Quién tiene acceso: "Cualquier usuario"**.
4. Den **Implementar** y copien la URL que termina en `/exec`:
   - La de prueba va en la variable de GitHub `API_URL_PRUEBAS` (Claude la configura).
   - La real va en Hostinger como `VITE_API_URL`, y luego se vuelve a implementar el sitio.
5. Cuando cambie el código: **Implementar → Gestionar implementaciones → ✏️ → Versión: "Nueva versión" → Implementar**. La URL no cambia.

## 7. Generar los links y enviar las invitaciones

1. Llenen las columnas A a G (Nombre, Pases, Teléfono, Correo, Grupo, Invitación enviada, Notas) y usen **Invitación → Generar códigos y links**. Se llena el código de cada invitación (columna H), su link personal (I) y el botón **"Enviar invitación"** de la columna J, que abre WhatsApp con el mensaje y el link ya escritos.
2. Marquen **"Invitación enviada"** en Sí.
3. Si agregan invitados, vuelvan a correrlo: los códigos que ya existen no cambian.

## Límites

- **Correo:** unos 100 destinatarios al día con Gmail gratuito, y cada respuesta usa 2. Si se acaba, los avisos quedan "Pendiente" y se reintentan solos.
- **WhatsApp:** si falla, se reintenta cada 15 minutos hasta 5 veces.
- **Plazo:** 19 de enero de 2027 a las 23:59 (centro de México). Para cambiarlo, hay que tocar `FECHA_LIMITE` en `apps-script/codigo/Config.js` y `confirmacion` en `src/config/evento.ts`.

## Privacidad

Correos, teléfonos, apikeys y la lista de invitados viven solo en la hoja y en Propiedades del script, nunca en el repo, porque es público.
