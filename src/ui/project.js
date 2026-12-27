import { projects } from '../data/projects'
import { html, icon } from '../dom'
import { t } from '../i18n'

const statusColors = {
  on: 'text-status-on',
  off: 'text-status-off',
  hiatus: 'text-status-hiatus',
  done: 'text-status-done',
}

// Html of one item of project.content
function renderItem(project, item) {
  const text = (name) => t(`Projects.${project.key}.${name}`)

  if (item.text) return `<div class="project-text">${text(item.text)}</div>`
  if (item.list) return `<ul class="ml-5">${text(item.list).map((line) => `<li class="p-2">${line}</li>`).join('')}</ul>`
  if (item.image) return `<img class="w-1/2" src="${item.image}" alt="${item.alt}">`
  if (item.youtube) return `<iframe class="w-2/3 aspect-video" src="https://www.youtube.com/embed/${item.youtube}" title="${item.title}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
  // Browsers only let a video start by itself if it is muted
  if (item.demo) return `<video class="w-2/3" src="${item.video}" autoplay muted playsinline loop></video>`
  return `<video class="w-full max-w-[1000px]" src="${item.video}" controls preload="metadata" playsinline loop></video>`
}

export function renderProject(id) {
  const project = projects.find((project) => project.id === id)
  if (!project) return renderNotFound()

  const { key, link, tech, status, content } = project
  const title = t(`Projects.${key}.title`)
  const linkIcon = link?.startsWith('https://github.com/') ? 'github' : 'link'

  return html(`
    <article class="project fixed inset-x-0 top-24 h-full pointer-events-auto">
      <div class="bg-black/95 h-3/4 w-3/4 mx-auto my-10 text-white overflow-auto">
        <div class="sticky top-0 h-0 flex justify-end z-10">
          <a href="/projects" aria-label="${t('Projects.back')}" title="${t('Projects.back')}" class="h-fit p-2 bg-black rounded-full hover:text-slate-400">${icon('close', 'w-[25px] h-[25px]')}</a>
        </div>
        <h1 class="px-10 mx-auto w-fit font-extrabold text-2xl">
          ${link ? `<a href="${link}" target="_blank" rel="noreferrer" class="flex items-center gap-5">${title} ${icon(linkIcon, 'w-6 h-6 shrink-0')}</a>` : title}
        </h1>
        <p class="m-5">${t(`Projects.${key}.shortDesc`)}</p>
        <p class="px-5">${t('Projects.lang')} ${tech}</p>
        <p class="px-5">Status: <span class="px-2 ${statusColors[status]}">${t(`Projects.status.${status}`)}</span></p>
        ${content.map((item) => renderItem(project, item)).join('')}
      </div>
    </article>`)
}

// Replaces the 3D grid when WebGL is not available
export function renderProjectList() {
  return html(`
    <ul class="pt-28 pb-10 w-3/4 mx-auto grid gap-5 sm:grid-cols-2 text-white pointer-events-auto">
      ${projects.map(({ id, key }) => `
        <li>
          <a href="/projects/${id}" class="block h-full p-5 border border-slate-600 rounded hover:bg-white/10">
            <span class="block text-lg font-bold">${t(`Projects.${key}.menutitle`)}</span>
            <span class="block text-sm text-slate-300">${t(`Projects.${key}.shortDesc`)}</span>
          </a>
        </li>`).join('')}
    </ul>`)
}

export function renderNotFound() {
  return html(`
    <div class="fixed inset-0 flex flex-col items-center justify-center gap-5 text-white">
      <h1 class="text-4xl font-bold">${t('NotFound.title')}</h1>
      <p>${t('NotFound.text')}</p>
      <a href="/projects" class="underline pointer-events-auto">${t('Projects.section')}</a>
    </div>`)
}
