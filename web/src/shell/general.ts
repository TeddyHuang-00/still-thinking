/** The commands that work everywhere. */
import { engine } from '../engine/client.svelte'
import { games, guests, isGame, makes, plugs } from '../engine/games'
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
import type { Tool } from '../themes/types'
import { menu, type MenuTab } from '../ui/menu.svelte'
import type { PageId } from '../engine/games'
import { costs, soldOn } from '../ui/shop'
import { tips } from '../ui/tips.svelte'
import { update } from '../ui/update.svelte'
import { choose, find, plain } from './choose'
import { folders, resolve } from './folders'
import { hookCommands } from './hooks'
import { turned } from './obey'
import { line, refuse, rows, type Command, type Reply, type Row } from './reply'
import type { Shell } from './shell.svelte'
import { follow, README, type Node } from './tree'
import { amber } from './tricks.svelte'

/** Things that players know by another word */
const called: Record<string, string> = {
  crew: 'agent',
  helper: 'copilot',
  passwordHelper: 'codebreaker',
  reversiHelper: 'autoplay',
  lifeHelper: 'gardener',
}

/** A short name for something on sale: what is left of `minesYield` on that page. */
export function shortName(upgrade: Upgrade): string {
  const opens = /^(merge|tower|snake)Desk$/.exec(upgrade)?.[1]
  if (opens) return folders[opens as GameId]
  const start = [...games, ...guests, 'study'].find((game) => upgrade.startsWith(game))
  const rest = ((start && upgrade.slice(start.length)) || upgrade).toLowerCase()
  return called[upgrade] ?? called[rest] ?? rest
}

const isAll = (word: string) => ['all', '全部'].includes(plain(word))

/** What is written next to a skill that somebody has. */
const learnt = (on: boolean | null) =>
  on === null ? later.progress.known : on ? later.progress.on : later.progress.off

const onSale = (page: PageId): Offer[] =>
  page === 'progress'
    ? []
    : (engine.offers ?? []).filter(({ upgrade, price }) => price && soldOn(upgrade) === page)

const priceOf = (price: Stock) =>
  costs(price)
    .map((name) => `${text.price(price[name])} ${text.within(text.stock[name])}`)
    .join(' + ') || text.shop.free

/** Finds something on sale by its short name, or by the one on its button: `hanoi/yield`. */
function offerFor(whole: string, shell: Shell): Offer {
  const cut = whole.lastIndexOf('/')
  const [folder, rest] = [whole.slice(0, Math.max(0, cut)), whole.slice(cut + 1)]
  const page = cut < 0 ? shell.around!.page : shell.page(folder)
  if (!page) return refuse(say.noFolder(folder))
  const offers = onSale(page)
  const names = Object.fromEntries(
    offers.map(({ upgrade }) => [shortName(upgrade), text.shop.upgrades[upgrade].name]),
  )
  const name = find(rest, names)
  const offer = offers.find(({ upgrade }) => shortName(upgrade) === name)
  return offer ?? refuse(say.notOnSale(whole))
}

const seconds = (word: string) => {
  const [, digits, unit] = /^(\d+)\s*(s|m|min)?$/i.exec(word) ?? []
  return digits ? Number(digits) * (unit && unit.toLowerCase() !== 's' ? 60 : 1) : undefined
}

/** What somebody can do about something that lies in a folder, which is reached by `way`. */
function rowOf(node: Node, way: string): Row {
  const { name, about } = node
  const there = way + name
  if (node.is === 'file') return { run: `cat ${there}`, name, about, soft: node.locked }
  // A page shows what is in it. Anywhere else, somebody has to look.
  if (!node.page) return { run: `cd ${there}; ls`, name: `${name}/`, about }
  return { run: `cd ${there}`, name: `${name}/`, about, note: node.hint ? '*' : '' }
}

const lengthName = (seconds: number) => (seconds < 60 ? `${seconds}s` : `${seconds / 60}m`)

