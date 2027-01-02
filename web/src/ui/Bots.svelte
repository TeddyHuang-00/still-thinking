<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { GameId } from '../engine/protocol'
  import { text } from '../text'
  import { appearance } from '../themes/appearance.svelte'
  import { Artist } from './artist.svelte'
  import { arrive } from './motion'
  import { botNotes } from './notes'
  import { settle } from './settle'

  let { game }: { game: GameId } = $props()

  const notes = $derived(botNotes(game))
  const id = $props.id()
  const Channel = $derived(appearance.theme!.layout?.channel)
  const artist = new Artist()
  const boards = $derived<unknown[]>(engine.crews!.boards[game])
  const drawn = (at: number) => artist.draws(game, at, () => boards[at])
</script>

<section aria-labelledby={id} in:arrive={{ from: 1 }}>
  <h3 {id}>{text.bots.heading(boards.length)}</h3>
  {#if notes.length > 0}<p {@attach settle}>
      {#each notes as note, at (at)}{#if at > 0}{' · '}{/if}<span>{note}</span>{/each}
    </p>{/if}
  <div class="boards" aria-hidden="true" {@attach artist.follow}>
    {#each boards, at (at)}
      {#if Channel}
        <div in:arrive><Channel {at}><canvas {@attach drawn(at)}></canvas></Channel></div>
      {:else}
        <canvas {@attach drawn(at)} in:arrive></canvas>
      {/if}
    {/each}
  </div>
</section>

<style>
  section {
    display: grid;
    /* Without this, the boards would claim their full width on a narrow page. */
    grid-template-columns: minmax(0, 1fr);
    gap: 0.6rem;
  }

  h3 {
    font: 700 1.15rem/1.2 var(--font-display);
  }

  p {
    color: var(--text-soft);
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
  }

  /* Lines break between the notes, not within one. */
  span {
    white-space: nowrap;
  }

  .boards {
    --most: 4;

    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.75rem;
  }

  .boards > * {
    width: calc((100% - (var(--most) - 1) * 0.75rem) / var(--most));
  }

  canvas {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    /* Shows which bots run on Charge. */
    outline: 3px solid var(--current, transparent);
    transition: outline-color 200ms ease;
  }

  @media (min-width: 48rem) {
    h3,
    p {
      justify-self: center;
      text-align: center;
    }

    .boards {
      --most: 6;
    }
  }
</style>
