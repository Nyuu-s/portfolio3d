// "/" -> home, "/projects" -> projects, "/projects/coib" -> project with id "coib"
export function currentRoute() {
  const path = location.pathname.replace(/(.)\/$/, '$1')
  if (path === '/') return { name: 'home' }
  if (path === '/projects') return { name: 'projects' }
  const id = path.match(/^\/projects\/([^/]+)$/)?.[1]
  return id ? { name: 'project', id } : { name: 'not-found' }
}

let onChange

export function startRouter(callback) {
  onChange = callback
  window.addEventListener('popstate', () => onChange(currentRoute()))

  // Links to our own pages don't reload the site
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="/"]:not([target])')
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    navigate(link.pathname)
  })

  onChange(currentRoute())
}

export function navigate(path) {
  if (path === location.pathname) return
  history.pushState(null, '', path)
  onChange(currentRoute())
}
