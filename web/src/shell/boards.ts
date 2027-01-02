/** The commands that play the board on the page. */
import { canSmash, inProgress } from '../engine/board'
import { engine } from '../engine/client.svelte'
import { games, type Play } from '../engine/games'
import { obstacle } from '../games/arrows/way'
import { sight } from '../games/mines/sight.svelte'
import { readFace } from '../games/nonogram/squares'
import type {
  ArrowsSize,
  Density,
  Direction,
  GameId,
  LifeMove,
  MinesSize,
  NonogramSize,
  PipesSize,
  Speed,
  SudokuSize,
  Technique,
} from '../engine/protocol'
import { text } from '../text'
import { later } from '../text/later'
import { shellWords as say } from '../text/shell'
import { cellAt, cellName, cellsAt, columnAt } from './cells'
import { choose, find, plain } from './choose'
import { folders } from './folders'
import { turned } from './obey'
import { line, refuse, rows, type Command, type Reply } from './reply'

/** For those who mean it. */
const FORCE = 'f'

/** Starts another board, but asks first if that would waste one. */
function another(begun: boolean, force: boolean, start: () => void): Reply {
  if (!begun || force) return start()
  return { ask: text.discard.question, yes: start }
}

/** `new` and `size`, for games whose boards aren't all alike. */
function fresh<Board>(game: {
  /** Whatever there is to choose from. Nothing if all boards are the same. */
  options: object
  /** So many things can be asked for at once. */
  most?: number
  begun: boolean
  /** What somebody asks for. Whatever they don't mention stays as it is. */
  read: (words: string[]) => Board
  start: (board: Board) => void
  wait: (board: Board) => void
}): Command[] {
  const options = Object.keys(game.options)
  const follows = game.most ?? 1
  return [
    {
      name: 'new',
      takes: options[0],
      about: say.about.new,
      follows,
      flags: FORCE,
      complete: options.length > 0 ? () => options : undefined,
      run: (words, _, flags) => {
        const board = game.read(words)
        return another(game.begun, flags.includes(FORCE), () => game.start(board))
      },
    },
    {
      name: 'size',
      also: ['pick'],
      takes: options[0],
      about: say.about.size,
      known: () => options.length > 0,
      follows,
      complete: () => options,
      run: (words) => {
        if (words.length === 0) refuse(say.needsMore(`size ${options[0]}`))
        game.wait(game.read(words))
      },
    },
  ]
}

/** What is asked for of two kinds of things, in any order, but never two of a kind. */
function pick<A extends string, B extends string>(
  words: string[],
  some: Partial<Record<A, string>>,
  others: Partial<Record<B, string>>,
): [A | undefined, B | undefined] {
  let one: A | undefined
  let other: B | undefined
  for (const word of words) {
    const second: B | undefined = other === undefined ? find(word, others) : undefined
    if (second) other = second
    else if (one === undefined) {
      one = choose(word, other === undefined ? { ...some, ...others } : some) as A
    } else refuse(say.oneOf(other === undefined ? Object.keys(others) : []))
  }
  return [one, other]
}

/** The options, as long as there is more than one. */
const several = (options: object) => (Object.keys(options).length > 1 ? options : {})

/** The first few of the options in their order. */
const first = <Id extends string>(options: Record<Id, string>, many: number) =>
  Object.fromEntries(Object.entries(options).slice(0, many)) as Partial<Record<Id, string>>

const names = (options: object) => () => Object.keys(options)

const directions: Record<string, Direction> = {
  left: 'left',
  right: 'right',
  up: 'up',
  down: 'down',
  l: 'left',
  r: 'right',
  u: 'up',
  d: 'down',
  '←': 'left',
  '→': 'right',
  '↑': 'up',
  '↓': 'down',
}

