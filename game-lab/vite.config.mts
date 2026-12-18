import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'game-lab/dist',
    rollupOptions: { input: 'game-lab/index.html' },
  },
})
