<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()
</script>

<span class={[face, { done }]}>
  {#if face !== 'blank' && face !== 'ink'}
    <svg viewBox="0 0 10 10">
      {#if face === 'guess'}<path class="dot" d="M5 3.400L6.600 5L5 6.600L3.400 5Z" />{:else}<path
          d="M3.200 3.200L6.800 6.800M6.800 3.200L3.200 6.800"
        />{/if}
    </svg>
  {/if}
</span>

<style>
  span {
    position: absolute;
    inset: 0.5px;
    display: grid;
    background: var(--surface);
    transition: inset 300ms ease;
  }

  .ink {
    background: var(--host);
    outline: 1px solid rgb(255 255 255 / 26%);
    outline-offset: -3px;
  }

  /* A finished picture has no gaps any more. */
  .done {
    inset: 0;
    outline-color: transparent;
  }

  svg {
    fill: none;
    stroke: var(--text-soft);
    stroke-linecap: round;
    stroke-width: 0.9;
    transition: opacity 300ms ease;
  }

  .done svg {
    opacity: 0;
  }

  .dot {
    fill: var(--gold-ink);
    stroke: none;
  }

  .slip svg {
    stroke: var(--danger);
    stroke-width: 1.5;
  }
</style>
