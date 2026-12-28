<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()
</script>

<!-- The image lies below the whole board. A patch is masked until it is found. -->
{#if face !== 'ink'}
  <span class={[face, { done }]}>
    {#if face !== 'blank'}
      <svg viewBox="0 0 10 10">
        {#if face === 'guess'}<circle cx="5" cy="5" r="0.9" />{:else}
          <path d="M3.5 3.5L6.5 6.5M6.5 3.5L3.5 6.5" />
        {/if}
      </svg>
    {/if}
  </span>
{/if}

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    background: var(--background);
  }

  .blank,
  .guess {
    background: var(--masked);
  }

  /* Nothing is left between the patches of a finished image. */
  .done {
    background: var(--background);
  }

  svg {
    width: 100%;
    transition: opacity 300ms ease;
  }

  .done svg {
    opacity: 0;
  }

  path {
    fill: none;
    stroke: var(--idle);
    stroke-linecap: round;
    stroke-width: 0.7;
  }

  circle {
    fill: var(--text-soft);
  }

  .slip path {
    stroke: var(--danger);
    stroke-width: 1.3;
  }

  @media (hover: hover) and (pointer: fine) {
    :global(:not(.over) > .row > button:hover) .blank {
      background: color-mix(in srgb, var(--blue) 45%, var(--masked));
    }
  }
</style>
