<script lang="ts">
  import { pipe } from '../../games/pipes/turns'

  interface Props {
    ends: number
    wet: boolean
    source: boolean
    loose: boolean
  }

  let { ends, wet, source, loose }: Props = $props()
</script>

<g class={{ wet }}>
  <path d={pipe(ends)} />
  {#if source}
    <path class="full" d="M2 2h6v6H2z" />
  {:else if loose}
    <circle cx="5" cy="5" r="2" stroke-dasharray="1 1" />
  {:else if [1, 2, 4, 8].includes(ends)}
    <circle class="full" cx="5" cy="5" r="1.4" />
  {/if}
</g>

<style>
  g {
    color: var(--text);
    transition: color 100ms;
  }

  .wet {
    color: var(--accent);
    transition-delay: var(--water-delay, 0ms);
  }

  path,
  circle {
    fill: none;
    stroke: currentColor;
    stroke-width: 1;
    stroke-linejoin: round;
  }

  .wet path {
    stroke-width: 2.4;
  }

  .full {
    fill: currentColor;
  }
</style>
