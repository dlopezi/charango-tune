# Afinador de charango

[![CI / Deploy](https://github.com/dlopezi/charango-tune/actions/workflows/ci.yml/badge.svg)](https://github.com/dlopezi/charango-tune/actions/workflows/ci.yml)

Afinador web para charango. Escucha por el micrófono, reconoce qué cuerda estás tocando y te dice si tenés que tensar o aflojar. Funciona en el navegador, se puede instalar como app y anda sin conexión.

<img src="docs/captura.png" alt="Captura del afinador detectando un La desafinado" width="320">

## Funciones

- **Modo charango** con la afinación estándar G4 C5 E5 A4 E5 (Sol Do Mi La Mi), incluido el Mi4 octavado de la 3ª orden.
- **Clavijero interactivo**: tocás una clavija para elegir esa cuerda y escuchar su nota de referencia.
- **Detección automática** de la cuerda, con marca verde en cada cuerda que ya quedó afinada.
- **Modo cromático** para cualquier nota entre 70 y 1200 Hz.
- **Referencia de La4 ajustable** (415 a 466 Hz), que se recuerda entre visitas.
- **App instalable (PWA)** que funciona sin conexión y mantiene la pantalla encendida mientras afinás.
- Accesible con teclado y lector de pantalla.

## Cómo funciona

La frecuencia se detecta con el algoritmo [YIN](http://audition.ens.fr/adc/pdf/2002_JASA_YIN.pdf) sobre bloques de 4096 muestras del micrófono, con interpolación parabólica para precisión menor a 1 cent. Las lecturas se filtran con una mediana móvil para descartar saltos sueltos, y una cuerda se marca como afinada cuando se mantiene a ±5 cents durante 400 ms.

El tono de referencia se genera por síntesis aditiva, así que suena exactamente en la frecuencia objetivo.

## Estructura

```
app/                 sitio estático (lo que se publica)
  js/notes.js        notas ⇄ frecuencias
  js/pitch.js        detección YIN y suavizado
  js/tuning.js       afinación del charango y lógica de comparación
  js/synth.js        tono de referencia
  js/tuner.js        micrófono y bucle de detección
  js/headstock.js    clavijero en SVG
  js/app.js          interfaz
  sw.js              service worker (offline)
scripts/             build y servidor local
tests/unit/          tests unitarios (node:test)
tests/e2e/           tests de punta a punta (Playwright con micrófono simulado)
```

El sitio no tiene dependencias en producción: es HTML, CSS y JavaScript con módulos nativos.

## Desarrollo

Requiere Node 22 o superior.

```sh
npm install
npm start            # build + servidor en http://localhost:4173
```

El micrófono solo funciona en `https` o en `localhost`.

Cada commit corre automáticamente Prettier y ESLint sobre los archivos cambiados, más lint y tests unitarios (Husky + lint-staged). Los E2E corren en CI.

En Claude Code, `.claude/settings.json` bloquea comandos de git destructivos (push forzado, `reset --hard`, `clean -f`, `branch -D`, `checkout .`).

## Tests

```sh
npm run test:unit       # unitarios
npm run test:coverage   # unitarios con cobertura
npx playwright install chromium
npm run test:e2e        # punta a punta
npm run lint && npm run format:check
```

Los tests E2E generan tonos en WAV y se los pasan a Chrome como micrófono falso, así se prueba la app completa: que detecte un Sol afinado, un La bajo, una nota cromática y que marque las cuerdas correctas.

## Deploy

Por ahora la app se usa en local y **no se publica**. Cada push a `main` y cada pull request corren lint, tests unitarios y E2E en GitHub Actions.

El job de publicación en GitHub Pages ya está armado pero apagado. Para activarlo:

1. **Settings → Pages → Source: GitHub Actions** (en un repo privado requiere GitHub Pro).
2. **Settings → Secrets and variables → Actions → Variables**: crear `DEPLOY_PAGES` con valor `true`.

Desde ahí, cada push a `main` que pase los tests se publica solo.
