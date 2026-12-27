<script lang="ts">
  import type { Snippet } from 'svelte'
  import { untrack } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { games, makes, plugs } from '../engine/games'
  import type { GameId } from '../engine/protocol'
  import { text } from '../text'
  import Chips, { type Chip } from './Chips.svelte'
  import Gain from './Gain.svelte'
  import HowTo from './HowTo.svelte'
  import { shortcut } from './keys'
  import { met } from './memory'
  import Plug from './Plug.svelte'
  import Shop from './Shop.svelte'
  import Surge from './Surge.svelte'
  import Switch from './Switch.svelte'
  import Tip from './Tip.svelte'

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
    chips?: Omit<Chip, 'id'>[]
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
  const pay = $derived(engine.view!.handPay[games.indexOf(game)]!)
  const form = $derived(engine.build!.form)
  /** Nothing is on sale until the first ore has been earned. */
  const started = $derived(engine.hasStarted)
  const helping = $derived(engine.view!.helping[games.indexOf(game)]!)
  const plugged = $derived(game !== 'snake' && engine.power?.plugged[plugs.indexOf(game)])

  const twist = $derived(engine.isTwisted(game) && text.twists[game])

  const notes = $derived(
    [
      twist && text.chips.twist(twist.name, twist.about),
      pay > 1.005 && text.chips.pay(pay),
      form.streak > 0 && text.chips.streak(form.streak),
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

<section
  aria-labelledby={id}
  style:--accent="var(--{game}-accent)"
  style:--on-accent="var(--{game}-on-accent)"
>
  <div class="top">
    <div class="title">
      <h2 {id}>{text.games[game]} <small>{text.place(game, number)}</small></h2>
      <button
        type="button"
        class="help"
        aria-label={text.howTo.open}
        title={text.howTo.open}
        onclick={learn}
      >
        ?
      </button>
    </div>
    <p role="status" class={{ bad }}>{status}</p>
  </div>
  <!-- Only a box of its own on wide screens, where bots stay right under the
       board, however long the columns beside it are. -->
  <div class="middle">
    <div class="board">
      {@render surface()}
      <!-- Slides pay with every key press, which would be far too much to show. A
           snake shows what it eats by itself. -->
      {#if game !== 'merge' && game !== 'snake'}<Gain resource={makes[game]} />{/if}
    </div>
    <div class={['bots', { plugged }]}>
      {@render bots()}
      {#if engine.power && game !== 'snake' && engine.level(`${game}Crew`) > 0}
        <Plug plug={game} />
      {/if}
      {@render system?.()}
    </div>
  </div>
  <div class="controls">{@render controls()}</div>
  <div class="notes">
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
      {#if engine.power.surge}<Surge {game} surge={engine.power.surge} />{/if}
    {/if}
    <Chips chips={notes} label={text.games[game]} />
  </div>
  <div class="shop">
    {#if started}
      <Shop {game} />
      {@render stall?.()}
    {/if}
  </div>
</section>

{#if learning}
  <HowTo {game} {lesson} onclose={learnt} />
{/if}

<style>
  section {
    --around-board: 20.5rem;

    display: grid;
    gap: 0.9rem;
    padding-top: 1rem;
  }

  section > div,
  .middle > div {
    min-width: 0;
  }

  .middle {
    display: contents;
  }

  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.1rem 1rem;
  }

  h2 {
    font-size: 1.35rem;
    font-weight: 700;
  }

  small {
    margin-left: 0.25rem;
    color: var(--text-soft);
    font: 600 0.95rem/1.3 var(--font-body);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .help {
    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    width: 1.9rem;
    height: 1.9rem;
    padding: 0;
    border: calc(var(--line-width) * 1.5) solid var(--text);
    border-radius: 50%;
    background: none;
    font-weight: 800;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
  }

  .help::after {
    position: absolute;
    inset: -0.5rem;
    content: '';
  }

  @media (prefers-reduced-motion: no-preference) {
    .help:active {
      scale: 0.95;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .help:hover {
      background: color-mix(in srgb, var(--text) 9%, transparent);
    }
  }

  /* Always on its own line, or the board would move when the text changes. */
  .top p {
    flex-basis: 100%;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .bad {
    color: var(--danger);
  }

  .board {
    position: relative;
  }

  .shop {
    order: 1;
    margin-top: 0.75rem;
  }

  .bots {
    order: 2;
    display: grid;
    align-content: start;
    /* Right in the middle under the board, whatever its size. */
    justify-self: center;
    gap: 0.6rem;
    width: 100%;
    max-width: 34rem;
    margin-top: 0.75rem;
  }

  .plugged {
    --current: var(--snake-accent);
  }

  .notes {
    display: grid;
    align-content: start;
    gap: 0.75rem;
  }

  .notes:empty,
  .shop:empty,
  .bots:empty {
    display: none;
  }

  @media (min-width: 48rem) {
    section {
      --around-board: 17rem;

      grid-template:
        'top shop' auto
        'board shop' auto
        'controls shop' auto
        'notes shop' auto
        'bots shop' 1fr
        / 1fr 20rem;
      column-gap: 2rem;
    }

    .top {
      grid-area: top;
    }

    .board {
      grid-area: board;
    }

    .controls {
      grid-area: controls;
    }

    .notes {
      grid-area: notes;
    }

    .bots {
      grid-area: bots;
    }

    .shop {
      grid-area: shop;
      margin-top: 0;
    }
  }

  @media (min-width: 72rem) {
    section {
      --around-board: 20rem;

      grid-template:
        'top middle shop' auto
        'controls middle shop' auto
        'notes middle shop' 1fr
        / 16rem 1fr 21rem;
      column-gap: 2.5rem;
      row-gap: 1.5rem;
      padding-top: 1.5rem;
    }

    .top {
      display: grid;
      align-content: start;
      gap: 0.5rem;
    }

    h2 {
      font-size: 1.9rem;
    }

    small {
      display: block;
      margin: 0.15rem 0 0;
    }

    .middle {
      display: grid;
      grid-area: middle;
      align-content: start;
      gap: 1.5rem;
    }

    .middle > div {
      grid-area: auto;
    }

    .bots {
      margin-top: 0;
    }
  }
</style>
