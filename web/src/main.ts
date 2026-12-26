import { mount } from 'svelte'
import App from './App.svelte'
import './app.css'
import { engine } from './engine/client.svelte'
import { appearance } from './themes/appearance.svelte'

engine.start()
// `?theme=` lets the tests run the game in a theme that isn't offered.
appearance.load(new URLSearchParams(location.search).get('theme'))
mount(App, { target: document.getElementById('app')! })
