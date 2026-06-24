import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Served from https://<user>.github.io/genshin-artifact-eval/ on GitHub Pages,
  // so assets must resolve under this subpath.
  base: '/genshin-artifact-eval/',
  plugins: [react()],
})
