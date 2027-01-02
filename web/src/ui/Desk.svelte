<script lang="ts">
  import type { Snippet } from 'svelte'
  import { onMount, untrack } from 'svelte'
  import { on } from 'svelte/events'
  import { engine } from '../engine/client.svelte'
  import { canBoost, games, makes, plugs } from '../engine/games'
  import type { GameId } from '../engine/protocol'
  import { text } from '../text'
  import { appearance } from '../themes/appearance.svelte'
  import { hasAssistance } from './assistance'
  import Bots from './Bots.svelte'
  import Load from './Load.svelte'
  import { panels } from './panels'
  import Chips, { named, type Notes } from './Chips.svelte'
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
    chips?: Notes
    /** Orders must stay usable even if the agents’ pictures take time to arrive. */
    orders?: Snippet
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
    chips = {},
    orders,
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
  const plugged = $derived(canBoost(game) && engine.power?.plugged[plugs.indexOf(game)])

  const twist = $derived(engine.isTwisted(game) && text.twists[game])

  const notes = $derived(
    named({
      twist: twist && text.chips.twist(twist.name, twist.about),
      pay: pay > 1.005 && text.chips.pay(pay),
      streak: form.streak > 0 && text.chips.streak(form.streak, risky ? game : undefined),
      focus: form.focus > 0 && text.chips.focus(form.focus),
      ...chips,
    }),
  )

  let learning = $state(untrack(() => !met.has(game)))

  function learn() {
    learning = true
    const solved = engine.view?.solved[games.indexOf(game)] ?? 0
    if (solved >= EXPERT) engine.achieve('rtfm')
  }

  function learnt() {
    met.add(game)
    learning = false
  }
  onMount(() => on(window, 'rules', learn))
</script>

<svelte:window onkeydown={(event) => shortcut(event) === 'help' && learn()} />

{#snippet board()}
  {@render surface()}
  <!-- Slides pay with every key press, which would be far too much to show. A
       snake shows what it eats by itself. -->
  {#if game !== 'merge' && game !== 'snake'}<Gain resource={makes[game]} />{/if}
{/snippet}

{#snippet crew()}
  {#if engine.crews!.boards[game].length}
    <Bots {game} />
    {@render orders?.()}
  {/if}
  {#if engine.power && canBoost(game) && engine.level(`${game}Crew`) > 0}
    <Plug plug={game} />
  {/if}
  {@render system?.()}
{/snippet}

{#snippet aside()}
  <Tip {game} />
  {#if hasAssistance(game)}
    <Load load={panels.manual} reserve="5rem">
      {#snippet children(NoHelp)}<NoHelp {game} />{/snippet}
    </Load>
  {/if}
  {#if !engine.noHelp(game) && engine.level(`${game}Helper`) > 0}
    <Switch
      label={text.helper}
      on={helping}
      onchange={(on) => engine.act({ help: { game, on } })}
    />
  {/if}
  <!-- Charge does nothing for the game that makes it. -->
  {#if engine.power && canBoost(game)}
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
  <Chips group={game} chips={notes} label={text.games[game]} />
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
