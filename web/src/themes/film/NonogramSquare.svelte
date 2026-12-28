<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()
</script>

<!-- The photo lies below the whole board. Paper covers it until a square is exposed. -->
{#if face !== 'ink'}
  <span class={[face, { done }]}>
    {#if face !== 'blank'}
      <svg viewBox="0 0 10 10">
        {#if face === 'guess'}<circle cx="5" cy="5" r="1" />{:else}<path
            d="M3 3.200Q5 4.700 7.1 7M7 2.900Q5 5 2.9 7.1"
          />{/if}
      </svg>
    {/if}
  </span>
{/if}

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    background: var(--exposed);
  }

  .cross,
  .fill {
    background: var(--exposed-soft);
  }

  .done {
    background: var(--exposed);
  }

  svg {
    fill: none;
    stroke: color-mix(in srgb, var(--on-exposed) 75%, var(--exposed));
    stroke-linecap: round;
    stroke-width: 0.95;
    transition: opacity 300ms ease;
  }

  .done svg {
    opacity: 0;
  }

  circle {
    fill: var(--on-exposed);
    stroke: none;
  }

  .slip svg {
    stroke: var(--wax-print);
    stroke-width: 1.7;
  }

  @media (hover: hover) and (pointer: fine) {
    :global(:not(.over) > .row > button:hover) .blank {
      background: color-mix(in srgb, var(--nonogram-accent) 26%, var(--exposed));
    }
  }
</style>
