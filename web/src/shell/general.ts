/** The commands that work everywhere. */
import { engine } from '../engine/client.svelte'
import { games, makes, plugs } from '../engine/games'
import type { GameId, MinesSize, Offer, Plug, Stock, Upgrade } from '../engine/protocol'
import { sound } from '../sound/sound.svelte'
import { text } from '../text'
import { later } from '../text/later'
import { shellWords as say } from '../text/shell'
import { notations, numbers } from '../text/notation.svelte'
import { menuWords } from '../text/menu'
import { languages, speech } from '../text/speech.svelte'
import { appearance } from '../themes/appearance.svelte'
import { offered, RANDOM, type Choice } from '../themes'
import type { PageLink, Tool } from '../themes/types'
import { menu, type MenuTab } from '../ui/menu.svelte'
import type { PageId } from '../ui/Nav.svelte'
import { costs, soldOn } from '../ui/shop'
import { tips } from '../ui/tips.svelte'
import { update } from '../ui/update.svelte'
import { choose, find, plain } from './choose'
import { folders } from './folders'
import { hookCommands } from './hooks'
import { line, refuse, rows, type Command, type Reply, type Row } from './reply'
import type { Shell } from './shell.svelte'
import { amber } from './tricks.svelte'

export const QUESTION = 'question.txt'
export const README = 'readme.txt'

export function pageOf(word: string, pages: PageLink[]): PageId | undefined {
  const names = pages.map(({ id, name }) => [id, name])
  const wanted = word.replace(/^~?\/|\/$/g, '')
  const folder = pages.find(({ id }) => folders[id] === plain(wanted))
  return folder?.id ?? find(wanted, Object.fromEntries(names) as Partial<Record<PageId, string>>)
}

/** Things that players know by another word */
const called: Record<string, string> = { crew: 'agent', helper: 'copilot' }

/** A short name for something on sale: what is left of `minesYield` on that page. */
export function shortName(upgrade: Upgrade): string {
  const opens = /^(merge|tower|snake)Desk$/.exec(upgrade)?.[1]
  if (opens) return folders[opens as GameId]
  const start = [...games, 'study'].find((game) => upgrade.startsWith(game))
  const rest = ((start && upgrade.slice(start.length)) || upgrade).toLowerCase()
  return called[rest] ?? rest
}

const isAll = ([word]: string[]) => word !== undefined && ['all', '全部'].includes(plain(word))

/** What is written next to a skill that somebody has. */
const learnt = (on: boolean | null) =>
  on === null ? later.progress.known : on ? later.progress.on : later.progress.off

const onSale = (page: PageId): Offer[] =>
  page === 'progress'
    ? []
    : (engine.offers ?? []).filter(({ upgrade, price }) => price && soldOn(upgrade) === page)

const priceOf = (price: Stock) =>
  costs(price)
    .map((name) => `${text.price(price[name])} ${text.stock[name].toLowerCase()}`)
    .join(' + ') || text.shop.free

/** Finds something on sale by its short name, or by the one on its button. */
function offerFor(words: string[], here: PageId, pages: PageLink[]): Offer {
  const whole = words.join(' ')
  const [folder, rest] = whole.includes('/') ? whole.split('/', 2) : [undefined, whole]
  const page = folder === undefined ? here : pageOf(folder, pages)
  if (!page) return refuse(say.noFolder(folder!))
  const offers = onSale(page)
  const names = Object.fromEntries(
    offers.map(({ upgrade }) => [shortName(upgrade), text.shop.upgrades[upgrade].name]),
  )
  const name = find(rest!, names)
  const offer = offers.find(({ upgrade }) => shortName(upgrade) === name)
  return offer ?? refuse(say.notOnSale(whole))
}

const seconds = (word: string) => {
  const [, digits, unit] = /^(\d+)\s*(s|m|min)?$/i.exec(word) ?? []
  return digits ? Number(digits) * (unit && unit.toLowerCase() !== 's' ? 60 : 1) : undefined
}
const lengthName = (seconds: number) => (seconds < 60 ? `${seconds}s` : `${seconds / 60}m`)

