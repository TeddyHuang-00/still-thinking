import type { PollWords } from '../../text/en/studio'

/** All times are in ms. How long it is open, and how long everybody may see what came out of it */
const OPEN = 32_000
const SHOWN = 9000
const VOTES = { from: 350, to: 2600 }

/** A question for everybody who watches. The player has a vote, like everybody else. */
export class Poll {
  asked = $state.raw<PollWords>()
  votes = $state<[number, number]>([0, 0])
  mine = $state<0 | 1>()
  over = $state(false)
  #timers = new Set<ReturnType<typeof setTimeout>>()

  readonly total = $derived(this.votes[0] + this.votes[1])
  /** In percent. Both of them are always 100 together. */
  readonly shares = $derived.by((): [number, number] => {
    if (this.total === 0) return [0, 0]
    const first = Math.round((100 * this.votes[0]) / this.total)
    return [first, 100 - first]
  })
  /** In case of doubt, it is the first. */
  readonly winner = $derived(this.votes[1] > this.votes[0] ? 1 : 0)

  #later(wait: number, what: () => void) {
    this.#timers.add(setTimeout(what, wait))
  }

  open(poll: PollWords, done: (winner: 0 | 1) => void) {
    this.close()
    this.asked = poll
    // Most of them agree, whatever about.
    const first = 0.25 + 0.5 * Math.random()
    const vote = () => {
      if (this.over) return
      this.votes[Math.random() < first ? 0 : 1]++
      this.#later(VOTES.from + (VOTES.to - VOTES.from) * Math.random(), vote)
    }
    this.#later(1500, vote)
    this.#later(OPEN, () => {
      this.over = true
      done(this.winner)
    })
    this.#later(OPEN + SHOWN, () => this.close())
  }

  vote(option: 0 | 1) {
    if (this.over || this.mine !== undefined) return
    this.mine = option
    this.votes[option]++
  }

  close() {
    for (const timer of this.#timers) clearTimeout(timer)
    this.#timers.clear()
    this.asked = undefined
    this.votes = [0, 0]
    this.mine = undefined
    this.over = false
  }
}
