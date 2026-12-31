/** What help doesn't mention. */
import { prefersReducedMotion } from 'svelte/motion'
import { engine } from '../engine/client.svelte'
import { games } from '../engine/games'
import { text } from '../text'
import { shellWords as say } from '../text/shell'
import { appearance } from '../themes/appearance.svelte'
import { plain } from './choose'
import { folders } from './folders'
import { art, line, refuse, rows, type Command, type Piece, type Reply } from './reply'
import type { Shell } from './shell.svelte'
import { QUESTION } from './tree'

const DAY_MS = 86_400_000
/** Where the count of days begins. Nobody remembers why. */
const SINCE = -11_200_000
const GONE_MS = 2600

/** What a trick does to the page, for as long as it lasts. */
class Stage {
  /** Everything has been deleted, for now. */
  gone = $state(false)
}
export const stage = new Stage()

/** Shows one picture after another as the answer to the last command. */
async function show(shell: Shell, frames: Piece[][], each: number) {
  const { id } = shell.entries.at(-1)!
  // Those who want less motion see how it ends.
  const shown = prefersReducedMotion.current ? frames.slice(-1) : frames
  for (const frame of shown) {
    if (!shell.redraw(id, frame)) return
    await new Promise((resolve) => setTimeout(resolve, each))
  }
}

const later = (run: () => void) => void setTimeout(run)

const GHOST = `
   .-"-.
  /     \\
 |  o o  |
 |   O   |
 |       |
 '^v^v^v^'`

const COW = (said: string) => ` ${'_'.repeat(said.length + 2)}
< ${said} >
 ${'-'.repeat(said.length + 2)}
      \\    ,_     _,
       \\    \\'-----'/
        ~~~(  o   o  )~~~
            \\  ___  /
            ( (. .) )
             '--U--'`

const TRAIN = [
  '   o O  o                          ',
  '    __    __   ________            ',
  '    )(   (__)  |  __  |   _______  ',
  ' .-_||____||___| |__| |  | [] [] | ',
  ' |             |      |==|       | ',
  '/|_____________|______|  |_______| ',
  ' (_)(_) (___)(___)(_)     (o) (o)  ',
]
const TRACK = 38

const train = (at: number) =>
  TRAIN.map((wagon) => (' '.repeat(TRACK) + wagon + ' '.repeat(TRACK)).slice(at, at + TRACK)).join(
    '\n',
  )

const THOUGHT = `
   .--------.
  (  o o o  )
   '--------'
      O
    o`

const noughts = (moves: string) => {
  const at = (cell: number) => {
    const turn = moves.indexOf(String(cell))
    return turn < 0 ? ' ' : turn % 2 === 0 ? 'X' : 'O'
  }
  const row = (y: number) => ` ${[0, 1, 2].map((x) => at(y * 3 + x)).join(' | ')} `
  return [0, 1, 2].map(row).join('\n---+---+---\n')
}
/** Games of noughts and crosses in which nobody makes a mistake. */
const DRAWS = ['402618357', '048627153', '240861735']

function war(shell: Shell) {
  const frames = DRAWS.flatMap((game) =>
    Array.from({ length: game.length + 1 }, (_, moves) => [art(noughts(game.slice(0, moves)))]),
  )
  const end = [...frames.at(-1)!, line(say.tricks.warOver)]
  later(async () => {
    await show(shell, [...frames, end], 90)
    engine.achieve('warGames')
  })
  return [art(noughts(''))]
}

function removeAll(shell: Shell): Reply {
  const lines = say.tricks.rmAll.split('\n')
  later(async () => {
    stage.gone = true
    setTimeout(() => (stage.gone = false), GONE_MS)
    const frames = lines.map((_, at) => [line(lines.slice(0, at + 1).join('\n'))])
    await show(shell, frames, GONE_MS / lines.length)
    engine.achieve('rmRf')
  })
  return [line(lines[0]!)]
}

/** The other colour of old screens. */
export function amber(): Reply {
  if (!appearance.theme!.palettes.amber) return say.tricks.amberElsewhere
  engine.achieve('amber')
  appearance.choose('amber')
  return say.tricks.amber
}

function vim(shell: Shell): Reply {
  shell.trap = (word) => {
    if (!/^:(q|wq|x|qa|wqa)!?$|^ZZ$/.test(word)) return refuse(say.tricks.notVim(word))
    shell.trap = undefined
    engine.achieve('quitVim')
    return say.tricks.quitVim
  }
  return say.tricks.vim
}

function fetchInfo(): Reply {
  const { fetch } = say.tricks
  const { build, crews, volume } = engine
  const agents = games.reduce((sum, game) => sum + crews!.boards[game].length, 0)
  const info = [
    ['still-thinking', `${volume?.number ?? 1}.${build!.edition}`],
    [fetch.parameters, text.amount(build!.acclaim)],
    [fetch.agents, String(agents)],
    [fetch.uptime, fetch.forever],
    [fetch.users, fetch.one],
  ]
  return [art(THOUGHT), line(info.map(([name, value]) => `${name}: ${value}`).join('\n'))]
}

const isSandwich = (words: string[]) => /sandwich|三明治/.test(words.join(' '))
const isAll = (words: string[]) =>
  words.some((word) => /^-(rf|fr|r|f)$|^--/.test(word)) &&
  words.some((word) => /^(\/|\/\*|~|\*|\.)$/.test(word))