export function general(shell: Shell): Command[] {
  const { pages, page, tools } = shell.around!
  const game = isGame(page) ? page : undefined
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

  /** What a path could become. In every folder but the first, there is a way out. */
  const paths = (word = '', files = true, elsewhere: string[] = []) => {
    const way = word.slice(0, word.lastIndexOf('/') + 1)
    const there = shell.at(way || '.')
    if (there?.is !== 'folder') return []
    const inside = there
      .holds()
      .filter(({ is, name }) => (files || is === 'folder') && !name.includes(' '))
      .map(({ is, name }) => (is === 'folder' ? `${name}/` : name))
    const others = way === '' ? elsewhere.map((name) => `${name}/`) : []
    const up = there.path === '/' ? [] : ['../']
    return [...new Set([...inside, ...others, ...up])].map((name) => way + name)
  }
  /** A file to read, for those who don't name one. */
  const example = () => {
    const here = shell.at('.')
    const file = here?.is === 'folder' && here.holds().find(({ is }) => is === 'file')
    return `cat ${file ? file.name : `~/${README}`}`
  }

  const openMenu = (tab?: MenuTab) => {
    if (tab) menu.tab = tab
    press('menu').run([], '', '')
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
  const plug =
    (on: boolean) =>
    ([word]: string[]) => {
      if (!engine.power) return refuse(say.notYet)
      if (word === undefined) return plugged()
      if (engine.power.balanced) return refuse(text.power.balanced)
      const name = choose(word, pluggable())
      const plug = plugs.find((plug) => (plug === 'hand' ? plug : folders[plug]) === name) as Plug
      engine.act({ plug: { plug, on } })
    }

  return [
    {
      name: 'help',
      also: ['man', '?', 'commands', '帮助', 'ヘルプ', '도움말', 'ayuda', 'hilfe', 'aide'],
      about: say.about.help,
      follows: 1,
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
            ? [line(say.here, true), rows(shortened(all.slice(0, here).map(helpRow)))]
            : []),
          line(say.anywhere, true),
          rows(all.slice(here).map(helpRow)),
          line(say.more, true),
        ]
      },
    },
    {
      name: 'ls',
      also: ['dir', 'll'],
      about: say.about.ls,
      follows: 'name',
      flags: 'alh',
      enters: true,
      complete: ([word]) => paths(word),
      run: ([word], _, flags) => {
        const node = shell.at(word ?? '.')
        if (!node) return refuse(say.noFile(word!))
        if (node.is === 'file') return [rows([rowOf(node, word!.slice(0, -node.name.length))])]
        const way = word === undefined ? '' : word.replace(/\/*$/, '/')
        const dots = [`${way}.`, `${way}..`].map((there) => ({
          run: `cd ${there}; ls`,
          name: `${there.slice(way.length)}/`,
          about: '',
        }))
        const inside = node.holds().map((each) => rowOf(each, way))
        const all = flags.includes('a') ? [...dots, ...inside] : inside
        return [all.length > 0 ? rows(all) : line(say.empty, true)]
      },
    },
    {
      name: 'cd',
      also: ['open', 'go'],
      takes: folderNames().at(-1),
      about: say.about.cd,
      known: () => pages.length > 1,
      follows: 'name',
      enters: true,
      // Pages are found from everywhere.
      complete: ([word]) => paths(word, false, folderNames()),
      run: ([word = '~']) => {
        const path = word === '-' ? shell.before : resolve(word, shell.path)
        if (word !== '-' && path === undefined) refuse(say.outsideHere)
        const node = path === undefined ? undefined : follow(path, pages)
        if (node?.is === 'folder') shell.enter(node)
        else if (!shell.turn(word)) refuse(say.noFolder(word))
      },
    },
    {
      name: 'cat',
      also: ['less', 'more', 'type', 'head', 'tail'],
      takes: example().slice('cat '.length),
      about: say.about.cat,
      follows: 'anything',
      complete: (words) => paths(words.at(-1)),
      run: (words) => {
        if (words.length === 0) return refuse(say.needsMore(example()))
        // Boards have a space in their names.
        const whole = words.join(' ')
        return (shell.at(whole) ? [whole] : words).flatMap((word) => {
          const node = shell.at(word)
          if (!node) return refuse(say.noFile(word))
          return node.is === 'folder' ? refuse(say.isFolder(word)) : node.read()
        })
      },
    },
    {
      name: 'stock',
      also: ['df', 'free', 'status', 'du'],
      about: say.about.stock,
      flags: 'h',
      known: () => engine.hasStarted,
      run: () => {
        const { stock, rates } = engine.view!
        const known = games.filter((game) => engine.isOpen(game)).map((game) => makes[game])
        return [
          rows(
            known.map((name) => ({
              run: `cd ${folders[games.find((game) => makes[game] === name)!]}`,
              name: text.within(text.stock[name]),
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
      follows: 'name',
      complete: folderNames,
      run: ([word]) => {
        const there = word === undefined ? page : shell.page(word)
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
      follows: 'name',
      complete: () => [...saleNames(), ...(engine.view!.bulk === null ? [] : ['all'])],
      run: ([word]) => {
        if (word === undefined) return refuse(say.needsMore(`buy ${saleNames()[0] ?? 'yield'}`))
        const things = engine.view!.bulk
        if (things !== null && isAll(word)) {
          if (things === 0) refuse(say.tooDear)
          engine.act('buyAll')
          return say.bought(things)
        }
        const offer = offerFor(word, shell)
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
      follows: 'name',
      complete: saleNames,
      run: ([word]) => {
        const { queue } = engine
        if (!queue) return refuse(say.notYet)
        if (word === undefined) {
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
        const { upgrade } = offerFor(word, shell)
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
      follows: 'name',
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
      follows: 'name',
      complete: () => Object.keys(pluggable()),
      run: plug(true),
    },
    {
      name: 'unplug',
      about: say.about.unplug,
      known: () => Boolean(engine.power?.plugged.some(Boolean)),
      follows: 'name',
      complete: () => Object.keys(pluggable()),
      run: plug(false),
    },
    {
      name: 'copilot',
      also: ['helper'],
      about: say.about.copilot,
      known: () => game !== undefined && engine.level(`${game}Helper`) > 0,
      follows: 1,
      complete: () => ['on', 'off'],
      run: ([word]) => {
        if (!game || engine.level(`${game}Helper`) === 0) return refuse(say.notYet)
        const on = turned(word, engine.view!.helping[games.indexOf(game)]!)
        engine.act({ help: { game, on } })
        return on ? say.on : say.off
      },
    },
    {
      name: 'agents',
      also: ['bots', 'crew'],
      about: say.about.agents,
      known: () => games.some((game) => engine.level(`${game}Crew`) > 0),
      follows: 1,
      complete: () =>
        game === 'mines'
          ? Object.keys(text.mines.sizes).slice(0, engine.crews!.plots)
          : game === 'merge'
            ? ['on', 'off']
            : [],
      run: ([word], name) => {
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
        } else refuse(say.surplus(name, word))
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
      follows: 'name',
      run: ([word]) => {
        const { talents, unspent } = engine.build!
        if (word === undefined) {
          const row = ({ talent, price, known, canLearn, on }: (typeof talents)[number]): Row => ({
            run: `learn ${plain(talent)}`,
            name: plain(talent),
            about: `${text.lead(later.progress.talent[talent].name)}${later.progress.talent[talent].about}`,
            note: known ? learnt(on) : later.progress.price(price),
            soft: !canLearn && on === null,
          })
          return [line(later.progress.unspent(unspent), true), rows(talents.map(row))]
        }
        if (isAll(word)) {
          if (!talents.some(({ canLearn }) => canLearn)) refuse(say.tooDear)
          return void engine.act('learnAll')
        }
        const names = Object.fromEntries(
          talents.map(({ talent }) => [plain(talent), later.progress.talent[talent].name]),
        )
        const wanted = choose(word, names)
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
      follows: 'name',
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
      follows: 'name',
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
      follows: 'name',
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
      follows: 'anything',
      known: () => appearance.offered.length > 0,
      complete: ([id, value]) => {
        if (value === undefined) return appearance.offered.map(([id]) => id)
        const option = appearance.theme!.options?.[id!]
        return option?.is === 'choice' ? [...option.of] : option?.is === 'switch' ? SWITCH : []
      },
      run: ([id, ...value]) => (id === undefined ? listOptions() : setOption(id, value.join(' '))),
    },
    {
      name: 'lang',
      also: ['language', 'locale'],
      takes: speech.language === 'en' ? 'zh' : 'en',
      about: say.about.lang,
      follows: 'name',
      complete: () => Object.keys(languages),
      run: ([word]) => {
        if (word === undefined) return press('language').run([], '', '')
        void speech.choose(choose(word!, languages))
      },
    },
    {
      name: 'numbers',
      also: ['notation', 'format'],
      takes: 'names',
      about: say.about.numbers,
      follows: 'name',
      complete: () => [...notations],
      run: ([word]) => {
        if (word === undefined) refuse(say.oneOf([...notations]))
        numbers.choose(choose(word!, menuWords.notations))
      },
    },
    {
      name: 'mute',
      also: ['unmute', 'sound'],
      about: say.about.mute,
      follows: 1,
      run: ([word], name) => {
        // Only one of these names says what `on` would mean.
        if (name !== 'sound' && word !== undefined) refuse(say.surplus(name, word))
        const on = name === 'unmute' || turned(word, !sound.muted)
        if (on === sound.muted) sound.toggle()
      },
    },
    {
      name: 'bg',
      also: ['background'],
      about: say.about.bg,
      follows: 1,
      complete: () => ['on', 'off'],
      run: ([word]) => {
        const background = turned(word, sound.volumes.background)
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

function setOption(word: string, value: string): Reply {
  const names = Object.fromEntries(
    appearance.offered.map(([id]) => [id, appearance.names.options![id]!.name]),
  )
  const id = choose(word, names)
  const option = appearance.theme!.options![id]!
  if (option.is === 'switch') {
    appearance.change(id, turned(value || undefined, Boolean(appearance.option(id))))
  } else if (option.is === 'choice') {
    appearance.change(id, choose(value, appearance.names.options![id]!.of!))
  } else {
    const percent = /^\d+(\.\d+)?%?$/.test(value) ? Number.parseFloat(value) : Infinity
    if (percent > 100) refuse(say.oneOf(['0%', '50%', '100%']))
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
