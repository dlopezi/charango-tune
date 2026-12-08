import { test as base, expect } from '@playwright/test';
import { wavPath } from './audio.js';

/** Opciones de Chrome para usar un WAV como micrófono. */
export function fakeMic(tone) {
  return {
    launchOptions: {
      // Permite usar un Chrome local en lugar del descargado por Playwright.
      executablePath: process.env.PW_CHROMIUM_PATH || undefined,
      args: [
        '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream',
        ...(tone ? [`--use-file-for-fake-audio-capture=${wavPath(tone)}`] : []),
        '--autoplay-policy=no-user-gesture-required',
      ],
    },
    permissions: ['microphone'],
  };
}

/** Falla el test si la página tira errores de JavaScript. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await use(page);
    expect(errors, 'errores en la consola').toEqual([]);
  },
});

export { expect };
