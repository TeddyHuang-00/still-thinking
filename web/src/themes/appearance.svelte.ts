import { defaultTheme, themes } from '.'
import { speech } from '../text/speech.svelte'
import type { Mode, Theme } from './types'
import { cssVariables } from './variables'

const STORAGE_KEY = 'still-thinking:mode'

/** The theme in use, and whether it is light or dark. */
class Appearance {
  theme = $state.raw<Theme>()
  #system = $state<Mode>('light')
  #chosen = $state<Mode>()

  /** Follows the device until the player picks one. */
  mode = $derived(this.#chosen ?? this.#system)
  /** The wording of the theme in the language in use. */
  terms = $derived(this.theme!.terms[speech.language])

  async load(id: string | null) {
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const follow = () => (this.#system = dark.matches ? 'dark' : 'light')
    dark.addEventListener('change', follow)
    follow()

    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') this.#chosen = saved

    const load = themes[id ?? defaultTheme] ?? themes[defaultTheme]!
    this.theme = await load()
  }

  choose(mode: Mode) {
    this.#chosen = mode
    localStorage.setItem(STORAGE_KEY, mode)
  }

  /** Puts the theme's tokens on the page. Call from an effect. */
  apply() {
    if (!this.theme) return
    const { style } = document.documentElement
    for (const [name, value] of Object.entries(cssVariables(this.theme, this.mode))) {
      style.setProperty(name, value)
    }
    style.colorScheme = this.mode
    const { background } = this.theme.palettes[this.mode]
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
  }
}

export const appearance = new Appearance()
