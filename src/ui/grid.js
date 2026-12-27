import { categories, projects } from '../data/projects'
import { $, html } from '../dom'
import { t } from '../i18n'

const ROWS = 3

// Which projects are in the grid: filter and page. The grid itself is drawn in scene/space.js,
// this file only has the buttons around it.
export function createGrid(onChange) {
  let filter = '' // '', 'uni' or 'uni.m1'
  let page = 0
  let columns = 4
  let pages = []

  function update() {
    // 'uni' also has the projects of 'uni.m1'
    const visible = projects.filter(({ category }) => !filter || category === filter || category.startsWith(`${filter}.`))
    const size = columns * ROWS
    pages = Array.from({ length: Math.ceil(visible.length / size) }, (_, i) => visible.slice(i * size, (i + 1) * size))
    page = Math.min(page, pages.length - 1)

    $('#previous-page').hidden = page <= 0
    $('#next-page').hidden = page >= pages.length - 1
    renderFilters()
    onChange(pages[page] ?? [], columns)
  }

  function setFilter(category) {
    // A second click on the same filter removes it
    filter = filter === category ? '' : category
    page = 0
    update()
  }

  function renderFilters() {
    const button = (category, label, className) => {
      const el = html(`<button class="block text-left ${className} ${filter === category ? 'underline' : ''}" aria-pressed="${filter === category}">${t(`Projects.category.${label}`)}</button>`)
      el.addEventListener('click', () => setFilter(category))
      return el
    }

    $('#filters').replaceChildren(...Object.entries(categories)
      .filter(([name]) => projects.some(({ category }) => category.split('.')[0] === name))
      .map(([name, { color, sub }]) => {
        const group = html('<div class="mx-2"></div>')
        group.append(button(name, `${name}.default`, 'text-lg'))
        if (filter.split('.')[0] === name)
          group.append(...sub.map((subName) => {
            const el = button(`${name}.${subName}`, `${name}.${subName}`, 'text-xs')
            el.style.color = color
            return el
          }))
        return group
      }))
  }

  $('#previous-page').addEventListener('click', () => { page--; update() })
  $('#next-page').addEventListener('click', () => { page++; update() })

  return {
    update,
    // 2 columns when the screen is higher than wide
    resize(width, height) {
      const newColumns = width / height < 0.8 ? 2 : 4
      if (newColumns === columns) return
      columns = newColumns
      update()
    },
  }
}
