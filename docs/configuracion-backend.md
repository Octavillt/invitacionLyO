# Configuración del servidor de confirmaciones (guía para los novios)

## Qué es

El servidor de confirmaciones **vive en la hoja de Google de ustedes**: es un pequeño programa de Google Apps Script que se pega dentro de la propia hoja, es gratis y no necesita ningún servidor propio. Cuando un invitado confirma desde la invitación, el programa guarda su respuesta en la hoja **"Invitados"** (columnas K a P) y en la hoja **"Respuestas"**, les avisa a los dos por correo y por WhatsApp, y anota cada aviso en la hoja **"Avisos"** y cada envío de invitaciones o recordatorios en la hoja **"Envíos"**. Si un aviso falla, se reintenta solo cada 15 minutos (hasta 5 veces).

## 1. Dos hojas

Suban `docs/plantilla-invitados.xlsx` a Google Drive **dos veces** y conviértanlas en hojas de Google Sheets:

- **"Invitados LyO — Prueba"**: se conecta con la vista previa de GitHub Pages. Aquí pueden probar todo con invitados inventados.
- **"Invitados LyO"**: la lista real, que se conecta con `invitacionlyo.online`.

Las pruebas nunca tocan la lista real: si algo se rompe mientras están aprendiendo, solo se afecta la hoja de prueba.

## 2. Conectar TextMeBot (una vez)

