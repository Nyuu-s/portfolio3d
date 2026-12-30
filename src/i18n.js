import translations from './translations.json'
import { getAge } from './data/age'
import { get } from './store'

const values = { age: getAge() }

// t('About.section') -> the text in the current language
// t('Projects.page', { page: 1, count: 4 }) -> with values to put in it
export function t(key, more) {
  const text = key.split('.').reduce((node, name) => node?.[name], translations[get('lang')].translation)
  if (text === undefined) {
    console.warn(`No "${get('lang')}" translation for ${key}`)
    return key
  }
  return typeof text === 'string' ? text.replace(/{{(\w+)}}/g, (_, name) => ({ ...values, ...more })[name]) : text
}

// Fills the elements that have a data-t... attribute, see index.html
export function translate(root) {
  root.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t) })
  root.querySelectorAll('[data-t-html]').forEach((el) => { el.innerHTML = t(el.dataset.tHtml) })
  root.querySelectorAll('[data-t-label]').forEach((el) => {
    el.ariaLabel = t(el.dataset.tLabel)
    el.title = el.ariaLabel
  })
}
