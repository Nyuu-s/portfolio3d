// The projects come from portfolio2d: "npm run sync" writes everything that is in ./synced.
// fr.json and fr/ have the french version of the texts, what is missing there is shown in english.
import { get } from '../store'
import french from './fr.json'
import { families, projects, statuses, tags } from './synced/projects.json'

export { families, projects, tags }

// One small file for each project and language, only downloaded when the project is opened
const pages = import.meta.glob('./synced/*/*.html', { query: '?raw', import: 'default' })

const translated = (kind, key) => get('lang') === 'fr' ? french[kind][key] : undefined

export const familyLabel = (key) => translated('families', key) ?? families[key].label
export const tagLabel = (key) => translated('tags', key) ?? tags[key].label
export const tagColor = (key) => families[tags[key].family].color
export const projectStatus = ({ status }) => ({ label: translated('statuses', status) ?? statuses[status].label, color: statuses[status].color })

// { title, summary }
export const projectTexts = ({ slug, title, summary }) => ({ title, summary, ...translated('projects', slug) })

// { html, lang }, or nothing if the project has no text
export async function loadProjectPage({ slug }) {
  for (const lang of [get('lang'), 'en']) {
    const load = pages[`./synced/${lang}/${slug}.html`]
    if (load) return { html: await load(), lang }
  }
}