/** `left`, `right`, `up` and `down`, of which several may follow each other. */
const steering = (go: (direction: Direction) => void): Command[] =>
  (['left', 'right', 'up', 'down'] as const).map((name) => ({
    name,
    also: Object.keys(directions).filter((other) => other !== name && directions[other] === name),
    about: say.about.steer,
    follows: 'anything',
    run: (words, called) => {
      const way = [called, ...words].map(
        (word) => directions[plain(word)] ?? refuse(say.noWay(word)),
      )
      way.forEach(go)
    },
  }))

function mines(): Command[] {
  const view = engine.mines!
  // Names go by what the player sees, and a board may lie on its side.
  const { turned } = sight
  const grid = turned
    ? { width: view.height, height: view.width }
    : { width: view.width, height: view.height }
  const real = (seen: number) =>
    turned ? (seen % grid.width) * view.width + Math.floor(seen / grid.width) : seen
  const over = view.status === 'won' || view.status === 'lost'
  const plots = engine.level('minesPlots') + 1
  const sizes = first<MinesSize>(text.mines.sizes, plots)
  const densities: Partial<Record<Density, string>> = view.densities ? text.mines.densities : {}
  const each = (words: string[], run: (cell: number, seen: number) => void) => {
    if (over) refuse(say.over)
    cellsAt(words, grid).forEach((seen) => run(real(seen), seen))
  }
  return [
    {
      name: 'dig',
      takes: 'c4',
      about: say.about.dig,
      follows: 'anything',
      run: (words) =>
        each(words, (cell, seen) => {
          const face = view.cells[cell]
          if (face === 'F') refuse(say.flagged(cellName(seen, grid.width)))
          if (face === '0') return
          engine.act({ mines: { dig: { cell } } })
        }),
    },
    {
      name: 'flag',
      takes: 'c4',
      about: say.about.flag,
      follows: 'anything',
      run: (words) => each(words, (cell) => engine.act({ mines: { flag: { cell } } })),
    },
    {
      name: 'blast',
      takes: 'c4',
      about: say.about.blast,
      follows: 1,
      known: () => view.blasts > 0,
      run: ([word]) => {
        if (over) refuse(say.over)
        if (view.blasts === 0) refuse(say.noneLeft)
        engine.act({ mines: { blast: { cell: real(cellAt(word, grid)) } } })
      },
    },
    {
      name: 'bank',
      about: say.about.bank,
      known: () => view.haul > 0,
      run: () => {
        if (view.haul <= 0) refuse(say.nothingToBank)
        if (view.status === 'playing') refuse(say.finishFirst)
        engine.act({ mines: 'bank' })
      },
    },
    ...fresh({
      options: { ...several(sizes), ...densities },
      most: view.densities ? 2 : 1,
      begun: inProgress('mines', view),
      read: (words) => {
        const { next } = engine.view!
        const [size = next.mines, density] = pick(words, sizes, densities)
        return { size, density: density ?? (view.densities ? next.density : 'usual') }
      },
      start: (board) => engine.act({ mines: { new: board } }),
      wait: (board) => engine.act({ next: { mines: board } }),
    }),
  ]
}

function merge(): Command[] {
  const { board, price } = engine.merge!
  const empty = board.tiles.length === 0
  return [
    ...steering((direction) => {
      if (empty || board.stuck) refuse(say.over)
      engine.act({ merge: { slide: { direction } } })
    }),
    {
      name: 'undo',
      about: say.about.undo,
      known: () => engine.level('mergeUndo') > 0,
      run: () => {
        if (board.undos === 0) refuse(say.noneLeft)
        engine.act({ merge: 'undo' })
      },
    },
    {
      name: 'smash',
      takes: 'c4',
      about: say.about.smash,
      follows: 1,
      known: () => engine.level('mergeHammer') > 0,
      run: ([word]) => {
        if (board.hammers === 0) refuse(say.noneLeft)
        const cell = cellAt(word, { width: board.side, height: board.side })
        if (!board.tiles.some((tile) => tile.cell === cell)) refuse(say.nothingThere)
        if (!canSmash(board)) refuse(later.merge.lastTile)
        engine.act({ merge: { smash: { cell } } })
      },
    },
    {
      name: 'new',
      about: say.about.new,
      flags: FORCE,
      run: (_, __, flags) => {
        const missing = price - engine.view!.stock.ore
        if (missing > 0) refuse(say.missing(missing, text.stock.ore))
        return another(inProgress('merge', board), flags.includes(FORCE), () =>
          engine.act({ merge: 'new' }),
        )
      },
    },
  ]
}

