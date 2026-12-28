import { $ } from '../dom'
import { get, watch } from '../store'

// Files in public/, one for each language
const FILES = {
  en: '/cv_en.pdf',
  fr: '/cv_fr.pdf',
}

const MAX_WIDTH = 595 // width of an A4 page in a PDF

const link = $('#cv-link')
const canvas = $('canvas', link)

export function setupCv() {
  // The PDF reader is heavy: it waits until the visitor starts to scroll
  let scrolled = false
  const update = () => {
    const file = FILES[get('lang')]
    link.href = file
    if (scrolled) draw(file).catch((error) => {
      // The link still opens the file
      console.error(error)
      link.textContent = 'CV (PDF)'
    })
  }

  watch('lang', update)
  $('#page').addEventListener('scroll', () => {
    scrolled = true
    update()
  }, { once: true })
}

// Draws the first page
async function draw(file) {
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
