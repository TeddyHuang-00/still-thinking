<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()
</script>

<span class={[face, { done }]}>
  {#if face !== 'blank' && face !== 'ink'}
    <svg viewBox="0 0 10 10">
      {#if face === 'guess'}<circle cx="5" cy="5" r="1.3" />{:else}<path
          d="M3.200 3.200L6.800 6.800M6.800 3.200L3.200 6.800"
        />{/if}
    </svg>
  {/if}
</span>

<style>
  span {
    position: absolute;
    inset: 1px;
    display: grid;
    border-radius: 20%;
    background: var(--surface);
    transition:
      inset 300ms ease,
      border-radius 300ms ease;
  }

  .ink {
    background: var(--host);
  }

  /* A finished picture has no gaps any more. */
  .done {
    inset: 0;
    border-radius: 0;
  }

  svg {
    fill: none;
    stroke: var(--text-soft);
    stroke-linecap: round;
    stroke-width: 1.1;
    transition: opacity 300ms ease;
  }

  .done svg {
    opacity: 0;
  }

  circle {
    fill: var(--text-soft);
    stroke: none;
  }

  .slip svg {
    stroke: var(--danger);
    stroke-width: 1.6;
  }
</style>
