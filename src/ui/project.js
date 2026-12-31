import { loadProjectPage, projects, projectStatus, projectTexts, tagColor, tagLabel } from '../data/projects'
import { $, html, icon } from '../dom'
import { t } from '../i18n'
import { get } from '../store'

export function renderProject(slug) {
  const project = projects.find((project) => project.slug === slug)
  if (!project) return renderNotFound()

  const { link, tags } = project
  const { title, summary } = projectTexts(project)
  const status = projectStatus(project)

  const page = html(`
    <article class="fixed inset-x-0 top-24 h-full pointer-events-auto">
      <div class="bg-black/95 h-3/4 w-11/12 sm:w-3/4 mx-auto my-10 text-white overflow-auto">
        <div class="sticky top-0 h-0 flex justify-end z-10">
          <a href="/projects" aria-label="${t('Projects.back')}" title="${t('Projects.back')}" class="h-fit p-2 bg-black rounded-full hover:text-slate-400">${icon('close', 'w-[25px] h-[25px]')}</a>
        </div>
        <h1 class="px-10 mx-auto w-fit font-extrabold text-2xl">
          ${link ? `<a href="${link}" target="_blank" rel="noreferrer" class="flex items-center gap-5">${title} ${icon('github', 'w-6 h-6 shrink-0')}</a>` : title}
        </h1>
        <div class="mx-auto max-w-4xl p-5">
          <p class="mb-5 text-lg text-center">${summary}</p>
          <p>${t('Projects.lang')} ${tags.map((tag) => `<span style="color: ${tagColor(tag)}">${tagLabel(tag)}</span>`).join(' · ')}</p>
          <p>${t('Projects.status')} <span style="color: ${status.color}">${status.label}</span></p>
          <div class="project-text mt-8"></div>
        </div>
      </div>
    </article>`)

  loadProjectPage(project).then((text) => {
    if (!text) return
    const container = $('.project-text', page)
    container.innerHTML = text.html
    container.lang = text.lang
    loadVideosOnScroll(container)
    if (text.lang !== get('lang'))
      container.before(html(`<p class="mt-8 text-sm text-slate-400">${t('Projects.englishOnly')}</p>`))
  }).catch((error) => {
    console.error(error)
    showLoadError($('.project-text', page))
  })

  return page
}

// Without internet, or when the site was updated after the page was opened: the old files are not there anymore
function showLoadError(container) {
  const message = html(`
    <div class="text-center text-slate-300">
      <p>${t('Projects.loadError')}</p>
      <button class="text-sky-400 underline hover:text-blue-500">${t('Projects.reload')}</button>
    </div>`)
  $('button', message).addEventListener('click', () => location.reload())
  container.replaceChildren(message)
}

// Browsers download a good part of each video to show its first image: only do it for the ones we get close to
function loadVideosOnScroll(container) {
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue
      target.preload = 'metadata'
      observer.unobserve(target)
    }
  })
  container.querySelectorAll('video').forEach((video) => observer.observe(video))
}

// Replaces the 3D grid when WebGL is not available
export function renderProjectList() {
  return html(`
    <ul class="pt-28 pb-10 w-3/4 mx-auto grid gap-5 sm:grid-cols-2 text-white pointer-events-auto">
      ${projects.map((project) => {
        const { title, summary } = projectTexts(project)
        return `
        <li>
          <a href="/projects/${project.slug}" class="block h-full p-5 border border-slate-600 rounded hover:bg-white/10">
            <span class="block text-lg font-bold">${title}</span>
            <span class="block text-sm text-slate-300">${summary}</span>
          </a>
        </li>`
      }).join('')}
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
