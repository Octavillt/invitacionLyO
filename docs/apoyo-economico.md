# Apoyo económico

## Dónde aparecen los datos bancarios

La sección **Apoyo económico** está entre "Código de vestimenta" y "Galería". El mensaje para quien no podrá asistir o prefiera apoyar a distancia está siempre a la vista en la tarjeta. Los datos bancarios están ocultos al inicio. Debajo del mensaje, el botón **Datos bancarios** permite desplegar u ocultar el banco, el titular y los números configurados: CLABE interbancaria, número de cuenta o número de tarjeta.

Cada número se muestra en grupos de 4 dígitos y tiene un botón **Copiar** que lo copia al portapapeles sin espacios. Los lectores de pantalla también anuncian la confirmación (por ejemplo, "CLABE copiada").

## Los datos bancarios NO van en el repo

Este repositorio es **público**: ningún número de cuenta, CLABE o tarjeta se escribe en el código ni en la configuración. `src/config/evento.ts` guarda los textos de `regalos`. Al compilar, `src/config/apoyo.ts` lee los datos bancarios de las variables de entorno. Si falta el banco o el titular, o si ningún número es válido, se omite toda la sección **Apoyo económico**. **Regalos** sigue al final de la invitación, después de "Confirma tu asistencia", con el mensaje de agradecimiento y el aviso de lluvia de sobres.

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

Luego corre `pnpm dev` (o `pnpm build && pnpm preview`) y busca **Apoyo económico** entre "Código de vestimenta" y "Galería". Pulsa **Datos bancarios** debajo del mensaje para ver el banco, el titular y la CLABE de prueba con su botón **Copiar**. Vuelve a pulsar **Datos bancarios** para ocultarlos y comprueba que el mensaje sigue a la vista en la tarjeta. Nunca pongan los datos reales en este archivo si piensan compartir el proyecto: los reales van solo en Hostinger.
