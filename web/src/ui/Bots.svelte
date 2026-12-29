<script lang="ts" generics="Board">
  import type { Snippet } from 'svelte'
  import type { GameId } from '../engine/protocol'
  import { text } from '../text'
  import { appearance } from '../themes/appearance.svelte'
  import type { Miniaturist, Picture } from './miniature'
  import { arrive } from './motion'
  import { settle } from './settle'

  interface Props {
    game: GameId
    boards: Board[]
    /** What there is to draw of a board. */
    picture: (board: Board) => Picture
    /** What a number on one of its squares means to a theme, if not itself. */
    read?: (key: number) => unknown
    /** Notes on how the bots are doing. */
    notes: string[]
    /** Orders for the bots. */
    children?: Snippet
  }

  let { game, boards, picture, read = (key) => key, notes, children }: Props = $props()

  const id = $props.id()
  const Channel = $derived(appearance.theme!.layout?.channel)

  let list = $state<HTMLElement>()
  let artist = $state.raw<Miniaturist>()
  $effect(() => {
    const theme = appearance.theme!
    const place = list
    void appearance.signature
    if (!place) return
    let late = false
    Promise.all([import('./miniature'), theme.miniatures()])
      .then(async ([{ Colours, Miniaturist }, { miniatures }]) => {
        const colours = new Colours(place)
        const { display, body } = colours.fonts
        // Letters are drawn once, so their fonts have to be there. The usual ones will do, too.
        await Promise.all(
          [display, body].map((font) => document.fonts.load(`700 1rem ${font}`, '1')),
        ).catch(() => {})
        if (!late) artist = new Miniaturist(theme, miniatures, game, read, colours)
      })
      // Without a connection, there is nothing to see.
      .catch(() => {})
    return () => (late = true)
  })

  function drawn(at: number) {
    return (canvas: HTMLCanvasElement) => {
      $effect(() => {
        const board = boards[at]
        const size = Math.round(canvas.clientWidth * devicePixelRatio)
        if (board && artist && size > 0) artist.draw(canvas, picture(board), size, at)
      })
    }
  }
</script>

{#if boards.length > 0}
  <section aria-labelledby={id} in:arrive={{ from: 1 }}>
    <h3 {id}>{text.bots.heading(boards.length)}</h3>
    {#if notes.length > 0}<p {@attach settle}>
        {#each notes as note, at (at)}{#if at > 0}{' · '}{/if}<span>{note}</span>{/each}
      </p>{/if}
    <div class="boards" aria-hidden="true" bind:this={list}>
      {#each boards, at (at)}
        {#if Channel}
          <div in:arrive><Channel {at}><canvas {@attach drawn(at)}></canvas></Channel></div>
        {:else}
          <canvas {@attach drawn(at)} in:arrive></canvas>
        {/if}
      {/each}
    </div>
    {@render children?.()}
  </section>
{/if}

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
