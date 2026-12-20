import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync, realpathSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, extname, isAbsolute, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const mediaTypes = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }
const prefix = '/api/mission'
const cookieName = 'giftquest-player'
const age = 8 * 60 * 60
const mediaName = /^[a-z0-9][a-z0-9_-]*\.(?:jpe?g|png|webp)$/

function outsideProject(path) {
  const child = relative(realpathSync(root), path)
  return isAbsolute(child) || /^\.\.(?:[\\/]|$)/.test(child)
}

export function createPlayerMission(file, playerCode, { body, json, sameSecret, RequestError }) {
  if (!file) return undefined
  if (!playerCode || !isAbsolute(file)) throw new Error('Die private Mission braucht einen absoluten Pfad und einen Upload-Code.')
  const filename = realpathSync(file)
  if (!outsideProject(filename)) throw new Error('Die private Mission muss außerhalb des Projekts liegen.')
  const data = JSON.parse(readFileSync(filename, 'utf8').replace(/^\uFEFF/, ''))
  const allowedMedia = new Set()
  function addImage({ src }) {
    if (src === undefined) return
    const name = src.startsWith(`${prefix}/media/`) ? src.slice(`${prefix}/media/`.length) : ''
    if (!mediaName.test(name)) throw new Error('Private Missionsbilder brauchen lokale URLs unter /api/mission/media/.')
    allowedMedia.add(name)
  }
  for (const { moduleId, config } of data.levels) {
    if (moduleId === 'memory') config.cards.forEach(addImage)
    if (moduleId === 'freitext-quiz') config.questions.flatMap(({ slides }) => slides ?? []).forEach(addImage)
  }
  const signature = (value) => createHmac('sha256', playerCode).update(`mission:${data.id}:${value}`).digest()

  function authorized(request) {
    const token = request.headers.cookie?.split(';').map((part) => part.trim())
      .find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1)
    const match = /^(\d+\.[\w-]{22})\.([\w-]{43})$/.exec(token ?? '')
    if (!match || Number(match[1].split('.')[0]) <= Date.now() / 1000) return false
    const provided = Buffer.from(match[2], 'base64url')
    return provided.length === 32 && timingSafeEqual(provided, signature(match[1]))
  }

  async function handle(request, response, path) {
    if (request.method === 'POST' && path === `${prefix}/session`) {
      if (request.headers['content-type'] !== 'application/json') throw new RequestError(415, 'Ungültige Anmeldung.')
      const payload = await body(request, 1024)
      let code
      try { code = JSON.parse(payload.toString())?.code } catch { /* Invalid login body */ }
      if (typeof code !== 'string' || !sameSecret(code, playerCode)) throw new RequestError(401, 'Der Missionscode ist ungültig.')
      const value = `${Math.floor(Date.now() / 1000) + age}.${randomBytes(16).toString('base64url')}`
      response.setHeader('Set-Cookie',
        `${cookieName}=${value}.${signature(value).toString('base64url')}; Path=/api; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`)
      return json(response, 200, { signedIn: true })
    }
    if (!authorized(request)) throw new RequestError(401, 'Melde dich für die private Mission an.')
    if (request.method === 'GET' && path === prefix) return json(response, 200, data)
    const name = path.slice(`${prefix}/media/`.length)
    if (request.method === 'GET' && path.startsWith(`${prefix}/media/`) && allowedMedia.has(name)) {
      try {
        const folder = realpathSync(join(dirname(filename), 'fotos'))
        const imagePath = realpathSync(join(folder, name))
        if (dirname(imagePath) !== folder || !outsideProject(imagePath)) throw new Error()
        const image = await readFile(imagePath)
        response.writeHead(200, {
          'Content-Type': mediaTypes[extname(name)],
          'Content-Security-Policy': "default-src 'none'; sandbox",
          'Cross-Origin-Resource-Policy': 'same-origin',
          'Content-Length': image.length,
        })
        return response.end(image)
      } catch {
        throw new RequestError(404, 'Das Foto ist noch nicht verfügbar.')
      }
    }
    throw new RequestError(404, 'Die angeforderte Seite ist nicht verfügbar.')
  }

  return { data, authorized, handle }
}
