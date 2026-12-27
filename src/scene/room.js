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
import { createText } from './text'

const { damp } = THREE.MathUtils
const { PI } = Math

// Color and intensity of the lights for each theme
const LIGHTS = {
  light: { color: new THREE.Color(0xf2e9e4), ambient: 0.5 * PI },
  dark: { color: new THREE.Color(0x22223b), ambient: 2 * PI },
}
const LAMP_INTENSITY = PI
const BLACK = { r: 0, g: 0, b: 0 }
const rgb = ({ r, g, b }) => ({ r, g, b })

export async function createRoom({ onLaunch }) {
  const loader = new GLTFLoader()
  loader.setDRACOLoader(new DRACOLoader())
  const [{ scene: model, animations }] = await Promise.all([
    loader.loadAsync(roomFile),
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
  const rocket = model.getObjectByName('Rocketv2')
  const cube = model.getObjectByName('Cube099')
  const gear = model.getObjectByName('Cylinder007')
  const lamp = model.getObjectByName('MiniLampe').children.find(({ material }) => material.name === 'Material')
  const pcScreen = model.getObjectByName('screen001')
  const arcadeScreen = model.getObjectByName('arcadeScreen001')

  const rocketStart = rocket.position.clone()
  const cubeScale = cube.scale.clone()

  // The animation of the cube made in Blender
  const mixer = new THREE.AnimationMixer(model)
  mixer.clipAction(animations.find(({ name }) => name === 'Cube.099Action.001')).play()

  // SCREENS
  const createScreen = (file) => {
    const video = Object.assign(document.createElement('video'), { src: file, loop: true, muted: true, playsInline: true })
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
  const version = createText(2, 1, [{ text: __APP_VERSION__, size: 0.4, color: 'black' }])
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

  // The cube is hollow, this invisible box makes it easy to click
  const cubeBox = new THREE.Mesh(
    new THREE.BoxGeometry(...cube.geometry.boundingBox.getSize(new THREE.Vector3())),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  cube.add(cubeBox)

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

  // ROCKET: the camera goes under it, follows it, then the projects are shown
  let launch
  let followRocket = false
  const rocketView = new THREE.Camera()
  rocketView.position.set(-1.5, 5, 4)
  model.add(rocketView)

  function startRocket() {
    stopCube()
    rocket.material.emissive.set('black')

    rocketView.lookAt(rocket.getWorldPosition(new THREE.Vector3()))
    const { x, y, z } = rocketView.getWorldPosition(new THREE.Vector3())
    const start = camera.quaternion.clone()
    const end = rocketView.getWorldQuaternion(new THREE.Quaternion())
    const turn = { progress: 0 }

    launch = gsap.timeline({ onComplete: onLaunch })
      .to(camera.position, { x, y, z, duration: 3 })
      .to(turn, { progress: 1, duration: 3, onUpdate: () => camera.quaternion.slerpQuaternions(start, end, turn.progress) }, '<')
      .to(view, { pixel: PIXEL * 0.13, duration: 3, onUpdate: updateZoom, onComplete: () => { followRocket = true } }, '<')
      .to(camera.position, { y: 10, duration: 7 })
      .to(rocket.position, { y: 50, duration: 7, onComplete: () => { followRocket = false } }, '<')
      .to(rocket.position, { y: 100, duration: 1 })
  }

  function stopRocket() {
    launch?.kill()
    launch = undefined
    followRocket = false
    rocket.position.copy(rocketStart)
    resetCamera()
  }

  const clickables = [
    {
      object: rocket,
      enter: () => { if (!launch) rocket.material.emissive.set('red') },
      leave: () => rocket.material.emissive.set('black'),
      click: () => launch ? stopRocket() : startRocket(),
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

  let visible = false
  watch('theme', (theme) => {
    lampOn = theme === 'dark'
    if (visible) stopCube()
    updateLights()
  })

  return {
    scene,
    camera,
    clickables,

    show() {
      visible = true
      resetCamera()
      playScreens(screens)
      setupScroll()
      window.addEventListener('mousemove', onMouseMove)
    },

    hide() {
      visible = false
      stopCube()
      stopRocket()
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
      if (followRocket) {
        camera.lookAt(rocket.getWorldPosition(new THREE.Vector3()))
      } else {
        model.rotation.x = damp(model.rotation.x, tilt.x, 6, delta)
        model.rotation.y = damp(model.rotation.y, tilt.y, 6, delta)
      }
      gear.rotateY(gearDirection * 0.6 * delta)
      if (cubeOn && !calmMotion.matches) cube.rotation.y += 3 * delta
    },
  }
}
