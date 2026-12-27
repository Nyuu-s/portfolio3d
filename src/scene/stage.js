import * as THREE from 'three'

// Owns the canvas: renders one "world" at a time (the room or the space), and tells it
// what the mouse is doing. A world is an object with:
//   scene, camera
//   clickables   list of { object, enter, leave, move, click }, all the functions are optional
//   show(), hide(), resize(width, height), update(delta)
export function createStage({ container, canvas, surfaces }) {
  // Throws when WebGL is not available
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = THREE.CineonToneMapping
  renderer.shadowMap.enabled = true

  const timer = new THREE.Timer()
  timer.connect(document) // no big jump when coming back to the tab
  let world

  function resize() {
    const { clientWidth: width, clientHeight: height } = container
    renderer.setSize(width, height, false)
    world?.resize(width, height)
  }
  window.addEventListener('resize', resize)

  // MOUSE
  const raycaster = new THREE.Raycaster()
  const mouse = new THREE.Vector2()
  let mouseMoved = false
  let hovered

  // The clickable object under the mouse
  function pick(event) {
    // Not through the menu, the panels...
    if (!world || !surfaces.includes(event.target)) return
    mouse.set((event.clientX / container.clientWidth) * 2 - 1, 1 - (event.clientY / container.clientHeight) * 2)
    raycaster.setFromCamera(mouse, world.camera)

    const objects = world.clickables.map(({ object }) => object)
    const hit = raycaster.intersectObjects(objects, false)[0]
    return hit && { ...world.clickables[objects.indexOf(hit.object)], point: hit.point }
  }

  function hover(target) {
    if (target?.object !== hovered?.object) {
      hovered?.leave?.()
      target?.enter?.()
      document.body.style.cursor = target ? 'pointer' : ''
    }
    hovered = target
    hovered?.move?.(hovered.point)
  }

  let lastMove
  container.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return
    lastMove = event
    mouseMoved = true
  })
  container.addEventListener('pointerleave', () => hover(undefined))

  let pressed
  container.addEventListener('pointerdown', (event) => { pressed = event }, true)
  container.addEventListener('click', (event) => {
    // Turning around the earth is not a click
    const distance = pressed ? Math.hypot(event.clientX - pressed.clientX, event.clientY - pressed.clientY) : 0
    if (distance < 6) pick(event)?.click?.()
  })

  renderer.setAnimationLoop((time) => {
    timer.update(time)
    if (!world) return
    if (mouseMoved) hover(pick(lastMove))
    mouseMoved = false
    world.update(timer.getDelta())
    renderer.render(world.scene, world.camera)
  })

  return {
    setWorld(newWorld) {
      if (newWorld === world) return
      hover(undefined)
      world?.hide()
      world = newWorld
      if (!world) return renderer.clear()
      resize()
      world.show()
    },
    // To call when objects appear or disappear under the mouse
    resetHover: () => hover(undefined),
  }
}
