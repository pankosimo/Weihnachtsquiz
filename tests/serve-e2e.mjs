import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import { galleryCode, testPort, uploadCode } from './photo-test-settings.mjs'

const directory = mkdtempSync(join(tmpdir(), 'giftquest-e2e-'))
Object.assign(process.env, {
  GIFTQUEST_PHOTO_DIR: directory,
  GIFTQUEST_UPLOAD_CODE: uploadCode,
  GIFTQUEST_GALLERY_CODE: galleryCode,
})
const server = await createServer({ server: { host: '127.0.0.1', port: testPort, strictPort: true } })
await server.listen()
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await server.close()
    rmSync(directory, { recursive: true, force: true })
  })
}
