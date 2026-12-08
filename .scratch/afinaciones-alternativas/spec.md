# Spec: Afinaciones alternativas

**Status:** ready-for-agent

## Problem Statement

Hoy el afinador solo conoce la afinación estándar del charango (Sol Do Mi La Mi). Quien toca con el charango un tono abajo, o con una afinación propia, no puede usar el modo Charango: las clavijas, el tono de referencia y la detección automática apuntan siempre a las notas estándar, y tiene que caer en el modo Cromático y hacer la cuenta de cabeza.

## Solution

Un selector de afinación arriba del clavijero, visible solo en modo Charango, con dos afinaciones predefinidas (estándar y un tono abajo) y una afinación personalizada que se arma ajustando cada orden de a medio tono. Al elegir una afinación, las clavijas muestran sus notas, el tono de referencia suena en esas notas y la detección automática compara solo contra ellas. La app recuerda la afinación elegida y la personalizada entre visitas.

## User Stories

1. Como charanguista, quiero elegir la afinación desde un selector arriba del clavijero, para afinar sin salir del modo Charango.
2. Como charanguista, quiero que la afinación estándar (Sol4 Do5 Mi5 La4 Mi5, con Mi4 octavado en la 3ª orden) siga siendo la opción por defecto, para que nada cambie si no toco el selector.
3. Como charanguista que canta más grave, quiero una afinación un tono abajo (Fa4 Sib4 Re5 Sol4 Re5, con Re4 octavado), para afinar mi charango así sin cuentas.
4. Como charanguista, quiero que las clavijas muestren las notas de la afinación elegida, para saber qué nota corresponde a cada cuerda.
5. Como charanguista, quiero que al tocar una clavija suene la nota de referencia de la afinación elegida, para afinar de oído.
6. Como charanguista, quiero que el modo automático detecte solo contra las notas de la afinación elegida, para que no me sugiera una cuerda equivocada.
7. Como charanguista, quiero que al elegir una cuerda manualmente el afinador compare contra su nota en la afinación elegida.
8. Como charanguista, quiero que al cambiar de afinación se borren los checks de cuerdas afinadas, porque ya no valen para la nueva afinación.
9. Como charanguista, quiero que la cuerda octavada de la 3ª orden siga a su par una octava abajo en cualquier afinación.
10. Como charanguista, quiero que la app recuerde la última afinación elegida, para no elegirla cada vez.
11. Como charanguista con una afinación propia, quiero una opción "Personalizada", para afinar con notas que no están en la lista.
12. Como charanguista, quiero que la personalizada arranque copiando la afinación que tenía elegida, para ajustar solo lo que cambia.
13. Como charanguista, quiero subir o bajar cada orden de a medio tono con botones − y +, para armar la afinación rápido desde el celular.
14. Como charanguista, quiero que cada orden se limite a 5 semitonos arriba o abajo de la estándar, para no tensar cuerdas de más.
15. Como charanguista, quiero que los botones − y + se deshabiliten al llegar al límite, para entender por qué no puedo seguir.
16. Como charanguista, quiero que la personalizada se guarde entre visitas, para no rearmarla.
17. Como usuario de teclado o lector de pantalla, quiero que el selector y los botones − / + sean accesibles y anuncien la nota resultante.
18. Como usuario del modo Cromático, quiero que el selector no aparezca, porque ahí no aplica.

## Implementation Decisions

- **Afinación como dato.** Una afinación se define por la nota de cada una de las 5 órdenes (de la 5ª a la 1ª). Las 10 clavijas se derivan de ella: dos cuerdas por orden con la misma nota, salvo la 3ª, cuya segunda cuerda va una octava abajo. Se reemplaza la lista fija de clavijas por esta derivación.
- **Módulo de afinación.** Expone las afinaciones predefinidas (estándar y un tono abajo), la derivación de clavijas a partir de una afinación, la creación de una personalizada a partir de otra, el ajuste de una orden de a medio tono respetando el límite de ±5 semitonos respecto de la estándar, y la evaluación de una frecuencia contra una afinación (la evaluación actual pasa a recibir la afinación).
- **Preferencias.** Se guardan la afinación elegida y la personalizada con el mismo mecanismo de preferencias que el modo y la referencia de La. Si lo guardado es inválido o falta, se usa la estándar.
- **Interfaz.** Selector arriba del clavijero, solo en modo Charango, con "Estándar", "Un tono abajo" y "Personalizada". Al elegir "Personalizada" aparece un editor con las 5 órdenes, cada una con − / + y su nota. El clavijero se vuelve a dibujar con las notas de la afinación activa.
- **Cambio de afinación.** Borra los checks de cuerdas afinadas, quita la selección manual y reinicia la confirmación de afinado.
- **Temples regionales.** No se cargan hasta confirmar sus notas en fuentes confiables (ver Out of Scope).

## Testing Decisions

- Un buen test prueba comportamiento observable (qué nota se espera, qué ve el usuario), no detalles internos.
- **Unitarios** sobre el módulo de afinación: derivación de clavijas (incluida la octavada), predefinidas correctas, límites de ±5 semitonos, evaluación contra una afinación no estándar en modo automático y manual. Prior art: los tests unitarios de afinación existentes.
- **E2E** con micrófono simulado: con "Un tono abajo" un Sol4 se marca afinado en la 2ª orden; el selector se recuerda al recargar; la personalizada ajusta una orden, se recuerda, y respeta los límites; el selector no aparece en modo Cromático. Prior art: los tests E2E de micrófono y de interfaz existentes.

## Out of Scope

- Temples regionales (por ejemplo los usados en distintas zonas andinas) hasta investigarlos con `/research`.
- Varias afinaciones personalizadas con nombre.
- Instrumentos de la familia del charango (ronroco, walaycho, chillador).
- Compartir afinaciones entre dispositivos.

## Further Notes

Surgió de una sesión de `/grill-me` con Daniel el 2026-12-08. Todas las decisiones de la sesión están reflejadas arriba.
