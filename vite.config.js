import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Module 4: raise Vite's 500 kB warning limit a little as a safety margin for a school project.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        // Put the libraries (React, React-Bootstrap, icons...) in their own "vendor" file.
        // Our code and the libraries are then two files under 500 kB instead of one big file,
        // and the browser can keep the vendor file in its cache when only our code changes.
        codeSplitting: {
          groups: [{ name: 'vendor', test: /node_modules/ }],
        },
      },
    },
  },
})
