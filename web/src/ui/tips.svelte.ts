import { engine } from '../engine/client.svelte'
import type { Action, Upgrade } from '../engine/protocol'
import { text } from '../text'
import { remembered } from './memory'

const seen = remembered('tips')

/** The first use of these tools shows that the player has understood the tip. */
const uses: Partial<Record<Upgrade, string>> = {
  minesBlast: 'blast',
  minesChain: 'bank',
  mergeUndo: 'undo',
  mergeHammer: 'smash',
  towerUndo: 'undo',
  towerLoose: 'force',
  plug: 'plug',
  surge: 'surge',
  queue: 'queue',
}

/** One tip at a time, about the newest tool. */
class Tips {
  current = $state<Upgrade>()

  /** Shows the tip for a tool, unless the player has had it before. */
  bought(upgrade: Upgrade) {
    if (text.shop.upgrades[upgrade].tip && !seen.has(upgrade)) this.current = upgrade
  }

  noticed(action: Action) {
    const move = 'detail' in action && action.detail
    const type = typeof move === 'object' && 'type' in move ? move.type : action.type
    if (this.current && uses[this.current] === type) this.dismiss()
  }

  dismiss() {
    if (this.current) seen.add(this.current)
    this.current = undefined
  }
}

export const tips = new Tips()

engine.onact = (action) => tips.noticed(action)
engine.onbought = (upgrade) => tips.bought(upgrade)
