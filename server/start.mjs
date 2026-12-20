import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import sirv from 'sirv'
import { createPhotoApi } from './photos.mjs'

if (process.env.GIFTQUEST_REQUIRE_PRIVATE_MISSION === '1' && !process.env.GIFTQUEST_MISSION_FILE) {
  throw new Error('Für diesen Server muss eine private Missionsdatei konfiguriert sein.')
}

const api = createPhotoApi()
const serve = sirv(fileURLToPath(new URL('../dist', import.meta.url)), { dev: true })
const host = process.env.GIFTQUEST_HOST ?? '127.0.0.1'
const server = createServer({ requestTimeout: 120_000 }, (request, response) => {
  if (request.method === 'GET' && request.url === '/healthz') {
    response.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }).end('ok')
    return
  }
  api.middleware(request, response, () => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end()
      return
    }
    if (request.url?.split('?')[0] === '/galerie') request.url = '/index.html'
    serve(request, response, () => response.writeHead(404).end())
  })
})
server.on('close', api.close)
server.listen(Number(process.env.PORT ?? 4173), host, () => {
  console.log(`GiftQuest lauscht auf ${host}:${server.address().port}`)
})
