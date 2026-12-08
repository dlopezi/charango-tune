# 01: Afinación como dato

**What to build:** reorganizar el afinador para que la afinación estándar se defina como las notas de las 5 órdenes y las 10 clavijas se deriven de ella (la 3ª orden con su octavada). La evaluación de frecuencias recibe la afinación. Para el usuario no cambia nada: es la base para las siguientes tareas.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] La estándar se define por sus 5 órdenes y produce las mismas 10 clavijas que hoy
- [ ] La evaluación en modo automático y manual recibe la afinación como dato
- [ ] Tests unitarios para la derivación de clavijas, incluida la octavada
- [ ] Todos los tests existentes (unitarios y E2E) siguen pasando sin cambios de comportamiento
