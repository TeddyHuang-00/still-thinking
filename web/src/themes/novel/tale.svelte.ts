import { host } from '../../cast/host.svelte'
import { engine } from '../../engine/client.svelte'
import { tale } from '../../text/tale'

/** After how many lines there is a question. */
const ASKS_AFTER = 6
/** How long somebody has to say nothing until that is an answer, in ms. */
const SILENCE = 9000
/** How long a question stands after that, in ms. */
const PATIENCE = 60_000

export type Answer = 'yes' | 'no' | 'still'

/** What the player and the host tell each other, apart from the game. */
class Tale {
  /** What can be answered at the moment. */
  answers = $state<Answer[]>([])
  /** Whether nothing but the picture is wanted. */
  bare = $state(false)
  #lines = 0
  #timer?: ReturnType<typeof setTimeout>

  /** The player wants to hear more. */
  next() {
    if (this.answers.length > 0) return
    if (!host.next()) return
    if (++this.#lines % ASKS_AFTER === 0) this.#ask()
  }

  #ask() {
    host.asks(tale.question)
    this.answers = ['yes', 'no']
    this.#timer = setTimeout(() => {
      this.answers = ['yes', 'no', 'still']
      this.#timer = setTimeout(() => this.clear(), PATIENCE)
    }, SILENCE)
  }

  answer(which: Answer) {
    this.clear()
    host.say(which === 'no' ? 'shy' : 'smile', tale.replies[which])
    if (which === 'still') engine.achieve('silence')
  }

  /** Forgets the question, since nobody answers, or somebody else has come. */
  clear() {
    clearTimeout(this.#timer)
    host.waits = false
    this.answers = []
  }
}

export const story = new Tale()
