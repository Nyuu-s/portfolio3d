import { families, familyLabel, projects, tagColor, tagLabel, tags } from '../data/projects'
import { $, html } from '../dom'
import { t } from '../i18n'

const PAGE_SIZE = 6

// The buttons around the projects: filters and pages.
// The projects themselves are drawn by the ring, see scene/ring.js
export function createGrid(ring) {
  let family = '' // the one whose tags are shown
  let filter = '' // a tag, or nothing for all the projects

  function update() {
    const visible = projects.filter((project) => !filter || project.tags.includes(filter))
    const pages = []
    for (let i = 0; i < visible.length; i += PAGE_SIZE) pages.push(visible.slice(i, i + PAGE_SIZE))
    ring.setPages(pages)
    renderFilters()
  }

  function renderFilters() {
    const button = (label, active, className, onClick) => {
      const el = html(`<button class="${className} ${active ? 'underline' : ''}" aria-pressed="${active}">${label}</button>`)
      el.addEventListener('click', onClick)
      return el
    }

    $('#families').replaceChildren(...Object.keys(families).map((name) =>
      button(familyLabel(name), family === name, 'text-lg', () => {
        // Closing the tags also removes the filter
        family = family === name ? '' : name
        const wasFiltered = Boolean(filter)
        filter = ''
        if (wasFiltered) ring.goToFirstPage()
        update()
      })))

    $('#tags').replaceChildren(...Object.keys(tags)
      .filter((tag) => tags[tag].family === family && projects.some((project) => project.tags.includes(tag)))
      .map((tag) => {
        const el = button(tagLabel(tag), filter === tag, 'text-sm', () => {
          filter = filter === tag ? '' : tag
          ring.goToFirstPage()
          update()
        })
        el.style.color = tagColor(tag)
        return el
      }))
  }

  const previous = $('#previous-page')
  const next = $('#next-page')
  previous.addEventListener('click', () => ring.turn(-1))
  next.addEventListener('click', () => ring.turn(1))
  window.addEventListener('keydown', ({ key }) => {
    if ($('#grid-controls').hidden) return
    if (key === 'ArrowLeft') ring.turn(-1)
    if (key === 'ArrowRight') ring.turn(1)
  })

  // Called by the ring: page in front of the camera, number of pages, and if something is moving
  ring.onChange = ({ page, count, moving }) => {
    previous.hidden = page <= 0
    next.hidden = page >= count - 1
    previous.disabled = next.disabled = moving
    $('#page-number').textContent = count > 1 ? t('Projects.page', { page: page + 1, count }) : ''
  }

  return { update }
}
