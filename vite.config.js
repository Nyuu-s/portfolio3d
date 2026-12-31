import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import autoprefixer from 'autoprefixer'
import tailwindcss from 'tailwindcss'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))

export default defineConfig({
  assetsInclude: ['**/*.glb'],
  build: {
    outDir: 'build',
    // Three.js alone is about 600 kB, and pdf.js is only downloaded for the CV
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Libraries in their own files: visitors keep them in cache when only the site changes
        manualChunks: (id) => id.match(/node_modules\/(three\/build|gsap|lottie-web)/)?.[1].split('/')[0],
      },
    },
  },
  css: { postcss: { plugins: [tailwindcss(), autoprefixer()] } },
  // In dev, Vite would bundle three without the files of its Draco decoder, next to it
  optimizeDeps: { exclude: ['three'] },
  // Written on the floor of the room: 1.0.0 -> 1.0
  define: { __APP_VERSION__: JSON.stringify(version.split('.').slice(0, 2).join('.')) },
})
