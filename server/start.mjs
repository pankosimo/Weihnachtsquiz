import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import sirv from 'sirv'
import { createPhotoApi } from './photos.mjs'

const api = createPhotoApi()
const serve = sirv(fileURLToPath(new URL('../dist', import.meta.url)), { dev: true })
const server = createServer({ requestTimeout: 120_000 }, (request, response) => {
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
server.listen(Number(process.env.PORT ?? 4173), '127.0.0.1', () => {
  console.log(`GiftQuest läuft unter http://127.0.0.1:${server.address().port}`)
})
