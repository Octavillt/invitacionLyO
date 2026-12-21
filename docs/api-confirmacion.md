# API de confirmaciones (contrato entre el sitio y Apps Script)

El sitio es estático; las confirmaciones las recibe un **Google Apps Script** publicado como aplicación web. Su URL (termina en `/exec`) se pasa al compilar en la variable **`VITE_API_URL`**. Sin esa variable el sitio funciona, pero muestra "Muy pronto podrás confirmar…" en lugar del formulario.

Reglas generales:

- Apps Script siempre responde HTTP 200; el resultado va en el JSON (`ok: true` u `ok: false` con `error`).
- Apps Script contesta con una redirección 302 a `script.googleusercontent.com`; `fetch` la sigue sola.
- El sitio solo hace peticiones "simples" (GET y POST con `text/plain`), así el navegador no manda preflight de CORS.
- Fechas en ISO-8601 con la zona del centro de México (`-06:00`).

## Código personal

8 caracteres del alfabeto `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (sin 0/O ni 1/I). El link es `https://invitacionlyo.online/?i=CODIGO`. El sitio acepta minúsculas y espacios alrededor y los normaliza; un código mal formado ni siquiera se consulta.

## GET `?accion=invitacion&codigo=CODIGO`

Respuesta correcta:

```json
{
  "ok": true,
  "invitacion": {
    "codigo": "K7M2QX9A",
    "nombre": "Familia Pérez López",
    "pases": 4,
    "estado": "pendiente",
    "respuesta": null,
    "abierta": true
  }
}
```

| Campo | Origen en la hoja "Invitados" | Notas |
| --- | --- | --- |
| `nombre` | Nombre en la invitación (A) | Tal como se muestra: "Familia Pérez López", "Tía Lupe" |
| `pases` | Pases (B) | Entero de 1 a 20 |
| `estado` | Estado (K) | `Pendiente` o vacío → `pendiente`; `Confirmado` → `confirmado`; `No asiste` → `no_asiste` |
| `respuesta` | Asistentes, Nombres de asistentes, Restricciones, Mensaje, Fecha de respuesta (L–P) | `null` si no ha respondido |
| `abierta` | Calculado | `true` hasta el 19 de enero de 2027 a las 23:59:59 (hora del centro de México) |

`respuesta`, cuando existe: `{ "asistira": true, "asistentes": 2, "nombres": ["Ana Pérez", "Luis Pérez"], "restricciones": "", "mensaje": "", "fecha": "2026-12-20T10:00:00-06:00" }`. Si no asiste: `asistira: false`, `asistentes: 0`, `nombres: []`, `restricciones: ""`.

Errores: `codigo_invalido` (no existe), `datos_invalidos`, `error_servidor`.

## POST (respuesta del invitado)

Cuerpo (`Content-Type: text/plain;charset=utf-8`, contenido JSON):

```json
{ "accion": "rsvp", "codigo": "K7M2QX9A", "asistira": true, "asistentes": 2, "nombres": ["Ana Pérez", "Luis Pérez"], "restricciones": "Sin gluten", "mensaje": "¡Felicidades!" }
```

El servidor vuelve a validar con las mismas reglas que el sitio:

- `asistira: true` → `asistentes` entero de 1 a `pases`, `nombres` con exactamente `asistentes` nombres no vacíos de hasta 80 caracteres, `restricciones` hasta 300.
- `asistira: false` → `asistentes: 0`, `nombres: []`, `restricciones: ""`.
- `mensaje` hasta 500 caracteres en ambos casos.

Respuesta correcta: `{ "ok": true, "estado": "confirmado", "fecha": "2026-12-20T10:00:00-06:00" }` (`estado` es `confirmado` o `no_asiste`).

Errores: `codigo_invalido`, `fuera_de_plazo` (después del 19 de enero de 2027), `excede_pases`, `datos_invalidos`, `error_servidor`.

Efectos en la hoja: actualiza las columnas K–P de "Invitados" (los nombres de asistentes se guardan uno por línea en la columna M) y agrega una fila en "Respuestas" (Tipo `Nueva` o `Cambio`). Además avisa a los novios por correo y WhatsApp: cada aviso se anota en la hoja "Avisos" (se crea sola la primera vez) y los que fallan se reintentan cada 15 minutos, hasta 5 veces. Un invitado puede cambiar su respuesta mientras `abierta` sea `true`.

## Panel privado

POST **`{ accion: 'panel', pin }`** con `text/plain` (nunca por GET: el PIN no va en las URLs). Respuesta correcta:

```json
{
  "ok": true,
  "panel": {
    "generado": "2026-12-20T10:00:00-06:00",
    "abierta": true,
    "invitados": [],
    "omitidas": []
  }
}
```

- `generado`: momento en que el servidor armó los datos (ISO-8601 con `-06:00`).
- `abierta`: `true` mientras el plazo de confirmación siga abierto.
- `invitados`: todas las filas con **nombre y pases válidos**, en el orden de la hoja.
- `omitidas`: filas de la hoja con nombre pero pases no válidos (para revisarlas).

Cada invitado de `invitados` (una invitación como la ve el panel):

| Campo | Origen en la hoja "Invitados" | Notas |
| --- | --- | --- |
| `codigo` | Código (H) | '' si todavía no tiene |
| `nombre` | Nombre en la invitación (A) | |
| `pases` | Pases (B) | Entero de 1 a 20 |
| `telefono` | Teléfono (WhatsApp) (C) | |
| `correo` | Correo (D) | |
| `grupo` | Grupo (E) | |
| `enviada` | Invitación enviada (F) | `true` solo con `Sí`, `sí`, `si` o `SI` |
| `notas` | Notas (G) | |
| `link` | Link personal (I) | |
| `estado` | Estado (K) | `pendiente`, `confirmado` o `no_asiste` |
| `asistentes` | Asistentes (L) | 0 si no ha respondido |
| `nombres` | Nombres de asistentes (M) | Lista; vacía si no ha respondido |
| `restricciones` | Restricciones alimentarias (N) | '' si no ha respondido |
| `mensaje` | Mensaje para los novios (O) | '' si no dejó |
| `fecha` | Fecha de respuesta (P) | ISO-8601 con `-06:00`; '' si no ha respondido |

Errores: `pin_incorrecto` (incluye `intentosRestantes`), `bloqueado` (5 intentos fallidos bloquean 15 minutos), `panel_no_configurado` (la propiedad `PIN_PANEL` falta o tiene menos de 6 caracteres), `error_servidor`.

El código del servidor vive en `apps-script/codigo/`, con sus pruebas en `apps-script/pruebas/`; cómo instalarlo y configurarlo está en `docs/configuracion-backend.md`.
