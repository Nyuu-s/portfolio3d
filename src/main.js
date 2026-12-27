import { DefaultLoadingManager } from 'three'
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

// The two 3D worlds, downloaded the first time they are needed
const worlds = {
  room: once(() => import('./scene/room').then(({ createRoom }) => createRoom({
    onLaunch: () => navigate('/projects'),
  }))),
  space: once(() => import('./scene/space').then(async ({ createSpace }) => {
    const space = await createSpace({ canvas, onOpen: (id) => navigate(`/projects/${id}`) })
    grid = createGrid((projects, columns) => {
      stage.resetHover()
      space.setProjects(projects, columns)
    })
    const resizeGrid = () => grid.resize(app.clientWidth, app.clientHeight)
    window.addEventListener('resize', resizeGrid)
    resizeGrid()
    grid.update()
    return space
  })),
}
let grid

async function showWorld(name) {
  if (!stage) return
  stage.resetHover()
  const loader = $('#loader')
  loader.hidden = false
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
  }
  loader.hidden = true
}

const worldOf = (route) => route.name === 'home' ? 'room' : 'space'

function showPage(route) {
  const isHome = route.name === 'home'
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
  if (path === '/') scrollToSection(section)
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

DefaultLoadingManager.onProgress = (_, loaded, total) => {
  $('#progress').textContent = Math.round((loaded / total) * 100)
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
