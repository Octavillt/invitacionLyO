# Hoja de invitados

`docs/plantilla-invitados.xlsx` es la plantilla que los novios subirán a Google Sheets y llenarán con su lista de invitados. El archivo viene **sin datos**: una fila por invitación, listo para abrir en Hojas de cálculo de Google. El repo es público, así que la plantilla no debe commitearse con personas reales.

## Cómo subirla a Google Sheets

1. En Google Drive, toca **Nuevo → Subir archivo** y elige `plantilla-invitados.xlsx`.
2. Ábrelo con **Hojas de cálculo de Google**.
3. Usa **Archivo → Guardar como Hojas de cálculo de Google** para trabajar ahí desde entonces.

La primera fila de las hojas "Invitados" y "Respuestas" viene fija, con filtros en la fila de encabezados, y las listas desplegables ya están configuradas hasta la fila 1000.

## Cómo llenarla

1. **Una fila por invitación** (una familia, una pareja o una persona). "Nombre en la invitación" se escribe tal como debe aparecer en la invitación: "Familia Pérez López", "Juan y Ana", "Tía Lupe".
2. **"Pases"**: cuántos lugares tiene esa invitación (de 1 a 20).
3. **"Teléfono (WhatsApp)"**: 10 dígitos, sin espacios ni guiones (ej. 5512345678); lo usamos para enviarles la invitación por WhatsApp. La columna ya está en formato texto para que no pierda dígitos.
4. **"Correo", "Grupo" y "Notas"** son opcionales; "Notas" es solo para ustedes.
5. **"Invitación enviada"**: se marca sola si la mandan desde el menú Invitación; si la mandan por su cuenta, márquenla en "Sí".
6. Las columnas **H a P** (Código, Link personal, Enviar por WhatsApp, Estado, Asistentes…) y la hoja **"Respuestas"** las llena el sistema: no las modifiques.
7. La hoja **"Resumen"** se calcula sola: totales de invitaciones y confirmaciones, más el desglose por grupo.

## Columnas de la hoja "Invitados"

| Columna | Encabezado | Quién la llena | Para qué sirve |
| --- | --- | --- | --- |
| A | Nombre en la invitación | Los novios | El nombre tal como aparecerá en la invitación ("Familia Pérez López", "Juan y Ana", "Tía Lupe") |
| B | Pases | Los novios | Lugares reservados para esa invitación (1 a 20, lista validada) |
| C | Teléfono (WhatsApp) | Los novios | 10 dígitos sin espacios ni guiones; destino del envío por WhatsApp (formato texto) |
| D | Correo | Los novios | Correo del invitado, opcional |
| E | Grupo | Los novios | Lista: familia, amigos o trabajo de cada uno, amigos en común u otro. Decide desde qué WhatsApp sale la invitación (los de Leslie, del suyo; los demás, del de Octavio) y alimenta el desglose "Por grupo" del Resumen |
| F | Invitación enviada | Los novios o el sistema | "Sí" cuando ya se mandó la invitación; alimenta "Invitaciones enviadas" del Resumen |
| G | Notas | Los novios | Apuntes privados de los novios; no se muestra a los invitados |
| H | Código | El sistema | Identificador único de la invitación (formato texto) |
| I | Link personal | El sistema | Enlace personal que abre la invitación con el saludo y los pases de esa familia |
| J | Enviar por WhatsApp | El sistema | Botón que abre WhatsApp con la invitación ya escrita, para mandarla a mano |
| K | Estado | El sistema | Lista: Pendiente, Confirmado, No asiste |
| L | Asistentes | El sistema | Cuántos lugares confirmó el invitado |
| M | Nombres de asistentes | El sistema | Quiénes asistirán, según lo que respondió el invitado |
| N | Restricciones alimentarias | El sistema | Lo que el invitado pidió para la cena |
| O | Mensaje para los novios | El sistema | Felicitación o nota que dejó el invitado al confirmar |
| P | Fecha de respuesta | El sistema | Cuándo respondió el invitado |

> La celda H1 lleva una nota con el mismo aviso: las columnas H a P las llena el sistema.

## Hojas "Respuestas" y "Resumen"

- **Respuestas**: bitácora que llena el sistema con cada confirmación recibida (fecha, código, asistentes, restricciones, mensaje y tipo de respuesta).
- **Resumen**: se calcula sola con fórmulas: invitaciones, lugares reservados, invitaciones enviadas, confirmadas, personas confirmadas, no asistirán, pendientes de responder y el desglose "Por grupo".

## Cómo regenerar la plantilla

La plantilla se genera con exceljs a partir de `scripts/generar-plantilla-invitados.mjs`:

```sh
pnpm plantilla
```

Eso reescribe `docs/plantilla-invitados.xlsx`. Cualquier cambio de estructura (columnas, validaciones, fórmulas) se hace en ese script y se regenera el archivo; los nombres de columnas y hojas no deben variar, porque el backend (Apps Script) los usará tal cual. Las pruebas de `scripts/plantilla-invitados.test.ts` verifican la estructura del archivo.
