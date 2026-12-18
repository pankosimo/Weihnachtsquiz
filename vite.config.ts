import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'giftquest-private-photos',
    async configureServer(server) {
      if (!server.httpServer) return
      const { createPhotoApi } = await import('./server/photos.mjs')
      const api = createPhotoApi()
      server.middlewares.use(api.middleware)
      server.httpServer.on('close', api.close)
    },
  }],
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/*.sqlite*'] },
  },
  test: { include: ['src/**/*.test.ts'] },
})
