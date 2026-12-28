import gsap from 'gsap'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import cloudsFile from '../assets/textures/2k_earth_clouds.jpg'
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
import { createRocket, ROCKET_ON_SCREEN, SPACE_LIGHT } from './rocket'
import { createText, disposeText } from './text'

const EARTH_ANGLE = -0.471239
const STARS = 5000
const GRID_Z = 10 // the grid of projects is between the earth and the camera
const CARD = { width: 3, height: 2, stepX: 3.5, stepY: 2.5 }
const CARD_COLOR = [15 / 255, 15 / 255, 15 / 255]
const CARD_HOVER_COLOR = [0, 0.2, 0]

// onProgress  part of the files already downloaded, from 0 to 1
// onOpen      a project was clicked
// onArrival   the rocket is gone, after a flight from the room
export async function createSpace({ canvas, onProgress, onOpen, onArrival }) {
  const loader = new THREE.TextureLoader()
  const files = [dayFile, nightFile, cloudsFile]
  let loaded = 0
  const [day, night, clouds] = await Promise.all([
    ...files.map(async (file) => {
      const texture = await loader.loadAsync(file)
      onProgress(++loaded / files.length)
      return texture
    }),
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
  const stars = createStars(STARS)
  const grid = new THREE.Group()
  scene.add(earth.group, stars, grid)

  // Stars, then earth, then projects. Only the first time.
  let cardsReady = false
  function playIntro() {
    gsap.timeline()
      .fromTo(stars.geometry.drawRange, { count: 0 }, { count: STARS, duration: 2 })
      .fromTo(earth.group.scale, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1, duration: 3 })
    gsap.from(grid.children.map(({ scale }) => scale), {
      x: 0, y: 0, z: 0, duration: 1.5, delay: 2, stagger: 0.3,
    })
    cardsReady = true
  }

  // ROCKET: second part of the flight. The camera goes up with it until the projects are
  // behind the rocket, then the rocket goes on alone, over the earth.
  let flight

  function startFlight(rocketMesh) {
    cardsReady = true
    const { object, exhaust } = createRocket(rocketMesh)
    // Only the rocket needs light: the earth, the stars and the projects have their own
    const ambient = new THREE.AmbientLight('white', SPACE_LIGHT.ambient)
    const sun = new THREE.DirectionalLight('white', SPACE_LIGHT.sun)
    sun.position.set(-1.5, 7, 3)
    scene.add(object, ambient, sun)

    const DISTANCE = 12 // from the camera, in front of the projects
    const { z } = fittingPosition()
    const size = ROCKET_ON_SCREEN * 2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    object.scale.setScalar(size)
    exhaust.power.value = 1

    // Up, over the grid and the earth, then hidden behind it
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, z - DISTANCE),
      new THREE.Vector3(0, 3, z - DISTANCE - 1),
      new THREE.Vector3(0, 5.2, GRID_Z - 1),
      new THREE.Vector3(0, 6.6, 0),
      new THREE.Vector3(0, 5.5, -12),
      new THREE.Vector3(0, 0, -26),
    ])
    const UP = new THREE.Vector3(0, 1, 0)
    const state = { height: -48, away: 0 }

    const place = () => {
      camera.position.set(0, state.height, z)
      camera.rotation.set(0, 0, 0)
      path.getPointAt(state.away, object.position)
      object.position.y += state.height
      object.quaternion.setFromUnitVectors(UP, path.getTangentAt(state.away))
      // It leaves straight up, the turn comes little by little
      object.quaternion.slerp(new THREE.Quaternion(), 1 - Math.min(1, state.away * 5))
    }

    const cards = grid.children.map(({ scale }) => scale)
    const timeline = gsap.timeline({ onUpdate: place, onComplete: stopFlight })
      .fromTo(stars.geometry.drawRange, { count: 0 }, { count: STARS, duration: 1, ease: 'power2.in' })
      .to(state, { height: 0, duration: 3.8, ease: 'power2.out' }, 0)
      .fromTo(cards, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.8, stagger: 0.08, ease: 'back.out(1.4)' }, 1.7)
      .to(state, { away: 1, duration: 2.8, ease: 'sine.in' }, 3.4)
    place()

    flight = {
      update: exhaust.update,
      stop() {
        timeline.progress(1, true).kill()
        scene.remove(object, ambient, sun)
        exhaust.points.geometry.dispose()
      },
    }
  }

  function stopFlight() {
    if (!flight) return
    flight.stop()
    flight = undefined
    camera.position.copy(fittingPosition())
    controls.enabled = grid.visible
    onArrival()
  }

  // GRID OF PROJECTS
  let visible = false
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

  // Further on narrow screens, until the grid fits
  function fittingPosition() {
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2)
    return new THREE.Vector3(0, 0, Math.max(30, GRID_Z + gridWidth / 2 / (Math.tan(halfFov) * aspect)))
  }

  function fitCamera() {
    if (visible && !flight) gsap.to(camera.position, { ...fittingPosition(), overwrite: true })
  }

  return {
    scene,
    camera,
    get clickables() { return grid.visible && !flight ? clickables : [] },
    setProjects,
    startFlight,

    skip() {
      const skipped = Boolean(flight)
      stopFlight()
      return skipped
    },

    // The grid is hidden while a project is open
    showGrid(show) {
      grid.visible = show
      controls.enabled = show && !flight
      if (show && !cardsReady) playIntro()
    },

    show() {
      visible = true
      controls.target.set(0, 0, 0)
      if (flight) return
      camera.position.set(0, 0, 20)
      fitCamera()
    },

    hide() {
      visible = false
      stopFlight()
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
      if (flight) flight.update(delta)
      else controls.update()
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
