<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell }: { cell: Cell } = $props()

  const flagged = $derived(cell.kind === 'flag' || cell.kind === 'wrongFlag')
</script>

<!-- One value of a heat map. What isn't known yet is hatched. -->
{#if cell.kind === 'open'}
  <span
    class="open"
    style:--heat="var(--heat-{cell.near})"
    style:--ink="var(--on-heat-{cell.near})"
  >
    {cell.near || ''}
  </span>
{:else}
  <span class={['closed', { exploded: cell.kind === 'exploded', known: cell.kind === 'mine' }]}>
    {#if flagged || cell.kind === 'covered'}
      {#if flagged || (cell.kind === 'covered' && cell.glitter)}
        <svg viewBox="0 0 24 24">
          {#if !flagged}
            <path
              class="glitter"
              d="M12 3.5L14.3 9.7L20.5 12L14.3 14.3L12 20.5L9.7 14.3L3.5 12L9.7 9.7Z"
            />
          {:else}
            <path class={['flag', { wrong: cell.kind === 'wrongFlag' }]} d="M12 5L18.8 18.5H5.2Z" />
            {#if cell.kind === 'wrongFlag'}<path class="cross" d="M5 5L19 19M19 5L5 19" />{/if}
          {/if}
        </svg>
      {/if}
    {:else}
      <svg viewBox="0 0 24 24"><path class="mine" d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" /></svg>
    {/if}
  </span>
{/if}

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
  }

  .open {
    background: var(--heat);
    color: var(--ink);
    font: 500 calc(var(--cell) * 0.58) / 1 var(--font-body);
  }

  .closed {
    background: repeating-linear-gradient(
      135deg in srgb,
      var(--hatch) 0 1px,
      var(--unknown) 1px 3.5px
    );
  }

  svg {
    width: 88%;
    height: 88%;
  }

  .flag {
    fill: var(--mark);
    stroke: var(--mark);
    stroke-linejoin: round;
    stroke-width: 1.2;
  }

  .wrong {
    fill: none;
    stroke-width: 2;
  }

  .cross,
  .mine {
    fill: none;
    stroke: var(--text);
    stroke-linecap: round;
    stroke-width: 2.4;
  }

  .mine {
    stroke-width: 3.2;
  }

  .known {
    background: var(--unknown);
  }

  .exploded {
    background: var(--mark);
  }

  .exploded .mine {
    stroke: white;
  }

  .glitter {
    fill: var(--optimum);
    stroke: var(--trail);
    stroke-linejoin: round;
    stroke-width: 1.4;
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .closed:not(.exploded, .known) {
      background: color-mix(in srgb, var(--blue) 45%, var(--unknown));
    }
  }

  :global(button:active) > .closed:not(.exploded, .known) {
    background: color-mix(in srgb, var(--blue) 65%, var(--unknown));
  }
</style>