function tower(): Command[] {
  const { board, shortest, tallest } = engine.tower!
  const peg = (word?: string) => {
    const at = Number(word) - 1
    return Number.isInteger(at) && at >= 0 && at < board.pegs.length
      ? at
      : refuse(say.needsPegs(board.pegs.length))
  }
  const top = (at: number) => board.pegs[at]!.at(-1)
  return [
    {
      name: 'move',
      also: ['mv'],
      takes: '1 3',
      about: say.about.move,
      follows: 2,
      flags: FORCE,
      complete: () => board.pegs.map((_, at) => String(at + 1)),
      run: (words, _, flags) => {
        if (board.done) refuse(say.over)
        const [from, to] = [peg(words[0]), peg(words[1])]
        const [disk, under] = [top(from), top(to)]
        if (from === to) return
        if (disk === undefined) return refuse(say.nothingThere)
        if (board.near && Math.abs(from - to) > 1) refuse(say.tooFar)
        if (disk < (under ?? Infinity)) return engine.act({ tower: { carry: { from, to } } })
        if (board.loose === 0) refuse(say.tooSmall)
        if (!flags.includes(FORCE)) refuse(say.force(`move -${FORCE} ${from + 1} ${to + 1}`))
        engine.act({ tower: { force: { from, to } } })
      },
    },
    {
      name: 'undo',
      about: say.about.undo,
      known: () => engine.level('towerUndo') > 0,
      run: () => {
        if (!board.canUndo) refuse(say.noneLeft)
        engine.act({ tower: 'undo' })
      },
    },
    ...fresh({
      options:
        tallest > shortest
          ? Object.fromEntries(
              Array.from({ length: tallest - shortest + 1 }, (_, at) => [
                tallest - at,
                '',
              ]).reverse(),
            )
          : {},
      begun: inProgress('tower', board),
      read: ([word]) => {
        const disks = word === undefined ? engine.view!.next.disks : Number(word)
        if (!(disks >= shortest && disks <= tallest && Number.isInteger(disks))) {
          refuse(say.between(shortest, tallest))
        }
        return { disks }
      },
      start: (board) => engine.act({ tower: { new: board } }),
      wait: (board) => engine.act({ next: { tower: board } }),
    }),
  ]
}

function snake(): Command[] {
  const { board, speeds } = engine.snake!
  const over = board.status === 'crashed' || board.status === 'full'
  const options = Object.fromEntries(
    speeds.map(({ speed }) => [speed, later.snake.speeds[speed]]),
  ) as Partial<Record<Speed, string>>
  return [
    ...steering((direction) => {
      if (over) refuse(say.over)
      engine.act({ snake: { turn: { direction } } })
    }),
    {
      name: 'pause',
      also: ['stop', 'wait'],
      about: say.about.pause,
      run: () => engine.pause(),
    },
    {
      name: 'speed',
      takes: Object.keys(options)[0],
      about: say.about.speed,
      follows: 'name',
      complete: names(options),
      run: ([word]) =>
        engine.act({ snake: { speed: { speed: choose<Speed>(word ?? '', options) } } }),
    },
    {
      name: 'new',
      about: say.about.new,
      flags: FORCE,
      run: (_, __, flags) => {
        const force = flags.includes(FORCE)
        if (!force) engine.pause()
        return another(inProgress('snake', board), force, () => engine.act({ snake: 'new' }))
      },
    },
  ]
}

function digitAt(word: string | undefined, side: number): number {
  const digit = Number(word)
  return Number.isInteger(digit) && digit >= 1 && digit <= side
    ? digit
    : refuse(say.between(1, side))
}

