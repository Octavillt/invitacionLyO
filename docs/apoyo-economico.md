# Apoyo económico

## Dónde aparecen los datos bancarios

La sección **Apoyo económico** está entre "Código de vestimenta" y "Galería". Admite una o dos cuentas. El mensaje para quien no podrá asistir o prefiera apoyar a distancia está siempre a la vista en la tarjeta. Los datos bancarios están ocultos al inicio. Un solo botón, **Datos bancarios**, despliega u oculta el banco, el titular y los números de cada cuenta.

Cada número se muestra en grupos de 4 dígitos y tiene un botón **Copiar** que lo copia al portapapeles sin espacios. Los lectores de pantalla también anuncian la confirmación (por ejemplo, "CLABE copiada").

## Los datos bancarios NO van en el repo

Este repositorio es **público**: ningún número de cuenta, CLABE o tarjeta real se escribe en el código ni en la configuración del repo. `src/config/evento.ts` guarda los textos de `regalos`. Al compilar, `src/config/apoyo.ts` lee los datos bancarios de las variables de entorno.

Cada cuenta se valida por separado. Si a la segunda le falta el banco, el titular o un número válido, solo se muestra la primera. Si solo la segunda es válida, se muestra esa. La sección **Apoyo económico** se omite únicamente cuando ninguna cuenta es válida. **Regalos** sigue al final de la invitación, después de "Confirma tu asistencia", con el mensaje de agradecimiento y el aviso de lluvia de sobres.

## Cómo ponerlos en Hostinger

1. En el panel de Hostinger, entra al sitio de la invitación y abre **Ajustes de compilación → Variables de entorno** (o la sección equivalente de variables de entorno del despliegue).
2. Agrega las variables de cada cuenta. La segunda es opcional. Para cada una necesitas el **banco**, el **titular** tal como lo registra el banco y **al menos uno** de los tres números:

   | Dato | Primera cuenta | Segunda cuenta (opcional) |
   | --- | --- | --- |
   | Banco | `VITE_APOYO_BANCO` | `VITE_APOYO_2_BANCO` |
   | Titular | `VITE_APOYO_TITULAR` | `VITE_APOYO_2_TITULAR` |
   | CLABE interbancaria (18 dígitos) | `VITE_APOYO_CLABE` | `VITE_APOYO_2_CLABE` |
   | Número de cuenta (8 a 20 dígitos) | `VITE_APOYO_CUENTA` | `VITE_APOYO_2_CUENTA` |
   | Número de tarjeta (16 dígitos) | `VITE_APOYO_TARJETA` | `VITE_APOYO_2_TARJETA` |

   Usa las variables de cada columna por separado. **No juntes dos números en una misma variable**: los espacios y guiones se eliminan y los dígitos se leen como un solo número. Por ejemplo, dos CLABE juntas forman un número de longitud inválida y esa fila no aparece.

3. Guarda y **vuelve a desplegar** para que se recompile el sitio: las variables solo se leen al momento de compilar, así que un cambio tarda en verse hasta el siguiente despliegue.

> **Importante:** cualquiera que tenga el link de la invitación podrá ver estos datos. Para quitar solo la segunda cuenta, borra las variables `VITE_APOYO_2_*` y vuelve a desplegar. Para retirar ambas, borra las variables de las dos y vuelve a desplegar.

## Probar en local

Crea un archivo `.env.local` en la raíz del proyecto (ya está ignorado por git) con datos de prueba:

```sh
VITE_APOYO_BANCO=Banco de Ejemplo
VITE_APOYO_TITULAR=Titular de Ejemplo
VITE_APOYO_CLABE=002180000000000000   # dato ficticio, solo para probar

VITE_APOYO_2_BANCO=Otro Banco de Ejemplo
VITE_APOYO_2_TITULAR=Otro Titular de Ejemplo
VITE_APOYO_2_CLABE=638180000000000000   # dato ficticio, solo para probar
```

Luego corre `pnpm dev` (o `pnpm build && pnpm preview`) y busca **Apoyo económico** entre "Código de vestimenta" y "Galería". Pulsa **Datos bancarios** para ver ambas cuentas. Prueba el botón **Copiar** de cada CLABE y comprueba que el aviso aparece junto a la cuenta correspondiente. Vuelve a pulsar **Datos bancarios** para ocultar las cuentas y comprueba que el mensaje sigue a la vista en la tarjeta. Los datos reales van solo en Hostinger.
