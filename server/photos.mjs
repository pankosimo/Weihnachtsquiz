import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { closeSync, mkdirSync, openSync, realpathSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import sharp from 'sharp'
import demoMission from '../src/missions/winter-werkstatt.json' with { type: 'json' }
import { createPlayerMission } from './player-mission.mjs'

const project = fileURLToPath(new URL('../', import.meta.url))
const maxPhoto = 20 * 1024 * 1024
const maxAllPhotos = 40 * 1024 * 1024
const multipartLimit = maxAllPhotos + 64 * 1024
const sessionSeconds = 8 * 60 * 60
const cookieName = 'giftquest-gallery'
const routeId = '[a-z][a-z0-9]*(?:-[a-z0-9]+)*'
const uploadRoute = new RegExp(`^/api/photos/(${routeId})/(${routeId})/(\\d+)$`)
const imageRoute = /^\/api\/gallery\/images\/(\d+)$/

class RequestError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function isInProject(path, root = project) {
  const child = relative(root, path)
  return child === '' || (!isAbsolute(child) && child !== '..' && !child.startsWith(`..${sep}`))
}

function openDatabase(directory) {
  const path = resolve(directory)
  if (!isAbsolute(directory) || isInProject(path)) {
    throw new Error('GIFTQUEST_PHOTO_DIR muss ein absoluter Pfad außerhalb des Projekts sein.')
  }
  mkdirSync(path, { mode: 0o700, recursive: true })
  const actual = realpathSync(path)
  if (isInProject(actual, realpathSync(project))) throw new Error('Der Fotospeicher liegt im Projekt.')
  if (process.platform !== 'win32' && (statSync(actual).mode & 0o077) !== 0) {
    throw new Error('Das Fotoverzeichnis braucht private Dateirechte (0700).')
  }
  const filename = join(actual, 'giftquest-photos.sqlite')
  closeSync(openSync(filename, 'a', 0o600))
  const database = new DatabaseSync(filename)
  database.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY,
      mission TEXT NOT NULL, revision INTEGER NOT NULL, level TEXT NOT NULL,
      mission_title TEXT NOT NULL, level_title TEXT NOT NULL, created_at TEXT NOT NULL,
      UNIQUE (mission, revision, level)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY,
      submission INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
      image BLOB NOT NULL
    ) STRICT;
  `)
  return database
}

function sameSecret(input, expected) {
  const digest = (value) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(input), digest(expected))
}

function json(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  response.end(JSON.stringify(value))
}

async function body(request, max) {
  if (Number(request.headers['content-length']) > max) {
    throw new RequestError(413, 'Die ausgewählten Fotos sind zu groß.')
  }
  const chunks = []
  let bytes = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length
    if (bytes > max) throw new RequestError(413, 'Die ausgewählten Fotos sind zu groß.')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, bytes)
}

async function readPhotos(request, requiredPhotos, maxPhotos) {
  const contentType = request.headers['content-type'] ?? ''
  if (!contentType.startsWith('multipart/form-data;')) {
    throw new RequestError(415, 'Bitte wähle Fotos für diese Aufgabe aus.')
  }
  const payload = await body(request, multipartLimit)
  let entries
  try {
    entries = [...(await new Response(payload, { headers: { 'Content-Type': contentType } }).formData())]
  } catch {
    throw new RequestError(400, 'Die Fotos konnten nicht gelesen werden.')
  }
  if (entries.length < requiredPhotos || entries.length > maxPhotos
    || entries.some(([name, value]) => name !== 'photo' || !(value instanceof File))) {
    throw new RequestError(400, 'Die Anzahl der Fotos passt nicht zur Aufgabe.')
  }
  const files = entries.map(([, file]) => file)
  if (files.some((file) => !file.size || file.size > maxPhoto)
    || files.reduce((total, file) => total + file.size, 0) > maxAllPhotos) {
    throw new RequestError(413, 'Fotos dürfen einzeln höchstens 20 MB und zusammen höchstens 40 MB groß sein.')
  }

  const images = []
  for (const file of files) {
    try {
      const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 })
      const { format, pages } = await image.metadata()
      if (!['jpeg', 'png', 'webp'].includes(format) || (pages ?? 1) !== 1) throw new Error()
      images.push(await image.autoOrient()
        .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
        .flatten({ background: '#ffffff' }).jpeg({ quality: 85 }).toBuffer())
    } catch {
      throw new RequestError(422, 'Mindestens eine Datei ist kein lesbares JPG-, PNG- oder WebP-Foto.')
    }
  }
  return images
}

export function createPhotoApi(env = process.env) {
  const playerCode = env.GIFTQUEST_UPLOAD_CODE
  const ownerCode = env.GIFTQUEST_GALLERY_CODE
  const directory = env.GIFTQUEST_PHOTO_DIR
  const enabled = Boolean(playerCode || ownerCode || directory)
  if (enabled && (!directory || !/^[\w-]{32,128}$/.test(playerCode ?? '')
    || !/^[\w-]{32,128}$/.test(ownerCode ?? '') || playerCode === ownerCode)) {
    throw new Error('Fotospeicher benötigt ein privates Verzeichnis und zwei verschiedene Zufallscodes.')
  }
  const privateMission = createPlayerMission(env.GIFTQUEST_MISSION_FILE, playerCode, {
    body, json, sameSecret, RequestError,
  })
  const mission = privateMission?.data ?? demoMission
  const database = enabled ? openDatabase(directory) : undefined
  const signature = (value) => createHmac('sha256', ownerCode).update(value).digest('base64url')
  const cookie = (value, age) => (
    `${cookieName}=${value}; Path=/api/gallery; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`
  )
  let activeUploads = 0
  const existing = database?.prepare('SELECT id FROM submissions WHERE mission = ? AND revision = ? AND level = ?')
  const insertSubmission = database?.prepare(`
    INSERT INTO submissions (mission, revision, level, mission_title, level_title, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  const insertPhoto = database?.prepare('INSERT INTO photos (submission, image) VALUES (?, ?)')
  const selectGallery = database?.prepare(`
    SELECT submissions.id, mission_title AS mission, level_title AS task, created_at AS createdAt,
           photos.id AS photoId
    FROM submissions JOIN photos ON photos.submission = submissions.id
    ORDER BY created_at DESC, submissions.id DESC, photos.id
  `)
  const selectPhoto = database?.prepare('SELECT image FROM photos WHERE id = ?')

  function authorizeGallery(request) {
    const token = request.headers.cookie?.split(';').map((part) => part.trim())
      .find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1)
    const match = /^(\d{10}\.[\w-]{22})\.([\w-]{43})$/.exec(token ?? '')
    if (!match || Number(match[1].split('.')[0]) <= Date.now() / 1000
      || !sameSecret(match[2], signature(match[1]))) {
      throw new RequestError(401, 'Melde dich für die private Galerie an.')
    }
  }

  async function upload(request, response, [missionId, levelId, revision]) {
    if (!privateMission?.authorized(request)
      && !sameSecret(request.headers.authorization ?? '', `Bearer ${playerCode}`)) {
      throw new RequestError(401, 'Der Upload-Code ist ungültig.')
    }
    const level = mission.id === missionId && String(mission.revision) === revision
      ? mission.levels.find((item) => item.id === levelId && item.moduleId === 'fotoaufgabe')
      : undefined
    const requiredPhotos = level?.config.requiredPhotos
    const maxPhotos = level?.config.maxPhotos ?? requiredPhotos
    if (!Number.isInteger(requiredPhotos) || !Number.isInteger(maxPhotos)
      || requiredPhotos < 1 || maxPhotos < requiredPhotos || maxPhotos > 20) {
      throw new RequestError(404, 'Diese Fotoaufgabe ist nicht verfügbar.')
    }
    const key = [missionId, Number(revision), levelId]
    if (existing.get(...key)) {
      request.resume()
      return json(response, 200, { saved: true })
    }
    if (activeUploads >= 2) throw new RequestError(503, 'Der Fotospeicher ist gerade ausgelastet. Versuch es erneut.')
    activeUploads += 1
    try {
      const images = await readPhotos(request, requiredPhotos, maxPhotos)
      database.exec('BEGIN IMMEDIATE')
      try {
        if (!existing.get(...key)) {
          const result = insertSubmission.run(...key, mission.title, level.title, new Date().toISOString())
          for (const image of images) insertPhoto.run(result.lastInsertRowid, image)
        }
        database.exec('COMMIT')
      } catch (error) {
        database.exec('ROLLBACK')
        throw error
      }
      json(response, 200, { saved: true })
    } finally {
      activeUploads -= 1
    }
  }

  async function handle(request, response, path) {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    try {
      if (path === '/api/mission' || path.startsWith('/api/mission/')) {
        if (!privateMission) throw new RequestError(404, 'Keine private Mission eingerichtet.')
        return await privateMission.handle(request, response, path)
      }
      if (!enabled) throw new RequestError(503, 'Der private Fotospeicher ist noch nicht eingerichtet.')
      const uploadMatch = uploadRoute.exec(path)
      if (request.method === 'POST' && uploadMatch) return await upload(request, response, uploadMatch.slice(1))

      if (request.method === 'POST' && path === '/api/gallery/session') {
        if (request.headers['content-type'] !== 'application/json') throw new RequestError(415, 'Ungültige Anmeldung.')
        let code
        const payload = await body(request, 1024)
        try { code = JSON.parse(payload.toString()).code } catch { /* Invalid login body */ }
        if (typeof code !== 'string' || !sameSecret(code, ownerCode)) {
          throw new RequestError(401, 'Der Galerie-Code ist ungültig.')
        }
        const value = `${Math.floor(Date.now() / 1000) + sessionSeconds}.${randomBytes(16).toString('base64url')}`
        response.setHeader('Set-Cookie', cookie(`${value}.${signature(value)}`, sessionSeconds))
        return json(response, 200, { signedIn: true })
      }
      if (request.method === 'DELETE' && path === '/api/gallery/session') {
        response.setHeader('Set-Cookie', cookie('', 0))
        return json(response, 200, { signedIn: false })
      }

      if (request.method === 'GET' && path === '/api/gallery/photos') {
        authorizeGallery(request)
        const submissions = new Map()
        for (const { id, mission, task, createdAt, photoId } of selectGallery.all()) {
          if (!submissions.has(id)) submissions.set(id, { id, mission, task, createdAt, photos: [] })
          submissions.get(id).photos.push({ id: photoId, url: `/api/gallery/images/${photoId}` })
        }
        return json(response, 200, [...submissions.values()])
      }
      const imageMatch = imageRoute.exec(path)
      if (request.method === 'GET' && imageMatch) {
        authorizeGallery(request)
        const row = selectPhoto.get(Number(imageMatch[1]))
        if (!row) throw new RequestError(404, 'Das Foto ist nicht verfügbar.')
        response.writeHead(200, {
          'Content-Type': 'image/jpeg',
          'Content-Security-Policy': "default-src 'none'; sandbox",
          'Cross-Origin-Resource-Policy': 'same-origin',
          'Content-Length': row.image.length,
        })
        return response.end(row.image)
      }
      throw new RequestError(404, 'Die angeforderte Seite ist nicht verfügbar.')
    } catch (error) {
      if (!(error instanceof RequestError)) console.error('Fehler im privaten Fotospeicher', error)
      if (!response.writableEnded && !response.destroyed) {
        if (!request.complete) {
          response.setHeader('Connection', 'close')
          request.resume()
        }
        json(response, error instanceof RequestError ? error.status : 500,
          { message: error instanceof RequestError ? error.message : 'Die Fotos konnten gerade nicht verarbeitet werden.' })
      }
    }
  }

  return {
    middleware(request, response, next) {
      const path = request.url?.split('?')[0] ?? ''
      if (path === '/galerie') response.setHeader('Cache-Control', 'no-store')
      if (!path.startsWith('/api/')) return next()
      void handle(request, response, path)
    },
    close: () => database?.close(),
  }
}
