<script lang="ts">
  import type { Snippet } from 'svelte'
  import { untrack } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { games, makes, plugs } from '../engine/games'
  import type { GameId } from '../engine/protocol'
  import { text } from '../text'
  import { appearance } from '../themes/appearance.svelte'
  import Load from './Load.svelte'
  import { panels } from './panels'
  import Chips from './Chips.svelte'
  import Gain from './Gain.svelte'
  import HowTo from './HowTo.svelte'
  import { shortcut } from './keys'
  import { met } from './memory'
  import Plug from './Plug.svelte'
  import Switch from './Switch.svelte'
  import Tip from './Tip.svelte'
  import UsualDesk from './UsualDesk.svelte'

  interface Props {
    game: GameId
    /** Of the board, counted from the first one ever. */
    number: number
    status: string
    bad?: boolean
    /** The board itself. */
    surface: Snippet
    controls: Snippet
    /** Draws the picture on one of the three cards about the rules. */
    lesson: Snippet<[number]>
    /** Notes about this board, besides those that every game has. */
    chips?: { label: string; about: string }[]
    bots: Snippet
    /** What the game does for all the others. */
    system?: Snippet
    /** Something else to spend on, besides the shop. */
    stall?: Snippet
  }

  let {
    game,
    number,
    status,
    bad = false,
    surface,
    controls,
    lesson,
    chips = [],
    bots,
    system,
    stall,
  }: Props = $props()

  /** Boards after which nobody needs the rules any more. */
  const EXPERT = 100

  const id = $props.id()
  const Layout = $derived(appearance.theme!.layout?.desk ?? UsualDesk)
  const pay = $derived(engine.view!.handPay[games.indexOf(game)]!)
  const form = $derived(engine.build!.form)
  /** Nothing is on sale until the first ore has been earned. */
  const started = $derived(engine.hasStarted)
  const helping = $derived(engine.view!.helping[games.indexOf(game)]!)
  /** Whether a board of this game can cost half the streak. */
  const risky = $derived(engine.view!.risky[games.indexOf(game)]!)
  const plugged = $derived(game !== 'snake' && engine.power?.plugged[plugs.indexOf(game)])

  const twist = $derived(engine.isTwisted(game) && text.twists[game])

  const notes = $derived(
    [
      twist && text.chips.twist(twist.name, twist.about),
      pay > 1.005 && text.chips.pay(pay),
      form.streak > 0 && text.chips.streak(form.streak, risky ? game : undefined),
      form.focus > 0 && text.chips.focus(form.focus),
      ...chips,
    ]
      .filter((note) => note !== false)
      // A chip keeps its place and stays open while its number changes.
      .map((note) => ({ ...note, id: note.about })),
  )

  let learning = $state(untrack(() => !met.has(game)))

  function learn() {
    learning = true
    // Only the records tell how often the player has solved it already.
    engine.count(true)
  }

  function learnt() {
    met.add(game)
    learning = false
    engine.count(false)
  }

  $effect(() => {
    const solved = engine.records?.all.solved[games.indexOf(game)] ?? 0
    if (learning && solved >= EXPERT) engine.achieve('rtfm')
  })
</script>

<svelte:window onkeydown={(event) => shortcut(event) === '?' && learn()} />

{#snippet board()}
  {@render surface()}
  <!-- Slides pay with every key press, which would be far too much to show. A
       snake shows what it eats by itself. -->
  {#if game !== 'merge' && game !== 'snake'}<Gain resource={makes[game]} />{/if}
{/snippet}

{#snippet crew()}
  {@render bots()}
  {#if engine.power && game !== 'snake' && engine.level(`${game}Crew`) > 0}
    <Plug plug={game} />
  {/if}
  {@render system?.()}
{/snippet}

{#snippet aside()}
  <Tip {game} />
  {#if engine.level(`${game}Helper`) > 0}
    <Switch
      label={text.helper}
      on={helping}
      onchange={(on) => engine.act({ help: { game, on } })}
    />
  {/if}
  <!-- Charge does nothing for the game that makes it. -->
  {#if engine.power && game !== 'snake'}
    <Plug plug="hand" />
    {#if engine.power.surge}
      <Load load={panels.surge} reserve="5.5rem">
        {#snippet children(Surge)}<Surge {game} surge={engine.power!.surge!} />{/snippet}
      </Load>
    {/if}
  {/if}
  {#if engine.password}
    <Load load={panels.wanted} reserve="2.75rem">
      {#snippet children(Wanted)}<Wanted {game} view={engine.password!} />{/snippet}
    </Load>
  {/if}
  <Chips chips={notes} label={text.games[game]} />
{/snippet}

{#snippet shop()}
  {#if started}
    <Load load={panels.shop} reserve="6rem">
      {#snippet children(Shop)}<Shop {game} />{/snippet}
    </Load>
    {@render stall?.()}
  {/if}
{/snippet}

<div class="desk" style:--accent="var(--{game}-accent)" style:--on-accent="var(--{game}-on-accent)">
  <Layout
    {game}
    {id}
    name={text.games[game]}
    {number}
    place={text.place(game, number)}
    {status}
    {bad}
    plugged={Boolean(plugged)}
    onlearn={learn}
    {board}
    {controls}
    notes={aside}
    bots={crew}
    {shop}
  />
</div>

{#if learning}
  <HowTo {game} {lesson} onclose={learnt} />
{/if}

<style>
  .desk {
    display: contents;
  }
</style>
