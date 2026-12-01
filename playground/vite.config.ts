import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const fromRoot = (path: string) => fileURLToPath(new URL(`../packages/${path}`, import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: '@point-focus/core/point-focus.css', replacement: fromRoot('core/src/point-focus.css') },
      { find: '@point-focus/core', replacement: fromRoot('core/src/index.ts') },
      { find: '@point-focus/react', replacement: fromRoot('react/src/index.tsx') },
    ],
  },
  server: { port: 5174, open: false },
})
