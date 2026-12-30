<script lang="ts">
  import { hostIds, hosts } from '../../cast/hosts'
  import { appearance } from '../../themes/appearance.svelte'

  const time = $derived(appearance.palette?.scheme === 'dark' ? 'night' : 'day')
</script>

<!-- One of them after another has something to say. -->
<div aria-hidden="true">
  {#each hostIds as id, at (id)}
    <svg viewBox="0 0 24 24" style:--at={(at * 7) % 16} style:color={hosts[id][time].accent}>
      <path d={hosts[id].sign} />
    </svg>
  {/each}
</div>

<style>
  div {
    display: grid;
    grid-template-columns: repeat(4, 11cqi);
    align-content: center;
    justify-content: center;
    gap: 5cqi 9cqi;
    height: 100%;
    background: var(--surface);
  }

  svg {
    width: 11cqi;
    height: 11cqi;
    fill: currentcolor;
    animation: speak 8s calc(var(--at) * 0.5s) infinite;
  }

  @keyframes speak {
    0%,
    6%,
    100% {
      scale: 1;
    }

    3% {
      scale: 1.3;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    svg {
      animation: none;
    }
  }
</style>
