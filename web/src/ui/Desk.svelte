<script lang="ts">
  import type { Snippet } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import type { GameId } from '../engine/protocol'
  import { text } from '../text'
  import Shop from './Shop.svelte'

  interface Props {
    game: GameId
    heading: string
    status: string
    bad?: boolean
    /** The board itself. */
    surface: Snippet
    controls: Snippet
    /** How to play, one paragraph each. */
    help: { both: string[]; mouse: string[]; touch: string[] }
    bots: Snippet
    onkeydown?: (event: KeyboardEvent) => void
  }

  let {
    game,
    heading,
    status,
    bad = false,
    surface,
    controls,
    help,
    bots,
    onkeydown,
  }: Props = $props()

  const id = $props.id()
  const order: GameId[] = ['mines', 'merge', 'tower']
  const pay = $derived(engine.view!.handPay[order.indexOf(game)]!)
  const form = $derived(engine.build!.form)
  /** Nothing is on sale until the first ore has been earned. */
  const started = $derived(engine.hasStarted)
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section
  {onkeydown}
  aria-labelledby={id}
  style:--accent="var(--{game}-accent)"
  style:--on-accent="var(--{game}-on-accent)"
>
  <div class="top">
    <h2 {id}>{heading}</h2>
    <p role="status" class={{ bad }}>{status}</p>
  </div>
  <div class="board">{@render surface()}</div>
  <div class="controls">{@render controls()}</div>
  <div class="notes">
    {#if pay > 1.005}
      <p>
        <strong>{text.hand.pay(pay)}</strong>
        {text.hand.help}
      </p>
    {/if}
    {#if form.streak > 0}<p>{text.hand.streak(form.streak)}</p>{/if}
    {#if form.focus > 0}<p>{text.hand.focus(form.focus)}</p>{/if}
    {#each help.both as line (line)}<p>{line}</p>{/each}
    {#each help.mouse as line (line)}<p class="mouse">{line}</p>{/each}
    {#each help.touch as line (line)}<p class="touch">{line}</p>{/each}
  </div>
  <div class="bots">{@render bots()}</div>
  <div class="shop">
    {#if started}<Shop {game} />{/if}
  </div>
</section>

<style>
  section {
    --around-board: 20.5rem;

    display: grid;
    gap: 0.9rem;
    padding-top: 1rem;
  }

  section > div {
    min-width: 0;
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

  .top p {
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
    margin-top: 0.75rem;
  }

  .notes {
    order: 3;
    display: grid;
    align-content: start;
    gap: 0.6rem;
    margin-top: 0.75rem;
    color: var(--text-soft);
  }

  .notes strong {
    color: var(--text);
    font-variant-numeric: tabular-nums;
  }

  .shop:empty,
  .bots:empty {
    display: none;
  }

  .touch {
    display: none;
  }

  @media (hover: none), (pointer: coarse) {
    .touch {
      display: block;
    }

    .mouse {
      display: none;
    }
  }

  @media (min-width: 48rem) {
    section {
      --around-board: 17rem;

      grid-template:
        'top shop' auto
        'board shop' auto
        'controls shop' auto
        'bots shop' auto
        'notes shop' 1fr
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
        'top board shop' auto
        'controls board shop' auto
        'notes board shop' 1fr
        'notes bots shop' auto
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

    .notes,
    .bots {
      margin-top: 0;
    }
  }
</style>