export function hidden(shell: Shell): Command[] {
  const says = (name: string, what: string, also: string[] = []): Command => ({
    name,
    also,
    run: () => what,
  })
  /** The same for what nobody types on its own. */
  const shrugs = (...all: Parameters<typeof says>): Command => ({
    ...says(...all),
    follows: 'anything',
  })
  const { tricks } = say
  const agents = () => games.filter((game) => engine.crews!.boards[game].length > 0)
  const thinks = (name: string, about: string, run = 'ps') => ({ run, name, about })
  const commands: Command[] = [
    {
      name: 'sudo',
      also: ['su', 'doas'],
      follows: 'anything',
      run: (words) => {
        const [name, ...rest] = words
        if (name === 'make' && isSandwich(rest)) {
          engine.achieve('sandwich')
          return tricks.sudoSandwich
        }
        if (name === 'rm' && isAll(rest)) return removeAll(shell)
        if (words.some((word) => shell.at(word)?.name === QUESTION)) {
          engine.achieve('unanswered')
          return refuse(tricks.sudoQuestion)
        }
        return refuse(tricks.sudo)
      },
    },
    {
      name: 'make',
      follows: 'anything',
      run: (words) => refuse(isSandwich(words) ? tricks.sandwich : tricks.make),
    },
    {
      name: 'rm',
      also: ['del', 'format'],
      follows: 'anything',
      run: (words) => (isAll(words) ? removeAll(shell) : refuse(tricks.rm)),
    },
    {
      name: 'games',
      also: ['list'],
      run: () => [
        rows([
          ...shell
            .around!.pages.filter(({ id }) => id !== 'progress')
            .map(({ id, name }) => ({ run: `cd ${folders[id]}`, name: folders[id], about: name })),
          { run: 'play war', name: 'war', about: tricks.war },
        ]),
      ],
    },
    {
      name: 'play',
      follows: 'name',
      run: ([word = '']) => {
        const wanted = plain(word)
        if (/war|战争/.test(wanted)) {
          return { ask: tricks.warQuestion, yes: () => tricks.chess, no: () => war(shell) }
        }
        if (/chess|象棋/.test(wanted)) return tricks.chess
        if (!shell.turn(wanted)) refuse(say.noFolder(wanted))
      },
    },
    {
      name: 'global',
      also: ['war'],
      follows: 'anything',
      run: () => shell.find('play')!.run(['war'], 'play', ''),
    },
    { name: 'amber', run: amber },
    {
      name: 'vim',
      also: ['vi', 'nvim', 'emacs', 'nano', 'ed'],
      follows: 'anything',
      run: () => vim(shell),
    },
    {
      name: 'ps',
      also: ['top', 'htop', 'jobs'],
      follows: 1,
      flags: 'aef',
      run: ([word], name) => {
        if (word !== undefined && word !== 'aux') refuse(say.surplus(name, word))
        return [
          rows([
            thinks('1', `think       ${tricks.ps.think}`),
            ...agents().map((game, at) =>
              thinks(
                String(at + 2),
                `${folders[game].padEnd(11)} ${tricks.ps.agent}`,
                `cd ${folders[game]}`,
              ),
            ),
          ]),
        ]
      },
    },
    {
      name: 'uptime',
      run: () => tricks.uptime(Math.floor(Date.now() / DAY_MS) - SINCE),
    },
    {
      name: 'uname',
      also: ['version', 'ver'],
      flags: 'amnrsv',
      run: () => tricks.uname(engine.volume?.number ?? 1, engine.build!.edition),
    },
    { name: 'neofetch', also: ['fastfetch', 'screenfetch'], run: fetchInfo },
    { name: 'boo', also: ['ghost', '+boo'], run: () => [art(GHOST)] },
    {
      name: 'cowsay',
      also: ['cow'],
      follows: 'anything',
      run: (words) => [art(COW(words.join(' ').slice(0, 30) || tricks.cow))],
    },
    {
      name: 'sl',
      run: () => {
        const steps = Array.from({ length: 24 }, (_, at) => [art(train(at * 3))])
        const parked = [art(train(TRACK - 2))]
        later(() => show(shell, [...steps, parked], 90))
        return [art(train(0))]
      },
    },
    {
      name: 'fortune',
      run: () => tricks.fortunes[Math.floor(Math.random() * tricks.fortunes.length)]!,
    },
    { name: 'echo', follows: 'anything', run: (words) => words.join(' ') || tricks.echo },
    { name: 'pwd', run: () => shell.path },
    {
      name: 'who',
      also: ['w', 'users'],
      follows: 'name',
      run: ([word], name) => {
        if (word === undefined) return tricks.who
        return plain(word) === 'am i' ? tricks.whoami : refuse(say.surplus(name, word))
      },
    },
    says('last', tricks.last, ['lastlog']),
    says('whoami', tricks.whoami, ['id']),
    says('date', tricks.date, ['time', 'cal']),
    shrugs('ping', tricks.ping),
    shrugs('mail', tricks.mail),
    shrugs('talk', tricks.talk, ['wall', 'chat', 'ask']),
    shrugs('git', tricks.git, ['jj', 'svn', 'hg']),
    shrugs('ssh', tricks.ssh, ['curl', 'wget', 'telnet', 'ftp', 'nc']),
    shrugs('coffee', tricks.coffee, ['brew', 'tea']),
    shrugs('hello', tricks.hello, ['hi', 'hey', '你好']),
    says('xyzzy', tricks.xyzzy, ['plugh']),
  ]
  return commands
}
