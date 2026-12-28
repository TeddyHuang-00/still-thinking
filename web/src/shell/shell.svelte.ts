import type { PageId } from '../ui/Nav.svelte'
import { remembered } from '../ui/memory'
import type { PageLink, Tool } from '../themes/types'
import { shellWords as say } from '../text/shell'
import { boardCommands } from './boards'
import { plain } from './choose'
import { folders } from './folders'
import { general, pageOf } from './general'
import { line, Refusal, type Command, type Piece, type Question, type Reply } from './reply'
import { hidden } from './tricks.svelte'
import { typist } from './typist'

/** What a frame lends to the command line. */
export interface Surroundings {
  pages: PageLink[]
  page: PageId
  onturn: (page: PageId) => void
  tools: Tool[]
}

export interface Entry {
  id: number
  /** The folder in which it was typed. */
  folder: string
  typed: string
  reply: Piece[]
  /** Whether it went well. */
  ok: boolean
}

/** So many lines are kept on the screen, and in the memory of the browser. */
const MOST = 60
/** Time for the engine to answer between two commands on one line. */
const BETWEEN_MS = 80
const MOST_SUGGESTIONS = 8

const typed = remembered('typed')

const pieces = (reply: Exclude<Reply, Question | void>): Piece[] =>
  typeof reply === 'string' ? [line(reply)] : reply

/** How many letters two words differ by, for typing errors. */
function apart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, at) => at)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      const change = row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)
      next.push(Math.min(change, row[j]! + 1, next[j - 1]! + 1))
    }
    row = next
  }
  return row[b.length]!
}

/** The part that all of some words begin with. */
const shared = (words: string[]) =>
  words.reduce((all, word) => {
    let at = 0
    while (at < all.length && all[at] === word[at]) at++
    return all.slice(0, at)
  })

/** The command line, of which there is only one, whatever it looks like. */
class Shell {
  entries = $state.raw<Entry[]>([])
  draft = $state('')
  /** Something that waits for a yes or a no. */
  question = $state.raw<Question>()
  /** Gets everything that is typed, until it takes itself away. */
  trap?: (typed: string) => Reply
  /** How the last command went. */
  ok = $state(true)
  around = $state.raw<Surroundings>()
  folder = $derived(this.around ? folders[this.around.page] : '')
  /** Every command that can be found out about right now. */
  known = $derived.by((): Command[] => {
    if (!this.around) return []
    return [...this.#here(), ...general(this)].filter(({ known }) => known?.() ?? true)
  })
  /** Where in the past the draft comes from. */
  #back = 0
  #id = 0

  suggestions = $derived.by((): string[] => {
    if (this.question) return [say.yes[0]!, 'n']
    if (this.draft.trim() !== '') return this.#options().slice(0, MOST_SUGGESTIONS)
    const here = this.#here().filter(({ known }) => known?.() ?? true)
    const always = ['shop', 'help']
    return [
      ...here.map(({ name }) => name),
      ...this.known.map(({ name }) => name).filter((name) => always.includes(name)),
    ].slice(0, MOST_SUGGESTIONS)
  })

  #here(): Command[] {
    const page = this.around?.page
    return page && page !== 'progress' ? boardCommands(page) : []
  }

  /** Finds a command, also those that nobody talks about. */
  find(name: string): Command | undefined {
    const wanted = plain(name)
    const all = [...this.#here(), ...general(this), ...hidden(this)]
    return all.find((command) => command.name === wanted || command.also?.includes(wanted))
  }

  /** Carries out what was typed. */
  async run(input = this.draft) {
    const whole = input.trim()
    this.draft = ''
    this.#back = 0
    if (this.question) return this.#answer(whole)
    if (whole === '') return
    const { trap } = this
    if (trap) return this.#record(whole, () => trap(whole))
    typed.set([...typed.all().filter((each) => each !== whole), whole].slice(-MOST))
    const parts = whole.split(/;|&&/).filter((part) => part.trim() !== '')
    for (const [at, part] of parts.entries()) {
      if (at > 0) await new Promise((resolve) => setTimeout(resolve, BETWEEN_MS))
      this.#carryOut(part.trim())
      if (!this.ok || this.question) break
    }
  }

  #answer(word: string) {
    const { yes, no } = this.question!
    this.question = undefined
    const agreed = say.yes.includes(plain(word))
    this.#record(word || 'n', () => (agreed ? yes() : no?.()))
  }

