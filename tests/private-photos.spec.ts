import { expect, test } from '@playwright/test'
import sharp from 'sharp'
import { galleryCode, uploadCode } from './photo-test-settings.mjs'

const uploadPath = '/api/photos/winter-werkstatt/weihnachtsbaeume/2'
const listPath = '/api/gallery/photos'

test('speichert Fotos nach Wiederholung und schützt sie in der mobilen Galerie', async ({ page, browser, baseURL }, info) => {
  test.skip(info.project.name !== 'mobile', 'Ein gemeinsamer Fotospeicher pro Testlauf')
  const first = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#ffddaa' } })
    .png().withMetadata().toBuffer()
  const second = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#88ccaa' } })
    .png().toBuffer()
  const files = [
    { name: 'demo-eins.png', mimeType: 'image/png', buffer: first },
    { name: 'demo-zwei.png', mimeType: 'image/png', buffer: second },
  ]
  const headers = { Authorization: `Bearer ${uploadCode}` }
  const post = (values: typeof files) => page.request.post(uploadPath, {
    headers,
    multipart: values.reduce((form, file) => {
      form.append('photo', new File([new Uint8Array(file.buffer)], file.name, { type: file.mimeType }))
      return form
    }, new FormData()),
  })

  await expect(await page.request.get(listPath)).not.toBeOK()
  await expect(await page.request.post(uploadPath)).not.toBeOK()
  expect((await post([files[0]!, { ...files[1]!, buffer: Buffer.from('ungültig') }])).status()).toBe(422)

  const owner = await browser.newContext({ baseURL, viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true })
  try {
    const gallery = await owner.newPage()
    await gallery.goto('/galerie')
    await gallery.getByLabel('Galerie-Code').fill(uploadCode)
    await gallery.getByRole('button', { name: 'Anmelden', exact: true }).click()
    await expect(gallery.getByRole('alert')).toHaveText('Der Galerie-Code ist ungültig.')
    await gallery.getByLabel('Galerie-Code').fill(galleryCode)
    await gallery.getByRole('button', { name: 'Anmelden', exact: true }).click()
    await expect(gallery.getByText('Es wurden noch keine Fotos eingereicht.')).toBeVisible()

    await page.addInitScript(() => {
      const key = 'giftquest:progress:winter-werkstatt'
      if (localStorage.getItem(key)) return
      const deck = Array.from({ length: 20 }, (_, index) => index)
      localStorage.setItem(key, JSON.stringify({
        format: 1, missionId: 'winter-werkstatt', revision: 2,
        attempts: {
          quiz: { status: 'complete', stateVersion: 1, state: { cursor: 4 } },
          memory: { status: 'complete', stateVersion: 1, state: { deck, open: [], found: deck } },
        },
      }))
    })
    await page.goto('/')
    await page.getByRole('button', { name: 'Mission fortsetzen' }).click()
    await page.getByRole('button', { name: 'Weihnachtsbäume öffnen' }).click()
    await page.getByLabel('Fotos auswählen').setInputFiles(files)
    await expect(page.getByText('2 Fotos bereit (mindestens 1)')).toBeVisible()
    await page.getByLabel('Upload-Code').fill(uploadCode)
    await page.route(uploadPath, (route) => route.abort(), { times: 1 })
    await page.getByRole('button', { name: 'Fotos hochladen und bestätigen' }).click()
    await expect(page.getByRole('alert')).toContainText('nicht erreichbar')
    await expect(page.getByRole('heading', { name: 'Level abgeschlossen' })).toHaveCount(0)
    await expect(page.getByRole('list', { name: 'Ausgewählte Fotos' }).getByRole('img')).toHaveCount(2)
    await page.getByRole('button', { name: 'Upload erneut versuchen' }).click()
    await expect(page.getByRole('heading', { name: 'Level abgeschlossen' })).toBeVisible()
    await expect(await post(files)).toBeOK()

    await gallery.reload()
    const submission = gallery.getByRole('article')
    await expect(submission).toHaveCount(1)
    await expect(submission.getByRole('heading', { name: 'Weihnachtsbäume' })).toBeVisible()
    await expect(submission.getByText(/Die Winterwerkstatt/)).toBeVisible()
    await expect(submission.getByRole('img')).toHaveCount(2)
    const path = await submission.getByRole('img').first().getAttribute('src')
    if (!path) throw new Error('Das Galeriefoto benötigt eine URL.')
    const protectedPhoto = await owner.request.get(path)
    await expect(protectedPhoto).toBeOK()
    expect(protectedPhoto.headers()['cache-control']).toBe('no-store')
    const image = await sharp(await protectedPhoto.body()).metadata()
    expect(image.format).toBe('jpeg')
    expect(image.exif).toBeUndefined()
    expect((await page.request.get(path)).status()).toBe(401)
    expect(await gallery.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(393)

    await gallery.getByRole('button', { name: 'Abmelden' }).click()
    await expect(gallery.getByLabel('Galerie-Code')).toBeVisible()
    expect((await owner.request.get(path)).status()).toBe(401)

    await page.reload()
    await page.getByRole('button', { name: 'Mission fortsetzen' }).click()
    await expect(page.getByText('3 von 4 Leveln abgeschlossen')).toBeVisible()
    await page.getByRole('button', { name: 'Ein Gruppenfoto öffnen' }).click()
    await page.getByLabel('Fotos auswählen').setInputFiles(files[0]!)
    await expect(page.getByText('1 von 1 Fotos bereit')).toBeVisible()
    await page.getByLabel('Upload-Code').fill(uploadCode)
    await page.getByRole('button', { name: 'Fotos hochladen und bestätigen' }).click()
    await expect(page.getByRole('heading', { name: 'Level abgeschlossen' })).toBeVisible()
    await page.getByRole('button', { name: 'Zur Übersicht' }).click()
    await expect(page.getByText('WINTER-DEMO')).toBeVisible()
  } finally {
    await owner.close()
  }
})
