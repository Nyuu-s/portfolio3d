// The two choices of the visitor. They are kept when the page is reloaded.
const KEYS = { theme: 'ThemeMode', lang: 'Lang' }

// localStorage throws when cookies are blocked
const read = (name) => {
  try { return localStorage.getItem(KEYS[name]) } catch { return null }
}

const state = {
  theme: read('theme') ?? 'light',
  lang: read('lang') ?? (navigator.language?.startsWith('fr') ? 'fr' : 'en'),
}

const watchers = { theme: [], lang: [] }

export const get = (name) => state[name]

export function set(name, value) {
  state[name] = value
  try { localStorage.setItem(KEYS[name], value) } catch { /* not saved, not a problem */ }
  watchers[name].forEach((callback) => callback(value))
}

// Calls back now, then on every change
export function watch(name, callback) {
  watchers[name].push(callback)
  callback(state[name])
}
