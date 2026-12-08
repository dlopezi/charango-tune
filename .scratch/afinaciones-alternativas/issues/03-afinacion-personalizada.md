# 03: Afinación personalizada

**What to build:** la opción "Personalizada" del selector. Arranca copiando la afinación elegida y muestra un editor con las 5 órdenes, cada una con botones − / + que la mueven de a medio tono, hasta 5 semitonos arriba o abajo de la estándar. Los botones se deshabilitan en el límite. La personalizada se recuerda entre visitas y se aplica igual que las predefinidas.

**Blocked by:** 02 (Selector de afinaciones predefinidas)

**Status:** ready-for-agent

- [x] Al elegir "Personalizada" por primera vez copia la afinación que estaba elegida
- [x] Cada orden sube o baja de a medio tono con − / +, y la octavada sigue a su par
- [x] Los botones se deshabilitan al llegar a ±5 semitonos de la estándar
- [x] Las clavijas, el tono de referencia y la detección usan la personalizada
- [x] La personalizada se recuerda al recargar
- [x] El editor es accesible con teclado y anuncia la nota resultante
- [x] Tests unitarios de los límites y E2E del editor

## Comments

Hecho. Mover una orden cuenta como cambio de afinación: borra los checks y vuelve a modo automático. 49 unitarios y 20 E2E en verde.