export function general(shell: Shell): Command[] {
  const { pages, page, tools } = shell.around!
  const game = page === 'progress' ? undefined : page
  const saleNames = () => onSale(page).map(({ upgrade }) => shortName(upgrade))
  const folderNames = () => pages.map(({ id }) => folders[id])
  const surge = engine.power?.surge
  const press = (id: Tool['id'], also: string[] = []): Command => ({
    name: id,
    also,
    about: id in say.about ? say.about[id as keyof typeof say.about] : undefined,
    known: () => tools.some((tool) => tool.id === id),
    run: () => tools.find((tool) => tool.id === id)?.press(),
  })

  const openMenu = (tab?: MenuTab) => {
    if (tab) menu.tab = tab
    press('menu').run([], '')
  }

  const pluggable = () => {
    const crews = plugs.filter((plug) => plug === 'hand' || engine.level(`${plug}Crew`) > 0)
    return Object.fromEntries(
      crews.map((plug) => [
        plug === 'hand' ? 'hand' : folders[plug],
        plug === 'hand' ? text.power.plugHand : text.games[plug],
      ]),
    )
  }
  const plugged = (): Reply => [
    rows(
      Object.entries(pluggable()).map(([name, about]) => {
        const plug = plugs.find((plug) => (plug === 'hand' ? plug : folders[plug]) === name)!
        const on = engine.power!.plugged[plugs.indexOf(plug)]
        return {
          run: `${on ? 'unplug' : 'plug'} ${name}`,
          name,
          about,
          note: on ? say.on : say.off,
          soft: !on,
        }
      }),
    ),
  ]
  const plug = (on: boolean) => (words: string[]) => {
    if (!engine.power) return refuse(say.notYet)
    if (words.length === 0) return plugged()
    if (engine.power.balanced) return refuse(`${text.power.balanced}.`)
    const name = choose(words[0]!, pluggable())
    const plug = plugs.find((plug) => (plug === 'hand' ? plug : folders[plug]) === name) as Plug
    engine.act({ plug: { plug, on } })
  }

  return [
    {
      name: 'help',
      also: ['man', '?', 'commands', '帮助', 'ヘルプ', '도움말', 'ayuda', 'hilfe', 'aide'],
      about: say.about.help,
      complete: () => shell.known.map(({ name }) => name),
      run: ([word]) => {
        if (word !== undefined) {
          const command = shell.find(word)
          if (!command?.about) return refuse(say.unknown(word))
          return [rows([helpRow(command)])]
        }
        const all = shell.known.filter(({ about }) => about)
        const here = all.findIndex(({ name }) => name === 'help')
        return [
          ...(here > 0
            ? [line(`${say.here}:`, true), rows(shortened(all.slice(0, here).map(helpRow)))]
            : []),
          line(`${say.anywhere}:`, true),
          rows(all.slice(here).map(helpRow)),
          line(say.more, true),
        ]
      },
    },
    {
      name: 'ls',
      also: ['dir', 'll'],
      about: say.about.ls,
      run: () => [
        rows([
          ...pages.map(({ id, name, hint }) => ({
            run: `cd ${folders[id]}`,
            name: `${folders[id]}/`,
            about: name,
            note: hint ? '*' : '',
          })),
          { run: `cat ${README}`, name: README, about: say.files.readable },
          { run: `cat ${QUESTION}`, name: QUESTION, about: say.files.locked, soft: true },
        ]),
      ],
    },
    {
      name: 'cd',
      also: ['open', 'go'],
      takes: folderNames().at(-1),
      about: say.about.cd,
      known: () => pages.length > 1,
      complete: folderNames,
      run: ([word]) => {
        if (word === undefined || word === '~' || word === '.') return
        if (word === '..' || word === '/') refuse(say.outsideHere)
        if (word === QUESTION || word === README) refuse(say.noFolder(word))
        if (!shell.turn(word)) refuse(say.noFolder(word))
      },
    },
    {
      name: 'cat',
      also: ['less', 'more', 'type', 'head', 'tail'],
      takes: README,
      about: say.about.cat,
      complete: () => [README, QUESTION],
      run: ([word]) => {
        if (word === undefined) return refuse(say.needsMore(`cat ${README}`))
        const file = word.replace(/^~?\/|^\.\//, '')
        if (file === README) return say.files.readme
        if (file === QUESTION) return refuse(say.denied(QUESTION))
        return refuse(pageOf(file, pages) ? say.isFolder(file) : say.noFile(file))
      },
    },
    {
      name: 'stock',
      also: ['df', 'free', 'status', 'du'],
      about: say.about.stock,
      known: () => engine.hasStarted,
      run: () => {
        const { stock, rates } = engine.view!
        const known = games.filter((game) => engine.isOpen(game)).map((game) => makes[game])
        return [
          rows(
            known.map((name) => ({
              run: `cd ${folders[games.find((game) => makes[game] === name)!]}`,
              name: text.stock[name].toLowerCase(),
              about: text.amount(stock[name]),
              note: text.rate(rates[name]),
            })),
          ),
        ]
      },
    },
    {
      name: 'shop',
      also: ['store', 'apt'],
      about: say.about.shop,
      known: () => engine.hasStarted,
      complete: folderNames,
      run: ([word]) => {
        const there = word === undefined ? page : pageOf(word, pages)
        if (!there) return refuse(say.noFolder(word!))
        const offers = onSale(there)
        if (offers.length === 0) return say.nothingOnSale
        const before = there === page ? '' : `${folders[there]}/`
        return [
          rows(
            offers.map(({ upgrade, price, now, next, affordable }) => {
              const { name, effect } = text.shop.upgrades[upgrade]
              return {
                run: `buy ${before}${shortName(upgrade)}`,
                name: before + shortName(upgrade),
                about: `${text.lead(name)}${effect(now, next)}`,
                note: priceOf(price!),
                soft: !affordable,
              }
            }),
          ),
        ]
      },
    },
    {
      name: 'buy',
      also: ['install'],
      takes: saleNames()[0],
      about: say.about.buy,
      known: () => engine.hasStarted,
      complete: () => [...saleNames(), ...(engine.view!.bulk === null ? [] : ['all'])],
      run: (words) => {
        const things = engine.view!.bulk
        if (things !== null && isAll(words)) {
          if (things === 0) refuse(say.tooDear)
          engine.act('buyAll')
          return say.bought(things)
        }
        if (words.length === 0) return refuse(say.needsMore(`buy ${saleNames()[0] ?? 'yield'}`))
        const offer = offerFor(words, page, pages)
        if (!offer.affordable) {
          const { stock } = engine.view!
          const short = costs(offer.price!).find((name) => stock[name] < offer.price![name])
          if (!short) return refuse(say.tooDear)
          return refuse(say.missing(offer.price![short] - stock[short], text.stock[short]))
        }
        engine.act({ buy: offer.upgrade })
        tips.bought(offer.upgrade)
      },
    },
    {
      name: 'queue',
      also: ['at', 'later'],
      takes: undefined,
      about: say.about.queue,
      known: () => Boolean(engine.queue),
      complete: saleNames,
      run: (words) => {
        const { queue } = engine
        if (!queue) return refuse(say.notYet)
        if (words.length === 0) {
          if (queue.upgrades.length === 0) return [line(say.empty, true)]
          return [
            rows(
              queue.upgrades.map((upgrade) => {
                const name = `${folders[soldOn(upgrade)]}/${shortName(upgrade)}`
                return { run: `queue ${name}`, name, about: text.shop.upgrades[upgrade].name }
              }),
            ),
          ]
        }
        const { upgrade } = offerFor(words, page, pages)
        const on = !queue.upgrades.includes(upgrade)
        if (on && queue.upgrades.length >= queue.slots) refuse(say.queueFull)
        engine.act({ queue: { upgrade, on } })
        const { name } = text.shop.upgrades[upgrade]
        return on ? say.queued(name) : say.unqueued(name)
      },
    },
    {
      name: 'turbo',
      also: ['surge', 'boost'],
      about: say.about.turbo,
      known: () => Boolean(surge) && game !== undefined && game !== 'snake',
      complete: () => surge?.choices.map((choice) => lengthName(choice.seconds)) ?? [],
      run: ([word]) => {
        if (!surge || !game || game === 'snake') return refuse(say.notYet)
        const { left } = surge.running[games.indexOf(game)]!
        if (word === undefined) {
          return [
            ...(left > 0 ? [line(text.power.left(left))] : []),
            rows(
              surge.choices.map((choice) => ({
                run: `turbo ${lengthName(choice.seconds)}`,
                name: lengthName(choice.seconds),
                about: text.power.surge(surge.pay),
                note: `${text.price(choice.price)}${text.power.charge}`,
                soft: !choice.affordable,
              })),
            ),
          ]
        }
        const choice = surge.choices.find((choice) => choice.seconds === seconds(word))
        if (!choice) {
          return refuse(say.oneOf(surge.choices.map((choice) => lengthName(choice.seconds))))
        }
        if (!choice.affordable) {
          refuse(say.missing(choice.price - engine.view!.stock.charge, text.stock.charge))
        }
        if (left + choice.seconds > surge.holds) refuse(say.full)
        engine.act({ surge: { game, length: choice.length } })
      },
    },
    {
      name: 'plug',
      about: say.about.plug,
      known: () => Boolean(engine.power),
      complete: () => Object.keys(pluggable()),
      run: plug(true),
    },
    {
      name: 'unplug',
      about: say.about.unplug,
      known: () => Boolean(engine.power?.plugged.some(Boolean)),
      complete: () => Object.keys(pluggable()),
      run: plug(false),
    },
    {
      name: 'copilot',
      also: ['helper'],
      about: say.about.copilot,
      known: () => game !== undefined && engine.level(`${game}Helper`) > 0,
      complete: () => ['on', 'off'],
      run: ([word]) => {
        if (!game || engine.level(`${game}Helper`) === 0) return refuse(say.notYet)
        const on = word === undefined ? !engine.view!.helping[games.indexOf(game)]! : word === 'on'
        engine.act({ help: { game, on } })
        return on ? say.on : say.off
      },
    },
    {
      name: 'agents',
      also: ['bots', 'crew'],
      about: say.about.agents,
      known: () => games.some((game) => engine.level(`${game}Crew`) > 0),
      complete: () =>
        game === 'mines'
          ? Object.keys(text.mines.sizes).slice(0, engine.crews!.plots)
          : game === 'merge'
            ? ['on', 'off']
            : [],
      run: ([word]) => {
        const { boards, orders, plots } = engine.crews!
        if (word === undefined) {
          const { rates } = engine.view!
          const busy = games.filter((game) => boards[game].length > 0)
          return [
            rows(
              busy.map((game) => ({
                run: `cd ${folders[game]}`,
                name: folders[game],
                about: say.agents(boards[game].length),
                note: text.rate(rates[makes[game]]),
              })),
            ),
          ]
        }
        if (game === 'mines') {
          const sizes = Object.fromEntries(Object.entries(text.mines.sizes).slice(0, plots))
          engine.act({ order: { ...orders, plot: choose(word, sizes) as MinesSize } })
        } else if (game === 'merge') {
          engine.act({ order: { ...orders, merging: choose(word, { on: '', off: '' }) === 'on' } })
        } else refuse(say.needsMore('agents'))
      },
    },
    {
      name: 'train',
      also: ['publish', 'ship'],
      about: say.about.train,
      known: () => engine.knowsVersions,
      run: () => {
        const { pending } = engine.build!
        if (pending === 0) refuse(say.notYet)
        return { ask: later.progress.question(pending), yes: () => engine.act('publish') }
      },
    },
    {
      name: 'learn',
      about: say.about.learn,
      known: () => engine.knowsVersions,
      complete: () => {
        const { talents } = engine.build!
        const open = talents.filter(({ canLearn, on }) => canLearn || on !== null)
        const all = talents.filter(({ canLearn }) => canLearn).length > 1 ? ['all'] : []
        return [...open.map(({ talent }) => plain(talent)), ...all]
      },
      run: (words) => {
        const { talents, unspent } = engine.build!
        if (words.length === 0) {
          const row = ({ talent, price, known, canLearn, on }: (typeof talents)[number]): Row => ({
            run: `learn ${plain(talent)}`,
            name: plain(talent),
            about: `${text.lead(later.progress.talent[talent].name)}${later.progress.talent[talent].about}`,
            note: known ? learnt(on) : later.progress.price(price),
            soft: !canLearn && on === null,
          })
          return [line(later.progress.unspent(unspent), true), rows(talents.map(row))]
        }
        if (isAll(words)) {
          if (!talents.some(({ canLearn }) => canLearn)) refuse(say.tooDear)
          return void engine.act('learnAll')
        }
        const names = Object.fromEntries(
          talents.map(({ talent }) => [plain(talent), later.progress.talent[talent].name]),
        )
        const wanted = choose(words.join(' '), names)
        const skill = talents.find(({ talent }) => plain(talent) === wanted)!
        const { talent, known, canLearn, on } = skill
        if (known && on !== null) {
          engine.act({ use: { talent, on: !on } })
          return on ? say.off : say.on
        }
        if (known) refuse(say.learnt)
        if (!canLearn) refuse(say.tooDear)
        engine.act({ learn: talent })
      },
    },
    {
      name: 'forget',
      about: say.about.forget,
      known: () => Boolean(engine.build?.canForget),
      run: () => {
        if (!engine.build!.canForget) refuse(say.notYet)
        engine.act('forget')
      },
    },
    ...hookCommands(),
    {
      name: 'generation',
      about: say.about.generation,
      known: () => Boolean(engine.volume),
      run: () => {
        if (!engine.volume) return refuse(say.notYet)
        shell.turn('training')
        return engine.volume.ready ? say.training : say.notYet
      },
    },
    {
      name: 'rules',
      also: ['howto', 'tutorial'],
      about: say.about.rules,
      known: () => game !== undefined,
      // The desk of the game listens for this key.
      run: () => void dispatchEvent(new KeyboardEvent('keydown', { key: '?' })),
    },
    {
      ...press('menu', ['settings', 'config']),
      takes: 'sound',
      complete: () => Object.keys(menuWords.tabs),
      run: ([word]) => openMenu(word === undefined ? undefined : choose(word, menuWords.tabs)),
    },
    { ...press('menu'), name: 'save', about: say.about.save, run: () => openMenu('save') },
    { ...press('menu'), name: 'share', about: say.about.share, run: () => openMenu('about') },
    press('log', ['stats', 'album']),
    {
      name: 'theme',
      takes: 'book',
      about: say.about.theme,
      complete: () => [...offered, RANDOM],
      run: ([word]) => {
        if (word === undefined) refuse(say.oneOf([...offered, RANDOM]))
        void appearance.wear(choose<Choice>(word!, menuWords.themes))
      },
    },
    {
      name: 'mode',
      also: ['color', 'colour'],
      about: say.about.mode,
      known: () => Object.keys(looks()).length > 1,
      complete: () => Object.keys(looks()),
      run: ([word]) => {
        if (word === undefined) refuse(say.oneOf(Object.keys(looks())))
        if (plain(word!) === 'amber') return amber()
        const mode = choose(word!, looks())
        if (mode === 'dark') engine.achieve('darkRoom')
        appearance.choose(mode)
      },
    },
    {
      name: 'set',
      about: say.about.set,
      known: () => appearance.offered.length > 0,
      complete: ([id, value]) => {
        if (value === undefined) return appearance.offered.map(([id]) => id)
        const option = appearance.theme!.options?.[id!]
        return option?.is === 'choice' ? [...option.of] : option?.is === 'switch' ? SWITCH : []
      },
      run: ([id, value]) => (id === undefined ? listOptions() : setOption(id, value)),
    },
    {
      name: 'lang',
      also: ['language', 'locale'],
      takes: speech.language === 'en' ? 'zh' : 'en',
      about: say.about.lang,
      complete: () => Object.keys(languages),
      run: ([word]) => {
        if (word === undefined) return press('language').run([], '')
        void speech.choose(choose(word!, languages))
      },
    },
    {
      name: 'numbers',
      also: ['notation', 'format'],
      takes: 'names',
      about: say.about.numbers,
      complete: () => [...notations],
      run: ([word]) => {
        if (word === undefined) refuse(say.oneOf([...notations]))
        numbers.choose(choose(word!, menuWords.notations))
      },
    },
    { name: 'mute', also: ['unmute', 'sound'], about: say.about.mute, run: () => sound.toggle() },
    {
      name: 'bg',
      also: ['background'],
      about: say.about.bg,
      complete: () => ['on', 'off'],
      run: ([word]) => {
        const background = word === undefined ? !sound.volumes.background : word === 'on'
        sound.set({ background })
        return background ? say.on : say.off
      },
    },
    {
      name: 'update',
      also: ['upgrade'],
      about: say.about.update,
      run: () => {
        void update.load()
        return say.updating
      },
    },
    {
      name: 'history',
      about: say.about.history,
      run: () => [
        rows(
          shell.past
            .slice(0, -1)
            .slice(-12)
            .map((past, at) => ({ run: past, name: `${at + 1}`, about: past })),
        ),
      ],
    },
    { name: 'clear', also: ['cls', 'reset'], about: say.about.clear, run: () => shell.clear() },
    {
      name: 'exit',
      also: ['logout', 'quit', 'bye'],
      about: say.about.exit,
      run: () => ({ ask: say.leave, yes: () => void appearance.wear('book') }),
    },
  ]
}

const SWITCH = ['on', 'off']

/** How the value of one of the theme's options is written. */
function written(id: string): string {
  const value = appearance.option(id)
  if (typeof value === 'number') return `${Math.round(value * 100)}%`
  return typeof value === 'string' ? value : value ? 'on' : 'off'
}

const listOptions = (): Reply => [
  rows(
    appearance.offered.map(([id, option]) => ({
      run:
        option.is === 'switch' ? `set ${id} ${appearance.option(id) ? 'off' : 'on'}` : `set ${id}`,
      name: id,
      about: appearance.names.options![id]!.name,
      note: written(id),
    })),
  ),
]

function setOption(word: string, value?: string): Reply {
  const names = Object.fromEntries(
    appearance.offered.map(([id]) => [id, appearance.names.options![id]!.name]),
  )
  const id = choose(word, names)
  const option = appearance.theme!.options![id]!
  if (option.is === 'switch') {
    if (value !== undefined && !SWITCH.includes(value)) refuse(say.oneOf(SWITCH))
    appearance.change(id, value === undefined ? !appearance.option(id) : value === 'on')
  } else if (option.is === 'choice') {
    const answers = appearance.names.options![id]!.of!
    if (value === undefined) refuse(say.oneOf(Object.keys(answers)))
    appearance.change(id, choose(value!, answers))
  } else {
    const percent = Number.parseFloat(value ?? '')
    if (!(percent >= 0 && percent <= 100)) refuse(say.oneOf(['0%', '50%', '100%']))
    appearance.change(id, percent / 100)
  }
  return `${id} ${written(id)}`
}

/** The palettes that the player knows of. */
export function looks(): Record<string, string> {
  const { palettes } = appearance.theme!
  const known = Object.entries(palettes).filter(
    ([, { secret }]) => !secret || engine.feats?.got.includes(secret),
  )
  return Object.fromEntries(known.map(([id]) => [id, appearance.names.palettes[id] ?? id]))
}

const helpRow = ({ name, takes, about }: Command): Row => ({
  run: name,
  name: takes ? `${name} ${takes}` : name,
  about: about!,
})

/** Says only once what several commands have in common, such as the four directions. */
function shortened(all: Row[]): Row[] {
  const seen = new Map<string, Row>()
  for (const row of all) {
    const before = seen.get(row.about)
    if (before) before.name += `, ${row.name}`
    else seen.set(row.about, { ...row })
  }
  return [...seen.values()]
}
