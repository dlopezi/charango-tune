# 02: Selector de afinaciones predefinidas

**What to build:** un selector arriba del clavijero, solo en modo Charango, con "Estándar" y "Un tono abajo" (Fa4 Sib4 Re5 Sol4 Re5, con Re4 octavado). Al cambiar, las clavijas muestran las nuevas notas, el tono de referencia y la detección usan esas notas, se borran los checks y se quita la selección manual. La elección se recuerda entre visitas.

**Blocked by:** 01 (Afinación como dato)

**Status:** ready-for-agent

- [ ] El selector aparece en modo Charango y no en Cromático
- [ ] Con "Un tono abajo", las clavijas muestran Fa, Sib, Re, Sol, Re y la octavada Re4
- [ ] Con "Un tono abajo", un Sol4 por micrófono se marca afinado en la 2ª orden
- [ ] El tono de referencia suena en la nota de la afinación elegida
- [ ] Cambiar de afinación borra los checks y la selección manual
- [ ] La afinación elegida se recuerda al recargar; si lo guardado es inválido se usa la estándar
- [ ] Tests unitarios de la afinación un tono abajo y E2E del selector
