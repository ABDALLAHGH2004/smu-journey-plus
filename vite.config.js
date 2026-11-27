import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Module 4: the app is one ~530 kB file (Bootstrap + icons + all modules), above Vite's
  // default 500 kB warning. That's fine for a school project, so we raise the warning limit.
  build: { chunkSizeWarningLimit: 800 },
})
