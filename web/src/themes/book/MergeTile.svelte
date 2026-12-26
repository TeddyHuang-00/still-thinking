<script lang="ts">
  let { power }: { power?: number } = $props()

  const label = $derived(power ? String(2 ** power) : '★')
  // Each step prints with more ink, until the tile is solid.
  const ink = $derived(Math.min(((power ?? 1) - 1) / 9, 1))
</script>

<span class={{ solid: ink >= 0.5, wild: !power }} style:--ink={ink} style:--digits={label.length}>
  <span class="tint"></span>
  <span class="label">{label}</span>
</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: var(--radius);
  }

  span:first-child:not(.tint) {
    border: var(--line-width) solid var(--merge-accent);
    background: var(--surface);
  }

  .tint {
    inset: 3px;
    border-radius: 1px;
    background: radial-gradient(
        circle at center,
        var(--merge-accent) calc(16% + 60% * var(--ink)),
        transparent calc(20% + 62% * var(--ink))
      )
      0 0 / 5px 5px;
    opacity: 0.85;
  }

  .label {
    inset: auto;
    padding: 0 0.18em 0.04em;
    background: var(--surface);
    color: var(--text);
    font: 900 calc(var(--cell) * min(0.44, 1.25 / var(--digits))) / 1.05 var(--font-display);
  }

  .solid > .tint {
    inset: 0;
    background: var(--merge-accent);
    opacity: 1;
  }

  /* Reversed out of black ink, unlike any numbered tile. */
  span.wild:first-child:not(.tint) {
    border-color: var(--text);
    background: var(--text);
  }

  .wild > .tint {
    display: none;
  }

  .wild > .label {
    background: none;
    color: var(--background);
  }

  .solid > .label {
    background: none;
    color: var(--merge-on-accent);
  }
</style>
