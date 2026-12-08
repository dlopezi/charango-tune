import { test, expect, fakeMic } from './fixtures.js';

test.use(fakeMic('g4-afinado'));

test.describe('micrófono: Sol afinado', () => {
  test('detecta Sol, dice afinado y marca la 5ª orden', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Activar micrófono' }).click();
    await expect(page.locator('#note')).toContainText('Sol', { timeout: 10_000 });
    await expect(page.getByRole('status')).toHaveText('¡Afinado!');
    await expect(page.locator('[data-peg="5a"]')).toHaveClass(/tuned/);
    await expect(page.locator('[data-peg="5b"]')).toHaveClass(/tuned/);
    await expect(page.locator('[data-peg="4a"]')).not.toHaveClass(/tuned/);
  });

  test('con la clavija de Do elegida indica que está muy bajo', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Activar micrófono' }).click();
    await page.locator('[data-peg="4a"]').click();
    await expect(page.getByRole('status')).toHaveText('Muy bajo: tensá ↑', { timeout: 10_000 });
    await expect(page.locator('#note')).toContainText('Do');
  });

  test('detener apaga el micrófono', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Activar micrófono' }).click();
    await page.getByRole('button', { name: 'Detener' }).click();
    await expect(page.getByRole('status')).toHaveText('Activá el micrófono para empezar');
  });
});