Los WhatsApp salen por [TextMeBot](https://textmebot.com/), un servicio de pago que envía los mensajes desde el WhatsApp que ustedes conecten:

1. Al contratarlo llega un correo con la **apikey** y un enlace para conectar el número. Ábranlo y vinculen el WhatsApp; queda en **WhatsApp → Ajustes → Dispositivos vinculados**.
2. No compartan la apikey ni la pongan en el repo: se guarda en el paso 4.

Según el plan:

- **Varios destinatarios:** una sola apikey sirve para los dos teléfonos; se repite en cada uno.
- **1 destinatario:** solo envía al propio número conectado. Para avisarles a los dos, cada uno necesita su propia apikey.

El aviso al mismo número que está conectado llega al chat con ustedes mismos, y puede que el teléfono no suene.

TextMeBot no es un servicio oficial de WhatsApp. Si un día falla o se desvincula el dispositivo, el correo llega de todos modos y el WhatsApp queda pendiente para reintentarse.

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

En el editor: **Configuración del proyecto ⚙️ → Propiedades del script**. Agreguen estas propiedades (una fila por cada una):

| Propiedad | Ejemplo | Para qué |
| --- | --- | --- |
| `CORREOS_NOVIOS` | `leslie@ejemplo.com, octavio@ejemplo.com` | Los correos de los dos, separados por comas |
| `WHATSAPP_NOVIOS` | `+5215512345678:apikey, +5215587654321:apikey` | Teléfono con `+52`, luego `:` y la apikey de TextMeBot (paso 2). Los teléfonos se separan con una coma |
| `APIKEY_OCTAVIO` | la apikey de TextMeBot | Las invitaciones de sus grupos, "Amigos en común" y "Otro" salen del WhatsApp conectado a esta clave |
| `APIKEY_LESLIE` | la apikey de TextMeBot | Las invitaciones de los grupos de Leslie salen del WhatsApp conectado a esta clave. Si falta, esas no se envían |
| `URL_SITIO` | Real: `https://invitacionlyo.online/` · Prueba: `https://octavillt.github.io/invitacionLyO/` | La dirección de los links personales |
| `PIN_PANEL` | `482916` (uno inventado, que no sea una fecha) | El PIN del panel privado; mínimo 6 caracteres (se recomiendan de 6 a 8 dígitos) |

`WHATSAPP_NOVIOS` dice quién **recibe** los avisos de confirmación; las dos `APIKEY_…` dicen desde qué número **salen** las invitaciones. En la hoja de prueba pueden poner la misma apikey en las dos para probar con un solo número.

Si TextMeBot no entrega con `+521…`, prueben `+52…` sin el 1.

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

1. Llenen las columnas A a G (Nombre, Pases, Teléfono, Correo, Grupo, Invitación enviada, Notas) y usen **Invitación → Generar códigos y links**. Se llena el código de cada invitación (columna H), su link personal (I) y el botón **"Enviar invitación"** (J). También actualiza la lista de grupos: si alguien seguía en "Trabajo", la hoja pide cambiarlo por "Trabajo Leslie" o "Trabajo Octavio".
2. Usen **Invitación → Enviar invitaciones**. Muestra a quiénes les llega y desde qué número, y pide confirmar. Manda 10 por tanda, con 20 a 30 segundos entre mensajes, y marca **"Invitación enviada"** en Sí. Para seguir con las demás, vuelvan a elegir la opción.
3. Unos días después, **Invitación → Enviar recordatorios** les escribe a los que tienen la invitación y no han respondido. Espera 5 días entre un mensaje y otro a la misma persona.
4. Cada intento queda en la hoja **"Envíos"**. Si uno falla, ahí está el motivo; no se marca como enviado y se intenta de nuevo en la siguiente tanda.
5. Si agregan invitados, vuelvan al paso 1: los códigos que ya existen no cambian.

WhatsApp puede bloquear un número que manda muchos mensajes parecidos en poco tiempo. Manden pocas tandas al día y usen el botón **"Enviar invitación"** de la columna J con quien no tenga guardado su número: abre WhatsApp con el mensaje ya escrito y sale del WhatsApp de quien le da clic. En ese caso, marquen "Invitación enviada" en Sí a mano.

## 8. Panel privado

El panel privado es la página con la que ustedes ven, desde el celular o la computadora, todo lo que ha pasado con las invitaciones. Entrando con el PIN quedan a la vista:

- Los totales: invitaciones, confirmadas, personas confirmadas, no asisten y pendientes.
- La lista completa de invitaciones con filtros por estado, grupo y búsqueda por nombre; cada una muestra quiénes asisten, sus restricciones, su mensaje y si la invitación ya se envió.
- El botón **"Recordar por WhatsApp"** en cada pendiente con teléfono válido, que abre WhatsApp con el recordatorio ya escrito.
- **"Exportar CSV"** para descargar la lista completa y abrirla en Excel.
- Las restricciones alimentarias y los mensajes para ustedes, en secciones aparte.

Para entrar: `invitacionlyo.online/panel/` con la lista real, y `octavillt.github.io/invitacionLyO/panel/` con la hoja de prueba. Escriban el PIN de `PIN_PANEL` (mínimo 6 caracteres). Tras 5 intentos fallidos el panel se bloquea 15 minutos; la sesión dura mientras esa pestaña esté abierta, o hasta que presionen **"Salir"**.

Después de cualquier cambio en `apps-script/codigo/` (y en general, después de agregar `PIN_PANEL`), hay que actualizar la implementación de la aplicación web: **Implementar → Gestionar implementaciones → ✏️ → Versión: "Nueva versión" → Implementar** (paso 6). La URL no cambia.

## Límites

- **Correo:** unos 100 destinatarios al día con Gmail gratuito, y cada respuesta usa 2. Si se acaba, los avisos quedan "Pendiente" y se reintentan solos.
- **WhatsApp:** si falla, se reintenta cada 15 minutos hasta 5 veces.
- **Plazo:** 19 de enero de 2027 a las 23:59 (centro de México). Para cambiarlo, hay que tocar `FECHA_LIMITE` en `apps-script/codigo/Config.js` y `confirmacion` en `src/config/evento.ts`.

## Privacidad

Correos, teléfonos, apikeys y la lista de invitados viven solo en la hoja y en Propiedades del script, nunca en el repo, porque es público.
