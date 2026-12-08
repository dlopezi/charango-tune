# Afinador de charango

Afinador web para charango, sin dependencias. Usa el micrófono del dispositivo y detecta la nota con el algoritmo YIN.

- **Modo charango:** afinación estándar G4 C5 E5 A4 E5 (Sol Do Mi La Mi). La 3ª orden reconoce también el Mi4 octavado. Podés elegir una cuerda o dejar que la detecte sola.
- **Modo cromático:** detecta cualquier nota entre ~70 Hz y 1200 Hz.

## Usar localmente

El micrófono solo funciona en `https` o `localhost`:

```
python3 -m http.server 8000
```

y abrí http://localhost:8000.

## Publicar

Settings → Pages → Deploy from branch → `main` / root.
