import gsap from 'gsap'
import * as THREE from 'three'
import { projectStatus, projectTexts, tagLabel, tags } from '../data/projects'
import { cardFragment, cardVertex } from './shaders/card'

export const CARD = { width: 3.2, height: 2.25 }
const PIXELS = 256 // for 1 unit
const PICTURE_HEIGHT = 1.75 // units, its bottom fades behind the texts
const LIGHT = '#5eeaff'

const time = { value: 0 } // shared by all the cards
export const updateCards = (delta) => { time.value += delta }

// The panel of a project: a hologram with its picture, title, summary, languages and status
export function createCard(project) {
  const uniforms = {
    picture: { value: null },
    pictureScale: { value: new THREE.Vector2(1, 1) },
    pictureHeight: { value: PICTURE_HEIGHT / CARD.height },
    pictureOpacity: { value: 0 },
    tint: { value: project.image ? 1 : 0 },
    texts: { value: drawTexts(project) },
    hover: { value: 0 },
    offset: { value: random(project.slug)() },
    time,
  }
  const card = new THREE.Mesh(
    new THREE.PlaneGeometry(CARD.width, CARD.height),
    new THREE.ShaderMaterial({ vertexShader: cardVertex, fragmentShader: cardFragment, uniforms, transparent: true, side: THREE.DoubleSide }),
  )

  let removed = false
  loadPicture(project).then((texture) => {
    if (removed) return
    const { width, height } = texture.image
    const ratio = (width / height) / (CARD.width / PICTURE_HEIGHT)
    uniforms.picture.value = texture
    uniforms.pictureScale.value.set(Math.min(1, 1 / ratio), Math.min(1, ratio))
    gsap.to(uniforms.pictureOpacity, { value: 1, duration: 0.8 })
  })

  card.userData = {
    setHover: (hovered) => gsap.to(uniforms.hover, { value: hovered ? 1 : 0, duration: 0.35, overwrite: true }),
    dispose() {
      removed = true
      gsap.killTweensOf([uniforms.hover, uniforms.pictureOpacity])
      uniforms.texts.value.dispose()
      card.geometry.dispose()
      card.material.dispose()
    },
  }
  return card
}

// PICTURES: kept in memory, the same cards come back when the ring turns
const pictures = new Map() // address or slug -> promise of a texture
const loader = new THREE.TextureLoader()

function loadPicture(project) {
  const { slug, image } = project
  const key = image ?? slug
  if (!pictures.has(key)) {
    const drawing = () => new THREE.CanvasTexture(drawNebula(project))
    pictures.set(key, image ? loader.loadAsync(image).catch(drawing) : Promise.resolve(drawing()))
  }
  return pictures.get(key)
}

// For the projects without a picture: a nebula in the color of the language, always the same for a project
const LANGUAGE_COLORS = { c: '#a8b9cc', cpp: '#659ad2', cs: '#a179dc', python: '#ffd43b', js: '#f7df1e', ts: '#3178c6' }

function drawNebula({ slug, tags: projectTags }) {
  const [width, height] = [768, 420]
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')
  const next = random(slug)
  const language = projectTags.find((tag) => tag in LANGUAGE_COLORS)

  ctx.fillStyle = '#0b1026'
  ctx.fillRect(0, 0, width, height)
  for (const color of ['#6366f1', LANGUAGE_COLORS[language] ?? LIGHT, '#6366f1', LANGUAGE_COLORS[language] ?? LIGHT]) {
    const [x, y, radius] = [next() * width, next() * height * 0.7, 180 + next() * 260]
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, radius)
    cloud.addColorStop(0, `${color}88`)
    cloud.addColorStop(1, `${color}00`)
    ctx.fillStyle = cloud
    ctx.fillRect(0, 0, width, height)
  }

  ctx.fillStyle = 'white'
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = next()
    ctx.beginPath()
    ctx.arc(next() * width, next() * height, next() * 2.5, 0, 2 * Math.PI)
    ctx.fill()
  }
  return canvas
}

// Same numbers each time for the same text
function random(text) {
  let seed = [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

// TEXTS AND FRAME
function drawTexts(project) {
  const canvas = createCanvas(CARD.width * PIXELS, CARD.height * PIXELS)
  const { width, height } = canvas
  const ctx = canvas.getContext('2d')
  const { title, summary } = projectTexts(project)
  const status = projectStatus(project)
  const MARGIN = 44
  const inside = width - 2 * MARGIN

  ctx.strokeStyle = LIGHT
  ctx.globalAlpha = 0.35
  ctx.lineWidth = 3
  ctx.strokeRect(12, 12, width - 24, height - 24)
  ctx.globalAlpha = 1
  ctx.lineWidth = 9
  ctx.shadowColor = LIGHT
  ctx.shadowBlur = 18
  for (const [x, y, right, down] of [[12, 12, 1, 1], [width - 12, 12, -1, 1], [12, height - 12, 1, -1], [width - 12, height - 12, -1, -1]]) {
    ctx.beginPath()
    ctx.moveTo(x + right * 70, y)
    ctx.lineTo(x, y)
    ctx.lineTo(x, y + down * 70)
    ctx.stroke()
  }

  // Smaller if it is too long
  const setFont = (size, weight, family = 'RALEWAY, sans-serif') => { ctx.font = `${weight} ${size}px ${family}` }
  setFont(68, 700)
  setFont(68 * Math.min(1, inside / ctx.measureText(title).width), 700)
  ctx.fillStyle = '#f2feff'
  ctx.shadowColor = '#03101c'
  ctx.shadowBlur = 16
  ctx.fillText(title, MARGIN, height - 232)

  setFont(39, 500)
  ctx.fillStyle = '#c3e4ee'
  wrap(ctx, summary, inside, 2).forEach((line, i) => ctx.fillText(line, MARGIN, height - 172 + i * 48))

  // The other tags are on the page of the project
  const mainTags = project.tags.filter((tag) => ['language', 'kind'].includes(tags[tag].family)).map(tagLabel)
  const MONO = 'ui-monospace, Menlo, Consolas, monospace'
  setFont(31, 400, MONO)
  const statusLeft = width - MARGIN - ctx.measureText(status.label).width
  ctx.fillStyle = status.color
  ctx.fillText(status.label.toLowerCase(), statusLeft, height - 48)
  ctx.beginPath()
  ctx.arc(statusLeft - 22, height - 58, 9, 0, 2 * Math.PI)
  ctx.fill()

  const tagLine = `> ${mainTags.join(' / ')}`
  setFont(31 * Math.min(1, (statusLeft - 60 - MARGIN) / ctx.measureText(tagLine).width), 400, MONO)
  ctx.fillStyle = LIGHT
  ctx.fillText(tagLine, MARGIN, height - 48)

  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  // Without this, the small versions of the texture mix the text with the black of the empty pixels
  texture.premultiplyAlpha = true
  return texture
}

// Cuts a text in lines, with "…" if there are too many
function wrap(ctx, text, width, maxLines) {
  const lines = ['']
  for (const word of text.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim()
    if (ctx.measureText(longer).width <= width || !lines.at(-1)) lines[lines.length - 1] = longer
    else lines.push(word)
  }
  if (lines.length <= maxLines) return lines
  let last = lines[maxLines - 1]
  while (ctx.measureText(`${last}…`).width > width) last = last.slice(0, last.lastIndexOf(' '))
  return [...lines.slice(0, maxLines - 1), `${last}…`]
}

const createCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width: Math.round(width), height: Math.round(height) })
