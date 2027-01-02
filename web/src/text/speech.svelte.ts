import { local } from '../preferences'
import { setText, text } from '.'
import { setAlbum } from './album'
import english, { type Text, type Upgrades } from './en'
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
import { setUpgrades } from './upgrades'

/** Every language by its own name. To add one, name it here and give it a folder. */
export const languages = {
  en: 'English',
  zh: '简体中文',
  ja: '日本語',
  ko: '한국어',
  es: 'Español',
  de: 'Deutsch',
  fr: 'Français',
  ru: 'Русский',
}

export type Language = keyof typeof languages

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
  upgrades: source(
    setUpgrades,
    file('upgrades', import.meta.glob<Upgrades>('./*/upgrades.ts', { import: 'default' })),
    ({ words, upgrades }) => [words, upgrades],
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
    if (language && Object.hasOwn(languages, language)) return language as Language
  }
  return 'en'
}

/** The language in use, and how it is spoken. */
class Speech {
  /** The page is drawn afresh when it changes, because numbers change as well. */
  language = $state<Language>('en')
  plain = $state(false)
  /** Parts in use on the page, including those requested at startup. */
  readonly #inUse = new Set<Part>(['text'])
  #active: Voice = { language: 'en', plain: false }
  #wanted = this.#active
  #opening?: Promise<void>
  failed = $state(false)

  /**
   * Speaks the language that the player chose, or that of the device. The page in the
   * folder of a language speaks that one to everyone who hasn't chosen.
   */
  async start() {
    const chosen = local.get(STORAGE_KEY)
    const page = document.documentElement.lang
    const wanted = page === 'en' ? navigator.languages : [page]
    const language = best(chosen ? [chosen] : wanted)
    // The starting theme registers its dictionaries in the same turn. Fetch
    // them alongside the main text, all in the language the player chose.
    this.#opening = Promise.resolve().then(async () => {
      try {
        await this.#speak({ language })
      } catch {
        // The built-in English text is still active. The theme can fetch its
        // English dictionaries or fall back to the default look.
        this.#inUse.clear()
        this.#inUse.add('text')
        document.documentElement.lang = 'en'
      }
    })
    await this.#opening
    this.#opening = undefined
  }

  async choose(language: Language) {
    this.failed = false
    try {
      if (!(await this.#speak({ language }))) return false
      local.set(STORAGE_KEY, language)
      return true
    } catch {
      this.failed = true
      return false
    }
  }

  /** Goes on in plain words, or no longer. */
  async simplify(plain: boolean, current: () => boolean) {
    if (this.#opening) await this.#opening
    if (!current()) return
    if (plain !== this.#active.plain || plain !== this.#wanted.plain)
      await this.#speak({ plain }, current)
  }

  /** Fetches the words of a part. */
  async need(part: Part) {
    if (this.#opening) {
      this.#inUse.add(part)
      await this.#opening
    }
    // A failed download is no reason to require this dictionary on the next
    // language change. If the language changed first, fetch the new one.
    while (!this.#inUse.has(part)) {
      const voice = this.#active
      const put = await parts[part](voice)
      if (voice !== this.#active) continue
      put()
      this.#inUse.add(part)
    }
  }

  /** Commit one complete voice, even if the player opened a new panel in the meantime. */
  async #speak(change: Partial<Voice>, current = () => true): Promise<boolean> {
    const voice = (this.#wanted = { ...this.#wanted, ...change })
    const all: (() => void)[] = []
    try {
      while (all.length < this.#inUse.size) {
        const missing = [...this.#inUse].slice(all.length)
        all.push(...(await Promise.all(missing.map((part) => parts[part](voice)))))
        if (voice !== this.#wanted) return false
      }
    } catch (error) {
      if (voice !== this.#wanted) return false
      this.#wanted = this.#active
      throw error
    }
    // A theme may have been replaced while its wording was on the way.
    if (!current()) {
      this.#wanted = this.#active
      return false
    }
    this.#active = voice
    for (const put of all) put()
    const tag = tagOf(voice.language)
    setLanguage(tag, text.style)
    document.documentElement.lang = tag
    this.language = voice.language
    this.plain = voice.plain
    return true
  }
}

export const speech = new Speech()

/** Fetches something together with the words of the menu. */
export const withMenu = <Module>(fetched: Promise<Module>) =>
  Promise.all([fetched, speech.need('menu')]).then(([module]) => module)

/** Fetches something together with the words of the album. */
export const withAlbum = <Module>(fetched: Promise<Module>) =>
  Promise.all([fetched, speech.need('album')]).then(([module]) => module)
