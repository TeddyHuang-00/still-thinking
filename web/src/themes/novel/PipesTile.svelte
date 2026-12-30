<svelte:options namespace="svg" />

<script lang="ts">
  import { pipe } from '../../games/pipes/turns'
  import { itsHost } from '../hosted/chosen'

  interface Props {
    ends: number
    wet: boolean
    source: boolean
    loose: boolean
  }

  let { ends, wet, source, loose }: Props = $props()

  const way = $derived(pipe(ends))
  const lamp = $derived(!loose && !source && [1, 2, 4, 8].includes(ends))
</script>

<!-- Channels in enamel, and a lamp at every end that is lit -->
<g class={{ wet, loose }}>
  <path class="rim" d={way} />
  <path class="pipe" d={way} />
  <path class="water" d={way} />
  {#if source}
    <circle class="medal" cx="5" cy="5" r="3.100" />
    <path class="sign" d={itsHost().sign} transform="translate(3.200 3.200) scale(0.150)" />
  {:else if lamp}
    <circle class="glass" cx="5" cy="5" r="2.700" />
    <circle class="light" cx="5" cy="5" r="2.700" />
    <path class="spark" d="M5 3Q5.200 4.800 7 5Q5.200 5.200 5 7Q4.800 5.200 3 5Q4.800 4.800 5 3Z" />
  {/if}
</g>

<style>
  path {
    fill: none;
    stroke-linejoin: round;
  }

  .rim {
    stroke: var(--rim);
    stroke-width: 3.2;
  }

  /* Each is a little longer than what is below it, which would show between two tiles otherwise. */
  .pipe,
  .water {
    scale: 1.025;
    transform-origin: 5px 5px;
  }

  .pipe {
    stroke: var(--dry);
    stroke-width: 2.2;
  }

  .water {
    stroke: var(--gold);
    stroke-width: 2.2;
    scale: 1.05;
    opacity: 0;
    transition: opacity 120ms ease-out;
  }

  .wet .water {
    opacity: 1;
    transition: opacity 200ms ease-out var(--water-delay, 0ms);
  }

  /* In pieces, for what bends to whatever is around it */
  .loose .pipe {
    stroke-dasharray: 1.3 0.7;
  }

  .medal {
    fill: var(--host);
    stroke: var(--gold);
    stroke-width: 0.6;
  }

  .sign {
    fill: var(--on-host);
    stroke: none;
  }

  .glass {
    fill: var(--dry);
    stroke: var(--rim);
    stroke-width: 0.5;
  }

  .light {
    fill: var(--gold);
    stroke: var(--rim);
    stroke-width: 0.5;
    opacity: 0;
    transition: opacity 120ms ease-out;
  }

  .spark {
    fill: var(--text-soft);
    opacity: 0.55;
    scale: 0.7;
    transform-origin: 5px 5px;
    transition: scale 120ms ease-out;
  }

  .wet .light {
    opacity: 1;
    transition-delay: var(--water-delay, 0ms);
  }

  .wet .spark {
    fill: #fff;
    opacity: 1;
    scale: 1;
    transition: scale 320ms cubic-bezier(0.34, 1.4, 0.64, 1) var(--water-delay, 0ms);
  }

  @media (prefers-reduced-motion: reduce) {
    .spark {
      transition: none;
      scale: 1;
    }
  }
</style>
