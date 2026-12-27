import gsap from 'gsap'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import cloudsFile from '../assets/textures/4k_earth_clouds.jpg'
import dayFile from '../assets/textures/4k_earth_daymap.jpg'
import nightFile from '../assets/textures/4k_earth_nightmap.jpg'
import { categories } from '../data/projects'
import { t } from '../i18n'
import atmosFragmentShader from './shaders/atmosFragment'
import atmosVertexShader from './shaders/atmosVertex'
import fragmentShader from './shaders/fragment'
import starsFragmentShader from './shaders/starsFragment'
import starsVertexShader from './shaders/starsVertex'
import vertexShader from './shaders/vertex'
import { createText, disposeText } from './text'

const EARTH_ANGLE = -0.471239
const GRID_Z = 10 // the grid of projects is between the earth and the camera
const CARD = { width: 3, height: 2, stepX: 3.5, stepY: 2.5 }
const CARD_COLOR = [15 / 255, 15 / 255, 15 / 255]
const CARD_HOVER_COLOR = [0, 0.2, 0]

export async function createSpace({ canvas, onOpen }) {
  const loader = new THREE.TextureLoader()
  const [day, night, clouds] = await Promise.all([
    ...[dayFile, nightFile, cloudsFile].map((file) => loader.loadAsync(file)),
    document.fonts.load('16px RALEWAY'),
  ])
  clouds.colorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 10000)
  camera.position.z = 20

  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.enableZoom = false
  controls.panSpeed = 0.5
  controls.rotateSpeed = 0.4
  controls.enabled = false

  const earth = createEarth({ day, night, clouds })
  const stars = createStars(5000)
  const grid = new THREE.Group()
  scene.add(earth.group, stars, grid)

  // Stars, then earth, then projects. Only the first time.
  let cardsReady = false
  function playIntro() {
    gsap.timeline()
      .fromTo(stars.geometry.drawRange, { count: 0 }, { count: 5000, duration: 2 })
      .fromTo(earth.group.scale, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1, duration: 3 })
    gsap.from(grid.children.map(({ scale }) => scale), {
      x: 0, y: 0, z: 0, duration: 1.5, delay: 2, stagger: 0.3,
    })
    cardsReady = true
  }

  // GRID OF PROJECTS
  const clickables = []
  let gridWidth = 0
  let aspect = 1

  function clearGrid() {
    for (const card of grid.children) {
      gsap.killTweensOf([card.position, card.rotation, card.scale])
      disposeText(card.children[0])
      card.geometry.dispose()
      card.material.dispose()
    }
    grid.clear()
    clickables.length = 0
  }

  function setProjects(projects, columns) {
    clearGrid()

    projects.forEach((project, i) => {
      const column = i % columns
      const row = Math.floor(i / columns)
      // With 4 columns, the outer ones are turned around the earth
      const side = columns < 4 ? 0 : column === 0 ? -1 : column === columns - 1 ? 1 : 0
      const home = {
        x: (column - (columns - 1) / 2) * CARD.stepX,
        y: 2 - row * CARD.stepY,
        z: GRID_Z - Math.abs(side),
        rotationY: side * 0.5,
      }

      const card = createCard(project)
      card.position.set(home.x, home.y, home.z)
      card.rotation.y = home.rotationY
      grid.add(card)

      clickables.push({
        object: card,
        enter() {
          card.material.color.setRGB(...CARD_HOVER_COLOR)
          gsap.killTweensOf(card.rotation)
          gsap.to(card.position, { z: home.z + 0.5, overwrite: true })
        },
        // The card leans to the mouse
        move(point) {
          card.rotation.x = (card.position.y - point.y) * 0.1
          card.rotation.y = home.rotationY + (point.x - card.position.x) * 0.1
        },
        leave() {
          card.material.color.setRGB(...CARD_COLOR)
          gsap.to(card.position, { z: home.z, overwrite: true })
          gsap.to(card.rotation, { x: 0, y: home.rotationY, overwrite: true })
        },
        click: () => onOpen(project.id),
      })
    })

    gridWidth = columns === 2 ? 9.4 : 15.4 // with the arrows
    fitCamera()
  }

  // Moves back on narrow screens until the grid fits
  function fitCamera() {
    if (!visible) return
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2)
    const z = Math.max(30, GRID_Z + gridWidth / 2 / (Math.tan(halfFov) * aspect))
    gsap.to(camera.position, { x: 0, y: 0, z, overwrite: true })
  }

  let visible = false

  return {
    scene,
    camera,
    get clickables() { return grid.visible ? clickables : [] },
    setProjects,

    // The grid is hidden while a project is open
    showGrid(show) {
      grid.visible = show
      controls.enabled = show
      if (show && !cardsReady) playIntro()
    },

    show() {
      visible = true
      camera.position.set(0, 0, 20)
      controls.target.set(0, 0, 0)
      fitCamera()
    },

    hide() {
      visible = false
      controls.enabled = false
    },

    resize(width, height) {
      aspect = width / height
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      fitCamera()
    },

    update(delta) {
      earth.update(delta)
      stars.material.uniforms.time.value += delta
      controls.update()
    },
  }
}

function createCard({ key, category }) {
  const card = new THREE.Mesh(
    new THREE.PlaneGeometry(CARD.width, CARD.height),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: new THREE.Color(...CARD_COLOR) }),
  )
  const [name, sub = 'default'] = category.split('.')
  const text = createText(CARD.width, CARD.height, [
    { text: t(`Projects.${key}.menutitle`), size: 0.36, color: '#bbb' },
    { text: t(`Projects.category.${name}.${sub}`), size: 0.24, color: categories[name].color },
  ])
  text.position.z = 0.05
  card.add(text)
  return card
}

function createEarth({ day, night, clouds }) {
  const group = new THREE.Group()

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(5, 50, 50),
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        earthTexture: { value: day },
        earthNightTexture: { value: night },
        cam_pos: { value: new THREE.Vector3(0, 0, 10) },
      },
    }),
  )
  const cloudsMesh = new THREE.Mesh(
    new THREE.SphereGeometry(5.02, 50, 50),
    new THREE.MeshBasicMaterial({ map: clouds, opacity: 0.4, transparent: true }),
  )
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(5.3, 50, 50),
    new THREE.ShaderMaterial({
      vertexShader: atmosVertexShader,
      fragmentShader: atmosFragmentShader,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    }),
  )
  earth.rotation.z = EARTH_ANGLE
  cloudsMesh.rotation.z = EARTH_ANGLE
  group.add(earth, cloudsMesh, atmosphere)

  return {
    group,
    update(delta) {
      earth.rotateY(0.024 * delta)
      cloudsMesh.rotateY(0.018 * delta)
    },
  }
}

// Points on a thick sphere far around the earth
function createStars(count) {
  const positions = []
  const colors = []
  const sizes = []
  const position = new THREE.Vector3()
  const color = new THREE.Color()

  for (let i = 0; i < count; i++) {
    position.setFromSphericalCoords(300 + 60 * (1 - i / count), Math.acos(1 - 2 * Math.random()), Math.random() * 2 * Math.PI)
    positions.push(...position)
    color.setHSL(i / count, 1, 0.9)
    colors.push(...color)
    sizes.push(3.5 + 3.5 * Math.random())
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1))

  return new THREE.Points(geometry, new THREE.ShaderMaterial({
    vertexShader: starsVertexShader,
    fragmentShader: starsFragmentShader,
    uniforms: { time: { value: 0 } },
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    vertexColors: true,
  }))
}