function sudoku(): Command[] {
  const view = engine.sudoku!
  const grid = { width: view.side, height: view.side }
  const over = view.status !== 'playing'
  const sizes = first<SudokuSize>(later.sudoku.sizes, engine.level('sudokuGrids') + 1)
  const techniques = Object.fromEntries(
    (['singles', 'lines', 'pairs', 'wings'] as Technique[])
      .slice(0, view.grades?.length ?? 1)
      .map((grade, at) => [grade, later.sudoku.grades[at]!]),
  ) as Partial<Record<Technique, string>>
  /** Writes in one cell, or in several with the same digit: `c4 7`, `c4=7`. */
  const cells = (words: string[], run: (cell: number, digit: number) => void) => {
    if (over) refuse(say.over)
    const parts = words.flatMap((word) => word.split('=')).filter((word) => word !== '')
    if (parts.length < 2) refuse(say.needsDigit)
    const digit = digitAt(parts.at(-1), view.side)
    for (const cell of cellsAt(parts.slice(0, -1), grid)) {
      if (view.digits[cell]) refuse(say.taken(cellName(cell, view.side)))
      run(cell, digit)
    }
  }
  return [
    {
      name: 'write',
      also: ['put', 'set'],
      takes: 'c4 7',
      about: say.about.write,
      follows: 'anything',
      run: (words) =>
        cells(words, (cell, digit) => engine.act({ sudoku: { write: { cell, digit } } })),
    },
    {
      name: 'cross',
      also: ['note'],
      takes: 'c4 7',
      about: say.about.crossDigit,
      follows: 'anything',
      known: () => view.marks !== null,
      run: (words) => {
        if (!view.marks) refuse(say.notYet)
        cells(words, (cell, digit) => engine.act({ sudoku: { cross: { cell, digit } } }))
      },
    },
    {
      name: 'stamp',
      takes: '7',
      about: say.about.stamp,
      follows: 1,
      known: () => view.stamps > 0,
      run: ([word]) => {
        if (over) refuse(say.over)
        if (view.stamps === 0) refuse(say.noneLeft)
        engine.act({ sudoku: { stamp: { digit: digitAt(word, view.side) } } })
      },
    },
    ...fresh({
      options: { ...several(sizes), ...(view.grades ? techniques : {}) },
      most: 2,
      begun: inProgress('sudoku', view),
      read: (words) => {
        const { next } = engine.view!
        const [wanted, technique] = pick(words, sizes, techniques)
        // Only the largest grids come in several grades.
        const size = technique ? 'large' : (wanted ?? next.sudoku)
        const grade = technique ?? next.grade
        if (wanted && wanted !== size) refuse(say.oneOf([size]))
        if (!(size in sizes)) refuse(say.notYet)
        const fits = size === 'large' && grade in techniques
        return { size, grade: fits ? grade : 'singles' }
      },
      start: (board) => engine.act({ sudoku: { new: board } }),
      wait: (board) => engine.act({ next: { sudoku: board } }),
    }),
  ]
}

