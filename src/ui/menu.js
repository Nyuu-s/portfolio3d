import gsap from 'gsap'
import { $, $$ } from '../dom'
import { get, set, watch } from '../store'

const menu = $('#menu')
const button = $('#menu-button')
const items = [...$('#menu-items').children]

const isPhone = () => matchMedia('(max-width: 639px)').matches

function toggleMenu(open) {
  if (open === menu.classList.contains('open')) return
  menu.classList.toggle('open', open)
  button.ariaExpanded = open

  // From the left on a wide screen, from the top on a phone
  const hidden = isPhone() ? { autoAlpha: 0, x: 0, y: -50 } : { autoAlpha: 0, x: -50, y: 0 }
  const visible = { autoAlpha: 1, x: 0, y: 0 }
  gsap.fromTo(items, open ? hidden : visible, {
    ...(open ? visible : hidden),
    duration: 0.5, stagger: 0.1, ease: 'power2.inOut', overwrite: true,
  })
}

export function setupMenu(goTo) {
  gsap.set(items, { autoAlpha: 0 })

  button.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')))
  button.addEventListener('mouseenter', () => gsap.to(button, { scale: 1.2, ease: 'back' }))
  button.addEventListener('mouseleave', () => gsap.to(button, { scale: 1, ease: 'back' }))

  // <button data-go="/" data-section="cv">, in the menu and in the About panel
  $$('[data-go]').forEach((el) => el.addEventListener('click', () => {
    // On phones the open menu covers the page
    if (isPhone()) toggleMenu(false)
    goTo(el.dataset.go, el.dataset.section)
  }))

  $('#language').addEventListener('click', () => set('lang', get('lang') === 'en' ? 'fr' : 'en'))
  watch('lang', (lang) => { $('#language img').src = `/images/${lang === 'en' ? 'uk' : 'fr'}.png` })

  $('#theme').addEventListener('click', () => set('theme', get('theme') === 'dark' ? 'light' : 'dark'))
  watch('theme', (theme) => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    $('#theme').ariaChecked = theme === 'dark'
  })
}

// Everything but the room is on a black background, whatever the theme is
export const setMenuOnBlack = (onBlack) => menu.classList.toggle('on-black', onBlack)
