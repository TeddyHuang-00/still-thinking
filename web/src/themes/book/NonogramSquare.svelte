<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()
</script>

{#if face === 'ink'}
  <span class={{ done }}></span>
{:else if face !== 'blank'}
  <svg viewBox="0 0 10 10" class={[face, { done }]}>
    {#if face === 'guess'}
      <circle cx="5" cy="5" r="1" />
    {:else}
      <path d="M3 3.2 7 7M7.1 2.9 2.9 7.1" />
    {/if}
  </svg>
{/if}

<style>
  /* Printed ink, which turns to the spot colour in a finished picture. */
  span {
    position: absolute;
    inset: 0;
    background: var(--text);
    transition: background-color 400ms ease;
  }

  .done {
    background: var(--nonogram-accent);
  }

  svg {
    width: 100%;
    transition: opacity 300ms ease;
  }

  svg.done {
    background: none;
    opacity: 0;
  }

  path {
    fill: none;
    stroke: var(--text-soft);
    stroke-linecap: round;
    stroke-width: 0.9;
  }

  circle {
    fill: var(--text-soft);
  }

  .slip path {
    stroke: var(--danger);
    stroke-width: 1.5;
  }
</style>
