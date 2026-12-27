import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.describe('accesibilidad (WCAG 2.1 AA)', () => {
  test('la invitación no tiene infracciones de axe', async ({ page }) => {
    // Con movimiento reducido todo se ve desde el inicio, así axe evalúa el contraste real.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    const resumen = resultado.violations.map((v) => ({
      regla: v.id,
      impacto: v.impact,
      nodos: v.nodes.map((n) => n.target.join(' ')).slice(0, 5),
    }))
    expect(resumen).toEqual([])
  })

  test('con los datos bancarios desplegados y otro color elegido tampoco hay infracciones', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    await page.getByRole('group', { name: 'Colores que sí para ella' }).getByRole('radio', { name: 'Negro' }).click()
    await page.getByRole('button', { name: 'Datos bancarios' }).click()
    await expect(page.getByRole('button', { name: 'Copiar CLABE' })).toHaveCount(2)
    const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    const resumen = resultado.violations.map((v) => ({
      regla: v.id,
      impacto: v.impact,
      nodos: v.nodes.map((n) => n.target.join(' ')).slice(0, 5),
    }))
    expect(resumen).toEqual([])
  })

  test('el panel no tiene infracciones de axe', async ({ page }) => {
    await page.goto('/panel/')
    const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(resultado.violations.map((v) => v.id)).toEqual([])
  })
})
