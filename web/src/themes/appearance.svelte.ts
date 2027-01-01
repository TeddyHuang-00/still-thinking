import {
  defaultTheme,
  isTheme,
  offered,
  RANDOM,
  themes,
  type Choice,
  type Offered,
  type ThemeId,
} from '.'
import { local } from '../preferences'
import { menuWords } from '../text/menu'
import { speech } from '../text/speech.svelte'
import { ahead } from './ahead'
import { fits, marks, type Value } from './options'
import type { Names, Scheme, Theme } from './types'
import { cssVariables } from './variables'

const THEME_KEY = 'still-thinking:theme'
/** What chance has picked, so that it picks something else next time. */
const PICKED_KEY = 'still-thinking:picked'

/** What `index.html` shows until the game is there. */
const GROUND_KEY = 'still-thinking:ground'

/** Where the choice of a palette is kept, for each theme on its own. */
const modeKey = (theme: string) =>
  theme === defaultTheme ? 'still-thinking:mode' : `still-thinking:mode:${theme}`

const optionsKey = (theme: string) => `still-thinking:options:${theme}`

/** What the player changed about a theme, as far as it still makes sense. */
function kept({ id, options = {} }: Theme): Record<string, Value> {
  try {
    const saved: Record<string, unknown> = JSON.parse(local.get(optionsKey(id)) ?? '{}')
    return Object.fromEntries(
      Object.entries(saved).filter(
        (entry): entry is [string, Value] =>
          Object.hasOwn(options, entry[0]) && fits(options[entry[0]]!, entry[1]),
      ),
    )
  } catch {
    return {}
  }
}

/** Whether a theme goes without the words of the trade. Its option for that is `words`. */
const plain = ({ options = {} }: Theme, changed: Record<string, Value>) =>
  (changed.words ?? options.words?.usual()) === true

/** Any theme but the one before. */
function pick(before = local.get(PICKED_KEY)): ThemeId {
  const others = offered.filter((id) => id !== before)
  const id = others[Math.floor(Math.random() * others.length)]!
  local.set(PICKED_KEY, id)
  return id
}

/** How long a page waits for the letters of its theme before it does without them. */
const LETTERS_MS = 1500

/**
 * Loads the fonts of a theme before they are needed, or words would move when they come.
 * Those for other scripts can be late, since their characters are as wide in any font.
 */
const loadLetters = () =>
  Promise.allSettled(
    [...document.fonts]
      .filter(({ unicodeRange }) => /^U\+0*(0|20)-/i.test(unicodeRange))
      .map((face) => face.load()),
  )

/** How much of the way it is to a theme itself. The rest goes to its files. */
const FIRST_STEP = 0.15
/** For how long the page says that a theme couldn't be fetched. */
const SAY_SO_MS = 5000

/** The theme in use, and which of its palettes. */
class Appearance {
  theme = $state.raw<Theme>()
  /** Whether chance picks the theme. */
  random = $state(false)
  /** How much has arrived of a theme that the player is waiting for, as a share. */
  fetching = $state<number>()
  /** Whether the last one didn't arrive. */
  failed = $state(false)
  wording = $state<'pending' | 'failed'>()
  #wish = {}
  #device = $state<Scheme>('light')
  #chosen = $state<string>()
  #changed = $state.raw<Record<string, Value>>({})
  /** What the theme before has left on the page. */
  #left: { data: string[]; variables: string[] } = { data: [], variables: [] }

