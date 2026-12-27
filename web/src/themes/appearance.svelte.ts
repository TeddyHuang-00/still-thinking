import { defaultTheme, isTheme, themes, type ThemeId } from '.'
import { speech } from '../text/speech.svelte'
import type { Scheme, Theme } from './types'
import { cssVariables } from './variables'

const THEME_KEY = 'still-thinking:theme'

/** Where the choice of a palette is kept, for each theme on its own. */
const modeKey = (theme: string) =>
  theme === defaultTheme ? 'still-thinking:mode' : `still-thinking:mode:${theme}`

/** The theme in use, and which of its palettes. */
class Appearance {
  theme = $state.raw<Theme>()
  #device = $state<Scheme>('light')
  #chosen = $state<string>()

  /** Up to the theme until the player picks one. */
  mode = $derived(this.#chosen ?? this.theme?.usual(this.#device) ?? '')
  palette = $derived(this.theme?.palettes[this.mode])
  /** The wording of the theme in the language in use. */
  terms = $derived(this.theme!.terms[speech.language])

  /** Starts with the theme that the player chose, or with the one that is asked for. */
  async start(wanted: string | null) {
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const follow = () => (this.#device = dark.matches ? 'dark' : 'light')
    dark.addEventListener('change', follow)
    follow()

    const chosen = wanted ?? localStorage.getItem(THEME_KEY)
    const id = isTheme(chosen) ? chosen : defaultTheme
    // Without a connection, any theme that is there will do.
    await this.#wear(id).catch(() => this.#wear(defaultTheme))
  }

  /** Changes to another theme for good. */
  async wear(id: ThemeId) {
    await this.#wear(id)
    localStorage.setItem(THEME_KEY, id)
  }

  async #wear(id: ThemeId) {
    const theme: Theme = await themes[id]()
    const saved = localStorage.getItem(modeKey(id))
    this.#chosen = saved !== null && saved in theme.palettes ? saved : undefined
    this.theme = theme
  }

  choose(mode: string) {
    this.#chosen = mode
    localStorage.setItem(modeKey(this.theme!.id), mode)
  }

  /** Puts the theme's tokens on the page. Call from an effect. */
  apply() {
    if (!this.theme) return
    const root = document.documentElement
    for (const [name, value] of Object.entries(cssVariables(this.theme, this.mode))) {
      root.style.setProperty(name, value)
    }
    const { scheme, background } = this.palette!
    root.style.colorScheme = scheme
    root.dataset.theme = this.theme.id
    root.dataset.mode = this.mode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
  }
}

export const appearance = new Appearance()