function pipes(): Command[] {
  const view = engine.pipes!
  const grid = { width: view.width, height: view.height }
  const sizes = first<PipesSize>(later.pipes.sizes, engine.level('pipesWorks') + 1)
  const { main } = engine.view!
  const connected = (game: GameId) => main?.stops.some((stop) => stop.game === game)
  const open = () =>
    Object.fromEntries(
      games.filter((game) => engine.isOpen(game)).map((game) => [game, text.games[game]]),
    ) as Partial<Record<GameId, string>>
  return [
    {
      name: 'turn',
      takes: 'c4',
      about: say.about.turn,
      follows: 'anything',
      complete: ([, ...more]) => (more.length > 0 && view.bothWays ? ['left', 'right'] : []),
      run: (all) => {
        if (view.done) refuse(say.over)
        const isWay = (word: string) => ['left', 'right'].includes(directions[plain(word)]!)
        const [way, ...others] = all.filter(isWay)
        if (others.length > 0) refuse(say.surplus('turn', others.join(' ')))
        const left = way !== undefined && directions[plain(way)] === 'left'
        if (left && !view.bothWays) refuse(say.notYet)
        const words = all.filter((word) => !isWay(word))
        for (const cell of cellsAt(words, grid)) engine.act({ pipes: { turn: { cell, left } } })
      },
    },
    {
      name: 'loosen',
      takes: 'c4',
      about: say.about.loosen,
      follows: 1,
      known: () => view.rubber > 0,
      run: ([word]) => {
        if (view.done) refuse(say.over)
        if (view.rubber === 0) refuse(say.noneLeft)
        engine.act({ pipes: { loosen: { cell: cellAt(word, grid) } } })
      },
    },
    {
      name: 'lay',
      takes: 'mines 1',
      about: say.about.lay,
      follows: 2,
      known: () => main !== null,
      complete: (words) => (words.length < 2 ? Object.keys(open()) : ['off']),
      run: ([word, place]) => {
        if (!main) return refuse(say.notYet)
        if (word === undefined) {
          return main.stops.length === 0
            ? [line(say.empty, true)]
            : [
                rows(
                  main.stops.map(({ game, pay }, at) => ({
                    run: `lay ${game}`,
                    name: `${at + 1}`,
                    about: text.games[game],
                    note: later.main.pay(pay),
                  })),
                ),
              ]
        }
        const game = choose<GameId>(word, open())
        if (place === 'off') return engine.act({ lay: { game, at: null } })
        const free = main.stops.length < main.length || connected(game)
        if (!free) refuse(say.full)
        const last = connected(game) ? main.stops.length : main.stops.length + 1
        const at = place === undefined ? last : Number(place)
        if (!(at >= 1 && at <= last && Number.isInteger(at))) refuse(say.between(1, last))
        engine.act({ lay: { game, at: at - 1 } })
      },
    },
    ...fresh({
      options: several(sizes),
      begun: inProgress('pipes', view),
      read: ([word]) => ({
        size: word === undefined ? engine.view!.next.pipes : choose(word, sizes),
      }),
      start: (board) => engine.act({ pipes: { new: board } }),
      wait: (board) => engine.act({ next: { pipes: board } }),
    }),
  ]
}

function nonogram(): Command[] {
  const view = engine.nonogram!
  const grid = { width: view.side, height: view.side }
  const over = view.status !== 'playing'
  const sizes = first<NonogramSize>(later.nonogram.sizes, engine.level('nonogramSizes') + 1)
  const gallery = engine.gallery!
  const sets = Object.fromEntries(
    gallery.sets.map(({ set }) => [set, later.gallery.sets[set].name]),
  ) as Partial<Record<keyof typeof later.gallery.sets, string>>
  const each = (words: string[], run: (cell: number) => void) => {
    if (over) refuse(say.over)
    cellsAt(words, grid).forEach(run)
  }
  return [
    {
      name: 'fill',
      also: ['paint'],
      takes: 'c4',
      about: say.about.fill,
      follows: 'anything',
      run: (words) => {
        let skipped = false
        each(words, (cell) => {
          if (readFace(view.cells[cell]!) === 'guess') skipped = true
          else engine.act({ nonogram: { fill: { cell } } })
        })
        if (skipped) return later.nonogram.unmark
      },
    },
    {
      name: 'cross',
      takes: 'c4',
      about: say.about.crossSquare,
      follows: 'anything',
      run: (words) => each(words, (cell) => engine.act({ nonogram: { cross: { cell } } })),
    },
    {
      name: 'roll',
      takes: 'c',
      about: say.about.roll,
      follows: 1,
      known: () => view.rollers > 0,
      run: ([word]) => {
        if (over) refuse(say.over)
        if (view.rollers === 0) refuse(say.noneLeft)
        const row = /^\d+$/.test(word ?? '')
        const at = row ? Number(word) - 1 : /^[a-z]+$/i.test(word ?? '') ? columnAt(word!) : -1
        if (at < 0 || at >= view.side) refuse(say.needsLine)
        engine.act({ nonogram: { roll: { line: row ? at : view.side + at } } })
      },
    },
    {
      name: 'frame',
      takes: 'odds',
      about: say.about.frame,
      follows: 'name',
      known: () => gallery.price !== null,
      complete: names(sets),
      run: ([word]) => {
        if (word === undefined) {
          return [
            rows(
              gallery.sets.map(({ set, pictures, onOffer }) => ({
                run: `frame ${set}`,
                name: set,
                about: later.gallery.sets[set].name,
                note: `${pictures.length}/6`,
                soft: !onOffer,
              })),
            ),
          ]
        }
        const wanted = choose(word, sets)
        const set = gallery.sets.find((each) => each.set === wanted)!
        if (!set.onOffer) refuse(say.notYet)
        if (!gallery.affordable) {
          refuse(say.missing(gallery.price! - engine.view!.stock.plates, text.stock.plates))
        }
        engine.act({ frame: wanted })
      },
    },
    ...fresh({
      options: several(sizes),
      begun: inProgress('nonogram', view),
      read: ([word]) => ({
        size: word === undefined ? engine.view!.next.nonogram : choose(word, sizes),
      }),
      start: (board) => engine.act({ nonogram: { new: board } }),
      wait: (board) => engine.act({ next: { nonogram: board } }),
    }),
  ]
}

