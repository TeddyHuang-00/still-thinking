<script lang="ts">
  let { face, got }: { face: string; got: boolean } = $props()

  const length = $derived(Math.max(2, [...face].length))
  /** A round piece of paper, cut with pinking shears */
  const edge = `M${Array.from({ length: 28 }, (_, at) => {
    const angle = (at * Math.PI) / 14
    const far = at % 2 ? 46.5 : 42
    return `${(far * Math.cos(angle)).toFixed(1)} ${(far * Math.sin(angle)).toFixed(1)}`
  }).join('L')}Z`
</script>

<span class={{ got }} style:--length={length}>
  <svg viewBox="-50 -50 100 100" aria-hidden="true">
    <path d={edge} />
    {#if got}<circle class="card" r="33" /><circle class="stitch" r="37.5" />{/if}
  </svg>
  <b>{face}</b>
</span>

<style>
  span {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 5.5rem;
    height: 6.5rem;
  }

  svg,
  b {
    position: relative;
    grid-area: 1 / 1;
  }

  svg {
    width: 100%;
    fill: none;
    overflow: visible;
  }

  path {
    stroke: var(--line);
    stroke-dasharray: 4 3;
    stroke-linejoin: round;
    stroke-width: 1.8;
  }

  .got svg {
    filter: drop-shadow(0 2px 3px var(--shade));
  }

  .got path {
    fill: var(--ink);
    stroke: var(--ink);
    stroke-dasharray: none;
    stroke-width: 5;
  }

  .card {
    fill: var(--background);
  }

  .stitch {
    stroke: var(--background);
    stroke-dasharray: 3.5 3;
    stroke-linecap: round;
    stroke-width: 1.4;
  }

  b {
    color: var(--text-soft);
    font: 600 min(1.7rem, 4rem / var(--length)) / 1 var(--font-display);
    white-space: nowrap;
  }

  .got b {
    color: var(--text);
  }
</style>
