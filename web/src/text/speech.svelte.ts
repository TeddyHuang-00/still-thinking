import { setText } from '.'
import { setAlbum } from './album'
import { en } from './en'
import { setLanguage } from './format'
import { setLater } from './later'
import { setMenuWords } from './menu'
import { plainly, type Instead, type Plain, type Word } from './plain'
import { setShellWords } from './shell'

export type Language = 'en' | 'zh'

/** Every language by its own name. */
export const languages: Record<Language, string> = { en: 'English', zh: '简体中文' }

/** What browsers call them. */
export const tags: Record<Language, string> = { en: 'en', zh: 'zh-CN' }

/** What is said, and how. */
interface Voice {
  language: Language
  /** Whether to do without the words of the trade. */
  plain: boolean
}

/** What to say instead in plain words. */
const plain: Record<Language, () => Promise<Plain>> = {
  en: () => import('./plain/en').then(({ en }) => en),
  zh: () => import('./plain/zh').then(({ zh }) => zh),
}

/**
 * Where to get some words from, and where to put them. Gives them out only once they are
 * to be put there. Whatever has no other way to say it is of the trade by nature.
 */
const source =
  <Words>(
    put: (words: Words) => void,
    from: Record<Language, () => Promise<Words>>,
    instead?: (plain: Plain) => [Word[], Instead<Words>],
  ) =>
  async (voice: Voice) => {
    const [words, simple] = await Promise.all([
      from[voice.language](),
      voice.plain && instead ? plain[voice.language]() : undefined,
    ])
    return () => put(simple ? plainly(words, ...instead!(simple)) : words)
  }

/**
 * All words by part. A part is fetched only when it is needed, and only in the
 * language of the player. To add a language, add its files here, and its terms to the
 * themes.
 */
const parts = {
  text: source(
    setText,
    {
      // Always at hand, since something has to be.
      en: async () => en,
      zh: () => import('./zh').then(({ zh }) => zh),
    },
    ({ words, text }) => [words, text],
  ),
  later: source(
    setLater,
    {
      en: () => import('./en-later').then(({ en }) => en),
      zh: () => import('./zh-later').then(({ zh }) => zh),
    },
    ({ words, later }) => [words, later],
  ),
  album: source(
    setAlbum,
    {
      en: () => import('./en-album').then(({ en }) => en),
      zh: () => import('./zh-album').then(({ zh }) => zh),
    },
    ({ words, album }) => [words, album],
  ),
  menu: source(
    setMenuWords,
    {
      en: () => import('./en-menu').then(({ en }) => en),
      zh: () => import('./zh-menu').then(({ zh }) => zh),
    },
    // It may name a file of the player's, which has to keep its name.
    ({ menu }) => [[], menu],
  ),
  shell: source(setShellWords, {
    en: () => import('./en-shell').then(({ en }) => en),
    zh: () => import('./zh-shell').then(({ zh }) => zh),
  }),
}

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

/** The language in use, and how it is spoken. */
class Speech {
  /** The page is drawn afresh when it changes, because numbers change as well. */
  language = $state<Language>('en')
  plain = $state(false)
  readonly #needed = new Set<Part>(['text'])
  #wanted: Voice = { language: 'en', plain: false }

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
    await this.#speak({ language }).catch(() => {})
  }

  async choose(language: Language) {
    localStorage.setItem(STORAGE_KEY, language)
    await this.#speak({ language })
  }

  /** Goes on in plain words, or no longer. */
  async simplify(plain: boolean) {
    if (plain !== this.#wanted.plain) await this.#speak({ plain })
  }

  /** Fetches the words of a part. */
  async need(part: Part) {
    this.#needed.add(part)
    const voice = this.#wanted
    const put = await parts[part](voice)
    // Somebody may have chosen another language in the meantime.
    if (voice === this.#wanted) put()
    else await this.need(part)
  }

  async #speak(change: Partial<Voice>) {
    const before = this.#wanted
    const voice = (this.#wanted = { ...before, ...change })
    try {
      const fetched = [...this.#needed].map((part) => parts[part](voice))
      const all = await Promise.all(fetched)
      // The last wish counts, and it includes this one.
      if (voice !== this.#wanted) return
      for (const put of all) put()
    } catch (error) {
      if (voice === this.#wanted) this.#wanted = before
      throw error
    }
    setLanguage(voice.language)
    document.documentElement.lang = tags[voice.language]
    this.language = voice.language
    this.plain = voice.plain
  }
}

export const speech = new Speech()

/** Fetches something together with the words of the menu. */
export const withMenu = <Module>(fetched: Promise<Module>) =>
  Promise.all([fetched, speech.need('menu')]).then(([module]) => module)

/** Fetches something together with the words of the album. */
export const withAlbum = <Module>(fetched: Promise<Module>) =>
  Promise.all([fetched, speech.need('album')]).then(([module]) => module)
