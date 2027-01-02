import { engine } from '../engine/client.svelte'
import type { Action, Upgrade } from '../engine/protocol'
import { upgrades, upgradesReady } from '../text/upgrades'
import { remembered } from './memory'

const seen = remembered('tips')

/** The first use of these tools shows that the player has understood the tip. */
type Move = Exclude<Action, string>
const uses: Partial<Record<Upgrade, (move: Move) => boolean>> = {
  minesBlast: (a) => 'mines' in a && typeof a.mines === 'object' && 'blast' in a.mines,
  minesChain: (a) => 'mines' in a && a.mines === 'bank',
  mergeUndo: (a) => 'merge' in a && a.merge === 'undo',
  mergeHammer: (a) => 'merge' in a && typeof a.merge === 'object' && 'smash' in a.merge,
  towerUndo: (a) => 'tower' in a && a.tower === 'undo',
  towerLoose: (a) => 'tower' in a && typeof a.tower === 'object' && 'force' in a.tower,
  plug: (a) => 'plug' in a && a.plug.on,
  surge: (a) => 'surge' in a,
  queue: (a) => 'queue' in a && a.queue.on,
  passwordFill: (a) => 'password' in a && a.password === 'fill',
  reversiUndo: (a) => 'reversi' in a && a.reversi === 'undo',
  lifeMemory: (a) => 'life' in a && a.life === 'again',
}

/** One tip at a time, about the newest tool. */
class Tips {
  // An automatic purchase can arrive with a returning game before the shop has loaded.
  #waiting = $state<Upgrade>()
  get current() {
    return this.#waiting && upgradesReady() && upgrades[this.#waiting].tip
      ? this.#waiting
      : undefined
  }

  /** Shows the tip for a tool, unless the player has had it before. */
  bought(upgrade: Upgrade) {
    if (!seen.has(upgrade) && (!upgradesReady() || upgrades[upgrade].tip)) this.#waiting = upgrade
  }

  noticed(action?: Action) {
    if (!action || action === 'publish' || (typeof action === 'object' && 'volume' in action)) {
      this.#waiting = undefined
      return
    }
    if (typeof action === 'string') return
    if ('buy' in action) this.bought(action.buy)
    else if (this.current && uses[this.current]?.(action)) this.dismiss()
  }

  dismiss() {
    if (this.current) seen.add(this.current)
    this.#waiting = undefined
  }
}

export const tips = new Tips()

engine.onplayed = (action) => tips.noticed(action)
engine.onbought = (upgrade) => tips.bought(upgrade)
