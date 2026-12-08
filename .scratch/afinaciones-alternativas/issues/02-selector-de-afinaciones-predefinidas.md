# 02: Selector de afinaciones predefinidas

**What to build:** un selector arriba del clavijero, solo en modo Charango, con "Estándar" y "Un tono abajo" (Fa4 Sib4 Re5 Sol4 Re5, con Re4 octavado). Al cambiar, las clavijas muestran las nuevas notas, el tono de referencia y la detección usan esas notas, se borran los checks y se quita la selección manual. La elección se recuerda entre visitas.

**Blocked by:** 01 (Afinación como dato)

**Status:** ready-for-agent

- [x] El selector aparece en modo Charango y no en Cromático
- [x] Con "Un tono abajo", las clavijas muestran Fa, Sib, Re, Sol, Re y la octavada Re4
- [x] Con "Un tono abajo", un Sol4 por micrófono se marca afinado en la 2ª orden
- [x] El tono de referencia suena en la nota de la afinación elegida
- [x] Cambiar de afinación borra los checks y la selección manual
- [x] La afinación elegida se recuerda al recargar; si lo guardado es inválido se usa la estándar
- [x] Tests unitarios de la afinación un tono abajo y E2E del selector

## Comments

Hecho. Las notas alteradas se muestran con sostenidos (La# en vez de Sib), igual que el resto de la app; mostrar bemoles según la afinación queda como mejora posible. 45 unitarios y 16 E2E en verde.
