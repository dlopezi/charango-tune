import { test, expect, fakeMic } from './fixtures.js';

test.use(fakeMic('la-sostenido'));

test.describe('micrófono: modo cromático', () => {
  test('reconoce La# fuera de la afinación del charango', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'Cromático' }).click();
    await page.getByRole('button', { name: 'Activar micrófono' }).click();
    await expect(page.locator('#note')).toContainText('La#', { timeout: 10_000 });
    await expect(page.locator('#note')).toContainText('A#4');
    await expect(page.getByRole('status')).toHaveText('¡Afinado!');
  });
});
