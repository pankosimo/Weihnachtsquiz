import { expect, test } from '@playwright/test'

test('spielt das Quiz und Memory und stellt den Fortschritt wieder her', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Die Winterwerkstatt' })).toBeVisible()
  await page.getByRole('button', { name: 'Mission starten' }).click()
  await expect(page.getByText('0 von 4 Leveln abgeschlossen')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Memory öffnen' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Quiz öffnen' }).click()

  async function answer(text: string) {
    await page.getByRole('textbox', { name: 'Deine Antwort' }).fill(text)
    await page.getByRole('button', { name: 'Antwort prüfen' }).click()
  }

  await answer('Regen')
  await expect(page.getByText('Das war noch nicht richtig.', { exact: false })).toBeVisible()
  await answer('Schnee')
  await expect(page.getByText('Frage 2 von 4')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Mission fortsetzen' }).click()
  await page.getByRole('button', { name: 'Quiz fortsetzen' }).click()
  await expect(page.getByText('Frage 2 von 4')).toBeVisible()
  for (const text of ['Eis', 'Dezember', 'Sonne']) await answer(text)
  await expect(page.getByRole('heading', { name: 'Level abgeschlossen' })).toBeVisible()
  await page.getByRole('button', { name: 'Zur Übersicht' }).click()
  await page.getByRole('button', { name: 'Memory öffnen' }).click()
  const board = page.getByRole('group', { name: 'Memory-Spielfeld' })
  await expect(board.getByRole('button')).toHaveCount(20)

  const deck: number[] = await page.evaluate(() => JSON.parse(
    localStorage.getItem('giftquest:progress:winter-werkstatt') ?? '{}',
  ).attempts.memory.state.deck)
  expect(new Set(deck).size).toBe(20)
  const flip = (value: number) => board.getByRole('button', { name: `Karte ${deck.indexOf(value) + 1}`, exact: true }).click()
  await flip(0)
  await flip(1)
  await expect(board.locator('[aria-pressed=true]')).toHaveCount(2)
  await expect(board.locator('[aria-pressed=true]')).toHaveCount(0)
  for (let pair = 0; pair < 10; pair += 1) {
    await flip(pair)
    await flip(pair + 10)
  }
  await expect(page.getByRole('heading', { name: 'Level abgeschlossen' })).toBeVisible()
  await page.getByRole('button', { name: 'Zur Übersicht' }).click()
  await expect(page.getByRole('button', { name: 'Ein Gruppenfoto öffnen' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Weihnachtsbäume öffnen' })).toBeVisible()
  await expect(page.getByText('WINTER-DEMO')).toHaveCount(0)
})
