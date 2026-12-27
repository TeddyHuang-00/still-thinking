import { mount } from 'svelte'
import './app.css'
import { engine } from './engine/client.svelte'
import { renew } from './renew'
import Root from './Root.svelte'
import { sound } from './sound/sound.svelte'
import { speech } from './text/speech.svelte'
import { appearance } from './themes/appearance.svelte'

// Some part of the game didn't arrive.
addEventListener('vite:preloadError', () => renew().catch(() => {}))

engine.start()
sound.start()
// `?theme=` lets the tests run the game in any theme, even in one that isn't offered.
appearance.start(new URLSearchParams(location.search).get('theme'))
speech.start().then(() => mount(Root, { target: document.getElementById('app')! }))
