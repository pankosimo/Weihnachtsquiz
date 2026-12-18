import { defineConfig, devices } from '@playwright/test'
import { testPort } from './tests/photo-test-settings.mjs'

const baseURL = `http://127.0.0.1:${testPort}`

export default defineConfig({
  testDir: './tests',
  use: { baseURL },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node tests/serve-e2e.mjs',
    url: baseURL,
    timeout: 30_000,
  },
})
