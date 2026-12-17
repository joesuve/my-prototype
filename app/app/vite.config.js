import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const appDirectory = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        index: resolve(appDirectory, 'index.html'),
        films: resolve(appDirectory, 'films.html'),
        search: resolve(appDirectory, 'search.html'),
        detail: resolve(appDirectory, 'film-detail.html'),
      },
    },
  },
})
