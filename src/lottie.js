import lottie from 'lottie-web/build/player/lottie_light'
import arrowDown from './assets/lotties/arrowDown.json'
import arrowUp from './assets/lotties/arrowUp.json'
import document from './assets/lotties/document.json'
import infinity from './assets/lotties/infinity.json'
import speech from './assets/lotties/speech.json'

const files = { arrowDown, arrowUp, document, infinity, speech }

// Plays an animation in each <... data-lottie="name">.
// The ones inside a button only play while the mouse is over it.
export function startLotties(root) {
  root.querySelectorAll('[data-lottie]').forEach((container) => {
    const button = container.closest('button')
    const animation = lottie.loadAnimation({
      container,
      animationData: files[container.dataset.lottie],
      autoplay: !button,
    })
    button?.addEventListener('mouseenter', () => animation.play())
    button?.addEventListener('mouseleave', () => animation.stop())
  })
}
