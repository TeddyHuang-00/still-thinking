<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import type { MinesMove, MinesSize, MinesView } from '../../engine/protocol'
  import { text } from '../../text'
  import { appearance } from '../../themes/appearance.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Board, { type Tool } from './Board.svelte'

  let { view }: { view: MinesView } = $props()

  const words = text.mines
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const over = $derived(view.status === 'won' || view.status === 'lost')
  const status = $derived(
    view.status === 'playing' ? words.playing(view.mines - view.flags) : words[view.status],
  )

  let tool = $state<Tool>('dig')
  /** A board waiting for the player to agree to discard the current one. */
  let wanted = $state<MinesSize>()
  let keepPlaying = $state<HTMLButtonElement>()

  $effect(() => keepPlaying?.focus())

  function play(move: MinesMove) {
    engine.act({ type: 'mines', detail: move })
  }

  function start(size: MinesSize) {
    wanted = undefined
    play({ type: 'new', size })
  }

  function ask(size: MinesSize) {
    if (view.status === 'playing') wanted = size
    else start(size)
  }

  function onkeydown(event: KeyboardEvent) {
    const plain = !event.ctrlKey && !event.metaKey && !event.altKey
    if (plain && event.key.toLowerCase() === 'n') ask(view.size)
    if (event.key === 'Escape') wanted = undefined
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section {onkeydown} aria-labelledby="mines-heading">
  <div class="top">
    <h2 id="mines-heading">{words.heading(view.number)}</h2>
    <p role="status" class={{ lost: view.status === 'lost' }}>{status}</p>
  </div>

  <div class="board">
    <Board {view} {tool} onmove={(type, cell) => play({ type, cell })} />
    {#if view.status === 'won'}
      <div class="stamp"><Stamp text={words.stamp} /></div>
    {/if}
  </div>

  <div class="controls">
    <div class={{ usual: true, hidden: wanted }} inert={wanted !== undefined}>
      <Choice
        legend={words.tool}
        options={words.tools}
        value={tool}
        onchoose={(chosen) => (tool = chosen)}
      />
      <Button solid={over} onclick={() => ask(view.size)}>{words.newBoard}</Button>
      <Choice legend={words.size} options={words.sizes} value={view.size} onchoose={ask} />
    </div>
    {#if wanted}
      <div class="discard" role="group" aria-labelledby="mines-discard">
        <p id="mines-discard">{words.discard.question}</p>
        <Button bind:element={keepPlaying} onclick={() => (wanted = undefined)}>
          {words.discard.cancel}
        </Button>
        <Button solid onclick={() => wanted && start(wanted)}>{words.discard.confirm}</Button>
      </div>
    {/if}
  </div>

  <div class="notes">
    <p>{words.rules}</p>
    <p class="mouse">{words.help.mouse}</p>
    <p class="touch">{words.help.touch}</p>
    <p class="mouse">{words.help.keyboard}</p>
    {#if view.solved > 0}
      <p>{words.solved(view.solved)}</p>
    {/if}
  </div>
</section>

<style>
  section {
    --around-board: 15.5rem;

    display: grid;
    gap: 0.9rem;
    padding-top: 1rem;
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
    font-variant-numeric: tabular-nums;
  }

  .top p {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .lost {
    color: var(--danger);
  }

  .board {
    position: relative;
    align-self: start;
  }

  .stamp {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
  }

  /* The question replaces the controls without moving the page. */
  .controls {
    display: grid;
  }

  .usual,
  .discard {
    grid-area: 1 / 1;
  }

  .usual {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: end;
    gap: 0.75rem;
  }

  .usual > :global(:last-child) {
    grid-column: 1 / -1;
  }

  .hidden {
    visibility: hidden;
  }

  .discard {
    display: flex;
    flex-wrap: wrap;
    place-content: center;
    gap: 0.6rem;
  }

  .discard p {
    width: 100%;
    font-weight: 600;
    text-align: center;
  }

  .notes {
    display: grid;
    align-content: start;
    gap: 0.6rem;
    color: var(--text-soft);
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

  @media (min-width: 56rem) {
    section {
      --around-board: 9rem;

      grid-template: auto auto 1fr / 19rem 1fr;
      column-gap: 3rem;
      row-gap: 1.75rem;
      padding-top: 1.75rem;
    }

    .top,
    .controls,
    .notes {
      grid-column: 1;
    }

    .top {
      display: grid;
      gap: 0.5rem;
    }

    h2 {
      font-size: 2.1rem;
    }

    .board {
      grid-area: 1 / 2 / -1 / 2;
    }

    .usual {
      grid-template-columns: 1fr;
      gap: 1rem;
    }

    .discard {
      place-content: start;
    }

    .discard p {
      text-align: start;
    }
  }
</style>
