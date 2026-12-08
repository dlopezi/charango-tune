import { test, expect, fakeMic } from './fixtures.js';

test.use(fakeMic('g4-afinado'));

test.describe('afinaciones predefinidas', () => {
  test('el selector arranca en estándar y no aparece en modo cromático', async ({ page }) => {
    await page.goto('/');
    const selector = page.getByLabel('Afinación');
    await expect(selector).toHaveValue('estandar');
    await page.getByRole('tab', { name: 'Cromático' }).click();
    await expect(selector).toBeHidden();
  });

  test('un tono abajo cambia las notas de las clavijas y se recuerda', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Afinación').selectOption('un-tono-abajo');
    await expect(page.locator('[data-peg="5a"] .name')).toHaveText('Fa');
    await expect(page.locator('[data-peg="4a"] .name')).toHaveText('La#');
    await expect(page.locator('[data-peg="3b"] .oct')).toHaveText('D4');
    await page.reload();
    await expect(page.getByLabel('Afinación')).toHaveValue('un-tono-abajo');
    await expect(page.locator('[data-peg="5a"] .name')).toHaveText('Fa');
  });

  test('con un tono abajo, un Sol4 afina la 2ª orden', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Afinación').selectOption('un-tono-abajo');
    await page.getByRole('button', { name: 'Activar micrófono' }).click();
    await expect(page.locator('#status')).toHaveText('¡Afinado!', { timeout: 10_000 });
    await expect(page.locator('[data-peg="2a"]')).toHaveClass(/tuned/);
    await expect(page.locator('[data-peg="5a"]')).not.toHaveClass(/tuned/);
  });

  test('cambiar de afinación borra los checks y la selección manual', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Activar micrófono' }).click();
    await expect(page.locator('[data-peg="5a"]')).toHaveClass(/tuned/, { timeout: 10_000 });
    await page.getByRole('button', { name: 'Detener' }).click();
    await page.locator('[data-peg="4a"]').click();
    await page.getByLabel('Afinación').selectOption('un-tono-abajo');
    await expect(page.locator('.peg.tuned')).toHaveCount(0);
    await expect(page.locator('.peg.selected')).toHaveCount(0);
    await expect(page.getByLabel('Automático')).toBeChecked();
  });
});
