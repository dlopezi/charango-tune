import { test, expect, fakeMic } from './fixtures.js';

test.use(fakeMic('a4-bajo'));

test.describe('micrófono: La desafinado', () => {
  test('detecta La bajo y pide tensar', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Activar micrófono' }).click();
    await expect(page.locator('#note')).toContainText('La', { timeout: 10_000 });
    await expect(page.getByRole('status')).toHaveText('Tensá la cuerda ↑');
    await expect(page.locator('#freq')).toContainText('-40 cents');
    await expect(page.locator('[data-peg="2a"]')).not.toHaveClass(/tuned/);
  });
});
