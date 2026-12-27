import { mount } from 'svelte'
import './app.css'
import { engine } from './engine/client.svelte'
import Root from './Root.svelte'
import { sound } from './sound/sound.svelte'
import { speech } from './text/speech.svelte'
import { appearance } from './themes/appearance.svelte'

engine.start()
sound.start()
// `?theme=` lets the tests run the game in a theme that isn't offered.
appearance.load(new URLSearchParams(location.search).get('theme'))
speech.start().then(() => mount(Root, { target: document.getElementById('app')! }))
