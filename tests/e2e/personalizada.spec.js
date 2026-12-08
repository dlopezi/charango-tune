import { test, expect, fakeMic } from './fixtures.js';

test.use(fakeMic('g4-afinado'));

test.describe('afinación personalizada', () => {
  test('arranca copiando la afinación elegida y muestra el editor', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#custom-editor')).toBeHidden();
    await page.getByLabel('Afinación').selectOption('un-tono-abajo');
    await page.getByLabel('Afinación').selectOption('personalizada');
    await expect(page.locator('#custom-editor')).toBeVisible();
    await expect(page.locator('[data-course="5"] .course-note')).toHaveText('Fa F4');
    await expect(page.locator('[data-peg="5a"] .name')).toHaveText('Fa');
  });

  test('sube una orden, la octavada la sigue y se recuerda', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Afinación').selectOption('personalizada');
    await page.getByRole('button', { name: 'Subir 3ª orden' }).click();
    await expect(page.locator('[data-course="3"] .course-note')).toHaveText('Fa F5');
    await expect(page.locator('[data-peg="3b"] .oct')).toHaveText('F4');
    await page.reload();
    await expect(page.getByLabel('Afinación')).toHaveValue('personalizada');
    await expect(page.locator('[data-peg="3a"] .oct')).toHaveText('F5');
  });

  test('los botones se deshabilitan al llegar a ±5 semitonos', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Afinación').selectOption('personalizada');
    const down = page.getByRole('button', { name: 'Bajar 1ª orden' });
    for (let i = 0; i < 5; i++) await down.click();
    await expect(down).toBeDisabled();
    await expect(page.locator('[data-course="1"] .course-note')).toHaveText('Si B4');
  });

  test('la detección usa la personalizada', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Afinación').selectOption('personalizada');
    // 1ª orden de Mi5 a Sol4 no es posible (más de 5), así que se lleva la 2ª de La4 a Sol4.
    await page.getByRole('button', { name: 'Bajar 2ª orden' }).click();
    await page.getByRole('button', { name: 'Bajar 2ª orden' }).click();
    await page.getByRole('button', { name: 'Activar micrófono' }).click();
    await expect(page.locator('#status')).toHaveText('¡Afinado!', { timeout: 10_000 });
    await expect(page.locator('[data-peg="2a"]')).toHaveClass(/tuned/);
  });
});