function arrows(): Command[] {
  const view = engine.arrows!
  const sizes = first<ArrowsSize>(later.arrows.sizes, engine.level('arrowsSizes') + 1)
  const owner = (cell: number) =>
    view.arrows.findIndex(({ cells, gone }) => !gone && cells.includes(cell))
  return [
    {
      name: 'send',
      also: ['launch', 'tap', 'go'],
      takes: 'c4',
      about: say.about.send,
      follows: 'anything',
      run: (words) => {
        if (view.done) refuse(say.over)
        const cells = cellsAt(words, view)
        const at = owner(cells[0]!)
        if (at < 0) refuse(say.nothingThere)
        const blocked = cells.length === 1 && obstacle(at, view)
        for (const cell of cells) engine.act({ arrows: { launch: { cell } } })
        // It counts, as it would with a tap.
        if (blocked) return later.arrows.bumped
      },
    },
    {
      name: 'override',
      also: ['force'],
      takes: 'c4',
      about: say.about.override,
      follows: 1,
      known: () => view.force > 0,
      run: ([word]) => {
        if (view.done) refuse(say.over)
        const cell = cellAt(word, view)
        if (view.force === 0) refuse(say.noneLeft)
        if (owner(cell) < 0) refuse(say.nothingThere)
        engine.act({ arrows: { force: { cell } } })
      },
    },
    ...fresh({
      options: several(sizes),
      begun: inProgress('arrows', view),
      read: ([word]) => ({
        size: word === undefined ? engine.view!.next.arrows : choose(word, sizes),
      }),
      start: (board) => engine.act({ arrows: { new: board } }),
      wait: (board) => engine.act({ next: { arrows: board } }),
    }),
  ]
}

