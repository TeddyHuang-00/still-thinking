<script lang="ts">
  import { fade } from 'svelte/transition'
  import type { PageId } from '../../ui/Nav.svelte'

  /** The light behind the glass, in the colour of the page. */
  let { page }: { page: PageId } = $props()

  let torch = $state<HTMLElement>()

  function follow({ clientX, clientY }: PointerEvent) {
    if (torch) torch.style.translate = `${clientX}px ${clientY}px`
  }
</script>

<svelte:window onpointermove={follow} />

<div class="wallpaper" aria-hidden="true">
  {#key page}
    <div
      class="light"
      style:--light={page === 'progress' ? 'var(--sudoku-accent)' : `var(--${page}-accent)`}
      transition:fade={{ duration: 600 }}
    ></div>
  {/key}
  <div class="torch" bind:this={torch}></div>
  <div class="grain"></div>
</div>

<style>
  .wallpaper {
    position: fixed;
    z-index: -1;
    inset: 0;
    overflow: hidden;
    background: var(--night);
    pointer-events: none;
  }

  .light,
  .grain {
    position: absolute;
    inset: 0;
  }

  /* A few large lamps out of focus, and the edge of something round. */
  .light {
    --cool: color-mix(in oklab, var(--light) 35%, var(--sky));

    background:
      radial-gradient(
        120vmax 90vmax at 118% 128%,
        transparent 57%,
        color-mix(in srgb, var(--light) var(--glow), transparent) 62%,
        transparent 76%
      ),
      radial-gradient(
        70vmax 42vmax at 8% -12%,
        color-mix(in srgb, var(--light) var(--glow), transparent),
        transparent
      ),
      radial-gradient(
        60vmax 60vmax at 104% 18%,
        color-mix(in srgb, var(--cool) var(--glow), transparent),
        transparent
      ),
      radial-gradient(
        80vmax 40vmax at 30% 112%,
        color-mix(in srgb, var(--cool) var(--glow), transparent),
        transparent
      );
  }

  /* Follows the pointer behind the panes. */
  .torch {
    position: absolute;
    top: -14rem;
    left: -14rem;
    width: 28rem;
    height: 28rem;
    background: radial-gradient(closest-side, var(--torch), transparent);
    opacity: 0;
    transition:
      translate 500ms cubic-bezier(0.23, 1, 0.32, 1),
      opacity 400ms ease;
  }

  @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
    :global(:root:hover) .torch {
      opacity: 1;
    }
  }

  /* Without it, large and faint gradients show steps. */
  .grain {
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .6 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
    opacity: 0.09;
  }

  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
    .light,
    .torch,
    .grain {
      display: none;
    }
  }
</style>
