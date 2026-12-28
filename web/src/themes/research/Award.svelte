<script lang="ts">
  let { face, got }: { face: string; got: boolean } = $props()

  const length = $derived(Math.max(2, [...face].length))
  const HEXAGON = 'M44 3L83 25.5V78.5L44 101L5 78.5V25.5Z'
</script>

<!-- One of the hexagons that stick on the laptops of researchers -->
<span class={{ got }} style:--length={length}>
  <svg viewBox="0 0 88 104" aria-hidden="true"><path d={HEXAGON} /></svg>
  <b>{face}</b>
</span>

<style>
  span {
    display: grid;
    place-items: center;
    width: 5.5rem;
    height: 6.5rem;
  }

  svg,
  b {
    grid-area: 1 / 1;
  }

  svg {
    width: 100%;
    height: 100%;
  }

  path {
    fill: none;
    stroke: var(--idle);
    stroke-dasharray: 3 3;
    stroke-linejoin: round;
    stroke-width: 1.3;
  }

  .got path {
    fill: color-mix(in srgb, var(--ink) 80%, black);
    stroke: color-mix(in srgb, var(--ink) 45%, black);
    stroke-dasharray: none;
    stroke-width: 5;
  }

  b {
    color: var(--text-soft);
    font: 600 min(1.7rem, 5.7rem / var(--length)) / 1 var(--font-body);
    white-space: nowrap;
  }

  .got b {
    color: white;
  }
</style>
