<script lang="ts">
  import { pipe } from '../../games/pipes/turns'

  interface Props {
    ends: number
    wet: boolean
    source: boolean
    loose: boolean
  }

  let { ends, wet, source, loose }: Props = $props()

  const way = $derived(pipe(ends))
  const count = $derived([1, 2, 4, 8].filter((side) => ends & side).length)
</script>

<!-- Part of a computational graph: x is known, and each y is to be computed from it. -->
<g class={{ wet, loose }}>
  <path class="edge" d={way} />
  <path class="edge value" d={way} />
  {#if source}
    <rect x="1.7" y="1.7" width="6.6" height="6.6" rx="1.4" />
    <text class="known" x="5" y="6.5">x</text>
  {:else if count === 1}
    <circle class="node leaf" cx="5" cy="5" r="3.15" />
    <text x="5" y="6.2">y</text>
  {:else if count > 2}
    <circle class="node" cx="5" cy="5" r="2.3" />
    <path
      class="sign"
      d={count === 3 ? 'M2.7 5H7.3M5 2.7V7.3' : 'M3.37 3.37L6.63 6.63M6.63 3.37L3.37 6.63'}
    />
  {/if}
</g>

<style>
  .edge {
    fill: none;
    stroke: var(--idle);
    stroke-width: 0.85;
  }

  .loose .edge {
    stroke-dasharray: 0.9 0.5;
  }

  .value {
    stroke: var(--flowing);
    stroke-width: 1.15;
    opacity: 0;
    transition: opacity 120ms ease-out;
  }

  .wet .value {
    opacity: 1;
    transition: opacity 200ms ease-out var(--water-delay, 0ms);
  }

  .node,
  .sign {
    fill: var(--surface);
    stroke: var(--idle);
    stroke-width: 0.45;
    transition:
      fill 120ms ease-out,
      stroke 120ms ease-out;
  }

  .sign {
    fill: none;
  }

  .wet :is(.node, .sign) {
    stroke: var(--flowing);
    transition-duration: 200ms;
    transition-delay: var(--water-delay, 0ms);
  }

  .wet .node {
    fill: color-mix(in srgb, var(--blue) var(--tint), var(--surface));
  }

  .wet .leaf {
    fill: color-mix(in srgb, var(--green) var(--tint), var(--surface));
    stroke: var(--green);
  }

  rect {
    fill: color-mix(in srgb, var(--orange) 26%, var(--surface));
    stroke: var(--orange);
    stroke-width: 0.4;
  }

  /* Letters stay upright while their tile turns. */
  text {
    fill: var(--text-soft);
    font: italic 400 4.4px/1 var(--font-body);
    text-anchor: middle;
    rotate: calc(var(--quarters, 0) * -90deg);
    transform-origin: 5px 5px;
    transition: var(--turning, none);
    pointer-events: none;
  }

  .wet text {
    fill: var(--text);
  }

  .known {
    font-size: 4.7px;
    font-weight: 700;
  }
</style>