function password(): Command[] {
  const view = engine.password!
  const words = later.password
  const named = Object.fromEntries(view.choices.map((game) => [folders[game], text.games[game]]))
  const pick = (word = '') => {
    const name = choose(word, named)
    return view.choices.find((game) => folders[game] === name)!
  }
  const put = (at: number, game: GameId | null) => engine.act({ password: { put: { at, game } } })
  /** Nothing can be moved then. */
  const settled = () => {
    if (view.prize) refuse(say.over)
    if (view.won) refuse(words.waiting(view.won.filter((won) => !won).length))
  }
  return [
    {
      name: 'try',
      also: ['guess', 'crack', 'login'],
      takes: view.choices
        .slice(0, view.slots.length)
        .map((game) => folders[game])
        .join(' '),
      about: say.about.try,
      known: () => !view.prize,
      follows: 'anything',
      complete: (before) => Object.keys(named).filter((name) => !before.includes(name)),
      run: (all) => {
        settled()
        const guess = all.length > 0 ? all.map((word) => pick(word)) : view.slots
        const several = new Set(guess.filter(Boolean)).size
        if (several !== view.slots.length || several !== guess.length) {
          refuse(words.takes(view.slots.length))
        }
        if (view.guesses.some(({ games }) => games.join() === guess.join())) refuse(words.tried)
        if (all.length > 0) {
          // What is on the note stays, or else this isn't what was meant.
          if (view.sticky !== null && guess[view.sticky] !== view.slots[view.sticky]) {
            refuse(words.sticky(view.sticky + 1, text.games[view.slots[view.sticky]!]))
          }
          const free = view.slots.flatMap((_, at) => (at === view.sticky ? [] : [at]))
          free.forEach((at) => put(at, null))
          free.forEach((at) => put(at, guess[at]!))
        }
        engine.act({ password: 'try' })
      },
    },
    {
      name: 'put',
      takes: `1 ${folders[view.choices[0]!]}`,
      about: say.about.put,
      known: () => !view.prize && !view.won,
      follows: 2,
      complete: (words) =>
        words.length === 0 ? view.slots.map((_, at) => `${at + 1}`) : Object.keys(named),
      run: ([place, word]) => {
        settled()
        const at = Number(place) - 1
        if (!view.slots[at] && view.slots[at] !== null) {
          refuse(say.oneOf(view.slots.map((_, at) => `${at + 1}`)))
        }
        const game = pick(word)
        const noted = view.sticky === null ? null : view.slots[view.sticky]
        if (at === view.sticky || (game && game === noted)) {
          refuse(words.sticky(view.sticky! + 1, text.games[noted!]))
        }
        put(at, game)
      },
    },
    {
      name: 'fill',
      also: ['autofill'],
      about: say.about.autofill,
      known: () => view.canFill,
      run: () => {
        settled()
        if (!view.canFill) refuse(say.notYet)
        engine.act({ password: 'fill' })
      },
    },
    {
      name: 'next',
      also: ['new'],
      about: say.about.next,
      known: () => view.prize !== null,
      flags: FORCE,
      run: () => (view.prize ? engine.act({ password: 'next' }) : refuse(say.notYet)),
    },
    switched(
      'codebreaker',
      ['breaker', 'copilot', 'helper'],
      say.about.codebreaker,
      view.alone,
      (alone) => engine.act({ password: { alone } }),
    ),
  ]
}

/** Switches somebody on or off, whichever they aren't, once they are there. */
const switched = (
  name: string,
  also: string[],
  about: string,
  on: boolean | null,
  turn: (on: boolean) => void,
): Command => ({
  name,
  also,
  about,
  known: () => on !== null,
  follows: 1,
  complete: () => ['on', 'off'],
  run: ([word]) => {
    if (on === null) return refuse(say.notYet)
    const next = turned(word, on)
    turn(next)
    return next ? say.on : say.off
  },
})

