import { mount } from 'svelte'
import './app.css'
import { engine } from './engine/client.svelte'
import { keepFiles } from './offline'
import { session } from './preferences'
import { renew } from './renew'
import Root from './Root.svelte'
import { sound } from './sound/sound.svelte'
import { speech } from './text/speech.svelte'
import { appearance } from './themes/appearance.svelte'
import { update } from './ui/update.svelte'

// Some part of the game didn't arrive.
addEventListener('vite:preloadError', () => {
  // Reloading a game that only lives in memory would lose it.
  if (engine.saving) void renew().catch(() => {})
})

declare global {
  interface Window {
    /** Whether the page is about to start over, because a part of it is missing. */
    stuck?: boolean
  }
}

function begin() {
  engine.start()
  sound.start()
  update.start()
  const words = speech.start()
  // `?theme=` lets the tests run the game in any theme, even in one that isn't offered.
  const dressed = appearance.start(new URLSearchParams(location.search).get('theme'))
  // The theme has a say in the words.
  Promise.all([dressed, words]).then(
    () => {
      mount(Root, { target: document.getElementById('app')! })
      document.getElementById('wait')?.remove()
      session.set('still-thinking:tries', null)
    },
    // Even without the game, the page knows what to do.
    () => dispatchEvent(new Event('stuck')),
  )
}

if (!window.stuck) begin()

// Not while the game is still arriving.
if (import.meta.env.PROD) {
  addEventListener('load', () => setTimeout(() => keepFiles().catch(() => {}), 3000))
}