  #carryOut(whole: string) {
    const [name = '', ...words] = whole.split(/\s+/)
    this.#record(whole, () => {
      const command = this.find(name)
      if (!command) throw new Refusal(this.#unknown(name))
      return command.run(words, plain(name))
    })
  }

  #record(whole: string, run: () => Reply) {
    const { folder } = this
    let reply: Piece[] = []
    this.ok = true
    try {
      const said = typist.follow(run)
      if (said && typeof said === 'object' && 'ask' in said) {
        this.question = said
        reply = [line(said.ask)]
      } else if (said) reply = pieces(said)
    } catch (error) {
      if (!(error instanceof Refusal)) throw error
      this.ok = false
      reply = [line(error.message)]
    }
    const { ok } = this
    this.entries = [...this.entries, { id: this.#id++, folder, typed: whole, reply, ok }].slice(
      -MOST,
    )
    // The command may have asked for an empty screen.
    if (this.#cleared) this.entries = []
    this.#cleared = false
  }

  #cleared = false
  clear() {
    this.#cleared = true
  }

  /** Changes what a command has said. Tells whether that is still on the screen. */
  redraw(id: number, reply: Piece[]): boolean {
    if (!this.entries.some((entry) => entry.id === id)) return false
    this.entries = this.entries.map((entry) => (entry.id === id ? { ...entry, reply } : entry))
    return true
  }

  #unknown(name: string): string {
    const wanted = plain(name)
    for (const { id } of this.around?.pages ?? []) {
      if (id === 'progress' || id === this.around!.page) continue
      const there = boardCommands(id).some(({ name, also }) =>
        [name, ...(also ?? [])].includes(wanted),
      )
      if (there) return say.elsewhere(name, folders[id])
    }
    const close = this.known
      .map(({ name }) => ({ name, far: apart(name, wanted) }))
      .sort((a, b) => a.far - b.far)[0]
    return close && close.far <= 2 && close.far < wanted.length
      ? say.meant(name, close.name)
      : say.unknown(name)
  }

  /** Everything that the draft could become. */
  #options(): string[] {
    const last = this.draft.split(/;|&&/).at(-1)!
    const before = this.draft.slice(0, this.draft.length - last.trimStart().length)
    const words = last.trimStart().split(/\s+/)
    const unfinished = plain(words.at(-1)!)
    if (words.length === 1) {
      return this.known
        .map(({ name }) => name)
        .filter((name) => name.startsWith(unfinished) && name !== unfinished)
        .map((name) => before + name)
    }
    // What a command could do says too much before its time, or isn't there yet.
    const command = this.find(words[0]!)
    const isKnown = command?.known?.() ?? true
    const options = (isKnown && command?.complete?.(words.slice(1))) || []
    const start = before + words.slice(0, -1).join(' ')
    return options
      .filter((option) => option.startsWith(unfinished) && option !== unfinished)
      .map((option) => `${start} ${option}`)
  }

  /** Completes the draft as far as it is certain. */
  complete() {
    const options = this.#options()
    if (options.length === 0) return
    const further = shared(options)
    if (options.length === 1) this.draft = `${further} `
    else if (further.length > this.draft.length) this.draft = further
  }

  /** Takes up a suggestion. Runs it if nothing has to follow. */
  take(suggestion: string) {
    if (this.question) return this.run(suggestion)
    const words = suggestion.trim().split(/\s+/)
    const command = this.find(words[0]!)
    if (words.length === 1 && command?.takes) this.draft = `${suggestion.trim()} `
    else return this.run(suggestion)
  }

  /** Brings back what was typed `by` lines ago, or goes on towards now. */
  recall(by: 1 | -1) {
    const past = typed.all()
    const at = Math.min(past.length, Math.max(0, this.#back + by))
    if (at === this.#back) return
    this.#back = at
    this.draft = at === 0 ? '' : past.at(-at)!
  }

  get past(): string[] {
    return typed.all()
  }

  /** Turns to a page by the name of its folder. */
  turn(word: string): boolean {
    const page = pageOf(word, this.around!.pages)
    if (page) this.around!.onturn(page)
    return Boolean(page)
  }
}

export const shell = new Shell()
export type { Shell }
