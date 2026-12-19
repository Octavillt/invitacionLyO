# Apoyo económico

## Qué hace la tarjeta

Dentro de la sección **Mesa de regalos**, después de las tarjetas de las tiendas y antes del aviso de "Lluvia de sobres", puede aparecer una tarjeta de **Apoyo económico** con el banco, el titular y los números de los novios: CLABE interbancaria, número de cuenta y/o número de tarjeta (solo los que se hayan configurado). Cada número se muestra agrupado de 4 en 4 dígitos para leerlo con facilidad y trae un botón **Copiar** que lo copia al portapapeles sin espacios, con un aviso de confirmación ("CLABE copiada", etc.) anunciado también a los lectores de pantalla.

## Los datos bancarios NO van en el repo

Este repositorio es **público**: ningún número de cuenta, CLABE o tarjeta se escribe en el código ni en la configuración. `src/config/evento.ts` solo guarda el título y el texto de la tarjeta; los datos se leen al compilar desde variables de entorno (`src/config/apoyo.ts`). Si faltan, o si ningún número pasa su validación, la tarjeta simplemente no aparece.

## Cómo ponerlos en Hostinger

1. En el panel de Hostinger, entra al sitio de la invitación y abre **Ajustes de compilación → Variables de entorno** (o la sección equivalente de variables de entorno del despliegue).
2. Agrega las variables:
   - `VITE_APOYO_BANCO`: nombre del banco (p. ej. `BBVA`).
   - `VITE_APOYO_TITULAR`: nombre del titular de la cuenta, tal como lo registra el banco.
   - Al menos **uno** de estos números:
     - `VITE_APOYO_CLABE`: la CLABE interbancaria, **18 dígitos**.
     - `VITE_APOYO_CUENTA`: el número de cuenta, de **8 a 20 dígitos**.
     - `VITE_APOYO_TARJETA`: el número de tarjeta, **16 dígitos**.
   - En los números puedes escribir espacios o guiones: se limpian solos. Un número con longitud incorrecta se ignora y esa fila no aparece.
3. Guarda y **vuelve a desplegar** para que se recompile el sitio: las variables solo se leen al momento de compilar, así que un cambio tarda en verse hasta el siguiente despliegue.

> **Importante:** cualquiera que tenga el link de la invitación podrá ver estos datos. Si en algún momento prefieren retirarlos, basta con borrar las variables y volver a desplegar.

## Probar en local

Crea un archivo `.env.local` en la raíz del proyecto (ya está ignorado por git) con datos de prueba:

```sh
VITE_APOYO_BANCO=Banco de Ejemplo
VITE_APOYO_TITULAR=Titular de Ejemplo
VITE_APOYO_CLABE=002180000000000000   # dato ficticio, solo para probar
```

Luego corre `pnpm dev` (o `pnpm build && pnpm preview`) y la tarjeta aparecerá en la Mesa de regalos. Nunca pongan los datos reales en este archivo si piensan compartir el proyecto: los reales van solo en Hostinger.
