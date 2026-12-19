import { expect, test } from '@playwright/test'

/** Prueba de humo: la invitación carga y muestra el título principal. */
test('la invitación muestra el título principal', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Leslie & Octavio' })).toBeVisible()
})