function reversi(): Command[] {
  const view = engine.reversi!
  const words = later.reversi
  const manual = engine.noHelp('reversi')
  return [
    {
      name: 'put',
      also: ['place', 'move'],
      takes: !manual && view.moves[0] ? cellName(view.moves[0].cell, view.width) : 'c4',
      about: say.about.disc,
      known: () => view.turn !== null,
      follows: 1,
      complete: () => (manual ? [] : view.moves.map(({ cell }) => cellName(cell, view.width))),
      run: ([word]) => {
        if (!view.turn) refuse(say.over)
        const cell = cellAt(word, { width: view.width, height: view.width })
        if (view.turn === 'them') refuse(words.thinking(engine.view!.build.edition - 1))
        if (!view.moves.some((move) => move.cell === cell)) {
          if (manual) refuse(say.notYet)
          refuse(say.oneOf(view.moves.map(({ cell }) => cellName(cell, view.width))))
        }
        engine.act({ reversi: { put: { cell } } })
      },
    },
    {
      name: 'new',
      also: ['next'],
      about: say.about.new,
      known: () => view.turn === null,
      flags: FORCE,
      run: () => (view.turn ? refuse(say.notYet) : engine.act({ reversi: 'next' })),
    },
    {
      name: 'undo',
      also: ['back'],
      about: say.about.undo,
      known: () => view.canUndo,
      run: () => (view.canUndo ? engine.act({ reversi: 'undo' }) : refuse(say.notYet)),
    },
    switched('autoplay', ['auto', 'copilot', 'helper'], say.about.autoplay, view.alone, (alone) =>
      engine.act({ reversi: { alone } }),
    ),
  ]
}

function life(): Command[] {
  const view = engine.life!
  const named = Object.fromEntries(view.games.map((game) => [folders[game], text.games[game]]))
  const edge = (view.width - view.plot) / 2
  const plot = { width: view.plot, height: view.plot }
  const alive = view.cells.filter(Boolean).length
  const play = (move: LifeMove) => engine.act({ life: move })
  return [
    {
      name: 'plant',
      also: ['put', 'cell'],
      takes: `f6 ${folders[view.games[0] ?? 'mines']}`,
      about: say.about.plant,
      follows: 'anything',
      complete: (words) => (words.length > 0 ? Object.keys(named) : []),
      run: (words) => {
        const last = words.at(-1) ?? ''
        const name = find(last, named)
        const game = view.games.find((game) => folders[game] === name) ?? view.games[0]!
        if (view.step !== null) refuse(say.stopFirst)
        // Check the whole selection before sending any edits. A single command
        // can move a seed, even if its destination is listed first.
        const remove: number[] = []
        const plant: number[] = []
        let count = alive
        for (const at of cellsAt(name ? words.slice(0, -1) : words, plot)) {
          const cell = (Math.floor(at / view.plot) + edge) * view.width + (at % view.plot) + edge
          const there = view.cells[cell]
          if (there === game) {
            remove.push(cell)
            count--
          } else {
            plant.push(cell)
            if (!there) count++
          }
        }
        if (count > view.seeds) refuse(say.seedLimit(view.seeds))
        for (const cell of remove) play({ put: { cell, game: null } })
        for (const cell of plant) play({ put: { cell, game } })
      },
    },
    {
      name: 'grow',
      also: ['run', 'start'],
      about: say.about.grow,
      known: () => view.step === null,
      run: () => {
        if (view.step !== null) refuse(say.notYet)
        if (alive === 0) refuse(later.life.empty)
        play('start')
      },
    },
    {
      name: 'stop',
      about: say.about.stop,
      known: () => view.step !== null,
      run: () => (view.step === null ? refuse(say.notYet) : play('stop')),
    },
    { name: 'weed', about: say.about.weed, run: () => play('clear') },
    {
      name: 'replant',
      also: ['again'],
      about: say.about.replant,
      known: () => view.canRepeat,
      run: () => (view.canRepeat ? play('again') : refuse(say.notYet)),
    },
    {
      name: 'hire',
      about: say.about.hire,
      known: () => view.step === view.steps,
      run: () => {
        if (view.step !== view.steps) refuse(say.notYet)
        if (alive === 0) refuse(later.life.over(0, view.steps))
        play('hire')
      },
    },
    switched('gardener', ['auto', 'copilot', 'helper'], say.about.gardener, view.alone, (alone) =>
      play({ alone }),
    ),
  ]
}

const all: Record<Play, () => Command[]> = {
  mines,
  merge,
  tower,
  snake,
  sudoku,
  pipes,
  nonogram,
  arrows,
  password,
  reversi,
  life,
}

/** What the board of a game understands right now. */
export const boardCommands = (game: Play): Command[] => (engine.isOpen(game) ? all[game]() : [])
