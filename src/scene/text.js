import * as THREE from 'three'

const PIXELS = 256 // for 1 unit

// A flat, see-through mesh with lines of text in its center.
// lines: [{ size, parts: [{ text, color }] }], size in units
export function createText(width, height, lines) {
  const canvas = document.createElement('canvas')
  canvas.width = width * PIXELS
  canvas.height = height * PIXELS
  const ctx = canvas.getContext('2d')
  ctx.scale(PIXELS, PIXELS)
  ctx.textBaseline = 'middle'
  const setFont = (size) => { ctx.font = `${size}px RALEWAY, sans-serif` }

  const LINE_HEIGHT = 1.5
  // Smaller if a line is too long
  const widths = lines.map(({ size, parts }) => { setFont(size); return ctx.measureText(parts.map(({ text }) => text).join('')).width })
  const textWidth = Math.max(...widths)
  const scale = Math.min(1, (width * 0.92) / textWidth)
  const textHeight = lines.reduce((sum, { size }) => sum + size * LINE_HEIGHT, 0)

  ctx.translate((width - textWidth * scale) / 2, (height - textHeight * scale) / 2)
  ctx.scale(scale, scale)
  let y = 0
  for (const { size, parts } of lines) {
    setFont(size)
    let x = 0
    for (const { text, color } of parts) {
      ctx.fillStyle = color
      ctx.fillText(text, x, y + (size * LINE_HEIGHT) / 2)
      x += ctx.measureText(text).width
    }
    y += size * LINE_HEIGHT
  }

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  // Without this, the small versions of the texture mix the text with the black of the empty pixels
  map.premultiplyAlpha = true
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map, transparent: true, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  )
}

export function disposeText(mesh) {
  mesh.geometry.dispose()
  mesh.material.map.dispose()
  mesh.material.dispose()
}
