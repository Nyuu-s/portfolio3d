import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import autoprefixer from 'autoprefixer'
import tailwindcss from 'tailwindcss'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))

export default defineConfig({
  assetsInclude: ['**/*.glb'],
  build: { outDir: 'build' },
  css: { postcss: { plugins: [tailwindcss(), autoprefixer()] } },
  // In dev, Vite would bundle three without the files of its Draco decoder, next to it
  optimizeDeps: { exclude: ['three'] },
  // Written on the floor of the room: 1.0.0 -> 1.0
  define: { __APP_VERSION__: JSON.stringify(version.split('.').slice(0, 2).join('.')) },
})
