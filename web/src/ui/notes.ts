import { engine } from '../engine/client.svelte'
import { games } from '../engine/games'
import type { GameId, Upgrade } from '../engine/protocol'
import { text } from '../text'

/** What the player buys for larger boards. */
const larger: Partial<Record<GameId, Upgrade>> = {
  mines: 'minesPlots',
  tower: 'towerDisks',
  sudoku: 'sudokuGrids',
  pipes: 'pipesWorks',
  nonogram: 'nonogramSizes',
  arrows: 'arrowsSizes',
}

/** What currently helps the bots of a game. */
export function botNotes(game: GameId): string[] {
  const { momentum, form } = engine.build!
  const at = games.indexOf(game)
  const trained = form.training[at]!
  const example = engine.view!.examples[at]!
  const main = engine.view!.main?.stops.find((stop) => stop.game === game)
  const sizes = larger[game]
  return [
    game === 'merge' &&
      engine.crews!.boards.merge.some((cells) => cells.every((power) => power === 0)) &&
      text.bots.waiting,
    text.bots.shift(engine.view!.night),
    sizes && engine.level(sizes) > 0 && text.bots.boards,
    example > 1 && text.bots.example(example),
    main && main.upstream > 0 && text.bots.main(main.pay),
    momentum >= 1.01 && text.bots.momentum(momentum),
    trained > 0 && text.bots.trained(trained),
  ].filter((note) => typeof note === 'string')
}
