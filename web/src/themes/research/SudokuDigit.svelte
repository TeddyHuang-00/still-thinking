<script lang="ts" module>
  let hands = 0
</script>

<script lang="ts">
  import { HANDS, written } from './digits'

  let { digit, given }: { digit: number; given: boolean } = $props()

  /** Nobody writes a digit the same way twice. */
  const hand = hands++ % HANDS
</script>

<!-- A sample of 28 by 28 pixels. Those of the puzzle are white on black. -->
<span class={{ given }}><i style:mask-image="url({written(digit, hand)})"></i></span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    background: color-mix(in srgb, var(--blue) var(--tint), var(--surface));
    color: var(--ink-blue);
    transition: background-color 120ms ease;
  }

  .given {
    background: var(--sample);
    color: var(--on-sample);
  }

  i {
    margin: 4%;
    background: currentColor;
    mask-size: 100% 100%;
  }

  :global(.lit) > :global(.ink) > span {
    background: color-mix(in srgb, var(--blue) 55%, var(--surface));
    color: var(--text);
  }

  :global(.lit) > :global(.ink) > .given {
    background: var(--ink-blue);
    color: var(--background);
  }
</style>
