import gsap from 'gsap'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { $ } from '../dom'

gsap.registerPlugin(ScrollToPlugin, ScrollTrigger)

const page = $('#page')
const home = $('#home')

let context
let trigger

// The 3 panels arrive one after the other while the page is scrolled.
// They stay on the screen with "position: sticky": the "pin" of ScrollTrigger does it in JavaScript,
// always a little late compared to the scroll, and they jitter.
export function showHome() {
  if (context) return
  home.hidden = false
  page.scrollTop = 0

  context = gsap.context(() => {
    const timeline = gsap.timeline({ paused: true, onUpdate: () => onProgress(timeline.progress()) })

    timeline
      .from('#about', { xPercent: -100 })
      .to('#about', { borderTopRightRadius: 0 }, '<15%')
      .from('#about .panel-bar', { scaleY: 0 })
      .addLabel('about')

      .from('#cv', { yPercent: 100 })
      .to('#cv', { borderTopRightRadius: 0 }, '<10%')
      .from('#cv .panel-bar', { scaleY: 0 })
      .addLabel('cv')

      .from('#contact', { yPercent: -100 })
      .to('#contact', { borderBottomRightRadius: 0 }, '<15%')
      .from('#contact .panel-bar', { scaleY: 0 })
      .addLabel('contact')

    trigger = ScrollTrigger.create({
      animation: timeline,
      scroller: page,
      trigger: '#panels-track',
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
    })
  })
}

export function hideHome() {
  // Puts back everything that was changed by the animations
  context?.revert()
  context = undefined
  home.hidden = true
}

// section: about, cv, contact, or nothing for the top of the page
export function scrollToSection(section) {
  gsap.to(page, { scrollTo: section ? trigger.labelToScroll(section) : 0, duration: 2, overwrite: true })
}

function onProgress(progress) {
  // A panel can be scrolled only once it is in place, or it would catch the scroll of the page
  $('#about').classList.toggle('overflow-auto', progress > 0.16)
  $('#cv').classList.toggle('overflow-auto', progress > 0.48)
  $('#contact').classList.toggle('overflow-auto', progress > 0.82)

  $('#arrow-down').hidden = progress === 1
  $('#arrow-up').hidden = progress < 1
}
