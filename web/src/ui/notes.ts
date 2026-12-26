import { engine } from '../engine/client.svelte'
import { games } from '../engine/games'
import type { GameId } from '../engine/protocol'
import { text } from '../text'

/** What currently helps the bots of a game. */
export function botNotes(game: GameId): string[] {
  const { momentum, form } = engine.build!
  const at = games.indexOf(game)
  const trained = form.training[at]!
  const example = engine.view!.examples[at]!
  const main = engine.view!.main?.stops.find((stop) => stop.game === game)
  return [
    example > 1 && text.bots.example(example),
    main && main.upstream > 0 && text.bots.main(main.pay),
    momentum >= 1.01 && text.bots.momentum(momentum),
    trained > 0 && text.bots.trained(trained),
  ].filter((note) => typeof note === 'string')
}
