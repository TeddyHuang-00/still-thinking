import { setText } from '.'
import { setAlbum } from './album'
import { en } from './en'
import { setLanguage } from './format'
import { setLater } from './later'
import { setMenuWords } from './menu'
import { setShellWords } from './shell'

export type Language = 'en' | 'zh'

/** Every language by its own name. */
export const languages: Record<Language, string> = { en: 'English', zh: '简体中文' }

/** What browsers call them. */
export const tags: Record<Language, string> = { en: 'en', zh: 'zh-CN' }

/**
 * All words by part. A part is fetched only when it is needed, and only in the
 * language of the player. To add a language, add its files here, and its terms to the
 * themes.
 */
const parts = {
  text: {
    // Always at hand, since something has to be.
    en: async () => () => setText(en),
    zh: () =>
      import('./zh').then(
        ({ zh }) =>
          () =>
            setText(zh),
      ),
  },
  later: {
    en: () =>
      import('./en-later').then(
        ({ en }) =>
          () =>
            setLater(en),
      ),
    zh: () =>
      import('./zh-later').then(
        ({ zh }) =>
          () =>
            setLater(zh),
      ),
  },
  album: {
    en: () =>
      import('./en-album').then(
        ({ en }) =>
          () =>
            setAlbum(en),
      ),
    zh: () =>
      import('./zh-album').then(
        ({ zh }) =>
          () =>
            setAlbum(zh),
      ),
  },
  menu: {
    en: () =>
      import('./en-menu').then(
        ({ en }) =>
          () =>
            setMenuWords(en),
      ),
    zh: () =>
      import('./zh-menu').then(
        ({ zh }) =>
          () =>
            setMenuWords(zh),
      ),
  },
  shell: {
    en: () =>
      import('./en-shell').then(
        ({ en }) =>
          () =>
            setShellWords(en),
      ),
    zh: () =>
      import('./zh-shell').then(
        ({ zh }) =>
          () =>
            setShellWords(zh),
      ),
  },
} satisfies Record<string, Record<Language, () => Promise<() => void>>>

type Part = keyof typeof parts

const STORAGE_KEY = 'still-thinking:language'

/** Picks the first language of the device that the game speaks. */
export function best(wanted: readonly string[]): Language {
  for (const tag of wanted) {
    const [language] = tag.toLowerCase().split('-')
    if (language && language in languages) return language as Language
  }
  return 'en'
}

/** The language in use. The page is drawn afresh when it changes. */
class Speech {
  language = $state<Language>('en')
  readonly #needed = new Set<Part>(['text'])

  /**
   * Speaks the language that the player chose, or that of the device. The page under
   * `zh/` is Chinese for everyone who hasn't chosen.
   */
  async start() {
    const chosen = localStorage.getItem(STORAGE_KEY)
    const page = document.documentElement.lang
    const wanted = page === 'en' ? navigator.languages : [page]
    const language = best(chosen ? [chosen] : wanted)
    // Without a connection, English has to do.
    await this.#speak(language).catch(() => {})
  }

  async choose(language: Language) {
    localStorage.setItem(STORAGE_KEY, language)
    await this.#speak(language)
  }

  /** Fetches the words of a part. */
  async need(part: Part) {
    this.#needed.add(part)
    const { language } = this
    const put = await parts[part][language]()
    // The language may have changed in the meantime.
    if (language === this.language) put()
    else await this.need(part)
  }

  async #speak(language: Language) {
    const fetched = [...this.#needed].map((part) => parts[part][language]())
    for (const put of await Promise.all(fetched)) put()
    setLanguage(language)
    document.documentElement.lang = tags[language]
    this.language = language
  }
}

export const speech = new Speech()

/** Fetches something together with the words of the menu. */
export const withMenu = <Module>(fetched: Promise<Module>) =>
  Promise.all([fetched, speech.need('menu')]).then(([module]) => module)

/** Fetches something together with the words of the album. */
export const withAlbum = <Module>(fetched: Promise<Module>) =>
  Promise.all([fetched, speech.need('album')]).then(([module]) => module)
