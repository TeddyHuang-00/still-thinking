<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()
</script>

<!-- Squares of paper that become a picture, one by one -->
<span class={[face, { done }]}>
  {#if face !== 'ink' && face !== 'blank'}
    <svg viewBox="0 0 10 10">
      {#if face === 'guess'}<circle cx="5" cy="5" r="1.1" />{:else}<path
          d="M3.3 3.3L6.7 6.7M6.7 3.3L3.3 6.7"
        />{/if}
    </svg>
  {/if}
</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    box-shadow: 0 0 0 0.5px var(--print);
    transition: box-shadow 300ms ease;
  }

  .ink {
    inset: 1px;
    border-radius: 1px 2px 1px 2px;
    background: var(--grain), var(--nonogram-accent);
    box-shadow: var(--leaf-shadow);
  }

  .done:not(.ink) {
    box-shadow: none;
  }

  svg {
    fill: none;
    stroke: var(--text-soft);
    stroke-linecap: round;
    stroke-width: 1;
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
