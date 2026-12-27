export const $ = (selector, root = document) => root.querySelector(selector)
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]

// Makes an element from html. Only for our own texts, never for something typed by a visitor.
export function html(code) {
  const template = document.createElement('template')
  template.innerHTML = code.trim()
  return template.content.firstElementChild
}

export const icon = (name, size = 'w-5 h-5') => `<svg class="${size}"><use href="/icons.svg#${name}" /></svg>`
