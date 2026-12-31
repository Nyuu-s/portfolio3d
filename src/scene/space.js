import gsap from 'gsap'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import cloudsFile from '../assets/textures/2k_earth_clouds.jpg'
import dayFile from '../assets/textures/4k_earth_daymap.webp'
import nightFile from '../assets/textures/4k_earth_nightmap.webp'
import atmosFragmentShader from './shaders/atmosFragment'
import cloudsFragmentShader from './shaders/cloudsFragment'
import earthFragmentShader from './shaders/earthFragment'
import earthVertexShader from './shaders/earthVertex'
import starsFragmentShader from './shaders/starsFragment'
import starsVertexShader from './shaders/starsVertex'
import { sunFragment, sunVertex } from './shaders/sun'
import { updateCards } from './card'
import { createRing } from './ring'
import { createRocket, ROCKET_ON_SCREEN, SPACE_LIGHT } from './rocket'

const EARTH_ANGLE = -0.471239
// From the earth. On the left of the first page of projects, so that we see both the day and the night.
const SUN_DIRECTION = new THREE.Vector3(-1, 0.35, 0.3).normalize()
const STARS = 5000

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

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 10000)
  camera.position.z = 20

  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enableZoom = false
  controls.panSpeed = 0.5
  controls.rotateSpeed = 0.4
  controls.enabled = false

  const earth = createEarth({ day, night, clouds })
  const stars = createStars(STARS)
  const ring = createRing({ camera, onOpen, onTurn: (side) => lookAtSide(side) })
  scene.add(earth.group, createSun(), stars, ring.group)

  // Stars, then earth, then projects. Only the first time.
  let cardsReady = false
  function playIntro() {
    gsap.timeline()
      .fromTo(stars.geometry.drawRange, { count: 0 }, { count: STARS, duration: 2 })
      .fromTo(earth.group.scale, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1, duration: 3 })
    gsap.from(ring.frontCards().map(({ scale }) => scale), { x: 0, y: 0, z: 0, duration: 1.5, delay: 2, stagger: 0.3 })
    gsap.from(ring.otherPanes().map(({ scale }) => scale), { x: 0, y: 0, z: 0, duration: 1.5, delay: 4, ease: 'power2.out' })
    cardsReady = true
  }

  // ROCKET: second part of the flight. The camera goes up with it until the projects are
  // behind the rocket, then the rocket goes on alone, over the earth.
  let flight

  function startFlight(rocketMesh) {
    cardsReady = true
    ring.reset()
    const { object, exhaust } = createRocket(rocketMesh)
    // Only the rocket needs light: the earth, the stars and the projects have their own
    const ambient = new THREE.AmbientLight('white', SPACE_LIGHT.ambient)
    const sun = new THREE.DirectionalLight('white', SPACE_LIGHT.sun)
    sun.position.set(-1.5, 7, 3)
    scene.add(object, ambient, sun)

    const DISTANCE = 9 // from the camera, in front of the projects
    const z = fittingDistance()
    const size = ROCKET_ON_SCREEN * 2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    object.scale.setScalar(size)
    exhaust.power.value = 1

    // Up, over the grid and the earth, then hidden behind it
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, z - DISTANCE),
      new THREE.Vector3(0, 3, z - DISTANCE - 1),
      new THREE.Vector3(0, 5.2, 9),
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

    const cards = ring.frontCards().map(({ scale }) => scale)
    const otherPanes = ring.otherPanes().map(({ scale }) => scale)
    const timeline = gsap.timeline({ onUpdate: place, onComplete: stopFlight })
      .fromTo(stars.geometry.drawRange, { count: 0 }, { count: STARS, duration: 1, ease: 'power2.in' })
      .to(state, { height: 0, duration: 3.8, ease: 'power2.out' }, 0)
      .fromTo(cards, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.8, stagger: 0.08, ease: 'back.out(1.4)' }, 1.7)
      .fromTo(otherPanes, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 1.2, ease: 'power2.out' }, 3)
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
    camera.position.set(0, 0, fittingDistance())
    ring.ignoreCamera()
    updateControls()
    onArrival()
  }

  // CAMERA
  let visible = false
  let aspect = 1
  let cameraMove

  // Further on narrow screens, until a page of projects fits
  function fittingDistance() {
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2)
    return Math.max(22, 10 + ring.width / 2 / (Math.tan(halfFov) * aspect))
  }

  // Goes in front of a side of the earth, turning around it by the shortest way
  function lookAtSide(side) {
    const from = new THREE.Spherical().setFromVector3(camera.position)
    const angle = side * Math.PI / 2
    const turn = THREE.MathUtils.euclideanModulo(angle - from.theta + Math.PI, 2 * Math.PI) - Math.PI
    const state = { theta: from.theta, phi: from.phi, radius: from.radius }
    cameraMove?.kill()
    cameraMove = gsap.to(state, {
      theta: from.theta + turn, phi: Math.PI / 2, radius: fittingDistance(), duration: 0.8, ease: 'power2.out',
      onUpdate() {
        camera.position.setFromSphericalCoords(state.radius, state.phi, state.theta)
        controls.target.multiplyScalar(0.85)
      },
      onComplete() {
        controls.target.set(0, 0, 0)
        cameraMove = undefined
        ring.ignoreCamera()
        updateControls()
      },
    })
    updateControls()
  }

  // The visitor moves the camera only when nothing else does
  const updateControls = () => { controls.enabled = visible && ring.group.visible && !flight && !cameraMove }

  const fitCamera = () => { if (visible && !flight) lookAtSide(ring.side) }

  return {
    scene,
    camera,
    ring,
    get clickables() { return ring.group.visible && !flight ? ring.clickables : [] },
    startFlight,

    skip() {
      const skipped = Boolean(flight)
      stopFlight()
      return skipped
    },

    // The projects are hidden while one of them is open
    showGrid(show) {
      ring.group.visible = show
      updateControls()
      if (show && !cardsReady) playIntro()
    },

    show() {
      visible = true
      controls.target.set(0, 0, 0)
      if (flight) return
      ring.reset()
      camera.position.set(0, 0, 20)
      fitCamera()
    },

    hide() {
      visible = false
      stopFlight()
      cameraMove?.kill()
      cameraMove = undefined
      updateControls()
    },

    resize(width, height) {
      aspect = width / height
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      // 2 columns when the screen is higher than wide
      ring.setColumns(aspect < 0.8 ? 2 : 3)
      fitCamera()
    },

    update(delta) {
      earth.update(delta)
      updateCards(delta)
      stars.material.uniforms.time.value += delta
      if (flight) return flight.update(delta)
      controls.update()
      // Only when the visitor moves it
      if (controls.enabled) ring.watchCamera(delta)
    },
  }
}

function createEarth({ day, night, clouds }) {
  const group = new THREE.Group()

  // The sun doesn't move: the earth turns, and brings the countries into the day or the night
  const createLayer = (radius, fragmentShader, uniforms, options) => new THREE.Mesh(
    new THREE.SphereGeometry(radius, 64, 64),
    new THREE.ShaderMaterial({
      vertexShader: earthVertexShader,
      fragmentShader,
      uniforms: { sunDirection: { value: SUN_DIRECTION }, ...uniforms },
      ...options,
    }),
  )
  const earth = createLayer(5, earthFragmentShader, { dayTexture: { value: day }, nightTexture: { value: night } })
  const cloudsMesh = createLayer(5.03, cloudsFragmentShader, { cloudsTexture: { value: clouds } }, { transparent: true })
  const atmosphere = createLayer(5.3, atmosFragmentShader, {}, { blending: THREE.AdditiveBlending, side: THREE.BackSide })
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

function createSun() {
  const sun = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 150),
    new THREE.ShaderMaterial({
      vertexShader: sunVertex,
      fragmentShader: sunFragment,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  )
  sun.position.copy(SUN_DIRECTION).multiplyScalar(250)
  sun.lookAt(0, 0, 0)
  return sun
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
