import { setText, text } from '.'
import { setAlbum } from './album'
import english, { type Text } from './en'
import type { Album } from './en/album'
import type { Later } from './en/later'
import type { MenuWords } from './en/menu'
import type { ShellWords } from './en/shell'
import type { StudioWords } from './en/studio'
import type { TaleWords } from './en/tale'
import { setLanguage } from './format'
import { setLater } from './later'
import { setMenuWords } from './menu'
import { plainly, type Instead, type Plain, type Word } from './plain'
import { setShellWords } from './shell'
import { setStudio } from './studio'
import { setTale } from './tale'

/** Every language by its own name. To add one, name it here and give it a folder. */
export const languages = {
  en: 'English',
  zh: '简体中文',
  ja: '日本語',
  ko: '한국어',
  es: 'Español',
  de: 'Deutsch',
  fr: 'Français',
}

export type Language = keyof typeof languages

/** Marks those that nobody has checked yet who grew up with them. */
export const unchecked: Partial<Record<Language, string>> = {
  ja: 'NEW',
  ko: 'NEW',
  es: 'nuevo',
  de: 'neu',
  fr: 'nouveau',
}

/** What browsers call them, if not by the name of the folder. */
const exactly: Partial<Record<Language, string>> = { zh: 'zh-CN' }
export const tagOf = (language: Language): string => exactly[language] ?? language

/** What is said, and how. */
interface Voice {
  language: Language
  /** Whether to do without the words of the trade. */
  plain: boolean
}

/** Finds a file in the folder of a language, or in English until somebody has translated it. */
const file =
  <Words>(name: string, files: Record<string, () => Promise<Words>>) =>
  (language: Language) =>
    (files[`./${language}/${name}.ts`] ?? files[`./en/${name}.ts`]!)()

/** What to say instead in plain words. */
const plain = file('plain', import.meta.glob<Plain>('./*/plain.ts', { import: 'default' }))

/**
 * Where to get some words from, and where to put them. Gives them out only once they are
 * to be put there. Whatever has no other way to say it is of the trade by nature.
 */
const source =
  <Words>(
    put: (words: Words) => void,
    from: (language: Language) => Promise<Words>,
    instead?: (plain: Plain) => [Word[], Instead<Words>],
  ) =>
  async (voice: Voice) => {
    const [words, simple] = await Promise.all([
      from(voice.language),
      voice.plain && instead ? plain(voice.language) : undefined,
    ])
    return () => put(simple ? plainly(words, ...instead!(simple)) : words)
  }

/**
 * All words by part. A part is fetched only when it is needed, and only in the
 * language of the player.
 */
const parts = {
  text: source(
    setText,
    file('index', {
      ...import.meta.glob<Text>(['./*/index.ts', '!./en/index.ts'], { import: 'default' }),
      // Always at hand, since something has to be.
      './en/index.ts': async () => english,
    }),
    ({ words, text }) => [words, text],
  ),
  later: source(
    setLater,
    file('later', import.meta.glob<Later>('./*/later.ts', { import: 'default' })),
    ({ words, later }) => [words, later],
  ),
  album: source(
    setAlbum,
    file('album', import.meta.glob<Album>('./*/album.ts', { import: 'default' })),
    ({ words, album }) => [words, album],
  ),
  menu: source(
    setMenuWords,
    file('menu', import.meta.glob<MenuWords>('./*/menu.ts', { import: 'default' })),
    // It may name a file of the player's, which has to keep its name.
    ({ menu }) => [[], menu],
  ),
  shell: source(
    setShellWords,
    file('shell', import.meta.glob<ShellWords>('./*/shell.ts', { import: 'default' })),
  ),
  studio: source(
    setStudio,
    file('studio', import.meta.glob<StudioWords>('./*/studio.ts', { import: 'default' })),
  ),
  tale: source(
    setTale,
    file('tale', import.meta.glob<TaleWords>('./*/tale.ts', { import: 'default' })),
  ),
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
   * Speaks the language that the player chose, or that of the device. The page in the
   * folder of a language speaks that one to everyone who hasn't chosen.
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
    const tag = tagOf(voice.language)
    setLanguage(tag, text.style)
    document.documentElement.lang = tag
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
