import { test, expect, fakeMic } from './fixtures.js';

test.use(fakeMic(null));

test.describe('interfaz', () => {
  test('carga el clavijero con las 10 cuerdas', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Afinador de charango');
    await expect(page.locator('.peg')).toHaveCount(10);
    await expect(page.getByRole('status')).toHaveText('Activá el micrófono para empezar');
    await expect(page.getByLabel('Automático')).toBeChecked();
  });

  test('elegir una clavija la selecciona y apaga el modo automático', async ({ page }) => {
    await page.goto('/');
    const peg = page.locator('[data-peg="4a"]');
    await peg.click();
    await expect(peg).toHaveClass(/selected/);
    await expect(peg).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByLabel('Automático')).not.toBeChecked();
    await page.getByText('Automático').click();
    await expect(peg).not.toHaveClass(/selected/);
  });

  test('las clavijas se pueden usar con el teclado', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-peg="2a"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-peg="2a"]')).toHaveClass(/selected/);
  });

  test('el modo cromático oculta el clavijero y se recuerda', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'Cromático' }).click();
    await expect(page.locator('#head')).toBeHidden();
    await page.reload();
    await expect(page.getByRole('tab', { name: 'Cromático' })).toHaveAttribute('aria-selected', 'true');
  });

  test('la referencia de La4 se ajusta dentro de su rango', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Subir referencia').click();
    await page.getByLabel('Subir referencia').click();
    await expect(page.locator('#a4')).toHaveText('442 Hz');
    await page.reload();
    await expect(page.locator('#a4')).toHaveText('442 Hz');
  });

  test('es instalable: manifest e íconos disponibles', async ({ page, request }) => {
    await page.goto('/');
    const manifest = await (await request.get('/manifest.webmanifest')).json();
    expect(manifest.display).toBe('standalone');
    for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBeTruthy();
  });

  test('registra el service worker para uso sin conexión', async ({ page }) => {
    await page.goto('/');
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    expect(scope).toContain('localhost:4173');
  });
});
