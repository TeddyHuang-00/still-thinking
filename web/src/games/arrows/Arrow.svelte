<script lang="ts">
  import type { ArrowView } from '../../engine/protocol'
  import { appearance } from '../../themes/appearance.svelte'
  import { turns, wayOf } from './way'

  interface Props {
    arrow: ArrowView
    /** Cells in a row of the board. */
    width: number
    /** How far it will go. The way ahead has to be there before. */
    beyond?: number
  }

  let { arrow, width, beyond = 0 }: Props = $props()

  const look = $derived(appearance.theme!.skins.arrow)
  const long = $derived(arrow.cells.length - 1)
  const head = $derived(arrow.cells[0]!)
  const way = $derived(wayOf(arrow, width, beyond))
  const transform = $derived(
    `translate(${(head % width) + 0.5} ${Math.floor(head / width) + 0.5}) rotate(${turns[arrow.heading]})`,
  )
</script>

{#snippet all()}
  <path
    class="shaft"
    d={way}
    stroke-width={look.width}
    stroke-linejoin={look.corners}
    stroke-linecap={look.corners === 'round' ? 'round' : 'butt'}
    stroke-dasharray="{long} 999"
  />
  <g {transform}>
    <path class="head" d={look.head} stroke-linejoin={look.corners} />
  </g>
{/snippet}

{#if look.shade}<g class="shade" transform="translate(0.03 0.055)">{@render all()}</g>{/if}
{@render all()}
{#if look.inside}
  <path
    class="shaft inside"
    d={way}
    stroke-width={look.inside.width}
    stroke-linejoin={look.corners}
    stroke-linecap="round"
    stroke-dasharray="{long} 999"
  />
  <!-- The last cell has a head. Leave it clear as the dots travel along the shaft. -->
  <path class="shaft dots" d={way} stroke-dasharray="{'0 1 '.repeat(long - 1)}0 999" />
  <g {transform}>
    <path class="head inside" d={look.inside.head} />
    <path class="sign" d={look.inside.sign} />
  </g>
{/if}

<style>
  /* `--away` is how many cells it has gone. It runs along its own way, and its head
     straight ahead. Without a unit, Firefox would leave the shaft where it is. */
  .shaft {
    fill: none;
    stroke: currentColor;
    stroke-dashoffset: calc(var(--away, 0) * -1px);
  }

  .head {
    fill: currentColor;
    stroke: currentColor;
    stroke-width: 0.06;
  }

  .head,
  .sign {
    translate: 0 calc(var(--away, 0) * -1px);
  }

  /* A shadow, for what lies on the board */
  .shade {
    color: var(--shade);
  }

  .shaft.inside {
    stroke: var(--inside);
  }

  .head.inside {
    fill: var(--inside);
    stroke: none;
  }

  .dots {
    stroke-linecap: round;
    stroke-width: 0.17;
    opacity: 0.6;
  }

  .sign {
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 0.075;
  }
</style>
