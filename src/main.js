import { $ } from './dom'
import { translate } from './i18n'
import { startLotties } from './lottie'
import { currentRoute, navigate, startRouter } from './router'
import { createStage } from './scene/stage'
import { watch } from './store'
import { setupCv } from './ui/cv'
import { createGrid } from './ui/grid'
import { hideHome, scrollToSection, showHome } from './ui/home'
import { setMenuOnBlack, setupMenu } from './ui/menu'
import { renderNotFound, renderProject, renderProjectList } from './ui/project'

const app = $('#app')
const page = $('#page')
const canvas = $('#scene')

let stage
try {
  stage = createStage({ container: app, canvas, surfaces: [page, canvas] })
} catch (error) {
  console.error(error) // no WebGL: the rest of the site works without it
}

const setProgress = (progress) => { $('#progress').textContent = Math.round(progress * 100) }
const setFlying = (flying) => app.classList.toggle('flying', flying)

// The two 3D worlds, downloaded the first time they are needed
const worlds = {
  room: once(async () => {
    const { createRoom } = await import('./scene/room')
    const room = await createRoom({
      onProgress: setProgress,
      onAim: () => worlds.space().catch(() => {}), // so that space is ready at the end of the flight
      onLaunch() {
        setFlying(true)
        worlds.space().catch(() => {})
      },
      async onSky(rocketMesh) {
        const space = await worlds.space().catch(() => {}) // on error, showPage() deals with it
        if (currentRoute().name !== 'home') return
        if (space && rocketMesh) space.startFlight(rocketMesh)
        else setFlying(false)
        navigate('/projects')
      },
      onSkip() {
        setFlying(false)
        navigate('/projects')
      },
    })
    await stage.prepare(room)
    return room
  }),
  space: once(async () => {
    const { createSpace } = await import('./scene/space')
    const space = await createSpace({
      canvas,
      onProgress: setProgress,
      onOpen: (id) => navigate(`/projects/${id}`),
      onArrival: () => setFlying(false),
    })
    grid = createGrid((projects, columns) => {
      // Not while space is only being prepared: the mouse is still in the room
      if (worldOf(currentRoute()) === 'space') stage.resetHover()
      space.setProjects(projects, columns)
    })
    const resizeGrid = () => grid.resize(app.clientWidth, app.clientHeight)
    window.addEventListener('resize', resizeGrid)
    resizeGrid()
    grid.update()
    await stage.prepare(space)
    return space
  }),
}
let grid

async function showWorld(name) {
  const loader = $('#loader')
  if (!stage) return loader.classList.add('done')
  stage.resetHover()
  // Nothing to see if it is ready at once
  const timer = setTimeout(() => loader.classList.remove('done'), 50)
  try {
    const world = await worlds[name]()
    // The visitor may have changed page during the download
    if (worldOf(currentRoute()) !== name) return
    stage.setWorld(world)
    world.showGrid?.(currentRoute().name === 'projects')
    stage.resetHover()
  } catch (error) {
    console.error(error)
    stage.setWorld(undefined)
    app.classList.toggle('no-3d', name === 'room')
  } finally {
    clearTimeout(timer)
  }
  loader.classList.add('done')
}

const worldOf = (route) => route.name === 'home' ? 'room' : 'space'

function showPage(route) {
  const isHome = route.name === 'home'
  if (route.name !== 'projects') setFlying(false)
  isHome ? showHome() : hideHome()
  setMenuOnBlack(!isHome)
  renderContent(route)

  // On the projects the mouse turns the earth, on the other pages it scrolls
  page.classList.toggle('pointer-events-none', Boolean(stage) && route.name === 'projects')
  $('#grid-controls').hidden = !stage || route.name !== 'projects'
  // Without 3D there is no floor behind the home page
  app.classList.toggle('no-3d', !stage && isHome)

  showWorld(worldOf(route))
}

function renderContent(route) {
  $('#content').replaceChildren(...{
    'home': () => [],
    'projects': () => stage ? [] : [renderProjectList()],
    'project': () => [renderProject(route.id)],
    'not-found': () => [renderNotFound()],
  }[route.name]())
}

function goTo(path, section) {
  navigate(path)
  if (path !== '/') return
  // During the flight we are still on the home page
  if (app.classList.contains('flying')) {
    setFlying(false)
    worlds.room().then((room) => room.stopFlight())
  }
  scrollToSection(section)
}

// Runs a function only the first time, then gives the same result.
// Forgets it if it failed, to try again on the next visit.
function once(create) {
  let result
  return () => result ??= create().catch((error) => {
    result = undefined
    throw error
  })
}

startLotties(document)
setupMenu(goTo)
startRouter(showPage)
setupCv()

watch('lang', (lang) => {
  document.documentElement.lang = lang
  translate(document)
  renderContent(currentRoute())
  grid?.update()
})
