import { $ } from '../dom'
import { watch } from '../store'

// Files in public/, one for each language
const FILES = {
  en: '/EdgarCV.pdf',
  fr: '/EdgarCV.pdf',
}

const MAX_WIDTH = 595 // width of an A4 page in a PDF

const link = $('#cv-link')
const canvas = $('canvas', link)

export function setupCv() {
  watch('lang', (lang) => {
    link.href = FILES[lang]
    draw(FILES[lang]).catch((error) => {
      // The link still opens the file
      console.error(error)
      link.textContent = 'CV (PDF)'
    })
  })
}

// Draws the first page
async function draw(file) {
  // The PDF reader is heavy, it is loaded after the rest of the site
  const [pdfjs, { default: workerSrc }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

  const pdf = await pdfjs.getDocument({ url: file }).promise
  const page = await pdf.getPage(1)
  // Twice the size, to be sharp on every screen. The CSS makes it smaller.
  const viewport = page.getViewport({ scale: 2 * MAX_WIDTH / page.getViewport({ scale: 1 }).width })
  canvas.width = viewport.width
  canvas.height = viewport.height
  canvas.style.width = `${MAX_WIDTH}px`
  await page.render({ canvas, viewport }).promise
  pdf.loadingTask.destroy()
}
