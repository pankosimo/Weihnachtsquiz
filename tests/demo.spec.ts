import { expect, test } from '@playwright/test'

test('spielt die verzweigte Mission und stellt den Fortschritt nach Neuladen wieder her', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Die Winterwerkstatt' })).toBeVisible()
  await page.getByRole('button', { name: 'Mission starten' }).click()
  await expect(page.getByText('0 von 5 Leveln abgeschlossen')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Die Sternwarte öffnen' })).toHaveCount(0)
  await expect(page.getByText('WINTER-DEMO')).toHaveCount(0)
  await page.getByRole('button', { name: 'Am Werkstatttor öffnen' }).click()
  await page.getByText('Hinweise', { exact: true }).click()
  await expect(page.getByText(/Eine einzelne Schneeflocke/)).toBeVisible()

  async function answer(option: string) {
    await page.getByRole('radio', { name: option, exact: true }).check()
    await page.getByRole('button', { name: 'Antwort prüfen' }).click()
  }
  async function backToOverview() {
    await page.getByRole('button', { name: 'Zur Übersicht' }).click()
  }

  await answer('Vier')
  await expect(page.getByRole('status')).toContainText('Versuch es noch einmal')
  await answer('Sechs')
  await expect(page.getByText('Frage 2 von 2')).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: 'Mission fortsetzen' }).click()
  await page.getByRole('button', { name: 'Am Werkstatttor fortsetzen' }).click()
  await expect(page.getByText('Frage 2 von 2')).toBeVisible()
  await answer('Eis')
  await expect(page.getByRole('heading', { name: 'Level abgeschlossen' })).toBeVisible()
  await backToOverview()
  await expect(page.getByRole('button', { name: 'Die Sternwarte öffnen' })).toBeVisible()
  await page.getByRole('button', { name: 'Das Papierlager öffnen' }).click()
  await answer('Ein Dreieck')
  await backToOverview()
  await expect(page.getByRole('button', { name: 'Das versiegelte Geschenk öffnen' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Die Sternwarte öffnen' }).click()
  await answer('Die Sonne')
  await backToOverview()
  await page.getByRole('button', { name: 'Das versiegelte Geschenk öffnen' }).click()
  await answer('Januar')
  await backToOverview()
  await expect(page.getByText('4 von 5 Leveln abgeschlossen')).toBeVisible()
  await expect(page.getByText('WINTER-DEMO')).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: 'Mission ansehen' }).click()
  await expect(page.getByText('WINTER-DEMO')).toBeVisible()
})