  /** Up to the theme until the player picks one. */
  mode = $derived(this.#chosen ?? this.theme?.usual(this.#device) ?? '')
  palette = $derived.by(() => {
    const { palettes, styles, styledBy = 'style' } = this.theme ?? {}
    return ((styles && styles[String(this.option(styledBy))]) ?? palettes)?.[this.mode]
  })
  /** What can be changed about the theme is called. Only with the words of the menu. */
  names = $derived.by((): Names => {
    const looks: Record<string, Names> = menuWords.looks
    return looks[this.theme!.id] ?? { palettes: {} }
  })

  /** Starts with the theme that the player chose, or with the one that is asked for. */
  async start(wanted: string | null) {
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const follow = () => (this.#device = dark.matches ? 'dark' : 'light')
    dark.addEventListener('change', follow)
    follow()

    const chosen = wanted ?? local.get(THEME_KEY)
    this.random = chosen === RANDOM
    const id = this.random ? pick() : isTheme(chosen) ? chosen : defaultTheme
    // Without a connection, any theme that is there will do.
    const theme = await themes[id]().catch(() => themes[defaultTheme]())
    await this.#wear(theme)
    // This one looks much the same without its own, and nobody should wait on the first visit.
    if (this.theme!.id === defaultTheme) return
    await Promise.race([loadLetters(), new Promise((resolve) => setTimeout(resolve, LETTERS_MS))])
  }

  /**
   * Changes to another theme for good, once all of it is there. Chance may be told what
   * to start with. Without a connection, everything stays as it is.
   */
  async wear(choice: Choice, first?: Offered) {
    const wish = (this.#wish = {})
    const current = () => wish === this.#wish
    const id = choice === RANDOM ? (first ?? pick(this.theme!.id)) : choice
    // A superseded download must never leave the switch waiting.
    if (this.fetching !== undefined) this.wording = undefined
    this.failed = false
    this.fetching = 0
    try {
      const theme: Theme = await themes[id]()
      if (!current()) return
      this.fetching = FIRST_STEP
      const { language } = speech
      const changed = kept(theme)
      const option = (id: string) => changed[id] ?? theme.options![id]!.usual()
      await Promise.all([
        theme.letters?.[language]?.load?.(),
        ahead([...theme.files(option), ...(theme.letters?.[language]?.files ?? [])], (share) => {
          if (current()) this.fetching = FIRST_STEP + (1 - FIRST_STEP) * share
        }),
      ])
      // The player may have thought of another one in the meantime.
      await loadLetters()
      if (!current()) return
      await this.#wear(theme, current)
      if (!current()) return
    } catch {
      if (!current()) return
      this.failed = true
      setTimeout(() => current() && (this.failed = false), SAY_SO_MS)
      return
    } finally {
      if (current()) this.fetching = undefined
    }
    if (choice === RANDOM) local.set(PICKED_KEY, id)
    this.random = choice === RANDOM
    local.set(THEME_KEY, choice)
  }

  async #wear(theme: Theme, current = () => true) {
    const { id } = theme
    const saved = local.get(modeKey(id))
    const changed = kept(theme)
    // A saved theme can be available offline without its optional wording.
    await this.#wording(plain(theme, changed), current)
    if (!current()) return
    this.#chosen = saved !== null && Object.hasOwn(theme.palettes, saved) ? saved : undefined
    this.#changed = changed
    this.theme = theme
  }

  choose(mode: string) {
    this.#chosen = mode
    local.set(modeKey(this.theme!.id), mode)
  }

  /** The options that make a difference here and now. */
  get offered() {
    return Object.entries(this.theme!.options ?? {}).filter(
      ([, { offered }]) => offered?.(this.palette!) ?? true,
    )
  }

  /** What one of the theme's options is set to. */
  option(id: string): Value {
    if (id === 'words') return speech.plain
    return this.#changed[id] ?? this.theme!.options![id]!.usual()
  }

  /** Changes with anything that may change a colour. */
  get signature() {
    const options = Object.keys(this.theme!.options ?? {}).map((id) => this.option(id))
    return [this.theme!.id, this.mode, ...options].join()
  }

  async #wording(plain: boolean, current: () => boolean) {
    this.wording = 'pending'
    try {
      await speech.simplify(plain, current)
      if (current()) this.wording = undefined
    } catch {
      if (current()) this.wording = 'failed'
    }
  }

  async change(id: string, value: Value) {
    const theme = this.theme!
    if (id === 'words') {
      if (this.wording === 'pending') return
      await this.#wording(value === true, () => theme === this.theme)
      if (theme !== this.theme || speech.plain !== value) return
    }
    this.#changed = { ...this.#changed, [id]: value }
    local.set(optionsKey(theme.id), JSON.stringify(this.#changed))
  }

  /** Puts the theme's tokens on the page. Call from an effect. */
  apply() {
    if (!this.theme) return
    // The system has letters for those that don't arrive.
    this.theme.letters?.[speech.language]?.load?.().catch(() => {})
    const root = document.documentElement
    const tokens = cssVariables(this.theme, this.palette!, speech.language)
    for (const [name, value] of Object.entries(tokens)) root.style.setProperty(name, value)
    const { scheme, background, text } = this.palette!
    // For the moment before the next visit begins.
    local.set(GROUND_KEY, JSON.stringify([scheme, background, text]))
    root.style.colorScheme = scheme
    root.dataset.theme = this.theme.id
    root.dataset.mode = this.mode
    const { data, variables } = marks(this.theme.options ?? {}, (id) => this.option(id))
    for (const id of this.#left.data) if (!(id in data)) delete root.dataset[id]
    for (const name of this.#left.variables) {
      if (!(name in variables || name in tokens)) root.style.removeProperty(name)
    }
    Object.assign(root.dataset, data)
    for (const [name, value] of Object.entries(variables)) root.style.setProperty(name, value)
    const own = Object.keys(this.palette!.own ?? {})
    this.#left = { data: Object.keys(data), variables: [...Object.keys(variables), ...own] }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
  }
}

export const appearance = new Appearance()
