<script lang="ts">
  let { power }: { power?: number } = $props()

  const label = $derived(power ? String(2 ** power) : '*')
  /** Characters have four shades, from empty to full. */
  const shade = $derived(power ? Math.min(4, Math.floor((power - 1) / 2)) : 4)
</script>

<span class={['tile', `shade${shade}`, { wild: !power }]} style:--digits={label.length}>
  <b>{label}</b>
</span>

<style>
  .tile {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border: 2px solid var(--merge-accent);
    background: var(--surface);
    color: var(--merge-accent);
    font: 400 calc(var(--cell) * min(0.56, 1.75 / var(--digits))) / 0.9 var(--font-body);
  }

  .shade1 {
    background: conic-gradient(var(--text) 25%, transparent 0) 0 0 / 6px 6px;
  }

  .shade2 {
    background: repeating-conic-gradient(var(--text) 0 25%, transparent 0 50%) 0 0 / 4px 4px;
  }

  .shade3 {
    background: conic-gradient(var(--surface) 25%, var(--text) 0) 0 0 / 6px 6px;
  }

  .shade4 {
    background: var(--merge-accent);
  }

  b {
    padding: 0 0.12em;
    background: var(--surface);
    font-weight: inherit;
  }

  .shade4 b {
    background: none;
    color: var(--merge-on-accent);
  }

  /* Its border is missing, unlike that of any numbered tile. */
  .wild {
    border-color: var(--surface);
    background: var(--danger);
  }
</style>
