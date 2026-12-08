# 01: Afinación como dato

**What to build:** reorganizar el afinador para que la afinación estándar se defina como las notas de las 5 órdenes y las 10 clavijas se deriven de ella (la 3ª orden con su octavada). La evaluación de frecuencias recibe la afinación. Para el usuario no cambia nada: es la base para las siguientes tareas.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] La estándar se define por sus 5 órdenes y produce las mismas 10 clavijas que hoy
- [x] La evaluación en modo automático y manual recibe la afinación como dato
- [x] Tests unitarios para la derivación de clavijas, incluida la octavada
- [x] Todos los tests existentes (unitarios y E2E) siguen pasando sin cambios de comportamiento

## Comments

Hecho: la estándar se define por sus 5 órdenes, `pegsFor` deriva las clavijas y `evaluate` recibe la afinación. 42 tests unitarios y 12 E2E en verde.
