import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Relative, so the build works at any path (GitHub Pages serves it under /Scuba/).
  base: './',
  plugins: [react()],
})
