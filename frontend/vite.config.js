import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Development only: the React app runs on :5173 and the Express API on :5001.
  // The proxy forwards these URLs to the API, so the front end just calls fetch('/api/...')
  // (same origin: no CORS problem, no hard-coded server address in the code).
  // 5001 and not 5000: on macOS, port 5000 is used by AirPlay Receiver.
  server: {
    proxy: {
      '/api': 'http://localhost:5001',
      '/uploads': 'http://localhost:5001', // uploaded files (photos, proofs...)
    },
  },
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
