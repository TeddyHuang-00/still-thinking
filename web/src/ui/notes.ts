import { engine } from '../engine/client.svelte'
import type { GameId } from '../engine/protocol'
import { text } from '../text'

const order: GameId[] = ['mines', 'merge', 'tower']

/** What currently helps the bots of a game. */
export function botNotes(game: GameId): string[] {
  const { momentum, form } = engine.build!
  const trained = form.training[order.indexOf(game)]!
  return [
    momentum >= 1.01 && text.bots.momentum(momentum),
    trained > 0 && text.bots.trained(trained),
  ].filter((note) => note !== false)
}
