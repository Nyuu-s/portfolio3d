import gsap from 'gsap'
import * as THREE from 'three'
import { projectTexts, tagColor, tagLabel, tags } from '../data/projects'
import { createText, disposeText } from './text'

const DISTANCE = 10 // between the center of the earth and the pages
const CARD = { width: 3, height: 2, stepX: 3.5, stepY: 2.5 }
const CARD_COLOR = [15 / 255, 15 / 255, 15 / 255]
const CARD_HOVER_COLOR = [0, 0.2, 0]
const QUARTER = Math.PI / 2
const TURN_DURATION = 1.3

// The 4 sides of the earth, seen from above:
//
//            2
//         3  o  1        A side is 0, 1, 2 or 3.  "side + 1" is on the right of someone
//            0           who looks at "side", "side + 3" is on the left.
//
const toSide = (number) => ((number % 4) + 4) % 4

// Pages of projects around the earth, one on each side, 4 at most.
// The next page is on the left of the current one, the previous page on its right: when the ring
// turns to the right, the next page arrives in front.
export function createRing({ camera, onOpen, onTurn }) {
  const group = new THREE.Group()
  const panes = new Map() // side -> { page, group, cards }

  let pages = []
  let columns = 3
  let current = 0 // page in front of the camera
  let side = 0 // side of the current page
  let turning = false
  let roaming = false

  const ring = {
    group,
    onChange: () => {},
    get side() { return side },
    // With some space for the arrows
    get width() { return columns === 2 ? 9.4 : 13 },
    frontCards: () => panes.get(side)?.cards ?? [],
    otherPanes: () => [...panes.entries()].filter(([key]) => key !== side).map(([, pane]) => pane.group),

    // The cards that show their front to the camera, not the ones hidden behind the earth
    get clickables() {
      if (turning) return []
      const direction = camera.position.clone().setY(0).normalize()
      const isFacing = ({ group: { rotation } }) => direction.x * Math.sin(rotation.y) + direction.z * Math.cos(rotation.y) > 0.25
      return [...panes.values()].filter(isFacing).flatMap(({ clickables }) => clickables)
    },

    // pages: lists of projects
    setPages(newPages) {
      pages = newPages
      rebuild()
    },

    // To call before setPages
    goToFirstPage() {
      current = 0
      onTurn(side)
    },

    setColumns(count) {
      if (count === columns) return
      columns = count
      rebuild()
    },

    // Puts the current page on the side 0
    reset() {
      side = 0
      rebuild()
    },

    // step: 1 for the next page, -1 for the previous one
    turn(step) {
      if (turning || roaming || !pages[current + step]) return
      turning = true
      onTurn(side) // the camera may have looked at the page from an angle

      const back = toSide(side + 2)
      hide(panes.get(back))
      panes.delete(back)

      const moved = [...panes.entries()]
      panes.clear()
      for (const [from, pane] of moved) panes.set(toSide(from + step), pane)
      current += step

      // It arrives from the back, where the other one disappeared
      const arrival = toSide(side - step)
      const newPage = current + step
      if (pages[newPage]) {
        const pane = createPane(newPage, back)
        panes.set(arrival, pane)
        appear(pane, 0.3)
      }

      const rotations = [...panes.values()].map(({ group: { rotation } }) => rotation)
      gsap.to(rotations, {
        y: `+=${step * QUARTER}`, duration: TURN_DURATION, ease: 'power2.inOut',
        onComplete() {
          turning = false
          notify()
        },
      })
      notify()
    },

    // To call on each frame when the visitor controls the camera
    watchCamera(delta) {
      const speed = camera.position.distanceTo(lastPosition) / delta
      lastPosition.copy(camera.position)
      stillFor = speed < 1.5 ? stillFor + delta : 0

      if (!roaming && camera.position.distanceTo(restPosition) > 0.5) {
        roaming = true
        notify()
      } else if (roaming && stillFor > 0.15) {
        roaming = false
        restPosition.copy(camera.position)
        lookAround()
        notify()
      }
    },

    // The camera was moved by us, not by the visitor
    ignoreCamera() {
      lastPosition.copy(camera.position)
      restPosition.copy(camera.position)
      if (!roaming) return
      roaming = false
      notify()
    },
  }

  const lastPosition = new THREE.Vector3() // on the previous frame
  const restPosition = new THREE.Vector3() // when it stopped
  let stillFor = 0

  const notify = () => ring.onChange({ page: current, count: pages.length, moving: turning || roaming })

  // The camera stopped: the page it looks at becomes the current one
  function lookAround() {
    const facing = toSide(Math.round(Math.atan2(camera.position.x, camera.position.z) / QUARTER))
    const pane = panes.get(facing)
    // Nothing on this side: the current page stays the same, the camera will go back to it
    if (!pane || facing === side) return
    side = facing
    current = pane.page
    fillSides()
  }

  // Which page should be on each side, around the current one
  function pageFor(target) {
    switch (toSide(target - side)) {
      case 0: return current
      case 1: return current - 1
      case 3: return current + 1
      default: {
        // At the back, 2 pages further in a direction or the other: keep the one that is already there
        const page = panes.get(target)?.page
        if (pages[page] && Math.abs(page - current) === 2) return page
        return pages[current + 2] ? current + 2 : current - 2
      }
    }
  }

  function fillSides(animated = true) {
    for (const target of [0, 1, 2, 3]) {
      const page = pageFor(target)
      const pane = panes.get(target)
      if (pane?.page === page) continue
      if (pane) hide(pane)
      panes.delete(target)
      if (!pages[page]) continue
      const newPane = createPane(page, target)
      panes.set(target, newPane)
      if (animated) appear(newPane)
    }
  }

  function rebuild() {
    for (const { rotation } of group.children) gsap.killTweensOf(rotation)
    for (const pane of [...group.children]) dispose(pane)
    panes.clear()
    turning = false
    current = Math.max(0, Math.min(current, pages.length - 1))
    fillSides(false)
    notify()
  }

  // A page grows out of the earth, and goes back into it
  const appear = (pane, delay = 0) => gsap.from(pane.group.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.8, delay, ease: 'power2.out' })
  function hide(pane) {
    if (!pane) return
    gsap.to(pane.group.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.5, ease: 'power2.in', overwrite: true, onComplete: () => dispose(pane.group) })
  }

  function dispose(paneGroup) {
    gsap.killTweensOf(paneGroup.scale)
    for (const card of paneGroup.children) {
      gsap.killTweensOf([card.position, card.rotation, card.scale])
      disposeText(card.children[0])
      card.geometry.dispose()
      card.material.dispose()
    }
    paneGroup.clear()
    paneGroup.removeFromParent()
  }

  function createPane(page, paneSide) {
    const paneGroup = new THREE.Group()
    paneGroup.rotation.y = paneSide * QUARTER
    group.add(paneGroup)

    const rows = Math.ceil(6 / columns)
    const clickables = pages[page].map((project, i) => {
      const column = i % columns
      const row = Math.floor(i / columns)
      // With 3 columns, the outer ones are turned around the earth
      const curve = columns === 3 ? column - 1 : 0
      const card = createCard(project)
      card.position.set((column - (columns - 1) / 2) * CARD.stepX, ((rows - 1) / 2 - row) * CARD.stepY, DISTANCE - 0.6 * Math.abs(curve))
      card.rotation.y = curve * 0.35
      paneGroup.add(card)
      return createClickable(card, project)
    })

    return { page, group: paneGroup, clickables, cards: paneGroup.children }
  }

  function createClickable(card, project) {
    const home = { ...card.position, rotationY: card.rotation.y }
    return {
      object: card,
      enter() {
        card.material.color.setRGB(...CARD_HOVER_COLOR)
        gsap.killTweensOf(card.rotation)
        gsap.to(card.position, { z: home.z + 0.5, overwrite: true })
      },
      // The card leans to the mouse
      move(point) {
        const local = card.parent?.worldToLocal(point.clone())
        if (!local) return
        card.rotation.x = (card.position.y - local.y) * 0.1
        card.rotation.y = home.rotationY + (local.x - card.position.x) * 0.1
      },
      leave() {
        card.material.color.setRGB(...CARD_COLOR)
        gsap.to(card.position, { z: home.z, overwrite: true })
        gsap.to(card.rotation, { x: 0, y: home.rotationY, overwrite: true })
      },
      click: () => onOpen(project.slug),
    }
  }

  return ring
}

function createCard(project) {
  const card = new THREE.Mesh(
    new THREE.PlaneGeometry(CARD.width, CARD.height),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: new THREE.Color(...CARD_COLOR) }),
  )
  // Languages and types only, the other tags are on the page of the project
  const mainTags = project.tags.filter((tag) => ['language', 'kind'].includes(tags[tag].family))
  const text = createText(CARD.width, CARD.height, [
    { size: 0.36, parts: [{ text: projectTexts(project).title, color: '#bbb' }] },
    { size: 0.24, parts: mainTags.map((tag, i) => ({ text: (i ? '   ' : '') + tagLabel(tag), color: tagColor(tag) })) },
  ])
  text.position.z = 0.05
  // Also readable from the other side of the earth
  const backText = text.clone()
  backText.position.z = -0.05
  backText.rotation.y = Math.PI
  card.add(text, backText)
  return card
}
