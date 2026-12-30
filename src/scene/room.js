import gsap from 'gsap'
import * as THREE from 'three'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import roomFile from '../assets/models/portfolio-room-arcade-v2.glb'
import arcadeVideo from '../assets/textures/arcade_video.mp4'
import noiseVideo1 from '../assets/textures/screen_noise1.mp4'
import noiseVideo2 from '../assets/textures/screen_noise2.mp4'
import pcVideo from '../assets/textures/screen_video.mp4'
import { $ } from '../dom'
import { get, watch } from '../store'
import { mergeStatic } from './merge'
import { createRocket, ROCKET_ON_SCREEN, SPACE_LIGHT } from './rocket'
import { createText } from './text'

const { damp } = THREE.MathUtils
const { PI } = Math

// Color and intensity of the lights for each theme, and color of the floor once lit
const LIGHTS = {
  light: { color: new THREE.Color(0xf2e9e4), ambient: 0.5 * PI, floor: '#dfdbda' },
  dark: { color: new THREE.Color(0x22223b), ambient: 2 * PI, floor: '#37366b' },
}
const LAMP_INTENSITY = PI
const BLACK = { r: 0, g: 0, b: 0 }
const rgb = ({ r, g, b }) => ({ r, g, b })

// onProgress  part of the model already downloaded, from 0 to 1
// onAim       the mouse is on the rocket
// onLaunch    the rocket was clicked
// onSky       it left the room, with its mesh to continue the flight in space. Nothing: no flight.
// onSkip      a click during the flight
export async function createRoom({ onProgress, onAim, onLaunch, onSky, onSkip }) {
  const loader = new GLTFLoader()
  // The decoder is downloaded at the same time as the model, not after it
  loader.setDRACOLoader(new DRACOLoader().preload())
  const [{ scene: model, animations }] = await Promise.all([
    loader.loadAsync(roomFile, ({ loaded, total }) => { if (total) onProgress(loaded / total) }),
    document.fonts.load('16px RALEWAY'),
  ])

  const scene = new THREE.Scene()

  // CAMERA: the size of the room doesn't depend on the size of the window
  const camera = new THREE.OrthographicCamera()
  camera.near = -50
  camera.far = 125

  const PIXEL = 1 / 200 // size of a pixel of the screen, in units
  const view = { pixel: PIXEL }
  function updateZoom() {
    camera.zoom = 1 / view.pixel
    camera.updateProjectionMatrix()
  }

  function resetCamera() {
    camera.position.set(0, 0.5, 1)
    camera.rotation.set(-PI / 8, 0, 0)
    view.pixel = PIXEL
    updateZoom()
  }

  // MODEL
  const group = new THREE.Group()
  group.scale.setScalar(0.21)
  group.position.y = -1
  group.add(model)
  scene.add(group)

  model.traverse((object) => {
    if (!object.isMesh) return
    object.castShadow = true
    object.receiveShadow = true
    // Blender exported a specular color above 1: it makes the paintings and the rocket white
    object.material.specularColor?.set('white')
  })

  // Names given in Blender, without the dots
  const rocketMesh = model.getObjectByName('Rocketv2')
  const cube = model.getObjectByName('Cube099')
  const gear = model.getObjectByName('Cylinder007')
  const lamp = model.getObjectByName('MiniLampe').children.find(({ material }) => material.name === 'Material')
  const pcScreen = model.getObjectByName('screen001')
  const arcadeScreen = model.getObjectByName('arcadeScreen001')

  const cubeScale = cube.scale.clone()

  // All the rest never moves: a few big meshes are much faster to draw than 180 small ones
  mergeStatic(model, [rocketMesh, cube, gear, lamp, pcScreen, arcadeScreen])

  // The animation of the cube made in Blender
  const mixer = new THREE.AnimationMixer(model)
  mixer.clipAction(animations.find(({ name }) => name === 'Cube.099Action.001')).play()

  // SCREENS
  const createScreen = (file) => {
    const video = Object.assign(document.createElement('video'), { preload: 'none', src: file, loop: true, muted: true, playsInline: true })
    const map = new THREE.VideoTexture(video)
    map.colorSpace = THREE.SRGBColorSpace
    return { video, material: new THREE.MeshBasicMaterial({ map }) }
  }
  const screens = { pc: createScreen(pcVideo), arcade: createScreen(arcadeVideo) }
  const noise = { pc: createScreen(noiseVideo1), arcade: createScreen(noiseVideo2) }

  function playScreens(on) {
    for (const { video } of [screens.pc, screens.arcade, noise.pc, noise.arcade]) video.pause()
    if (!on) return
    pcScreen.material = on.pc.material
    arcadeScreen.material = on.arcade.material
    // Refused by some phones when the battery is low: the screens stay still
    for (const { video } of [on.pc, on.arcade]) video.play().catch(() => {})
  }

  // FLOOR, with the version of the site on big screens
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial())
  floor.rotation.x = -PI / 2
  floor.position.y = -2
  floor.receiveShadow = true
  const version = createText(2, 1, [{ size: 0.4, parts: [{ text: __APP_VERSION__, color: 'black' }] }])
  version.position.set(2, 0, 0.01)
  floor.add(version)
  scene.add(floor)

  // LIGHTS
  const ambient = new THREE.AmbientLight()
  const sun = new THREE.DirectionalLight('white', PI)
  sun.position.set(-1.5, 7, 3)
  sun.castShadow = true
  sun.shadow.camera.far = 20
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.05
  scene.add(ambient, sun)

  // The last two numbers: how far the light goes, and no decay before that
  const lampLight = new THREE.PointLight('black', LAMP_INTENSITY, 0.8, 0)
  lampLight.position.y = 0.4
  lamp.parent.add(lampLight)
  const cubeLight = new THREE.PointLight('red', 2 * PI, 0.22, 0)
  cube.add(cubeLight)

  // The cube is hollow, and the rocket is very small on a phone
  const cubeBox = addClickBox(cube, 1)
  const rocketBox = addClickBox(rocketMesh, 1.7)

  let lampOn = false
  let cubeOn = false

  // Moves every light to where it should be now
  function updateLights() {
    const theme = get('theme')
    const { color, ambient: intensity } = LIGHTS[theme]
    gsap.to(ambient.color, { ...rgb(color), overwrite: true })
    gsap.to(sun.color, { ...rgb(color), overwrite: true })
    gsap.to(ambient, { intensity, overwrite: true })

    gsap.to(lampLight, { intensity: LAMP_INTENSITY, overwrite: true })
    gsap.to(lampLight.color, { ...(lampOn ? { r: 1, g: 0.5, b: 0.4 } : BLACK), overwrite: true })
    gsap.to(lamp.material.emissive, { ...(lampOn ? { r: 1, g: 0.5, b: 0 } : BLACK), overwrite: true })

    cubeLight.visible = theme === 'dark'
    gsap.to(cube.material.emissive, { ...(theme === 'dark' ? { r: 1, g: 0, b: 0, duration: 10 } : BLACK), overwrite: true })
  }

  // CUBE: the room gets dark and the screens lose their signal
  // Set by visitors in their system settings
  const calmMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let cubeTimeline

  function startCube() {
    cubeOn = true
    cubeLight.visible = true
    if (!calmMotion.matches) playScreens(noise)

    gsap.killTweensOf([ambient, sun.color, lampLight, lampLight.color])
    cubeTimeline = gsap.timeline({ onComplete: stopCube })
      .to(ambient, { intensity: 0.04 * PI })
      .to(sun.color, { r: 21 / 255, g: 21 / 255, b: 50 / 255 }, '<')
      .to(lampLight.color, { r: 1, g: 0.5, b: 0.4 }, '<')
      // Slow and partial pulse: fast flashes can trigger seizures (WCAG 2.3.1, 3 per second at most)
      .to(lampLight, { intensity: LAMP_INTENSITY * (calmMotion.matches ? 1 : 0.35), duration: 2, ease: 'sine.inOut', repeat: 21, yoyo: true })
    if (!calmMotion.matches)
      cubeTimeline.to(cube.scale, { x: 2, y: 2, z: 2, duration: 1, ease: 'sine.inOut', repeat: 25, yoyo: true }, '<')
  }

  function stopCube() {
    if (!cubeOn) return
    cubeOn = false
    cubeTimeline.kill()
    cube.scale.copy(cubeScale)
    playScreens(screens)
    updateLights()
  }

  // ROCKET: first part of the flight, from the shelf to the black sky.
  // The second part is in space.js: same rocket at the same place on the screen.
  let flight

  function startFlight() {
    stopCube()
    onLaunch()

    const { object, height, exhaust } = createRocket(rocketMesh)
    object.position.copy(new THREE.Box3().setFromObject(rocketMesh, true).getCenter(new THREE.Vector3()))
    object.scale.setScalar(height)
    object.children[0].castShadow = true
    scene.add(object)
    rocketMesh.visible = false

    // The floor can't be seen anymore once the camera looks straight: the sky takes its color, then gets dark
    scene.background = new THREE.Color(LIGHTS[get('theme')].floor)

    const start = {
      position: camera.position.clone(),
      quaternion: camera.quaternion.clone(),
      pixel: view.pixel,
      rocket: object.position.clone(),
    }
    // In front of the rocket, looking straight at it
    const end = {
      position: object.position.clone().add(new THREE.Vector3(0, 0, 4)),
      quaternion: new THREE.Quaternion(),
      pixel: height / (ROCKET_ON_SCREEN * innerHeight),
    }

    // Everything that moves, updated in update()
    const state = { zoom: 0, shake: 0, climb: 0, lead: 0 }
    const CLIMB = height * 34

    const timeline = gsap.timeline({ onComplete: () => onSky(rocketMesh) })
      .to(state, { zoom: 1, duration: 1.7, ease: 'power2.inOut' })
      // Ignition
      .to(exhaust.power, { value: 0.16, duration: 0.5 }, 1.1)
      .to(state, { shake: 1, duration: 0.5 }, '<')
      // Lift-off: slow, then faster and faster. It takes some advance on the camera, which catches up.
      .addLabel('liftoff', 1.8)
      .to(exhaust.power, { value: 1, duration: 0.8 }, 'liftoff')
      .to(state, { climb: 1, duration: 2.5, ease: 'power2.in' }, 'liftoff')
      .to(state, { lead: 1, duration: 1, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 'liftoff')
      // The sky gets dark
      .to(scene.background, { ...rgb(new THREE.Color('#000005')), duration: 1.4, ease: 'sine.inOut' }, 'liftoff+=0.9')
      // Once the room is out of the screen
      .to(ambient, { intensity: SPACE_LIGHT.ambient, duration: 0.7 }, 'liftoff+=1.8')
      .to([ambient.color, sun.color], { r: 1, g: 1, b: 1, duration: 0.7 }, '<')

    flight = {
      update(delta) {
        exhaust.update(delta)
        const { zoom, shake, climb, lead } = state
        const time = timeline.time()
        const up = climb * CLIMB
        const screen = view.pixel * innerHeight // height of the screen, in units

        object.position.copy(start.rocket)
        object.position.y += up + lead * 0.12 * screen
        object.position.x += Math.sin(time * 71) * shake * height * 0.012
        object.position.z += Math.sin(time * 57) * shake * height * 0.012

        // The zoom is even to the eye when the logarithm of the size changes evenly
        view.pixel = start.pixel * (end.pixel / start.pixel) ** zoom
        updateZoom()
        camera.position.lerpVectors(start.position, end.position, zoom)
        camera.position.y += up
        camera.quaternion.slerpQuaternions(start.quaternion, end.quaternion, zoom)
      },
      stop() {
        timeline.kill()
        gsap.killTweensOf([state, exhaust.power])
        scene.remove(object)
        scene.background = null
        exhaust.points.geometry.dispose()
        rocketMesh.visible = true
      },
    }
  }

  function stopFlight() {
    if (!flight) return
    flight.stop()
    flight = undefined
    resetCamera()
    updateLights()
  }

  const clickables = [
    {
      object: rocketBox,
      enter() {
        rocketMesh.material.emissive.set('red')
        onAim()
      },
      leave: () => rocketMesh.material.emissive.set('black'),
      click: () => calmMotion.matches ? onSky() : startFlight(),
    },
    { object: cubeBox, click: () => cubeOn ? stopCube() : startCube() },
    {
      object: lamp,
      click() {
        if (cubeOn) return
        lampOn = !lampOn
        updateLights()
      },
    },
  ]

  // The room follows the mouse a little
  const tilt = { x: 0, y: 0 }
  function onMouseMove(event) {
    tilt.y = (event.clientX / innerWidth - 0.5) * 0.1
    tilt.x = (event.clientY / innerHeight - 0.5) * 0.1
  }

  // SCROLL: the room makes some space for the panels, and the gear turns
  let scroll
  let gearDirection = 0

  function setupScroll() {
    const scrollTrigger = { scroller: $('#page'), trigger: $('#spacer'), start: 'top top', scrub: 0.5 }

    scroll = gsap.matchMedia()
    scroll.add('(min-width: 640px)', () => {
      model.position.x = -0.45
      model.scale.setScalar(1)
      gsap.to(model.position, {
        x: () => innerWidth * 0.0055,
        scrollTrigger: { ...scrollTrigger, end: 'bottom bottom', invalidateOnRefresh: true },
      })
    })
    scroll.add('(max-width: 639px)', () => {
      model.position.x = -0.45
      model.scale.setScalar(0.6)
      gsap.to(model.scale, { x: 0.4, y: 0.4, z: 0.4, scrollTrigger: { ...scrollTrigger, end: 'bottom bottom' } })
    })
    scroll.add('all', () => {
      gsap.to({}, {
        scrollTrigger: {
          ...scrollTrigger,
          end: 'bottom top',
          onToggle: ({ isActive, direction }) => { gearDirection = isActive ? direction : 0 },
          onUpdate: ({ direction, isActive }) => { if (isActive) gearDirection = direction },
        },
      })
    })
  }

  let shadowsMoved = true
  let lastPlacement
  let visible = false
  watch('theme', (theme) => {
    lampOn = theme === 'dark'
    if (visible) stopCube()
    updateLights()
  })

  return {
    scene,
    camera,
    get clickables() { return flight ? [] : clickables },
    get shadowsMoved() { return shadowsMoved },
    stopFlight,

    skip() {
      if (flight) onSkip()
      return Boolean(flight)
    },

    show() {
      visible = true
      lastPlacement = undefined
      resetCamera()
      playScreens(screens)
      setupScroll()
      window.addEventListener('mousemove', onMouseMove)
    },

    hide() {
      visible = false
      stopCube()
      stopFlight()
      playScreens(null)
      scroll.revert()
      window.removeEventListener('mousemove', onMouseMove)
    },

    resize(width, height) {
      camera.left = -width / 2
      camera.right = width / 2
      camera.top = height / 2
      camera.bottom = -height / 2
      camera.updateProjectionMatrix()
      version.visible = width >= 1024
    },

    update(delta) {
      mixer.update(delta)
      if (flight) flight.update(delta)
      else {
        model.rotation.x = damp(model.rotation.x, tilt.x, 6, delta)
        model.rotation.y = damp(model.rotation.y, tilt.y, 6, delta)
      }
      gear.rotateY(gearDirection * 0.6 * delta)
      if (cubeOn && !calmMotion.matches) cube.rotation.y += 3 * delta

      // The small cube turns all the time, its shadow doesn't need to follow
      const { rotation, position, scale } = model
      const placement = [rotation.x, rotation.y, position.x, scale.x].map((value) => value.toFixed(4)).join()
      shadowsMoved = placement !== lastPlacement || gearDirection !== 0 || cubeOn || Boolean(flight)
      lastPlacement = placement
    },
  }
}

// Adds an invisible box around a mesh, to click it more easily. size: 1 is the size of the mesh.
function addClickBox(mesh, size) {
  const { boundingBox } = mesh.geometry
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(...boundingBox.getSize(new THREE.Vector3()).multiplyScalar(size)),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  boundingBox.getCenter(box.position)
  mesh.add(box)
  return box
}
