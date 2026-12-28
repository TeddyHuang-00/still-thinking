<script lang="ts" generics="Picture">
  import type { Snippet } from 'svelte'
  import { text } from '../text'
  import { appearance } from '../themes/appearance.svelte'
  import type { Palette } from '../themes/types'
  import { arrive } from './motion'
  import { settle } from './settle'

  interface Props {
    boards: Picture[]
    /** Draws a board in a square with sides of `size` pixels. */
    paint: (context: CanvasRenderingContext2D, board: Picture, size: number, look: Palette) => void
    /** Notes on how the bots are doing. */
    notes: string[]
    /** Orders for the bots. */
    children?: Snippet
  }

  let { boards, paint, notes, children }: Props = $props()

  const id = $props.id()
  const look = $derived(appearance.palette!)

  function drawn(at: number) {
    return (canvas: HTMLCanvasElement) => {
      const context = canvas.getContext('2d')!
      let last = ''
      $effect(() => {
        const board = boards[at]
        const size = Math.round(canvas.clientWidth * devicePixelRatio)
        if (!board || size === 0) return
        // Redraw only for a new picture, size or palette.
        const key = JSON.stringify([board, size, look.background])
        if (key === last) return
        last = key
        if (canvas.width !== size) canvas.width = canvas.height = size
        context.clearRect(0, 0, size, size)
        paint(context, board, size, look)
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
    <div class="boards" aria-hidden="true">
      {#each boards, at (at)}
        <canvas {@attach drawn(at)} in:arrive></canvas>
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

  canvas {
    width: calc((100% - (var(--most) - 1) * 0.75rem) / var(--most));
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
